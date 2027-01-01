import { BoardCamera } from './camera'
import { World } from './world'
import { canvas, line, oval, pine, rock, building, goods, rect, truck } from './art'
import { recipes } from './config'
import { cell, coords } from './grid'
import { garden, roof, pitch } from './overhead'
import { status, receiver, at, type Game } from './sim'
export function XY(p: number, n: number, flat = false) {
  const [x, y] = coords(p, n)
  return flat
    ? [(x - (n - 1) / 2) * pitch, (y - (n - 1) / 2) * pitch]
    : [(x - y) * 60, (x + y - n + 1) * 37]
}
function terrain(n: number, blocks: number[], skin: number) {
  const w = n * 60,
    h = n * 37
  const c = canvas(2 * w + 260, h * 2 + 340, Math.min(2, 1980 / (2 * w + 260)))
  c.translate(w + 130, h + 170)
  let seed = 777
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function diamond(x: number, y: number, a: number, d: number, f: string, r: number) {
    c.beginPath()
    c.moveTo(x - a / 2, y - d / 2)
    for (const [u, v, U, V] of [
      [0, -d, a, 0],
      [a, 0, 0, d],
      [0, d, -a, 0],
      [-a, 0, 0, -d],
    ])
      c.arcTo(x + u, y + v, x + U, y + V, r)
    c.closePath()
    c.fillStyle = f
    c.fill()
  }
  for (const [dy, extra, col] of [
    [57, 75, '#03aacc64'],
    [48, 67, '#99fff5'],
    [46, 60, '#4e6378'],
    [39, 60, '#8e624e'],
    [28, 60, '#be8151'],
    [19, 60, '#e1a555'],
    [13, 60, '#3b9854'],
    [8, 60, '#71c734'],
    [0, 60, skin === 1 ? '#ffcd77' : '#a7e74e'],
  ] as const)
    diamond(0, dy, w + extra, h + extra * 0.617, col, 26)
  for (let i = 0; i < 200; i++) {
    const x = (rand() - 0.5) * (w + 42),
      y = h + 17 - Math.abs(x) * 0.617
    oval(c, x, y + rand() * 12, rand() * 4 + 1, 2, '#80321848')
  }
  for (let i = 0; i < 500; i++) {
    const x = rand() * 2 * w - w,
      y = (h + rand() * 28 - Math.abs(x) * 0.617) * (rand() > 0.5 ? 1 : -1)
    oval(c, x, y, rand() * 4 + 1, 2, rand() > 0.5 ? '#fffda592' : '#589c344d')
  }
  for (const side of [-1, 1])
    for (let i = 0; i <= n; i++) {
      const x = side * (i * 60 + 8),
        y = -h + Math.abs(x) * 0.617 - 14
      if (i === 2 || i === n - 1) rock(c, x, y, 0.87)
      else {
        pine(c, x, y, rand() * 0.65 + 0.64, i % 2)
        pine(c, x + side * 22, y + 12, 0.53, 2)
      }
    }
  diamond(0, 2, w + 5, h + 4, '#649f53', 10)
  for (let x = 0; x < n; x++)
    for (let y = 0; y < n; y++) {
      const [u, v] = XY(cell(x, y, n), n)
      diamond(u, v + 3, 60, 37, '#78ae67', 6)
      diamond(u, v - 1, 59, 36, '#efffac', 5)
      diamond(
        u,
        v + 1,
        59,
        35,
        skin === 1 ? '#ffe9b7' : skin === 2 ? '#99ece4' : (x + y) % 2 ? '#c3ee88' : '#b8e77f',
        5,
      )
      if (rand() > 0.42)
        for (let j = 0; j < 3; j++) oval(c, u + 17 + rand() * 12, v + rand() * 9, 3, 1.55, '#549f4038')
      if (blocks.includes(cell(x, y, n))) rock(c, u, v, 1.56)
    }
  for (const side of [-1, 1])
    for (let i = 0; i <= n; i++) {
      const x = side * (i * 60 + 14),
        y = h - Math.abs(x) * 0.617 + 18
      if (i === 1 || i === n - 1) {
        pine(c, x, y, 0.63, 1)
        pine(c, x + side * 22, y - 8, 0.44, 2)
      } else if (i === 3) rock(c, x, y, 0.72)
      else
        for (let j = 0; j < 4; j++) {
          const u = x + rand() * 26 - 13,
            v = y - (u - x) * 0.617 * side + rand() * 12 - 6
          oval(c, u, v, 6, 4, '#5cae34')
          oval(c, u, v - 3, 5, 4, j % 2 ? '#ff9053' : '#ffffee')
          oval(c, u, v - 4, 2, 2, '#ffd12b')
        }
    }
  return c.canvas
}
function belt(path: number[], n: number, flat: boolean) {
  const pts = path.map((p) => XY(p, n, flat)),
    xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1])
  const x = Math.min(...xs) - 26,
    y = Math.min(...ys) - 26,
    w = Math.max(...xs) - x + 26,
    h = Math.max(...ys) - y + 26
  const c = canvas(w, h, Math.min(1.5, 1900 / Math.max(w, h)))
  c.translate(-x, -y)
  for (const [dy, col, width] of [
    [6, '#283854', 46],
    [1, '#667698', 44],
    [-1, '#d7e3ed', 40],
    [-2, '#2a3950', 33],
  ] as const)
    line(
      c,
      pts.flatMap(([a, b]) => [a, b + dy]),
      col,
      width,
    )
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1],
      [u, v] = pts[i]
    c.save()
    c.translate(a, b - 2)
    c.rotate(Math.atan2(v - b, u - a))
    for (let j = 0; j < 5; j++) rect(c, j * 14, -14, 12, 28, 2, '#516481')
    c.restore()
  }
  return { x: x + w / 2, y: y + h / 2, w, h, img: c.canvas }
}
export function interp(path: number[], d: number, n: number, flat = false) {
  const i = Math.min(Math.floor(d), path.length - 2),
    [x, y] = XY(path[i], n, flat),
    [u, v] = XY(path[i + 1], n, flat)
  return [x + (u - x) * (d - i), y + (v - y) * (d - i), Math.atan2(v - y, u - x)]
}
export class View extends BoardCamera {
  el = document.createElement('canvas')
  private canvas3d = document.createElement('canvas')
  private ctx = this.el.getContext('2d')!
  world?: World
  time = 0
  skin = 0
  linking = -1
  focus = -1
  waypoint = -1
  preview: number[] = []
  ghost = -1
  invalid = false
  message = ''
  moving = -1
  cache = new Map<string, HTMLCanvasElement>()
  paths = new Map<string, ReturnType<typeof belt>>()
  constructor() {
    super()
    const main = document.querySelector('main')!
    this.el.setAttribute('aria-label', 'Поле фабрики')
    this.canvas3d.setAttribute('aria-hidden', 'true')
    main.append(this.canvas3d, this.el)
    const gl = this.canvas3d.getContext('webgl2', { alpha: true, antialias: true })
    if (gl) this.world = new World(this.canvas3d, gl)
    this.canvas3d.addEventListener('webglcontextrestored', () => {
      if (this.world) this.world.frameKey = ''
    })
    this.flat = !this.world
    const resize = () => {
      const d = Math.min(devicePixelRatio, 2)
      this.el.width = innerWidth * d
      this.el.height = innerHeight * d
      this.ctx.scale(d, d)
      this.world?.resize()
      this.bounds()
    }
    resize()
    window.addEventListener('resize', resize)
  }
  bounds() {
    this.width = innerWidth
    this.top = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0
    const bar = document.querySelector('.map-tools')
    this.bottom = bar ? bar.getBoundingClientRect().top - (innerHeight <= 720 ? 78 : 46) : innerHeight
    this.pan(0, 0)
  }
  clear() {
    this.paths.clear()
    this.cache.clear()
  }
  trim(g: Game) {
    const active = new Set(g.belts.map((e) => e.path.join()))
    for (const key of this.paths.keys()) if (!active.has(key)) this.paths.delete(key)
  }
  clearPreview() {
    this.focus = this.ghost = -1
    this.preview = []
    this.message = ''
    this.invalid = false
  }
  deselect() {
    this.clearPreview()
    this.moving = this.linking = this.waypoint = -1
  }
  reset() {
    this.deselect()
    this.overview(this.n)
    this.time = 0
    this.clear()
  }
  private tex(key: string, draw: () => HTMLCanvasElement) {
    if (!this.cache.has(key)) this.cache.set(key, draw())
    return this.cache.get(key)!
  }
  private put(img: HTMLCanvasElement, x: number, y: number, w: number, h: number, angle = 0, alpha = 1) {
    const c = this.ctx
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.globalAlpha = alpha
    c.drawImage(img, -w / 2, -h / 2, w, h)
    c.restore()
  }
  // The nearest visible body wins over its footprint. Ground-only tools bypass this.
  marker(p: number, id: number) {
    const [x, y] = this.screen(p)
    const h = this.flat
      ? this.size * 0.52
      : this.size * ((id === 0 ? 1.92 : 1.65) * Math.cos(this.tilt) + 0.27)
    return [x, y - h - 11]
  }
  hit(g: Game, x: number, y: number, precise = false, from = -1) {
    if (!precise) {
      let best = -1,
        min = Infinity
      const src = at(g, from)
      for (const m of g.nodes) {
        const [a, b] = this.screen(m.pos, g.l.n, 0.56)
        const snap = !!src && receiver(g, src, m)
        const half = Math.max(snap ? 26 : 18, this.size * (this.flat ? 0.48 : 0.6))
        const dist = Math.hypot((x - a) / half, (y - b) / (half * (this.flat ? 1 : 1.32)))
        if (dist < (snap ? 1.34 : 1) && dist < min) {
          best = m.pos
          min = dist
        }
      }
      if (best >= 0) return best
      if (src)
        for (const m of g.nodes) {
          const [a, b] = this.marker(m.pos, m.id)
          if (receiver(g, src, m) && Math.abs(x - a) < 30 && Math.abs(y - b) < 16) return m.pos
        }
    }
    return this.tile(x, y)
  }
  private begin(flat: boolean) {
    if (this.canvas3d.hidden !== flat) {
      this.canvas3d.hidden = flat
      if (this.world) this.world.frameKey = ''
    }
    this.ctx.clearRect(0, 0, innerWidth, innerHeight)
    this.ctx.save()
  }
  private overhead(g: Game) {
    const n = g.l.n,
      w = n * pitch + 52,
      c = this.ctx
    c.save()
    c.translate(this.x, this.y)
    c.scale(this.size / pitch, this.size / pitch)
    this.put(
      this.tex('map', () => garden(n, g.l.blocks, this.skin)),
      0,
      0,
      w,
      w,
    )
    const paved = new Set<number>()
    for (const e of g.belts) {
      const key = e.path.join()
      if (!this.paths.has(key)) this.paths.set(key, belt(e.path, n, true))
      const t = this.paths.get(key)!
      this.put(t.img, t.x, t.y, t.w, t.h)
      for (let i = 1; i < e.path.length - 1; i++) {
        if (paved.has(e.path[i])) {
          const [x, y, a] = interp(e.path, i, n, true)
          c.save()
          c.translate(x, y)
          c.rotate(a)
          rect(c, -34, -24, 68, 48, 5, '#465977', '#ffb229', 6)
          c.restore()
        }
        paved.add(e.path[i])
      }
      for (let d = (g.elapsed * e.speed) % 1; d < e.path.length - 1; d++) {
        const [x, y, a] = interp(e.path, d, n, true)
        c.save()
        c.translate(x, y)
        c.rotate(a)
        line(c, [-6, -7, 2, 0, -6, 7], '#fff', 4)
        c.restore()
      }
      for (const it of e.items) {
        const [x, y] = interp(e.path, it.d, n, true)
        this.put(
          this.tex('p' + it.id, () => goods(it.id)),
          x,
          y,
          49,
          49,
        )
      }
    }
    for (const m of g.nodes) {
      const [x, y] = XY(m.pos, n, true)
      this.put(
        this.tex('b' + m.id + '-' + m.rank, () => roof(m.id, m.rank)),
        x,
        y,
        72,
        72,
      )
      c.save()
      c.translate(x, y)
      c.rotate((m.facing * Math.PI) / 2)
      line(c, [-9, 31, 9, 31], '#163d65', 8)
      line(c, [-8, 31, 8, 31], '#ffde32', 4)
      c.restore()
    }
    c.restore()
  }
  private badge(label: string, x: number, y: number, color: string, fg = 'white', id = -1) {
    const c = this.ctx
    c.font = '1000 13px "Nunito Variable",sans-serif'
    c.textAlign = 'center'
    const w = Math.ceil(c.measureText(label).width) + (id >= 0 ? 40 : 18)
    const cx = Math.min(innerWidth - w / 2 - 3, Math.max(w / 2 + 3, x))
    rect(c, cx - w / 2, y - 13, w, 26, 11, color, '#183855', 2)
    if (id >= 0)
      this.put(
        this.tex('p' + id, () => goods(id)),
        cx - w / 2 + 15,
        y,
        23,
        23,
      )
    c.fillStyle = fg
    c.fillText(label, cx + (id >= 0 ? 12 : 0), y + 4.5)
  }
  private ring(pos: number, color: string) {
    const c = this.ctx,
      [x, y] = this.screen(pos),
      w = this.size * (this.flat ? 0.49 : 0.72)
    c.beginPath()
    c.ellipse(x, y, w, w * Math.sin(this.tilt), 0, 0, Math.PI * 2)
    c.lineWidth = 5
    c.strokeStyle = '#173956'
    c.stroke()
    c.lineWidth = 3
    c.strokeStyle = color
    c.stroke()
  }
  render(g: Game, delta: number, tutorial: boolean) {
    this.n = g.l.n
    this.time += delta
    this.begin(this.flat)
    if (this.flat) this.overhead(g)
    else this.world!.draw(g, this, this.skin, this.time)
    const n = g.l.n,
      c = this.ctx,
      src = at(g, this.linking)
    if (!this.flat)
      for (const e of g.belts)
        for (const it of e.items) {
          if (it.id < 3 || it.d < 0.42 || it.d > e.path.length - 1.42) continue
          const i = Math.floor(it.d),
            f = it.d - i
          const [x, y] = this.screen(e.path[i], n, 0.52),
            [u, v] = this.screen(e.path[i + 1], n, 0.52)
          const s = this.size * 0.46
          this.put(
            this.tex('p' + it.id, () => goods(it.id)),
            x + (u - x) * f,
            y + (v - y) * f,
            s,
            s,
          )
        }
    const path = this.preview.length ? this.preview : tutorial ? g.nodes.map((m) => m.pos) : []
    if (path.length > 1) {
      const pts = path.map((p) => this.screen(p, n, 0.1))
      c.save()
      const color = this.invalid ? '#ff6843' : this.preview.length ? '#fff04c' : '#ffffff'
      c.lineCap = 'round'
      c.setLineDash(tutorial && !this.preview.length ? [1, 11] : [8, 6])
      c.lineDashOffset = -this.time * 14
      line(c, pts.flat(), '#163653ab', 8)
      line(c, pts.flat(), color, 5)
      c.restore()
    }
    for (const m of g.nodes) {
      const [x, y] = this.screen(m.pos, n)
      const by = this.marker(m.pos, m.id)[1]
      if (x < 0 || x > innerWidth || y < this.top || y > this.bottom + 45) continue
      const dest = src && receiver(g, src, m)
      const selected = m === src || this.moving === m.pos || this.focus === m.pos
      const state = status(g, m)
      if (selected || dest) {
        this.ring(m.pos, selected ? '#ffe235' : '#3df6ff')
        if (dest || m === src || m.pos === this.moving)
          this.badge(
            dest ? 'Сюда' : m === src ? 'Старт' : 'Перенос',
            x,
            by,
            dest ? '#0067be' : '#ffe35b',
            dest ? 'white' : '#153452',
          )
      } else if (state && (g.started || m.off || m.delay > 0)) {
        if (this.size < 34) {
          const mark = m.off ? 'II' : m.delay > 0 ? '+' : '!'
          this.badge(mark, x, y - this.size * 0.46, state === 'Затор' ? '#bb2528' : '#234c72')
        } else this.badge(state, x, by, state === 'Затор' ? '#bb2528' : '#234c72')
      } else if (!this.flat && !src && m.id < 32 && (n >= 8 || this.size <= 26)) {
        const w = Math.min(28, this.size * 0.82)
        const [u, b] = this.screen(m.pos, n, 0.99)
        oval(c, u, b, w * 0.53, w * 0.53, '#143050')
        oval(c, u, b, w * 0.46, w * 0.46, '#fff5df')
        this.put(
          this.tex('p' + m.id, () => goods(m.id)),
          u,
          b,
          w * 0.89,
          w * 0.89,
        )
      } else if (!this.flat && !src && !tutorial && m.id < 32) {
        const missing = recipes[m.id].needs.find((i) => !m.input.includes(i))
        this.badge(
          missing === undefined ? '→' : '←',
          x,
          by,
          '#fffae8',
          missing === undefined ? '#007852' : '#bc4313',
          missing ?? m.id,
        )
      }
      if (!this.flat && m.timer > 0 && !m.off) {
        const w = Math.min(46, this.size * 0.84)
        rect(c, x - w / 2, y + 8, w, 6, 3, '#1b3556')
        rect(c, x - w / 2 + 1, y + 9, ((w - 2) * m.timer) / recipes[m.id].time, 4, 2, '#a6ff36')
      }
    }
    if (this.waypoint >= 0) this.ring(this.waypoint, '#ffbf00')
    if (this.ghost >= 0) this.ring(this.ghost, this.invalid ? '#f44127' : '#76ff70')
    if (this.message)
      this.badge(this.message, innerWidth / 2, this.top + 17, this.invalid ? '#b62922' : '#173c63')
    c.restore()
  }
  city(stage: number, dt: number) {
    this.begin(true)
    this.time += dt
    const s = Math.min(innerWidth / 810, innerHeight / 1100)
    this.ctx.translate(innerWidth / 2, innerHeight * 0.47)
    this.ctx.scale(s, s)
    this.put(
      this.tex('@city', () => {
        const c = canvas(1000, 800, 1.5)
        c.drawImage(terrain(6, [], this.skin), 10, 8, 980, 784)
        c.translate(500, 400)
        for (const x of [-120, 120]) {
          line(c, [x / 2 - 160, -99 - x * 0.308, x / 2 + 160, 99 - x * 0.308], '#49597a', 28)
          c.setLineDash([12, 10])
          line(c, [x / 2 - 160, -99 - x * 0.308, x / 2 + 160, 99 - x * 0.308], '#fff4c9', 3)
          c.setLineDash([])
        }
        return c.canvas
      }),
      0,
      0,
      1000,
      800,
    )
    const sites = [22, 4, 40, 44, 0, 24, 42, 2, 20, 55]
    for (const pos of sites.slice().sort((a, b) => XY(a, 6)[1] - XY(b, 6)[1])) {
      const i = sites.indexOf(pos),
        rank = Math.min(5, stage - i * 5),
        [x, y] = XY(pos, 6)
      if (rank <= 0) continue
      const id = [34, 1, 2, 5, 13, 16, 20, 19, 21, 22][i],
        size = 0.72 + 0.085 * rank
      this.put(
        this.tex('town' + i + '-' + rank, () => {
          const c = canvas(216, 214)
          if (rank >= 4) c.drawImage(building((i + 2) % 8, 0), 94, 16, 114, 128)
          c.drawImage(building(id, 0), 12, 20, 164, 184)
          c.drawImage(goods([20, 1, 3, 12, 13, 16, 20, 19, 21, 22][i]), 70, 17, 50, 50)
          if (rank >= 2) pine(c, 162, 165, 0.65, 2)
          if (rank >= 3) {
            line(c, [62, 163, 112, 191], '#26395a', 13)
            for (let j = 0; j < 5; j++)
              line(c, [63 + j * 12, 159 + j * 7, 60 + j * 12, 166 + j * 7], '#9fb5cf', 4)
          }
          if (rank === 5) c.drawImage(goods(id === 34 ? 20 : id), 128, 0, 65, 65)
          return c.canvas
        }),
        x,
        y - 50 * size,
        216 * size,
        214 * size,
        0,
        Math.min(1, this.time * 4),
      )
    }
    for (let i = 0; i < Math.min(6, Math.ceil(stage / 2)); i++) {
      const f = Math.sin(this.time * 0.48 + 4 * i)
      this.put(
        this.tex('truck', truck),
        (i % 2 ? 60 : -60) + f * 160,
        f * 99 - (i % 2 ? 37 : -37) - 12,
        59,
        54,
      )
    }
    this.ctx.restore()
  }
}
