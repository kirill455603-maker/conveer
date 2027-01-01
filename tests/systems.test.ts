import test from 'node:test'
import assert from 'node:assert/strict'
import { balance, levels, recipes, products } from '../src/config'
import { start, connect, reroute, tick, failed, capacity, done, route } from '../src/sim'
import {
  AnalyticsService,
  profile,
  decode,
  EconomyService,
  AdService,
  PurchaseService,
  RemoteConfigService,
} from '../src/services'
import { create, nextWave, applyBonus } from '../src/modes'
test('all recipes are acyclic and have obtainable inputs', () => {
  assert.ok(products.length >= 30)
  const walk = (id: number, visited: number[]) => {
    assert.ok(products[id] && !visited.includes(id))
    for (const x of recipes[id].needs) walk(x, [...visited, id])
  }
  products.forEach((_, i) => walk(i, []))
})
test('restoring cargo between stations preserves production', () => {
  const p = profile()
  p.run = create('campaign', 1)
  const g = p.run.g
  assert.ok(connect(g, 3, 23) && connect(g, 23, 21))
  for (let i = 0; i < 80; i++) tick(g)
  const restored = decode(JSON.stringify(p))!.run!.g
  assert.equal(restored.belts[0].items.length, 1)
  for (let i = 0; i < 700; i++) {
    tick(restored)
    tick(g)
  }
  assert.ok(done(restored))
  assert.deepEqual(restored, g)
  assert.equal(decode('{'), null)
  assert.equal(decode('{}'), null)
})
test('blocked output, finite spacing, relief and loss', () => {
  const g = start(levels[0])
  connect(g, 2, 42)
  g.nodes[1].off = true
  for (let i = 0; i < 900; i++) tick(g, true)
  assert.equal(g.nodes[0].out.length, capacity(g, g.nodes[0]))
  assert.ok(g.crisis > 0 && !failed(g))
  const items = g.belts[0].items
  assert.ok(items.every((it, i) => !i || items[i - 1].d - it.d >= balance.gap - 0.00001))
  const blocked = structuredClone(g)
  g.nodes[1].off = false
  for (let i = 0; i < 650; i++) {
    tick(g, true)
    tick(blocked, true)
  }
  assert.ok(failed(blocked) && done(g) && !g.crisis)
})
test('multiple deliveries, choices, reset and timeout', () => {
  const r = create('endless', 0)
  nextWave(r)
  assert.equal(r.g.nodes.length, 3)
  nextWave(r)
  assert.equal(new Set(r.bonus).size, 3)
  applyBonus(r.g, 0)
  assert.ok(r.g.speed > 1)
  r.g.started = true
  r.g.elapsed = r.g.l.limit
  assert.ok(failed(r.g))
  assert.ok(!failed(create('endless', 0).g))
})
test('paths stay in bounds and avoid terrain', () => {
  const g = start(levels[4])
  const path = route(g, 21, 24)
  assert.ok(path.length > 4 && path.every((p) => !g.l.blocks.includes(p)))
  assert.equal(connect(g, 1, 24), false)
})
test('income caps; coins never overdraw', () => {
  const p = profile(),
    analytics = new AnalyticsService()
  analytics.emit = () => {}
  const e = new EconomyService(p, analytics)
  assert.equal(e.upgrade(), false)
  e.change(100, 0, 'test')
  assert.ok(e.upgrade())
  assert.equal(p.coins, 20)
  e.accrue(p.time + 86400000)
  assert.equal(p.income, balance.offline * balance.income)
  assert.equal(e.change(-21, 1, 'test'), false)
  assert.equal(p.gems, 0)
})
test('test providers fail closed outside test modes', async () => {
  for (const mode of ['Disabled', 'Production', 'Testing', 'Development'] as const) {
    const c = new RemoteConfigService(mode)
    assert.equal(await new AdService(c).reward('hint'), c.test)
    assert.equal(await new PurchaseService(c).buy('coins'), c.test)
  }
})
test('reroute through a waypoint retains active cargo and undoable topology', () => {
  const g = start(levels[0])
  connect(g, 2, 42)
  for (let i = 0; i < 80; i++) tick(g)
  assert.ok(reroute(g, 0, 20))
  assert.ok(g.belts[0].path.includes(20))
  assert.equal(g.belts[0].items.length, 1)
  assert.equal(reroute(g, 0, 42), false)
  for (let i = 0; i < 500; i++) tick(g)
  assert.ok(done(g))
})
test('a sandbox with all buildings removed still saves the profile', () => {
  const p = profile()
  p.sandbox = create('free', 0).g
  p.sandbox.nodes = []
  assert.deepEqual(decode(JSON.stringify(p)), p)
})

test('three successive rush orders run on a rebuilt network', () => {
  const r = create('endless', 0)
  const g = r.g
  for (const required of [0, 1, 2]) {
    for (const node of g.nodes) if (node.id < 3) node.pos = [12, 15, 42][node.id]
    assert.ok(required in g.l.orders)
    g.belts = []
    const dock = g.nodes.find((m) => m.id === 34)!
    const producer = g.nodes.find((m) => m.id === required)!
    for (const node of g.nodes)
      node.off = node !== dock && node !== producer && !(required === 2 && node.id === 0)
    if (required === 2) {
      const mine = g.nodes.find((m) => m.id === 0)!
      assert.ok(connect(g, mine.pos, producer.pos))
    }
    assert.ok(connect(g, producer.pos, dock.pos))
    while (!failed(g) && !done(g) && g.started) tick(g, true)
    assert.ok(done(g))
    nextWave(r)
    if (r.bonus.length) {
      applyBonus(g, 2)
      r.bonus = []
    }
  }
  assert.equal(r.wave, 3)
})
