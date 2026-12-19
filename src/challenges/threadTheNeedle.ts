import type { Challenge } from './types'
import { emptyWorld } from '../sim/world'
import { fractionIn } from '../sim/metrics'
import { S } from '../components/controls/sliderSpec'

const COUNT = 60
const TARGET = 0.8

export const threadTheNeedle: Challenge = {
  id: 'thread-the-needle',
  title: 'Thread the needle',
  goal: 'Get 80% of the flock through the gap in the wall and into the green zone. Drag the yellow lure to lead them.',
  hint: "The lure only reaches nearby boids, so the rest have to copy the leaders. Alignment makes them follow the leaders' heading. Too much obstacle avoidance makes them shy of the gap itself.",
  lesson: 'Nobody steers the whole flock. Once a few boids find the way, cohesion and alignment pull the rest along behind them.',
  params: { separation: 1.6, alignment: 0, cohesion: 0, avoidance: 2.5, perception: 50, edges: 'bounce' },
  controls: [S.alignment, S.cohesion, S.avoidance, S.separation],
  tool: 'lure',
  timeLimit: 40,
  setup(w, h) {
    const world = emptyWorld(w, h)
    // Wall of solid circles down the middle, with one gap.
    const wallX = w * 0.5
    const r = 12
    const gapCenter = h * 0.3
    const gapHalf = 34
    for (let y = r; y < h; y += r * 1.6) {
      if (Math.abs(y - gapCenter) > gapHalf + r) world.obstacles.push({ x: wallX, y, r })
    }
    for (let i = 0; i < COUNT; i++) {
      const a = Math.random() * Math.PI * 2
      world.boids.push({
        x: w * (0.05 + Math.random() * 0.2), y: h * (0.35 + Math.random() * 0.5),
        vx: Math.cos(a) * 2, vy: Math.sin(a) * 2,
      })
    }
    world.goal = { x: w * 0.78, y: 0, w: w * 0.22, h }
    world.lure = { x: w * 0.2, y: h * 0.6 }
    return world
  },
  check(world, elapsed) {
    const f = fractionIn(world.boids, world.goal!, COUNT)
    const progress = `${Math.round(f * 100)}% in the zone / ${TARGET * 100}%`
    const meter = Math.min(1, f / TARGET)
    if (f >= TARGET) return { result: 'won', progress, meter: 1 }
    if (elapsed > this.timeLimit) return { result: 'failed', progress, meter }
    return { result: null, progress, meter }
  },
}
