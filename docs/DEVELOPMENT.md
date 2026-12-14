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

## Credenciales pendientes (bloquean producción plena)

| Integración | Qué falta | Efecto hoy |
|---|---|---|
| Netlify | Apagar SSO login en el dashboard del sitio | El sitio responde 401 al público |
| Cloudflare R2 | Bucket `angelscloud` + token Object Read&Write → variables `R2_*` en Heroku y secreto `r2` en Modal | El audio subido no se sirve en prod (`/media/` 404) |
| Modal | Método de pago (GPU T4) y `modal deploy` | Master/stems corren el stub local |
| Mercado Pago | SDK oficial + firma de webhook | Checkout/confirmación en sandbox |
| Correos | `soporte@` / `privacidad@` / `derechos@angelscloud.com` | Los textos legales usan placeholders |

Al completar R2: avisar para cablear `modal.Secret.from_name("r2")` en
`audio_service/modal_app.py`, re-desplegar Modal y fijar `AUDIO_SERVICE_URL`
en Heroku. Nunca pegar secretos en el chat: configurarlos directamente en
el CLI con la salida redirigida (`>/dev/null`).
