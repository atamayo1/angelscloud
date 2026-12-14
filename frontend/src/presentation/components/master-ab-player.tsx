import { useRef, useState } from 'react'
import { ArrowLeftRight, Download } from 'lucide-react'
import { cn } from '@/presentation/lib/utils'

type Mode = 'before' | 'after'

interface MasterABPlayerProps {
  beforeUrl: string
  afterUrl: string
  beforeLufs?: string | null
  targetLufs?: number
}

export function MasterABPlayer({
  beforeUrl,
  afterUrl,
  beforeLufs,
  targetLufs = -14,
}: MasterABPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const seekRef = useRef<number | null>(null)
  const playRef = useRef(false)
  const [mode, setMode] = useState<Mode>('after')

  function switchTo(next: Mode) {
    if (next === mode) return
    const el = audioRef.current
    if (el) {
      seekRef.current = el.currentTime
      playRef.current = !el.paused
    }
    setMode(next)
  }

  return (
    <div className="rounded-2xl border border-ink-700 bg-ink-800/50 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Antes / Después</p>
          <p className="text-xs text-gray-500">
            Cambia entre el original y el master IA sin perder el punto de
            reproducción.
          </p>
        </div>
        <div className="flex rounded-lg border border-ink-600 p-0.5">
          {(['before', 'after'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => switchTo(value)}
              className={cn(
                'rounded-md px-3 py-1 text-xs font-medium transition-colors',
                mode === value
                  ? 'bg-angels-600 text-white'
                  : 'text-gray-400 hover:text-white',
              )}
            >
              {value === 'before' ? 'Original' : 'Master IA'}
            </button>
          ))}
        </div>
      </div>

      <audio
        key={mode}
        ref={audioRef}
        src={mode === 'before' ? beforeUrl : afterUrl}
        controls
        preload="metadata"
        className="mt-4 w-full"
        onLoadedMetadata={(event) => {
          const el = event.currentTarget
          if (seekRef.current != null) {
            el.currentTime = seekRef.current
            seekRef.current = null
          }
          if (playRef.current) {
            playRef.current = false
            void el.play()
          }
        }}
      />

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500">
        <span className="rounded-full border border-ink-600 px-2 py-0.5">
          Original {beforeLufs ? `${beforeLufs} LUFS` : '—'}
        </span>
        <ArrowLeftRight className="size-3" />
        <span className="rounded-full border border-angels-600/50 bg-angels-600/10 px-2 py-0.5 text-angels-300">
          Master {targetLufs} LUFS
        </span>
        <a
          href={afterUrl}
          download
          className="ml-auto inline-flex items-center gap-1 text-angels-300 hover:text-angels-200"
        >
          <Download className="size-3" /> Descargar master
        </a>
      </div>
    </div>
  )
}
