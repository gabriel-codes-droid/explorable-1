import { RuleWidget } from './RuleWidget'
import { LiveGraph } from '../components/LiveGraph'
import { polarization } from '../sim/metrics'
import { COLORS } from '../sim/render'
import { S } from '../components/controls/sliderSpec'

export function S2c_Alignment() {
  return (
    <RuleWidget
      id="alignment"
      kicker="Rule 2 · Alignment"
      title="Fly the way your neighbours fly"
      params={{ separation: 1.6, alignment: 0, cohesion: 0 }}
      sliders={[{ ...S.alignment, label: 'Alignment weight' }, S.perception]}
      legend={['sep', 'ali']}
      extras={(sim) => ({
        below: (
          <LiveGraph
            sim={sim}
            label="Order: 0 = every which way, 1 = all flying the same direction"
            sample={(w) => polarization(w.boids)}
            target={0.9}
            color={COLORS.ali}
          />
        ),
        tries: [
          { label: 'Raise alignment and watch the colours merge into streams', done: () => sim.paramsRef.current.alignment >= 1 },
          { label: 'Push the order above 0.9', done: () => polarization(sim.worldRef.current.boids) > 0.9 },
          { label: 'Drop alignment back to 0 and watch the order fall apart', done: () => sim.paramsRef.current.alignment === 0 && polarization(sim.worldRef.current.boids) < 0.4 },
        ],
      })}
    >
      <p>Each boid turns a little toward the average heading of the boids it can see. Colour shows direction.</p>
      <p>Nobody chooses where the flock goes. A shared direction just appears and spreads from neighbour to neighbour.</p>
    </RuleWidget>
  )
}
