import { create } from 'zustand'
import type { Track } from '@/domain/track'
import {
  applyRate,
  applyVolume,
  audioCurrentTime,
  bindAudioEvents,
  loadTrack,
  pauseAudio,
  playAudio,
  seekAudio,
} from '@/infrastructure/audio/engine'

export type RepeatMode = 'off' | 'all' | 'one'

const STORAGE_KEY = 'ac-player-v1'

interface PersistedPlayer {
  queue: Track[]
  index: number
  currentTime: number
  volume: number
  muted: boolean
  shuffle: boolean
  repeat: RepeatMode
  rate: number
}

export interface PlayerState {
  queue: Track[]
  index: number
  isPlaying: boolean
  currentTime: number
  duration: number
  volume: number
  muted: boolean
  shuffle: boolean
  repeat: RepeatMode
  rate: number
  error: string | null
  pendingSeek: number | null
  playTrack: (track: Track, queue?: Track[]) => void
  playQueue: (tracks: Track[], startIndex?: number) => void
  togglePlay: () => void
  next: (manual?: boolean) => void
  previous: () => void
  seek: (seconds: number) => void
  setVolume: (volume: number) => void
  toggleMute: () => void
  toggleShuffle: () => void
  cycleRepeat: () => void
  cycleRate: () => void
  removeFromQueue: (index: number) => void
  clearQueue: () => void
  stop: () => void
}

/** Siguiente índice según shuffle/repeat; null = detenerse al final. */
export function resolveNextIndex(args: {
  index: number
  count: number
  shuffle: boolean
  repeat: RepeatMode
  manual: boolean
  random?: () => number
}): number | null {
  const { index, count, shuffle, repeat, manual } = args
  if (count === 0) return null
  if (!manual && repeat === 'one') return index
  if (shuffle && count > 1) {
    const random = args.random ?? Math.random
    let candidate = Math.floor(random() * count)
    let guard = 0
    while (candidate === index && guard < 10) {
      candidate = Math.floor(random() * count)
      guard += 1
    }
    return candidate
  }
  if (index + 1 < count) return index + 1
  return manual || repeat === 'all' ? 0 : null
}

/** Anterior: reinicia si ya sonaron >3s; si no, pista anterior. */
export function resolvePrevIndex(args: {
  index: number
  currentTime: number
}): number {
  if (args.currentTime > 3) return args.index
  return Math.max(0, args.index - 1)
}

function loadRestored(): Partial<PersistedPlayer> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as PersistedPlayer
    if (!Array.isArray(parsed.queue)) return {}
    return {
      queue: parsed.queue.filter((t) => t && typeof t.audio === 'string'),
      index: typeof parsed.index === 'number' ? parsed.index : 0,
      currentTime: typeof parsed.currentTime === 'number' ? parsed.currentTime : 0,
      volume: typeof parsed.volume === 'number' ? parsed.volume : 0.9,
      muted: Boolean(parsed.muted),
      shuffle: Boolean(parsed.shuffle),
      repeat: parsed.repeat ?? 'off',
      rate: typeof parsed.rate === 'number' ? parsed.rate : 1,
    }
  } catch {
    return {}
  }
}

function persist(state: PlayerState) {
  try {
    const data: PersistedPlayer = {
      queue: state.queue,
      index: state.index,
      currentTime: state.currentTime,
      volume: state.volume,
      muted: state.muted,
      shuffle: state.shuffle,
      repeat: state.repeat,
      rate: state.rate,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Almacenamiento lleno/no disponible: la reproducción sigue sin persistir.
  }
}

function updateMediaSession(track: Track) {
  if (!('mediaSession' in navigator)) return
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: track.artist_name ?? 'Artista AngelsCloud',
    album: track.audius ? 'Audius · AngelsCloud' : 'AngelsCloud — Music in Heaven',
    artwork: track.audius?.image ? [{ src: track.audius.image }] : [],
  })
}

const restored = loadRestored()

export const usePlayerStore = create<PlayerState>()((set, get) => {
  const startTrack = (track: Track, autoplay: boolean) => {
    loadTrack(track.audio)
    applyVolume(get().volume, get().muted)
    applyRate(get().rate)
    updateMediaSession(track)
    set({ error: null, currentTime: 0, duration: track.duration ?? 0 })
    if (autoplay) {
      void playAudio().then((ok) => {
        if (ok === false && get().queue[get().index]?.id === track.id) {
          set({
            isPlaying: false,
            error:
              'No se pudo iniciar esta canción. Vuelve a intentarlo o pasa a la siguiente.',
          })
        }
      })
    }
  }

  const persistNow = () => persist(get())

  return {
    queue: restored.queue ?? [],
    index: restored.index ?? 0,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: restored.volume ?? 0.9,
    muted: restored.muted ?? false,
    shuffle: restored.shuffle ?? false,
    repeat: restored.repeat ?? 'off',
    rate: restored.rate ?? 1,
    error: null,
    pendingSeek: null,

    playTrack: (track, queue) => {
      const q = queue && queue.length > 0 ? queue : [track]
      const idx = Math.max(
        0,
        q.findIndex((t) => t.id === track.id),
      )
      set({ queue: q, index: idx, isPlaying: false })
      startTrack(q[idx], true)
      persistNow()
    },

    playQueue: (tracks, startIndex = 0) => {
      if (tracks.length === 0) return
      const idx = Math.min(Math.max(0, startIndex), tracks.length - 1)
      set({ queue: tracks, index: idx, isPlaying: false })
      startTrack(tracks[idx], true)
      persistNow()
    },

    togglePlay: () => {
      const track = get().queue[get().index]
      if (!track) return
      if (get().isPlaying) {
        pauseAudio()
        set({ isPlaying: false })
      } else {
        const { duration } = get()
        // Restaurar posición guardada (recarga) antes de reproducir.
        const restoredTime = get().currentTime
        if (restoredTime > 0 && Math.abs(audioCurrentTime() - restoredTime) > 1) {
          seekAudio(restoredTime)
        }
        if (duration > 0 && get().currentTime >= duration) {
          seekAudio(0)
          set({ currentTime: 0 })
        }
        void playAudio().then((ok) => {
          if (ok) set({ isPlaying: true, error: null })
        })
      }
      persistNow()
    },

    next: (manual = true) => {
      const { queue, index, shuffle, repeat } = get()
      const target = resolveNextIndex({
        index,
        count: queue.length,
        shuffle,
        repeat,
        manual,
      })
      if (target === null) {
        pauseAudio()
        seekAudio(0)
        set({ isPlaying: false, currentTime: 0 })
        persistNow()
        return
      }
      set({ index: target })
      startTrack(queue[target], true)
      persistNow()
    },

    previous: () => {
      const { queue, index, currentTime, isPlaying } = get()
      const target = resolvePrevIndex({ index, currentTime })
      if (target === index) {
        seekAudio(0)
        set({ currentTime: 0 })
        return
      }
      set({ index: target })
      startTrack(queue[target], isPlaying)
      persistNow()
    },

    seek: (seconds) => {
      const clamped = Math.max(0, seconds)
      if (get().duration > 0) {
        const bounded = Math.min(clamped, get().duration)
        seekAudio(bounded)
        set({ currentTime: bounded, pendingSeek: null })
      } else {
        // Metadata aún no llega: se aplica al cargar la pista.
        set({ pendingSeek: clamped })
      }
    },

    setVolume: (volume) => {
      const v = Math.min(1, Math.max(0, volume))
      applyVolume(v, false)
      set({ volume: v, muted: false })
      persistNow()
    },

    toggleMute: () => {
      const muted = !get().muted
      applyVolume(get().volume, muted)
      set({ muted })
      persistNow()
    },

    toggleShuffle: () => {
      set((s) => ({ shuffle: !s.shuffle }))
      persistNow()
    },

    cycleRepeat: () => {
      set((s) => ({
        repeat: s.repeat === 'off' ? 'all' : s.repeat === 'all' ? 'one' : 'off',
      }))
      persistNow()
    },

    cycleRate: () => {
      const rates = [1, 1.25, 1.5, 2]
      const rate = rates[(rates.indexOf(get().rate) + 1) % rates.length]
      applyRate(rate)
      set({ rate })
      persistNow()
    },

    removeFromQueue: (removeIndex) => {
      const { queue, index, isPlaying } = get()
      const nextQueue = queue.filter((_, i) => i !== removeIndex)
      if (nextQueue.length === 0) {
        pauseAudio()
        set({ queue: [], index: 0, isPlaying: false, currentTime: 0, duration: 0 })
        persistNow()
        return
      }
      let nextIndex = index
      if (removeIndex < index) nextIndex = index - 1
      if (removeIndex === index) {
        nextIndex = Math.min(removeIndex, nextQueue.length - 1)
        set({ queue: nextQueue, index: nextIndex })
        startTrack(nextQueue[nextIndex], isPlaying)
        persistNow()
        return
      }
      set({ queue: nextQueue, index: nextIndex })
      persistNow()
    },

    clearQueue: () => {
      pauseAudio()
      set({ queue: [], index: 0, isPlaying: false, currentTime: 0, duration: 0 })
      persistNow()
    },

    stop: () => {
      pauseAudio()
      set({ isPlaying: false })
    },
  }
})

// Cableado del motor de audio con el store (una sola vez).
bindAudioEvents({
  onTimeUpdate: (currentTime, duration) => {
    const pending = usePlayerStore.getState().pendingSeek
    if (pending != null && duration > 0) {
      const target = Math.min(pending, duration)
      seekAudio(target)
      usePlayerStore.setState({ currentTime: target, duration, pendingSeek: null })
      return
    }
    usePlayerStore.setState({ currentTime, duration })
  },
  onEnded: () => {
    usePlayerStore.getState().next(false)
  },
  onPlayingChange: (playing) => {
    usePlayerStore.setState({ isPlaying: playing })
  },
  onError: (message) => {
    usePlayerStore.setState({ isPlaying: false, error: message })
  },
})

// Controles de pantalla de bloqueo / audífonos (Media Session API).
if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
  const store = () => usePlayerStore.getState()
  navigator.mediaSession.setActionHandler('play', () => store().togglePlay())
  navigator.mediaSession.setActionHandler('pause', () => store().stop())
  navigator.mediaSession.setActionHandler('nexttrack', () => store().next(true))
  navigator.mediaSession.setActionHandler('previoustrack', () =>
    store().previous(),
  )
  navigator.mediaSession.setActionHandler('seekbackward', () =>
    store().seek(store().currentTime - 10),
  )
  navigator.mediaSession.setActionHandler('seekforward', () =>
    store().seek(store().currentTime + 10),
  )
}

// Restaurar la pista persistida en pausa (sin autoplay al recargar).
{
  const state = usePlayerStore.getState()
  const track = state.queue[state.index]
  if (track) {
    loadTrack(track.audio)
    applyVolume(state.volume, state.muted)
    applyRate(state.rate)
    updateMediaSession(track)
    if (restored.currentTime) {
      usePlayerStore.setState({ currentTime: restored.currentTime })
    }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => persist(usePlayerStore.getState()))
}
