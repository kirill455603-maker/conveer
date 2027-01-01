import { recipes } from './config'
import {
  Car,
  Plane,
  Rocket,
  Cog,
  Package,
  Clock,
  Battery,
  Cpu,
  Camera,
  Bot,
  Satellite,
  Armchair,
  ToyBrick,
  Cable,
  Truck,
  Drone,
  PaintBucket,
  CircleDot,
  Box,
  Layers,
  TreePine,
  Motorbike,
  type IconNode,
} from 'lucide'
type C = CanvasRenderingContext2D
const ink = '#26395a',
  dark = '#172944'
export function canvas(w: number, h: number, scale = 2) {
  const el = document.createElement('canvas')
  el.width = w * scale
  el.height = h * scale
  const c = el.getContext('2d')!
  c.scale(scale, scale)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  return c
}
export function line(c: C, pts: number[], color: string, width: number) {
  c.beginPath()
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function poly(c: C, color: string, pts: number[], border = '', w = 2) {
  c.beginPath()
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
  c.closePath()
  if (border) {
    c.strokeStyle = border
    c.lineWidth = w
    c.stroke()
  }
  c.fillStyle = color
  c.fill()
}
export function oval(c: C, x: number, y: number, w: number, h: number, f: string) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fillStyle = f
  c.fill()
}
export function rect(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  f: string,
  s = '',
  lw = 2,
) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = f
  c.fill()
  if (s) {
    c.strokeStyle = s
    c.lineWidth = lw
    c.stroke()
  }
}
const pal = [
  ['#7994b6', '#495e83', '#c6def2'],
  ['#ffb434', '#ed692b', '#ffe172'],
  ['#32b6f9', '#2671d8', '#92f7ff'],
  ['#ff6742', '#bc3640', '#ffa954'],
  ['#48deb8', '#119c9b', '#acffcf'],
  ['#ad7bff', '#7251c4', '#e7b6ff'],
  ['#fff2c7', '#d7a47e', '#fffdea'],
  ['#bd7740', '#86402d', '#ffbf62'],
]
function block(c: C, x: number, y: number, w: number, h: number, p: number) {
  const [a, b, t] = pal[p],
    d = w * 0.55
  poly(c, a, [x - w, y - h, x, y - h - d, x + w, y - h, x + w, y, x, y + d, x - w, y], ink, 5)
  poly(c, b, [x, y - h + d, x + w, y - h, x + w, y, x, y + d])
  poly(c, t, [x - w, y - h, x, y - h - d, x + w, y - h, x, y - h + d])
  line(c, [x - w + 2, y - h + 1, x, y - h + d, x + w - 2, y - h + 1], '#ffffff80', 2)
}
function gem(c: C, x: number, y: number, s: number, angle = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(s, s)
  poly(c, '#00cbff', [-10, 0, -12, -23, 0, -36, 12, -23, 9, 0, 0, 5], '#143973', 5)
  poly(c, '#2370fa', [0, 4, 0, -18, 12, -23, 9, 0])
  poly(c, '#92ffff', [-12, -23, 0, -36, 0, -18])
  poly(c, '#23edff', [0, -36, 12, -23, 0, -18])
  line(c, [-8, -17, -7, -6], '#ecffff', 2.5)
  c.restore()
}
const glyphs: (IconNode | null)[] = [
  null,
  TreePine,
  Layers,
  Box,
  Layers,
  TreePine,
  Cog,
  Layers,
  Package,
  CircleDot,
  Truck,
  PaintBucket,
  Armchair,
  ToyBrick,
  Box,
  Cable,
  Cpu,
  Motorbike,
  Battery,
  Bot,
  Car,
  Plane,
  Rocket,
  Layers,
  CircleDot,
  Camera,
  Drone,
  Clock,
  Package,
  Satellite,
  Box,
  null,
]
export function goods(id: number) {
  const c = canvas(56, 56, 2)
  c.translate(28, 34)
  oval(c, 0, 11, 22, 10, '#12304b44')
  if (id === 0 || id === 31) {
    gem(c, 5, 5, 0.82, 0.57)
    gem(c, -5, 4, 0.65, -0.65)
    gem(c, 0, 7, 1)
  } else if (id === 1 || id === 5) {
    for (const [x, y] of [
      [-8, 0],
      [6, 5],
      [0, -9],
    ]) {
      c.save()
      c.translate(x, y)
      c.rotate(-0.53)
      rect(c, -14, -7, 34, 14, id === 1 ? 6 : 1, '#c57335', ink, 2.7)
      line(c, [-10, -4, 14, -4], '#ffcd70', 3)
      oval(c, -12, 0, 6, 6, '#ffe294')
      oval(c, -12, 0, 3, 3, '#ce7030')
      c.restore()
    }
  } else if ([2, 4, 23].includes(id)) {
    for (let i = 0; i < (id === 4 ? 3 : 1); i++)
      block(c, 0, 4 - 6 * i, 21, id === 4 ? 3 : 12, id === 23 ? 2 : 0)
  } else if (id === 3 || id === 30) {
    for (const [x, y] of [
      [-8, 0],
      [8, 3],
      [0, -8],
    ])
      block(c, x, y, 10, 9, id === 3 ? 2 : 0)
  } else {
    rect(c, -22, -27, 44, 43, 13, pal[1 + (id % 5)][1], ink, 3)
    rect(c, -21, -26, 42, 37, 12, pal[1 + (id % 5)][0])
    c.translate(-15, -22)
    c.scale(1.25, 1.25)
    c.strokeStyle = 'white'
    c.lineWidth = 2.6
    for (const [tag, a] of glyphs[id] || Package) {
      const p = new Path2D(String(a.d || ''))
      if (tag === 'circle') p.arc(+a.cx!, +a.cy!, +a.r!, 0, Math.PI * 2)
      if (tag === 'rect') p.roundRect(+a.x!, +a.y!, +a.width!, +a.height!, +(a.rx || 0))
      if (tag === 'line') {
        p.moveTo(+a.x1!, +a.y1!)
        p.lineTo(+a.x2!, +a.y2!)
      }
      c.stroke(p)
    }
  }
  return c.canvas
}
function chimney(c: C, x: number, y: number) {
  rect(c, x - 8, y - 42, 16, 43, 4, '#e34934', ink, 3)
  rect(c, x - 8, y - 32, 16, 9, 1, '#fffada')
  rect(c, x - 8, y - 15, 16, 8, 1, '#fffada')
  rect(c, x + 2, y - 42, 5, 42, 2, '#811a3655')
  rect(c, x - 10, y - 46, 20, 9, 3, '#6382a5', ink, 3)
  oval(c, x, y - 45, 8, 2, dark)
}
export function building(id: number, rank: number) {
  const c = canvas(164, 184)
  c.translate(82, 138)
  const k = recipes[id].kind,
    p = [0, 7, 3, 5, 2, 1, 5, 4, 1, 4, 2, 3][k]
  oval(c, 4, 3, 65, 35, '#193d5730')
  oval(c, 4, 5, 54, 30, '#20395250')
  block(c, 0, 0, 59, 9, 0)
  block(c, 0, -8, 55, 5, rank ? 1 : 0)
  if (k === 0) {
    for (const [x, y, w, h] of [
      [-27, -22, 24, 33],
      [-5, -36, 32, 34],
      [23, -27, 23, 26],
      [-18, -20, 24, 41],
      [4, -34, 22, 42],
      [-38, -15, 15, 16],
      [34, -12, 14, 21],
    ]) {
      block(c, x, y, w, h, 0)
    }
    gem(c, -20, -62, 0.92, -0.6)
    gem(c, 13, -70, 1.03, 0.47)
    gem(c, -3, -69, 1.32, -0.12)
    c.save()
    c.translate(14, -7)
    c.transform(1, -0.48, 0, 1, 0, 0)
    rect(c, -22, -46, 46, 53, 10, dark, ink, 3)
    for (const x of [-26, 18]) {
      rect(c, x, -48, 11, 53, 2, '#c8702f', '#402d3c', 3)
      rect(c, x + 1, -44, 3, 44, 1, '#ffb640')
      rect(c, x - 1, -9, 13, 12, 2, '#69839c', ink)
    }
    for (const y of [-52, -41]) {
      rect(c, -31, y, 65, 11, 2, '#cd632a', '#502936', 3)
      line(c, [-28, y + 2, 29, y + 2], '#ffb535', 3)
    }
    for (const x of [-21, 24]) oval(c, x, -46, 2, 2, ink)
    rect(c, -8, -57, 20, 16, 4, '#ffae22', ink, 3)
    rect(c, -5, -54, 14, 10, 3, '#fff776')
    c.restore()
    for (const x of [1, 26]) line(c, [x, -4, x + 15, 4], ink, 5)
    for (const x of [1, 26]) line(c, [x, -6, x + 15, 2], '#cbdeed', 2)
    gem(c, -29, 1, 0.56, -0.39)
    gem(c, -19, 4, 0.43, 0.33)
  } else if (k === 11 || k === 10) {
    block(c, 0, -12, 49, 48, 6)
    // ribbed roof, ridge runs away from the loading dock
    poly(c, '#ffd56a', [-49, -60, -24, -94, 0, -34], ink, 4)
    poly(c, '#c63734', [-24, -94, 26, -121, 52, -87, 0, -33], ink, 4)
    poly(c, k === 11 ? '#ff6336' : '#428dfa', [-27, -93, 24, -120, 53, -82, 0, -50], ink, 5)
    poly(c, k === 11 ? '#ff9841' : '#5ecfff', [-53, -60, -27, -93, 24, -120, -4, -87], ink, 4)
    for (let x = 0; x <= 45; x += 9) {
      line(c, [-25 + x, -92 - x * 0.55, 1 + x, -55 - x * 0.55], '#7e233957', 3)
      line(c, [-23 + x, -92 - x * 0.55, 3 + x, -55 - x * 0.55], '#ffffff53', 2)
    }
    line(c, [-26, -94, 24, -121], '#ffb768', 5)
    c.save()
    c.transform(1, 0.55, 0, 1, 0, 0)
    rect(c, -44, -61, 38, 47, 3, ink, ink, 4)
    for (let i = 0; i < 4; i++) rect(c, -42, -59 + i * 6, 34, 5, 1, '#5981a1')
    for (let i = 0; i < 6; i++) rect(c, -49 + i * 8, -66, 8, 10, 2, i % 2 ? '#fffbd9' : '#ff6238')
    rect(c, -34, -86, 18, 16, 3, '#fffad9', ink)
    line(c, [-30, -79, -25, -75, -20, -79], ink, 3)
    c.restore()
    c.save()
    c.transform(1, -0.55, 0, 1, 0, 0)
    for (let i = 0; i < 3; i++) {
      rect(c, 6 + i * 13, -48, 11, 18, 2, '#35cbf9', ink, 2.7)
      line(c, [8 + i * 13, -45, 14 + i * 13, -45], '#aeffff', 3)
    }
    c.restore()
    for (const [x, y] of [
      [15, 6],
      [36, -5],
      [27, -19],
    ]) {
      block(c, x, y, 15, 16, 1)
      line(c, [x - 9, y - 20, x + 6, y - 12, x + 6, y + 3], '#ffe7a4', 4)
    }
  } else {
    if (k === 2 || k === 1 || k === 6) chimney(c, 24, -54)
    block(c, 0, -12, 47, 34, p)
    block(c, 0, -46, 49, 8, 0)
    c.save()
    c.transform(1, 0.55, 0, 1, 0, 0)
    rect(c, -42, -40, 35, 27, 3, ink)
    for (let i = 0; i < 3; i++) rect(c, -39, -36 + 7 * i, 29, 4, 2, k === 2 ? '#ff9023' : '#637d92')
    c.restore()
    if (k === 2) {
      block(c, -6, -53, 30, 24, 3)
      block(c, -6, -76, 24, 3, 1)
      oval(c, -6, -80, 15, 7, '#ffff74')
    } else if (k === 4) {
      for (const x of [-30, 30]) rect(c, x - 5, -91, 10, 36, 3, '#c9eeff', ink, 3)
      block(c, 0, -83, 41, 12, p)
    } else if (k === 5 || k === 9) {
      block(c, 14, -56, 23, 14, 1)
      line(c, [15, -78, -1, -104, -28, -82], ink, 18)
      line(c, [15, -78, -1, -104, -28, -82], '#ffb217', 11)
      oval(c, -2, -103, 6, 6, ink)
    } else if (k === 1) {
      for (const i of [-14, 3, 20]) c.drawImage(goods(1), i - 28, -91, 49, 49)
    } else {
      block(c, 0, -54, 35, 18, p)
      block(c, 0, -72, 23, 10, (p % 5) + 1)
    }
  }
  if (rank) for (let i = 0; i < rank; i++) oval(c, 36 - i * 8, 2 + i * 4, 4, 4, '#fff274')
  return c.canvas
}
export function pine(c: C, x: number, y: number, s: number, t = 0) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  oval(c, 5, 2, 24, 10, '#0d624348')
  rect(c, -5, -26, 11, 28, 3, '#904929', ink)
  for (let i = 0; i < 3; i++) {
    const w = 24 - i * 4,
      a = -11 - i * 15
    c.beginPath()
    c.moveTo(-w, a - 4)
    c.quadraticCurveTo(-w, a + 13, 0, a + 12)
    c.quadraticCurveTo(w, a + 10, w, a - 4)
    c.lineTo(3, a - 38)
    c.quadraticCurveTo(0, a - 42, -3, a - 38)
    c.closePath()
    c.fillStyle = ['#138661', '#19aa61', '#5ed644'][t]
    c.fill()
    c.strokeStyle = '#1c6653'
    c.lineWidth = 2
    c.stroke()
    poly(c, '#094c653e', [3, a - 36, w, a - 4, w - 4, a + 4, 4, a + 11])
    line(c, [-w * 0.57, a - 7, -w * 0.31, a - 19], '#baff8260', 4)
  }
  c.restore()
}
export function rock(c: C, x: number, y: number, s: number) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  block(c, 0, 0, 19, 14, 0)
  block(c, 14, 5, 9, 7, 0)
  c.restore()
}
export function truck() {
  const c = canvas(88, 80)
  oval(c, 44, 55, 40, 17, '#19366255')
  block(c, 43, 42, 36, 9, 0)
  block(c, 29, 30, 25, 16, 6)
  block(c, 59, 46, 19, 21, 3)
  poly(c, '#83ecff', [59, 27, 76, 18, 76, 30, 59, 40], ink, 3)
  poly(c, '#2fb4ed', [55, 28, 44, 22, 44, 32, 55, 39], ink, 3)
  for (const x of [22, 49, 71]) {
    const y = x === 22 ? 49 : x === 49 ? 63 : 60
    oval(c, x, y, 8, 10, ink)
    oval(c, x, y, 4, 5, '#c7eaf0')
  }
  return c.canvas
}
