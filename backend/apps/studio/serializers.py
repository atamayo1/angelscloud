from django.core.files.storage import default_storage
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.tracks.models import Track

from .models import StudioJob


class StudioJobSerializer(serializers.ModelSerializer):
    source_audio = serializers.SerializerMethodField()

    class Meta:
        model = StudioJob
        fields = (
            'id',
            'track',
            'source_audio',
            'kind',
            'status',
            'credits_cost',
            'outputs',
            'error',
            'created_at',
            'updated_at',
        )
        read_only_fields = fields

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Generar enlaces frescos al abrir el trabajo, nunca persistir la firma.
        prefix = f'outputs/{instance.pk}/'
        data['outputs'] = {
            name: default_storage.url(value) if (
                isinstance(value, str) and value.startswith(prefix)
                and value == f'{prefix}{name}.wav'
                and name in {'master', 'vocals', 'drums', 'bass', 'other'}
            ) else value
            for name, value in (instance.outputs or {}).items()
        }
        return data

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_source_audio(self, obj):
        audio = obj.track.audio if obj.track else None
        if not audio:
            return None
        request = self.context.get('request')
        return request.build_absolute_uri(audio.url) if request else audio.url


class StudioJobCreateSerializer(serializers.Serializer):
    kind = serializers.CharField()
    audio = serializers.FileField(required=False, allow_null=True)
    track = serializers.PrimaryKeyRelatedField(
        queryset=Track.objects.all(), required=False, allow_null=True
    )
