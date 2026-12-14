import { useEffect, useRef, useState } from 'react'
import { formatDuration } from '@/domain/track'
import { useTheme } from '@/presentation/theme/useTheme'

const decodedCache = new Map<string, number[]>()

async function decodePeaks(url: string, signal: AbortSignal): Promise<number[]> {
  const cached = decodedCache.get(url)
  if (cached) return cached
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`audio ${res.status}`)
  const buffer = await res.arrayBuffer()
  const Ctx = window.AudioContext
  const ctx = new Ctx()
  try {
    const audio = await ctx.decodeAudioData(buffer)
    const data = audio.getChannelData(0)
    const blocks = 120
    const per = Math.max(1, Math.floor(data.length / blocks))
    const peaks: number[] = []
    for (let i = 0; i < blocks; i += 1) {
      let max = 0
      const start = i * per
      for (let j = start; j < Math.min(data.length, start + per); j += 1) {
        const v = Math.abs(data[j])
        if (v > max) max = v
      }
      peaks.push(Math.round(max * 1000) / 1000)
    }
    decodedCache.set(url, peaks)
    return peaks
  } finally {
    void ctx.close().catch(() => undefined)
  }
}

/**
 * Waveform interactiva: usa los picos precomputados del backend o los calcula
 * decodificando el audio real. Nunca dibuja datos inventados: mientras no hay
 * picos, muestra solo la línea de progreso.
 */
export function Waveform({
  peaks,
  audioUrl,
  currentTime,
  duration,
  onSeek,
  height = 56,
  label = 'Barra de progreso del audio',
}: {
  peaks?: number[]
  audioUrl: string
  currentTime: number
  duration: number
  onSeek: (seconds: number) => void
  height?: number
  label?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)
  const [decoded, setDecoded] = useState<number[]>([])
  const { resolved } = useTheme()

  const effectivePeaks = peaks && peaks.length > 0 ? peaks : decoded

  useEffect(() => {
    if (peaks && peaks.length > 0) return
    if (!audioUrl) return
    const controller = new AbortController()
    let cancelled = false
    decodePeaks(audioUrl, controller.signal)
      .then((p) => {
        if (!cancelled) setDecoded(p)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [audioUrl, peaks])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    const draw = () => {
      const width = wrap.clientWidth
      if (width === 0) return
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.scale(dpr, dpr)

      const rootStyle = getComputedStyle(document.documentElement)
      const sky = rootStyle.getPropertyValue('--ac-sky').trim() || '#61b4f4'
      const purple = rootStyle.getPropertyValue('--ac-purple').trim() || '#b08fe7'
      const muted = rootStyle.getPropertyValue('--border').trim() || '#293653'

      const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0
      ctx.clearRect(0, 0, width, height)

      if (effectivePeaks.length === 0) {
        ctx.fillStyle = muted
        const y = height / 2 - 1.5
        ctx.fillRect(0, y, width * progress, 3)
        ctx.fillRect(width * progress, y, width * (1 - progress), 3)
        return
      }

      const gap = 2
      const barW = Math.max(2, (width - gap * (effectivePeaks.length - 1)) / effectivePeaks.length)
      effectivePeaks.forEach((peak, i) => {
        const x = i * (barW + gap)
        const h = Math.max(3, peak * (height - 6))
        const y = (height - h) / 2
        const played = (i + 0.5) / effectivePeaks.length <= progress
        ctx.fillStyle = played ? sky : muted
        ctx.beginPath()
        ctx.roundRect(x, y, barW, h, Math.min(2, barW / 2))
        ctx.fill()
      })

      const headX = progress * width
      ctx.fillStyle = purple
      ctx.fillRect(Math.max(0, headX - 1), 0, 2, height)
    }

    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [effectivePeaks, currentTime, duration, height, resolved])

  const seekFromClientX = (clientX: number) => {
    const wrap = wrapRef.current
    if (!wrap || duration <= 0) return
    const rect = wrap.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    onSeek(ratio * duration)
  }

  const percent = duration > 0 ? Math.round((currentTime / duration) * 100) : 0

  return (
    <div
      ref={wrapRef}
      className="relative w-full cursor-pointer touch-none"
      style={{ height }}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(currentTime)}
      aria-valuetext={`${formatDuration(currentTime)} de ${formatDuration(duration)}`}
      title={`${formatDuration(currentTime)} / ${formatDuration(duration)}`}
      onPointerDown={(e) => {
        draggingRef.current = true
        ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
        seekFromClientX(e.clientX)
      }}
      onPointerMove={(e) => {
        if (draggingRef.current) seekFromClientX(e.clientX)
      }}
      onPointerUp={() => {
        draggingRef.current = false
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault()
          onSeek(currentTime + 5)
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault()
          onSeek(currentTime - 5)
        }
      }}
    >
      <canvas ref={canvasRef} className="block" aria-hidden="true" />
      <span className="sr-only">{percent}% reproducido</span>
    </div>
  )
}
