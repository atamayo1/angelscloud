# Estudio: protección ante servicios pendientes y fallos de cola

Este cambio debe desplegarse en la API y en el worker. No requiere migraciones.

## Comportamiento

- `config.settings.prod` hereda `ALLOW_AUDIO_STUB = False`: sin una URL de audio
  configurada, crear un job responde 503 antes de guardar archivos o descontar
  créditos. La interfaz existente muestra el mensaje de la API.
- `config.settings.dev` habilita el simulador para conservar el desarrollo local.
- Si se quita la URL mientras hay jobs en cola, el adaptador no disponible los
  marca como fallidos y permite el reembolso habitual.
- Si publicar en la cola lanza una excepción y el job sigue pendiente, se marca
  como fallido y se devuelve el saldo dentro de una transacción. La respuesta es
  503 y no incluye detalles internos de la conexión.
- Si el worker ya reclamó el job antes del error de publicación, se conserva su
  estado y se devuelve el job al cliente. No se cancela ni reembolsa un trabajo
  que ya está ejecutándose por un error de confirmación del broker.
- Solo un job `queued` puede pasar a `running`, mediante una actualización
  condicional atómica. Entregas duplicadas o tardías de jobs ya iniciados,
  terminados o cancelados no vuelven a procesar ni a reembolsar.

## Verificación antes de publicar

1. Ejecutar los tests de backend y Ruff.
2. Desplegar la misma versión en API y worker con los settings de producción.
3. Sin URL de audio: confirmar 503 y saldo intacto al intentar generar un trabajo.
4. Con R2 y Modal operativos: probar un audio propio, verificar resultado real,
   descarga y descuento único del saldo.

La presencia de una URL no verifica la salud de Modal. Las pruebas automatizadas
simulan fallos y entregas repetidas usando la base de tests; la comprobación con
Postgres, Redis, R2 y Modal reales sigue siendo parte del despliegue.

## Alcance pendiente

Este cambio no conecta R2, Modal ni Mercado Pago, ni elimina el acceso restringido
de Netlify. Tampoco recupera automáticamente un job que queda `running` por una
caída abrupta del worker o de la base de datos. Esa recuperación necesita un
mecanismo de vencimiento y reconciliación; no se debe reenviar manualmente un job
terminado para volver a ejecutarlo. Los fallos previos al despliegue necesitan
revisión individual para determinar si corresponde un reembolso.
