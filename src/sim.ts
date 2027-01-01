import { neighbours, inside, stride } from './grid'
import { lang } from './locale'
import { recipes, balance as b, ship, type Level } from './config'
export function station(pos: number, id: number) {
  return {
    pos,
    facing: 0,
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
    surge: 0,
    charge: 1,
  }
}
export type Game = ReturnType<typeof start>
export const at = (g: Game, p: number) => g.nodes.find((n) => n.pos === p)
export const used = (g: Game) => g.belts.reduce((s, e) => s + e.path.length - 1, 0)
export function route(g: Game, a: number, z: number) {
  const n = g.l.n
  if (!inside(a, n) || !inside(z, n)) return []
  const blocked = new Set([...g.l.blocks, ...g.nodes.map((m) => m.pos).filter((p) => p !== z)])
  const occupied = new Set<number>()
  const edge = (x: number, y: number) => Math.min(x, y) * 1024 + Math.max(x, y)
  for (const belt of g.belts)
    for (let i = 1; i < belt.path.length; i++) occupied.add(edge(belt.path[i - 1], belt.path[i]))
  const heading = at(g, a)?.facing || 0
  const preferred = a + [1, -stride(n), -1, stride(n)][heading]
  const q = [a],
    parent = new Map([[a, -1]])
  for (const p of q) {
    if (p === z) {
      const path = []
      for (let i = p; i !== -1; i = parent.get(i)!) path.push(i)
      return path.reverse()
    }
    const options = neighbours(p, n).sort((u, v) => Math.abs(z - u) - Math.abs(z - v))
    // Only break ties. Never lengthen or break a route just to use the front port.
    if (p === a && heading) options.sort((u, v) => Number(v === preferred) - Number(u === preferred))
    for (const r of options) {
      if (parent.has(r) || blocked.has(r) || occupied.has(edge(p, r))) continue
      parent.set(r, p)
      q.push(r)
    }
  }
  return []
}
export function compatible(src: Station, dest: Station) {
  return (
    src !== dest &&
    src.id !== ship &&
    dest.id >= 2 &&
    (dest.id >= 32 || src.id >= 32 || recipes[dest.id].needs.includes(src.id))
  )
}
// Only recommend shipping the requested goods. Other shipments are still legal.
export function receiver(g: Game, src: Station, dest: Station) {
  return (
    compatible(src, dest) &&
    (dest.id !== ship || !Object.keys(g.l.orders).length || src.id >= 32 || !!g.l.orders[src.id])
  )
}
export function rotate(g: Game, pos: number) {
  const m = at(g, pos)
  if (!m) return false
  m.facing = ((m.facing || 0) + 1) % 4
  return true
}

export function plan(g: Game, a: number, z: number, via = -1) {
  if (a === z) return []
  if (via === -1) return route(g, a, z)
  if (!inside(via, g.l.n) || at(g, via) || g.l.blocks.includes(via) || via === a || via === z) return []
  function through(from: number, to: number) {
    const first = route(g, from, via)
    if (!first.length) return []
    const blocked = g.l.blocks.concat(first.slice(0, -1))
    const second = route({ ...g, l: { ...g.l, blocks: blocked } }, via, to)
    return second.length ? first.slice(0, -1).concat(second) : []
  }
  const left = through(a, z),
    right = through(z, a).reverse()
  return left.length && (!right.length || left.length <= right.length) ? left : right
}

export function checkLink(g: Game, a: number, z: number, via = -1) {
  const src = at(g, a),
    dest = at(g, z)
  const path = plan(g, a, z, via)
  const cost = path.length - 1
  const error =
    !src || !dest
      ? 'target'
      : !compatible(src, dest)
        ? 'goods'
        : !path.length
          ? 'blocked'
          : g.l.budget && used(g) + cost > g.l.budget
            ? 'budget'
            : ''
  return { path, cost, error }
}
export function connect(g: Game, a: number, z: number, via = -1) {
  const { path, error } = checkLink(g, a, z, via)
  if (error) return false
  g.belts.push({ path, items: [], speed: 1 })
  g.started = true
  return true
}

export function surge(g: Game) {
  if (!g.started || g.charge < 1 || g.surge > 0) return false
  g.charge = 0
  g.surge = 4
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
  const boost = g.surge > 0 ? 1.75 : 1
  g.surge = Math.max(0, g.surge - dt)
  if (!g.surge) g.charge = Math.min(1, g.charge + dt / 16)
  while (g.recent.length && g.recent[0] < g.elapsed - 10) g.recent.shift()
  for (const e of g.belts) {
    const dest = at(g, e.path.at(-1)!)!
    let front = e.path.length - 1
    for (const it of e.items) {
      it.d = Math.min(front, it.d + dt * boost * b.belt * g.speed * e.speed)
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
      n.timer += dt * boost * g.power * b.boost ** n.rank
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
  const path = plan(copy, belt.path[0], belt.path.at(-1)!, via)
  if (!path.length) return false
  if (g.l.budget && used(copy) + path.length - 1 > g.l.budget) return false
  const next = adjusted(belt, path)
  if (!next) return false
  Object.assign(belt, next)
  return true
}

// Preserve cargo order and the physical gap when a line gets shorter.
function adjusted(belt: Belt, path: number[]): Belt | null {
  const end = path.length - 1
  if (end < 1 || (belt.items.length - 1) * b.gap > end) return null
  let front = end
  const items = belt.items.map(({ id, d }, i) => {
    const rest = (belt.items.length - 1 - i) * b.gap
    const position = Math.max(rest, Math.min(front, (d * end) / (belt.path.length - 1)))
    front = position - b.gap
    return { id, d: position }
  })
  return { ...belt, path, items }
}

// Plan against a temporary network. Commit only when every incident line fits.
export function relocate(g: Game, from: number, to: number) {
  const src = at(g, from),
    dest = at(g, to)
  if (!src || from === to || !inside(to, g.l.n) || g.l.blocks.includes(to)) return 'occupied'
  if (dest && (dest.id !== src.id || dest.rank >= 2 || dest.id === ship)) return 'occupied'
  if (!dest && g.belts.some((e) => e.path.includes(to))) return 'occupied'
  const updated = dest
    ? {
        ...dest,
        rank: dest.rank + 1,
        made: dest.made + src.made,
        input: dest.input.concat(src.input),
        out: dest.out.concat(src.out),
      }
    : { ...src, pos: to }
  if (dest) {
    const limit = capacity(g, updated)
    if (
      updated.out.length > limit ||
      updated.input.some((id) => updated.input.filter((x) => x === id).length > limit)
    )
      return 'full'
  }
  const nodes = dest
    ? g.nodes.filter((m) => m !== src).map((m) => (m === dest ? updated : m))
    : g.nodes.map((m) => (m === src ? updated : m))
  const copy = { ...g, nodes, belts: g.belts.filter((e) => !e.path.includes(from)) }
  const belts = []
  for (const e of g.belts) {
    if (!e.path.includes(from)) {
      belts.push(e)
      continue
    }
    const a = e.path[0],
      z = e.path.at(-1)!
    const path = route(copy, a === from ? to : a, z === from ? to : z)
    if (path.length < 2) return 'blocked'
    const next = adjusted(e, path)
    if (!next) return 'full'
    copy.belts.push(next)
    belts.push(next)
  }
  if (g.l.budget && used(copy) > g.l.budget) return 'budget'
  g.nodes = nodes
  g.belts = belts
  return dest ? 'merged' : 'moved'
}
