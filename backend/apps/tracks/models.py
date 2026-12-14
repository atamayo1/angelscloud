from django.conf import settings
from django.db import models


class Track(models.Model):
    class Status(models.TextChoices):
        UPLOADED = 'uploaded', 'Uploaded'
        PROCESSING = 'processing', 'Processing'
        READY = 'ready', 'Ready'
        FAILED = 'failed', 'Failed'

    class Genre(models.TextChoices):
        REGGAETON = 'reggaeton', 'Reggaetón'
        DANCEHALL = 'dancehall', 'Dancehall'
        URBANO = 'urbano', 'Latin Urban'
        AFRO_HOUSE = 'afro_house', 'Afro House'
        TECH_HOUSE = 'tech_house', 'Tech House'
        AFROBEAT = 'afrobeat', 'Afrobeat'
        ELECTRONICA = 'electronica', 'Electrónica'
        HIPHOP = 'hiphop', 'Hip Hop'
        RNB = 'rnb', 'R&B'
        POP = 'pop', 'Pop'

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
    genre = models.CharField(
        max_length=24, choices=Genre.choices, default=Genre.URBANO, db_index=True
    )
    description = models.TextField(blank=True)
    play_count = models.PositiveIntegerField(default=0, db_index=True)
    # Picos de waveform precomputados (0..1) para renderizar sin decodificar.
    waveform_peaks = models.JSONField(default=list, blank=True)
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.UPLOADED
    )
    is_public = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)

    def __str__(self) -> str:
        return self.title


class TrackLike(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='track_likes',
    )
    track = models.ForeignKey(
        Track, on_delete=models.CASCADE, related_name='likes'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)
        constraints = [
            models.UniqueConstraint(
                fields=('user', 'track'), name='unique_track_like'
            )
        ]


class ListeningEvent(models.Model):
    """Registro de una reproducción iniciada (historial + recientes)."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='listening_events',
    )
    track = models.ForeignKey(
        Track, on_delete=models.CASCADE, related_name='listening_events'
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ('-created_at',)


class Playlist(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='playlists',
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    is_public = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)

    def __str__(self) -> str:
        return self.title


class PlaylistTrack(models.Model):
    playlist = models.ForeignKey(
        Playlist, on_delete=models.CASCADE, related_name='items'
    )
    track = models.ForeignKey(
        Track, on_delete=models.CASCADE, related_name='playlist_items'
    )
    position = models.PositiveIntegerField()
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('position',)
        constraints = [
            models.UniqueConstraint(
                fields=('playlist', 'track'), name='unique_playlist_track'
            )
        ]
