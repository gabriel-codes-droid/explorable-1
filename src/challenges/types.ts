import type { SimParams, World } from '../sim/types'
import type { SliderSpec } from '../components/controls/sliderSpec'

export type CanvasTool = 'scare' | 'lure' | 'none'

export interface CheckResult {
  result: 'won' | 'failed' | null
  /** Short live status, e.g. "Order 0.72 / 0.90 · 3 groups" */
  progress: string
  /** 0..1 for the progress bar */
  meter: number
}

export interface Challenge {
  id: string
  title: string
  goal: string
  hint: string
  /** Shown once the player wins: what they just learned. */
  lesson: string
  /** Starting params (deliberately bad, so there is something to fix). */
  params: Partial<SimParams>
  /** The only sliders the player gets. */
  controls: SliderSpec[]
  tool: CanvasTool
  timeLimit: number
  setup(width: number, height: number): World
  /** `mem` is a scratch object reset at the start of each attempt. */
  check(world: World, elapsed: number, dt: number, mem: Record<string, number>): CheckResult
}
