from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from .models import Track


class TrackSerializer(serializers.ModelSerializer):
    artist_slug = serializers.SerializerMethodField()

    class Meta:
        model = Track
        fields = (
            'id',
            'title',
            'audio',
            'duration',
            'bpm',
            'musical_key',
            'lufs',
            'status',
            'is_public',
            'artist_slug',
            'created_at',
        )
        read_only_fields = (
            'duration',
            'bpm',
            'musical_key',
            'lufs',
            'status',
            'artist_slug',
            'created_at',
        )

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_artist_slug(self, obj):
        return obj.artist.slug if obj.artist_id else None
