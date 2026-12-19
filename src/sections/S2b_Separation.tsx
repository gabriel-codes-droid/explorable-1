import { useCallback } from 'react'
import { RuleWidget } from './RuleWidget'
import { Readout } from '../components/Readout'
import { collisions } from '../sim/metrics'
import { COLORS } from '../sim/render'
import { S } from '../components/controls/sliderSpec'
import type { World } from '../sim/types'

export function S2b_Separation() {
  return (
    <RuleWidget
      id="separation"
      kicker="Rule 1 · Separation"
      title="Don't crowd your neighbours"
      params={{ separation: 1.6, alignment: 0, cohesion: 0 }}
      sliders={[{ ...S.separation, label: 'Separation weight' }, S.personalSpace]}
      legend={['sep']}
      extras={(sim) => ({
        overlay: <Collisions world={() => sim.worldRef.current} />,
        tries: [
          { label: 'Drag separation to 0. Watch boids drift right through each other', done: () => sim.paramsRef.current.separation < 0.05 },
          { label: 'Turn on Forces to see the red push arrows', done: () => sim.render.showForces },
          { label: 'Give them 50px+ of personal space', done: () => sim.paramsRef.current.personalSpace >= 50 },
        ],
      })}
    >
      <p>Each boid steers away from anyone who gets too close, and the closer they are, the harder it pushes.</p>
      <p>On its own this rule just spreads boids out evenly. It's the reason a real flock never collides.</p>
    </RuleWidget>
  )
}

function Collisions({ world }: { world: () => World }) {
  const sample = useCallback(() => collisions(world().boids, 6), [world])
  return <Readout sample={sample} format={(v) => `${v} near-collisions`} color={COLORS.sep} />
}
