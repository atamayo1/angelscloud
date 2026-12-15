"""Configuration gate shared by job creation and audio adapters."""
from django.conf import settings

from ..domain import AUDIO_UNAVAILABLE_MESSAGE, StudioUnavailable


def ensure_audio_available() -> None:
    if settings.ALLOW_AUDIO_STUB and not settings.AUDIO_SERVICE_URL.strip():
        return
    if not (settings.AUDIO_SERVICE_URL.strip().startswith('https://')
            and settings.AUDIO_SIGNING_KEY and settings.R2_BUCKET):
        raise StudioUnavailable(AUDIO_UNAVAILABLE_MESSAGE)
