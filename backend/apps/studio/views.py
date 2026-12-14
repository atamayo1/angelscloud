from django.db import transaction
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from apps.billing.services import InsufficientCredits, spend_credits
from apps.tracks.models import Track

from .models import StudioJob
from .serializers import StudioJobSerializer
from .tasks import run_studio_job


class StudioJobListCreateView(generics.ListCreateAPIView):
    serializer_class = StudioJobSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_queryset(self):
        return StudioJob.objects.filter(user=self.request.user)

    def create(self, request, *args, **kwargs):
        kind = request.data.get('kind')
        if kind not in StudioJob.Kind.values:
            raise ValidationError({'kind': 'Tipo de job inválido.'})

        track = None
        track_id = request.data.get('track')
        if track_id:
            track = Track.objects.filter(pk=track_id, user=request.user).first()

        audio = request.FILES.get('audio')
        if audio is not None:
            track = Track.objects.create(
                user=request.user,
                title=getattr(audio, 'name', 'Sin título'),
                audio=audio,
            )

        if track is None:
            raise ValidationError({'audio': 'Envía un archivo o un track existente.'})

        cost = StudioJob.credit_cost_for(kind)
        try:
            with transaction.atomic():
                spend_credits(request.user, cost)
                job = StudioJob.objects.create(
                    user=request.user,
                    track=track,
                    kind=kind,
                    credits_cost=cost,
                )
        except InsufficientCredits as exc:
            return Response(
                {'detail': str(exc)}, status=status.HTTP_402_PAYMENT_REQUIRED
            )

        run_studio_job.delay(job.pk)
        job.refresh_from_db()
        return Response(
            StudioJobSerializer(job).data, status=status.HTTP_201_CREATED
        )


class StudioJobDetailView(generics.RetrieveAPIView):
    serializer_class = StudioJobSerializer

    def get_queryset(self):
        return StudioJob.objects.filter(user=self.request.user)
