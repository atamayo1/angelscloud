# Changelog — AngelsCloud

Todos los cambios notables se documentan aquí. Formato basado en
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [Sin publicar]

### Agregado
- Fase 1+2: sistema de diseño con tokens oficiales (cielo→loto), tema
  claro/oscuro/sistema persistente, logo SVG y tipografías Space Grotesk/Inter.
- Shell premium: sidebar desktop, topbar con búsqueda global y navegación móvil.
- Reproductor global persistente (cola, shuffle, repeat, velocidad, Media
  Session, atajos) con waveform interactiva real.
- Catálogo: Descubrir por género, Buscar (canciones + artistas), detalle de
  canción, tendencias y lanzamientos recientes en Home.
- Likes, playlists completas e historial de reproducción (backend + UI).
- Backend: catálogo público, género/descripción/plays/waveform en tracks,
  estadísticas de artista, seed demo con audio generado (`seed_demo`).
- Portada visual de la API en la raíz de Heroku con accesos a Swagger.
- CI en GitHub Actions, tests de frontend (Vitest) y páginas legales.

### Corregido
- Reembolso de créditos cuando un job de estudio falla.
- Bloqueo del tipo `cover` en la API hasta implementarlo en Modal.
- Worker de Celery en Heroku: SSL para Redis `rediss://` (`CERT_NONE`).
- `requirements.txt` en la raíz del backend para el buildpack de Heroku.
- URL del backend (`VITE_API_URL`) apuntando al host real de Heroku.

### Pendiente (fuera de este changelog hasta resolverse)
- R2 (bucket/token), pago en Modal, Mercado Pago real, SSO de Netlify.
