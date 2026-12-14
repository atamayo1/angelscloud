"""Accounts use cases."""
from __future__ import annotations

from django.contrib.auth import get_user_model

from apps.billing.application.ports import WalletRepository

User = get_user_model()

WELCOME_CREDITS = 5


def register_user(
    *, username: str, email: str = '', password: str, wallets: WalletRepository
):
    user = User.objects.create_user(
        username=username, email=email, password=password
    )
    wallets.add(user, WELCOME_CREDITS)
    return user
