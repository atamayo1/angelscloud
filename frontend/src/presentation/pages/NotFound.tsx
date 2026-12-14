import { Link } from 'react-router-dom'
import { Button } from '@/presentation/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="grid place-items-center py-24 text-center">
      <div>
        <p className="text-6xl font-semibold text-angels-400">404</p>
        <p className="mt-3 text-gray-400">Esta página se perdió en el paraíso.</p>
        <Link to="/" className="mt-6 inline-block">
          <Button>Volver al inicio</Button>
        </Link>
      </div>
    </div>
  )
}
