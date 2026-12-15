# Desarrollo — AngelsCloud

## Requisitos

- Python 3.12 · Node 22 · (opcional) Docker para Postgres/Redis locales

## Backend (Django)

```bash
cd backend
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements/dev.txt
cp .env.example .env
python manage.py migrate
python manage.py seed_demo        # catálogo demo local (artistas + audio generado)
python manage.py runserver        # http://localhost:8000 · docs en /api/docs/
```

- En desarrollo se usa SQLite y Celery en modo *eager* (sin worker).
- Credenciales demo tras `seed_demo`: usuarios `demo_tonyar`, `demo_aureonik`,
  `demo_nova` con clave `demo12345!` (solo desarrollo; el comando se bloquea
  fuera de DEBUG salvo `--allow-production` explícito).

## Frontend (ReactTS)

```bash
cd frontend
npm install
cp .env.example .env              # VITE_API_URL=http://localhost:8000
npm run dev                       # http://localhost:5173
npm test                          # Vitest
npm run lint                      # oxlint
npm run build                     # tsc + vite build
```

## Validación completa pre-commit

```bash
backend/.venv/bin/python -m pytest backend/apps -q
backend/.venv/bin/ruff check backend/apps backend/config
cd frontend && npm test && npm run lint && npm run build
```

## Despliegue (resumen — detalle en docs/deploy.md)

```bash
# Backend (Heroku, subtree del monorepo)
git subtree push --prefix backend heroku main

# Frontend (Netlify)
cd frontend && netlify deploy --prod --build
```

`VITE_API_URL` en Netlify debe ser el host **real** de Heroku
(`https://angelscloud-api-72f942218fea.herokuapp.com`); cualquier cambio
exige re-desplegar el frontend (Vite incrusta la URL en el build).

## Continuidad del proyecto

Al retomar, contrastar el plan maestro de AngelsCloud en Obsidian con Git,
Heroku y la guía de despliegue. Registrar al cierre de cada hito las pruebas
efectuadas, la versión activa, las tareas pendientes y el siguiente paso.
No incluir claves, datos de clientes ni enlaces firmados.

Netlify es público. El backend en Heroku usa el bucket privado de R2 y envía
a Modal enlaces firmados por trabajo. No copiar las claves de R2 a Modal.
Para cobros, seguir la sección de Checkout Pro en `deploy.md`. El simulador
solo está disponible en desarrollo. Aún hay que confirmar los correos de las
páginas legales antes del lanzamiento comercial.
