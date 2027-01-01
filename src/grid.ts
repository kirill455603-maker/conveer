import type { Game } from './sim'

// Keep the original decimal addresses on small boards and in existing saves.
export const stride = (n: number) => (n <= 10 ? 10 : 32)
export const cell = (x: number, y: number, n: number) => x * stride(n) + y
export const coords = (p: number, n: number) => [Math.floor(p / stride(n)), p % stride(n)]
export function inside(p: number, n: number) {
  return Number.isInteger(p) && p >= 0 && p < stride(n) * n && p % stride(n) < n
}
export function neighbours(p: number, n: number) {
  const step = stride(n)
  return [p + step, p + 1, p - step, p - 1].filter(
    (q) => inside(q, n) && Math.abs((q % step) - (p % step)) <= 1,
  )
}
export const maxSide = 21
// Add a ring. Copy every address, including terrain and the route under each moving item.
export function expand(g: Game) {
  const n = g.l.n
  if (n + 2 > maxSide) return false
  const shift = (p: number) => {
    const [x, y] = coords(p, n)
    return cell(x + 1, y + 1, n + 2)
  }
  g.l.layout = g.l.layout.map(([p, id]) => [shift(p), id])
  g.l.blocks = g.l.blocks.map(shift)
  for (const node of g.nodes) node.pos = shift(node.pos)
  for (const belt of g.belts) belt.path = belt.path.map(shift)
  g.l.n = n + 2
  return true
}
export function crowded(g: Game) {
  const taken = new Set([...g.l.blocks, ...g.nodes.map((m) => m.pos), ...g.belts.flatMap((e) => e.path)])
  return taken.size >= g.l.n * g.l.n * 0.57 || g.nodes.length >= g.l.n * g.l.n * 0.21
}
