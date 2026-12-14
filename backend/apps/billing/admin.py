from django.contrib import admin

from .models import CreditPack, Payment, Wallet, WebhookEvent


@admin.register(Wallet)
class WalletAdmin(admin.ModelAdmin):
    list_display = ('user', 'credits', 'updated_at')
    search_fields = ('user__username',)


@admin.register(CreditPack)
class CreditPackAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'credits', 'price_cop', 'active')
    list_editable = ('active',)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'amount_cop', 'credits', 'status', 'created_at')
    list_filter = ('status', 'provider')


@admin.register(WebhookEvent)
class WebhookEventAdmin(admin.ModelAdmin):
    list_display = ('provider', 'external_id', 'processed', 'created_at')
