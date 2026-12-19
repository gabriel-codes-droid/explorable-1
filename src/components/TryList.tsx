import { useEffect, useState } from 'react'

export interface TryItem {
  label: string
  /** Ticks (and stays ticked) the first time this returns true. */
  done: () => boolean
}

/** "Try this" prompts that tick themselves off as the reader experiments. Keeps people playing. */
export function TryList({ items, deps }: { items: TryItem[]; deps: unknown[] }) {
  const [ticked, setTicked] = useState<boolean[]>(() => items.map(() => false))

  useEffect(() => {
    setTicked((t) => t.map((v, i) => v || items[i].done()))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  // Some prompts depend on the sim, not the params: poll those gently.
  useEffect(() => {
    const id = setInterval(() => setTicked((t) => (t.every(Boolean) ? t : t.map((v, i) => v || items[i].done()))), 400)
    return () => clearInterval(id)
  }, [items])

  return (
    <ul className="space-y-1.5 text-sm" aria-label="Things to try">
      {items.map((it, i) => (
        <li key={it.label} className={`flex items-start gap-2 transition ${ticked[i] ? 'text-paper/50' : 'text-paper/90'}`}>
          <span
            aria-hidden
            className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] ring-1 transition ${
              ticked[i] ? 'bg-accent text-ink ring-accent' : 'ring-white/30'
            }`}
          >
            {ticked[i] ? '✓' : ''}
          </span>
          <span className={ticked[i] ? 'line-through decoration-white/30' : ''}>
            <span className="sr-only">{ticked[i] ? 'Done: ' : 'Try: '}</span>
            {it.label}
          </span>
        </li>
      ))}
    </ul>
  )
}
