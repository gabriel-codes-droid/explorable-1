import { useEffect, useState } from 'react'

export interface RailItem {
  id: string
  label: string
}

/** Dots on the right edge: shows where you are and jumps to a section. */
export function ProgressRail({ items }: { items: RailItem[] }) {
  const [active, setActive] = useState(items[0]?.id)

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    for (const { id } of items) {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [items])

  return (
    <nav aria-label="Sections" className="fixed top-1/2 right-4 z-20 hidden -translate-y-1/2 md:block">
      <ul className="flex flex-col gap-3">
        {items.map(({ id, label }) => (
          <li key={id}>
            <a href={`#${id}`} className="group flex items-center justify-end gap-2" aria-current={active === id}>
              <span className="text-xs text-muted opacity-0 transition group-hover:opacity-100">{label}</span>
              <span
                className={`h-2.5 w-2.5 rounded-full transition ${active === id ? 'scale-125 bg-accent' : 'bg-white/25'}`}
              />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
