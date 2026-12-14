# Arquitectura — AngelsCloud

## Vista general

```
ReactTS (Netlify) ──REST/JWT──► Django+DRF (Heroku web dyno)
                                     │
              ┌──────────────────────┼───────────────────────┐
              ▼                      ▼                       ▼
        Heroku Postgres        Heroku Redis              Cloudflare R2
        (essential-0)          (mini, rediss://)         (pendiente credenciales)
                                     (broker Celery)
                                       ▼ encola
                         Celery worker (Heroku worker dyno)
                                       │ HTTP
                                       ▼
                         Modal Audio Service ── demucs / mastering / librosa
                                       ▼ resultados a R2
        Mercado Pago ──webhook──► Django (acredita créditos) [sandbox]
```

## Decisiones clave

- **Django sobre NestJS (2026-12-13):** framework más común/mantenible para un
  solo dev, Django Admin gratis, y un solo lenguaje (Python) para API + motor
  de audio/IA. Reescribir a NestJS/Prisma se descartó: no hay razón técnica
  que justifique tirar el backend desplegado y probado.
- **ML pesado fuera de Heroku:** el slug de Heroku no tolera torch/demucs bien
  y no hay GPU; Modal ejecuta el ML y Heroku solo orquesta vía Celery.
- **Hexagonal / Clean:** backend (`domain → application ports/use_cases →
  adapters`) y frontend (`domain → application → infrastructure →
  presentation`). Las dependencias apuntan al dominio en ambos lados.
- **Créditos, no suscripción (MVP):** packs de créditos con Mercado Pago;
  planes (Free/Plus/Pro/Label) quedan como configuración futura.
- **Player:** un único `HTMLAudioElement` singleton secuestrado por Zustand;
  la barra vive fuera del router y suena entre navegaciones. Waveform desde
  picos precomputados del backend (o decodificación real como fallback).
- **Redis TLS:** Heroku entrega `rediss://` con CA privada;
  `config/settings/base.py` declara `ssl_cert_reqs=CERT_NONE` para Celery.

## Backend (apps)

| App | Responsabilidad |
|---|---|
| `accounts` | Usuario custom, registro con bono de 5 créditos, JWT, `/me/` |
| `artists` | Perfil público por slug, estadísticas (plays), búsqueda `?q=` |
| `tracks` | Catálogo (público + propio), género, plays, waveform, likes, historial, playlists |
| `studio` | `StudioJob` (master/stems/metadata) + reembolso si falla |
| `billing` | Wallet, packs, checkout Mercado Pago (sandbox), webhook idempotente |
| `common` | `/api/health/` y portada visual en `/` |

## Frontend (capas)

- `domain/` — entidades y reglas puras (tracks, playlists, player helpers).
- `application/` — puertos, hooks (TanStack Query) y store del reproductor.
- `infrastructure/` — HTTP (axios), motor de audio, contenedor DI.
- `presentation/` — páginas, componentes, shell (sidebar/móvil), tema
  (`styles/tokens.css` + `@theme inline` de Tailwind + ThemeProvider).
- Rutas con code-splitting (`React.lazy`); la home es el chunk inicial.

## Pipeline de audio

1. El front sube audio (`POST /api/studio/jobs/`) → descuenta crédito.
2. Celery `run_studio_job` → `POST {AUDIO_SERVICE_URL}/process` (Modal).
3. Modal: demucs (stems) / pedalboard+pyloudnorm (master) / librosa →
   resultados a R2. Sin `AUDIO_SERVICE_URL`, stub local de desarrollo.
4. Si el job falla, los créditos se devuelven automáticamente.

## Pendiente de diseño

- Uploads directos firmados a R2 + transcodificación (Fase 4 del roadmap).
- Búsqueda full-text/trigramas en Postgres (hoy `icontains`).
- Audio streaming con rangos HTTP vía CDN de R2 (hoy URL directa del storage).
