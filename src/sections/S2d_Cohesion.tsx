import { useCallback } from 'react'
import { RuleWidget } from './RuleWidget'
import { Readout } from '../components/Readout'
import { clusterCount } from '../sim/metrics'
import { COLORS } from '../sim/render'
import { S } from '../components/controls/sliderSpec'
import type { World } from '../sim/types'

export function S2d_Cohesion() {
  return (
    <RuleWidget
      id="cohesion"
      kicker="Rule 3 · Cohesion"
      title="Steer toward the group"
      params={{ separation: 1.6, alignment: 1, cohesion: 0 }}
      sliders={[{ ...S.cohesion, label: 'Cohesion weight' }, S.separation, S.maxSpeed, S.maxForce]}
      legend={['sep', 'ali', 'coh']}
      extras={(sim) => ({
        overlay: <Groups world={() => sim.worldRef.current} />,
        tries: [
          { label: 'Raise cohesion until stragglers rejoin the group', done: () => sim.paramsRef.current.cohesion >= 1 },
          { label: 'Cohesion high, separation at 0: a dense clump', done: () => sim.paramsRef.current.cohesion >= 1.5 && sim.paramsRef.current.separation < 0.1 },
          { label: 'Turning force to the minimum: slow, lazy turns', done: () => sim.paramsRef.current.maxForce <= 0.02 },
        ],
      })}
    >
      <p>Each boid steers toward the average position of its neighbours, so stragglers get pulled back in.</p>
      <p>
        With all three rules on you get a flock. Each rule pulls a different way, and the shape you see is
        where they balance.
      </p>
    </RuleWidget>
  )
}

function Groups({ world }: { world: () => World }) {
  const sample = useCallback(() => { const w = world(); return clusterCount(w.boids, 40, 3, w) }, [world])
  return <Readout sample={sample} every={500} format={(v) => `${v} group${v === 1 ? '' : 's'}`} color={COLORS.coh} />
}
