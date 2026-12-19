import type { SimParams } from './types'
import { DEFAULT_PARAMS } from './world'

export interface Preset {
  name: string
  blurb: string
  params: Partial<SimParams>
  count?: number
}

/** Sandbox presets (S4). Values are starting points: tune them by eye. */
export const PRESETS: Preset[] = [
  { name: 'Starling murmuration', blurb: 'Tight, swirling, huge.', count: 600,
    params: { separation: 1.4, alignment: 1.3, cohesion: 1.0, perception: 45, fov: 270 } },
  { name: 'Fish school', blurb: 'Strong alignment, wide view.', count: 250,
    params: { separation: 1.8, alignment: 1.8, cohesion: 0.6, perception: 70, fov: 340 } },
  { name: 'Gnat swarm', blurb: 'All cohesion, no agreement.', count: 200,
    params: { separation: 0.6, alignment: 0, cohesion: 1.6, noise: 0.3 } },
  { name: 'Bumper cars', blurb: 'Separation only.', count: 150,
    params: { separation: 2.5, alignment: 0, cohesion: 0 } },
  { name: 'Conga line', blurb: 'Narrow vision makes followers.', count: 120,
    params: { separation: 1.2, alignment: 1.6, cohesion: 1.2, fov: 90, perception: 80 } },
]

export function applyPreset(p: Preset): SimParams {
  return { ...DEFAULT_PARAMS, ...p.params }
}
