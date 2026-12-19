import type { Challenge } from './types'
import { createWorld } from '../sim/world'
import { clusterCount, polarization } from '../sim/metrics'
import { S } from '../components/controls/sliderSpec'

const HOLD = 3

export const oneFlock: Challenge = {
  id: 'one-flock',
  title: 'One flock',
  goal: 'Turn this crowd into a single flock that flies one way (order above 0.90, one group) and hold it for 3 seconds.',
  hint: 'Boids can only follow neighbours they can see. Alignment points them the same way, cohesion pulls groups together, and a wider perception radius lets small groups find each other.',
  lesson: 'Alignment gives the flock a direction, cohesion keeps it in one piece, and perception decides how far the effect reaches.',
  params: { separation: 2.5, alignment: 0, cohesion: 0, perception: 25, edges: 'wrap' },
  controls: [S.separation, S.alignment, S.cohesion, S.perception],
  tool: 'none',
  timeLimit: 45,
  setup: (w, h) => createWorld(70, w, h),
  check(world, elapsed, dt, mem) {
    const pol = polarization(world.boids)
    const groups = clusterCount(world.boids, 40, 3, world)
    const ok = pol > 0.9 && groups === 1
    mem.hold = ok ? (mem.hold ?? 0) + dt : 0
    const progress = `order ${pol.toFixed(2)} / 0.90 · ${groups} group${groups === 1 ? '' : 's'}` +
      (ok ? ` · holding ${mem.hold.toFixed(1)}s` : '')
    const meter = ok ? 0.75 + 0.25 * Math.min(1, mem.hold / HOLD) : 0.75 * Math.min(1, pol / 0.9) * (groups === 1 ? 1 : 0.6)
    if (mem.hold >= HOLD) return { result: 'won', progress, meter: 1 }
    if (elapsed > this.timeLimit) return { result: 'failed', progress, meter }
    return { result: null, progress, meter }
  },
}
