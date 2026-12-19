import type { Boid, Hawk, SimParams, World } from './types'
import { SpatialHash } from './spatialHash'
import { computeForces, emptyForces, offset } from './rules'
import { limit, setLength } from './vector'

export const DEFAULT_PARAMS: SimParams = {
  separation: 1.6,
  alignment: 1.0,
  cohesion: 0.8,
  avoidance: 2.0,
  perception: 50,
  fov: 300,
  personalSpace: 22,
  maxSpeed: 3.2,
  maxForce: 0.08,
  noise: 0.04,
  rulesOn: true,
  edges: 'wrap',
  fearRadius: 110,
}

export const CATCH_RADIUS = 8

export function randomBoid(width: number, height: number, speed: number): Boid {
  const a = Math.random() * Math.PI * 2
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
  }
}

export function emptyWorld(width: number, height: number): World {
  return {
    boids: [], width, height, pointer: null, obstacles: [], lure: null, hawks: [],
    caught: 0, goal: null, held: null, recordForces: false, forces: null,
  }
}

export function createWorld(count: number, width: number, height: number, speed = 2.5): World {
  const w = emptyWorld(width, height)
  for (let i = 0; i < count; i++) w.boids.push(randomBoid(width, height, speed))
  return w
}

/** Adds `n` boids in a small burst around (x, y). */
export function spawnAt(world: World, x: number, y: number, n: number, speed: number) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2
    world.boids.push({
      x: x + Math.cos(a) * 6,
      y: y + Math.sin(a) * 6,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
    })
  }
}

export function addHawk(world: World, x: number, y: number, speed = 3.4): Hawk {
  const h = { x, y, vx: speed, vy: 0, speed }
  world.hawks.push(h)
  return h
}

/** Keeps everything inside the canvas after a resize. */
export function resizeWorld(world: World, width: number, height: number) {
  const sx = world.width ? width / world.width : 1
  const sy = world.height ? height / world.height : 1
  const scale = <T extends { x: number; y: number }>(o: T) => { o.x *= sx; o.y *= sy }
  world.boids.forEach(scale)
  world.obstacles.forEach(scale)
  world.hawks.forEach(scale)
  if (world.lure) scale(world.lure)
  if (world.goal) {
    world.goal.x *= sx; world.goal.y *= sy; world.goal.w *= sx; world.goal.h *= sy
  }
  world.width = width
  world.height = height
}

const hash = new SpatialHash()
const forces = emptyForces()
let ax = new Float32Array(0)
let ay = new Float32Array(0)

function ensureForceLog(world: World, n: number) {
  const f = world.forces
  if (f && f.neighbours.length >= n) return f
  world.forces = {
    sep: new Float32Array(n * 4), ali: new Float32Array(n * 4), coh: new Float32Array(n * 4),
    neighbours: new Uint16Array(n * 2),
  }
  return world.forces
}

/** For drawing the spatial-hash grid in the sandbox. */
export function lastGridSize() {
  return hash.cellSize
}

/**
 * Advances the world. `dt` is in seconds; the tuning constants assume 60fps,
 * so motion is scaled by k = dt * 60 to stay frame-rate independent.
 */
export function step(world: World, p: SimParams, dt: number) {
  const k = Math.min(dt, 1 / 20) * 60
  stepHawks(world, p, k)

  const { boids, width, height } = world
  const n = boids.length
  if (n === 0) return

  if (ax.length < n) {
    ax = new Float32Array(n * 2)
    ay = new Float32Array(n * 2)
  }
  hash.build(boids, width, height, p.perception)
  const log = world.recordForces ? ensureForceLog(world, n) : null

  // 1. Compute all accelerations from the current state (no boid sees a half-updated flock).
  for (let i = 0; i < n; i++) {
    const f = computeForces(i, world, p, hash, forces)
    const sepX = f.sepX * p.separation, sepY = f.sepY * p.separation
    const aliX = f.aliX * p.alignment, aliY = f.aliY * p.alignment
    const cohX = f.cohX * p.cohesion, cohY = f.cohY * p.cohesion
    let fx = sepX + aliX + cohX + f.avoidX * p.avoidance + f.fleeX + f.lureX
    let fy = sepY + aliY + cohY + f.avoidY * p.avoidance + f.fleeY + f.lureY
    // Wander: rules off = noticeably more jitter so the "broken" state looks aimless.
    const jitter = p.rulesOn ? p.noise : Math.max(p.noise, 0.12)
    fx += (Math.random() - 0.5) * jitter
    fy += (Math.random() - 0.5) * jitter
    ax[i] = fx
    ay[i] = fy
    if (log) {
      log.sep[i * 2] = sepX; log.sep[i * 2 + 1] = sepY
      log.ali[i * 2] = aliX; log.ali[i * 2 + 1] = aliY
      log.coh[i * 2] = cohX; log.coh[i * 2 + 1] = cohY
      log.neighbours[i] = f.neighbours
    }
  }

  // 2. Integrate.
  const minSpeed = p.maxSpeed * 0.45
  // Note: avoidance weight also scales soft wall-avoidance in bounce mode.
  const fleeing = world.pointer !== null || world.hawks.length > 0
  for (let i = 0; i < n; i++) {
    if (i === world.held) continue
    const b = boids[i]
    let vx = b.vx + ax[i] * k
    let vy = b.vy + ay[i] * k
    ;[vx, vy] = limit(vx, vy, p.maxSpeed * (fleeing ? 1.6 : 1))
    if (vx * vx + vy * vy < minSpeed * minSpeed) [vx, vy] = setLength(vx || 1, vy, minSpeed)
    b.vx = vx
    b.vy = vy
    b.x += vx * k
    b.y += vy * k

    // Obstacles are solid: push out of any we ended up inside.
    for (const ob of world.obstacles) {
      const dx = b.x - ob.x
      const dy = b.y - ob.y
      const d2 = dx * dx + dy * dy
      if (d2 < ob.r * ob.r) {
        const d = Math.sqrt(d2) || 0.001
        b.x = ob.x + (dx / d) * ob.r
        b.y = ob.y + (dy / d) * ob.r
      }
    }

    if (p.edges === 'wrap') {
      if (b.x < 0) b.x += width
      else if (b.x >= width) b.x -= width
      if (b.y < 0) b.y += height
      else if (b.y >= height) b.y -= height
    } else {
      if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx) }
      else if (b.x > width) { b.x = width; b.vx = -Math.abs(b.vx) }
      if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy) }
      else if (b.y > height) { b.y = height; b.vy = -Math.abs(b.vy) }
    }
  }
}

/** Hawks chase the nearest boid (across edges in wrap mode) and eat any they touch. */
function stepHawks(world: World, p: SimParams, k: number) {
  const { boids, width, height } = world
  const wrap = p.edges === 'wrap'
  for (const h of world.hawks) {
    let tx = 0, ty = 0
    let bestD2 = Infinity
    for (const b of boids) {
      const [dx, dy] = offset(world, wrap, h.x, h.y, b.x, b.y)
      const d2 = dx * dx + dy * dy
      if (d2 < bestD2) { bestD2 = d2; tx = dx; ty = dy }
    }
    if (bestD2 < Infinity) {
      const turn = 0.05 // hawks turn slower than boids flee: that is what makes escape possible
      const [sx, sy] = setLength(tx, ty, h.speed)
      ;[h.vx, h.vy] = limit(h.vx + (sx - h.vx) * turn * k, h.vy + (sy - h.vy) * turn * k, h.speed)
    }
    h.x += h.vx * k
    h.y += h.vy * k
    if (wrap) {
      h.x = (h.x + width) % width
      h.y = (h.y + height) % height
    } else {
      h.x = Math.min(width, Math.max(0, h.x))
      h.y = Math.min(height, Math.max(0, h.y))
    }

    for (let i = boids.length - 1; i >= 0; i--) {
      const [dx, dy] = offset(world, wrap, h.x, h.y, boids[i].x, boids[i].y)
      if (dx * dx + dy * dy < CATCH_RADIUS * CATCH_RADIUS && i !== world.held) {
        boids.splice(i, 1)
        world.caught++
      }
    }
  }
}
