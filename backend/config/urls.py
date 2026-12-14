"""Root URL configuration for AngelsCloud."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
)

from apps.common.views import RootView

urlpatterns = [
    path('', RootView.as_view(), name='root'),
    path('admin/', admin.site.urls),
    path('api/', include('apps.common.urls')),
    path('api/auth/', include('apps.accounts.urls')),
    path('api/artists/', include('apps.artists.urls')),
    path('api/tracks/', include('apps.tracks.urls')),
    path('api/studio/', include('apps.studio.urls')),
    path('api/billing/', include('apps.billing.urls')),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path(
        'api/docs/',
        SpectacularSwaggerView.as_view(url_name='schema'),
        name='swagger-ui',
    ),
]

if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL, document_root=settings.MEDIA_ROOT
    )
