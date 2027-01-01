import { camera, spot } from './board'
import { test, expect, type Page } from '@playwright/test'
import { create } from '../src/modes'
import { profile, type Profile } from '../src/services'
import { cell } from '../src/grid'

function button(p: Page, action: string) {
  return p.locator('[data-act="' + action + '"]')
}
async function load(p: Page, mode: 'free' | 'campaign', idx = 0) {
  const seed = profile()
  seed.run = create(mode, idx)
  seed.overhead = true
  await p.addInitScript((s) => {
    localStorage.factory ||= s
  }, JSON.stringify(seed))
  await p.goto('/')
  await expect(button(p, 'expand')).toBeVisible()
}
const read = (p: Page): Promise<Profile> => p.evaluate(() => JSON.parse(localStorage.factory))
async function capture(p: Page, name: string) {
  if (process.env.CAPTURE) {
    await p.waitForTimeout(500)
    await p.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' })
  }
}
test.beforeEach(({ page }) => {
  page.on('pageerror', (err) => {
    throw err
  })
})

test('switch view, pan after choosing the sender and connect by tapping a remote receiver', async ({
  page: p,
}) => {
  await p.goto('/')
  const webgl = await button(p, 'orbit').count()
  if (webgl) await button(p, 'projection').tap()
  await capture(p, 'map-tutorial')
  const view = await camera(p, 5)
  await p.touchscreen.tap(...(await spot(p, 2, 5)))
  await expect(p.locator('.guide')).toContainText('получателя')
  await capture(p, 'map-link')
  await button(p, 'zoom').tap()
  await p.mouse.move(186, 394)
  await p.mouse.down()
  await p.mouse.move(98, 394, { steps: 4 })
  await p.mouse.up()
  view.change(1.35)
  view.pan(-88, 0)
  const [x, y] = view.screen(42)
  await p.touchscreen.tap(x, y)
  await expect.poll(async () => (await read(p)).run!.g.belts.length).toBe(1)
  await button(p, 'expand').tap()
  const g = (await read(p)).run!.g
  expect(g.l.n).toBe(7)
  expect(g.belts[0].path).toEqual([13, 23, 33, 43, 53])
  await button(p, 'undo').tap()
  expect((await read(p)).run!.g.belts[0].path).toEqual([2, 12, 22, 32, 42])
  await p.reload()
  if (webgl) await expect(button(p, 'projection')).toHaveText('3D')
})

test('dense level opens overhead, shows the entire expanded board on a narrow phone and remembers manual view', async ({
  page: p,
}) => {
  await load(p, 'campaign', 19)
  await capture(p, 'map-dense')
  await p.setViewportSize({ width: 320, height: 640 })
  await button(p, 'expand').tap()
  await button(p, 'expand').tap()
  await expect(button(p, 'expand')).toHaveText('12×12 +')
  await expect(p.locator('#toast')).toBeEmpty()
  for (const b of await p.locator('.map-tools button').all())
    await expect(b).toBeInViewport({ ratio: 1 })
  await capture(p, 'map-expanded')
  const webgl = await button(p, 'projection').count()
  if (webgl) await button(p, 'projection').tap()
  await p.reload()
  if (webgl) await expect(button(p, 'projection')).toHaveText('Сверху')
  expect((await read(p)).run!.g.l.n).toBe(12)
})

test('touch construction on new land survives camera gestures and restore', async ({ page: p }) => {
  await load(p, 'free')
  await button(p, 'expand').tap()
  await button(p, 'build').tap()
  await button(p, 'place2').tap()
  await p.mouse.move(100, 300)
  await p.mouse.down()
  await p.mouse.move(200, 340, { steps: 5 })
  await p.mouse.up()
  expect((await read(p)).sandbox!.nodes.length).toBe(3)
  await button(p, 'center').tap()
  await p.touchscreen.tap(...(await spot(p, cell(10, 5, 11), 11)))
  await p.reload()
  await expect(p.locator('.level')).toHaveText('Фабрика')
  expect((await read(p)).sandbox!.nodes.at(-1)).toMatchObject({ pos: cell(10, 5, 11), id: 2 })
})

test('orbit, rotate a machine, insert waypoint, undo, move and resume', async ({
  page: p,
  browserName,
}) => {
  await p.goto('/')
  await expect(button(p, 'move')).toBeVisible()
  const view = await camera(p, 5)
  if (browserName === 'chromium') expect(view.flat).toBe(false)
  if (!view.flat) {
    await button(p, 'orbit').tap()
    await button(p, 'left').tap()
    view.change(1, -Math.PI / 4)
    await capture(p, 'orbit')
    await button(p, 'cancel').tap()
  }
  const touch = async (pos: number, h = 0.56) => {
    const [x, y] = view.screen(pos, 5, h)
    await p.touchscreen.tap(x, y)
  }
  await touch(2)
  await expect(button(p, 'turn')).toBeVisible()
  await button(p, 'turn').tap()
  expect((await read(p)).run!.g.nodes[0].facing).toBe(1)
  await touch(23, 0)
  await expect(p.locator('.guide')).toContainText('обход отмечен')
  await capture(p, 'waypoint')
  await touch(42)
  expect((await read(p)).run!.g.belts[0].path).toContain(23)
  await button(p, 'surge').tap()
  await expect(button(p, 'surge')).toBeDisabled()
  await button(p, 'undo').tap()
  await button(p, 'move').tap()
  await touch(2)
  await touch(22, 0)
  await p.reload()
  await expect(button(p, 'move')).toBeVisible()
  expect((await read(p)).run!.g.nodes[0]).toMatchObject({ pos: 22, facing: 1 })
  expect((await read(p)).run!.g.belts.length).toBe(0)
})

test('two fingers interrupt a belt without placing it, then a tap connects across the rotated board', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Uses Chromium touch dispatch for two simultaneous pointers')
  await p.goto('/')
  await expect(button(p, 'orbit')).toBeVisible()
  const v = await camera(p, 5)
  const [x, y] = await spot(p, 2, 5)
  const c = await p.context().newCDPSession(p)
  const a = { x, y, id: 1 },
    b = { x: x + 132, y, id: 2 }
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] })
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a, b] })
  const moved = { x: b.x, y: b.y + 75, id: 2 }
  await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [a, moved] })
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await c.detach()
  expect((await read(p)).run!.g.belts).toHaveLength(0)
  await expect(p.locator('#hand')).toBeVisible()
  v.change(Math.hypot(132, 75) / 132, Math.atan2(75, 132), 0, x + 66, y)
  v.pan(0, 37.5)
  for (const pos of [2, 42]) {
    const [u, w] = v.screen(pos, 5, 0.56)
    await p.touchscreen.tap(u, w)
  }
  await expect(p.locator('#hand')).toHaveCount(0)
  expect((await read(p)).run!.g.belts).toHaveLength(1)
})
