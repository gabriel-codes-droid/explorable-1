import type { Boid } from './types'

/**
 * Uniform grid rebuilt each frame (counting sort, no per-frame allocation once warm).
 * Neighbour queries visit the 3x3 cells around a point, so a step is ~O(n).
 */
export class SpatialHash {
  cols = 1
  rows = 1
  cellSize = 1
  private cellStart = new Int32Array(2)
  private items = new Int32Array(0)
  private cellOf = new Int32Array(0)

  build(boids: Boid[], width: number, height: number, cellSize: number) {
    this.cellSize = Math.max(8, cellSize)
    this.cols = Math.max(1, Math.ceil(width / this.cellSize))
    this.rows = Math.max(1, Math.ceil(height / this.cellSize))
    const nCells = this.cols * this.rows
    const n = boids.length
    if (this.cellStart.length < nCells + 1) this.cellStart = new Int32Array(nCells + 1)
    if (this.items.length < n) {
      this.items = new Int32Array(n)
      this.cellOf = new Int32Array(n)
    }
    const start = this.cellStart
    start.fill(0, 0, nCells + 1)
    for (let i = 0; i < n; i++) {
      const c = this.cellIndex(boids[i].x, boids[i].y)
      this.cellOf[i] = c
      start[c + 1]++
    }
    for (let c = 0; c < nCells; c++) start[c + 1] += start[c]
    const cursor = start.slice(0, nCells)
    for (let i = 0; i < n; i++) this.items[cursor[this.cellOf[i]]++] = i
  }

  private cellIndex(x: number, y: number) {
    const cx = Math.min(this.cols - 1, Math.max(0, Math.floor(x / this.cellSize)))
    const cy = Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.cellSize)))
    return cy * this.cols + cx
  }

  /** Calls `visit(index)` for every boid in the 3x3 block of cells around (x, y). */
  query(x: number, y: number, wrap: boolean, visit: (j: number) => void) {
    const { cols, rows } = this
    const cx = Math.floor(x / this.cellSize)
    const cy = Math.floor(y / this.cellSize)
    // Tiny grids would visit the same cell twice when wrapping: just scan everything.
    if (cols < 3 || rows < 3) {
      const end = this.cellStart[cols * rows]
      for (let k = 0; k < end; k++) visit(this.items[k])
      return
    }
    for (let oy = -1; oy <= 1; oy++) {
      let gy = cy + oy
      if (gy < 0 || gy >= rows) {
        if (!wrap) continue
        gy = (gy + rows) % rows
      }
      for (let ox = -1; ox <= 1; ox++) {
        let gx = cx + ox
        if (gx < 0 || gx >= cols) {
          if (!wrap) continue
          gx = (gx + cols) % cols
        }
        const c = gy * cols + gx
        for (let k = this.cellStart[c]; k < this.cellStart[c + 1]; k++) visit(this.items[k])
      }
    }
  }
}
