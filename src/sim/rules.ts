import type { Boid, Point, SimParams, World } from './types'
import type { SpatialHash } from './spatialHash'
import { steer } from './vector'

export const LURE_RADIUS = 140

/** Per-rule forces for one boid, kept separate so the UI can draw each arrow. */
export interface Forces {
  sepX: number; sepY: number
  aliX: number; aliY: number
  cohX: number; cohY: number
  avoidX: number; avoidY: number
  fleeX: number; fleeY: number
  lureX: number; lureY: number
  neighbours: number
}

export function emptyForces(): Forces {
  return {
    sepX: 0, sepY: 0, aliX: 0, aliY: 0, cohX: 0, cohY: 0,
    avoidX: 0, avoidY: 0, fleeX: 0, fleeY: 0, lureX: 0, lureY: 0, neighbours: 0,
  }
}

/** Shortest offset from a to b, accounting for wrap-around edges. */
export function offset(world: World, wrap: boolean, ax: number, ay: number, bx: number, by: number) {
  let dx = bx - ax
  let dy = by - ay
  if (wrap) {
    dx -= world.width * Math.round(dx / world.width)
    dy -= world.height * Math.round(dy / world.height)
  }
  return [dx, dy] as const
}

/** Can boid `b` see a point at offset (dx, dy)? Same test the rules use, so the overlay never lies. */
export function canSee(b: Boid, dx: number, dy: number, p: SimParams): boolean {
  const d2 = dx * dx + dy * dy
  if (d2 > p.perception * p.perception || d2 === 0) return false
  if (p.fov >= 360) return true
  const d = Math.sqrt(d2)
  const speed = Math.hypot(b.vx, b.vy) || 1
  return (dx * b.vx + dy * b.vy) / (d * speed) >= Math.cos(((p.fov * Math.PI) / 180) / 2)
}

/**
 * The three Reynolds rules (separation, alignment, cohesion), plus obstacle avoidance,
 * fleeing threats and seeking a lure. Writes unweighted forces into `out`; world.ts applies weights.
 */
export function computeForces(
  i: number, world: World, p: SimParams, hash: SpatialHash, out: Forces,
): Forces {
  const { boids } = world
  const b = boids[i]
  const wrap = p.edges === 'wrap'
  const space2 = p.personalSpace * p.personalSpace

  let n = 0
  let avx = 0, avy = 0 // summed neighbour velocity (alignment)
  let ox = 0, oy = 0   // summed offset to neighbours (cohesion)
  let sx = 0, sy = 0   // summed push-away (separation)

  hash.query(b.x, b.y, wrap, (j) => {
    if (j === i) return
    const o = boids[j]
    const [dx, dy] = offset(world, wrap, b.x, b.y, o.x, o.y)
    if (!canSee(b, dx, dy, p)) return
    n++
    avx += o.vx; avy += o.vy
    ox += dx; oy += dy
    const d2 = dx * dx + dy * dy
    if (d2 < space2) {
      // Push harder the closer they are (1/d falloff).
      sx -= dx / d2; sy -= dy / d2
    }
  })

  for (const k in out) (out as unknown as Record<string, number>)[k] = 0
  out.neighbours = n

  if (n > 0 && p.rulesOn) {
    ;[out.aliX, out.aliY] = steer(avx, avy, b.vx, b.vy, p.maxSpeed, p.maxForce)
    ;[out.cohX, out.cohY] = steer(ox, oy, b.vx, b.vy, p.maxSpeed, p.maxForce)
    if (sx !== 0 || sy !== 0) {
      ;[out.sepX, out.sepY] = steer(sx, sy, b.vx, b.vy, p.maxSpeed, p.maxForce)
    }
  }

  // Obstacles (and walls, in bounce mode): steer away from anything within the look-ahead distance.
  const look = Math.max(20, p.perception * 0.6)
  let px = 0, py = 0
  if (!wrap) {
    const wall = 40
    if (b.x < wall) px += (wall - b.x) / wall
    if (b.x > world.width - wall) px -= (b.x - world.width + wall) / wall
    if (b.y < wall) py += (wall - b.y) / wall
    if (b.y > world.height - wall) py -= (b.y - world.height + wall) / wall
  }
  if (world.obstacles.length) {
    for (const ob of world.obstacles) {
      const dx = b.x - ob.x
      const dy = b.y - ob.y
      const d = Math.hypot(dx, dy) || 0.001
      const gap = d - ob.r
      if (gap < look) {
        const w = (look - gap) / look
        px += (dx / d) * w; py += (dy / d) * w
      }
    }
  }
  if (px !== 0 || py !== 0) [out.avoidX, out.avoidY] = steer(px, py, b.vx, b.vy, p.maxSpeed, p.maxForce * 2)

  // Threats: the pointer and any hawks.
  let fx = 0, fy = 0
  const fear2 = p.fearRadius * p.fearRadius
  const flee = (t: Point) => {
    const [dx, dy] = offset(world, wrap, t.x, t.y, b.x, b.y)
    const d2 = dx * dx + dy * dy
    if (d2 < fear2 && d2 > 0) {
      fx += dx / d2; fy += dy / d2
    }
  }
  if (world.pointer) flee(world.pointer)
  for (const h of world.hawks) flee(h)
  if (fx !== 0 || fy !== 0) [out.fleeX, out.fleeY] = steer(fx, fy, b.vx, b.vy, p.maxSpeed * 1.6, p.maxForce * 3)

  // The lure only reaches nearby boids: the rest have to follow their neighbours.
  if (world.lure) {
    const [dx, dy] = offset(world, wrap, b.x, b.y, world.lure.x, world.lure.y)
    if (dx * dx + dy * dy < LURE_RADIUS * LURE_RADIUS) {
      ;[out.lureX, out.lureY] = steer(dx, dy, b.vx, b.vy, p.maxSpeed, p.maxForce * 0.8)
    }
  }
  return out
}
