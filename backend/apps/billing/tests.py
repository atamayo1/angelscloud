from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
import hashlib
import hmac
import time
from unittest.mock import patch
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
        payment = Payment.objects.create(user=self.user, amount_cop=20000, credits=10)
        data = {'id': 'abc', 'payment_id': payment.pk, 'status': 'approved'}
        first = process_webhook(data, **repos)
        second = process_webhook(data, **repos)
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

    def test_unsigned_webhook_is_rejected_even_in_dev(self):
        payload = {'id': '123'}
        first = self.client.post('/api/billing/webhook/', payload, format='json')
        second = self.client.post('/api/billing/webhook/', payload, format='json')
        self.assertEqual(first.status_code, 401)
        self.assertEqual(second.status_code, 401)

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


@override_settings(ALLOW_PAYMENT_STUB=False, MERCADOPAGO_SANDBOX=False,
                   MERCADOPAGO_ACCESS_TOKEN='test', MERCADOPAGO_WEBHOOK_SECRET='test-signature',
                   MERCADOPAGO_COLLECTOR_ID='345')
class LiveBillingTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='listener')
        self.client.force_authenticate(self.user)
        CreditPack.objects.create(code='starter', name='Starter', credits=10, price_cop=20000)
        self.preference = self.enterContext(patch('mercadopago.resources.Preference.create'))
        self.preference.return_value = {'status': 201, 'response': {
            'collector_id': 345, 'init_point': 'https://www.mercadopago.com.co/checkout/start?id=abc'}}
        self.fetch = self.enterContext(patch('mercadopago.resources.Payment.get'))

    def checkout(self):
        return self.client.post('/api/billing/checkout/', {'pack_code': 'starter'}, format='json')

    def purchase(self):
        response = self.checkout()
        self.assertEqual(response.status_code, 201, response.content)
        self.assertFalse(response.json()['sandbox'])
        payment = Payment.objects.get(pk=response.json()['payment_id'])
        data = self.preference.call_args.args[0]
        self.assertEqual(data['items'][0]['unit_price'], 20000)
        self.assertEqual(data['external_reference'], payment.external_ref)
        self.fetch.return_value = {'status': 200, 'response': {
            'id': 998, 'collector_id': 345, 'live_mode': True, 'status': 'approved',
            'transaction_amount': 20000, 'currency_id': 'COP',
            'external_reference': payment.external_ref}}
        return payment

    def notify(self, resource='998'):
        ts = str(int(time.time()))
        msg = f'id:998;request-id:abc;ts:{ts};'
        signature = hmac.new(b'test-signature', msg.encode(), hashlib.sha256).hexdigest()
        return self.client.post(
            '/api/billing/webhook/?data.id=' + resource,
            {'status': 'approved', 'payment_id': 999}, format='json',
            HTTP_X_REQUEST_ID='abc', HTTP_X_SIGNATURE=f'ts={ts},v1={signature}',
        )

    def test_duplicate_delivery_credits_once(self):
        self.purchase()
        self.assertFalse(self.notify().json()['duplicate'])
        self.assertTrue(self.notify().json()['duplicate'])
        self.assertEqual(self.user.wallet.credits, 10)

    def test_changed_resource_rejected_before_lookup(self):
        self.purchase()
        self.assertEqual(self.notify('999').status_code, 401)
        self.fetch.assert_not_called()

    def test_pending_then_approved_same_resource(self):
        self.purchase()
        data = self.fetch.return_value['response']
        data['status'] = 'pending'
        self.assertEqual(self.notify().status_code, 200)
        self.assertEqual(DjangoWalletRepository().get_or_create(self.user).credits, 0)
        data['status'] = 'approved'
        self.assertEqual(self.notify().status_code, 200)
        self.assertEqual(DjangoWalletRepository().get_or_create(self.user).credits, 10)

    def test_mismatches_do_not_credit(self):
        payment = self.purchase()
        original = self.fetch.return_value['response']
        for key, value in [('collector_id', 123), ('currency_id', 'USD'), ('live_mode', False),
                           ('transaction_amount', 1), ('transaction_amount_refunded', 20000),
                           ('id', 1), ('external_reference', payment.external_ref + 'edited')]:
            with self.subTest(field=key):
                self.fetch.return_value['response'] = {**original, key: value}
                self.assertIn(self.notify().status_code, (400, 401))
                self.assertEqual(DjangoWalletRepository().get_or_create(self.user).credits, 0)

    def test_retry_after_database_error(self):
        payment = self.purchase()
        with patch.object(DjangoWalletRepository, 'add', side_effect=RuntimeError('rollback')):
            with self.assertRaises(RuntimeError):
                self.notify()
        payment.refresh_from_db()
        self.assertEqual(payment.status, Payment.Status.PENDING)
        self.assertEqual(self.notify().status_code, 200)
        self.assertEqual(DjangoWalletRepository().get_or_create(self.user).credits, 10)

    @override_settings(MERCADOPAGO_SANDBOX=True)
    def test_production_never_exposes_fake_payments(self):
        self.assertEqual(self.checkout().status_code, 503)
        self.assertFalse(Payment.objects.exists())
        self.assertEqual(self.client.post('/api/billing/payments/1/confirm/').status_code, 404)
        self.preference.assert_not_called()

    @override_settings(MERCADOPAGO_WEBHOOK_SECRET='')
    def test_missing_configuration_cannot_start_checkout(self):
        self.assertEqual(self.checkout().status_code, 503)
        self.preference.assert_not_called()

    def test_gateway_failure_is_sanitized(self):
        self.preference.side_effect = RuntimeError('private details')
        response = self.checkout()
        self.assertEqual(response.status_code, 503)
        self.assertNotIn('private details', str(response.json()))
