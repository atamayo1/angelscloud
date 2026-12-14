from django.urls import path

from .views import (
    CheckoutView,
    CreditPackListView,
    SandboxConfirmView,
    WalletView,
    WebhookView,
)

urlpatterns = [
    path('wallet/', WalletView.as_view(), name='wallet'),
    path('packs/', CreditPackListView.as_view(), name='credit-packs'),
    path('checkout/', CheckoutView.as_view(), name='checkout'),
    path(
        'payments/<int:payment_id>/confirm/',
        SandboxConfirmView.as_view(),
        name='sandbox-confirm',
    ),
    path('webhook/', WebhookView.as_view(), name='webhook'),
]
