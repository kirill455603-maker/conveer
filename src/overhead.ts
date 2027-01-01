import { canvas, line, oval, rect, goods } from './art'
import { cell } from './grid'
import { recipes } from './config'
const navy = '#183955'
export const pitch = 72
export function garden(n: number, blocks: number[], skin: number) {
  const w = n * pitch + 52,
    c = canvas(w, w, n > 12 ? 1 : 1.75)
  for (const [dy, col] of [
    [6, '#89f9f8'],
    [3, '#488c84'],
    [0, '#908153'],
    [-4, '#47a348'],
    [-8, '#a2e54f'],
  ] as const)
    rect(c, 4, 11 + dy, w - 8, w - 21, 29, col)
  let seed = 127
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 4; i++) {
    for (let u = 32; u < w - 32; u += 10) {
      const y = 10 + rand() * 9
      oval(c, u, y, 4, 2, rand() > 0.5 ? '#73b634' : '#d6fb72')
      if (rand() > 0.87) {
        oval(c, u, y, 5, 5, '#ffffe4')
        oval(c, u, y, 2, 2, '#ffb416')
      }
    }
    c.translate(w, 0)
    c.rotate(Math.PI / 2)
  }
  rect(c, 21, 21, w - 42, w - 42, 14, '#5da551')
  for (let x = 0; x < n; x++)
    for (let y = 0; y < n; y++) {
      const a = 26 + pitch * x,
        b = 26 + pitch * y
      rect(c, a - 1, b - 1, pitch + 1, pitch + 1, 7, '#f1ffb0')
      rect(
        c,
        a - 1,
        b + 1,
        pitch + 1,
        pitch - 1,
        7,
        skin === 1 ? '#ffe9b7' : skin === 2 ? '#99ece4' : (x + y) % 2 ? '#b9e57f' : '#c6eb8e',
      )
      for (let j = 0; j < 3; j++) oval(c, a + 8 + rand() * 52, b + 8 + rand() * 52, 2, 1.4, '#4e8d502b')
      if (blocks.includes(cell(x, y, n))) {
        for (const [u, v, r] of [
          [25, 40, 18],
          [42, 22, 14],
          [49, 47, 10],
        ]) {
          rect(c, a + u - r, b + v - r, r * 2, r * 2, 8, '#597397', navy, 3)
          rect(c, a + u - r, b + v - r, r * 2 - 3, r * 2 - 6, 7, '#afc7d9')
          line(c, [a + u - r + 5, b + v - r + 5, a + u, b + v - r + 5], '#e1eaf2', 3)
        }
      }
    }
  return c.canvas
}
const paint = [
  '#5989d9',
  '#c27635',
  '#ff6e36',
  '#9f7fe8',
  '#45adf1',
  '#f6ae22',
  '#f45f99',
  '#35c594',
  '#47c4c0',
  '#ff9921',
  '#468af0',
  '#ff6336',
]
export function roof(id: number, rank: number) {
  const c = canvas(pitch, pitch),
    k = recipes[id].kind,
    color = paint[k]
  rect(c, 5, 8, 64, 63, 14, '#16433155')
  rect(c, 4, 4, 63, 61, 12, '#405375', navy, 3)
  rect(c, 4, 3, 63, 56, 11, color, navy, 3)
  line(c, [13, 8, 56, 8], '#ffffff88', 4)
  for (let i = 0; i < rank; i++) oval(c, 13 + i * 8, 62, 3, 2, '#ffd73b')
  switch (k) {
    case 0:
      for (const [x, y, r] of [
        [20, 24, 13],
        [37, 20, 13],
        [51, 26, 10],
        [18, 39, 12],
        [31, 42, 13],
      ]) {
        oval(c, x, y, r, r, navy)
        oval(c, x, y - 2, r - 2, r - 3, '#8097bb')
      }
      oval(c, 32, 31, 16, 15, navy)
      c.drawImage(goods(0), 11, 7, 41, 41)
      break
    case 1:
      for (let i = 0; i < 3; i++) {
        rect(c, 11 + i * 12, 13, 11, 40, 5, '#fec978', navy, 2)
        oval(c, 16 + i * 12, 19, 3, 3, '#ba6a2f')
      }
      break
    case 2:
      for (const [r, col] of [
        [22, navy],
        [18, '#8ba4c3'],
        [14, '#af3529'],
        [11, '#ff9416'],
        [7, '#fffa8a'],
      ] as const)
        oval(c, 31, 31, r, r, col)
      oval(c, 56, 15, 8, 8, navy)
      oval(c, 56, 15, 5, 5, '#5e6575')
      break
    case 3:
    case 4:
    case 7:
      rect(c, 12, 12, 46, 37, 5, navy)
      for (let i = 0; i < 5; i++) rect(c, 15 + i * 8, 15, 6, 30, 3, '#8297ac')
      if (k === 3)
        for (let i = 0; i < 4; i++) {
          rect(c, 16 + 10 * i, 14, 6, 14, 2, '#d7e9ef')
          rect(c, 18 + 10 * i, 32, 6, 11, 2, '#d7e9ef')
        }
      if (k === 4) rect(c, 11, 20, 47, 14, 4, '#ffb429', navy, 3)
      if (k === 7) c.drawImage(goods(8), 11, 10, 37, 37)
      break
    case 5:
    case 9:
      oval(c, 23, 36, 13, 13, navy)
      oval(c, 23, 36, 9, 9, '#a8c7d2')
      line(c, [23, 36, 31, 17, 51, 24], navy, 15)
      line(c, [23, 36, 31, 17, 51, 24], k === 9 ? '#7effea' : '#ffe160', 9)
      oval(c, 31, 17, 3, 3, navy)
      break
    case 6:
      for (const [i, col] of ['#ee345e', '#27c2f3', '#ffce21'].entries()) {
        oval(c, 18 + 16 * i, 23, 9, 9, navy)
        oval(c, 18 + 16 * i, 23, 6, 6, col)
      }
      break
    case 8:
      line(c, [33, 50, 33, 30, 16, 14], navy, 9)
      line(c, [33, 30, 51, 14], navy, 9)
      break
    case 10:
    case 11:
      for (let i = 0; i < 6; i++) line(c, [12 + 9 * i, 13, 12 + 9 * i, 51], '#932d374d', 4)
      line(c, [10, 32, 61, 32], '#ffca73', 5)
      if (k === 11) {
        rect(c, 14, 11, 43, 38, 9, navy)
        line(c, [35, 17, 35, 41], '#fff4cd', 7)
        line(c, [23, 30, 35, 42, 47, 30], '#fff4cd', 7)
        for (let i = 0; i < 7; i++) rect(c, 14 + 6 * i, 50, 6, 9, 1, i % 2 ? '#ffd433' : '#263951')
      } else c.drawImage(goods(8), 15, 10, 41, 41)
  }
  if (id < 32 && id !== 0) {
    oval(c, 50, 49, 20, 20, navy)
    oval(c, 50, 49, 17, 17, '#fff9e2')
    c.drawImage(goods(id), 33, 31, 34, 34)
  }
  return c.canvas
}
