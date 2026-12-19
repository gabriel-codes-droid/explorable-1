import { useRef, type PointerEvent } from 'react'
import type { Simulation } from '../hooks/useSimulation'
import { addHawk, spawnAt } from '../sim/world'

/**
 * What the pointer does on this canvas.
 * scare: pointer is a predator · scare-spawn: + click adds boids · focus: drag the highlighted boid
 * lure: drag the lure · boid / obstacle / erase / hawk: sandbox brushes
 */
export type Tool = 'scare' | 'scare-spawn' | 'focus' | 'lure' | 'boid' | 'obstacle' | 'erase' | 'hawk' | 'none'

interface Props {
  sim: Simulation
  tool: Tool
  label: string
  className?: string
  maxBoids?: number
  onInteract?: () => void
}

const CURSOR: Record<Tool, string> = {
  scare: 'cursor-crosshair', 'scare-spawn': 'cursor-crosshair', focus: 'cursor-grab', lure: 'cursor-grab',
  boid: 'cursor-copy', obstacle: 'cursor-cell', erase: 'cursor-not-allowed', hawk: 'cursor-crosshair', none: 'cursor-default',
}

export function BoidCanvas({ sim, tool, label, className = '', maxBoids = 1200, onInteract }: Props) {
  const down = useRef(false)

  const local = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const apply = (e: PointerEvent<HTMLCanvasElement>, first: boolean) => {
    const w = sim.worldRef.current
    const p = local(e)
    switch (tool) {
      case 'scare':
      case 'scare-spawn':
        w.pointer = p
        if (first && tool === 'scare-spawn' && w.boids.length < maxBoids) spawnAt(w, p.x, p.y, 8, sim.paramsRef.current.maxSpeed)
        break
      case 'focus': {
        const b = w.boids[0]
        if (!b) break
        if (first && Math.hypot(b.x - p.x, b.y - p.y) > 40) return // only grab when near it
        w.held = 0
        b.x = p.x
        b.y = p.y
        break
      }
      case 'lure':
        w.lure = p
        break
      case 'boid':
        if (w.boids.length < maxBoids) spawnAt(w, p.x, p.y, first ? 4 : 1, sim.paramsRef.current.maxSpeed)
        break
      case 'obstacle':
        if (!w.obstacles.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 18)) w.obstacles.push({ ...p, r: 12 })
        break
      case 'erase': {
        const r2 = 24 * 24
        const far = (o: { x: number; y: number }) => (o.x - p.x) ** 2 + (o.y - p.y) ** 2 > r2
        w.boids = w.boids.filter(far)
        w.obstacles = w.obstacles.filter(far)
        w.hawks = w.hawks.filter(far)
        break
      }
      case 'hawk':
        if (first && w.hawks.length < 3) addHawk(w, p.x, p.y)
        break
      case 'none':
        return
    }
    onInteract?.()
    if (!sim.playing || !sim.inView) sim.redraw()
  }

  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    down.current = true
    if (tool !== 'scare' && tool !== 'scare-spawn') e.currentTarget.setPointerCapture(e.pointerId)
    apply(e, true)
  }

  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const hoverScare = (tool === 'scare' || tool === 'scare-spawn') && e.pointerType === 'mouse'
    if (down.current || hoverScare) apply(e, false)
  }

  const onUp = (e: PointerEvent<HTMLCanvasElement>) => {
    down.current = false
    const w = sim.worldRef.current
    w.held = null
    // Mouse keeps scaring while hovering; touch stops when the finger lifts.
    if (e.type !== 'pointerup' || e.pointerType !== 'mouse') w.pointer = null
  }

  // Scrolling the page must stay possible on touch, except for tools that drag.
  const touch = tool === 'scare' || tool === 'scare-spawn' || tool === 'none' ? 'touch-pan-y' : 'touch-none'

  return (
    <canvas
      ref={sim.canvasRef}
      role="img"
      aria-label={label}
      className={`block h-full w-full select-none ${CURSOR[tool]} ${touch} ${className}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerLeave={onUp}
      onPointerCancel={onUp}
    />
  )
}
