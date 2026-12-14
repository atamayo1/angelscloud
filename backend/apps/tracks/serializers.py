from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from .models import Playlist, Track


class TrackSerializer(serializers.ModelSerializer):
    artist_slug = serializers.SerializerMethodField()
    artist_name = serializers.SerializerMethodField()
    likes_count = serializers.SerializerMethodField()
    liked_by_me = serializers.SerializerMethodField()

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
            'genre',
            'description',
            'play_count',
            'likes_count',
            'liked_by_me',
            'waveform_peaks',
            'status',
            'is_public',
            'artist_slug',
            'artist_name',
            'created_at',
        )
        read_only_fields = (
            'duration',
            'bpm',
            'musical_key',
            'lufs',
            'play_count',
            'waveform_peaks',
            'status',
        )

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_artist_slug(self, obj):
        return obj.artist.slug if obj.artist_id else None

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_artist_name(self, obj):
        return obj.artist.name if obj.artist_id else None

    @extend_schema_field(serializers.IntegerField())
    def get_likes_count(self, obj):
        # Usa la precarga de `likes` cuando el queryset la incluye.
        return obj.likes.count()

    @extend_schema_field(serializers.BooleanField())
    def get_liked_by_me(self, obj):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if user is None or not user.is_authenticated:
            return False
        return any(like.user_id == user.pk for like in obj.likes.all())


class LikeToggleSerializer(serializers.Serializer):
    liked = serializers.BooleanField()
    likes_count = serializers.IntegerField()


class PlayRegisterSerializer(serializers.Serializer):
    play_count = serializers.IntegerField()


class PlaylistSerializer(serializers.ModelSerializer):
    track_count = serializers.SerializerMethodField()

    class Meta:
        model = Playlist
        fields = (
            'id',
            'user',
            'title',
            'description',
            'is_public',
            'track_count',
            'created_at',
        )
        read_only_fields = ('id', 'user', 'created_at')

    @extend_schema_field(serializers.IntegerField())
    def get_track_count(self, obj):
        return obj.items.count()


class PlaylistDetailSerializer(PlaylistSerializer):
    tracks = serializers.SerializerMethodField()

    class Meta(PlaylistSerializer.Meta):
        fields = (*PlaylistSerializer.Meta.fields, 'tracks')

    @extend_schema_field(TrackSerializer(many=True))
    def get_tracks(self, obj):
        from .models import PlaylistTrack

        ordered = [
            row.track
            for row in PlaylistTrack.objects.filter(playlist=obj)
            .select_related('track', 'track__artist')
            .order_by('position')
        ]
        return TrackSerializer(ordered, many=True, context=self.context).data
