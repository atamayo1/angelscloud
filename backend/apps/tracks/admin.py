from django.contrib import admin

from .models import Track


@admin.register(Track)
class TrackAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'status', 'bpm', 'created_at')
    list_filter = ('status',)
    search_fields = ('title', 'user__username')
