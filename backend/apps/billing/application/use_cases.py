"""Billing use cases — orchestration only, depend on ports."""
from __future__ import annotations

from dataclasses import dataclass
from uuid import uuid4

from django.db import transaction

from ..domain import BillingError, GatewayUnavailable
from ..models import CreditPack, Payment
from .ports import (
    PaymentGateway,
    PaymentRepository,
    WalletRepository,
    WebhookRepository,
)


class InvalidPack(BillingError):
    """Requested credit pack does not exist or is inactive."""


class InvalidWebhook(BillingError):
    """Webhook payload is missing the provider event id."""


class InvalidPayment(BillingError):
    """Payment does not exist or does not belong to the user."""


@dataclass(frozen=True)
class CheckoutResult:
    payment_id: int
    init_point: str
    provider: str
    sandbox: bool


@dataclass(frozen=True)
class WebhookResult:
    duplicate: bool


def create_checkout(
    *, user, pack_code: str, gateway: PaymentGateway
) -> CheckoutResult:
    pack = CreditPack.objects.filter(code=pack_code, active=True).first()
    if pack is None:
        raise InvalidPack('Pack inválido.')

    gateway.ensure_available()
    payment = Payment.objects.create(
        user=user,
        amount_cop=pack.price_cop,
        credits=pack.credits,
        status=Payment.Status.PENDING,
    )

    reference = f'ac-{payment.pk}-{uuid4().hex}'
    payment.external_ref = reference
    payment.save(update_fields=['external_ref'])
    try:
        session = gateway.create_checkout(
            payment_id=payment.pk, amount_cop=payment.amount_cop,
            credits=payment.credits, reference=reference,
        )
    except GatewayUnavailable:
        Payment.objects.filter(pk=payment.pk, status=Payment.Status.PENDING).update(
            status=Payment.Status.REJECTED,
        )
        raise
    return CheckoutResult(
        payment_id=payment.pk,
        init_point=session.init_point,
        provider=session.provider,
        sandbox=session.sandbox,
    )


@transaction.atomic
def process_webhook(
    payload: dict, *, webhooks: WebhookRepository, payments: PaymentRepository,
    wallets: WalletRepository,
) -> WebhookResult:
    # Only called with verified provider data or the dev-only confirmation.
    external_id = str(payload.get('id') or '')
    if not external_id:
        raise InvalidWebhook()
    if payload.get('status') == 'approved':
        reference = payload.get('external_reference')
        if external_id.startswith('live-'):
            parts = reference.split('-') if isinstance(reference, str) else []
            if len(parts) != 3 or parts[0] != 'ac' or not parts[1].isdigit() or len(parts[1]) > 18:
                raise InvalidWebhook()
            payment = payments.get(parts[1])
            if (not payment or payment.reference != reference
                    or payment.amount_cop != payload.get('amount_cop')):
                raise InvalidWebhook()
        else:
            payment = payments.get(payload.get('payment_id'))
            if not payment:
                raise InvalidWebhook()
    else:
        return WebhookResult(duplicate=False)
    if not webhooks.record(provider='mercadopago', external_id=external_id, payload=payload):
        return WebhookResult(duplicate=True)
    approved, changed = payments.approve(payment.id)
    if changed:
        wallets.add(approved.user, approved.credits)
    return WebhookResult(duplicate=not changed)


def confirm_sandbox_checkout(
    *,
    user,
    payment_id: int,
    webhooks: WebhookRepository,
    payments: PaymentRepository,
    wallets: WalletRepository,
) -> WebhookResult:
    payment = payments.get(payment_id)
    if payment is None or payment.user.pk != user.pk:
        raise InvalidPayment('Pago no encontrado.')

    payload = {
        'id': f'sandbox-{payment_id}',
        'payment_id': payment_id,
        'status': 'approved',
        'data': {'id': str(payment_id), 'status': 'approved'},
    }
    return process_webhook(
        payload, webhooks=webhooks, payments=payments, wallets=wallets
    )

