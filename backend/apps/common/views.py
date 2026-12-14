from django.conf import settings
from django.views.generic import TemplateView
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import HealthSerializer


class RootView(TemplateView):
    """Portada visual de la API en la raíz del dominio (accesos + Swagger)."""

    template_name = 'common/root.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['version'] = settings.APP_VERSION
        context['service'] = 'angelscloud-api'
        return context


class HealthView(APIView):
    """Liveness/readiness probe. No auth required."""

    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(responses=HealthSerializer)
    def get(self, request):
        return Response(
            {
                'status': 'ok',
                'service': 'angelscloud-api',
                'version': settings.APP_VERSION,
            }
        )
