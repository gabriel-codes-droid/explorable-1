import type { ReactNode } from 'react'

interface Props {
  id: string
  kicker: string
  title: string
  /** 2–3 sentences, max. */
  children: ReactNode
  canvas: ReactNode
  /** Small overlay row on the canvas (readouts, legend) */
  overlay?: ReactNode
  controls?: ReactNode
  /** Below the canvas (graphs) */
  below?: ReactNode
}

/** Standard frame for a section: text + controls on the left, canvas on the right. */
export function Widget({ id, kicker, title, children, canvas, overlay, controls, below }: Props) {
  return (
    <section id={id} className="mx-auto grid max-w-6xl scroll-mt-8 gap-8 px-6 py-20 md:grid-cols-[1fr_1.6fr] md:items-start md:py-28">
      <div className="space-y-5 md:sticky md:top-10">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">{kicker}</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance">{title}</h2>
        </div>
        <div className="space-y-3 leading-relaxed text-paper/80">{children}</div>
        {controls && <div className="space-y-4 rounded-2xl bg-ink-2/60 p-4 ring-1 ring-white/5">{controls}</div>}
      </div>
      <div className="space-y-3">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-ink-2 shadow-2xl shadow-black/40 ring-1 ring-white/10">
          {canvas}
          {overlay && <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap gap-2">{overlay}</div>}
        </div>
        {below}
      </div>
    </section>
  )
}

export function Chip({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-2.5 py-1 font-mono text-xs tabular-nums ring-1 ring-white/10 backdrop-blur">
      {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
      {children}
    </span>
  )
}
