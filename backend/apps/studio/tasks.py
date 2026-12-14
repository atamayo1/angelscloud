from celery import shared_task

from apps.billing.adapters.wallets import DjangoWalletRepository

from .adapters.audio import get_audio_service
from .application.use_cases import run_job


@shared_task(name='studio.run_studio_job')
def run_studio_job(job_id: int) -> None:
    run_job(
        job_id,
        audio_service=get_audio_service(),
        wallets=DjangoWalletRepository(),
    )
