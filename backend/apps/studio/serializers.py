from rest_framework import serializers

from apps.tracks.models import Track

from .models import StudioJob


class StudioJobSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudioJob
        fields = (
            'id',
            'track',
            'kind',
            'status',
            'credits_cost',
            'outputs',
            'error',
            'created_at',
            'updated_at',
        )
        read_only_fields = fields


class StudioJobCreateSerializer(serializers.Serializer):
    kind = serializers.CharField()
    audio = serializers.FileField(required=False, allow_null=True)
    track = serializers.PrimaryKeyRelatedField(
        queryset=Track.objects.all(), required=False, allow_null=True
    )
