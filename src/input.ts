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
    pan = false
  const distance = () => {
    const [p, q] = Array.from(pts.values())
    return Math.hypot(p[0] - q[0], p[1] - q[1])
  }
  const zoom = (s: number) => (v.zoom = Math.min(3, Math.max(0.7, s)))
  el.onwheel = (e) => {
    if (!state().paused) zoom(v.zoom * Math.exp(-e.deltaY * 0.001))
  }
  el.onpointerdown = (e) => {
    const { g, tool, paused } = state()
    if (paused) return
    el.setPointerCapture(e.pointerId)
    const p = [e.clientX, e.clientY]
    pts.set(e.pointerId, p)
    if (pts.size > 1) {
      pinch = true
      v.preview = []
      v.focus = -1
      return
    }
    start = p
    drag = false
    pinch = false
    a = v.hit(g, p[0], p[1], tool === 'build' || tool === 'via')
    pan = tool === 'pan' || (tool === 'belt' && !at(g, a))
    v.focus = pan ? -1 : a
  }
  el.onpointermove = (e) => {
    const prev = pts.get(e.pointerId)
    if (!prev) return
    const d = pts.size === 2 ? distance() : 0
    const x = e.clientX,
      y = e.clientY
    pts.set(e.pointerId, [x, y])
    if (pinch) {
      if (d) zoom((v.zoom * distance()) / d)
      return
    }
    drag ||= Math.hypot(x - start[0], y - start[1]) > 7
    if (!drag) return
    if (pan) {
      v.dx += x - prev[0]
      v.dy += y - prev[1]
      return
    }
    const { g, tool } = state()
    if (tool === 'belt') {
      const z = v.hit(g, x, y)
      v.preview = z < 0 ? [] : route(g, a, z)
    }
  }
  el.onpointercancel = (e) => {
    pts.delete(e.pointerId)
    v.preview = []
    v.focus = -1
  }
  el.onpointerup = (e) => {
    if (!pts.delete(e.pointerId)) return
    v.preview = []
    v.focus = -1
    if (pinch || state().paused || (pan && drag)) return
    const z = v.hit(
      state().g,
      e.clientX,
      e.clientY,
      state().tool === 'build' || (drag && state().tool === 'move'),
    )
    action(a, z, drag)
  }
}
