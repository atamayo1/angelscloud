from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.billing.adapters.wallets import DjangoWalletRepository

from .application.use_cases import register_user
from .serializers import MeSerializer, MeWithCreditsSerializer, RegisterSerializer


class RegisterView(generics.CreateAPIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = register_user(
            **serializer.validated_data,
            wallets=DjangoWalletRepository(),
        )
        return Response(
            MeSerializer(user).data, status=status.HTTP_201_CREATED
        )


class MeView(APIView):
    @extend_schema(responses=MeWithCreditsSerializer)
    def get(self, request):
        data = MeSerializer(request.user).data
        balance = DjangoWalletRepository().get_or_create(request.user)
        data['credits'] = balance.credits
        return Response(data)
