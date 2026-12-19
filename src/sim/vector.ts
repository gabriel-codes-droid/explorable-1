/** Scale (x, y) to length `len`. Returns [0, 0] for a zero vector. */
export function setLength(x: number, y: number, len: number): [number, number] {
  const m = Math.hypot(x, y)
  return m === 0 ? [0, 0] : [(x / m) * len, (y / m) * len]
}

/** Clamp (x, y) to at most length `max`. */
export function limit(x: number, y: number, max: number): [number, number] {
  const m2 = x * x + y * y
  if (m2 <= max * max) return [x, y]
  const m = Math.sqrt(m2)
  return [(x / m) * max, (y / m) * max]
}

/** Reynolds steering: desired direction at full speed, minus current velocity, capped. */
export function steer(
  dx: number, dy: number, vx: number, vy: number, maxSpeed: number, maxForce: number,
): [number, number] {
  const [tx, ty] = setLength(dx, dy, maxSpeed)
  if (tx === 0 && ty === 0) return [0, 0]
  return limit(tx - vx, ty - vy, maxForce)
}
