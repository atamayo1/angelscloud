import { CheckCircle2, Coins, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/application/auth-context'
import { errorMessage } from '@/application/errors'
import {
  useCheckout,
  useConfirmSandbox,
  useCreditPacks,
} from '@/application/hooks/billing'
import type { CheckoutSession } from '@/domain/billing'
import { Button } from '@/presentation/components/ui/button'

function formatCop(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function CreditsPage() {
  const { user } = useAuth()
  const packs = useCreditPacks()
  const checkout = useCheckout()
  const confirm = useConfirmSandbox()
  const [session, setSession] = useState<CheckoutSession | null>(null)
  const [credits, setCredits] = useState<number | null>(null)

  const buy = (packCode: string) => {
    setCredits(null)
    checkout.mutate(packCode, {
      onSuccess: (result) => {
        if (result.sandbox) {
          setSession(result)
        } else {
          window.location.assign(result.init_point)
        }
      },
    })
  }

  const confirmPayment = () => {
    if (!session) return
    confirm.mutate(session.payment_id, {
      onSuccess: (balance) => {
        setCredits(balance)
        setSession(null)
      },
    })
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Créditos</h1>
          <p className="mt-2 text-gray-400">
            Compra créditos para generar masters, stems y metadata.
          </p>
        </div>
        <p className="flex items-center gap-2 rounded-lg border border-ink-700 px-3 py-1.5 text-sm text-gray-300">
          <Coins className="size-4 text-angels-300" />
          Saldo: <span className="text-angels-300">{user?.credits ?? 0}</span>
        </p>
      </div>

      {credits != null && (
        <p className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 className="size-4" />
          Pago acreditado. Ahora tienes {credits} créditos.{' '}
          <Link to="/studio" className="underline">
            Ir al estudio
          </Link>
        </p>
      )}

      {session && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5">
          <p className="text-sm font-medium text-amber-200">
            Pago sandbox #{session.payment_id} creado
          </p>
          <p className="mt-1 text-xs text-amber-200/70">
            Mercado Pago está en modo sandbox: confirma el pago para acreditar
            los créditos en tu wallet.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              onClick={confirmPayment}
              disabled={confirm.isPending}
              className="bg-amber-500 text-ink-900 hover:bg-amber-400"
            >
              {confirm.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              Confirmar pago (sandbox)
            </Button>
            <Button
              variant="ghost"
              onClick={() => setSession(null)}
              disabled={confirm.isPending}
            >
              Cancelar
            </Button>
          </div>
          {confirm.isError && (
            <p className="mt-3 text-sm text-red-300">
              {errorMessage(confirm.error, 'No se pudo confirmar el pago.')}
            </p>
          )}
        </div>
      )}

      {packs.isLoading && <p className="text-gray-500">Cargando packs…</p>}
      {packs.isError && (
        <p className="text-sm text-red-400">
          {errorMessage(packs.error, 'No se pudieron cargar los packs.')}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {packs.data?.map((pack) => (
          <div
            key={pack.code}
            className="flex flex-col rounded-2xl border border-ink-700 bg-ink-800/50 p-6"
          >
            <p className="text-sm text-gray-400">{pack.name}</p>
            <p className="mt-2 text-4xl font-semibold tracking-tight">
              {pack.credits}
            </p>
            <p className="text-sm text-gray-500">créditos</p>
            <p className="mt-4 text-lg text-angels-300">
              {formatCop(pack.price_cop)}
            </p>
            <Button
              className="mt-5 w-full"
              onClick={() => buy(pack.code)}
              disabled={checkout.isPending}
            >
              {checkout.isPending && checkout.variables === pack.code ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Procesando…
                </>
              ) : (
                'Comprar'
              )}
            </Button>
          </div>
        ))}
      </div>

      {checkout.isError && (
        <p className="text-sm text-red-400">
          {errorMessage(checkout.error, 'No se pudo iniciar el pago.')}
        </p>
      )}
    </div>
  )
}
