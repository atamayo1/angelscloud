from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

from apps.tracks.models import Track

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

    def test_list_public_artists_search_and_order(self):
        self.client.get('/api/artists/me/')
        artist = self.user.artist
        Track.objects.create(
            user=self.user, title='Hit', audio='tracks/demo/hit.wav',
            is_public=True, play_count=50, artist=artist,
        )
        other = User.objects.create_user(username='otro', password='otro12345')
        self.client.force_authenticate(other)
        self.client.get('/api/artists/me/')
        Track.objects.create(
            user=other, title='Tema', audio='tracks/demo/tema.wav',
            is_public=True, play_count=5, artist=other.artist,
        )
        self.client.force_authenticate(None)

        resp = self.client.get('/api/artists/')
        self.assertEqual(resp.status_code, 200, resp.content)
        names = [a['name'] for a in resp.json()['results']]
        self.assertEqual(names, ['beat', 'otro'])

        resp = self.client.get('/api/artists/?q=OTR')
        self.assertEqual([a['name'] for a in resp.json()['results']], ['otro'])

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


class CatalogApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='beat', password='beat12345')
        self.public = Track.objects.create(
            user=self.user, title='Paraíso Solar', audio='tracks/demo/x.wav',
            genre=Track.Genre.AFRO_HOUSE, is_public=True, play_count=7,
        )
        self.private = Track.objects.create(
            user=self.user, title='Borrador Privado', audio='tracks/demo/y.wav',
            genre=Track.Genre.POP, is_public=False,
        )

    def test_anon_lists_only_public_tracks(self):
        self.client.force_authenticate(None)
        resp = self.client.get('/api/tracks/')
        self.assertEqual(resp.status_code, 200, resp.content)
        titles = [t['title'] for t in resp.json()['results']]
        self.assertEqual(titles, ['Paraíso Solar'])

    def test_anon_reads_public_detail_but_not_private(self):
        self.assertEqual(self.client.get(f'/api/tracks/{self.public.pk}/').status_code, 200)
        self.assertEqual(self.client.get(f'/api/tracks/{self.private.pk}/').status_code, 404)

    def test_search_and_genre_filters(self):
        resp = self.client.get('/api/tracks/?q=paraíso')
        self.assertEqual([t['title'] for t in resp.json()['results']], ['Paraíso Solar'])
        resp = self.client.get('/api/tracks/?genre=pop')
        self.assertEqual(resp.json()['results'], [])


class LikesPlaylistsHistoryTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='beat', password='beat12345')
        self.client.force_authenticate(self.user)
        self.track = Track.objects.create(
            user=self.user, title='Espejo', audio='tracks/demo/z.wav',
            genre=Track.Genre.TECH_HOUSE, is_public=True,
        )
        self.other_track = Track.objects.create(
            user=self.user, title='Horizonte', audio='tracks/demo/w.wav',
            genre=Track.Genre.POP, is_public=True,
        )

    def test_like_toggles_and_lists(self):
        resp = self.client.post(f'/api/tracks/{self.track.pk}/like/')
        self.assertEqual(resp.json(), {'liked': True, 'likes_count': 1})
        resp = self.client.post(f'/api/tracks/{self.track.pk}/like/')
        self.assertEqual(resp.json(), {'liked': False, 'likes_count': 0})
        self.client.post(f'/api/tracks/{self.track.pk}/like/')
        liked = self.client.get('/api/tracks/liked/')
        self.assertEqual([t['title'] for t in liked.json()], ['Espejo'])

    def test_play_increments_and_recent_order(self):
        self.client.post(f'/api/tracks/{self.track.pk}/play/')
        self.client.post(f'/api/tracks/{self.other_track.pk}/play/')
        self.track.refresh_from_db()
        self.assertEqual(self.track.play_count, 1)
        recent = self.client.get('/api/tracks/recently-played/')
        self.assertEqual([t['title'] for t in recent.json()], ['Horizonte', 'Espejo'])

    def test_playlist_add_duplicate_remove(self):
        resp = self.client.post(
            '/api/tracks/playlists/', {'title': 'Favoritas', 'is_public': True},
            format='json',
        )
        self.assertEqual(resp.status_code, 201, resp.content)
        playlist_id = resp.json()['id']

        resp = self.client.post(
            f'/api/tracks/playlists/{playlist_id}/tracks/',
            {'track_id': self.track.pk}, format='json',
        )
        self.assertEqual(resp.status_code, 201, resp.content)
        resp = self.client.post(
            f'/api/tracks/playlists/{playlist_id}/tracks/',
            {'track_id': self.track.pk}, format='json',
        )
        self.assertEqual(resp.status_code, 400, resp.content)

        detail = self.client.get(f'/api/tracks/playlists/{playlist_id}/')
        self.assertEqual([t['title'] for t in detail.json()['tracks']], ['Espejo'])

        resp = self.client.delete(
            f'/api/tracks/playlists/{playlist_id}/tracks/{self.track.pk}/'
        )
        self.assertEqual(resp.status_code, 204)
        detail = self.client.get(f'/api/tracks/playlists/{playlist_id}/')
        self.assertEqual(detail.json()['tracks'], [])

    def test_cannot_add_to_other_users_playlist(self):
        self.client.post(
            '/api/tracks/playlists/', {'title': 'Mía'}, format='json'
        )
        mine = self.user.playlists.get(title='Mía')
        other = User.objects.create_user(username='otro', password='otro12345')
        self.client.force_authenticate(other)
        resp = self.client.post(
            f'/api/tracks/playlists/{mine.pk}/tracks/',
            {'track_id': self.track.pk}, format='json',
        )
        self.assertEqual(resp.status_code, 404)
