import type { Page } from '@playwright/test'
import { BoardCamera } from '../src/camera'

export async function camera(page: Page, n: number) {
  const v = new BoardCamera()
  v.overview(n)
  v.width = page.viewportSize()!.width
  const top = (await page.locator('.top').boundingBox())!
  v.top = top.y + top.height
  v.bottom =
    (await page.locator('.map-tools').boundingBox())!.y - (page.viewportSize()!.height <= 720 ? 78 : 46)
  v.flat = !(await page.locator('[data-act=orbit]').count())
  return v
}
export async function spot(p: Page, pos: number, n: number, h = 0.56): Promise<[number, number]> {
  const [x, y] = (await camera(p, n)).screen(pos, n, h)
  return [Math.round(x), Math.round(y)]
}
