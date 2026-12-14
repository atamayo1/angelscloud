import { useId } from 'react'
import { cn } from '@/presentation/lib/utils'

/** Marca AngelsCloud: nube con waveform en espacio negativo (SVG original). */
export function LogoIcon({
  size = 36,
  className,
}: {
  size?: number
  className?: string
}) {
  const rawId = useId().replace(/:/g, '')
  const gradientId = `ac-logo-${rawId}`
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      className={className}
      role="img"
      aria-label="AngelsCloud"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#61b4f4" />
          <stop offset="0.55" stopColor="#95a9f3" />
          <stop offset="1" stopColor="#b08fe7" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${gradientId})`}
        d="M28 68a12 12 0 0 1-2.2-23.7A19 19 0 0 1 62 33a16 16 0 0 1 13.4 24.6A12 12 0 0 1 73 68Z"
      />
      <rect x="34" y="46" width="6.5" height="15" rx="3.25" fill="#0b1020" />
      <rect x="44.75" y="38" width="6.5" height="23" rx="3.25" fill="#0b1020" />
      <rect x="55.5" y="43" width="6.5" height="18" rx="3.25" fill="#0b1020" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoIcon size={34} />
      <span className="font-display text-lg font-bold tracking-tight">
        Angels
        <span className="bg-gradient-to-r from-cielo-500 to-loto-400 bg-clip-text text-transparent">
          Cloud
        </span>
      </span>
    </span>
  )
}
