from rest_framework import serializers

from .models import Track


class TrackSerializer(serializers.ModelSerializer):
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
            'created_at',
        )
        read_only_fields = (
            'duration',
            'bpm',
            'musical_key',
            'lufs',
            'status',
            'created_at',
        )
