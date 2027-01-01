import { rushRules as rr, bonuses, daily, endless, free, levels, recipes, waves, ship } from './config'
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
export const score = (r: Run) =>
  1 +
  Number(!r.continued && r.g.elapsed < (r.g.l.limit || 110) * 0.87) +
  Number(used(r.g) <= (r.g.l.budget || r.g.nodes.length * 3))
export function space(g: Game, pos: number) {
  return (
    pos >= 0 &&
    pos % 10 < g.l.n &&
    pos < g.l.n * 10 &&
    !at(g, pos) &&
    !g.l.blocks.includes(pos) &&
    !g.belts.some((e) => e.path.includes(pos))
  )
}
export function supply(g: Game, id: number) {
  const places = Array.from({ length: 100 }, (_, i) => i).filter(
    (p) => space(g, p) && [1, -1, 10, -10].some((d) => space(g, p + d)),
  )
  if (!places.length) return false
  const m = station(places[Math.floor(Math.random() * places.length)], id)
  g.nodes.push(m)
  return true
}
export function nextWave(r: Run) {
  const g = r.g
  r.wave++
  const id = waves[r.wave] ?? waves[2 + Math.floor(Math.random() * (waves.length - 2))]
  if (!g.nodes.some((n) => n.id === id) && !supply(g, id)) {
    g.belts = []
    supply(g, id)
  }
  g.sent = {}
  g.l.orders = { [id]: rr.orderBase + r.wave }
  g.l.limit = g.elapsed + Math.max(rr.minTime, rr.time - r.wave * rr.decay)
  g.l.budget = r.wave > 6 ? Math.max(used(g) + 8, 60 - r.wave) : 0
  g.crisis = 0
  if (r.wave % rr.choiceInterval === 0)
    r.bonus = bonuses
      .map((_, i) => i)
      .filter((i) => i < 3 || (i === 5 && g.l.n < 9) || (i !== 5 && g.nodes.length < 20))
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
}
export function applyBonus(g: Game, i: number) {
  if (i === 0) g.speed *= rr.beltBonus
  else if (i === 1) g.buffer += rr.capacityBonus
  else if (i === 2) g.power *= rr.productionBonus
  else if (i === 5) g.l.n++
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
