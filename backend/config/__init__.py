"""AngelsCloud project package.

Ensures the Celery app is loaded with Django so shared_task discovery works.
"""
from .celery import app as celery_app

__all__ = ('celery_app',)
