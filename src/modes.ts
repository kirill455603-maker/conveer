import { cell, neighbours, inside, crowded, expand, maxSide } from './grid'
import {
  rushRules as rr,
  bonuses,
  mastery,
  daily,
  endless,
  free,
  levels,
  recipes,
  waves,
  ship,
} from './config'
import { at, start, station, used, type Game } from './sim'
import { today, type Mode, type Run } from './services'
export function create(mode: Mode, idx: number, sandbox: Game | null = null): Run {
  const date = today()
  const g =
    mode === 'free' && sandbox
      ? sandbox
      : start(
          mode === 'daily'
            ? daily(date)
            : mode === 'endless'
              ? endless()
              : mode === 'free'
                ? free()
                : levels[idx],
        )
  if (mode === 'endless') {
    g.nodes[0].pos = [3, 13, 22, 32][Math.floor(Math.random() * 4)]
    g.l.limit = rr.initialTime
  }
  return { mode, idx, date, g, wave: 0, bonus: [], continued: false }
}
export function goals(r: Run) {
  const { g } = r
  const [seconds, length] =
    r.mode === 'campaign'
      ? mastery[r.idx]
      : [Math.ceil((g.l.limit || 110) * 0.87), g.l.budget || g.nodes.length * 3]
  return { seconds, length, fast: !r.continued && g.elapsed < seconds, compact: used(g) <= length }
}
export function score(r: Run) {
  const { fast, compact } = goals(r)
  return 1 + Number(fast) + Number(compact)
}
export function space(g: Game, pos: number) {
  return (
    inside(pos, g.l.n) &&
    !at(g, pos) &&
    !g.l.blocks.includes(pos) &&
    !g.belts.some((e) => e.path.includes(pos))
  )
}
export function supply(g: Game, id: number): boolean {
  if (crowded(g)) expand(g)
  const n = g.l.n
  const places = Array.from({ length: n * n }, (_, i) => cell(Math.floor(i / n), i % n, n)).filter(
    (p) => space(g, p) && neighbours(p, n).some((q) => space(g, q)),
  )
  if (!places.length) return expand(g) && supply(g, id)
  const m = station(places[Math.floor(Math.random() * places.length)], id)
  g.nodes.push(m)
  return true
}
export function nextWave(r: Run) {
  const g = r.g
  r.wave++
  let id = waves[r.wave] ?? waves[2 + Math.floor(Math.random() * (waves.length - 2))]
  if (!g.nodes.some((n) => n.id === id) && !supply(g, id)) {
    id = g.nodes.find((m) => m.id < 32)!.id
  }
  g.sent = {}
  g.l.orders = { [id]: rr.orderBase + r.wave }
  g.l.limit = g.elapsed + Math.max(rr.minTime, rr.time - r.wave * rr.decay)
  g.l.budget = r.wave > 6 ? Math.max(used(g) + 8, 60 - r.wave) : 0
  g.crisis = 0
  if (r.wave % rr.choiceInterval === 0)
    r.bonus = bonuses
      .map((_, i) => i)
      .filter((i) => i < 3 || (i === 5 && g.l.n + 2 <= maxSide) || (i !== 5 && g.nodes.length < 20))
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
}
export function applyBonus(g: Game, i: number) {
  if (i === 0) g.speed *= rr.beltBonus
  else if (i === 1) g.buffer += rr.capacityBonus
  else if (i === 2) g.power *= rr.productionBonus
  else if (i === 5) expand(g)
  else if (!supply(g, i === 6 ? 32 : i - 3)) g.buffer += rr.capacityBonus
}
export function hint(g: Game) {
  for (const m of g.nodes) {
    const needs = m.id === ship ? Object.keys(g.l.orders).map(Number) : recipes[m.id].needs
    for (const id of needs) {
      const src = g.nodes.find((n) => n.id === id)
      if (src && !g.belts.some((e) => e.path[0] === src.pos && e.path.at(-1) === m.pos)) return [src, m]
    }
  }
  return []
}
