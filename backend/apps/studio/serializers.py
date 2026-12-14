from rest_framework import serializers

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
