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


class WalletResponseSerializer(serializers.Serializer):
    credits = serializers.IntegerField()


class CheckoutRequestSerializer(serializers.Serializer):
    pack_code = serializers.CharField()


class CheckoutResponseSerializer(serializers.Serializer):
    payment_id = serializers.IntegerField()
    init_point = serializers.CharField()
    provider = serializers.CharField()
    sandbox = serializers.BooleanField()


class WebhookResponseSerializer(serializers.Serializer):
    status = serializers.CharField()
    duplicate = serializers.BooleanField()


class SandboxConfirmResponseSerializer(serializers.Serializer):
    status = serializers.CharField()
    credits = serializers.IntegerField()


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ('id', 'provider', 'external_ref', 'amount_cop', 'credits', 'status', 'created_at')
