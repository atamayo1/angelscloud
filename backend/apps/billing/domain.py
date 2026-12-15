"""Billing domain rules — framework agnostic, no Django imports."""
from __future__ import annotations


class BillingError(Exception):
    """Base class for billing domain errors."""


class InsufficientCredits(BillingError):
    """The wallet does not have enough credits for the requested operation."""


def ensure_sufficient_credits(balance: int, amount: int) -> None:
    """Raise ``InsufficientCredits`` when ``balance`` cannot cover ``amount``."""
    if amount < 0:
        raise ValueError('El costo no puede ser negativo.')
    if balance < amount:
        raise InsufficientCredits(
            f'Necesitas {amount} crédito(s) y tienes {balance}.'
        )


class GatewayUnavailable(BillingError):
    """Checkout is disabled or the provider cannot answer safely."""


class InvalidNotification(BillingError):
    """Payment proof could not be validated."""
