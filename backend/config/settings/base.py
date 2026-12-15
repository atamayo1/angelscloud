"""Base settings shared by all environments."""
import ssl
from pathlib import Path

import dj_database_url
import environ

BASE_DIR = Path(__file__).resolve().parents[2]

env = environ.Env(
    DEBUG=(bool, False),
    ALLOWED_HOSTS=(list, ['localhost', '127.0.0.1']),
    CORS_ALLOWED_ORIGINS=(list, ['http://localhost:5173']),
)
if (BASE_DIR / '.env').exists():
    environ.Env.read_env(BASE_DIR / '.env')

APP_VERSION = '0.1.0'

SECRET_KEY = env(
    'SECRET_KEY',
    default='dev-insecure-key-please-change-me-0123456789abcdef',
)
DEBUG = env('DEBUG')
ALLOWED_HOSTS = env('ALLOWED_HOSTS')

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    # third-party
    'rest_framework',
    'corsheaders',
    'drf_spectacular',
    # local apps
    'apps.common',
    'apps.accounts',
    'apps.artists',
    'apps.tracks',
    'apps.studio',
    'apps.billing',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'
ASGI_APPLICATION = 'config.asgi.application'

DATABASES = {
    'default': dj_database_url.config(
        default=f"sqlite:///{BASE_DIR / 'db.sqlite3'}",
        conn_max_age=600,
    )
}

AUTH_USER_MODEL = 'accounts.User'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'es-co'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STORAGES = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage'
    },
}

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# --- CORS ---------------------------------------------------------------
CORS_ALLOWED_ORIGINS = env('CORS_ALLOWED_ORIGINS')
CORS_ALLOW_CREDENTIALS = True

# --- DRF ----------------------------------------------------------------
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
    'DEFAULT_THROTTLE_CLASSES': (
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle',
    ),
    'DEFAULT_THROTTLE_RATES': {'anon': '60/min', 'user': '120/min'},
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
}

SPECTACULAR_SETTINGS = {
    'TITLE': 'AngelsCloud API',
    'DESCRIPTION': 'El Paraíso Musical — API del Estudio con IA.',
    'VERSION': APP_VERSION,
    'SERVE_INCLUDE_SCHEMA': False,
}

# --- Celery -------------------------------------------------------------
REDIS_URL = env('REDIS_URL', default='redis://localhost:6379/0')
CELERY_BROKER_URL = REDIS_URL
CELERY_RESULT_BACKEND = REDIS_URL
if REDIS_URL.startswith('rediss://'):
    # Heroku Redis entrega URLs rediss:// (TLS) con certificado de una CA
    # privada, no verificable contra el trust store del sistema: kombu exige
    # declarar ssl_cert_reqs y CERT_NONE es lo soportado para este servicio
    # (la conexión viaja por la red privada de Heroku).
    _redis_ssl = {'ssl_cert_reqs': ssl.CERT_NONE}
    CELERY_BROKER_USE_SSL = _redis_ssl
    CELERY_REDIS_BACKEND_USE_SSL = _redis_ssl
CELERY_TASK_SERIALIZER = 'json'
CELERY_ACCEPT_CONTENT = ['json']
CELERY_TIMEZONE = TIME_ZONE

# El simulador se habilita exclusivamente en los settings de desarrollo.
AUDIO_SERVICE_URL = env('AUDIO_SERVICE_URL', default='')
ALLOW_AUDIO_STUB = False
AUDIO_SIGNING_KEY = env('AUDIO_SIGNING_KEY', default='')
FRONTEND_URL = env('FRONTEND_URL', default='https://angelscloud.netlify.app')
MERCADOPAGO_ACCESS_TOKEN = env('MERCADOPAGO_ACCESS_TOKEN', default='')
MERCADOPAGO_WEBHOOK_SECRET = env('MERCADOPAGO_WEBHOOK_SECRET', default='')
MERCADOPAGO_COLLECTOR_ID = env('MERCADOPAGO_COLLECTOR_ID', default='')

# URL pública del backend (para pasar URLs absolutas de audio al Audio Service).
BACKEND_BASE_URL = env('BACKEND_BASE_URL', default='http://localhost:8000')

# Pagos (Mercado Pago). Base del init_point de Checkout Pro.
MERCADOPAGO_CHECKOUT_BASE = env(
    'MERCADOPAGO_CHECKOUT_BASE',
    default='https://sandbox.mercadopago.com/checkout',
)
# En sandbox se habilita la confirmación local de pagos (sin webhook real).
MERCADOPAGO_SANDBOX = env.bool('MERCADOPAGO_SANDBOX', default=True)

# --- Cloudflare R2 / S3 (django-storages) -------------------------------
R2_BUCKET = env('R2_BUCKET', default='')
if R2_BUCKET:
    STORAGES['default'] = {
        'BACKEND': 'storages.backends.s3.S3Storage',
        'OPTIONS': {
            'bucket_name': R2_BUCKET,
            'access_key': env('R2_ACCESS_KEY_ID', default=''),
            'secret_key': env('R2_SECRET_ACCESS_KEY', default=''),
            'endpoint_url': env('R2_ENDPOINT_URL', default=''),
            'region_name': env('R2_REGION', default='auto'),
            'default_acl': None,
            'querystring_auth': True,
            'signature_version': 's3v4',
            'addressing_style': 'path',
            'querystring_expire': 3600,
            'file_overwrite': False,
        },
    }

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {'console': {'class': 'logging.StreamHandler'}},
    'root': {'handlers': ['console'], 'level': 'INFO'},
}

ALLOW_PAYMENT_STUB = False
