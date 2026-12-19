import { useEffect, useRef, useState } from 'react'
import { CHALLENGES } from '../challenges'
import type { Challenge } from '../challenges/types'
import { useSimulation } from '../hooks/useSimulation'
import { useChallenge } from '../hooks/useChallenge'
import { BoidCanvas } from '../components/BoidCanvas'
import { Slider } from '../components/controls/Slider'
import { ResetButton } from '../components/controls/ResetButton'

/** Stage 3: three puzzles, one at a time, with tabs to jump between them. */
export function S3_Challenges() {
  const [index, setIndex] = useState(0)
  const [won, setWon] = useState<boolean[]>(() => CHALLENGES.map(() => false))

  return (
    <section id="challenges" className="mx-auto max-w-6xl scroll-mt-8 px-6 py-20 md:py-28">
      <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Your turn</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight">Three challenges</h2>
      <p className="mt-3 max-w-2xl text-paper/80">
        You only get the sliders. Each challenge starts with bad settings, so work out which rule is missing.
      </p>

      <div role="tablist" aria-label="Challenges" className="mt-8 flex flex-wrap gap-2">
        {CHALLENGES.map((c, i) => (
          <button
            key={c.id}
            role="tab"
            type="button"
            aria-selected={i === index}
            onClick={() => setIndex(i)}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm ring-1 transition ${
              i === index ? 'bg-paper text-ink ring-paper' : 'bg-ink-2 text-paper/80 ring-white/10 hover:ring-white/30'
            }`}
          >
            <span
              className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold ${
                won[i] ? 'bg-emerald-400 text-ink' : i === index ? 'bg-ink text-paper' : 'bg-white/10'
              }`}
            >
              {won[i] ? '✓' : i + 1}
            </span>
            {c.title}
          </button>
        ))}
      </div>

      {/* key = remount per challenge so each gets a fresh sim */}
      <ChallengeCard
        key={CHALLENGES[index].id}
        challenge={CHALLENGES[index]}
        onWin={() => setWon((w) => w.map((v, i) => v || i === index))}
        onNext={index < CHALLENGES.length - 1 ? () => setIndex(index + 1) : undefined}
      />

      <p className="mt-6 text-center text-sm text-muted" aria-live="polite">
        {won.filter(Boolean).length} / {CHALLENGES.length} solved
        {won.every(Boolean) && ' · Sandbox fully unlocked below ↓'}
      </p>
    </section>
  )
}

function ChallengeCard({ challenge, onWin, onNext }: { challenge: Challenge; onWin: () => void; onNext?: () => void }) {
  const sim = useSimulation({
    count: 0,
    params: challenge.params,
    build: challenge.setup,
    autoplay: false,
    render: { colorMode: 'heading' },
  })
  const ch = useChallenge(sim, challenge)
  const onWinRef = useRef(onWin)
  onWinRef.current = onWin
  useEffect(() => {
    if (ch.status === 'won') onWinRef.current()
  }, [ch.status])

  const running = ch.status === 'running'
  const barColor = ch.status === 'won' ? 'bg-emerald-400' : ch.status === 'failed' ? 'bg-warn' : 'bg-accent'

  return (
    <div className="mt-6 grid gap-8 md:grid-cols-[1fr_1.6fr] md:items-start">
      <div className="space-y-5">
        <p className="text-lg leading-relaxed text-paper/90">{challenge.goal}</p>

        <div className="space-y-4 rounded-2xl bg-ink-2/60 p-4 ring-1 ring-white/5">
          {challenge.controls.map((s) => (
            <Slider
              key={s.param}
              {...s}
              value={sim.params[s.param] as number}
              onChange={(v) => sim.setParam(s.param, v)}
            />
          ))}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={ch.start}
              className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-ink transition hover:brightness-110 active:scale-95"
            >
              {ch.attempts === 0 ? '▶ Start' : running ? '↻ Restart' : '↻ Try again'}
            </button>
            <ResetButton onClick={ch.reset} label="Reset sliders" />
          </div>
        </div>

        {ch.status === 'won' && (
          <div className="rounded-2xl bg-emerald-400/10 p-4 ring-1 ring-emerald-400/40" role="status">
            <p className="font-semibold text-emerald-300">Solved{ch.attempts > 1 ? ` in ${ch.attempts} tries` : ' first try'}!</p>
            <p className="mt-1 text-sm text-paper/80">{challenge.lesson}</p>
            {onNext && (
              <button type="button" onClick={onNext} className="mt-3 text-sm font-semibold text-emerald-300 underline-offset-4 hover:underline">
                Next challenge →
              </button>
            )}
          </div>
        )}
        {ch.showHint && (
          <div className="rounded-2xl bg-amber-300/10 p-4 text-sm ring-1 ring-amber-300/30" role="status">
            <p className="font-semibold text-amber-200">Hint</p>
            <p className="mt-1 text-paper/80">{challenge.hint}</p>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-ink-2 shadow-2xl shadow-black/40 ring-1 ring-white/10">
          <BoidCanvas
            sim={sim}
            tool={challenge.tool === 'lure' ? 'lure' : 'none'}
            label={`Challenge: ${challenge.title}. ${challenge.goal}`}
          />
          {ch.status === 'ready' && (
            <button
              type="button"
              onClick={ch.start}
              className="absolute inset-0 grid place-items-center bg-ink/40 text-lg font-semibold backdrop-blur-[1px] transition hover:bg-ink/30"
            >
              <span className="rounded-full bg-accent px-6 py-3 text-ink shadow-lg">▶ Start</span>
            </button>
          )}
          {challenge.tool === 'lure' && ch.status !== 'ready' && (
            <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-ink/80 px-2.5 py-1 text-xs ring-1 ring-white/10">
              drag the yellow lure
            </span>
          )}
        </div>
        <div className="rounded-xl bg-ink-2 p-3 ring-1 ring-white/10" aria-live="polite">
          <div className="mb-2 flex justify-between font-mono text-xs tabular-nums">
            <span className="text-paper/80">{ch.check.progress}</span>
            <span className="text-muted">
              {ch.status === 'won' ? 'WIN' : ch.status === 'failed' ? 'not this time' : running ? 'running' : ''}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className={`h-full rounded-full transition-[width] duration-200 ${barColor}`} style={{ width: `${ch.check.meter * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  )
}
