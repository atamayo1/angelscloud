from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

from apps.billing.adapters.wallets import DjangoWalletRepository
from apps.tracks.models import Track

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
