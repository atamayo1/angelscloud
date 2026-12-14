from rest_framework import generics
from rest_framework.parsers import FormParser, MultiPartParser

from apps.artists.models import Artist

from .models import Track
from .serializers import TrackSerializer


class TrackListCreateView(generics.ListCreateAPIView):
    serializer_class = TrackSerializer
    parser_classes = (MultiPartParser, FormParser)

    def get_queryset(self):
        return Track.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class TrackDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TrackSerializer

    def get_queryset(self):
        return Track.objects.filter(user=self.request.user)

    def perform_update(self, serializer):
        track = serializer.save()
        if track.is_public and track.artist_id is None:
            artist, _ = Artist.objects.get_or_create(
                user=track.user,
                defaults={'name': track.user.username},
            )
            track.artist = artist
            track.save(update_fields=['artist'])

