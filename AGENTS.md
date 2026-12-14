# AGENTS.md — AngelsCloud

Guía operativa para agentes de código que trabajen en este repositorio.

## Stack vigente (no reescribir sin decisión explícita)

- **Frontend:** React 19 + TypeScript + Vite + React Router 7 + Tailwind CSS 4
  + TanStack Query + Zustand (player) · deploy en **Netlify**.
- **Backend:** **Django + DRF** en Heroku (web dyno + worker Celery) — Python
  unifica la API con el motor de audio/IA. No migrar a NestJS sin una decisión
  de arquitectura registrada en `docs/ARCHITECTURE.md`.
- **Audio IA:** servicio en **Modal** (demucs, mastering DSP, librosa).
- **Datos:** Heroku Postgres + Heroku Redis (`rediss://`, ver nota en
  `docs/deploy.md`) · archivos en **Cloudflare R2** (pendiente de credenciales).
- **Pagos:** Mercado Pago en modo sandbox (pendiente SDK real).

## Comandos

```bash
# Backend
backend/.venv/bin/python -m pytest backend/apps -q
backend/.venv/bin/ruff check backend/apps backend/config
backend/.venv/bin/python backend/manage.py makemigrations   # tras tocar modelos
backend/.venv/bin/python backend/manage.py seed_demo        # datos demo locales

# Frontend
cd frontend && npm test && npm run lint && npm run build
```

## Reglas de arquitectura

- **Backend hexagonal** donde ya existe (`accounts`, `billing`, `studio`):
  `domain.py` → `application/{ports,use_cases}.py` → `adapters/`. Las vistas
  son adaptadores de entrada que inyectan adaptadores de salida. `tracks` y
  `artists` siguen el patrón plano previo; mantener consistencia local.
- **Frontend Clean Architecture:** las páginas usan hooks de
  `application/hooks/*`; nunca `axios` directo. HTTP en
  `infrastructure/http/*`, contratos en `application/ports.ts`, dominio puro
  en `domain/`.
- **Un solo motor de audio:** `infrastructure/audio/engine.ts` (singleton).
  Nada de `<audio>` sueltos para reproducción de catálogo (el A/B del Estudio
  es un caso aparte, ya existente).
- **Colores por tokens:** usar clases del tema (`ink`, `angels`, `cielo`,
  `loto`, `gray-*`) alimentadas por `src/styles/tokens.css`. No hardcodear hex
  en componentes (excepciones: el SVG del logo y estados de error puntuales).
- Todo endpoint nuevo necesita serializer requests/responses para que
  `/api/docs/` no genere warnings `drf_spectacular`.
- Si un job de estudio falla, **los créditos se reembolsan** (ya implementado;
  no quitar). `cover` sigue bloqueado hasta implementarlo en Modal.
- Nunca commitear secretos. Rotar cualquier secreto que aparezca en logs.

## Despliegue

- Backend: `git subtree push --prefix backend heroku main` (migraciones corren
  en el release phase). Detalle completo en `docs/deploy.md`.
- Frontend: `cd frontend && netlify deploy --prod --build` (el sitio no está
  conectado por git; `VITE_API_URL` debe apuntar al host real de Heroku con hash).

## Pendientes que bloquean producción (ver DEVELOPMENT.md)

1. Apagar SSO en Netlify (hoy el sitio responde 401 al público).
2. Bucket + token de Cloudflare R2 y variables `R2_*`.
3. Método de pago en Modal para GPU T4; luego `AUDIO_SERVICE_URL`.
4. Mercado Pago real (SDK oficial + firma de webhook).
