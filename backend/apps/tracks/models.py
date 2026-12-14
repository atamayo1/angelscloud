from django.conf import settings
from django.db import models


class Track(models.Model):
    class Status(models.TextChoices):
        UPLOADED = 'uploaded', 'Uploaded'
        PROCESSING = 'processing', 'Processing'
        READY = 'ready', 'Ready'
        FAILED = 'failed', 'Failed'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='tracks',
    )
    artist = models.ForeignKey(
        'artists.Artist',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tracks',
    )
    title = models.CharField(max_length=200)
    audio = models.FileField(upload_to='tracks/', blank=True)
    duration = models.FloatField(null=True, blank=True)
    bpm = models.FloatField(null=True, blank=True)
    musical_key = models.CharField(max_length=16, blank=True)
    lufs = models.FloatField(null=True, blank=True)
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.UPLOADED
    )
    is_public = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)

    def __str__(self) -> str:
        return self.title
