import { describe, expect, it } from 'vitest'
import {
  STUDIO_KINDS,
  creditCost,
  isProcessing,
} from '@/domain/studio'

describe('creditCost', () => {
  it('cobra 1 crédito por master y metadata, 3 por stems', () => {
    expect(creditCost('master')).toBe(1)
    expect(creditCost('metadata')).toBe(1)
    expect(creditCost('stems')).toBe(3)
  })

  it('solo ofrece los tipos implementados en el Audio Service', () => {
    expect(STUDIO_KINDS.map((k) => k.value)).toEqual([
      'master',
      'stems',
      'metadata',
    ])
  })
})

describe('isProcessing', () => {
  it('es true mientras el job está en cola o corriendo', () => {
    expect(isProcessing('queued')).toBe(true)
    expect(isProcessing('running')).toBe(true)
  })

  it('es false en estados finales', () => {
    expect(isProcessing('done')).toBe(false)
    expect(isProcessing('failed')).toBe(false)
  })
})
