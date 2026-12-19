/**
 * A soft two-oscillator drone: pitch follows the flock's order, brightness follows its speed.
 * Created only after the user flips the Sound toggle (browsers block audio before a gesture).
 */
export class Sonifier {
  private ctx: AudioContext
  private osc1: OscillatorNode
  private osc2: OscillatorNode
  private filter: BiquadFilterNode
  private gain: GainNode

  constructor() {
    this.ctx = new AudioContext()
    this.gain = this.ctx.createGain()
    this.gain.gain.value = 0
    this.filter = this.ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.frequency.value = 600
    this.osc1 = this.ctx.createOscillator()
    this.osc2 = this.ctx.createOscillator()
    this.osc1.type = 'triangle'
    this.osc2.type = 'sine'
    this.osc1.connect(this.filter)
    this.osc2.connect(this.filter)
    this.filter.connect(this.gain).connect(this.ctx.destination)
    this.osc1.start()
    this.osc2.start()
    this.gain.gain.setTargetAtTime(0.06, this.ctx.currentTime, 0.3)
  }

  /** order 0..1, speed 0..1 */
  update(order: number, speed: number) {
    const t = this.ctx.currentTime
    // Disorder = a dissonant interval, order = a clean fifth.
    const base = 110 + order * 110
    this.osc1.frequency.setTargetAtTime(base, t, 0.15)
    this.osc2.frequency.setTargetAtTime(base * (1.5 + (1 - order) * 0.09), t, 0.15)
    this.filter.frequency.setTargetAtTime(300 + speed * 2200, t, 0.2)
  }

  stop() {
    this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1)
    setTimeout(() => void this.ctx.close(), 400)
  }
}
