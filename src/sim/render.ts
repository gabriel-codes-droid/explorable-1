import type { Boid, RenderOptions, SimParams, World } from './types'
import { canSee, LURE_RADIUS, offset } from './rules'

export const COLORS = {
  bg: '#0b1020',
  bgTrail: 'rgba(11, 16, 32, 0.22)',
  boid: '#cfe3ff',
  sep: '#ff7a7a',
  ali: '#7cc4ff',
  coh: '#8be28b',
  lure: '#ffd166',
  hawk: '#ff5d5d',
  goal: '#8be28b',
  focus: '#ffffff',
}

/** Draws the flock and any overlays. Expects the context to already be scaled for devicePixelRatio. */
export function drawWorld(ctx: CanvasRenderingContext2D, world: World, opts: RenderOptions, p: SimParams) {
  const { width, height, boids } = world
  ctx.fillStyle = opts.trails ? COLORS.bgTrail : COLORS.bg
  ctx.fillRect(0, 0, width, height)

  if (opts.showGrid) drawGrid(ctx, world, p.perception)
  if (world.goal) drawGoal(ctx, world)
  for (const ob of world.obstacles) {
    ctx.fillStyle = '#2a3354'
    ctx.beginPath()
    ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2)
    ctx.fill()
  }
  if (world.lure) drawLure(ctx, world.lure.x, world.lure.y)

  const focus = opts.focus !== null && opts.focus < boids.length ? boids[opts.focus] : null
  if (focus) drawPerception(ctx, world, focus, p)

  const log = world.forces
  for (let i = 0; i < boids.length; i++) {
    const b = boids[i]
    const n = log && log.neighbours.length > i ? log.neighbours[i] : 0
    drawBoid(ctx, b, colorFor(b, opts, p.maxSpeed, n), 5)
  }

  if (opts.showForces && log) {
    // Arrows for everyone in small flocks, just the focus boid in big ones.
    const all = boids.length <= 150
    for (let i = 0; i < boids.length; i++) {
      if (!all && i !== opts.focus) continue
      const b = boids[i]
      const scale = 220
      arrow(ctx, b.x, b.y, log.sep[i * 2] * scale, log.sep[i * 2 + 1] * scale, COLORS.sep)
      arrow(ctx, b.x, b.y, log.ali[i * 2] * scale, log.ali[i * 2 + 1] * scale, COLORS.ali)
      arrow(ctx, b.x, b.y, log.coh[i * 2] * scale, log.coh[i * 2 + 1] * scale, COLORS.coh)
    }
  }

  if (focus) drawBoid(ctx, focus, COLORS.focus, 8)

  for (const h of world.hawks) drawBoid(ctx, h, COLORS.hawk, 9)

  if (world.pointer) {
    ctx.strokeStyle = 'rgba(255, 122, 122, 0.55)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(world.pointer.x, world.pointer.y, 10, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function drawBoid(ctx: CanvasRenderingContext2D, b: { x: number; y: number; vx: number; vy: number }, color: string, size: number) {
  const angle = Math.atan2(b.vy, b.vx)
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(b.x + c * size * 1.8, b.y + s * size * 1.8)
  ctx.lineTo(b.x - c * size + s * size * 0.8, b.y - s * size - c * size * 0.8)
  ctx.lineTo(b.x - c * size - s * size * 0.8, b.y - s * size + c * size * 0.8)
  ctx.closePath()
  ctx.fill()
}

/** Radius ring, view cone, and lines to every boid the focus boid can see. */
function drawPerception(ctx: CanvasRenderingContext2D, world: World, b: Boid, p: SimParams) {
  const heading = Math.atan2(b.vy, b.vx)
  const half = ((Math.min(p.fov, 360) * Math.PI) / 180) / 2
  ctx.fillStyle = 'rgba(124, 196, 255, 0.10)'
  ctx.strokeStyle = 'rgba(124, 196, 255, 0.55)'
  ctx.lineWidth = 1
  ctx.beginPath()
  if (p.fov >= 360) {
    ctx.arc(b.x, b.y, p.perception, 0, Math.PI * 2)
  } else {
    ctx.moveTo(b.x, b.y)
    ctx.arc(b.x, b.y, p.perception, heading - half, heading + half)
    ctx.closePath()
  }
  ctx.fill()
  ctx.stroke()

  const wrap = p.edges === 'wrap'
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)'
  ctx.beginPath()
  for (const o of world.boids) {
    if (o === b) continue
    const [dx, dy] = offset(world, wrap, b.x, b.y, o.x, o.y)
    if (canSee(b, dx, dy, p)) {
      ctx.moveTo(b.x, b.y)
      ctx.lineTo(b.x + dx, b.y + dy)
    }
  }
  ctx.stroke()
}

function drawGoal(ctx: CanvasRenderingContext2D, world: World) {
  const g = world.goal!
  ctx.fillStyle = 'rgba(139, 226, 139, 0.08)'
  ctx.fillRect(g.x, g.y, g.w, g.h)
  ctx.setLineDash([6, 6])
  ctx.strokeStyle = 'rgba(139, 226, 139, 0.6)'
  ctx.strokeRect(g.x + 0.5, g.y + 0.5, g.w - 1, g.h - 1)
  ctx.setLineDash([])
}

function drawLure(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.25)'
  ctx.setLineDash([4, 6])
  ctx.beginPath()
  ctx.arc(x, y, LURE_RADIUS, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = COLORS.lure
  ctx.shadowColor = COLORS.lure
  ctx.shadowBlur = 16
  ctx.beginPath()
  ctx.arc(x, y, 9, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
}

function drawGrid(ctx: CanvasRenderingContext2D, world: World, cell: number) {
  const size = Math.max(8, cell)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = size; x < world.width; x += size) { ctx.moveTo(x, 0); ctx.lineTo(x, world.height) }
  for (let y = size; y < world.height; y += size) { ctx.moveTo(0, y); ctx.lineTo(world.width, y) }
  ctx.stroke()
}

function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, color: string) {
  const len = Math.hypot(dx, dy)
  if (len < 2) return
  const a = Math.atan2(dy, dx)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + dx, y + dy)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + dx, y + dy)
  ctx.lineTo(x + dx - Math.cos(a - 0.5) * 5, y + dy - Math.sin(a - 0.5) * 5)
  ctx.lineTo(x + dx - Math.cos(a + 0.5) * 5, y + dy - Math.sin(a + 0.5) * 5)
  ctx.closePath()
  ctx.fill()
}

function colorFor(b: Boid, opts: RenderOptions, maxSpeed: number, neighbours: number): string {
  switch (opts.colorMode) {
    case 'heading': {
      // Same heading -> same hue, so alignment literally shows as colours merging.
      const hue = ((Math.atan2(b.vy, b.vx) * 180) / Math.PI + 360) % 360
      return `hsl(${hue.toFixed(0)} 85% 68%)`
    }
    case 'speed': {
      const t = Math.min(1, Math.hypot(b.vx, b.vy) / (maxSpeed * 1.6))
      return `hsl(${(210 - t * 190).toFixed(0)} 90% ${(55 + t * 15).toFixed(0)}%)`
    }
    case 'neighbours': {
      const t = Math.min(1, neighbours / 12)
      return `hsl(${(220 - t * 180).toFixed(0)} 85% ${(50 + t * 20).toFixed(0)}%)`
    }
    default:
      return COLORS.boid
  }
}
