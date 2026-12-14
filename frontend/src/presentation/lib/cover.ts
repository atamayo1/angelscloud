const GRADIENTS = [
  'from-cielo-500 to-loto-400',
  'from-loto-400 to-angels-500',
  'from-angels-500 to-cielo-500',
  'from-loto-500 to-cielo-400',
] as const

/** Degradado determinista por título (arte de portada CSS, sin imágenes falsas). */
export function coverGradient(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return GRADIENTS[hash % GRADIENTS.length]
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('')
}
