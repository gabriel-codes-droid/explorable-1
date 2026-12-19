import { useEffect, useState } from 'react'
import { Chip } from './Widget'

interface Props {
  sample: () => number
  format: (v: number) => string
  every?: number
  color?: string
}

/** A chip that re-samples a value a few times a second (cheap enough for O(n²) metrics). */
export function Readout({ sample, format, every = 300, color }: Props) {
  const [v, setV] = useState(0)
  useEffect(() => {
    setV(sample())
    const id = setInterval(() => setV(sample()), every)
    return () => clearInterval(id)
  }, [sample, every])
  return <Chip color={color}>{format(v)}</Chip>
}
