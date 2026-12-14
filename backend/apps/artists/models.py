from django.conf import settings
from django.db import models
from django.utils.text import slugify


class Artist(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='artist',
    )
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    bio = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name) or f'artist-{self.pk or "new"}'
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.name
