from rest_framework import generics

from .models import Artist
from .serializers import ArtistSerializer


class ArtistListCreateView(generics.ListCreateAPIView):
    queryset = Artist.objects.all().order_by('name')
    serializer_class = ArtistSerializer


class ArtistDetailView(generics.RetrieveAPIView):
    queryset = Artist.objects.all()
    serializer_class = ArtistSerializer
    lookup_field = 'slug'
