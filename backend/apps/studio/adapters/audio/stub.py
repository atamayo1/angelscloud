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
        if kind == 'master':
            return {'master': audio_url, 'input_lufs': '-9.0'}
        if kind == 'metadata':
            return {
                'bpm': '120.0',
                'musical_key': 'A',
                'duration': '180.0',
                'lufs': '-9.0',
            }
        return {'result': audio_url}
