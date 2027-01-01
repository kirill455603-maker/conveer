import { at, route, type Game } from './sim'
import type { View } from './view'

export function controls(
  v: View,
  state: () => { g: Game; tool: string; paused: boolean },
  action: (a: number, z: number, drag: boolean) => void,
) {
  const pts = new Map<number, number[]>(),
    el = v.el
  let a = -1,
    start = [0, 0],
    drag = false,
    pinch = false,
    pan = false,
    origin: Game | null = null,
    lastCell = -1
  const fingers = () => {
    const [p, q] = Array.from(pts.values())
    return { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, d: Math.hypot(p[0] - q[0], p[1] - q[1]) }
  }
  el.onwheel = (e) => {
    if (!state().paused) {
      e.preventDefault()
      v.magnify(Math.exp(-e.deltaY * 0.001), e.clientX, e.clientY)
    }
  }
  const clean = () => {
    v.preview = []
    v.focus = -1
    if (state().tool !== 'target') v.linking = -1
  }
  el.onpointerdown = (e) => {
    const { g, tool, paused } = state()
    if (paused) return
    el.setPointerCapture(e.pointerId)
    const p = [e.clientX, e.clientY]
    pts.set(e.pointerId, p)
    if (pts.size > 1) {
      pinch = true
      clean()
      return
    }
    origin = g
    lastCell = -1
    start = p
    drag = false
    pinch = false
    a = v.hit(g, p[0], p[1], tool === 'build' || tool === 'via')
    pan = !at(g, a) || !['belt', 'move'].includes(tool)
    v.focus = a
    if (tool === 'belt' && !pan) v.linking = a
  }
  el.onpointermove = (e) => {
    const prev = pts.get(e.pointerId)
    if (!prev) return
    const before = pts.size === 2 ? fingers() : null
    const x = e.clientX,
      y = e.clientY
    pts.set(e.pointerId, [x, y])
    if (state().paused) return
    if (pinch) {
      if (before && before.d > 4) {
        const after = fingers()
        v.magnify(after.d / before.d, before.x, before.y)
        v.dx += after.x - before.x
        v.dy += after.y - before.y
      }
      return
    }
    drag ||= Math.hypot(x - start[0], y - start[1]) > 7
    if (!drag) return
    if (pan) {
      v.focus = -1
      v.dx += x - prev[0]
      v.dy += y - prev[1]
      return
    }
    const { g, tool } = state()
    if (tool === 'belt') {
      const z = v.hit(g, x, y)
      if (z !== lastCell) {
        lastCell = z
        v.preview = z < 0 ? [] : route(g, a, z)
      }
    }
  }
  el.onpointercancel = (e) => {
    pts.delete(e.pointerId)
    clean()
  }
  el.onpointerup = (e) => {
    if (!pts.delete(e.pointerId)) return
    clean()
    const { g, tool, paused } = state()
    if (pinch || paused || origin !== g || (pan && drag)) return
    const z = v.hit(g, e.clientX, e.clientY, tool === 'build' || (drag && tool === 'move'))
    action(a, z, drag)
  }
}
