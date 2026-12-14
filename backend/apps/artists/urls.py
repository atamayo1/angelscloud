from django.urls import path

from .views import ArtistDetailView, ArtistListCreateView

urlpatterns = [
    path('', ArtistListCreateView.as_view(), name='artist-list'),
    path('<slug:slug>/', ArtistDetailView.as_view(), name='artist-detail'),
]
