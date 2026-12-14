# Arquitectura del código

Este repo combina dos estilos de arquitectura ampliamente usados en la industria,
elegidos para que el código sea fácil de leer y mantener:

- **Backend → Arquitectura Hexagonal (Ports & Adapters).**
- **Frontend → Clean Architecture.**

Regla de oro en ambos: **las dependencias apuntan hacia adentro**. El dominio no
conoce frameworks, HTTP, base de datos ni servicios externos; esas cosas viven en
adaptadores que se inyectan en los casos de uso.

```
        (interfaces / driving)
   HTTP views · Celery tasks · React pages
                 │
                 ▼
        application (casos de uso + puertos)
                 │
                 ▼
              domain (reglas puras)
                 ▲
                 │ implementan
        adapters (ORM · axios · Modal · Mercado Pago · R2)
```

---

## Backend — Hexagonal (Ports & Adapters)

Cada bounded context (`accounts`, `billing`, `studio`, `tracks`, `artists`) usa la
misma estructura:

```
apps/<contexto>/
├─ domain.py                 # Reglas y errores puros (sin Django)
├─ application/
│  ├─ ports.py               # Protocols: lo que el caso de uso necesita (driven ports)
│  └─ use_cases.py           # Orquestación: dominio + puertos
├─ adapters/                 # Implementaciones concretas de los puertos
│  ├─ wallets.py             #   WalletRepository -> Django ORM
│  ├─ webhooks.py            #   WebhookRepository -> Django ORM
│  ├─ payments/mercadopago.py#   PaymentGateway -> Mercado Pago
│  ├─ audio/{modal,stub}.py  #   AudioService -> Modal / stub local
│  └─ queue.py               #   JobQueue -> Celery
├─ models.py                 # Entidades de persistencia (Django ORM)
├─ serializers.py            # Driving adapter: validación HTTP (in)
├─ views.py                  # Driving adapter: HTTP (composition root)
├─ urls.py
└─ tasks.py                  # Driving adapter: worker (in)
```

### Flujo de dependencias

`views/tasks → application.use_cases → application.ports`, y `adapters` implementan
`ports`. El caso de uso **no importa** Celery, Mercado Pago ni Modal: recibe
objetos que cumplen el protocolo. Por eso se testean con fakes (ver
`apps/studio/tests.py`, `apps/billing/tests.py`).

### Puertos por contexto

| Contexto | Puerto | Adapter(s) |
|----------|--------|-----------|
| billing | `WalletRepository` | `DjangoWalletRepository` |
| billing | `PaymentGateway` | `MercadoPagoGateway` |
| billing | `WebhookRepository` | `DjangoWebhookRepository` |
| billing | `PaymentRepository` | `DjangoPaymentRepository` |
| studio | `AudioService` | `ModalAudioService`, `StubAudioService` |
| studio | `JobQueue` | `CeleryJobQueue` |

### Composition root

Las views y tasks (adaptadores de entrada) construyen los adaptadores de salida y
los inyectan en el caso de uso:

```python
job = create_studio_job(
    user=request.user,
    wallets=DjangoWalletRepository(),
    queue=CeleryJobQueue(),
    **serializer.validated_data,
)
```

### Ejemplo de flujo (crear job del Estudio)

1. `views.py`: `StudioJobCreateSerializer` valida el payload (HTTP in).
2. `use_cases.create_studio_job`: valida el tipo con `domain.cost_for`, crea Track,
   gasta créditos vía `WalletRepository`, crea `StudioJob`, encola vía `JobQueue`.
3. `adapters/queue.CeleryJobQueue`: `run_studio_job.delay(id)` (worker).
4. `tasks.py`: `run_job(...)` con `AudioService` (Modal o stub) y persiste outputs.

### Dónde poner qué

- ¿Regla de negocio sin I/O? → `domain.py` / `use_cases.py`.
- ¿Habla con algo externo (DB, HTTP, cola)? → `adapters/`.
- ¿Entrada HTTP o de worker? → `views.py`, `serializers.py`, `tasks.py`.
- ¿Modelo persistido? → `models.py`.

---

## Frontend — Clean Architecture

```
src/
├─ domain/                   # Entidades + reglas (TS puro, sin React/axios)
│  ├─ auth.ts  studio.ts  track.ts  system.ts
├─ application/              # Casos de uso, puertos, estado
│  ├─ ports.ts               # Interfaces de repositorios + TokenStorage
│  ├─ errors.ts              # AppError (el dominio de UI no conoce axios)
│  ├─ services-context.ts    # Contexto + useServices()
│  ├─ services.tsx           # <ServicesProvider>
│  ├─ auth-context.ts        # Contexto + useAuth()
│  ├─ auth.tsx               # <AuthProvider> (login/register/logout/sesión)
│  └─ hooks/                 # useStudioJobs, useCreateStudioJob, useTracks, useHealth
├─ infrastructure/           # Adaptadores (detalles)
│  ├─ http/{client,auth,studio,tracks,system,errors,pagination}.ts
│  ├─ storage/tokens.ts      # localStorage
│  └─ container.ts           # Composition root: arma `services`
└─ presentation/             # UI (no contiene lógica de negocio)
   ├─ components/{layout,protected-route,ui/button}
   ├─ pages/*
   ├─ lib/utils.ts
   └─ App.tsx
```

### Regla de dependencia

`presentation → application → domain` y `infrastructure` implementa `application/ports`.
Las páginas consumen **hooks** de `application`; nunca llaman a `axios` directamente.

### Inyección de dependencias

`infrastructure/container.ts` crea el cliente HTTP y los repositorios, y se inyecta
por contexto en `main.tsx`:

```tsx
<ServicesProvider services={services}>
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
</ServicesProvider>
```

### Errores

Los adaptadores HTTP traducen errores técnicos (axios/servidor) a `AppError` con un
mensaje legible. La UI solo muestra `errorMessage(error, fallback)`.

---

## Testing

- **Domain**: reglas puras (p. ej. `ensure_sufficient_credits`).
- **Use cases**: con fakes de los puertos (`FakeWallets`, `FakeQueue`, `FakeAudio`).
- **Adapters**: integración con Django ORM (repositorio de wallet, webhooks).
- **HTTP**: endpoints de DRF (`/auth/register`, `/auth/me`, `/studio/jobs`, `/billing/checkout`).
