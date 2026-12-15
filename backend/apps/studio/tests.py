from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase

from apps.billing.adapters.wallets import DjangoWalletRepository
from apps.tracks.models import Track

from .adapters.audio import get_audio_service
from .application.use_cases import create_studio_job, run_job
from .models import StudioJob

User = get_user_model()


def make_audio(name='demo.wav'):
    return SimpleUploadedFile(
        name, b'RIFF0000WAVEfmt fake', content_type='audio/wav'
    )


class FakeWallets:
    def __init__(self):
        self.spent = []
        self.added = []

    def get_or_create(self, user):
        raise NotImplementedError

    def spend(self, user, amount):
        self.spent.append(amount)
        return None

    def add(self, user, amount):
        self.added.append(amount)
        return None


class FakeQueue:
    def __init__(self):
        self.enqueued = []

    def enqueue(self, job_id):
        self.enqueued.append(job_id)


class FakeAudio:
    def __init__(self, result=None):
        self.result = result or {'result': 'ok'}
        self.calls = []

    def process(self, *, kind, audio_url, job_id):
        self.calls.append((kind, audio_url, job_id))
        return self.result


class FailingAudio:
    def process(self, *, kind, audio_url, job_id):
        raise RuntimeError('kind no soportado: cover')


class StudioUseCaseTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='beat', password='beat12345')

    def test_create_job_uses_ports(self):
        wallets = FakeWallets()
        queue = FakeQueue()

        job = create_studio_job(
            user=self.user,
            kind='master',
            wallets=wallets,
            queue=queue,
            audio=make_audio(),
        )

        self.assertEqual(wallets.spent, [1])
        self.assertEqual(queue.enqueued, [job.pk])
        self.assertEqual(job.kind, 'master')

    def test_run_job_with_fake_audio_service(self):
        track = Track.objects.create(user=self.user, title='t')
        job = StudioJob.objects.create(
            user=self.user, track=track, kind='master', credits_cost=1
        )
        audio = FakeAudio()

        run_job(job.pk, audio_service=audio)

        job.refresh_from_db()
        self.assertEqual(job.status, StudioJob.Status.DONE)
        self.assertEqual(job.outputs, {'result': 'ok'})
        self.assertEqual(audio.calls[0][0], 'master')

    def test_failed_job_refunds_credits_once(self):
        track = Track.objects.create(user=self.user, title='t')
        job = StudioJob.objects.create(
            user=self.user, track=track, kind='stems', credits_cost=3
        )
        wallets = FakeWallets()

        run_job(job.pk, audio_service=FailingAudio(), wallets=wallets)

        job.refresh_from_db()
        self.assertEqual(job.status, StudioJob.Status.FAILED)
        self.assertIn('kind no soportado', job.error)
        self.assertEqual(wallets.added, [3])

        # Una re-ejecución de la tarea no debe reembolsar dos veces.
        run_job(job.pk, audio_service=FailingAudio(), wallets=wallets)
        self.assertEqual(wallets.added, [3])

    def test_metadata_job_persists_track_fields(self):
        track = Track.objects.create(user=self.user, title='t')
        job = StudioJob.objects.create(
            user=self.user, track=track, kind='metadata', credits_cost=1
        )
        audio = FakeAudio(
            {
                'bpm': '128.0',
                'musical_key': 'F#',
                'duration': '200.5',
                'lufs': '-8.5',
            }
        )

        run_job(job.pk, audio_service=audio)

        track.refresh_from_db()
        self.assertEqual(track.bpm, 128.0)
        self.assertEqual(track.musical_key, 'F#')
        self.assertEqual(track.duration, 200.5)
        self.assertEqual(track.lufs, -8.5)
        self.assertEqual(track.status, Track.Status.READY)


class StudioApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='beat', password='beat12345')
        DjangoWalletRepository().add(self.user, 5)
        self.client.force_authenticate(self.user)

    def test_create_master_job_spends_credit(self):
        resp = self.client.post(
            '/api/studio/jobs/',
            {'kind': 'master', 'audio': make_audio()},
            format='multipart',
        )
        self.assertEqual(resp.status_code, 201, resp.content)
        body = resp.json()
        self.assertEqual(body['status'], 'done')
        self.assertEqual(body['credits_cost'], 1)
        self.assertTrue(body['outputs']['master'])
        self.assertIn('/media/', body['source_audio'])

        balance = DjangoWalletRepository().get_or_create(self.user)
        self.assertEqual(balance.credits, 4)

    def test_invalid_kind_returns_400(self):
        resp = self.client.post(
            '/api/studio/jobs/',
            {'kind': 'nope', 'audio': make_audio()},
            format='multipart',
        )
        self.assertEqual(resp.status_code, 400, resp.content)

    def test_cover_kind_rejected_until_implemented(self):
        # 'cover' aún no existe en el Audio Service: debe rechazarse con
        # 400 y sin tocar el saldo (nunca cobrar por algo que fallará).
        resp = self.client.post(
            '/api/studio/jobs/',
            {'kind': 'cover', 'audio': make_audio()},
            format='multipart',
        )
        self.assertEqual(resp.status_code, 400, resp.content)
        balance = DjangoWalletRepository().get_or_create(self.user)
        self.assertEqual(balance.credits, 5)

    def test_insufficient_credits_returns_402_and_rolls_back(self):
        broke = User.objects.create_user(username='broke', password='broke12345')
        self.client.force_authenticate(broke)

        resp = self.client.post(
            '/api/studio/jobs/',
            {'kind': 'stems', 'audio': make_audio()},
            format='multipart',
        )
        self.assertEqual(resp.status_code, 402, resp.content)
        self.assertEqual(Track.objects.filter(user=broke).count(), 0)

    def test_jobs_are_scoped_to_user(self):
        other = User.objects.create_user(username='otro', password='otro12345')
        self.client.force_authenticate(other)
        resp = self.client.get('/api/studio/jobs/')
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()['results'], [])

    def test_metadata_job_updates_track_via_api(self):
        resp = self.client.post(
            '/api/studio/jobs/',
            {'kind': 'metadata', 'audio': make_audio()},
            format='multipart',
        )
        self.assertEqual(resp.status_code, 201, resp.content)
        self.assertEqual(resp.json()['status'], 'done')

        track = Track.objects.get(user=self.user)
        self.assertEqual(track.bpm, 120.0)
        self.assertEqual(track.musical_key, 'A')
        self.assertEqual(track.status, Track.Status.READY)


@override_settings(AUDIO_SERVICE_URL='', ALLOW_AUDIO_STUB=False)
class StudioUnavailableTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='offline', password='beat12345')
        DjangoWalletRepository().add(self.user, 5)
        self.client.force_authenticate(self.user)

    def test_production_rejects_without_charging_or_storing_audio(self):
        with patch('apps.studio.application.use_cases.Track.objects.create') as create:
            response = self.client.post(
                '/api/studio/jobs/',
                {'kind': 'master', 'audio': make_audio()},
                format='multipart',
            )
        self.assertEqual(response.status_code, 503, response.content)
        self.assertIn('No se descontarán créditos', response.json()['detail'])
        self.assertEqual(DjangoWalletRepository().get_or_create(self.user).credits, 5)
        self.assertFalse(StudioJob.objects.exists())
        create.assert_not_called()

    def test_queued_job_without_service_fails_and_refunds_only_once(self):
        wallets = DjangoWalletRepository()
        wallets.spend(self.user, 3)
        job = StudioJob.objects.create(user=self.user, kind='stems', credits_cost=3)
        run_job(job.pk, audio_service=get_audio_service(), wallets=wallets)
        run_job(job.pk, audio_service=get_audio_service(), wallets=wallets)
        job.refresh_from_db()
        self.assertEqual(job.status, StudioJob.Status.FAILED)
        self.assertEqual(job.outputs, {})
        self.assertEqual(wallets.get_or_create(self.user).credits, 5)

    @override_settings(AUDIO_SERVICE_URL='https://audio.example.test', AUDIO_SIGNING_KEY='test', R2_BUCKET='test')
    def test_configured_service_can_queue_without_stub(self):
        track = Track.objects.create(user=self.user, title='t')
        queue = FakeQueue()
        job = create_studio_job(
            user=self.user, kind='master', track=track,
            wallets=DjangoWalletRepository(), queue=queue,
        )
        self.assertEqual(queue.enqueued, [job.pk])
        self.assertEqual(job.status, StudioJob.Status.QUEUED)
        self.assertEqual(DjangoWalletRepository().get_or_create(self.user).credits, 4)

    @override_settings(AUDIO_SERVICE_URL='   ')
    def test_whitespace_url_does_not_enable_processing(self):
        response = self.client.post(
            '/api/studio/jobs/',
            {'kind': 'metadata', 'audio': make_audio()},
            format='multipart',
        )
        self.assertEqual(response.status_code, 503)
        self.assertEqual(DjangoWalletRepository().get_or_create(self.user).credits, 5)


class StudioQueueSafetyTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='queue', password='beat12345')
        self.wallets = DjangoWalletRepository()
        self.wallets.add(self.user, 5)
        self.client.force_authenticate(self.user)
        self.track = Track.objects.create(user=self.user, title='t')

    def test_queue_failure_refunds_and_late_delivery_does_not_process(self):
        with patch(
            'apps.studio.adapters.queue.CeleryJobQueue.enqueue',
            side_effect=ConnectionError('internal broker details'),
        ):
            response = self.client.post(
                '/api/studio/jobs/',
                {'kind': 'stems', 'track': self.track.pk},
                format='json',
            )
        self.assertEqual(response.status_code, 503, response.content)
        self.assertNotIn('internal broker', str(response.json()))
        job = StudioJob.objects.get(user=self.user)
        self.assertEqual(job.status, StudioJob.Status.FAILED)
        self.assertEqual(self.wallets.get_or_create(self.user).credits, 5)
        audio = FakeAudio()
        run_job(job.pk, audio_service=audio, wallets=self.wallets)
        self.assertEqual(audio.calls, [])
        self.assertEqual(self.wallets.get_or_create(self.user).credits, 5)

    def test_delivery_error_after_processing_does_not_refund_success(self):
        audio = FakeAudio()

        def accepted_then_error(job_id):
            run_job(job_id, audio_service=audio, wallets=self.wallets)
            raise ConnectionError('lost acknowledgement')

        with patch(
            'apps.studio.adapters.queue.CeleryJobQueue.enqueue',
            side_effect=accepted_then_error,
        ):
            response = self.client.post(
                '/api/studio/jobs/',
                {'kind': 'master', 'track': self.track.pk},
                format='json',
            )
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.json()['status'], StudioJob.Status.DONE)
        self.assertEqual(self.wallets.get_or_create(self.user).credits, 4)

    def test_duplicate_delivery_during_processing_is_ignored(self):
        job = StudioJob.objects.create(user=self.user, kind='master')
        duplicate_audio = FakeAudio()

        class ReentrantAudio:
            def process(inner, **kwargs):
                run_job(job.pk, audio_service=duplicate_audio, wallets=self.wallets)
                return {'master': 'https://audio.example.test/master.wav'}

        run_job(job.pk, audio_service=ReentrantAudio(), wallets=self.wallets)
        run_job(job.pk, audio_service=duplicate_audio, wallets=self.wallets)
        self.assertEqual(duplicate_audio.calls, [])
        job.refresh_from_db()
        self.assertEqual(job.status, StudioJob.Status.DONE)
