interface Props {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}

export function Toggle({ label, checked, onChange }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group inline-flex items-center gap-2 rounded-full bg-ink-2/80 px-3 py-1.5 text-sm ring-1 ring-white/10 backdrop-blur transition hover:ring-white/25"
    >
      <span
        className={`relative h-5 w-9 rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-white/15'}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left] ${checked ? 'left-4.5' : 'left-0.5'}`}
        />
      </span>
      <span>{label}: <strong className="font-semibold">{checked ? 'ON' : 'OFF'}</strong></span>
    </button>
  )
}
