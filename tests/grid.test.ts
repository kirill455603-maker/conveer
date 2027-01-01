import test from 'node:test'
import assert from 'node:assert/strict'
import { cell, coords, expand, maxSide, neighbours } from '../src/grid'
import { at, station, relocate, start, connect, done, route, tick, used } from '../src/sim'
import { create, nextWave, space } from '../src/modes'
import { levels, balance } from '../src/config'
import { profile, decode } from '../src/services'

test('rings preserve production, inventory, terrain and saves across the old decimal limit', () => {
  const g = start(levels[4])
  assert.ok(connect(g, 1, 21) && connect(g, 21, 24) && connect(g, 24, 54))
  for (let i = 0; i < 80; i++) tick(g)
  assert.equal(g.belts[0].items.length, 1)
  const before = structuredClone(g)
  while (expand(g)) {
    const offset = (g.l.n - before.l.n) / 2
    function original(p: number) {
      const [x, y] = coords(p, g.l.n)
      return cell(x - offset, y - offset, before.l.n)
    }
    assert.equal(used(g), used(before))
    assert.deepEqual(g.l.blocks.map(original), before.l.blocks)
    assert.deepEqual(
      g.belts.map((e) => ({ ...e, path: e.path.map(original) })),
      before.belts,
    )
    assert.deepEqual(
      g.nodes.map((m) => ({ ...m, pos: original(m.pos) })),
      before.nodes,
    )
    assert.ok(space(g, cell(g.l.n - 1, g.l.n - 1, g.l.n)))
  }
  assert.ok(g.l.n >= maxSide - 1)
  const p = profile()
  p.run = create('campaign', 4)
  p.run.g = g
  const saved = decode(JSON.stringify(p))!.run!.g
  for (let i = 0; i < 1500 && !done(saved); i++) tick(saved)
  assert.ok(done(saved))
})
test('routing cannot wrap and can reach the outermost tiles', () => {
  const g = create('free', 0).g
  while (expand(g)) {
    /* grow to limit */
  }
  const n = g.l.n
  assert.equal(n, maxSide)
  assert.equal(neighbours(cell(0, n - 1, n), n).length, 2)
  const path = route(g, 0, cell(n - 1, n - 1, n))
  assert.equal(path.length, 2 * n - 1)
  for (let i = 1; i < path.length; i++) {
    const [x, y] = coords(path[i - 1], n),
      [u, v] = coords(path[i], n)
    assert.equal(Math.abs(u - x) + Math.abs(v - y), 1)
  }
})
test('overload grows instead of wiping conveyors on a full board', () => {
  const r = create('endless', 0),
    g = r.g
  assert.ok(connect(g, g.nodes[0].pos, 66))
  for (let x = 0; x < 8; x++)
    for (let y = 0; y < 8; y++) if (space(g, cell(x, y, 8))) g.l.blocks.push(cell(x, y, 8))
  const length = used(g)
  nextWave(r)
  assert.equal(g.l.n, 10)
  assert.equal(used(g), length)
  assert.equal(at(g, g.belts[0].path[0])?.id, 0)
  assert.equal(at(g, g.belts[0].path.at(-1)!)?.id, 34)
  assert.ok(g.nodes.find((m) => m.id === 1))
})
test('moving an operating smelter replans both lines, retains freight and finishes the order', () => {
  const g = start(levels[1])
  assert.ok(connect(g, 3, 23) && connect(g, 23, 21))
  g.belts[0].speed = 2
  g.belts[0].items = [
    { id: 0, d: 1.75 },
    { id: 0, d: 0.75 },
  ]
  g.belts[1].items = [{ id: 2, d: 0.55 }]
  at(g, 23)!.input.push(0)
  assert.equal(relocate(g, 23, 12), 'moved')
  assert.equal(at(g, 23), undefined)
  assert.deepEqual(at(g, 12)!.input, [0])
  assert.equal(g.belts[0].speed, 2)
  assert.equal(g.belts[0].path.at(-1), 12)
  assert.equal(g.belts[1].path[0], 12)
  assert.deepEqual(
    g.belts.flatMap((e) => e.items.map((i) => i.id)),
    [0, 0, 2],
  )
  for (let i = 0; i < 1400 && !done(g); i++) tick(g)
  assert.ok(done(g))
})

test('relocation is atomic for blocked, over-budget or overloaded routes', () => {
  const g = start(levels[0])
  assert.ok(connect(g, 2, 42))
  g.l.budget = 4
  let before = structuredClone(g)
  assert.equal(relocate(g, 2, 0), 'budget')
  assert.deepEqual(g, before)
  g.l.budget = 0
  g.l.blocks = [1, 10]
  before = structuredClone(g)
  assert.equal(relocate(g, 2, 0), 'blocked')
  assert.deepEqual(g, before)
  g.belts[0].items = [
    { id: 0, d: 3.8 },
    { id: 0, d: 2.9 },
    { id: 0, d: 2 },
  ]
  before = structuredClone(g)
  assert.equal(relocate(g, 2, 31), 'moved')
  const items = g.belts[0].items
  assert.ok(items[0].d <= 2)
  assert.ok(items[2].d >= 0 && items[0].d - items[1].d + 1e-8 >= balance.gap)
  assert.equal(relocate(before, 42, 3), 'full')
  assert.equal(before.nodes[1].pos, 42)
  assert.equal(before.belts[0].items.length, 3)
})

test('merging two compatible producers keeps their inventories and attached routes', () => {
  const g = start(levels[0])
  g.nodes.push(station(4, 0))
  assert.ok(connect(g, 2, 42) && connect(g, 4, 42))
  at(g, 2)!.out.push(0)
  at(g, 4)!.out.push(0)
  assert.equal(relocate(g, 4, 2), 'merged')
  assert.equal(at(g, 2)!.rank, 1)
  assert.deepEqual(at(g, 2)!.out, [0, 0])
  assert.equal(g.belts.length, 2)
  assert.ok(g.belts.every((e) => e.path[0] === 2))
})
