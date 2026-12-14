from django.urls import path

from .views import StudioJobDetailView, StudioJobListCreateView

urlpatterns = [
    path('jobs/', StudioJobListCreateView.as_view(), name='studio-job-list'),
    path('jobs/<int:pk>/', StudioJobDetailView.as_view(), name='studio-job-detail'),
]
