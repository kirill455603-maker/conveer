import { Application, Sprite, Texture } from 'pixi.js-legacy'
import { canvas, line, oval, pine, rock, building, goods, rect, truck } from './art'
import { recipes, ship } from './config'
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
export class View {
  app = new Application({
    resizeTo: window,
    autoStart: false,
    antialias: true,
    backgroundAlpha: 0,
    resolution: Math.min(devicePixelRatio, 2),
    autoDensity: true,
  })
  el = this.app.view as HTMLCanvasElement
  pool: Sprite[] = []
  count = 0
  cache = new Map<string, Texture>()
  flat = false
  linking = -1
  topEdge = 0
  bottomEdge = 0
  bounds() {
    this.topEdge = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0
    const bar = document.querySelector('.map-tools')
    this.bottomEdge = bar ? bar.getBoundingClientRect().top - 46 : innerHeight
  }
  magnify(factor: number, x = innerWidth / 2, y = this.y - this.dy) {
    const old = this.zoom
    this.zoom = Math.max(0.2, Math.min(3.2, old * factor))
    const ratio = this.zoom / old
    this.dx += (x - this.x) * (1 - ratio)
    this.dy += (y - this.y) * (1 - ratio)
    this.x = x + (this.x - x) * ratio
    this.y = y + (this.y - y) * ratio
    this.s *= ratio
  }
  zoom = 1
  dx = 0
  dy = 0
  s = 1
  x = 0
  y = 0
  time = 0
  skin = 0
  preview: number[] = []
  focus = -1
  constructor() {
    document.querySelector('main')!.append(this.el)
    window.addEventListener('resize', () => this.bounds())
  }
  tex(key: string, draw: () => HTMLCanvasElement) {
    if (!this.cache.has(key)) this.cache.set(key, Texture.from(draw()))
    return this.cache.get(key)!
  }
  put(t: Texture, x: number, y: number, w: number, h: number, angle = 0, alpha = 1) {
    let sp = this.pool[this.count++]
    if (!sp) {
      sp = new Sprite(t)
      sp.anchor.set(0.5)
      this.pool.push(sp)
      this.app.stage.addChild(sp)
    }
    sp.texture = t
    sp.position.set(x, y)
    sp.width = w
    sp.height = h
    sp.rotation = angle
    sp.alpha = alpha
    sp.visible = true
  }
  overview(n: number) {
    this.zoom = Math.min(1, 9 / n)
    this.dx = this.dy = 0
  }
  reset() {
    this.linking = -1
    this.zoom = 1
    this.dx = this.dy = 0
    this.focus = -1
    this.preview = []
    this.time = 0
    this.clear()
  }
  // An edit usually changes just one conveyor. Keep the ground and other paths in GPU memory.
  trim(g: Game) {
    const active = new Set(g.belts.map((e) => '@' + e.path.join()))
    for (const key of this.paths.keys()) {
      if (active.has(key)) continue
      this.cache.get(key)?.destroy(true)
      this.cache.delete(key)
      this.paths.delete(key)
    }
  }
  clear() {
    for (const [k, v] of this.cache)
      if (k.startsWith('@')) {
        v.destroy(true)
        this.cache.delete(k)
      }
    this.paths.clear()
  }
  paths = new Map<string, ReturnType<typeof belt>>()
  screen(p: number, n: number) {
    const [x, y] = XY(p, n, this.flat)
    return [this.x + x * this.s, this.y + y * this.s]
  }
  hit(g: Game, x: number, y: number, precise = false) {
    const n = g.l.n,
      a = (x - this.x) / this.s,
      b = (y - this.y) / this.s
    if (this.flat) {
      const x = Math.floor(a / pitch + n / 2),
        y = Math.floor(b / pitch + n / 2)
      return x < 0 || x >= n || y < 0 || y >= n ? -1 : cell(x, y, n)
    }
    if (!precise)
      for (const m of [...g.nodes].sort((a, b) => XY(b.pos, n)[1] - XY(a.pos, n)[1])) {
        const [u, v] = XY(m.pos, n)
        if (Math.hypot((a - u) / 53, (b - v + 32) / 66) < 1) return m.pos
      }
    const X = Math.round((a / 60 + b / 37 + n - 1) / 2),
      Y = Math.round((-a / 60 + b / 37 + n - 1) / 2)
    return X >= 0 && X < n && Y >= 0 && Y < n ? cell(X, Y, n) : -1
  }
  render(g: Game, delta: number, tutorial: boolean) {
    this.count = 0
    this.time += delta
    const t = this.time,
      n = g.l.n,
      W = innerWidth,
      H = innerHeight,
      w = 120 * n + 260,
      h = 74 * n + 340
    const flat = this.flat
    const size = pitch * n + 52
    const room = Math.max(140, this.bottomEdge - this.topEdge - 12)
    const fit = flat
      ? Math.min(W, room) / (pitch * Math.min(9, n) + 50)
      : Math.min(
          W / (120 * Math.min(9, n) + 68),
          (H - Math.min(240, H * 0.26)) / (74 * Math.min(9, n) + 155),
        )
    this.s = fit * this.zoom
    const maxX = (flat ? size : w) * this.s * 0.5,
      maxY = (flat ? size : h) * this.s * 0.5
    this.dx = Math.min(maxX, Math.max(-maxX, this.dx))
    this.dy = Math.min(maxY, Math.max(-maxY, this.dy))
    this.x = W / 2 + this.dx
    this.y = (flat ? (this.topEdge + this.bottomEdge) / 2 : H * 0.507) + this.dy
    this.app.stage.position.set(this.x, this.y)
    this.app.stage.scale.set(this.s)
    if (flat)
      this.put(
        this.tex('@plan', () => garden(n, g.l.blocks, this.skin)),
        0,
        0,
        size,
        size,
      )
    else
      this.put(
        this.tex('@ground', () => terrain(n, g.l.blocks, this.skin)),
        0,
        0,
        w,
        h,
      )
    const arrow = this.tex('arrow', () => {
      const c = canvas(32, 32)
      line(c, [11, 6, 21, 16, 11, 26], '#f4fcff', 6)
      return c.canvas
    })
    const dot = this.tex('dot', () => {
      const c = canvas(24, 24)
      oval(c, 12, 12, 12, 12, 'white')
      return c.canvas
    })
    const glow = this.tex('glow', () => {
      const c = canvas(120, 74)
      line(c, [4, 37, 60, 3, 116, 37, 60, 71, 4, 37], '#ffffe0', 6)
      return c.canvas
    })
    const paved = new Set<number>()
    for (const { path, speed } of g.belts) {
      const key = '@' + path.join()
      if (!this.paths.has(key)) this.paths.set(key, belt(path, n, flat))
      const b = this.paths.get(key)!
      this.put(
        this.tex(key, () => b.img),
        b.x,
        b.y,
        b.w,
        b.h,
      )
      for (let j = 1; j < path.length - 1; j++) {
        if (paved.has(path[j])) {
          const [x, y] = XY(path[j], n, flat),
            [u, q] = XY(path[j - 1], n, flat)
          this.put(
            this.tex('bridge', () => {
              const c = canvas(84, 62)
              rect(c, 1, 6, 82, 52, 9, '#354667', '#203554', 3)
              for (let i = 0; i < 6; i++) rect(c, 3 + 13 * i, 13, 11, 30, 2, '#6582aa')
              for (const dy of [4, 43]) {
                rect(c, 1, dy, 82, 8, 3, '#ffb229')
                for (let i = 0; i < 6; i++)
                  line(c, [6 + 13 * i, dy + 2, 10 + 13 * i, dy + 6], '#743f29', 3)
              }
              return c.canvas
            }),
            x,
            y - 4,
            84,
            62,
            Math.atan2(y - q, x - u),
          )
        }
        paved.add(path[j])
      }
      for (let i = (g.elapsed * speed * g.speed * 1.7) % 1; i < path.length - 1; i++) {
        const [x, y, a] = interp(path, i, n, flat)
        this.put(arrow, x, y - 2, 20, 20, a, 0.78)
      }
    }
    const nodes = g.nodes.map((m) => ({ m, xy: XY(m.pos, n, flat) })).sort((a, b) => a.xy[1] - b.xy[1])
    const source = at(g, this.linking)
    const accepts = (m: (typeof g.nodes)[number]) => source && receiver(g, source, m)
    const ring = (x: number, y: number, colour: string) => {
      const texture = this.tex('halo' + colour + flat, () => {
        const c = canvas(100, 100)
        if (flat) rect(c, 6, 6, 88, 88, 19, '#0000', colour, 9)
        else line(c, [3, 50, 50, 6, 97, 50, 50, 94, 3, 50], colour, 8)
        return c.canvas
      })
      this.put(texture, x, y, flat ? 76 : 156, flat ? 76 : 97)
    }
    for (const {
      m,
      xy: [x, y],
    } of nodes) {
      const k = recipes[m.id].kind
      if (!flat && accepts(m)) ring(x, y, '#2a9bf9')
      if (flat) {
        this.put(
          this.tex('roof' + m.id + 'r' + m.rank, () => roof(m.id, m.rank)),
          x,
          y,
          72,
          72,
          0,
          source && source !== m && !accepts(m) ? 0.49 : 1,
        )
        if (accepts(m)) ring(x, y, '#1884f5')
        if (this.focus === m.pos || source === m) ring(x, y, '#ffec48')
        if (m.timer > 0 && !m.off) {
          this.put(
            this.tex('progress', () => {
              const c = canvas(48, 6)
              rect(c, 0, 0, 48, 6, 3, '#9bff2c')
              return c.canvas
            }),
            x - 24 + (24 * m.timer) / recipes[m.id].time,
            y - 28,
            (48 * m.timer) / recipes[m.id].time,
            5,
          )
        }
        continue
      }
      const scale = (n === 5 ? 1.07 : 0.83) * Math.min(1, 0.4 + t * 3)
      if (this.focus === m.pos || source === m) this.put(glow, x, y, 154, 96)
      this.put(
        this.tex('b' + m.id + 'r' + m.rank, () => building(m.id, m.rank)),
        x,
        y - 46 * scale,
        164 * scale,
        184 * scale,
      )
      if ([1, 2, 6].includes(k) && !m.off)
        for (let i = 0; i < 4; i++) {
          const f = (t * 0.5 + i * 0.25) % 1
          this.put(
            dot,
            x + 24 * scale + 22 * f,
            y - 98 * scale - 49 * f,
            14 + 23 * f,
            13 + 17 * f,
            0,
            (1 - f) * 0.8,
          )
        }
      if (k === 4)
        this.put(
          this.tex('press', () => {
            const c = canvas(58, 18)
            rect(c, 2, 2, 54, 14, 4, '#ffb229', '#26395a', 3)
            return c.canvas
          }),
          x,
          y + (-74 + Math.sin(m.timer * 4) * 10) * scale,
          52 * scale,
          15 * scale,
        )
      if (k === 9 || k === 5)
        this.put(
          this.tex('arm', () => {
            const c = canvas(46, 12)
            rect(c, 2, 2, 42, 8, 4, 'orange', '#26395a', 3)
            return c.canvas
          }),
          x - 28 * scale,
          y - 81 * scale,
          40 * scale,
          11 * scale,
          Math.sin(m.timer * 4),
        )
      if ([1, 3, 5, 7, 8, 9].includes(k))
        this.put(
          this.tex('gear', () => {
            const c = canvas(48, 48)
            c.translate(24, 24)
            for (let i = 0; i < 8; i++) {
              c.rotate(Math.PI / 4)
              rect(c, -4, -23, 8, 13, 2, '#283755')
            }
            oval(c, 0, 0, 18, 18, '#283755')
            oval(c, 0, 0, 12, 12, '#c7eaf6')
            oval(c, 0, 0, 6, 6, '#384969')
            return c.canvas
          }),
          x + 21 * scale,
          y - 30 * scale,
          33 * scale,
          33 * scale,
          m.off ? 0 : t * 2,
        )
      if (m.made && m.timer > 0 && m.timer < 0.52)
        for (let i = 0; i < 5; i++)
          this.put(
            dot,
            x + Math.sin(i * 7.7) * m.timer * 84,
            y - 50 - m.timer * (90 + i * 18),
            6,
            6,
            0,
            1 - m.timer * 1.9,
          )
    }
    for (const e of g.belts)
      for (const it of e.items) {
        const [x, y] = interp(e.path, it.d, n, flat)
        if (flat && (it.d < 0.4 || it.d > e.path.length - 1.4)) continue
        this.put(
          this.tex('p' + it.id, () => goods(it.id)),
          x,
          y - (flat ? 3 : 19),
          50,
          50,
        )
      }
    for (const {
      m,
      xy: [x, y],
    } of nodes) {
      const state = status(g, m),
        lack = recipes[m.id].needs.find((i) => !m.input.includes(i))
      if (flat) {
        if (state && (g.started || m.off || m.delay > 0)) {
          const mark = m.off ? 'Ⅱ' : m.delay > 0 ? '↑' : state === 'Ждёт груз' ? '…' : '!'
          this.put(
            this.tex('warn' + mark, () => {
              const c = canvas(40, 40)
              oval(c, 20, 20, 20, 20, '#fff6d8')
              oval(c, 20, 20, 17, 17, mark === '!' ? '#e83b2c' : '#284666')
              c.fillStyle = 'white'
              c.font = 'bold 30px sans-serif'
              c.textAlign = 'center'
              c.fillText(mark, 20, 30)
              return c.canvas
            }),
            x - 20,
            y - 20,
            33,
            33,
          )
        }
        continue
      }
      if (state && g.started) {
        this.put(
          this.tex('s' + state, () => {
            const c = canvas(134, 36)
            rect(c, 1, 1, 132, 34, 14, state === 'Затор' ? '#d23632' : '#26466b')
            c.fillStyle = 'white'
            c.font = '900 20px Nunito,sans-serif'
            c.textAlign = 'center'
            c.fillText(state, 67, 25)
            return c.canvas
          }),
          x,
          y - (n === 5 ? 156 : 120),
          112,
          31,
        )
      } else if (!tutorial && m.id !== ship && m.id < 32) {
        const item = lack ?? m.id
        this.put(
          this.tex('badge' + item + (lack != null), () => {
            const c = canvas(72, 52)
            rect(c, 2, 2, 68, 48, 20, '#fff9e2', '#26395a', 4)
            c.drawImage(goods(item), 22, 4, 43, 43)
            line(
              c,
              lack != null ? [16, 18, 10, 26, 16, 34] : [10, 18, 17, 26, 10, 34],
              lack != null ? '#e57a19' : '#139865',
              5,
            )
            return c.canvas
          }),
          x,
          y - (n === 5 ? 156 : 120),
          68,
          49,
        )
      }
    }
    if (!flat && g.started && g.total) {
      const dock = g.nodes.find((m) => m.id === ship)
      if (dock) {
        const [x, y] = XY(dock.pos, n),
          f = g.elapsed - (g.recent.at(-1) ?? g.elapsed)
        if (g.recent.length && f < 2)
          this.put(
            this.tex('truck', truck),
            x + 27 + f * 72,
            y + 12 + f * 42,
            62,
            56,
            0,
            Math.min(1, 2 - f),
          )
      }
    }
    const path = this.preview.length ? this.preview : tutorial ? g.nodes.map((m) => m.pos) : []
    if (path.length > 1) {
      const len =
        path.length === 2
          ? Math.max(
              1,
              Math.hypot(...XY(path[1], n, flat).map((v, i) => v - XY(path[0], n, flat)[i])) / 70,
            )
          : path.length - 1
      for (let i = 0.72; i < len - 0.46; i += 0.28) {
        const [x, y] = interp(path, (i / len) * (path.length - 1), n, flat)
        this.put(dot, x, y - 5, 12, 12)
      }
      const [x, y, a] = interp(path, (1 - 0.56 / len) * (path.length - 1), n, flat)
      this.put(arrow, x, y - 4, 44, 44, a)
    }
    for (let i = this.count; i < this.pool.length; i++) this.pool[i].visible = false
    this.app.render()
  }
  city(stage: number, dt: number) {
    this.count = 0
    this.time += dt
    const s = Math.min(innerWidth / 810, innerHeight / 1100)
    this.app.stage.position.set(innerWidth / 2, innerHeight * 0.47)
    this.app.stage.scale.set(s)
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
    for (let i = this.count; i < this.pool.length; i++) this.pool[i].visible = false
    this.app.render()
  }
}
