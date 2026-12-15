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
  `docs/deploy.md`) · archivos en **Cloudflare R2** privado (integrado, URLs firmadas para Modal).
- **Pagos:** Checkout Pro con SDK oficial. Simulador solo en desarrollo.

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

## Ramas y despliegue

- Desarrollar en `dev`. Para publicar, promover los cambios comprobados a `prod`
  mediante una solicitud de cambios de `dev` a `prod`. GitHub conserva `main`
  como rama predeterminada. Elegir explícitamente la rama de destino.
- La integración continua prueba las tres ramas. El despliegue es manual desde
  `prod` limpia y sincronizada con `origin/prod`. Seguir `docs/deploy.md`.
  Heroku recibe solo `backend/` en su rama remota `main`.
- En desarrollo usar servicios locales y pagos simulados. Evitar las credenciales
  de producción. No hay un servidor de pruebas independiente conectado a `dev`.

## Continuidad y pendientes

- Al retomar AngelsCloud, consultar en la bóveda de Obsidian la sección vigente
  de `01 - Projects/🚀 AngelsCloud - Master Plan.md` y contrastarla con el código y el despliegue.
- Al cerrar cada hito, actualizar esa sección con la fecha, las versiones, lo
  verificado, las decisiones pendientes y el siguiente paso. Conservar el historial.
  No guardar secretos, enlaces firmados ni datos de compradores.
- Netlify, R2 y Modal ya están conectados. Consultar `docs/deploy.md` para activar
  y comprobar Mercado Pago. No usar credenciales de otra aplicación.
