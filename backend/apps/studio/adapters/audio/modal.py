"""Adapter that calls the Modal audio service over HTTP."""
from __future__ import annotations

import json
import urllib.request


class ModalAudioService:
    def __init__(self, base_url: str, timeout: int = 300):
        self.base_url = base_url.rstrip('/')
        self.timeout = timeout

    def process(
        self, *, kind: str, audio_url: str, job_id: int
    ) -> dict[str, str]:
        payload = {'kind': kind, 'audio_url': audio_url, 'job_id': job_id}
        request = urllib.request.Request(
            url=f'{self.base_url}/process',
            data=json.dumps(payload).encode('utf-8'),
            headers={'Content-Type': 'application/json'},
            method='POST',
        )
        with urllib.request.urlopen(request, timeout=self.timeout) as resp:
            data = json.loads(resp.read().decode('utf-8'))
        if isinstance(data, dict) and data.get('error'):
            raise RuntimeError(data['error'])
        return data
