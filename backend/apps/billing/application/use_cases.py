"""Billing use cases — orchestration only, depend on ports."""
from __future__ import annotations

from dataclasses import dataclass

from ..domain import BillingError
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


APPROVED_STATUSES = {'approved', 'success', 'succeeded'}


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

    payment = Payment.objects.create(
        user=user,
        amount_cop=pack.price_cop,
        credits=pack.credits,
        status=Payment.Status.PENDING,
    )

    session = gateway.create_checkout(
        payment_id=payment.pk,
        amount_cop=pack.price_cop,
        credits=pack.credits,
    )
    return CheckoutResult(
        payment_id=payment.pk,
        init_point=session.init_point,
        provider=session.provider,
        sandbox=session.sandbox,
    )


def _payment_reference(payload: dict) -> str:
    data = payload.get('data') or {}
    reference = (
        payload.get('external_reference')
        or payload.get('payment_id')
        or data.get('external_reference')
        or data.get('id')
        or ''
    )
    return str(reference)


def _webhook_status(payload: dict) -> str:
    data = payload.get('data') or {}
    return str(payload.get('status') or data.get('status') or 'approved').lower()


def process_webhook(
    payload: dict,
    *,
    webhooks: WebhookRepository,
    payments: PaymentRepository,
    wallets: WalletRepository,
) -> WebhookResult:
    external_id = str(
        payload.get('id') or (payload.get('data') or {}).get('id') or ''
    )
    if not external_id:
        raise InvalidWebhook('Falta el id del webhook.')

    created = webhooks.record(
        provider='mercadopago', external_id=external_id, payload=payload
    )
    if not created:
        return WebhookResult(duplicate=True)

    reference = _payment_reference(payload)
    payment = payments.get(reference) if reference else None
    if (
        payment is not None
        and _webhook_status(payload) in APPROVED_STATUSES
        and payment.status != Payment.Status.APPROVED
    ):
        approved, changed = payments.approve(payment.id)
        if changed:
            wallets.add(approved.user, approved.credits)

    return WebhookResult(duplicate=False)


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

