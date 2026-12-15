# Roadmap — AngelsCloud

> Estados honestos: ✅ validado · 🚧 parcial/en curso · ⏳ pendiente.
> Última revisión: 2026-12-14.

## Fase 1 — Fundación e identidad visual ✅

- [x] Tokens oficiales "Digital Paradise" (`src/styles/tokens.css`) + Tailwind `@theme inline`
- [x] Tema oscuro/claro/sistema persistente sin flash (ThemeProvider + script en `index.html`)
- [x] Tipografías Space Grotesk (display) + Inter (body)
- [x] Logo SVG original (nube + waveform en negativo) + favicon
- [x] Shell responsive: sidebar desktop, topbar con búsqueda, nav móvil inferior
- [x] Home, Descubrir, Buscar, Detalle de track, Artista, Biblioteca, Playlists, Estudio IA, Créditos, Legales

## Fase 2 — Experiencia musical funcional ✅ (local) · 🚧 (producción)

- [x] Player global persistente: play/pause, next/prev, seek, volumen, mute,
      shuffle, repeat off/all/one, velocidad, cola editable, Media Session,
      atajos de teclado, pantalla completa y mini/controles en móvil
- [x] Waveform interactiva (picos del backend o decodificación real), click/drag/teclado
- [x] Catálogo: tendencias, recientes, géneros, búsqueda (título/artista), recientes del usuario
- [x] Likes, playlists (crear/detalle/añadir/quitar), historial y `play_count`
- [x] Seed demo local (`seed_demo`: TonyAR, AUREONIK, Nova Reyes + audio generado)
- [x] Audio de producción servido por el bucket privado R2.
- [x] Descubrimiento con Audius en Inicio, Descubrir y Buscar. Tendencias semanales,
      artistas emergentes, búsqueda, géneros y marcadores por usuario en este navegador.
      Las publicaciones de AngelsCloud siguen siendo independientes. No sembrar datos demo.
- [ ] Incorporar música de artistas que autoricen expresamente su publicación en AngelsCloud.

Validación 2026-12-14: 40 tests backend + 13 frontend, builds/lints limpios,
reproducción real en Chrome (desktop, detalle con waveform, móvil 390px, modo claro).

## Fase 3 — Backend y persistencia 🚧

- [x] API Django desplegada (Heroku web+worker, Postgres, Redis, migraciones)
- [x] Auth JWT + bono de créditos · catálogo/likes/playlists/historial persistidos
- [x] Swagger/OpenAPI limpio (`check --deploy` con 0 issues) y portada en `/`
- [x] R2 privado y Modal en CPU conectados a Heroku mediante firmas por trabajo.
- [x] Integración de Checkout Pro con SDK y notificaciones firmadas.
- [ ] Vincular el comercio de AngelsCloud y verificar el primer pago autorizado.
- [ ] Verificación de email, recuperación de contraseña, OAuth Google
- [x] Portada y /studio accesibles sin sesión de Netlify (HTTP 200)

## Fase 4 — Ecosistema artista 🚧

- [x] Interfaz del Estudio IA para master A/B, stems y metadata. Simulador solo en desarrollo.
- [x] Verificar un resultado real con Modal y el bucket privado `angelscloud` de R2.
- [ ] Pipeline FFmpeg (transcodificación, waveform auto, thumbnails)
- [ ] «Cover» generativa (bloqueada en API hasta existir en Modal)
- [ ] Creator Studio con analíticas reales (plays/likes ya se registran)
- [ ] Lanzamientos programados, colaboraciones, splits

## Fase 5 — Social y descubrimiento ⏳

- [ ] Follow/unfollow, comentarios con timestamp, reposts
- [ ] Notificaciones, mensajes, Cloud Reels, feed «Following», Cloud Boost etiquetado
- [ ] Recomendaciones (Cloud Discovery) sobre historial real

## Fase 6 — Avanzadas ⏳

- [ ] Angel AI (solo sobre catálogo real, con tool-calls validados)
- [ ] Cloud Rooms (escucha sincronizada), suscripciones/tips (Stripe/MP Connect)
- [ ] Monetización de artista con accounting real (no prometer payouts sin esto)

## Fase 7 — Listo para producción 🚧

- [x] CI en GitHub Actions (backend + frontend) en verde
- [x] Tests backend/frontend, lint, build, E2E en prod del backend
- [ ] Monitoreo de errores (Sentry), backups, dominio propio + correos
- [ ] SEO/OG prerender para páginas públicas de artista/track
- [ ] Revisión legal de Términos/Privacidad/DMCA con abogado
