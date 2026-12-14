"""Audio service factory — picks the adapter from configuration."""
from __future__ import annotations

from django.conf import settings

from ...application.availability import ensure_audio_available
from ...application.ports import AudioService
from ...domain import StudioUnavailable
from .modal import ModalAudioService
from .stub import StubAudioService


class UnavailableAudioService:
    """Fail queued jobs normally so the worker can refund their credits."""

    def process(self, *, kind: str, audio_url: str, job_id: int) -> dict[str, str]:
        raise StudioUnavailable('El procesamiento de audio no está disponible.')


def get_audio_service() -> AudioService:
    try:
        ensure_audio_available()
    except StudioUnavailable:
        return UnavailableAudioService()
    url = settings.AUDIO_SERVICE_URL.strip()
    if url:
        return ModalAudioService(url)
    return StubAudioService()
