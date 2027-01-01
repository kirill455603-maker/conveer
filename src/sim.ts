import { lang } from './locale'
import { recipes, balance as b, ship, type Level } from './config'
export function station(pos: number, id: number) {
  return {
    pos,
    id,
    input: [] as number[],
    out: [] as number[],
    timer: 0,
    turn: 0,
    rank: 0,
    delay: 0,
    off: false,
    made: 0,
  }
}
export type Station = ReturnType<typeof station>
export type Belt = { path: number[]; items: { id: number; d: number }[]; speed: number }
export function start(l: Level) {
  return {
    l: structuredClone(l),
    nodes: l.layout.map(([p, id]) => station(p, id)),
    belts: [] as Belt[],
    sent: {} as Record<number, number>,
    elapsed: 0,
    peak: 0,
    recent: [] as number[],
    total: 0,
    crisis: 0,
    buffer: 0,
    speed: 1,
    power: 1,
    started: false,
  }
}
export type Game = ReturnType<typeof start>
export const at = (g: Game, p: number) => g.nodes.find((n) => n.pos === p)
export const used = (g: Game) => g.belts.reduce((s, e) => s + e.path.length - 1, 0)
export function route(g: Game, a: number, z: number) {
  const q = [[a]],
    seen = new Set([a])
  for (const path of q) {
    const p = path.at(-1)!
    if (p === z) return path
    const dirs = [10, 1, -10, -1].sort((u, v) => Math.abs(z - p - u) - Math.abs(z - p - v))
    for (const d of dirs) {
      const r = p + d
      if (
        r < 0 ||
        r % 10 >= g.l.n ||
        r >= 10 * g.l.n ||
        Math.abs((r % 10) - (p % 10)) > 1 ||
        seen.has(r) ||
        g.l.blocks.includes(r) ||
        (at(g, r) && r !== z)
      )
        continue
      if (
        g.belts.some((e) =>
          e.path.some((x, i) => x === p && (e.path[i + 1] === r || e.path[i - 1] === r)),
        )
      )
        continue
      seen.add(r)
      q.push([...path, r])
    }
  }
  return []
}
export function connect(g: Game, a: number, z: number) {
  const src = at(g, a),
    dest = at(g, z)
  if (!src || !dest || a === z || src.id === ship || dest.id < 2) return false
  if (dest.id < 32 && src.id < 32 && !recipes[dest.id].needs.includes(src.id)) return false
  const path = route(g, a, z)
  if (!path.length || (g.l.budget && used(g) + path.length - 1 > g.l.budget)) return false
  g.belts.push({ path, items: [], speed: 1 })
  g.started = true
  return true
}
export const capacity = (g: Game, n: Station) => b.capacity + g.buffer + n.rank + (n.id === 33 ? 9 : 0)
export function status(g: Game, n: Station) {
  if (n.off) return lang.paused
  if (n.delay > 0) return lang.setup
  if (n.id === ship) return ''
  if (n.out.length >= capacity(g, n)) return lang.overload
  if (n.out.length && !g.belts.some((e) => e.path[0] === n.pos)) return lang.blocked
  if (n.timer || n.id < 2) return ''
  if (n.id >= 32) return n.input.length ? '' : lang.waiting
  return ''
}
export const done = (g: Game) =>
  Object.entries(g.l.orders).every(([i, v]) => (g.sent[+i] || 0) >= v) && g.recent.length >= g.l.rate
export const failed = (g: Game) => (!!g.l.limit && g.elapsed >= g.l.limit) || g.crisis >= b.grace
export function tick(g: Game, endless = false) {
  if (!g.started) return
  const dt = b.step
  g.elapsed += dt
  while (g.recent.length && g.recent[0] < g.elapsed - 10) g.recent.shift()
  for (const e of g.belts) {
    const dest = at(g, e.path.at(-1)!)!
    let front = e.path.length - 1
    for (const it of e.items) {
      it.d = Math.min(front, it.d + dt * b.belt * g.speed * e.speed)
      if (it.d === e.path.length - 1 && !dest.off && dest.delay <= 0) {
        if (dest.id === ship) {
          g.sent[it.id] = (g.sent[it.id] || 0) + 1
          g.total++
          g.recent.push(g.elapsed)
          g.peak = Math.max(g.peak, g.recent.length)
          it.d = Infinity
        } else if (
          (dest.id >= 32 || recipes[dest.id].needs.includes(it.id)) &&
          dest.input.filter((i) => i === it.id).length < capacity(g, dest)
        ) {
          dest.input.push(it.id)
          it.d = Infinity
        }
      }
      if (isFinite(it.d)) front = it.d - b.gap
    }
    if (e.items[0]?.d === Infinity) e.items.shift()
  }
  let jam = false
  for (const n of g.nodes) {
    if (n.delay > 0) {
      n.delay -= dt
      continue
    }
    if (n.off || n.id === ship) continue
    const r = recipes[n.id],
      pass = n.id >= 32
    if (
      n.out.length < capacity(g, n) &&
      (pass ? n.input.length : r.needs.every((i) => n.input.includes(i)))
    ) {
      n.timer += dt * g.power * b.boost ** n.rank
      if (n.timer >= r.time) {
        n.timer -= r.time
        n.made++
        for (const i of r.needs) n.input.splice(n.input.indexOf(i), 1)
        n.out.push(pass ? n.input.shift()! : n.id)
      }
    } else n.timer = 0
    if (n.out.length) {
      const exits = g.belts.filter((e) => e.path[0] === n.pos)
      for (let i = 0; i < exits.length; i++) {
        const j = (i + n.turn) % exits.length,
          e = exits[j],
          target = at(g, e.path.at(-1)!)!.id
        if (
          (e.items.at(-1)?.d ?? Infinity) < b.gap ||
          (target < 32 && !recipes[target].needs.includes(n.out[0]))
        )
          continue
        e.items.push({ id: n.out.shift()!, d: 0 })
        n.turn = j + 1
        break
      }
    }
    if (n.out.length >= capacity(g, n)) jam = true
  }
  if (endless) g.crisis = jam ? g.crisis + dt : 0
}
// Plan both halves against a temporary network so a failed reroute costs nothing.
export function reroute(g: Game, index: number, via: number) {
  const belt = g.belts[index]
  if (!belt || via < 0 || at(g, via) || g.l.blocks.includes(via)) return false
  const copy = { ...g, belts: g.belts.filter((e) => e !== belt) }
  const left = route(copy, belt.path[0], via)
  if (!left.length) return false
  copy.l = { ...g.l, blocks: g.l.blocks.concat(left.slice(1, -1)) }
  const right = route(copy, via, belt.path.at(-1)!)
  if (!right.length) return false
  const path = left.slice(0, -1).concat(right)
  if (g.l.budget && used(copy) + path.length - 1 > g.l.budget) return false
  const ratio = (path.length - 1) / (belt.path.length - 1)
  if (ratio < 1 && belt.items.length > 1) return false
  belt.items.forEach((it) => (it.d *= ratio))
  belt.path = path
  return true
}
