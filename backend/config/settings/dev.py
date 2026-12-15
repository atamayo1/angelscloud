"""Development settings."""
from .base import *

DEBUG = True
ALLOW_AUDIO_STUB = True
ALLOWED_HOSTS = ['*']
CORS_ALLOW_ALL_ORIGINS = True

# Ejecuta las tareas Celery en el mismo proceso (no requiere worker local).
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = False

ALLOW_PAYMENT_STUB = True
