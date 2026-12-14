from django.urls import path

from .views import (
    CheckoutView,
    CreditPackListView,
    WalletView,
    WebhookView,
)

urlpatterns = [
    path('wallet/', WalletView.as_view(), name='wallet'),
    path('packs/', CreditPackListView.as_view(), name='credit-packs'),
    path('checkout/', CheckoutView.as_view(), name='checkout'),
    path('webhook/', WebhookView.as_view(), name='webhook'),
]
