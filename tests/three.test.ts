import test from 'node:test'
import assert from 'node:assert/strict'
import { BoardCamera } from '../src/camera'
import { cell, expand } from '../src/grid'
import { levels, recipes, ship, level, mastery } from '../src/config'
import { at, rotate, plan, connect, tick, start, surge, done, used, checkLink } from '../src/sim'
import { create, goals, score } from '../src/modes'
import { profile, decode } from '../src/services'

test('ground picking stays aligned over a full orbit, tilt and map growth', () => {
  const v = new BoardCamera()
  v.width = 393
  v.top = 200
  v.bottom = 640
  for (const n of [5, 9, 11, 21]) {
    v.overview(n)
    for (let step = 0; step < 24; step++) {
      v.change(step === 0 ? 1.5 : 1, Math.PI / 12, step < 12 ? 0.08 : -0.08)
      v.pan(3, -2)
      for (let x = 0; x < n; x++)
        for (let z = 0; z < n; z++) {
          const p = cell(x, z, n),
            [a, b] = v.screen(p)
          assert.equal(v.tile(a, b), p)
        }
    }
  }
})
test('two-finger zoom and twist keep the ground point under the fingers', () => {
  const v = new BoardCamera()
  v.width = 390
  v.top = 170
  v.bottom = 610
  const [x, y] = v.ground(241, 346)
  v.change(1.72, 0.87, 0.16, 241, 346)
  const [u, w] = v.project(x, y)
  assert.ok(Math.abs(u - 241) < 1e-6 && Math.abs(w - 346) < 1e-6)
  v.flat = true
  v.overview(21)
  v.change(0.0001, 4, 4)
  assert.equal(v.angle, 0)
  assert.equal(v.zoom, 0.64)
})
test('the chosen bend is honoured and invalid or over-budget plans change nothing', () => {
  const g = start(levels[0])
  const path = plan(g, 2, 42, 23)
  assert.equal(path.length, 7)
  assert.equal(new Set(path).size, path.length)
  assert.ok(path.includes(23))
  g.l.budget = 5
  const before = structuredClone(g)
  assert.equal(checkLink(g, 2, 42, 23).error, 'budget')
  assert.ok(!connect(g, 2, 42, 23))
  assert.deepEqual(g, before)
  g.l.budget = 6
  g.l.blocks = [23]
  assert.ok(!connect(g, 2, 42, 23))
  g.l.blocks = []
  assert.ok(connect(g, 2, 42, 23))
  assert.deepEqual(g.belts[0].path, path)
})
test('rotation prioritises an equal-length port without deleting active lines or cargo', () => {
  const g = start(
    level(
      'test',
      5,
      [
        [22, 0],
        [0, ship],
      ],
      { 0: 1 },
    ),
  )
  rotate(g, 22)
  rotate(g, 22)
  assert.equal(plan(g, 22, 0)[1], 21)
  assert.ok(connect(g, 22, 0))
  for (let i = 0; i < 78; i++) tick(g)
  const before = structuredClone(g.belts)
  assert.equal(before[0].items.length, 1)
  rotate(g, 22)
  assert.deepEqual(g.belts, before)
  expand(g)
  assert.equal(at(g, 33)!.facing, 3)
  rotate(g, 33)
  assert.equal(at(g, 33)!.facing, 0)
})
test('v1.1 factory and sandbox saves acquire camera-era fields without resetting progress', () => {
  const p = profile()
  p.run = create('campaign', 0)
  p.sandbox = create('free', 0).g
  p.stars = [3, 2]
  const raw = JSON.stringify(p, (key, value) =>
    ['facing', 'charge', 'surge', 'records'].includes(key) ? undefined : value,
  )
  const restored = decode(raw)!
  assert.deepEqual(restored, p)
})
test('surge is time-limited, cannot stack and does not speed up the order clock', () => {
  const g = start(levels[0])
  assert.ok(!surge(g))
  connect(g, 2, 42)
  const slow = structuredClone(g)
  assert.ok(surge(g))
  assert.ok(!surge(g))
  for (let i = 0; i < 128; i++) {
    tick(g)
    tick(slow)
  }
  assert.equal(g.surge, 0)
  assert.ok(g.total > slow.total)
  assert.equal(g.elapsed, slow.elapsed)
  assert.ok(!surge(g))
  for (let i = 0; i < 490; i++) tick(g)
  assert.ok(surge(g))
})
test('all 20 mastery goals can be achieved by legal production chains', () => {
  assert.equal(mastery.length, levels.length)
  for (const idx of levels.keys()) {
    const r = create('campaign', idx),
      g = r.g
    for (const m of g.nodes) {
      const inputs = m.id === ship ? Object.keys(g.l.orders).map(Number) : recipes[m.id].needs
      for (const id of inputs) assert.ok(connect(g, g.nodes.find((n) => n.id === id)!.pos, m.pos))
    }
    for (let t = 0; t < 6000 && !done(g); t++) {
      if (g.charge >= 1) surge(g)
      tick(g)
    }
    assert.ok(done(g))
    assert.equal(score(r), 3, JSON.stringify([idx, goals(r), g.elapsed, used(g)]))
  }
})
