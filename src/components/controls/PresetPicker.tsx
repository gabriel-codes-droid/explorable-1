import { PRESETS, type Preset } from '../../sim/presets'

export function PresetPicker({ onPick }: { onPick: (p: Preset) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {PRESETS.map((p) => (
        <button
          key={p.name}
          type="button"
          title={p.blurb}
          onClick={() => onPick(p)}
          className="rounded-full bg-ink-2 px-3 py-1.5 text-sm ring-1 ring-white/10 hover:ring-accent"
        >
          {p.name}
        </button>
      ))}
    </div>
  )
}
