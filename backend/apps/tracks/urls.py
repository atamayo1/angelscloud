from django.urls import path

from .views import (
    LikedTracksView,
    PlaylistDetailView,
    PlaylistListCreateView,
    PlaylistTrackAddView,
    PlaylistTrackRemoveView,
    RecentlyPlayedView,
    RegisterPlayView,
    TrackDetailView,
    TrackListCreateView,
    TrackLikeToggleView,
)

urlpatterns = [
    path('', TrackListCreateView.as_view(), name='track-list'),
    path('liked/', LikedTracksView.as_view(), name='track-liked'),
    path('recently-played/', RecentlyPlayedView.as_view(), name='track-recent'),
    path('<int:pk>/', TrackDetailView.as_view(), name='track-detail'),
    path('<int:pk>/like/', TrackLikeToggleView.as_view(), name='track-like'),
    path('<int:pk>/play/', RegisterPlayView.as_view(), name='track-play'),
    path('playlists/', PlaylistListCreateView.as_view(), name='playlist-list'),
    path('playlists/<int:pk>/', PlaylistDetailView.as_view(), name='playlist-detail'),
    path(
        'playlists/<int:pk>/tracks/',
        PlaylistTrackAddView.as_view(),
        name='playlist-add-track',
    ),
    path(
        'playlists/<int:pk>/tracks/<int:track_id>/',
        PlaylistTrackRemoveView.as_view(),
        name='playlist-remove-track',
    ),
]
