"""Audio service factory — picks the adapter from configuration."""
from __future__ import annotations

from django.conf import settings

from ...application.ports import AudioService
from .modal import ModalAudioService
from .stub import StubAudioService


def get_audio_service() -> AudioService:
    url = getattr(settings, 'AUDIO_SERVICE_URL', '')
    if url:
        return ModalAudioService(url)
    return StubAudioService()
