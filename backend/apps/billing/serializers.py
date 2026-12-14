from rest_framework import serializers

from .models import CreditPack, Payment, Wallet


class WalletSerializer(serializers.ModelSerializer):
    class Meta:
        model = Wallet
        fields = ('credits', 'updated_at')


class CreditPackSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreditPack
        fields = ('code', 'name', 'credits', 'price_cop')


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ('id', 'provider', 'external_ref', 'amount_cop', 'credits', 'status', 'created_at')
