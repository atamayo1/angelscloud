import { describe, expect, it } from 'vitest'
import { resolveNextIndex, resolvePrevIndex } from './player-store'

describe('resolveNextIndex', () => {
  const base = { index: 0, count: 3, shuffle: false, repeat: 'off' as const }

  it('avanza secuencial y se detiene al final sin repeat', () => {
    expect(resolveNextIndex({ ...base, manual: true })).toBe(1)
    expect(resolveNextIndex({ ...base, index: 2, manual: false })).toBeNull()
  })

  it('repeat-one repite en automático pero no en manual', () => {
    expect(
      resolveNextIndex({ ...base, index: 1, repeat: 'one', manual: false }),
    ).toBe(1)
    expect(
      resolveNextIndex({ ...base, index: 1, repeat: 'one', manual: true }),
    ).toBe(2)
  })

  it('repeat-all vuelve al inicio al terminar', () => {
    expect(
      resolveNextIndex({ ...base, index: 2, repeat: 'all', manual: false }),
    ).toBe(0)
  })

  it('shuffle nunca repite la actual si hay más de una', () => {
    const next = resolveNextIndex({
      ...base,
      index: 1,
      shuffle: true,
      manual: true,
      random: () => 0.99,
    })
    expect(next).not.toBe(1)
  })
})

describe('resolvePrevIndex', () => {
  it('reinicia la canción si ya sonaron más de 3 segundos', () => {
    expect(resolvePrevIndex({ index: 2, currentTime: 12 })).toBe(2)
  })

  it('retrocede una pista al inicio de la canción', () => {
    expect(resolvePrevIndex({ index: 2, currentTime: 1 })).toBe(1)
    expect(resolvePrevIndex({ index: 0, currentTime: 1 })).toBe(0)
  })
})
