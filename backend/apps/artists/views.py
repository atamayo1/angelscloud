from django.db import models
from rest_framework import generics
from rest_framework.permissions import AllowAny

from .models import Artist
from .serializers import ArtistSerializer, PublicArtistSerializer


class ArtistListView(generics.ListAPIView):
    serializer_class = ArtistSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    def get_queryset(self):
        qs = (
            Artist.objects.filter(tracks__is_public=True)
            .distinct()
            .annotate(
                total_plays_sort=models.Sum(
                    'tracks__play_count', filter=models.Q(tracks__is_public=True)
                )
            )
            .order_by('-total_plays_sort', 'name')
        )
        q = (self.request.query_params.get('q') or '').strip()
        if q:
            qs = qs.filter(
                models.Q(name__icontains=q)
                | models.Q(slug__icontains=q)
                | models.Q(user__username__icontains=q)
            )
        return qs


class ArtistDetailView(generics.RetrieveAPIView):
    queryset = Artist.objects.all()
    serializer_class = PublicArtistSerializer
    lookup_field = 'slug'
    permission_classes = [AllowAny]
    authentication_classes = []


class ArtistMeView(generics.RetrieveUpdateAPIView):
    serializer_class = ArtistSerializer

    def get_object(self):
        artist, _ = Artist.objects.get_or_create(
            user=self.request.user,
            defaults={'name': self.request.user.username},
        )
        return artist
