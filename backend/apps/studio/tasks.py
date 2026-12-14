"""Celery tasks for the AI Studio.

The heavy ML work (demucs / mastering) runs on the Modal audio service.
This task orchestrates: download source -> call audio service -> persist outputs.
Without AUDIO_SERVICE_URL configured it runs a local stub so the app is usable
in development.
"""
from __future__ import annotations

import json
import urllib.request

from celery import shared_task
from django.conf import settings

from .models import StudioJob


def _call_audio_service(job: StudioJob) -> dict:
    """Call the Modal audio service and return its JSON result."""
    payload = {
        'kind': job.kind,
        'audio_url': job.track.audio.url if job.track and job.track.audio else '',
        'job_id': job.pk,
    }
    req = urllib.request.Request(
        url=f'{settings.AUDIO_SERVICE_URL.rstrip("/")}/process',
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'},
        method='POST',
    )
    with urllib.request.urlopen(req, timeout=300) as resp:
        return json.loads(resp.read().decode('utf-8'))


def _stub_outputs(job: StudioJob) -> dict:
    source = job.track.audio.url if job.track and job.track.audio else ''
    if job.kind == StudioJob.Kind.STEMS:
        return {
            'vocals': source,
            'drums': source,
            'bass': source,
            'other': source,
        }
    return {'result': source}


@shared_task(name='studio.run_studio_job')
def run_studio_job(job_id: int) -> None:
    job = StudioJob.objects.filter(pk=job_id).first()
    if job is None:
        return

    job.status = StudioJob.Status.RUNNING
    job.save(update_fields=['status', 'updated_at'])

    try:
        if settings.AUDIO_SERVICE_URL:
            outputs = _call_audio_service(job)
        else:
            outputs = _stub_outputs(job)
        job.outputs = outputs
        job.status = StudioJob.Status.DONE
        job.error = ''
    except Exception as exc:  # noqa: BLE001
        job.status = StudioJob.Status.FAILED
        job.error = str(exc)
    finally:
        job.save(update_fields=['status', 'outputs', 'error', 'updated_at'])
