"""Django ORM adapter implementing the WebhookRepository port."""
from __future__ import annotations

from ..models import WebhookEvent


class DjangoWebhookRepository:
    def record(self, *, provider: str, external_id: str, payload: dict) -> bool:
        _, created = WebhookEvent.objects.get_or_create(
            provider=provider,
            external_id=external_id,
            defaults={'payload': payload, 'processed': True},
        )
        return created
