# ADR 0001 — Stack de AngelsCloud

- **Estado:** Aceptado
- **Fecha:** 2026-12-13

## Contexto

MVP de estudio musical con IA para artistas urbanos independientes. Desarrollador
solo, con experiencia en React/TS y en camino a arquitectura de IA (Python).

## Decisión

- Frontend **ReactTS + Vite** → Netlify.
- Backend **Django + DRF** → Heroku (web dyno).
- Jobs **Celery + Redis** en el mismo Django → Heroku (worker dyno).
- ML pesado **Modal** (stems/mastering) para evitar el límite de slug de Heroku.
- Datos **Heroku Postgres + Redis**, archivos **Cloudflare R2**.
- Monetización por **créditos** con **Mercado Pago**.

## Alternativas consideradas

- **NestJS** para el backend: buen tipado, pero obliga a dos lenguajes y más piezas;
  Django es más común, mantenible y unifica API + audio en Python (admin gratis).
- **.NET**: enterprise, pero suma un tercer lenguaje sin beneficio en el MVP.
- **ML en el dyno de Heroku**: torch/demucs superan el slug (~500MB); se descarta.
- **Django ORM + Supabase**: se prefiere Heroku Postgres por coherencia de deploy.

## Consecuencias

- Positivas: un solo lenguaje de backend (Python), backoffice gratis, deploy simple,
  costos de cómputo acotados (GPU solo cuando se necesita).
- Negativas: SPA sin SSR (SEO se mitiga en Fase 4); Heroku sin free tier; dos dynos.
