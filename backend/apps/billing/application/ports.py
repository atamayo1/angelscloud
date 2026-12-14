"""Billing ports — interfaces owned by the application layer.

Adapters (Django ORM, Mercado Pago, ...) implement these; use cases only know
the protocols, so the dependency direction points inwards (Dependency Inversion).
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class WalletBalance:
    credits: int


class WalletRepository(Protocol):
    def get_or_create(self, user) -> WalletBalance: ...

    def spend(self, user, amount: int) -> WalletBalance: ...

    def add(self, user, amount: int) -> WalletBalance: ...


@dataclass(frozen=True)
class CheckoutSession:
    provider: str
    init_point: str
    sandbox: bool


class PaymentGateway(Protocol):
    provider: str

    def create_checkout(
        self, *, payment_id: int, amount_cop: int, credits: int
    ) -> CheckoutSession: ...


class WebhookRepository(Protocol):
    def record(
        self, *, provider: str, external_id: str, payload: dict
    ) -> bool:
        """Persist the event; return True if new, False if a duplicate."""
