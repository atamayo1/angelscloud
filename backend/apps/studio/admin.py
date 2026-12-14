from django.contrib import admin

from .models import StudioJob


@admin.register(StudioJob)
class StudioJobAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'kind', 'status', 'credits_cost', 'created_at')
    list_filter = ('kind', 'status')
    search_fields = ('user__username',)
