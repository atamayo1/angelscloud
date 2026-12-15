"""Signed Modal request. Only this backend holds the bucket credentials."""
import hashlib
import hmac
import json
import math
import time
import urllib.request

from django.conf import settings
from django.core.files.storage import default_storage

FILES = {'master': ('master',), 'stems': ('vocals', 'drums', 'bass', 'other'), 'metadata': ()}


class ModalAudioService:
    def __init__(self, base_url: str, timeout: int = 200):
        self.endpoint = base_url.rstrip('/')
        self.timeout = timeout

    def process(self, *, kind: str, audio_url: str, job_id: int) -> dict[str, str]:
        if not audio_url or not settings.AUDIO_SIGNING_KEY:
            raise RuntimeError('El servicio de audio no está disponible.')
        storage = default_storage
        files = {name: f'outputs/{job_id}/{name}.wav' for name in FILES[kind]}
        targets = {
            name: storage.connection.meta.client.generate_presigned_url(
                'put_object', Params={'Bucket': storage.bucket_name, 'Key': key,
                                      'ContentType': 'audio/wav'}, ExpiresIn=1800,
            ) for name, key in files.items()
        }
        payload = {'kind': kind, 'job_id': job_id, 'ts': int(time.time()),
                   'source': audio_url, 'targets': targets}
        payload['signature'] = hmac.new(
            settings.AUDIO_SIGNING_KEY.encode(), json.dumps(payload, sort_keys=True).encode(),
            hashlib.sha256,
        ).hexdigest()
        # Modal gives each fastapi_endpoint its own URL, including the function name.
        req = urllib.request.Request(self.endpoint, data=json.dumps(payload).encode(),
                                     headers={'Content-Type': 'application/json'}, method='POST')
        with urllib.request.urlopen(req, timeout=self.timeout) as response:
            data = json.loads(response.read(65536))
        if not isinstance(data, dict) or data.get('ok') is not True or not isinstance(data.get('metrics'), dict):
            raise RuntimeError('Respuesta de audio incompleta.')
        metrics = data['metrics']
        if kind == 'metadata':
            required = ('bpm', 'duration', 'lufs')
            if not metrics.get('musical_key') or float(metrics.get('duration', 0)) <= 0:
                raise RuntimeError('Faltan metadatos.')
        else:
            required = ('input_lufs', 'output_lufs') if kind == 'master' else ()
        result = {}
        for field in required:
            if not math.isfinite(float(metrics[field])):
                raise RuntimeError('Métrica inválida.')
            result[field] = str(metrics[field])
        if kind == 'metadata':
            result['musical_key'] = str(metrics['musical_key'])[:16]
        for key in files.values():
            if storage.size(key) <= 44:
                raise RuntimeError('No se recibió el audio generado.')
        return {**files, **result}
