/**
 * Motor de audio: UN solo HTMLAudioElement para toda la app.
 * La reproducción continúa entre rutas porque el elemento vive fuera del
 * árbol de React (singleton de módulo), no en un componente.
 */
export interface AudioEngineEvents {
  onTimeUpdate: (currentTime: number, duration: number) => void
  onEnded: () => void
  onPlayingChange: (playing: boolean) => void
  onError: (message: string) => void
}

export const audioElement: HTMLAudioElement | null =
  typeof window !== 'undefined' && typeof Audio !== 'undefined'
    ? new Audio()
    : null

let bound = false

export function bindAudioEvents(events: AudioEngineEvents): void {
  if (!audioElement || bound) return
  bound = true
  audioElement.preload = 'auto'

  const emitTime = () => {
    const duration = Number.isFinite(audioElement.duration)
      ? audioElement.duration
      : 0
    events.onTimeUpdate(audioElement.currentTime || 0, duration)
  }
  audioElement.addEventListener('timeupdate', emitTime)
  audioElement.addEventListener('loadedmetadata', emitTime)
  audioElement.addEventListener('durationchange', emitTime)
  audioElement.addEventListener('ended', () => events.onEnded())
  audioElement.addEventListener('play', () => events.onPlayingChange(true))
  audioElement.addEventListener('pause', () => events.onPlayingChange(false))
  audioElement.addEventListener('error', () => {
    if (audioElement.src) {
      events.onError('No se pudo reproducir el audio. Revisa tu conexión e inténtalo de nuevo.')
    }
  })
}

export function loadTrack(url: string): void {
  if (!audioElement || !url) return
  if (audioElement.src !== url) {
    audioElement.src = url
    audioElement.load()
  }
}

export async function playAudio(): Promise<boolean | undefined> {
  if (!audioElement) return false
  try {
    await audioElement.play()
    return true
  } catch (error) {
    // Pausar o cambiar de pista mientras carga cancela play() de forma normal.
    if (error instanceof DOMException && error.name === 'AbortError') return undefined
    return false
  }
}

export function pauseAudio(): void {
  audioElement?.pause()
}

export function seekAudio(seconds: number): void {
  if (!audioElement) return
  try {
    audioElement.currentTime = seconds
  } catch {
    // El medio aún no cargó: el store reintenta al recibir metadata.
  }
}

export function applyVolume(volume: number, muted: boolean): void {
  if (!audioElement) return
  audioElement.volume = Math.min(1, Math.max(0, volume))
  audioElement.muted = muted
}

export function audioCurrentTime(): number {
  return audioElement?.currentTime ?? 0
}

export function applyRate(rate: number): void {
  if (audioElement) audioElement.playbackRate = rate
}
