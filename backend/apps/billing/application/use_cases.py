"""Billing use cases — orchestration only, depend on ports."""
from __future__ import annotations

from dataclasses import dataclass

from ..domain import BillingError
from ..models import CreditPack, Payment
from .ports import PaymentGateway, WebhookRepository


class InvalidPack(BillingError):
    """Requested credit pack does not exist or is inactive."""


class InvalidWebhook(BillingError):
    """Webhook payload is missing the provider event id."""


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


def process_webhook(
    payload: dict, *, webhooks: WebhookRepository
) -> WebhookResult:
    external_id = str(
        payload.get('id') or payload.get('data', {}).get('id') or ''
    )
    if not external_id:
        raise InvalidWebhook('Falta el id del webhook.')

    created = webhooks.record(
        provider='mercadopago', external_id=external_id, payload=payload
    )
    return WebhookResult(duplicate=not created)
