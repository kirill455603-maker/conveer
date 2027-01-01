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
  await p.addInitScript((s) => {
    localStorage.factory ||= s
  }, JSON.stringify(seed))
  await p.goto('/')
  await expect(button(p, 'projection')).toContainText('Изометрия')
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
  await button(p, 'projection').tap()
  await expect(button(p, 'projection')).toHaveText('Изометрия')
  await capture(p, 'map-tutorial')
  await p.touchscreen.tap(58, 394)
  await button(p, 'link').tap()
  await expect(p.locator('.guide')).toContainText('получателя')
  await capture(p, 'map-link')
  await button(p, 'zoom').tap()
  await p.mouse.move(186, 394)
  await p.mouse.down()
  await p.mouse.move(98, 394, { steps: 4 })
  await p.mouse.up()
  await p.touchscreen.tap(294, 394)
  await expect.poll(async () => (await read(p)).run!.g.belts.length).toBe(1)
  await button(p, 'expand').tap()
  const g = (await read(p)).run!.g
  expect(g.l.n).toBe(7)
  expect(g.belts[0].path).toEqual([13, 23, 33, 43, 53])
  await button(p, 'undo').tap()
  expect((await read(p)).run!.g.belts[0].path).toEqual([2, 12, 22, 32, 42])
  await p.reload()
  await expect(button(p, 'projection')).toHaveText('Изометрия')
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
  await button(p, 'projection').tap()
  await p.reload()
  await expect(button(p, 'projection')).toHaveText('Сверху')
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
  const top = (await p.locator('.top').boundingBox())!
  const bottom = (await p.locator('.map-tools').boundingBox())!
  await p.touchscreen.tap(362, Math.round((top.y + top.height + bottom.y - 46) / 2))
  await p.reload()
  await expect(p.locator('.level')).toHaveText('Фабрика')
  expect((await read(p)).sandbox!.nodes.at(-1)).toMatchObject({ pos: cell(10, 5, 11), id: 2 })
})
