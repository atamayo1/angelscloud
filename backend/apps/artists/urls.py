from django.urls import path

from .views import ArtistDetailView, ArtistListView, ArtistMeView

urlpatterns = [
    path('', ArtistListView.as_view(), name='artist-list'),
    path('me/', ArtistMeView.as_view(), name='artist-me'),
    path('<slug:slug>/', ArtistDetailView.as_view(), name='artist-detail'),
]
