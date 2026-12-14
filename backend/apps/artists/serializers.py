from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.tracks.serializers import TrackSerializer

from .models import Artist


class ArtistSerializer(serializers.ModelSerializer):
    track_count = serializers.SerializerMethodField()
    total_plays = serializers.SerializerMethodField()

    class Meta:
        model = Artist
        fields = (
            'id',
            'name',
            'slug',
            'bio',
            'track_count',
            'total_plays',
            'created_at',
        )
        read_only_fields = ('slug', 'created_at')

    @extend_schema_field(serializers.IntegerField())
    def get_track_count(self, obj):
        return obj.tracks.filter(is_public=True).count()

    @extend_schema_field(serializers.IntegerField())
    def get_total_plays(self, obj):
        from django.db.models import Sum

        total = obj.tracks.filter(is_public=True).aggregate(
            total=Sum('play_count')
        )['total']
        return total or 0


class PublicArtistSerializer(ArtistSerializer):
    tracks = serializers.SerializerMethodField()

    class Meta(ArtistSerializer.Meta):
        fields = (*ArtistSerializer.Meta.fields, 'tracks')

    @extend_schema_field(TrackSerializer(many=True))
    def get_tracks(self, obj):
        published = obj.tracks.filter(is_public=True).order_by(
            '-play_count', '-created_at'
        )
        return TrackSerializer(
            published, many=True, context=self.context
        ).data
