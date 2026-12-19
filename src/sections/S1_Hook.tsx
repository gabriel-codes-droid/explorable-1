import { useEffect, useState } from 'react'
import { useSimulation } from '../hooks/useSimulation'
import { BoidCanvas } from '../components/BoidCanvas'
import { Toggle } from '../components/controls/Toggle'
import { ResetButton } from '../components/controls/ResetButton'
import { polarization } from '../sim/metrics'

/** Stage 1: a live flock on load. Poke it within 5 seconds, then break it with the toggle. */
export function S1_Hook() {
  const sim = useSimulation({ count: 180, warmup: 12, params: { perception: 70 }, render: { colorMode: 'heading', trails: true } })
  const [touched, setTouched] = useState(false)
  const [order, setOrder] = useState(0)
  const broken = !sim.params.rulesOn

  // Sample the order parameter a few times a second (not every frame) for the readout.
  useEffect(() => {
    const t = setInterval(() => setOrder(polarization(sim.worldRef.current.boids)), 250)
    return () => clearInterval(t)
  }, [sim.worldRef])

  return (
    <section id="hook" className="relative h-svh min-h-[520px] w-full overflow-hidden">
      <BoidCanvas
        sim={sim}
        tool="scare-spawn"
        onInteract={() => setTouched(true)}
        label="A live flock of boids. Move the pointer to scare them, click to add more."
      />

      <div className="pointer-events-none absolute top-0 left-0 max-w-xl p-6 md:p-10">
        <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-6xl">Three Rules Make a Flock</h1>
        <p className="mt-3 text-lg text-paper/75">No bird is in charge. Each one follows three rules.</p>
      </div>

      <p
        className={`pointer-events-none absolute inset-x-0 bottom-28 px-6 text-center text-sm text-paper/70 transition-opacity duration-700 ${touched || broken ? 'opacity-0' : 'opacity-100'}`}
      >
        Move your cursor to scare them · click to add more
      </p>
      {broken && (
        <p className="pointer-events-none absolute inset-x-0 bottom-28 px-6 text-center text-base text-paper/90">
          With the rules off, the flock falls apart into random drift. So what are the rules?
        </p>
      )}

      <div className="absolute right-4 bottom-4 flex flex-wrap items-center justify-end gap-2 md:right-10 md:bottom-8">
        <span className="rounded-full bg-ink-2/80 px-3 py-1.5 font-mono text-sm tabular-nums ring-1 ring-white/10 backdrop-blur">
          order {order.toFixed(2)}
        </span>
        <Toggle label="Rules" checked={sim.params.rulesOn} onChange={(v) => sim.setParam('rulesOn', v)} />
        <ResetButton onClick={sim.reset} />
      </div>

      <a
        href="#neighbourhood"
        className="absolute bottom-4 left-4 animate-bounce rounded-full bg-ink-2/80 px-4 py-2 text-sm ring-1 ring-white/10 backdrop-blur motion-reduce:animate-none md:bottom-8 md:left-10"
      >
        ↓ {broken ? 'Find out' : 'How does it work?'}
      </a>
    </section>
  )
}
