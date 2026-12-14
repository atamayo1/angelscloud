"""Configuration gate shared by job creation and audio adapters."""
from django.conf import settings

from ..domain import AUDIO_UNAVAILABLE_MESSAGE, StudioUnavailable


def ensure_audio_available() -> None:
    if not settings.AUDIO_SERVICE_URL.strip() and not settings.ALLOW_AUDIO_STUB:
        raise StudioUnavailable(AUDIO_UNAVAILABLE_MESSAGE)
