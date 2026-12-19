import type { Simulation } from '../../hooks/useSimulation'

const btn =
  'rounded-full bg-ink-2/80 px-3 py-1.5 text-sm ring-1 ring-white/10 backdrop-blur transition hover:ring-white/25 disabled:opacity-40'

export function PlayControls({ sim }: { sim: Simulation }) {
  return (
    <div className="flex gap-2">
      <button type="button" className={btn} onClick={() => sim.setPlaying(!sim.playing)}>
        {sim.playing ? '❚❚ Pause' : '▶ Play'}
      </button>
      <button type="button" className={btn} onClick={sim.stepOnce} disabled={sim.playing}>
        Step
      </button>
    </div>
  )
}
