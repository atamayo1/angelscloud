import { describe, expect, it, vi } from 'vitest'
import { audioElement, playAudio } from './engine'

describe('inicio de la reproducción', () => {
  it('distingue una pausa rápida de un bloqueo del navegador', async () => {
    const play = vi.spyOn(audioElement!, 'play')
    try {
      play.mockRejectedValueOnce(new DOMException('Pausa', 'AbortError'))
      expect(await playAudio()).toBeUndefined()
      play.mockRejectedValueOnce(new DOMException('Bloqueado', 'NotAllowedError'))
      expect(await playAudio()).toBe(false)
    } finally {
      play.mockRestore()
    }
  })
})
