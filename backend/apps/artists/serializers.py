from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.tracks.serializers import TrackSerializer

from .models import Artist


class ArtistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Artist
        fields = ('id', 'name', 'slug', 'bio', 'created_at')
        read_only_fields = ('slug', 'created_at')


class PublicArtistSerializer(ArtistSerializer):
    tracks = serializers.SerializerMethodField()

    class Meta(ArtistSerializer.Meta):
        fields = (*ArtistSerializer.Meta.fields, 'tracks')

    @extend_schema_field(TrackSerializer(many=True))
    def get_tracks(self, obj):
        published = obj.tracks.filter(is_public=True).order_by('-created_at')
        return TrackSerializer(
            published, many=True, context=self.context
        ).data
