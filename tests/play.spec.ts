import { test, expect, type Page } from '@playwright/test'
import { profile } from '../src/services'
import { create } from '../src/modes'
import { connect, capacity } from '../src/sim'
const click = (p: Page, act: string) => p.locator('[data-act="' + act + '"]').tap()
async function shot(p: Page, name: string) {
  if (process.env.CAPTURE) {
    await p.waitForTimeout(650)
    await p.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' })
  }
}
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (err) => {
    throw err
  })
})
test('first gesture, conveyor, undo, recovery, win, city and sandbox', async ({
  page: p,
  browserName,
}) => {
  await p.goto('/')
  await expect(p.locator('#hand')).toBeVisible()
  await shot(p, 'tutorial')
  const drag = async () => {
    if (browserName === 'chromium') {
      const cd = await p.context().newCDPSession(p)
      for (const [type, x, y] of [
        ['touchStart', 121, 360],
        ['touchMove', 190, 420],
        ['touchMove', 266, 460],
        ['touchEnd', 266, 460],
      ] as const)
        await cd.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
        })
      await cd.detach()
    } else {
      await p.mouse.move(121, 360)
      await p.mouse.down()
      await p.mouse.move(266, 460, { steps: 5 })
      await p.mouse.up()
    }
    await expect(p.locator('#hand')).toHaveCount(0)
  }
  await drag()
  await click(p, 'undo')
  await expect(p.locator('#hand')).toBeVisible()
  await drag()
  await p.reload()
  await expect(p.locator('.goal')).toBeVisible()
  await expect(p.locator('#hand')).toHaveCount(0)
  await click(p, 'speed')
  await click(p, 'speed')
  await p.waitForTimeout(1100)
  await shot(p, 'production')
  await expect(p.locator('h2')).toHaveText('Заказ выполнен!', { timeout: 40000 })
  await shot(p, 'victory')
  await click(p, 'city')
  await click(p, 'upgrade')
  await expect(p.locator('.level')).toHaveText('Город · 1')
  await shot(p, 'city')
  await p.reload()
  await click(p, 'city')
  await expect(p.locator('.level')).toHaveText('Город · 1')
  await click(p, 'home')
  await shot(p, 'home')
  await click(p, 'play')
  await expect(p.locator('.level')).toContainText('Уровень 2')
  await shot(p, 'second')
  await click(p, 'pause')
  await click(p, 'home')
  await click(p, 'free')
  await click(p, 'build')
  await click(p, 'place2')
  await p.touchscreen.tap(196, 430)
  await p.reload()
  await expect(p.locator('.level')).toHaveText('Фабрика')
  expect(await p.evaluate(() => JSON.parse(localStorage.factory).sandbox.nodes.length)).toBe(4)
})
test('overload, defeat and replay on compact screen', async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 640 })
  const data = profile(),
    r = create('endless', 0),
    g = r.g
  connect(g, g.nodes[0].pos, 66)
  g.nodes[1].off = true
  g.belts[0].items = Array.from(
    { length: Math.floor((g.belts[0].path.length - 1) / 0.86) + 1 },
    (_, i) => ({ id: 0, d: g.belts[0].path.length - 1 - i * 0.86 }),
  )
  g.nodes[0].out = Array(capacity(g, g.nodes[0])).fill(0)
  g.crisis = 18
  data.run = r
  await p.addInitScript((s) => (localStorage.factory = s), JSON.stringify(data))
  await p.goto('/')
  await expect(p.locator('h2')).toHaveText('Переполнение')
  await shot(p, 'loss')
  await click(p, 'restart')
  await expect(p.locator('.level')).toHaveText('Заказ 1')
  await click(p, 'pause')
  await click(p, 'home')
  await click(p, 'endless')
  await click(p, 'survive')
  await shot(p, 'overload')
  await click(p, 'pause')
  await click(p, 'home')
  await click(p, 'daily')
  await expect(p.locator('.level')).toHaveText('Задача дня')
  await shot(p, 'daily')
})
test('factory chains on levels 2–5', async ({ page: p }) => {
  test.setTimeout(180000)
  await p.addInitScript(() => {
    if (sessionStorage.fixture) localStorage.factory = sessionStorage.fixture
  })
  await p.goto('/')
  for (let idx = 1; idx < 5; idx++) {
    const data = profile(),
      r = create('campaign', idx)
    data.run = r
    await p.evaluate((s) => {
      sessionStorage.fixture = s
    }, JSON.stringify(data))
    await p.reload()
    await expect(p.locator('.level')).toContainText('Уровень ' + (idx + 1))
    const n = r.g.l.n,
      scale = 393 / (n * 120 + 68)
    function point(pos: number): [number, number] {
      const x = Math.floor(pos / 10),
        y = pos % 10
      return [196.5 + (x - y) * 60 * scale, 852 * 0.507 + ((x + y - n + 1) * 37 - 25) * scale]
    }
    for (let i = 1; i < r.g.nodes.length; i++) {
      await p.mouse.move(...point(r.g.nodes[i - 1].pos))
      await p.mouse.down()
      await p.mouse.move(...point(r.g.nodes[i].pos), { steps: 3 })
      await p.mouse.up()
      expect(await p.evaluate(() => JSON.parse(localStorage.factory).run.g.belts.length)).toBe(i)
    }
    await click(p, 'speed')
    await click(p, 'speed')
    await shot(p, 'factory' + (idx + 1))
    await expect(p.locator('h2')).toHaveText('Заказ выполнен!', { timeout: 40000 })
  }
})
test('city cap, gifts, cosmetic and settings on wide phone', async ({ page: p }) => {
  await p.setViewportSize({ width: 430, height: 932 })
  const seed = profile()
  seed.city = 49
  seed.coins = 1200
  seed.time -= 86400000
  await p.addInitScript((s) => (localStorage.factory = s), JSON.stringify(seed))
  await p.goto('/')
  await click(p, 'city')
  await click(p, 'collect')
  await click(p, 'upgrade')
  await expect(p.locator('.level')).toHaveText('Город · 50')
  await shot(p, 'empire')
  await click(p, 'home')
  await click(p, 'gifts')
  await click(p, 'claim')
  await expect(p.getByText('Награда получена')).toBeVisible()
  await click(p, 'home')
  await click(p, 'shop')
  await click(p, 'skin1')
  await expect(p.locator('[data-act=skin1]')).toContainText('✓')
  await click(p, 'home')
  await click(p, 'settings')
  await click(p, 'mute')
  await expect(p.locator('#music')).toHaveValue('0')
  await click(p, 'home')
  await click(p, 'collection')
  await shot(p, 'collection')
  await click(p, 'home')
  await click(p, 'campaign')
  await expect(p.locator('[data-act=level0]')).toBeVisible()
})
