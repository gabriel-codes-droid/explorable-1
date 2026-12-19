import type { SimParams } from '../../sim/types'

export interface SliderSpec {
  param: keyof SimParams
  label: string
  min: number
  max: number
  step?: number
  format?: (v: number) => string
}

export const px = (v: number) => `${Math.round(v)}px`
export const deg = (v: number) => `${Math.round(v)}°`

/** Common slider definitions so every section labels things the same way. */
export const S = {
  separation: { param: 'separation', label: 'Separation', min: 0, max: 4 },
  alignment: { param: 'alignment', label: 'Alignment', min: 0, max: 3 },
  cohesion: { param: 'cohesion', label: 'Cohesion', min: 0, max: 3 },
  avoidance: { param: 'avoidance', label: 'Obstacle avoidance', min: 0, max: 5 },
  perception: { param: 'perception', label: 'Perception radius', min: 10, max: 150, step: 1, format: px },
  fov: { param: 'fov', label: 'Field of view', min: 30, max: 360, step: 1, format: deg },
  personalSpace: { param: 'personalSpace', label: 'Personal space', min: 5, max: 60, step: 1, format: px },
  maxSpeed: { param: 'maxSpeed', label: 'Max speed', min: 1, max: 6, step: 0.1, format: (v) => v.toFixed(1) },
  maxForce: { param: 'maxForce', label: 'Max turning force', min: 0.01, max: 0.3, step: 0.005, format: (v) => v.toFixed(3) },
  noise: { param: 'noise', label: 'Noise', min: 0, max: 0.5 },
  fearRadius: { param: 'fearRadius', label: 'Fear radius', min: 0, max: 200, step: 1, format: px },
} satisfies Record<string, SliderSpec>
