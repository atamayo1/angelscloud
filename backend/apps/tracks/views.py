from django.db.models import F, Max, Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import generics, serializers, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.artists.models import Artist

from .models import (
    ListeningEvent,
    Playlist,
    PlaylistTrack,
    Track,
    TrackLike,
)
from .serializers import (
    LikeToggleSerializer,
    PlayRegisterSerializer,
    PlaylistDetailSerializer,
    PlaylistSerializer,
    TrackSerializer,
)


def _visible_tracks(request):
    """Tracks públicos + los propios si hay sesión (base de todo el catálogo)."""
    qs = (
        Track.objects.select_related('artist')
        .prefetch_related('likes')
        .filter(is_public=True)
    )
    user = getattr(request, 'user', None)
    if user is not None and user.is_authenticated:
        qs = Track.objects.select_related('artist').prefetch_related('likes').filter(
            Q(is_public=True) | Q(user=user)
        )
    return qs


class TrackListCreateView(generics.ListCreateAPIView):
    serializer_class = TrackSerializer
    parser_classes = (MultiPartParser, FormParser)
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        request = self.request
        user = getattr(request, 'user', None)
        if request.query_params.get('scope') == 'mine':
            if user is None or not user.is_authenticated:
                return Track.objects.none()
            qs = (
                Track.objects.select_related('artist')
                .prefetch_related('likes')
                .filter(user=user)
            )
        else:
            qs = _visible_tracks(request)

        q = (request.query_params.get('q') or '').strip()
        if q:
            qs = qs.filter(
                Q(title__icontains=q)
                | Q(artist__name__icontains=q)
                | Q(artist__slug__icontains=q)
                | Q(user__username__icontains=q)
            )
        genre = (request.query_params.get('genre') or '').strip()
        if genre:
            qs = qs.filter(genre=genre)
        ordering = request.query_params.get('ordering') or ''
        if ordering in ('-play_count', '-created_at', 'created_at', 'play_count'):
            qs = qs.order_by(ordering)
        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class TrackDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TrackSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        if self.request.method == 'GET':
            return _visible_tracks(self.request)
        return Track.objects.filter(user=self.request.user)

    def perform_update(self, serializer):
        track = serializer.save()
        if track.is_public and track.artist_id is None:
            artist, _ = Artist.objects.get_or_create(
                user=track.user,
                defaults={'name': track.user.username},
            )
            track.artist = artist
            track.save(update_fields=['artist'])


class TrackLikeToggleView(APIView):
    @extend_schema(request=None, responses=LikeToggleSerializer)
    def post(self, request, pk):
        track = get_object_or_404(_visible_tracks(request), pk=pk)
        like, created = TrackLike.objects.get_or_create(user=request.user, track=track)
        if not created:
            like.delete()
        # Consulta fresca: la caché de prefetch de `track.likes` queda obsoleta.
        likes_count = TrackLike.objects.filter(track=track).count()
        return Response({'liked': created, 'likes_count': likes_count})


class RegisterPlayView(APIView):
    @extend_schema(request=None, responses=PlayRegisterSerializer)
    def post(self, request, pk):
        track = get_object_or_404(_visible_tracks(request), pk=pk)
        ListeningEvent.objects.create(user=request.user, track=track)
        Track.objects.filter(pk=track.pk).update(play_count=F('play_count') + 1)
        play_count = Track.objects.values_list('play_count', flat=True).get(pk=track.pk)
        return Response({'play_count': play_count})


def _serialize_tracks_in_order(request, tracks):
    return TrackSerializer(tracks, many=True, context={'request': request}).data


class LikedTracksView(APIView):
    @extend_schema(responses=TrackSerializer(many=True))
    def get(self, request):
        likes = (
            TrackLike.objects.filter(user=request.user)
            .select_related('track', 'track__artist')
            .order_by('-created_at')
        )
        tracks = [like.track for like in likes]
        return Response(_serialize_tracks_in_order(request, tracks))


class RecentlyPlayedView(APIView):
    @extend_schema(responses=TrackSerializer(many=True))
    def get(self, request):
        events = (
            ListeningEvent.objects.filter(user=request.user)
            .order_by('-created_at')
            .values_list('track_id', flat=True)[:60]
        )
        seen: list[int] = []
        for track_id in events:
            if track_id not in seen:
                seen.append(track_id)
            if len(seen) >= 20:
                break
        by_id = {t.pk: t for t in _visible_tracks(request).filter(pk__in=seen)}
        tracks = [by_id[tid] for tid in seen if tid in by_id]
        return Response(_serialize_tracks_in_order(request, tracks))


class PlaylistListCreateView(generics.ListCreateAPIView):
    serializer_class = PlaylistSerializer

    def get_queryset(self):
        return Playlist.objects.filter(user=self.request.user).prefetch_related('items')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class PlaylistDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return PlaylistDetailSerializer
        return PlaylistSerializer

    def get_queryset(self):
        if self.request.method == 'GET':
            user = getattr(self.request, 'user', None)
            qs = Playlist.objects.prefetch_related('items')
            if user is not None and user.is_authenticated:
                return qs.filter(Q(is_public=True) | Q(user=user))
            return qs.filter(is_public=True)
        return Playlist.objects.filter(user=self.request.user)


class PlaylistTrackAddView(APIView):
    @extend_schema(
        request=inline_serializer('PlaylistTrackInput', fields={'track_id': serializers.IntegerField()}),
        responses={201: PlaylistDetailSerializer},
    )
    def post(self, request, pk):
        playlist = get_object_or_404(
            Playlist.objects.filter(user=request.user), pk=pk
        )
        track_id = request.data.get('track_id')
        track = get_object_or_404(_visible_tracks(request), pk=track_id)
        if PlaylistTrack.objects.filter(playlist=playlist, track=track).exists():
            return Response(
                {'detail': 'Esa canción ya está en la playlist.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        max_pos = (
            PlaylistTrack.objects.filter(playlist=playlist)
            .aggregate(m=Max('position'))
            .get('m')
        ) or 0
        PlaylistTrack.objects.create(
            playlist=playlist, track=track, position=max_pos + 1
        )
        return Response(
            PlaylistDetailSerializer(playlist, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class PlaylistTrackRemoveView(APIView):
    @extend_schema(request=None, responses={204: None})
    def delete(self, request, pk, track_id):
        playlist = get_object_or_404(
            Playlist.objects.filter(user=request.user), pk=pk
        )
        deleted, _ = PlaylistTrack.objects.filter(
            playlist=playlist, track_id=track_id
        ).delete()
        if not deleted:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)
