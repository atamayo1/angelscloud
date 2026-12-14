from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

User = get_user_model()


def make_audio(name='demo.wav'):
    return SimpleUploadedFile(
        name, b'RIFF0000WAVEfmt fake', content_type='audio/wav'
    )


class ArtistProfileApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='beat', password='beat12345')
        self.client.force_authenticate(self.user)

    def test_me_creates_profile_from_username(self):
        resp = self.client.get('/api/artists/me/')
        self.assertEqual(resp.status_code, 200, resp.content)
        body = resp.json()
        self.assertEqual(body['name'], 'beat')
        self.assertEqual(body['slug'], 'beat')

    def test_me_updates_name_and_bio(self):
        self.client.get('/api/artists/me/')
        resp = self.client.patch(
            '/api/artists/me/',
            {'name': 'TonyAR', 'bio': 'Dancehall desde Cali'},
            format='json',
        )
        self.assertEqual(resp.status_code, 200, resp.content)
        self.assertEqual(resp.json()['name'], 'TonyAR')
        self.assertEqual(resp.json()['bio'], 'Dancehall desde Cali')


class PublishFlowApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='beat', password='beat12345')
        self.client.force_authenticate(self.user)

    def create_track(self) -> int:
        resp = self.client.post(
            '/api/tracks/',
            {'title': 'Demo', 'audio': make_audio()},
            format='multipart',
        )
        self.assertEqual(resp.status_code, 201, resp.content)
        return resp.json()['id']

    def test_publish_creates_artist_and_shows_on_public_page(self):
        track_id = self.create_track()

        resp = self.client.patch(
            f'/api/tracks/{track_id}/', {'is_public': True}, format='json'
        )
        self.assertEqual(resp.status_code, 200, resp.content)
        self.assertTrue(resp.json()['is_public'])
        self.assertEqual(resp.json()['artist_slug'], 'beat')

        self.client.force_authenticate(None)
        page = self.client.get('/api/artists/beat/')
        self.assertEqual(page.status_code, 200, page.content)
        body = page.json()
        self.assertEqual(body['slug'], 'beat')
        self.assertEqual(len(body['tracks']), 1)
        self.assertEqual(body['tracks'][0]['title'], 'Demo')
        self.assertIn('/media/', body['tracks'][0]['audio'])

    def test_unpublish_hides_track_from_public_page(self):
        track_id = self.create_track()
        self.client.patch(
            f'/api/tracks/{track_id}/', {'is_public': True}, format='json'
        )
        self.client.patch(
            f'/api/tracks/{track_id}/', {'is_public': False}, format='json'
        )

        self.client.force_authenticate(None)
        page = self.client.get('/api/artists/beat/')
        self.assertEqual(page.status_code, 200)
        self.assertEqual(page.json()['tracks'], [])

    def test_cannot_publish_other_users_track(self):
        track_id = self.create_track()
        other = User.objects.create_user(username='otro', password='otro12345')
        self.client.force_authenticate(other)

        resp = self.client.patch(
            f'/api/tracks/{track_id}/', {'is_public': True}, format='json'
        )
        self.assertEqual(resp.status_code, 404)
