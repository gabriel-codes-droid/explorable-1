import type { Challenge } from './types'
import { addHawk, createWorld } from '../sim/world'
import { S } from '../components/controls/sliderSpec'

const MAX_LOSSES = 5
const SURVIVE = 20

export const surviveTheHawk: Challenge = {
  id: 'survive-the-hawk',
  title: 'Survive the hawk',
  goal: `A hawk is hunting. Keep it to fewer than ${MAX_LOSSES} catches for ${SURVIVE} seconds.`,
  hint: 'The hawk is slower than a fleeing boid but it never stops. Boids that notice it late get eaten, so give them more warning (fear radius) and some room to dodge (separation).',
  lesson: "Each boid only reacts to what's near it, but because neighbours react to each other the warning spreads through the flock faster than the hawk can fly.",
  params: { separation: 0.3, alignment: 1.0, cohesion: 2.5, fearRadius: 10, edges: 'wrap' },
  controls: [S.fearRadius, S.separation, S.cohesion, S.alignment],
  tool: 'none',
  timeLimit: SURVIVE,
  setup(w, h) {
    const world = createWorld(60, w, h)
    // Keep the starting flock away from the hawk so nobody is eaten in the first second.
    for (const b of world.boids) {
      b.x = w * 0.35 + (b.x / w) * w * 0.6
      b.y = h * 0.3 + (b.y / h) * h * 0.65
    }
    addHawk(world, w * 0.08, h * 0.12)
    return world
  },
  check(world, elapsed) {
    const progress = `${world.caught} caught / ${MAX_LOSSES} · ${Math.max(0, SURVIVE - elapsed).toFixed(0)}s left`
    const meter = Math.min(1, elapsed / SURVIVE)
    if (world.caught >= MAX_LOSSES) return { result: 'failed', progress, meter }
    if (elapsed >= SURVIVE) return { result: 'won', progress, meter: 1 }
    return { result: null, progress, meter }
  },
}
