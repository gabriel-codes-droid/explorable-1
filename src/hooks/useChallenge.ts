import { useCallback, useEffect, useRef, useState } from 'react'
import type { Challenge, CheckResult } from '../challenges/types'
import type { Simulation } from './useSimulation'

export type ChallengeStatus = 'ready' | 'running' | 'won' | 'failed'

/** Runs one challenge on a sim: start/retry, per-frame checks at 10 Hz, attempts and hints. */
export function useChallenge(sim: Simulation, challenge: Challenge) {
  const [status, setStatus] = useState<ChallengeStatus>('ready')
  const [attempts, setAttempts] = useState(0)
  const [check, setCheck] = useState<CheckResult>({ result: null, progress: 'Press Start', meter: 0 })
  const run = useRef({ elapsed: 0, sinceCheck: 0, mem: {} as Record<string, number>, active: false })

  useEffect(() => sim.subscribe((world, dt) => {
    const r = run.current
    if (!r.active) return
    r.elapsed += dt
    r.sinceCheck += dt
    if (r.sinceCheck < 0.1) return
    const res = challenge.check(world, r.elapsed, r.sinceCheck, r.mem)
    r.sinceCheck = 0
    setCheck(res)
    if (res.result) {
      r.active = false
      sim.setPlaying(false)
      setStatus(res.result)
    }
  }), [sim, challenge])

  const start = useCallback(() => {
    sim.reseed()
    run.current = { elapsed: 0, sinceCheck: 0, mem: {}, active: true }
    setCheck({ result: null, progress: 'Go!', meter: 0 })
    setAttempts((a) => a + 1)
    setStatus('running')
    sim.setPlaying(true)
  }, [sim])

  /** Back to the starting (bad) settings, not running. */
  const reset = useCallback(() => {
    run.current.active = false
    sim.setPlaying(false)
    sim.reset()
    setStatus('ready')
    setCheck({ result: null, progress: 'Press Start', meter: 0 })
  }, [sim])

  return { status, attempts, check, start, reset, showHint: attempts >= 1 && status !== 'won' && status !== 'running' }
}
