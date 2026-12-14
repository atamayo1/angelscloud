"""Mercado Pago adapter implementing the PaymentGateway port.

MVP: builds a sandbox ``init_point``. To go live, call the official SDK here
(``mercadopago`` / REST) to create a Checkout Pro preference, persist its id on
the Payment and return the real init point.
"""
from __future__ import annotations

from django.conf import settings

from ...application.ports import CheckoutSession


class MercadoPagoGateway:
    provider = 'mercadopago'

    def __init__(self, checkout_base: str | None = None, sandbox: bool = True):
        base = checkout_base or settings.MERCADOPAGO_CHECKOUT_BASE
        self.checkout_base = base.rstrip('/')
        self.sandbox = sandbox

    def create_checkout(
        self, *, payment_id: int, amount_cop: int, credits: int
    ) -> CheckoutSession:
        return CheckoutSession(
            provider=self.provider,
            init_point=f'{self.checkout_base}/{payment_id}',
            sandbox=self.sandbox,
        )
