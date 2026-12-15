"""Checkout Pro and authenticated server-to-server payment lookups."""
import re
from decimal import Decimal, InvalidOperation
from urllib.parse import urlsplit

import mercadopago
from django.conf import settings
from mercadopago.webhook import InvalidWebhookSignatureError, WebhookSignatureValidator

from ...application.ports import CheckoutSession
from ...domain import GatewayUnavailable, InvalidNotification


def local_simulation():
    return settings.ALLOW_PAYMENT_STUB and settings.MERCADOPAGO_SANDBOX


def _sdk():
    if settings.MERCADOPAGO_SANDBOX or not all((
        settings.MERCADOPAGO_ACCESS_TOKEN.strip(),
        settings.MERCADOPAGO_WEBHOOK_SECRET.strip(),
        settings.MERCADOPAGO_COLLECTOR_ID.strip(),
    )):
        raise GatewayUnavailable()
    return mercadopago.SDK(
        settings.MERCADOPAGO_ACCESS_TOKEN,
        request_options=mercadopago.config.RequestOptions(connection_timeout=8.0, max_retries=0),
    )


def _request(operation):
    try:
        response = operation()
        if response['status'] in (200, 201) and isinstance(response['response'], dict):
            return response['response']
    except Exception:
        # Provider exceptions may include personal information or request headers.
        raise GatewayUnavailable() from None
    raise GatewayUnavailable()


class MercadoPagoGateway:
    provider = 'mercadopago'

    def ensure_available(self):
        if not local_simulation():
            _sdk()

    def create_checkout(self, *, payment_id, amount_cop, credits, reference):
        if local_simulation():
            return CheckoutSession(self.provider,
                                   f'{settings.MERCADOPAGO_CHECKOUT_BASE.rstrip("/")}/{payment_id}', True)
        sdk = _sdk()
        destination = settings.FRONTEND_URL.rstrip('/') + '/credits'
        preference = {
            'items': [{'id': str(payment_id), 'title': f'AngelsCloud — {credits} créditos',
                       'quantity': 1, 'currency_id': 'COP', 'unit_price': amount_cop}],
            'external_reference': reference,
            'back_urls': {state: destination for state in ('success', 'pending', 'failure')},
            'auto_return': 'approved',
        }
        data = _request(lambda: sdk.preference().create(preference))
        link = data.get('init_point')
        if not isinstance(link, str) or not link.startswith((
            'https://www.mercadopago.com.co/', 'https://www.mercadopago.com/',
        )) or urlsplit(link).username or str(data.get('collector_id')) != settings.MERCADOPAGO_COLLECTOR_ID:
            raise GatewayUnavailable()
        return CheckoutSession(self.provider, link, False)

    def verified_payment(self, *, resource, signature, request_id):
        # The signed resource ID is authoritative. Never grant credits from the body.
        if not request_id or not signature or not re.fullmatch(r'[0-9]{1,24}', resource):
            raise InvalidNotification()
        sdk = _sdk()
        try:
            WebhookSignatureValidator.validate(
                signature, request_id, resource, settings.MERCADOPAGO_WEBHOOK_SECRET,
            )
        except (InvalidWebhookSignatureError, ValueError, TypeError):
            raise InvalidNotification() from None
        item = _request(lambda: sdk.payment().get(resource))
        if str(item.get('id')) != resource or item.get('live_mode') is not True or (
            str(item.get('collector_id')) != settings.MERCADOPAGO_COLLECTOR_ID
        ):
            raise InvalidNotification()
        if item.get('status') != 'approved':
            return None
        try:
            amount = Decimal(str(item.get('transaction_amount')))
            refunded = Decimal(str(item.get('transaction_amount_refunded', 0)))
            if (not amount.is_finite() or amount <= 0 or amount != amount.to_integral_value()
                    or refunded != 0 or item.get('currency_id') != 'COP'):
                raise InvalidNotification()
        except InvalidOperation:
            raise InvalidNotification() from None
        return {'id': f'live-{resource}', 'external_reference': item.get('external_reference'),
                'amount_cop': int(amount), 'status': 'approved'}
