import { useRef } from 'react'
import { useSimulation } from '../hooks/useSimulation'
import { Widget, Chip } from '../components/Widget'
import { BoidCanvas } from '../components/BoidCanvas'
import { Slider } from '../components/controls/Slider'
import { PlayControls } from '../components/controls/PlayControls'
import { ResetButton } from '../components/controls/ResetButton'
import { Readout } from '../components/Readout'
import { TryList, type TryItem } from '../components/TryList'
import { S } from '../components/controls/sliderSpec'

/** Step 1: a boid only reacts to what it can see. Drag the white boid; watch its links. */
export function S2a_Neighbourhood() {
  const sim = useSimulation({ count: 70, params: { perception: 60, fov: 270 }, render: { focus: 0, colorMode: 'neighbours' } })
  const dragged = useRef(false)
  const p = sim.params

  const tries: TryItem[] = [
    { label: 'Drag the white boid into the middle of a crowd', done: () => dragged.current },
    { label: 'Shrink its perception below 20px. It goes almost blind', done: () => sim.paramsRef.current.perception < 20 },
    { label: "Narrow its view to 90°. It can't see behind itself any more", done: () => sim.paramsRef.current.fov <= 90 },
  ]

  return (
    <Widget
      id="neighbourhood"
      kicker="Step 1 · Who counts as a neighbour"
      title="A boid only sees what's nearby"
      canvas={
        <BoidCanvas
          sim={sim}
          tool="focus"
          onInteract={() => { dragged.current = true }}
          label="Flock with one highlighted boid. Drag it to move it; lines show which boids it can see."
        />
      }
      overlay={
        <>
          <Readout
            sample={() => sim.worldRef.current.forces?.neighbours[0] ?? 0}
            format={(v) => `sees ${v} neighbour${v === 1 ? '' : 's'}`}
            every={150}
            color="#fff"
          />
          <Chip>drag the white boid</Chip>
        </>
      }
      controls={
        <>
          <Slider {...S.perception} value={p.perception} onChange={(v) => sim.setParam('perception', v)} />
          <Slider {...S.fov} value={p.fov} onChange={(v) => sim.setParam('fov', v)} />
          <div className="flex flex-wrap gap-2">
            <PlayControls sim={sim} />
            <ResetButton onClick={sim.reset} />
          </div>
          <div className="border-t border-white/5 pt-3">
            <p className="mb-2 text-xs font-semibold tracking-widest text-muted uppercase">Try this</p>
            <TryList items={tries} deps={[p]} />
          </div>
        </>
      }
    >
      <p>
        There's no leader and no map. Each boid looks at the others inside a small bubble, the blue cone,
        and ignores everyone else.
      </p>
      <p>
        Every rule you're about to see is worked out only from those neighbours. Brighter boids have more of them.
      </p>
    </Widget>
  )
}
