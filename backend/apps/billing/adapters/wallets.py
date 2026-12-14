"""Django ORM adapter implementing the WalletRepository port."""
from __future__ import annotations

from django.db import transaction

from ..application.ports import WalletBalance
from ..domain import ensure_sufficient_credits
from ..models import Wallet


class DjangoWalletRepository:
    def get_or_create(self, user) -> WalletBalance:
        wallet, _ = Wallet.objects.get_or_create(user=user)
        return WalletBalance(wallet.credits)

    @transaction.atomic
    def spend(self, user, amount: int) -> WalletBalance:
        wallet = Wallet.objects.select_for_update().get_or_create(user=user)[0]
        ensure_sufficient_credits(wallet.credits, amount)
        wallet.credits -= amount
        wallet.save(update_fields=['credits', 'updated_at'])
        return WalletBalance(wallet.credits)

    @transaction.atomic
    def add(self, user, amount: int) -> WalletBalance:
        wallet = Wallet.objects.select_for_update().get_or_create(user=user)[0]
        wallet.credits += amount
        wallet.save(update_fields=['credits', 'updated_at'])
        return WalletBalance(wallet.credits)
