import type { ReactNode } from 'react'
import { useSimulation, type Simulation } from '../hooks/useSimulation'
import type { SimParams } from '../sim/types'
import { Widget, Chip } from '../components/Widget'
import { BoidCanvas } from '../components/BoidCanvas'
import { Slider } from '../components/controls/Slider'
import { Toggle } from '../components/controls/Toggle'
import { PlayControls } from '../components/controls/PlayControls'
import { ResetButton } from '../components/controls/ResetButton'
import { TryList, type TryItem } from '../components/TryList'
import type { SliderSpec } from '../components/controls/sliderSpec'
import { COLORS } from '../sim/render'

interface Extras {
  overlay?: ReactNode
  below?: ReactNode
  tries?: TryItem[]
}

interface Props {
  id: string
  kicker: string
  title: string
  children: ReactNode
  params: Partial<SimParams>
  sliders: SliderSpec[]
  count?: number
  /** Which force arrows matter in this section (legend). */
  legend?: ('sep' | 'ali' | 'coh')[]
  extras?: (sim: Simulation) => Extras
}

const LEGEND = { sep: ['separation', COLORS.sep], ali: ['alignment', COLORS.ali], coh: ['cohesion', COLORS.coh] } as const

/** Stage 2 widget: a flock with some rules on, and sliders for the ones this section introduces. */
export function RuleWidget({ id, kicker, title, children, params, sliders, count = 90, legend = [], extras }: Props) {
  const sim = useSimulation({ count, params, render: { colorMode: 'heading' } })
  const ex = extras?.(sim) ?? {}

  return (
    <Widget
      id={id}
      kicker={kicker}
      title={title}
      canvas={<BoidCanvas sim={sim} tool="scare" label={`${title}: interactive flock. Move the pointer to scare it.`} />}
      overlay={
        <>
          {ex.overlay}
          {sim.render.showForces && legend.map((k) => <Chip key={k} color={LEGEND[k][1]}>{LEGEND[k][0]}</Chip>)}
        </>
      }
      below={ex.below}
      controls={
        <>
          {sliders.map((s) => (
            <Slider
              key={s.param}
              label={s.label}
              min={s.min}
              max={s.max}
              step={s.step}
              format={s.format}
              value={sim.params[s.param] as number}
              onChange={(v) => sim.setParam(s.param, v)}
            />
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <PlayControls sim={sim} />
            {legend.length > 0 && (
              <Toggle label="Forces" checked={sim.render.showForces} onChange={(v) => sim.setRender({ showForces: v })} />
            )}
            <ResetButton onClick={sim.reset} />
          </div>
          {ex.tries && (
            <div className="border-t border-white/5 pt-3">
              <p className="mb-2 text-xs font-semibold tracking-widest text-muted uppercase">Try this</p>
              <TryList items={ex.tries} deps={[sim.params, sim.render]} />
            </div>
          )}
        </>
      }
    >
      {children}
    </Widget>
  )
}
