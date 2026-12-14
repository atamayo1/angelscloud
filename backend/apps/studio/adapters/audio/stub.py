"""Local stub used when AUDIO_SERVICE_URL is not configured (dev/test)."""
from __future__ import annotations


class StubAudioService:
    def process(
        self, *, kind: str, audio_url: str, job_id: int
    ) -> dict[str, str]:
        if kind == 'stems':
            return {
                'vocals': audio_url,
                'drums': audio_url,
                'bass': audio_url,
                'other': audio_url,
            }
        return {'result': audio_url}
