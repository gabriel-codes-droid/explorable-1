import type { SimParams } from '../sim/types'
import { DEFAULT_PARAMS } from '../sim/world'

/** Short keys keep share links readable: ?sep=1.6&ali=1&coh=0.8&n=400 */
const KEYS: Record<string, keyof SimParams> = {
  sep: 'separation', ali: 'alignment', coh: 'cohesion', avo: 'avoidance', r: 'perception', fov: 'fov',
  ps: 'personalSpace', vmax: 'maxSpeed', fmax: 'maxForce', noise: 'noise', fear: 'fearRadius',
}

export interface SandboxState {
  params: SimParams
  count: number
}

/** Reads a sandbox shared via URL, or null if the URL has none. */
export function readSandboxFromUrl(): SandboxState | null {
  const q = new URLSearchParams(window.location.search)
  if (!q.has('sandbox')) return null
  const params: SimParams = { ...DEFAULT_PARAMS }
  for (const [short, key] of Object.entries(KEYS)) {
    const v = Number(q.get(short))
    if (q.has(short) && Number.isFinite(v)) (params[key] as number) = v
  }
  if (q.get('edges') === 'bounce') params.edges = 'bounce'
  const n = Number(q.get('n'))
  return { params, count: Number.isFinite(n) && n > 0 ? Math.min(1000, n) : 300 }
}

export function sandboxUrl({ params, count }: SandboxState): string {
  const q = new URLSearchParams({ sandbox: '1' })
  for (const [short, key] of Object.entries(KEYS)) q.set(short, String(+(params[key] as number).toFixed(3)))
  if (params.edges === 'bounce') q.set('edges', 'bounce')
  q.set('n', String(count))
  return `${window.location.origin}${window.location.pathname}?${q}#sandbox`
}
