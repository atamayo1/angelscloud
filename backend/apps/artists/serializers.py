from rest_framework import serializers

from .models import Artist


class ArtistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Artist
        fields = ('id', 'name', 'slug', 'bio', 'created_at')
        read_only_fields = ('slug', 'created_at')
