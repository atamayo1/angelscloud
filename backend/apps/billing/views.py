from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .adapters.payments.mercadopago import MercadoPagoGateway, local_simulation
from .adapters.payments_repo import DjangoPaymentRepository
from .adapters.wallets import DjangoWalletRepository
from .adapters.webhooks import DjangoWebhookRepository
from .application.use_cases import (
    InvalidPack,
    InvalidPayment,
    InvalidWebhook,
    confirm_sandbox_checkout,
    create_checkout,
    process_webhook,
)
from .domain import GatewayUnavailable, InvalidNotification
from .models import CreditPack
from .serializers import (
    CheckoutRequestSerializer,
    CheckoutResponseSerializer,
    CreditPackSerializer,
    SandboxConfirmResponseSerializer,
    WalletResponseSerializer,
    WebhookResponseSerializer,
)


class WalletView(APIView):
    @extend_schema(responses=WalletResponseSerializer)
    def get(self, request):
        balance = DjangoWalletRepository().get_or_create(request.user)
        return Response({'credits': balance.credits})


class CreditPackListView(generics.ListAPIView):
    queryset = CreditPack.objects.filter(active=True).order_by('price_cop')
    serializer_class = CreditPackSerializer
    permission_classes = [AllowAny]
    authentication_classes = []


class CheckoutView(APIView):
    @extend_schema(
        request=CheckoutRequestSerializer,
        responses={201: CheckoutResponseSerializer},
    )
    def post(self, request):
        try:
            result = create_checkout(
                user=request.user,
                pack_code=request.data.get('pack_code'),
                gateway=MercadoPagoGateway(),
            )
        except GatewayUnavailable:
            return Response({'detail': 'Las compras no están disponibles por ahora. Inténtalo más tarde.'},
                            status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except InvalidPack as exc:
            return Response(
                {'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST
            )
        return Response(
            {
                'payment_id': result.payment_id,
                'init_point': result.init_point,
                'provider': result.provider,
                'sandbox': result.sandbox,
            },
            status=status.HTTP_201_CREATED,
        )


class WebhookView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(
        request=OpenApiTypes.OBJECT,
        responses={200: WebhookResponseSerializer},
    )
    def post(self, request):
        try:
            verified = MercadoPagoGateway().verified_payment(
                resource=request.query_params.get('data.id', ''),
                signature=request.headers.get('x-signature'),
                request_id=request.headers.get('x-request-id'),
            )
            if verified is None:
                return Response({'status': 'ignored', 'duplicate': False})
            result = process_webhook(
                verified,
                webhooks=DjangoWebhookRepository(),
                payments=DjangoPaymentRepository(),
                wallets=DjangoWalletRepository(),
            )
        except GatewayUnavailable:
            return Response(status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except InvalidNotification:
            return Response(status=status.HTTP_401_UNAUTHORIZED)
        except InvalidWebhook:
            return Response(status=status.HTTP_400_BAD_REQUEST)
        return Response({'status': 'ok', 'duplicate': result.duplicate})


class SandboxConfirmView(APIView):
    """Dev-only helper: simulate an approved Mercado Pago webhook."""

    serializer_class = SandboxConfirmResponseSerializer

    @extend_schema(responses={200: SandboxConfirmResponseSerializer})
    def post(self, request, payment_id: int):
        if not local_simulation():
            return Response(status=status.HTTP_404_NOT_FOUND)
        try:
            confirm_sandbox_checkout(
                user=request.user,
                payment_id=payment_id,
                webhooks=DjangoWebhookRepository(),
                payments=DjangoPaymentRepository(),
                wallets=DjangoWalletRepository(),
            )
        except InvalidPayment as exc:
            return Response(
                {'detail': str(exc)}, status=status.HTTP_404_NOT_FOUND
            )
        balance = DjangoWalletRepository().get_or_create(request.user)
        return Response({'status': 'ok', 'credits': balance.credits})
