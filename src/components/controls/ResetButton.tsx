interface Props {
  onClick: () => void
  label?: string
}

export function ResetButton({ onClick, label = 'Reset' }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full bg-ink-2/80 px-3 py-1.5 text-sm ring-1 ring-white/10 backdrop-blur transition hover:ring-white/25"
    >
      <span aria-hidden>↺</span> {label}
    </button>
  )
}
