# AngelsCloud — Master Plan (MVP: Estudio con IA)

> Repo: `github.com/atamayo1/angelscloud` · Creado 2026-12-13

## Visión

**"Sube tu canción y sal con master, stems, metadata y carátula listos."**
El MVP vende el **Estudio IA**. Publicación, monetización de fans y comunidad
llegan después. Ganamos por nicho (urbano latino independiente) y por economía
del artista — no por competir en catálogo con SoundCloud.

## Decisiones cerradas

| Decisión | Elegido |
|----------|---------|
| Diferencial #1 | **Estudio con IA** (mastering/stems/carátulas/metadata) |
| Repo | **Monorepo** |
| Frontend | **ReactTS (React + TypeScript)** + Vite + React Router + Tailwind + shadcn/ui |
| Backend | **Django + DRF** (mantenible, común, admin gratis) |
| Orquestación | **Celery + Redis** en el mismo Django |
| ML pesado | **Modal** (serverless; Heroku solo orquesta) |
| Monetización MVP | **Créditos / packs** (Mercado Pago) |
| Python | **3.12** |
| Deploy FE | **Netlify** |
| Deploy BE | **Heroku** (web + worker dyno) |
| Datos | Heroku Postgres + Heroku Redis |
| Archivos | Cloudflare R2 |

## Arquitectura

```
ReactTS (Netlify) ──REST/JWT──► Django+DRF (Heroku web dyno)
                                     │
              ┌──────────────────────┼───────────────────────┐
              ▼                      ▼                        ▼
        Heroku Postgres        Heroku Redis              Cloudflare R2
                                   (broker)
                                     │
                                     ▼ encola
                         Celery worker (Heroku worker dyno)
                                     │ HTTP
                                     ▼
                         Modal Audio Service ── demucs / mastering / librosa
                                     │
                                     ▼ resultados a R2
        Mercado Pago ──webhook──► Django (acredita créditos)
```

## Apps backend

- `accounts` — User custom, registro (bono 5 créditos), JWT.
- `artists` — perfil público (slug).
- `tracks` — audio del usuario + metadata (bpm, key, lufs).
- `studio` — `StudioJob` (master/stems/metadata/cover) + Celery task.
- `billing` — Wallet (créditos), CreditPack, Payment, WebhookEvent.
- `common` — health.

## Pipeline de audio

1. Front sube audio (multipart o presign a R2).
2. `POST /api/studio/jobs/` → descuenta crédito, crea `StudioJob(queued)`.
3. Celery `run_studio_job` → llama la URL completa de Modal configurada en `AUDIO_SERVICE_URL`.
4. Modal: demucs (stems) / pedalboard+pyloudnorm (master) / librosa (metadata) → R2.
5. Job `done` con `outputs` (URLs). Front hace polling y muestra antes/después.

Sin `AUDIO_SERVICE_URL`, solo los settings de desarrollo permiten el simulador.
En producción, crear un job devuelve 503 antes de guardar audio o cobrar créditos.
Los jobs previamente encolados fallan y se reembolsan si falta el servicio.
Ver [operación del Estudio](studio-stability.md).

## Modelo de negocio (MVP)

- Packs de créditos (Starter / Pro / Studio). 1 master = 1 crédito; stems = 3.
- Mercado Pago Checkout Pro + webhook idempotente (`WebhookEvent`).
- Stripe + suscripción de fans ("Angel Pass") → Fase 3.

## Fases

| Fase | Entregable |
|------|-----------|
| 0 | Monorepo + scaffolds ✅ · deploy “hello world” pendiente (credenciales) |
| 1 | Auth + upload + biblioteca ✅ |
| 2 | Estudio: mastering (antes/después) ✅ |
| 3 | Stems + metadata + créditos (Mercado Pago) ✅ |
| 4 | Publicación mínima / página de artista ✅ |

## Riesgos y mitigaciones

- **Slug de Heroku vs torch/demucs** → ML en Modal.
- **demucs lento en CPU** → GPU Modal + jobs async + límite de duración.
- **Legal (copyright/DMCA)** → ToS + atestación + proceso DMCA.
- **Webhooks MP** → validar firma + idempotencia.
- **SEO de SPA** → prerender/OG en Fase 4.
- **Scope solo-dev** → un solo diferencial (mastering) primero.

## Métricas MVP

- Activación (primer master) > 60% · jobs OK > 90% · master < 2 min · 20 artistas fundadores.
