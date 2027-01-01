import { at, checkLink, relocate, type Game } from './sim'
import { ship } from './config'
import type { View } from './view'

export const moveError = {
  occupied: 'Нужна свободная клетка или такой же станок',
  budget: 'Не хватит лент · выбери место ближе',
  blocked: 'Путь занят · выбери другое место',
  full: 'Дай ленте разгрузиться',
}
export function controls(
  v: View,
  state: () => { g: Game; tool: string; paused: boolean },
  action: (a: number, z: number, drag: boolean) => void,
  cancel: () => void,
  suggest: () => void,
) {
  const el = v.el,
    pts = new Map<number, number[]>()
  let start = [0, 0],
    from = -1,
    drag = false,
    multi = false,
    mode = '',
    last = -1,
    toolAtStart = ''
  let origin: Game | null = null
  const fingers = () => {
    const [p, q] = Array.from(pts.values())
    return {
      x: (p[0] + q[0]) / 2,
      y: (p[1] + q[1]) / 2,
      d: Math.hypot(p[0] - q[0], p[1] - q[1]),
      a: Math.atan2(p[1] - q[1], p[0] - q[0]),
    }
  }
  function clean() {
    v.clearPreview()
    if (state().tool !== 'target') v.linking = -1
    else suggest()
    if (state().tool !== 'moveTo') v.moving = -1
  }
  function abort() {
    pts.clear()
    origin = null
    clean()
  }
  el.oncontextmenu = (e) => e.preventDefault()
  el.onwheel = (e) => {
    if (state().paused) return
    e.preventDefault()
    v.change(Math.exp(-e.deltaY * 0.0015), 0, 0, e.clientX, e.clientY)
  }
  window.addEventListener('blur', abort)
  window.addEventListener('keydown', (e) => {
    if (state().paused || e.metaKey || e.altKey || e.ctrlKey) return
    const key = e.key.toLowerCase()
    if (key === 'escape') {
      abort()
      cancel()
      return
    }
    if (key === 'q' || key === 'e') v.change(1, key === 'q' ? -0.16 : 0.16)
    else if (key === '+' || key === '-') v.change(key === '+' ? 1.15 : 1 / 1.15)
    else if (key === 'arrowleft' || key === 'arrowright') v.pan(key === 'arrowleft' ? 32 : -32, 0)
    else if (key === 'arrowup' || key === 'arrowdown') v.pan(0, key === 'arrowup' ? 32 : -32)
    else if (key === 'home') v.overview(state().g.l.n)
    else return
    e.preventDefault()
  })
  el.onpointerdown = (e) => {
    const { g, tool, paused } = state()
    if (paused) return
    el.setPointerCapture(e.pointerId)
    start = [e.clientX, e.clientY]
    pts.set(e.pointerId, start)
    if (pts.size > 1) {
      multi = true
      clean()
      return
    }
    drag = multi = false
    origin = g
    last = -1
    toolAtStart = tool
    from = v.hit(g, start[0], start[1], ['build', 'via', 'moveTo', 'remove'].includes(tool), v.linking)
    const m = at(g, from)
    mode =
      e.button === 2 || tool === 'orbit'
        ? 'orbit'
        : e.button === 1 || e.shiftKey || !m
          ? 'pan'
          : tool === 'belt' && m.id !== ship
            ? 'link'
            : tool === 'move'
              ? 'move'
              : 'pan'
    if (tool !== 'target') v.clearPreview()
    if (mode === 'link') v.linking = from
    if (mode === 'move') v.moving = from
  }
  el.onpointermove = (e) => {
    const prev = pts.get(e.pointerId)
    if (!prev) return
    const before = pts.size === 2 ? fingers() : null,
      x = e.clientX,
      y = e.clientY
    pts.set(e.pointerId, [x, y])
    const { g, tool, paused } = state()
    if (paused || origin !== g || tool !== toolAtStart) return abort()
    if (multi) {
      if (before) {
        const after = fingers()
        if (before.d > 12 && after.d > 12) {
          const da = after.a - before.a
          v.change(after.d / before.d, Math.atan2(Math.sin(da), Math.cos(da)), 0, before.x, before.y)
        }
        v.pan(after.x - before.x, after.y - before.y)
      }
      return
    }
    drag ||= Math.hypot(x - start[0], y - start[1]) > 7
    if (!drag) return
    if (mode === 'pan') return v.pan(x - prev[0], y - prev[1])
    if (mode === 'orbit') {
      if (v.flat) v.pan(x - prev[0], y - prev[1])
      else v.change(1, (x - prev[0]) * 0.011, (prev[1] - y) * 0.008)
      return
    }
    const z = v.hit(g, x, y, mode === 'move', mode === 'link' ? from : -1)
    if (last === z) return
    last = z
    v.clearPreview()
    if (z < 0 || z === from) return
    v.ghost = z
    if (mode === 'move') {
      const copy = structuredClone(g)
      const result = relocate(copy, from, z)
      v.invalid = result !== 'moved' && result !== 'merged'
      v.message =
        result === 'moved' ? 'Перенести сюда' : result === 'merged' ? 'Объединить' : moveError[result]
      if (!v.invalid) v.preview = copy.belts.find((b) => b.path.includes(z))?.path ?? []
    } else {
      const { path, cost, error } = checkLink(g, from, z)
      v.preview = path
      v.invalid = !!error && error !== 'target'
      v.message =
        error === 'budget'
          ? 'Не хватит лент'
          : error === 'goods'
            ? 'Не подходит сырьё'
            : !path.length
              ? 'Нет пути'
              : error === 'target'
                ? 'Веди к получателю'
                : 'Длина ленты · ' + cost
    }
  }
  el.onpointercancel = abort
  el.onlostpointercapture = (e) => {
    if (pts.has(e.pointerId)) abort()
  }
  el.onpointerup = (e) => {
    if (!pts.delete(e.pointerId)) return
    clean()
    const { g, tool, paused } = state()
    if (
      multi ||
      paused ||
      origin !== g ||
      tool !== toolAtStart ||
      mode === 'orbit' ||
      (mode === 'pan' && drag) ||
      e.button !== 0
    )
      return
    const z = drag ? v.hit(g, e.clientX, e.clientY, mode === 'move', mode === 'link' ? from : -1) : from
    if (drag && (z === from || z < 0)) return
    action(from, z, drag)
  }
}
