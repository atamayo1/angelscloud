from django.urls import path

from .views import TrackDetailView, TrackListCreateView

urlpatterns = [
    path('', TrackListCreateView.as_view(), name='track-list'),
    path('<int:pk>/', TrackDetailView.as_view(), name='track-detail'),
]
