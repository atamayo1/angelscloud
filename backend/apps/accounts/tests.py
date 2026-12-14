from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.billing.adapters.wallets import DjangoWalletRepository

User = get_user_model()


class RegisterTests(APITestCase):
    def test_register_creates_welcome_wallet(self):
        resp = self.client.post(
            '/api/auth/register/',
            {'username': 'nuevo', 'email': 'n@a.co', 'password': 'clave12345'},
            format='json',
        )
        self.assertEqual(resp.status_code, 201, resp.content)
        user = User.objects.get(username='nuevo')
        balance = DjangoWalletRepository().get_or_create(user)
        self.assertEqual(balance.credits, 5)

    def test_register_rejects_duplicate_username(self):
        User.objects.create_user(username='repe', password='repe12345')
        resp = self.client.post(
            '/api/auth/register/',
            {'username': 'repe', 'password': 'clave12345'},
            format='json',
        )
        self.assertEqual(resp.status_code, 400)


class MeTests(APITestCase):
    def test_me_requires_auth(self):
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 401)

    def test_me_returns_profile_and_credits(self):
        user = User.objects.create_user(username='tony', password='tony12345')
        DjangoWalletRepository().add(user, 7)
        self.client.force_authenticate(user)

        resp = self.client.get('/api/auth/me/')
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body['username'], 'tony')
        self.assertEqual(body['credits'], 7)
