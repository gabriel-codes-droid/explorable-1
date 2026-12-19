import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useSimulation } from '../hooks/useSimulation'
import { readSandboxFromUrl, sandboxUrl } from '../hooks/useUrlParams'
import { BoidCanvas, type Tool } from '../components/BoidCanvas'
import { LiveGraph } from '../components/LiveGraph'
import { Slider } from '../components/controls/Slider'
import { Toggle } from '../components/controls/Toggle'
import { Segmented } from '../components/controls/Segmented'
import { PlayControls } from '../components/controls/PlayControls'
import { ResetButton } from '../components/controls/ResetButton'
import { PresetPicker } from '../components/controls/PresetPicker'
import { S, type SliderSpec } from '../components/controls/sliderSpec'
import { applyPreset } from '../sim/presets'
import { avgNeighbours, polarization } from '../sim/metrics'
import { COLORS } from '../sim/render'
import type { ColorMode, EdgeMode } from '../sim/types'
import { Sonifier } from '../audio/sonify'

const GROUPS: [string, SliderSpec[]][] = [
  ['Rules', [S.separation, S.alignment, S.cohesion, S.avoidance]],
  ['Senses', [S.perception, S.fov, S.personalSpace, S.fearRadius]],
  ['Motion', [S.maxSpeed, S.maxForce, S.noise]],
]

const TOOLS: { value: Tool; label: string }[] = [
  { value: 'scare', label: '✋ Scare' },
  { value: 'boid', label: '＋ Boids' },
  { value: 'obstacle', label: '● Obstacle' },
  { value: 'hawk', label: '▲ Hawk' },
  { value: 'erase', label: '⌫ Erase' },
]

const shared = readSandboxFromUrl()

/** Stage 4: everything unlocked. */
export function S4_Sandbox() {
  const [count, setCountState] = useState(shared?.count ?? 300)
  const sim = useSimulation({
    count,
    params: shared?.params,
    recordForces: true,
    warmup: 4,
    render: { colorMode: 'heading', trails: true },
  })
  const [tool, setTool] = useState<Tool>('scare')
  const [copied, setCopied] = useState(false)
  const [sound, setSound] = useState(false)
  const sonifier = useRef<Sonifier | null>(null)
  const p = sim.params
  const r = sim.render

  // Arriving from a share link: jump straight here.
  useEffect(() => {
    if (shared) document.getElementById('sandbox')?.scrollIntoView()
  }, [])

  useEffect(() => {
    if (!sound) return
    const s = new Sonifier()
    sonifier.current = s
    let f = 0
    const off = sim.subscribe((w) => {
      if (f++ % 6) return
      let v = 0
      for (const b of w.boids) v += Math.hypot(b.vx, b.vy)
      s.update(polarization(w.boids), w.boids.length ? v / w.boids.length / (sim.paramsRef.current.maxSpeed * 1.6) : 0)
    })
    return () => { off(); s.stop(); sonifier.current = null }
  }, [sound, sim])

  const setCount = (n: number) => {
    setCountState(n)
    sim.setCount(n)
  }

  const resetAll = () => {
    sim.reset()
    setCountState(shared?.count ?? 300)
    setTool('scare')
  }

  const share = async () => {
    const url = sandboxUrl({ params: sim.paramsRef.current, count: sim.worldRef.current.boids.length })
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt('Copy this link:', url)
    }
  }

  return (
    <section id="sandbox" className="mx-auto max-w-7xl scroll-mt-8 px-6 py-20 md:py-28">
      <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Sandbox</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight">Everything unlocked</h2>
      <p className="mt-3 max-w-2xl text-paper/80">
        Every control from every section, plus some extras. Start from a preset, or paint obstacles and
        drop in a few hawks and see what the flock does.
      </p>

      <div className="mt-6">
        <PresetPicker
          onPick={(pr) => {
            sim.setAllParams({ ...applyPreset(pr), edges: sim.paramsRef.current.edges })
            if (pr.count) setCount(pr.count)
          }}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-ink-2 shadow-2xl shadow-black/40 ring-1 ring-white/10">
            <BoidCanvas sim={sim} tool={tool} label="Sandbox flock. Use the toolbar to pick what clicking does." />
            <div className="absolute top-3 left-3">
              <Segmented label="Pointer tool" value={tool} options={TOOLS} onChange={setTool} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <LiveGraph sim={sim} label="Order" sample={(w) => polarization(w.boids)} target={0.9} color={COLORS.ali} />
            <LiveGraph
              sim={sim}
              label="Avg neighbours"
              sample={(w) => avgNeighbours(w.forces?.neighbours, w.boids.length)}
              max={40}
              color={COLORS.coh}
              format={(v) => v.toFixed(1)}
            />
            <LiveGraph
              sim={sim}
              label="FPS"
              sample={(_w, dt) => (dt > 0 ? 1 / dt : 60)}
              max={75}
              color={COLORS.lure}
              format={(v) => v.toFixed(0)}
            />
          </div>
        </div>

        <aside className="space-y-4 rounded-2xl bg-ink-2/60 p-4 ring-1 ring-white/5 lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto">
          <Group title="Flock">
            <Slider label="Boids" min={10} max={1000} step={10} value={count} onChange={setCount} format={(v) => String(v)} />
          </Group>
          {GROUPS.map(([title, specs]) => (
            <Group key={title} title={title}>
              {specs.map((s) => (
                <Slider key={s.param} {...s} value={p[s.param] as number} onChange={(v) => sim.setParam(s.param, v)} />
              ))}
            </Group>
          ))}
          <Group title="World">
            <Segmented<EdgeMode>
              label="Edges"
              value={p.edges}
              options={[{ value: 'wrap', label: 'Wrap edges' }, { value: 'bounce', label: 'Walls' }]}
              onChange={(v) => sim.setParam('edges', v)}
            />
            <Segmented<ColorMode>
              label="Colour by"
              value={r.colorMode}
              options={[
                { value: 'heading', label: 'Heading' },
                { value: 'speed', label: 'Speed' },
                { value: 'neighbours', label: 'Neighbours' },
                { value: 'flat', label: 'Plain' },
              ]}
              onChange={(v) => sim.setRender({ colorMode: v })}
            />
            <div className="flex flex-wrap gap-2">
              <Toggle label="Rules" checked={p.rulesOn} onChange={(v) => sim.setParam('rulesOn', v)} />
              <Toggle label="Trails" checked={r.trails} onChange={(v) => sim.setRender({ trails: v })} />
              <Toggle label="Forces" checked={r.showForces} onChange={(v) => sim.setRender({ showForces: v })} />
              <Toggle label="Grid" checked={r.showGrid} onChange={(v) => sim.setRender({ showGrid: v })} />
              <Toggle label="Sound" checked={sound} onChange={setSound} />
            </div>
          </Group>
          <div className="flex flex-wrap gap-2 border-t border-white/5 pt-4">
            <PlayControls sim={sim} />
            <button
              type="button"
              onClick={() => { const w = sim.worldRef.current; w.obstacles = []; w.hawks = []; sim.redraw() }}
              className="rounded-full bg-ink-2/80 px-3 py-1.5 text-sm ring-1 ring-white/10 hover:ring-white/25"
            >
              Clear obstacles & hawks
            </button>
            <button
              type="button"
              onClick={share}
              className="rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-ink hover:brightness-110"
            >
              {copied ? '✓ Link copied' : '🔗 Share settings'}
            </button>
            <ResetButton onClick={resetAll} label="Reset all" />
          </div>
        </aside>
      </div>
    </section>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-xs font-semibold tracking-widest text-muted uppercase">{title}</legend>
      {children}
    </fieldset>
  )
}
