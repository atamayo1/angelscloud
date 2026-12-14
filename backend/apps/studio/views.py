from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from apps.billing.adapters.wallets import DjangoWalletRepository
from apps.billing.domain import InsufficientCredits

from .adapters.queue import CeleryJobQueue
from .application.use_cases import create_studio_job
from .domain import InvalidKind, MissingAudio, StudioUnavailable
from .models import StudioJob
from .serializers import StudioJobCreateSerializer, StudioJobSerializer


class StudioJobListCreateView(generics.ListCreateAPIView):
    serializer_class = StudioJobSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_queryset(self):
        return StudioJob.objects.filter(user=self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = StudioJobCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            job = create_studio_job(
                user=request.user,
                wallets=DjangoWalletRepository(),
                queue=CeleryJobQueue(),
                **serializer.validated_data,
            )
        except (InvalidKind, MissingAudio) as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        except InsufficientCredits as exc:
            return Response(
                {'detail': str(exc)},
                status=status.HTTP_402_PAYMENT_REQUIRED,
            )
        except StudioUnavailable as exc:
            return Response(
                {'detail': str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response(
            StudioJobSerializer(job, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class StudioJobDetailView(generics.RetrieveAPIView):
    serializer_class = StudioJobSerializer

    def get_queryset(self):
        return StudioJob.objects.filter(user=self.request.user)
