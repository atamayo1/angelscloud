# 🎧 AngelsCloud — El Paraíso Musical

[![CI](https://github.com/atamayo1/angelscloud/actions/workflows/ci.yml/badge.svg)](https://github.com/atamayo1/angelscloud/actions/workflows/ci.yml)

MVP de un **estudio musical con IA**: sube tu canción y sal con **master**,
**stems** y **metadata** listos. El paraíso donde el talento manda.

> **Music in Heaven.** Plataforma de streaming y descubrimiento para artistas
> independientes: catálogo, reproductor global persistente, playlists, likes
> e historial ya funcionan de punta a punta (ver `docs/ROADMAP.md`).

> Repositorio: https://github.com/atamayo1/angelscloud

## Stack

| Capa | Tecnología | Deploy |
|------|-----------|--------|
| Frontend | ReactTS + Vite + React Router + Tailwind + shadcn/ui + TanStack Query | Netlify |
| API | Django + DRF + SimpleJWT + drf-spectacular | Heroku (web dyno) |
| Jobs | Celery + Redis (mismo Django) | Heroku (worker dyno) |
| Audio/IA | Python en Modal (demucs / mastering / librosa) | Modal |
| Datos | Heroku Postgres + Heroku Redis | Heroku |
| Archivos | Cloudflare R2 (`django-storages`) | Cloudflare |
| Pagos | Mercado Pago (créditos) | — |

## Estructura

```
AngelsCloud/
├─ frontend/       # ReactTS SPA (Netlify) — Clean Architecture
├─ backend/        # Django + DRF + Celery (Heroku) — Hexagonal
├─ audio_service/  # Modal audio ML
├─ docs/           # arquitectura + master plan + ADRs + deploy
└─ docker-compose.yml
```

**Arquitectura:** backend **Hexagonal (Ports & Adapters)** y frontend **Clean
Architecture**. Las dependencias apuntan hacia el dominio en ambos lados. Ver
[`docs/architecture.md`](docs/architecture.md).

## Desarrollo local

### 1. Backend (Django)

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements/dev.txt
cp .env.example .env          # ajusta si usas Postgres/Redis de docker
python manage.py migrate
python manage.py loaddata apps/billing/fixtures/credit_packs.json
python manage.py seed_demo        # catálogo demo local (artistas + audio generado)
python manage.py createsuperuser
python manage.py runserver    # http://localhost:8000  (API + /api/docs/)
```

> Development usa SQLite y ejecuta Celery en modo *eager* (sin worker).

### 2. Frontend (React)

```bash
cd frontend
npm install
cp .env.example .env          # VITE_API_URL=http://localhost:8000
npm run dev                   # http://localhost:5173
npm test                      # Vitest (unit tests)
npm run lint                  # oxlint
npm run build                 # typecheck + build de producción
```

### 3. Servicios opcionales (Docker)

```bash
docker compose up -d          # Postgres :5432 + Redis :6379
# En backend/.env:
# DATABASE_URL=postgres://angels:angels@localhost:5432/angelscloud
# REDIS_URL=redis://localhost:6379/0
```

## Endpoints clave

- `GET /api/health/` — salud
- `POST /api/auth/register/` · `POST /api/auth/token/` — auth JWT
- `GET /api/auth/me/` — usuario actual + créditos
- `GET /api/studio/jobs/` · `POST /api/studio/jobs/` · `GET /api/studio/jobs/{id}/` — Estudio IA
- `GET /api/tracks/` — biblioteca
- `PATCH /api/tracks/{id}/` — publicar/ocultar track (`is_public`)
- `GET /api/artists/{slug}/` — página pública del artista (sin auth)
- `GET /api/artists/me/` — perfil de artista del usuario
- `GET /api/billing/wallet/` · `GET /api/billing/packs/` — saldo y packs
- `POST /api/billing/checkout/` — iniciar pago (Mercado Pago)
- `POST /api/billing/payments/{id}/confirm/` — confirmar pago sandbox (dev)
- `GET /api/docs/` — Swagger

## Deploy

Ver [`docs/deploy.md`](docs/deploy.md), la arquitectura en
[`docs/architecture.md`](docs/architecture.md) y el plan completo en
[`docs/master-plan.md`](docs/master-plan.md).
