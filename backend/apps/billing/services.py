"""Credit wallet helpers."""
from django.db import transaction

from .models import Wallet


class InsufficientCredits(Exception):
    """Raised when a user tries to spend more credits than they own."""


def get_wallet(user) -> Wallet:
    wallet, _ = Wallet.objects.get_or_create(user=user)
    return wallet


@transaction.atomic
def spend_credits(user, amount: int) -> Wallet:
    wallet = Wallet.objects.select_for_update().get_or_create(user=user)[0]
    if wallet.credits < amount:
        raise InsufficientCredits(
            f'Necesitas {amount} crédito(s) y tienes {wallet.credits}.'
        )
    wallet.credits -= amount
    wallet.save(update_fields=['credits', 'updated_at'])
    return wallet


@transaction.atomic
def add_credits(user, amount: int) -> Wallet:
    wallet = Wallet.objects.select_for_update().get_or_create(user=user)[0]
    wallet.credits += amount
    wallet.save(update_fields=['credits', 'updated_at'])
    return wallet
