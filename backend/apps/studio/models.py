from django.conf import settings
from django.db import models


class StudioJob(models.Model):
    class Kind(models.TextChoices):
        MASTER = 'master', 'Mastering IA'
        STEMS = 'stems', 'Separar stems'
        METADATA = 'metadata', 'Analizar metadata'
        COVER = 'cover', 'Carátula'

    class Status(models.TextChoices):
        QUEUED = 'queued', 'Queued'
        RUNNING = 'running', 'Running'
        DONE = 'done', 'Done'
        FAILED = 'failed', 'Failed'

    CREDIT_COST = {
        Kind.MASTER: 1,
        Kind.STEMS: 3,
        Kind.METADATA: 1,
        Kind.COVER: 2,
    }

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='studio_jobs',
    )
    track = models.ForeignKey(
        'tracks.Track',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='studio_jobs',
    )
    kind = models.CharField(max_length=16, choices=Kind.choices)
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.QUEUED
    )
    credits_cost = models.PositiveIntegerField(default=1)
    outputs = models.JSONField(default=dict, blank=True)
    error = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('-created_at',)

    @classmethod
    def credit_cost_for(cls, kind: str) -> int:
        from .domain import cost_for

        return cost_for(kind)

    def __str__(self) -> str:
        return f'#{self.pk} {self.kind} ({self.status})'
