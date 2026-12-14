"""Studio use cases — orchestration only, depend on ports."""
from __future__ import annotations

from django.conf import settings
from django.db import transaction

from apps.billing.application.ports import WalletRepository
from apps.tracks.models import Track

from ..domain import MissingAudio, cost_for
from ..models import StudioJob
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

    with transaction.atomic():
        resolved = track
        if audio is not None:
            resolved = Track.objects.create(
                user=user,
                title=getattr(audio, 'name', 'Sin título'),
                audio=audio,
            )
        if resolved is None:
            raise MissingAudio('Envía un archivo o un track existente.')
        if resolved.user_id != user.pk:
            raise MissingAudio('Track no encontrado.')

        wallets.spend(user, cost)
        job = StudioJob.objects.create(
            user=user,
            track=resolved,
            kind=kind,
            credits_cost=cost,
        )

    queue.enqueue(job.pk)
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
    job = StudioJob.objects.filter(pk=job_id).first()
    if job is None:
        return

    already_failed = job.status == StudioJob.Status.FAILED
    job.status = StudioJob.Status.RUNNING
    job.save(update_fields=['status', 'updated_at'])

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
        job.error = str(exc)
        # Si el job falla, los créditos cobrados se devuelven al artista.
        # El guard evita un doble reembolso si la tarea se re-ejecuta.
        if wallets is not None and job.credits_cost and not already_failed:
            try:
                wallets.add(job.user, job.credits_cost)
            except Exception as refund_exc:  # noqa: BLE001
                job.error = f'{exc} | refund failed: {refund_exc}'
    finally:
        job.save(update_fields=['status', 'outputs', 'error', 'updated_at'])
