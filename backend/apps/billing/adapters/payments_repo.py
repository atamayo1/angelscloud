"""Django ORM adapter implementing the PaymentRepository port."""
from __future__ import annotations

from django.db import transaction

from ..application.ports import PaymentRecord
from ..models import Payment


def _to_record(payment: Payment) -> PaymentRecord:
    return PaymentRecord(
        id=payment.pk,
        user=payment.user,
        credits=payment.credits,
        status=payment.status,
        amount_cop=payment.amount_cop,
        reference=payment.external_ref,
    )


class DjangoPaymentRepository:
    def get(self, payment_id: int | str) -> PaymentRecord | None:
        try:
            pk = int(payment_id)
        except (TypeError, ValueError):
            return None
        payment = Payment.objects.filter(pk=pk).first()
        return _to_record(payment) if payment else None

    @transaction.atomic
    def approve(self, payment_id: int) -> tuple[PaymentRecord, bool]:
        payment = Payment.objects.select_for_update().get(pk=payment_id)
        changed = payment.status == Payment.Status.PENDING
        if changed:
            payment.status = Payment.Status.APPROVED
            payment.save(update_fields=['status'])
        return _to_record(payment), changed
