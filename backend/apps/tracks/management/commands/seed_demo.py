"""Datos demo de desarrollo: artistas ficticios/de ejemplo y audio generado.

El audio se sintetiza localmente (tonos WAV originales) — nunca se usa música
comercial sin licencia. Las cuentas demo son obvias (`demo_*`) y el comando
se niega a correr en producción sin `--allow-production` explícito.
"""
import io
import math
import wave
from array import array

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError
from django.utils.text import slugify

from apps.artists.models import Artist
from apps.tracks.models import Playlist, PlaylistTrack, Track

User = get_user_model()
SR = 22050
SECONDS = 16


def synth_demo_audio(root_hz: float) -> tuple[bytes, list[float], float]:
    """Genera un loop pad+arpegio y devuelve (wav_bytes, peaks, duración)."""
    frames = SR * SECONDS
    samples = array('h', bytes(2 * frames))
    progression = [0, -4, 3, -2]  # semitonos relativos a la raíz
    arp_ratios = [2.0, 3.0, 4.0, 3.0]
    for i in range(frames):
        t = i / SR
        bar = int(t // 2) % 4
        f = root_hz * (2 ** (progression[bar] / 12))
        val = (
            0.20 * math.sin(2 * math.pi * f * t)
            + 0.11 * math.sin(2 * math.pi * f * 1.5 * t)
            + 0.09 * math.sin(2 * math.pi * f * 2 * t)
        )
        step = int(t // 0.25)
        arp_f = f * arp_ratios[step % 4]
        env = math.exp(-((t % 0.25) * 6))
        val += 0.22 * env * math.sin(2 * math.pi * arp_f * t)
        samples[i] = int(max(-1.0, min(1.0, val)) * 32767 * 0.8)

    blocks = 120
    per = max(1, frames // blocks)
    peaks = [
        round(max(abs(v) for v in samples[i * per:(i + 1) * per]) / 32767, 3)
        for i in range(blocks)
    ]
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(SR)
        wav.writeframes(samples.tobytes())
    return buf.getvalue(), peaks, float(SECONDS)


ARTISTS = [
    {
        'username': 'demo_tonyar',
        'name': 'TonyAR',
        'bio': 'Dancehall y urbano latino. Artista demo de desarrollo.',
        'tracks': [
            ('Exotiqueo', Track.Genre.REGGAETON, 92, 'Am', 110.0, 128),
            ('Body On Repeat', Track.Genre.DANCEHALL, 102, 'F#m', 92.5, 96),
            ('Solsticio (Demo)', Track.Genre.AFRO_HOUSE, 122, 'Cm', 130.8, 41),
        ],
    },
    {
        'username': 'demo_aureonik',
        'name': 'AUREONIK',
        'bio': 'Electrónica y afro house. Artista demo de desarrollo.',
        'tracks': [
            ('Good Girls Go Bad', Track.Genre.TECH_HOUSE, 126, 'Gm', 98.0, 110),
            ('Lose Control', Track.Genre.AFRO_HOUSE, 120, 'Dm', 146.8, 87),
            ('Orbital Dust (Demo)', Track.Genre.ELECTRONICA, 128, 'Em', 164.8, 33),
        ],
    },
    {
        'username': 'demo_nova',
        'name': 'Nova Reyes',
        'bio': 'Pop y R&B. Artista demo de desarrollo.',
        'tracks': [
            ('Marea Alta (Demo)', Track.Genre.POP, 104, 'G', 196.0, 64),
            ('Fuego Lento (Demo)', Track.Genre.RNB, 86, 'Dm', 146.8, 52),
        ],
    },
]


class Command(BaseCommand):
    help = 'Siembra el catálogo demo (artistas y audio generado) para desarrollo.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--allow-production',
            action='store_true',
            help='Permite correrlo fuera de DEBUG (solo datos demo, reversible).',
        )

    def handle(self, *args, **options):
        if not settings.DEBUG and not options['allow_production']:
            raise CommandError(
                'seed_demo está bloqueado fuera de DEBUG. '
                'Usa --allow-production solo si entiendes que crea cuentas demo.'
            )
        created_tracks = []
        for spec in ARTISTS:
            user, _ = User.objects.get_or_create(
                username=spec['username'],
                defaults={'email': f"{spec['username']}@example.invalid"},
            )
            user.set_password('demo12345!')
            user.save(update_fields=['password'])
            artist, _ = Artist.objects.update_or_create(
                user=user,
                defaults={'name': spec['name'], 'bio': spec['bio']},
            )
            for title, genre, bpm, key, root, plays in spec['tracks']:
                track, _ = Track.objects.update_or_create(
                    user=user,
                    title=title,
                    defaults={
                        'artist': artist,
                        'genre': genre,
                        'bpm': bpm,
                        'musical_key': key,
                        'play_count': plays,
                        'is_public': True,
                        'status': Track.Status.READY,
                    },
                )
                if not track.audio:
                    wav, peaks, duration = synth_demo_audio(root)
                    path = f'tracks/demo/{slugify(title)}.wav'
                    if not default_storage.exists(path):
                        default_storage.save(path, ContentFile(wav))
                    track.audio = path
                    track.waveform_peaks = peaks
                    track.duration = duration
                    track.save(update_fields=['audio', 'waveform_peaks', 'duration'])
                created_tracks.append(track)
            self.stdout.write(f"Artista demo: {spec['name']}")

        owner = User.objects.get(username='demo_tonyar')
        playlist, _ = Playlist.objects.update_or_create(
            user=owner,
            title='Paradise Picks — Demo',
            defaults={
                'description': 'Selección demo para probar descubrimiento y playlists.',
                'is_public': True,
            },
        )
        PlaylistTrack.objects.filter(playlist=playlist).delete()
        picks = [t for t in created_tracks if t.title in
                 ('Exotiqueo', 'Marea Alta (Demo)', 'Lose Control')]
        for i, track in enumerate(picks, start=1):
            PlaylistTrack.objects.create(
                playlist=playlist, track=track, position=i
            )
        self.stdout.write(self.style.SUCCESS(
            f'Seed demo listo: {len(created_tracks)} tracks, '
            f"playlist '{playlist.title}' con {len(picks)} canciones."
        ))
