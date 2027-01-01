import { cell, coords } from './grid'

const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi))
const rad = Math.PI / 180

// One world unit per tile. Rendering, ground picking and badges share the same basis.
export class BoardCamera {
  flat = false
  yaw = 45 * rad
  elevation = 40 * rad
  zoom = 1
  dx = 0
  dy = 0
  n = 5
  width = 1
  top = 0
  bottom = 1
  get angle() {
    return this.flat ? 0 : this.yaw
  }
  get tilt() {
    return this.flat ? Math.PI / 2 : this.elevation
  }
  get size() {
    const side = this.flat ? this.n + 0.7 : (this.n + 0.66) * Math.SQRT2
    const vertical = this.flat ? side : side * Math.sin(this.tilt) + 1.5
    return this.zoom * Math.min(this.width / side, Math.max(130, this.bottom - this.top - 10) / vertical)
  }
  get x() {
    return this.width / 2 + this.dx
  }
  get y() {
    return (this.top + this.bottom) / 2 + this.dy
  }
  overview(n: number) {
    this.n = n
    this.zoom = 1
    this.dx = this.dy = 0
    this.yaw = 45 * rad
    this.elevation = (n >= 7 ? 54 : 40) * rad
  }
  // Project a point relative to the centre of the island.
  project(x: number, z: number, height = 0) {
    const c = Math.cos(this.angle),
      s = Math.sin(this.angle)
    return [
      this.x + this.size * (x * c - z * s),
      this.y + this.size * ((x * s + z * c) * Math.sin(this.tilt) - height * Math.cos(this.tilt)),
    ]
  }
  ground(x: number, y: number) {
    const a = (x - this.x) / this.size,
      b = (y - this.y) / this.size / Math.sin(this.tilt)
    const c = Math.cos(this.angle),
      s = Math.sin(this.angle)
    return [a * c + b * s, -a * s + b * c]
  }
  screen(p: number, n = this.n, h = 0) {
    const [x, z] = coords(p, n),
      mid = (n - 1) / 2
    return this.project(x - mid, z - mid, h)
  }
  tile(x: number, y: number) {
    const [u, v] = this.ground(x, y).map((t) => Math.floor(t + this.n / 2))
    return u < 0 || v < 0 || u >= this.n || v >= this.n ? -1 : cell(u, v, this.n)
  }
  pan(x: number, y: number) {
    const span = ((this.flat ? 1 : Math.SQRT2) * this.n * this.size) / 2
    const depth = span * Math.sin(this.tilt)
    this.dx = limit(this.dx + x, -span, span)
    this.dy = limit(this.dy + y, -depth, depth)
  }
  change(scale: number, turn = 0, slope = 0, x = this.width / 2, y = (this.top + this.bottom) / 2) {
    const [u, v] = this.ground(x, y)
    this.zoom = limit(this.zoom * scale, 0.64, Math.max(3.4, this.n * 0.34))
    if (!this.flat) {
      this.yaw = (this.yaw + turn) % (2 * Math.PI)
      this.elevation = limit(this.elevation + slope, 28 * rad, 76 * rad)
    }
    const [a, b] = this.project(u, v)
    this.pan(x - a, y - b)
  }
}
