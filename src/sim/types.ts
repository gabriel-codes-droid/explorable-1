export interface Boid {
  x: number
  y: number
  vx: number
  vy: number
}

export type EdgeMode = 'wrap' | 'bounce'
export type ColorMode = 'heading' | 'speed' | 'neighbours' | 'flat'

export interface SimParams {
  /** Rule weights */
  separation: number
  alignment: number
  cohesion: number
  /** Steering away from obstacles */
  avoidance: number
  /** How far a boid can see (px) */
  perception: number
  /** Field of view in degrees (360 = sees all around) */
  fov: number
  /** Distance under which separation kicks in (px) */
  personalSpace: number
  maxSpeed: number
  maxForce: number
  /** Random steering jitter */
  noise: number
  /** Master switch: off = boids just drift */
  rulesOn: boolean
  edges: EdgeMode
  /** Radius around a threat (pointer or hawk) that boids flee from (px) */
  fearRadius: number
}

export interface Point {
  x: number
  y: number
}

export interface Obstacle extends Point {
  r: number
}

export interface Hawk extends Point {
  vx: number
  vy: number
  speed: number
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** Per-boid forces from the last step, recorded only when `recordForces` is set (for drawing arrows). */
export interface ForceLog {
  sep: Float32Array
  ali: Float32Array
  coh: Float32Array
  neighbours: Uint16Array
}

export interface World {
  boids: Boid[]
  width: number
  height: number
  /** Pointer-as-predator; null when the pointer is outside the canvas */
  pointer: Point | null
  obstacles: Obstacle[]
  /** Something boids are drawn toward (challenge 2) */
  lure: Point | null
  hawks: Hawk[]
  /** Boids eaten by hawks so far */
  caught: number
  /** Drawn as a dashed target area */
  goal: Rect | null
  /** Index of a boid being dragged (not integrated while held) */
  held: number | null
  recordForces: boolean
  forces: ForceLog | null
}

export interface RenderOptions {
  colorMode: ColorMode
  trails: boolean
  showForces: boolean
  /** Draw this boid's perception radius, view cone and neighbour links */
  focus: number | null
  showGrid: boolean
}
