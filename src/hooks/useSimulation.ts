import { useCallback, useEffect, useRef, useState } from 'react'
import type { RenderOptions, SimParams, World } from '../sim/types'
import { createWorld, DEFAULT_PARAMS, randomBoid, resizeWorld, step } from '../sim/world'
import { drawWorld } from '../sim/render'
import { useInView } from './useInView'

export interface SimOptions {
  count: number
  params?: Partial<SimParams>
  render?: Partial<RenderOptions>
  /** Custom starting layout (challenges). Defaults to `count` random boids. */
  build?: (width: number, height: number) => World
  /** Defaults to true unless the user prefers reduced motion. */
  autoplay?: boolean
  /** Always log per-boid forces/neighbour counts (needed for some graphs). */
  recordForces?: boolean
  /** Seconds to pre-simulate before the first frame, so the flock is already formed on screen. */
  warmup?: number
}

export type FrameListener = (world: World, dt: number) => void

const DEFAULT_RENDER: RenderOptions = {
  colorMode: 'heading', trails: false, showForces: false, focus: null, showGrid: false,
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Owns one simulation: world, params, render options, the rAF loop and canvas sizing.
 * Params live in a ref that the loop reads, mirrored into React state for the controls,
 * so dragging a slider never re-renders anything per frame.
 */
export function useSimulation(opts: SimOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const optsRef = useRef(opts)
  optsRef.current = opts
  const initialParams = useRef<SimParams>({ ...DEFAULT_PARAMS, ...opts.params }).current
  const initialRender = useRef<RenderOptions>({ ...DEFAULT_RENDER, ...opts.render }).current
  const paramsRef = useRef<SimParams>(initialParams)
  const [params, setParamsState] = useState<SimParams>(initialParams)
  const renderRef = useRef<RenderOptions>(initialRender)
  const [render, setRenderState] = useState<RenderOptions>(initialRender)
  const worldRef = useRef<World>(createWorld(0, 0, 0))
  const dprRef = useRef(1)
  const listeners = useRef(new Set<FrameListener>())
  const [playing, setPlaying] = useState(opts.autoplay ?? !prefersReducedMotion())
  const inView = useInView(canvasRef)

  const needsForces = () =>
    !!optsRef.current.recordForces || renderRef.current.showForces || renderRef.current.colorMode === 'neighbours'

  const build = useCallback((w: number, h: number) => {
    const o = optsRef.current
    const world = o.build ? o.build(w, h) : createWorld(o.count, w, h)
    world.recordForces = needsForces()
    const steps = Math.round((o.warmup ?? 0) * 60)
    for (let i = 0; i < steps; i++) step(world, paramsRef.current, 1 / 60)
    return world
  }, [])

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx || worldRef.current.width === 0) return
    const dpr = dprRef.current
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawWorld(ctx, worldRef.current, renderRef.current, paramsRef.current)
  }, [])

  const setParam = useCallback(<K extends keyof SimParams>(key: K, value: SimParams[K]) => {
    paramsRef.current = { ...paramsRef.current, [key]: value }
    setParamsState(paramsRef.current)
    draw()
  }, [draw])

  const setAllParams = useCallback((p: SimParams) => {
    paramsRef.current = p
    setParamsState(p)
  }, [])

  const setRender = useCallback((patch: Partial<RenderOptions>) => {
    renderRef.current = { ...renderRef.current, ...patch }
    setRenderState(renderRef.current)
    worldRef.current.recordForces = needsForces()
    draw()
  }, [draw])

  /** New starting layout, same params. */
  const reseed = useCallback(() => {
    const { width, height } = worldRef.current
    worldRef.current = build(width, height)
    // One silent step so force arrows / neighbour colours have data even while paused.
    step(worldRef.current, paramsRef.current, 0)
    draw()
  }, [build, draw])

  /** Full widget reset: params and render options back to their starting values, and a new layout. */
  const reset = useCallback(() => {
    setAllParams(initialParams)
    renderRef.current = initialRender
    setRenderState(initialRender)
    reseed()
  }, [initialParams, initialRender, reseed, setAllParams])

  const stepOnce = useCallback(() => {
    step(worldRef.current, paramsRef.current, 1 / 60)
    for (const l of listeners.current) l(worldRef.current, 1 / 60)
    draw()
  }, [draw])

  /** Grow or shrink the flock to `n` boids without restarting it. */
  const setCount = useCallback((n: number) => {
    const w = worldRef.current
    while (w.boids.length > n) w.boids.pop()
    while (w.boids.length < n) w.boids.push(randomBoid(w.width, w.height, paramsRef.current.maxSpeed * 0.7))
    draw()
  }, [draw])

  /** Run `fn` after every simulated frame. Returns an unsubscribe function. */
  const subscribe = useCallback((fn: FrameListener) => {
    listeners.current.add(fn)
    return () => { listeners.current.delete(fn) }
  }, [])

  // Match the canvas backing store to its CSS size (crisp on HiDPI), and keep things inside on resize.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ro = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      dprRef.current = dpr
      canvas.width = Math.round(rect.width * dpr)
      canvas.height = Math.round(rect.height * dpr)
      if (worldRef.current.width === 0) {
        worldRef.current = build(rect.width, rect.height)
        step(worldRef.current, paramsRef.current, 0)
      } else {
        resizeWorld(worldRef.current, rect.width, rect.height)
      }
      draw()
    })
    ro.observe(canvas)
    return () => ro.disconnect()
  }, [build, draw])

  // Animation loop: only runs while playing AND on screen.
  useEffect(() => {
    if (!playing || !inView) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 20)
      last = now
      step(worldRef.current, paramsRef.current, dt)
      for (const l of listeners.current) l(worldRef.current, dt)
      draw()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, inView, draw])

  return {
    canvasRef,
    worldRef,
    paramsRef,
    params,
    setParam,
    setAllParams,
    render,
    setRender,
    playing,
    setPlaying,
    inView,
    stepOnce,
    reset,
    reseed,
    setCount,
    subscribe,
    redraw: draw,
  }
}

export type Simulation = ReturnType<typeof useSimulation>
