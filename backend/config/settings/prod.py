"""Production settings (Heroku)."""
from .base import *

DEBUG = False

SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 3600
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True

# Heroku dinámico: añade el host de la app automáticamente.
_allowed = list(ALLOWED_HOSTS)
if '.herokuapp.com' not in _allowed:
    _allowed.append('.herokuapp.com')
ALLOWED_HOSTS = _allowed

CSRF_TRUSTED_ORIGINS = env('CSRF_TRUSTED_ORIGINS', default=[])
