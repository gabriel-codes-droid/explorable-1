import { useEffect, useRef } from 'react'
import type { Simulation } from '../hooks/useSimulation'
import type { World } from '../sim/types'

interface Props {
  sim: Simulation
  label: string
  /** Sampled every frame. */
  sample: (world: World, dt: number) => number
  min?: number
  max?: number
  color?: string
  format?: (v: number) => string
  /** Dashed target line (e.g. 0.9 for "flocked") */
  target?: number
}

const POINTS = 180

/** Rolling sparkline drawn straight to its own canvas (no React state per frame). */
export function LiveGraph({ sim, label, sample, min = 0, max = 1, color = '#7cc4ff', format, target }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const valueRef = useRef<HTMLSpanElement>(null)
  const sampleRef = useRef(sample)
  sampleRef.current = sample

  useEffect(() => {
    const data: number[] = []
    let frame = 0
    return sim.subscribe((world, dt) => {
      const v = sampleRef.current(world, dt)
      if (frame++ % 2 === 0) {
        data.push(v)
        if (data.length > POINTS) data.shift()
      }
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')!
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== Math.round(w * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const y = (val: number) => h - 2 - ((Math.min(max, Math.max(min, val)) - min) / (max - min)) * (h - 4)
      if (target !== undefined) {
        ctx.setLineDash([3, 4])
        ctx.strokeStyle = 'rgba(255,255,255,0.3)'
        ctx.beginPath()
        ctx.moveTo(0, y(target))
        ctx.lineTo(w, y(target))
        ctx.stroke()
        ctx.setLineDash([])
      }
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.beginPath()
      data.forEach((d, i) => {
        const x = (i / (POINTS - 1)) * w
        if (i === 0) ctx.moveTo(x, y(d))
        else ctx.lineTo(x, y(d))
      })
      ctx.stroke()
      if (valueRef.current) valueRef.current.textContent = format ? format(v) : v.toFixed(2)
    })
  }, [sim, min, max, color, format, target])

  return (
    <div className="rounded-xl bg-ink-2 p-3 ring-1 ring-white/10">
      <div className="mb-1 flex items-baseline justify-between text-xs">
        <span className="text-muted">{label}</span>
        <span ref={valueRef} className="font-mono text-paper tabular-nums">–</span>
      </div>
      <canvas ref={canvasRef} className="block h-12 w-full" aria-hidden />
    </div>
  )
}
