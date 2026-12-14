from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APITestCase

from .adapters.payments.mercadopago import MercadoPagoGateway
from .adapters.payments_repo import DjangoPaymentRepository
from .adapters.wallets import DjangoWalletRepository
from .adapters.webhooks import DjangoWebhookRepository
from .application.use_cases import (
    InvalidPayment,
    confirm_sandbox_checkout,
    create_checkout,
    process_webhook,
)
from .domain import InsufficientCredits, ensure_sufficient_credits
from .models import CreditPack, Payment

User = get_user_model()


def webhook_repos():
    return {
        'webhooks': DjangoWebhookRepository(),
        'payments': DjangoPaymentRepository(),
        'wallets': DjangoWalletRepository(),
    }


class CreditDomainTests(TestCase):
    def test_enough_credits(self):
        ensure_sufficient_credits(3, 3)

    def test_not_enough_credits(self):
        with self.assertRaises(InsufficientCredits):
            ensure_sufficient_credits(1, 3)


class WalletAdapterTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='w', password='w1234567')
        self.repo = DjangoWalletRepository()

    def test_add_and_spend(self):
        self.repo.add(self.user, 5)
        balance = self.repo.spend(self.user, 2)
        self.assertEqual(balance.credits, 3)

    def test_spend_over_balance_raises(self):
        with self.assertRaises(InsufficientCredits):
            self.repo.spend(self.user, 1)


class CheckoutUseCaseTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='buyer', password='buyer12345')
        self.pack = CreditPack.objects.create(
            code='pro', name='Pro', credits=10, price_cop=20000
        )

    def test_create_checkout_with_gateway_port(self):
        result = create_checkout(
            user=self.user, pack_code='pro', gateway=MercadoPagoGateway()
        )
        self.assertEqual(result.provider, 'mercadopago')
        self.assertIn(str(result.payment_id), result.init_point)
        self.assertEqual(
            Payment.objects.filter(user=self.user).count(), 1
        )

    def test_webhook_is_idempotent(self):
        repos = webhook_repos()
        first = process_webhook({'id': 'abc'}, **repos)
        second = process_webhook({'id': 'abc'}, **repos)
        self.assertFalse(first.duplicate)
        self.assertTrue(second.duplicate)

    def test_approved_webhook_credits_wallet_once(self):
        payment = Payment.objects.create(
            user=self.user, amount_cop=20000, credits=10
        )
        repos = webhook_repos()
        payload = {
            'id': 'evt-1',
            'payment_id': payment.pk,
            'status': 'approved',
            'data': {'id': str(payment.pk), 'status': 'approved'},
        }

        process_webhook(payload, **repos)
        process_webhook(payload, **repos)
        process_webhook({**payload, 'id': 'evt-2'}, **repos)

        payment.refresh_from_db()
        self.assertEqual(payment.status, Payment.Status.APPROVED)
        self.assertEqual(DjangoWalletRepository().get_or_create(self.user).credits, 10)

    def test_sandbox_confirm_rejects_other_users_payment(self):
        other = User.objects.create_user(username='otro', password='otro12345')
        payment = Payment.objects.create(
            user=other, amount_cop=20000, credits=10
        )
        with self.assertRaises(InvalidPayment):
            confirm_sandbox_checkout(
                user=self.user, payment_id=payment.pk, **webhook_repos()
            )


class BillingApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='buyer', password='buyer12345')
        self.client.force_authenticate(self.user)
        CreditPack.objects.create(
            code='pro', name='Pro', credits=10, price_cop=20000
        )

    def test_checkout_returns_init_point(self):
        resp = self.client.post(
            '/api/billing/checkout/', {'pack_code': 'pro'}, format='json'
        )
        self.assertEqual(resp.status_code, 201, resp.content)
        self.assertIn('init_point', resp.json())

    def test_checkout_invalid_pack(self):
        resp = self.client.post(
            '/api/billing/checkout/', {'pack_code': 'nope'}, format='json'
        )
        self.assertEqual(resp.status_code, 400)

    def test_webhook_idempotent_over_http(self):
        payload = {'id': '123'}
        first = self.client.post('/api/billing/webhook/', payload, format='json')
        second = self.client.post('/api/billing/webhook/', payload, format='json')
        self.assertFalse(first.json()['duplicate'])
        self.assertTrue(second.json()['duplicate'])

    def test_sandbox_confirm_adds_credits_once(self):
        checkout = self.client.post(
            '/api/billing/checkout/', {'pack_code': 'pro'}, format='json'
        )
        payment_id = checkout.json()['payment_id']

        first = self.client.post(
            f'/api/billing/payments/{payment_id}/confirm/', format='json'
        )
        second = self.client.post(
            f'/api/billing/payments/{payment_id}/confirm/', format='json'
        )

        self.assertEqual(first.status_code, 200, first.content)
        self.assertEqual(first.json()['credits'], 10)
        self.assertEqual(second.json()['credits'], 10)
