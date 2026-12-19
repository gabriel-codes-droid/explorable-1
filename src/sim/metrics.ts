import type { Boid, Rect } from './types'

/**
 * Polarization (order parameter): length of the average unit heading.
 * 0 = everyone pointing different ways, 1 = everyone flying the same way.
 */
export function polarization(boids: Boid[]): number {
  if (boids.length === 0) return 0
  let sx = 0
  let sy = 0
  for (const b of boids) {
    const m = Math.hypot(b.vx, b.vy) || 1
    sx += b.vx / m
    sy += b.vy / m
  }
  return Math.hypot(sx, sy) / boids.length
}

/** Number of pairs closer than `dist`. O(n²): call a few times a second, not per frame. */
export function collisions(boids: Boid[], dist: number): number {
  const d2 = dist * dist
  let c = 0
  for (let i = 0; i < boids.length; i++) {
    for (let j = i + 1; j < boids.length; j++) {
      const dx = boids[i].x - boids[j].x
      const dy = boids[i].y - boids[j].y
      if (dx * dx + dy * dy < d2) c++
    }
  }
  return c
}

/**
 * Number of separate groups, where boids closer than `link` are in the same group.
 * Groups smaller than `minSize` (stragglers) are ignored. Union-find, O(n²).
 * `wrap` = measure across the edges, matching a wrap-around world.
 */
export function clusterCount(
  boids: Boid[], link: number, minSize = 3, wrap?: { width: number; height: number },
): number {
  const n = boids.length
  const parent = new Int32Array(n)
  for (let i = 0; i < n; i++) parent[i] = i
  const find = (i: number): number => {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i] }
    return i
  }
  const l2 = link * link
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let dx = boids[i].x - boids[j].x
      let dy = boids[i].y - boids[j].y
      if (wrap) {
        dx -= wrap.width * Math.round(dx / wrap.width)
        dy -= wrap.height * Math.round(dy / wrap.height)
      }
      if (dx * dx + dy * dy < l2) parent[find(i)] = find(j)
    }
  }
  const sizes = new Map<number, number>()
  for (let i = 0; i < n; i++) {
    const r = find(i)
    sizes.set(r, (sizes.get(r) ?? 0) + 1)
  }
  let c = 0
  for (const s of sizes.values()) if (s >= minSize) c++
  return c
}

/** Fraction of boids inside a rectangle. */
export function fractionIn(boids: Boid[], r: Rect, total = boids.length): number {
  if (total === 0) return 0
  let c = 0
  for (const b of boids) if (b.x >= r.x && b.x <= r.x + r.w && b.y >= r.y && b.y <= r.y + r.h) c++
  return c / total
}

/** Average neighbour count from the last recorded step. */
export function avgNeighbours(log: Uint16Array | undefined, n: number): number {
  if (!log || n === 0) return 0
  let s = 0
  for (let i = 0; i < n; i++) s += log[i]
  return s / n
}
