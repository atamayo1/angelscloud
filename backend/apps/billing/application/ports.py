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

    def ensure_available(self) -> None: ...

    def create_checkout(
        self, *, payment_id: int, amount_cop: int, credits: int, reference: str
    ) -> CheckoutSession: ...


class WebhookRepository(Protocol):
    def record(
        self, *, provider: str, external_id: str, payload: dict
    ) -> bool:
        """Persist the event; return True if new, False if a duplicate."""


@dataclass(frozen=True)
class PaymentRecord:
    id: int
    user: object
    credits: int
    status: str
    amount_cop: int
    reference: str


class PaymentRepository(Protocol):
    def get(self, payment_id: int | str) -> PaymentRecord | None: ...

    def approve(self, payment_id: int) -> tuple[PaymentRecord, bool]:
        """Mark approved; the boolean is True only on the pending→approved step."""
