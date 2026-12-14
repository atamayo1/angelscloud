from django.conf import settings
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import CreditPack, Payment, WebhookEvent
from .serializers import CreditPackSerializer
from .services import get_wallet


class WalletView(APIView):
    def get(self, request):
        wallet = get_wallet(request.user)
        return Response({'credits': wallet.credits, 'updated_at': wallet.updated_at})


class CreditPackListView(generics.ListAPIView):
    queryset = CreditPack.objects.filter(active=True).order_by('price_cop')
    serializer_class = CreditPackSerializer
    permission_classes = [AllowAny]
    authentication_classes = []


class CheckoutView(APIView):
    """Create a payment intent for a credit pack.

    MVP stub: returns a placeholder init_point. Wire Mercado Pago Checkout Pro
    here (create preference via mercadopago SDK) and store `external_ref`.
    """

    def post(self, request):
        code = request.data.get('pack_code')
        pack = CreditPack.objects.filter(code=code, active=True).first()
        if pack is None:
            return Response(
                {'detail': 'Pack inválido.'}, status=status.HTTP_400_BAD_REQUEST
            )

        payment = Payment.objects.create(
            user=request.user,
            amount_cop=pack.price_cop,
            credits=pack.credits,
            status=Payment.Status.PENDING,
        )
        init_point = (
            f'{settings.AUDIO_SERVICE_URL or "https://sandbox.mercadopago.com"}'
            f'/checkout/{payment.pk}'
        )
        return Response(
            {
                'payment_id': payment.pk,
                'init_point': init_point,
                'provider': 'mercadopago',
                'sandbox': True,
            },
            status=status.HTTP_201_CREATED,
        )


class WebhookView(APIView):
    """Mercado Pago webhook endpoint (idempotent)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        external_id = str(
            request.data.get('id')
            or request.data.get('data', {}).get('id')
            or ''
        )
        if not external_id:
            return Response(status=status.HTTP_400_BAD_REQUEST)

        _, created = WebhookEvent.objects.get_or_create(
            provider='mercadopago',
            external_id=external_id,
            defaults={'payload': request.data},
        )
        return Response({'status': 'ok', 'duplicate': not created})
