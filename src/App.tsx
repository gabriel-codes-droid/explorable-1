import { useEffect } from 'react'
import { ProgressRail, type RailItem } from './components/ProgressRail'
import { S1_Hook } from './sections/S1_Hook'
import { S2a_Neighbourhood } from './sections/S2a_Neighbourhood'
import { S2b_Separation } from './sections/S2b_Separation'
import { S2c_Alignment } from './sections/S2c_Alignment'
import { S2d_Cohesion } from './sections/S2d_Cohesion'
import { S3_Challenges } from './sections/S3_Challenges'
import { S4_Sandbox } from './sections/S4_Sandbox'

const SECTIONS = {
  hook: S1_Hook,
  neighbourhood: S2a_Neighbourhood,
  separation: S2b_Separation,
  alignment: S2c_Alignment,
  cohesion: S2d_Cohesion,
  challenges: S3_Challenges,
  sandbox: S4_Sandbox,
}

/** Dev only: ?only=sandbox renders just that section (handy while building one widget). */
const only = import.meta.env.DEV
  ? (new URLSearchParams(window.location.search).get('only') as keyof typeof SECTIONS | null)
  : null

const RAIL: RailItem[] = [
  { id: 'hook', label: 'Flock' },
  { id: 'neighbourhood', label: 'Neighbours' },
  { id: 'separation', label: 'Separation' },
  { id: 'alignment', label: 'Alignment' },
  { id: 'cohesion', label: 'Cohesion' },
  { id: 'challenges', label: 'Challenges' },
  { id: 'sandbox', label: 'Sandbox' },
]

export default function App() {
  // Deep links (#sandbox etc.): the browser tries to scroll before React has rendered, so redo it.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView())
  }, [])

  if (only && SECTIONS[only]) {
    const Only = SECTIONS[only]
    return <main><Only /></main>
  }

  return (
    <main>
      <ProgressRail items={RAIL} />
      <S1_Hook />
      <S2a_Neighbourhood />
      <S2b_Separation />
      <S2c_Alignment />
      <S2d_Cohesion />
      <S3_Challenges />
      <S4_Sandbox />
      <footer className="py-16 text-center text-sm text-muted">
        Based on Craig Reynolds' Boids (1986).
      </footer>
    </main>
  )
}
