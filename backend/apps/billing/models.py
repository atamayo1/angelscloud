from django.conf import settings
from django.db import models


class Wallet(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='wallet',
    )
    credits = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f'{self.user} · {self.credits} créditos'


class CreditPack(models.Model):
    code = models.SlugField(unique=True)
    name = models.CharField(max_length=120)
    credits = models.PositiveIntegerField()
    price_cop = models.PositiveIntegerField(help_text='Precio en pesos colombianos')
    active = models.BooleanField(default=True)

    def __str__(self) -> str:
        return f'{self.name} ({self.credits} créditos)'


class Payment(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='payments',
    )
    provider = models.CharField(max_length=32, default='mercadopago')
    external_ref = models.CharField(max_length=128, blank=True)
    amount_cop = models.PositiveIntegerField(default=0)
    credits = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.PENDING
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f'{self.user} · {self.amount_cop} COP · {self.status}'


class WebhookEvent(models.Model):
    provider = models.CharField(max_length=32)
    external_id = models.CharField(max_length=128)
    payload = models.JSONField(default=dict)
    processed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('provider', 'external_id')

    def __str__(self) -> str:
        return f'{self.provider}:{self.external_id}'
