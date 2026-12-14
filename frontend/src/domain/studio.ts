export type StudioKind = 'master' | 'stems' | 'metadata' | 'cover'
export type StudioStatus = 'queued' | 'running' | 'done' | 'failed'

export interface StudioJob {
  id: number
  track: number | null
  source_audio: string | null
  kind: StudioKind
  status: StudioStatus
  credits_cost: number
  outputs: Record<string, string> | null
  error: string | null
  created_at: string
  updated_at: string
}

export interface StudioKindOption {
  value: StudioKind
  label: string
  credits: number
}

export const STUDIO_KINDS: StudioKindOption[] = [
  { value: 'master', label: 'Mastering IA', credits: 1 },
  { value: 'stems', label: 'Separar stems', credits: 3 },
  { value: 'metadata', label: 'Analizar metadata', credits: 1 },
]

export function creditCost(kind: StudioKind): number {
  return STUDIO_KINDS.find((k) => k.value === kind)?.credits ?? 1
}

export function isProcessing(status: StudioStatus): boolean {
  return status === 'queued' || status === 'running'
}
