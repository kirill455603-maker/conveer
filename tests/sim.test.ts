import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, recipes, daily } from '../src/config'
import { start, connect, tick, done, failed } from '../src/sim'
for (const l of [
  ...levels,
  ...Array.from({ length: 30 }, (_, i) => daily(new Date(2026, 1, i + 1).toISOString())),
])
  test(l.title, () => {
    const g = start(l)
    for (const n of g.nodes) {
      for (const id of recipes[n.id].needs)
        assert.ok(connect(g, g.nodes.find((m) => m.id === id)!.pos, n.pos), String(n.id))
    }
    for (const i in l.orders)
      assert.ok(connect(g, g.nodes.find((n) => n.id === +i)!.pos, g.nodes.at(-1)!.pos))
    for (let i = 0; i < 9000 && !done(g) && !failed(g); i++) tick(g)
    assert.ok(done(g), JSON.stringify(g.sent))
  })
