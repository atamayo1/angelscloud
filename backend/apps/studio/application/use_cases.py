"""Studio use cases — orchestration only, depend on ports."""
from __future__ import annotations

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.billing.application.ports import WalletRepository
from apps.tracks.models import Track

from ..domain import MissingAudio, StudioUnavailable, cost_for
from ..models import StudioJob
from .availability import ensure_audio_available
from .ports import AudioService, JobQueue


def _absolute_audio_url(track) -> str:
    if not track or not track.audio:
        return ''
    url = track.audio.url
    if url.startswith(('http://', 'https://')):
        return url
    return f"{settings.BACKEND_BASE_URL.rstrip('/')}{url}"


def create_studio_job(
    *,
    user,
    kind: str,
    wallets: WalletRepository,
    queue: JobQueue,
    audio=None,
    track=None,
) -> StudioJob:
    cost = cost_for(kind)
    # Check before writing a file, creating a track, or charging the wallet.
    ensure_audio_available()

    with transaction.atomic():
        if audio is not None and audio.size > 100 * 1024 * 1024:
            raise MissingAudio('El archivo supera el límite de 100 MB.')
        if track is not None and track.user_id != user.pk:
            raise MissingAudio('Track no encontrado.')
        if audio is None and track is None:
            raise MissingAudio('Envía un archivo o un track existente.')
        wallets.spend(user, cost)
        resolved = track
        if audio is not None:
            resolved = Track.objects.create(
                user=user,
                title=getattr(audio, 'name', 'Sin título'),
                audio=audio,
            )
        job = StudioJob.objects.create(
            user=user,
            track=resolved,
            kind=kind,
            credits_cost=cost,
        )

    try:
        queue.enqueue(job.pk)
    except Exception as exc:  # noqa: BLE001
        # Delivery can fail before OR after the broker accepted the message.
        # Cancel only a queued job; a worker that already claimed it owns it.
        with transaction.atomic():
            cancelled = StudioJob.objects.filter(
                pk=job.pk, status=StudioJob.Status.QUEUED,
            ).update(
                status=StudioJob.Status.FAILED,
                error='No se pudo iniciar el procesamiento. Créditos devueltos.',
                updated_at=timezone.now(),
            )
            if cancelled:
                wallets.add(user, cost)
        if cancelled:
            raise StudioUnavailable(
                'No se pudo iniciar el procesamiento. '
                'Tus créditos se han devuelto. Inténtalo más tarde.'
            ) from exc
    job.refresh_from_db()
    return job


def _apply_track_metadata(track, outputs: dict[str, str]) -> None:
    if track is None:
        return

    changed: list[str] = []
    for field in ('bpm', 'lufs', 'duration'):
        if field in outputs:
            try:
                setattr(track, field, float(str(outputs[field])))
                changed.append(field)
            except (TypeError, ValueError):
                continue

    key = outputs.get('musical_key')
    if key:
        track.musical_key = str(key)[:16]
        changed.append('musical_key')

    track.status = Track.Status.READY
    changed.append('status')
    track.save(update_fields=changed)


def run_job(
    job_id: int,
    *,
    audio_service: AudioService,
    wallets: WalletRepository | None = None,
) -> None:
    # Atomic claim: duplicate deliveries and cancelled jobs cannot run again.
    claimed = StudioJob.objects.filter(
        pk=job_id, status=StudioJob.Status.QUEUED,
    ).update(status=StudioJob.Status.RUNNING, updated_at=timezone.now())
    if not claimed:
        return
    job = StudioJob.objects.get(pk=job_id)

    try:
        outputs = audio_service.process(
            kind=job.kind,
            audio_url=_absolute_audio_url(job.track),
            job_id=job.pk,
        )
        job.outputs = outputs
        job.status = StudioJob.Status.DONE
        job.error = ''
        if job.kind == 'metadata':
            _apply_track_metadata(job.track, outputs)
    except Exception as exc:  # noqa: BLE001
        job.status = StudioJob.Status.FAILED
        job.outputs = {}
        job.error = (
            str(exc) if settings.ALLOW_AUDIO_STUB else 'No se pudo procesar el audio.'
        )
        # Si el job falla, los créditos cobrados se devuelven al artista.
        # La reclamación atómica impide procesar/reembolsar entregas duplicadas.
        if wallets is not None and job.credits_cost:
            try:
                wallets.add(job.user, job.credits_cost)
            except Exception:  # noqa: BLE001
                job.error = 'El reembolso está pendiente de revisión.'
    finally:
        job.save(update_fields=['status', 'outputs', 'error', 'updated_at'])
