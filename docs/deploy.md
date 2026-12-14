# Deploy — AngelsCloud

Repositorio: `github.com/atamayo1/angelscloud`

Arquitectura: **ReactTS (Netlify) + Django (Heroku) + Celery (Heroku worker) +
Modal (audio/IA) + Postgres/Redis (Heroku) + Cloudflare R2**.

---

## 0. GitHub

```bash
gh auth status           # debe estar logueado como atamayo1
gh repo create atamayo1/angelscloud --public --source=. --remote=origin --push
```

Subidas posteriores: `git push origin main`.

---

## 1. Cloudflare R2 (archivos)

1. En el dashboard de Cloudflare → **R2** → crear bucket `angelscloud`.
2. Crear un **API Token** (R2 → Manage API tokens) con permiso de object read/write.
3. Guarda: `R2_BUCKET=angelscloud`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
   `R2_ENDPOINT_URL=https://<account_id>.r2.cloudflarestorage.com`, `R2_REGION=auto`.

---

## 2. Backend en Heroku

> **Verificación de pago (obligatoria, sin atajos):** Heroku exige verificar la
> cuenta con un método de pago en https://heroku.com/verify antes de crear la
> primera app (`verification_required`). Es una política anti-abuso de Heroku a
> nivel cuenta — no se puede ocultar ni saltar desde la app. Solo se cobra si
> levantas dynos/add-ons (Eco ≈ $5/mes por dyno). Hecho esto, el resto de esta
> guía corre en minutos.

```bash
heroku login
heroku create angelscloud-api
heroku buildpacks:set heroku/python -a angelscloud-api

# Add-ons
heroku addons:create heroku-postgresql:essential-0 -a angelscloud-api
heroku addons:create heroku-redis:mini -a angelscloud-api

# Config vars
heroku config:set -a angelscloud-api \
  DJANGO_SETTINGS_MODULE=config.settings.prod \
  SECRET_KEY="<genera-uno-largo>" \
  ALLOWED_HOSTS=angelscloud-api.herokuapp.com \
  CORS_ALLOWED_ORIGINS=https://<tu-sitio>.netlify.app \
  CSRF_TRUSTED_ORIGINS=https://<tu-sitio>.netlify.app \
  R2_BUCKET=angelscloud R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... \
  R2_ENDPOINT_URL=https://<account_id>.r2.cloudflarestorage.com R2_REGION=auto \
  BACKEND_BASE_URL=https://angelscloud-api.herokuapp.com \
  MERCADOPAGO_CHECKOUT_BASE=https://www.mercadopago.com/checkout \
  MERCADOPAGO_SANDBOX=False

# Deploy del monorepo (backend/ como raíz de la app)
git subtree push --prefix backend heroku main

# Dynos: web + worker (Celery) en Eco (~$5/mes c/u; duermen tras inactividad)
heroku ps:scale web=1:eco worker=1:eco -a angelscloud-api

# Seed de packs de créditos (una sola vez)
heroku run -a angelscloud-api python manage.py loaddata apps/billing/fixtures/credit_packs.json
heroku run -a angelscloud-api python manage.py createsuperuser
```

`/api/health/` debe responder `{"status":"ok",...}`.

---

## 3. Audio Service en Modal

```bash
pip install modal
modal token new
modal deploy audio_service/modal_app.py
# Copia la URL del endpoint /process y guárdala:
heroku config:set -a angelscloud-api AUDIO_SERVICE_URL=https://<...>.modal.run
```

Variables R2 deben existir también en el entorno de Modal (secrets):
`modal secret create r2 R2_BUCKET=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... R2_ENDPOINT_URL=...`
y referenciarlas en las funciones (ajustar `modal_app.py` si usas `modal.Secret`).

---

## 4. Frontend en Netlify

Arreglo de permisos del CLI (una vez):

```bash
sudo chown -R "$(whoami)" ~/Library/Preferences/netlify
```

```bash
netlify login
cd frontend
netlify init            # o: netlify sites:create --name angelscloud
netlify env:set VITE_API_URL https://angelscloud-api.herokuapp.com
netlify deploy --prod --dir=dist
```

Alternativa: conectar el repo en Netlify con **Base directory = `frontend`**,
build `npm run build`, publish `dist` (ya definido en `frontend/netlify.toml`).

---

## 5. Checklist post-deploy

> **Progreso 2026-12-14:** backend en vivo en
> https://angelscloud-api-72f942218fea.herokuapp.com (web+worker Basic,
> Postgres essential-0, Redis mini; `/api/health/` y `/api/docs/` en 200;
> E2E registro→job→wallet verificado en prod) · frontend con paleta cielo-loto
> en https://angelscloud.netlify.app (pendiente: apagar el SSO/login de
> Netlify en el dashboard para hacerlo público) · Modal: imagen construida,
> deploy pendiente de método de pago en Modal (GPU T4). Pendiente también:
> R2 (paso 1) + secretos en Modal + `AUDIO_SERVICE_URL` en Heroku.

- [ ] `GET https://angelscloud-api.herokuapp.com/api/health/` → ok
- [ ] `GET .../api/docs/` carga Swagger
- [ ] Registro + login desde el front (Netlify)
- [ ] Subir un audio → job `done` (stub si Modal aún no está)
- [ ] Comprar pack (checkout stub) y ver créditos

---

## Notas

- Heroku **sin free tier** (~$5–7/mes por dyno). Web + worker = 2 dynos.
- Si el build de Heroku crece por dependencias, recuerda: **el ML vive en Modal**,
  no en el dyno.
- Mercado Pago: reemplazar el stub de `CheckoutView`/`WebhookView` por el SDK
  oficial y validar firma del webhook antes de producción.
- **Redis `rediss://` (Heroku):** la URL viene con TLS y certificado de CA
  privada. `config/settings/base.py` ya declara `ssl_cert_reqs=CERT_NONE`
  para broker/backend de Celery (sin eso el worker se cae al arrancar).
- **Dynos:** Heroku ya no ofrece Eco para apps nuevas; el mínimo actual es
  Basic. Web+worker Basic + Postgres essential-0 + Redis mini ≈ $22/mes.
