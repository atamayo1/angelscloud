from rest_framework import generics
from rest_framework.parsers import FormParser, MultiPartParser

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
