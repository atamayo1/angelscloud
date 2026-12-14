"""Celery adapter implementing the JobQueue port."""
from __future__ import annotations


class CeleryJobQueue:
    def enqueue(self, job_id: int) -> None:
        from ..tasks import run_studio_job

        run_studio_job.delay(job_id)
