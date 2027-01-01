import { lang } from './locale'
import './style.css'
import {
  Pause,
  Undo2,
  Hammer,
  Trash2,
  Move,
  RotateCcw,
  House,
  Coins,
  Pointer,
  Lightbulb,
  Factory,
  Target,
  ZoomIn,
  ZoomOut,
  Grid2X2,
  Layers,
  Maximize,
  Link2,
  Orbit,
  RotateCw,
  X,
  Info,
  Zap,
  Trophy,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide'
import {
  balance as b,
  economyRules as er,
  bonuses,
  levels,
  products,
  recipes,
  machines,
  ship,
} from './config'
import {
  at,
  compatible,
  receiver,
  route,
  connect,
  rotate,
  surge,
  plan,
  reroute,
  relocate,
  done,
  failed,
  start,
  tick,
  used,
  station,
  capacity,
  type Game,
} from './sim'
import { expand, maxSide, crowded } from './grid'
import { View } from './view'
import { controls, moveError } from './input'
import { btn, big, icon, img, meter, panel, stars, toast, ui } from './ui'
import { fx, audioState, sound } from './audio'
import { create, applyBonus, nextWave, space, score, hint, goals } from './modes'
import {
  today,
  week,
  unlocked,
  PlatformService,
  EconomyService,
  AnalyticsService,
  RemoteConfigService,
  AdService,
  PurchaseService,
  MonetizationService,
  type Mode,
  type Sku,
} from './services'
import { page, home, city, tasks, goHome, incomeButtons } from './meta'

const v = new View(),
  storage = new PlatformService(),
  saved = storage.load(),
  p = saved || profile()
import { profile } from './services'
const analytics = new AnalyticsService(),
  economy = new EconomyService(p, analytics)
const config = new RemoteConfigService(import.meta.env.VITE_MONETIZATION || 'Disabled')
const test = config.test,
  mon = new MonetizationService(new AdService(config), new PurchaseService(config), analytics)
Object.assign(sound, p.sound)
economy.accrue()
v.skin = p.skin
const demo = start(levels[1])
connect(demo, 3, 23)
connect(demo, 23, 21)
let r = p.run || create('campaign', unlocked(p)),
  g = r.g,
  screen = saved && !p.run ? 'home' : 'game'
let tool = 'belt',
  modal = '',
  speed = 1,
  selected = 0,
  place = 0,
  buildFacing = 0,
  finished = false,
  award = 0,
  session = Date.now(),
  stamp = '',
  acc = 0
const undo: Game[] = []
function useProjection() {
  v.flat = !v.world || (screen === 'game' && !!p.overhead)
  if (screen === 'game') v.overview(g.l.n)
}
useProjection()
function grow() {
  if (!expand(g)) return
  v.reset()
  useProjection()
  fx('upgrade')
  toast('Новые участки по краям · ' + g.l.n + ' × ' + g.l.n)
}

const event = (name: string, data: object = {}) =>
  analytics.emit(name, { level: r.idx + 1, mode: r.mode, elapsed: g.elapsed, ...data })
function save() {
  if (r.mode === 'free') p.sandbox = g
  p.run = screen === 'game' && !finished ? r : null
  p.sound = { ...sound }
  storage.save(p)
}
function attempt() {
  p.attempts[r.idx] = (p.attempts[r.idx] || 0) + 1
  event(r.mode === 'endless' ? 'endless_start' : 'level_start', { attempt: p.attempts[r.idx] })
  if (intro()) event('tutorial_start')
}
function reset() {
  g = r.g
  tool = 'belt'
  modal = ''
  speed = 1
  undo.length = 0
  v.reset()
  stamp = ''
  acc = 0
  finished = false
  screen = 'game'
  useProjection()
}
function begin(mode: Mode, idx = 0, restart = false) {
  r = create(mode, idx, restart ? null : p.sandbox)
  reset()
  attempt()
  save()
  draw()
}
const intro = () => r.mode === 'campaign' && r.idx === 0 && !g.started && tool === 'belt'
function sectionUnit(length: number) {
  return length % 10 === 1 && length % 100 !== 11
    ? 'секция'
    : length % 10 >= 2 && length % 10 <= 4 && (length % 100 < 12 || length % 100 > 14)
      ? 'секции'
      : 'секций'
}
function challenge() {
  if (!['campaign', 'daily'].includes(r.mode)) return ''
  const { seconds, length } = goals(r)
  return (
    '<div class="challenge">' +
    btn(
      'objectives',
      icon(Trophy) + seconds + ' с · ' + length + ' ' + sectionUnit(length),
      '',
      'Условия звёзд',
    ) +
    (g.started ? btn('surge', icon(Zap) + '<span>Разгон</span>', 'gold') : '') +
    '</div>'
  )
}
function chargeMeter() {
  const el = ui.querySelector<HTMLButtonElement>('[data-act=surge]')
  if (!el) return
  el.disabled = g.surge > 0 || g.charge < 1
  const label =
    g.surge > 0
      ? '×1,75 · ' + Math.ceil(g.surge) + ' с'
      : g.charge < 1
        ? 'Ещё ' + Math.ceil(16 * (1 - g.charge)) + ' с'
        : 'Разгон'
  if (el.lastElementChild!.textContent !== label) el.lastElementChild!.textContent = label
}
function objectives() {
  const { seconds, length } = goals(r)
  const best = r.mode === 'campaign' ? p.records[r.idx] : undefined
  show(
    panel(
      'Три звезды',
      '<p>1. Выполни заказ</p><p>2. Успей быстрее ' +
        seconds +
        ' с · сейчас ' +
        Math.floor(g.elapsed) +
        ' с</p><p>3. Длина ленты · не больше ' +
        length +
        ' (сейчас ' +
        used(g) +
        ')</p>' +
        '<p>Разгон ускоряет станки и ленты на 75% на 4 секунды. Следующий заряд через 16 секунд.</p>' +
        (r.mode === 'campaign' && (p.stars[r.idx] || 0) < 3
          ? '<p>Первые три звезды на уровне · +40 монет</p>'
          : '') +
        (best
          ? '<p>Личные рекорды · ' +
            best.seconds.toFixed(1) +
            ' с · ' +
            best.length +
            ' ' +
            sectionUnit(best.length) +
            '</p>'
          : '') +
        big('close', 'К фабрике'),
    ),
  )
}
function hud() {
  const o = Object.entries(g.l.orders),
    goal = o
      .map(([key, count]) => {
        const id = +key,
          value = g.sent[id] || 0
        return (
          img(id) +
          '<div><div class="row"><span>' +
          products[id] +
          '</span><b>' +
          value +
          ' / ' +
          count +
          '</b></div>' +
          meter(value / count) +
          '</div>'
        )
      })
      .join('')
  const info = [
    g.l.limit ? Math.ceil(g.l.limit - g.elapsed) + ' с' : '',
    g.l.budget ? 'Ленты ' + used(g) + ' / ' + g.l.budget : '',
    g.l.rate ? 'Темп ' + g.recent.length + ' / ' + g.l.rate + ' за 10 с' : '',
    g.crisis ? 'Затор! ' + Math.ceil(b.grace - g.crisis) + ' с' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const name = {
    campaign: 'Уровень ' + (r.idx + 1),
    daily: lang.daily,
    free: lang.free,
    endless: 'Заказ ' + (r.wave + 1),
  }[r.mode]
  return (
    '<div class="top"><div class="row">' +
    btn('pause', icon(Pause), 'square', lang.pause) +
    '<div class="level">' +
    name +
    (r.mode === 'campaign' ? stars(p.stars[r.idx] || 0) : '') +
    '</div>' +
    btn('speed', '×' + speed, 'square', lang.speed) +
    '</div><div class="goal">' +
    (goal || 'Отгружено ' + g.total + ' · ' + g.recent.length + ' за 10 с') +
    '</div>' +
    (info ? '<div class="info">' + info + '</div>' : '') +
    challenge() +
    '</div>'
  )
}
function draw() {
  if (screen !== 'game') {
    ui.innerHTML = (screen === 'home' ? home(p) : city(p, test)) + modal
    v.bounds()
    return
  }
  const tools = [
    ['belt', lang.belt, '<img src="/belt.svg" alt="">'],
    ['move', lang.move, icon(Move)],
    ['remove', lang.remove, icon(Trash2)],
    ['undo', lang.undo, icon(Undo2)],
  ]
  if (r.mode === 'free') tools.splice(1, 0, ['build', 'Строить', icon(Hammer)])
  const tips: Record<string, string> = {
    move: 'Коснись станка или перетащи его',
    moveTo: 'Коснись новой клетки',
    orbit: 'Веди по полю для поворота и наклона',
    remove: 'Коснись ленты для удаления',
    via: 'Укажи клетку для обхода',
    build: 'Выбери место · ' + (products[place] || machines[recipes[place].kind]),
    target:
      v.waypoint >= 0 ? 'Выбери получателя · обход отмечен' : 'Выбери получателя или клетку обхода',
  }
  const [from, to] = hint(g)
  const chain = from && to ? machines[recipes[from.id].kind] + ' → ' + machines[recipes[to.id].kind] : ''
  let tip = tips[tool] || ''
  if (!tip && r.mode === 'campaign' && tool === 'belt') {
    if (intro()) tip = lang.start
    else if (!g.started) {
      const instructions: Record<number, string> = {
        1: 'Шахта → Плавильня → Отгрузка',
        2: 'Коснись станка, чтобы ускорить',
        10: 'Проведи две ленты от шахты',
      }
      tip = instructions[r.idx] || chain
    } else if (r.idx < 5)
      tip = chain || (r.idx === 0 && g.charge === 1 ? 'Нажми «Разгон», чтобы ускорить заказ' : '')
  }
  const view = !v.world
    ? ''
    : btn(
        'projection',
        icon(v.flat ? Layers : Grid2X2) + (v.flat ? '3D' : 'Сверху'),
        'switch-view',
        v.flat ? 'Включить 3D' : 'Вид сверху',
      )
  const size = g.l.n + '×' + g.l.n
  const spaceButton =
    g.l.n + 2 <= maxSide
      ? btn('expand', icon(Maximize) + size + ' +', 'size', 'Расширить карту ' + size)
      : '<span class="max-size">' + size + '</span>'
  const help = r.mode !== 'free' && !intro() ? btn('hint', icon(Lightbulb), 'gold', 'Подсказка') : ''
  const camera =
    (!v.flat ? btn('orbit', icon(Orbit), tool === 'orbit' ? 'selected' : '', 'Вращать камеру') : '') +
    btn('minus', icon(ZoomOut), '', 'Отдалить') +
    btn('zoom', icon(ZoomIn), '', 'Приблизить') +
    btn('center', icon(Target), '', 'Показать всю карту')
  const quick = '<div class="map-tools">' + view + spaceButton + camera + help + '</div>'
  const editing = ['target', 'moveTo', 'inspect'].includes(tool)
  const context = editing
    ? btn('info', icon(Info), '', 'Сведения о станке') +
      btn('turn', icon(RotateCw) + '90°', 'gold', 'Повернуть здание на 90°') +
      (tool !== 'moveTo' ? btn('pickMove', icon(Move), '', 'Перенести здание') : '')
    : tool === 'orbit'
      ? btn('left', icon(ChevronLeft), '', 'Повернуть влево') +
        btn('right', icon(ChevronRight), '', 'Повернуть вправо')
      : tool === 'build'
        ? btn('turn', icon(RotateCw) + buildFacing * 90 + '°', 'gold', 'Повернуть перед постройкой')
        : ''
  const extra = editing || tool === 'orbit' || tool === 'build' || tool === 'via'
  const line = editing ? machines[recipes[at(g, selected)!.id].kind] : tool === 'orbit' ? 'Камера' : ''
  const controlsRow = extra
    ? '<div class="context">' +
      (line ? '<b>' + line + '</b>' : '') +
      context +
      btn('cancel', icon(X), '', 'Снять выбор') +
      '</div>'
    : ''
  ui.innerHTML =
    hud() +
    '<div class="bottom controls">' +
    controlsRow +
    (tip ? '<div class="guide">' + icon(Pointer) + tip + '</div>' : '') +
    quick +
    '<div class="dock">' +
    tools
      .map(([a, l, i]) =>
        btn(
          a,
          i + l,
          a === tool || (a === 'belt' && tool === 'target') || (a === 'move' && tool === 'moveTo')
            ? 'selected'
            : a === 'remove'
              ? 'danger'
              : '',
        ),
      )
      .join('') +
    '</div></div>' +
    (intro() ? '<img id="hand" src="/hand.svg" alt="">' : '') +
    modal
  v.bounds()
  chargeMeter()
}
function show(m = '') {
  modal = m
  draw()
}
function pause() {
  show(
    panel(
      g.l.title,
      big('close', 'Продолжить') +
        btn('restart', icon(RotateCcw) + (r.mode === 'free' ? ' Новая фабрика' : ' Сначала'), 'wide') +
        btn('center', icon(Target) + ' Вернуть камеру', 'wide') +
        btn('hint', icon(Lightbulb) + ' Подсказка', 'wide gold') +
        (test ? btn('adHint', 'Тест · подсказка', 'wide') : '') +
        btn('home', icon(House) + ' Меню', 'wide'),
    ),
  )
}
function machine(pos: number) {
  selected = pos
  const m = at(g, pos)!,
    rec = recipes[m.id]
  const desc =
    m.id === ship
      ? 'Отправляет готовый товар заказчику'
      : (rec.needs.length ? rec.needs.map(img).join(' + ') + ' → ' : '') +
        (m.id < 32
          ? img(m.id) + products[m.id]
          : m.id === 32
            ? 'Распределяет товары по рецептам'
            : 'Буфер для запаса') +
        '<p>Вход ' +
        m.input.length +
        ' · Выход ' +
        m.out.length +
        '/' +
        capacity(g, m) +
        '</p><p>Цикл ' +
        (rec.time / (g.power * b.boost ** m.rank)).toFixed(1) +
        ' с · Готово ' +
        m.made +
        '</p>' +
        btn('off', m.off ? 'Включить' : 'Остановить', 'wide') +
        (m.rank < 2 ? btn('boost', 'Ускорить и расширить буфер', 'gold wide') : '')
  show(
    panel(
      machines[rec.kind],
      desc +
        (m.id !== ship ? btn('link', icon(Link2) + ' Выбрать получателя', 'green wide') : '') +
        (g.belts.some((e) => e.path.includes(pos)) ? btn('unlink', 'Убрать ленты', 'wide danger') : '') +
        (r.mode === 'free' ? btn('demolish', 'Снести', 'wide danger') : ''),
    ),
  )
}
function snapshot() {
  undo.push(structuredClone(g))
  if (undo.length > 24) undo.shift()
}
function unlink(pos: number) {
  g.belts = g.belts.filter((e) => !e.path.includes(pos))
}
function resetTool() {
  tool = 'belt'
  v.deselect()
}
function pick(pos: number, moving = false) {
  selected = pos
  v.deselect()
  const src = at(g, pos)!
  if (moving) {
    v.moving = pos
    tool = 'moveTo'
  } else if (src.id === ship) {
    tool = 'inspect'
  } else {
    tool = 'target'
    v.linking = pos
    suggest()
  }
  show()
}
function suggest() {
  const src = at(g, selected)
  if (!src) return
  const targets = g.nodes.filter(
    (m) =>
      receiver(g, src, m) && !g.belts.some((e) => e.path[0] === selected && e.path.at(-1) === m.pos),
  )
  v.clearPreview()
  v.preview =
    targets.length === 1
      ? plan(g, selected, targets[0].pos, v.waypoint)
      : v.waypoint >= 0
        ? route(g, selected, v.waypoint)
        : []
  v.invalid = !!g.l.budget && used(g) + v.preview.length - 1 > g.l.budget
  if (targets.length === 1 && !v.preview.length) {
    v.invalid = true
    v.message = 'Путь занят · смени точку обхода'
  }
  if (v.preview.length > 1)
    v.message = (v.invalid ? 'Не хватит лент · ' : 'Длина ленты · ') + (v.preview.length - 1)
}
function bedit() {
  v.trim(g)
  show()
  save()
}
controls(
  v,
  () => ({ g, tool, paused: !!modal || screen !== 'game' }),
  (a, z, drag) => {
    fx()
    if (tool === 'moveTo') {
      if (a === selected) {
        resetTool()
        draw()
        return
      }
      z = a
      a = selected
      drag = true
    } else if (tool === 'target') {
      if (a === selected) return machine(selected)
      if (!at(g, a)) {
        if (a < 0) return
        if (g.l.blocks.includes(a) || !route(g, selected, a).length)
          return toast('Выбери свободную клетку обхода')
        v.waypoint = v.waypoint === a ? -1 : a
        suggest()
        draw()
        return
      }
      z = a
      a = selected
      drag = true
    } else if (tool === 'inspect') {
      if (a === selected) return machine(selected)
      resetTool()
      draw()
    }
    const n = at(g, a),
      edge = g.belts.findIndex((e) => e.path.includes(a))
    if (tool === 'via') {
      snapshot()
      if (!reroute(g, selected, a)) {
        undo.pop()
        return toast('Выбери другую клетку или освободи ленту')
      }
      tool = 'belt'
      fx('link')
    } else if (tool === 'build') {
      if (!space(g, a)) return toast('Нужна свободная клетка')
      snapshot()
      g.nodes.push({ ...station(a, place), facing: buildFacing })
      if (crowded(g)) grow()
      tool = 'belt'
      event('machine_placed', { id: place })
      fx('place')
    } else if (tool === 'remove') {
      if (edge < 0) return toast('Выбери участок ленты')
      snapshot()
      g.belts.splice(edge, 1)
    } else if (tool === 'move' && n && !drag) {
      return pick(a, true)
    } else if (drag && (tool === 'move' || tool === 'moveTo') && n) {
      if (a === z) return
      snapshot()
      const result = relocate(g, a, z)
      if (result !== 'moved' && result !== 'merged') {
        undo.pop()
        return toast(moveError[result])
      }
      event('machine_moved', { result })
      resetTool()
      fx(result === 'merged' ? 'upgrade' : 'place')
    } else if (n && drag && a !== z) {
      if (tool === 'belt' && !at(g, z) && !g.l.blocks.includes(z) && route(g, a, z).length) {
        pick(a)
        v.waypoint = z
        suggest()
        draw()
        return
      }
      snapshot()
      const first = !g.started,
        toolBefore = tool
      if (!connect(g, a, z, v.waypoint)) {
        undo.pop()
        if (tool === 'target') suggest()
        const dest = at(g, z)
        if (!dest) return toast('Доведи ленту до станка или отгрузки')
        if (!compatible(n, dest)) {
          const needs = recipes[dest.id].needs
          return toast(
            needs.length
              ? 'Нужно сырьё · ' + needs.map((i) => products[i]).join(' + ')
              : 'Начни у источника сырья',
          )
        }
        return toast(
          plan(g, a, z, v.waypoint).length ? 'Превышен лимит лент' : 'Путь занят · измени маршрут',
        )
      }
      if (at(g, z)?.id === ship && n.id < 32 && r.mode !== 'free' && !g.l.orders[n.id])
        toast('В заказе другой товар · можно отменить')
      if (first) {
        event('production_started')
        if (r.mode === 'campaign' && !r.idx) event('tutorial_complete')
      }
      resetTool()
      p.links++
      event('conveyor_created', {
        a,
        z,
        method: toolBefore === 'target' ? 'tap' : 'drag',
        length: g.belts.at(-1)!.path.length - 1,
      })
      fx('link')
    } else if (n) return pick(a)
    else if (edge >= 0) {
      selected = edge
      return show(
        panel(
          'Конвейер',
          btn('fast', 'Скорость ×' + (g.belts[edge].speed === 1 ? 2 : 1), 'wide gold') +
            btn('via', 'Изменить путь', 'wide') +
            btn('cut', 'Разобрать', 'danger wide'),
        ),
      )
    } else return
    bedit()
  },
  () => {
    resetTool()
    draw()
  },
  suggest,
)
function reveal() {
  resetTool()
  show()
  event('hint')
  const [src, dest] = hint(g)
  if (!src) return toast('Проверь заторы и скорость станков')
  v.focus = src.pos
  v.preview = route(g, src.pos, dest.pos)
  v.overview(g.l.n)
  v.message = machines[recipes[src.id].kind] + ' → ' + machines[recipes[dest.id].kind]
  const shown = v.preview
  setTimeout(() => {
    if (v.preview === shown) v.clearPreview()
  }, 2600)
}
function finish(win: boolean) {
  finished = true
  if (r.mode === 'endless') {
    p.best = Math.max(p.best, r.wave)
    p.recordTime = Math.max(p.recordTime, g.elapsed)
    p.recordPeak = Math.max(p.recordPeak, g.peak)
    event('endless_end', { orders: r.wave, total: g.total, peak: g.peak })
  }
  if (win) {
    const daily = r.mode === 'daily',
      s = score(r)
    const perfectBonus = !daily && s === 3 && (p.stars[r.idx] || 0) < 3 ? 40 : 0
    award = daily ? (p.dates.includes(r.date) ? 0 : b.daily) : b.reward + perfectBonus
    if (daily && award) p.dates.push(r.date)
    const { seconds, length, fast, compact } = goals(r)
    const old = p.records[r.idx]
    const record = !daily && old && (g.elapsed < old.seconds || used(g) < old.length)
    if (!daily) {
      p.stars[r.idx] = Math.max(p.stars[r.idx] || 0, s)
      p.records[r.idx] = {
        seconds: Math.min(old?.seconds ?? Infinity, g.elapsed),
        length: Math.min(old?.length ?? Infinity, used(g)),
      }
    }
    const medal = (good: boolean, label: string) =>
      '<div class="medal">' + (good ? icon(Check) : icon(X)) + label + '</div>'

    if (award) {
      economy.change(award, 1, 'order')
      p.xp += b.xp
    }
    event('level_complete', { stars: s })
    fx('win')
    if (award) setTimeout(() => fx('coin'), 480)
    const next = !daily && r.idx + 1 < levels.length
    show(
      panel(
        'Заказ выполнен!',
        stars(s) +
          (record ? '<p>Новый личный рекорд!</p>' : '') +
          medal(true, 'Заказ выполнен') +
          medal(fast, 'Время · ' + g.elapsed.toFixed(1) + ' с из ' + seconds + ' с') +
          medal(compact, 'Лента · ' + used(g) + ' / ' + length + ' ' + sectionUnit(length)) +
          (perfectBonus ? '<p>Впервые три звезды · +40 монет в награде</p>' : '') +
          '<p class="reward">' +
          icon(Coins) +
          ' +' +
          award +
          ' · +' +
          (award ? b.xp : 0) +
          ' опыта</p>' +
          Object.keys(g.l.orders)
            .map((i) => img(+i))
            .join('') +
          '<p>' +
          (next
            ? 'Дальше · ' + levels[r.idx + 1].title
            : daily
              ? 'Задача дня решена'
              : 'Кампания завершена') +
          '</p>' +
          meter((p.xp % er.experienceLevel) / er.experienceLevel) +
          '<p>До нового уровня · ' +
          (er.experienceLevel - (p.xp % er.experienceLevel)) +
          ' опыта</p>' +
          (next ? big('next', 'Следующий уровень') : '') +
          (!daily
            ? btn('restart', icon(RotateCcw) + (s < 3 ? 'Добрать звёзды' : 'Улучшить рекорд'), 'wide')
            : '') +
          btn('city', icon(Factory) + ' Город', 'gold wide') +
          (test && award ? btn('double', 'Тест · удвоить награду') : '') +
          goHome(),
        '',
      ),
    )
  } else {
    const jam = g.crisis >= b.grace,
      reason = jam ? 'Переполнение' : 'Время вышло'
    event('level_fail', { reason })
    fx('alarm')
    show(
      panel(
        reason,
        '<p>' +
          (jam
            ? 'Останови лишние источники или добавь выход'
            : 'Сократи путь и ускорь станки касанием') +
          '</p><p>' +
          Math.floor(g.elapsed) +
          ' с · ' +
          g.total +
          ' отгрузок<br>Пик ' +
          g.peak +
          ' за 10 секунд</p>' +
          big('restart', 'Ещё раз') +
          (test && !r.continued ? btn('continue', 'Тест · продолжить') : '') +
          goHome(),
        '',
      ),
    )
  }
  save()
}
function offer() {
  show(
    panel(
      'Выбери улучшение',
      r.bonus.map((i) => btn('bonus' + i, bonuses[i], 'wide gold')).join('') +
        (test ? btn('adBonus', 'Тест · ещё +2 к буферу') : ''),
      '',
    ),
  )
}
function navigate(name: string) {
  if (screen === 'game' && !finished) event('level_quit', { exit: name })
  screen = name
  useProjection()
  v.reset()
  economy.accrue()
  show()
  save()
}
ui.oninput = (e) => {
  const el = e.target as HTMLInputElement
  if (el.id === 'music' || el.id === 'sfx') {
    sound[el.id] = +el.value
    audioState()
    save()
  }
}
ui.onclick = async (e) => {
  const act = (e.target as HTMLElement).closest('button')?.dataset.act
  if (!act) return
  document.getElementById('toast')!.textContent = ''
  fx()
  const i = Number(act.match(/\d+$/)?.[0] || 0)
  switch (act.replace(/\d+$/, '')) {
    case 'objectives':
      objectives()
      break
    case 'surge':
      if (surge(g)) {
        event('surge')
        fx('upgrade')
        draw()
        toast('Разгон · +75% на 4 секунды')
      }
      break
    case 'info':
      machine(selected)
      break
    case 'pickMove':
      pick(selected, true)
      break
    case 'turn':
      if (tool === 'build') {
        buildFacing = (buildFacing + 1) % 4
        draw()
        break
      }
      snapshot()
      rotate(g, selected)
      if (tool === 'target') suggest()
      event('machine_rotated')
      fx('place')
      draw()
      break
    case 'left':
    case 'right':
      v.change(1, act === 'left' ? -Math.PI / 4 : Math.PI / 4)
      break
    case 'cancel':
    case 'orbit': {
      const enable = act === 'orbit' && tool !== 'orbit'
      resetTool()
      if (enable) tool = 'orbit'
      draw()
      break
    }
    case 'close':
      show()
      break
    case 'pause':
      pause()
      break
    case 'speed':
      speed = (speed % 3) + 1
      draw()
      break
    case 'restart':
      if (r.mode === 'free' && !finished)
        return show(panel('Стереть фабрику?', btn('clear', 'Начать заново', 'danger wide')))
      event('level_restart')
      begin(r.mode, r.idx, true)
      break
    case 'clear':
      begin('free', 0, true)
      break
    case 'next':
      begin('campaign', r.idx + 1)
      break
    case 'undo': {
      if (!undo.length) return toast('Нет действий для отмены')
      event('edit_undo')
      resetTool()
      const was = g.l.n
      r.g = g = undo.pop()!
      if (was !== g.l.n) {
        v.reset()
        useProjection()
      }
      bedit()
      break
    }
    case 'off': {
      const m = at(g, selected)!
      snapshot()
      m.off = !m.off
      show()
      break
    }
    case 'boost': {
      const m = at(g, selected)!
      snapshot()
      m.rank++
      m.delay = b.upgradeDelay
      event('factory_upgraded', { id: m.id })
      fx('upgrade')
      show()
      break
    }
    case 'demolish':
      snapshot()
      unlink(selected)
      g.nodes = g.nodes.filter((m) => m.pos !== selected)
      resetTool()
      bedit()
      break
    case 'unlink':
      snapshot()
      unlink(selected)
      resetTool()
      bedit()
      break
    case 'via':
      tool = 'via'
      show()
      break
    case 'cut':
      snapshot()
      g.belts.splice(selected, 1)
      bedit()
      break
    case 'fast':
      snapshot()
      g.belts[selected].speed = 3 - g.belts[selected].speed
      show()
      break
    case 'adHint':
      await mon.reward('hint', reveal)
      break
    case 'hint':
      reveal()
      break
    case 'link':
      if (!g.nodes.some((other) => receiver(g, at(g, selected)!, other)))
        return toast(
          r.mode === 'free' ? 'Сначала поставь получателя' : 'Для этого товара нет получателя',
        )
      pick(selected)
      break
    case 'projection':
      p.overhead = !v.flat
      if (tool === 'orbit') resetTool()
      v.clear()
      useProjection()
      if (tool === 'target') suggest()
      draw()
      break
    case 'expand':
      if (g.l.n + 2 > maxSide) break
      if (tool !== 'build') resetTool()
      snapshot()
      v.linking = -1
      grow()
      bedit()
      break
    case 'minus':
    case 'zoom':
      v.change(act === 'minus' ? 1 / 1.35 : 1.35)
      break
    case 'center':
      v.overview(g.l.n)
      show()
      break
    case 'home':
    case 'city':
      navigate(act)
      break
    case 'campaign':
    case 'collection':
    case 'shop':
    case 'gifts':
    case 'settings':
    case 'endless':
    case 'build':
      show(page(act, p, test))
      break
    case 'play':
      begin('campaign', unlocked(p))
      break
    case 'level':
      begin('campaign', i)
      break
    case 'daily':
    case 'free':
      begin(act as Mode)
      break
    case 'survive':
      begin('endless')
      break
    case 'place':
      place = i
      buildFacing = 0
      v.deselect()
      tool = 'build'
      show()
      break
    case 'bonus':
      applyBonus(g, i)
      if (i >= 3) {
        v.reset()
        useProjection()
      }
      r.bonus = []
      fx('upgrade')
      bedit()
      break
    case 'upgrade':
      if (!economy.upgrade()) return toast('Монеты дают за выполнение заказов')
      fx('upgrade')
      v.reset()
      draw()
      break
    case 'collect':
    case 'doubleIncome': {
      const grant = (factor: number) => {
        const amount = Math.floor(p.income)
        economy.change(amount * factor, 0, 'income')
        p.income -= amount
        fx('coin')
        draw()
      }
      if (act === 'collect') grant(1)
      else await mon.reward('income', () => grant(2))
      break
    }
    case 'skin':
      if (!p.skins.includes(i)) {
        if (!economy.change(i === 1 ? -er.amber : 0, i === 2 ? -er.lagoon : 0, 'skin'))
          return toast('Не хватает валюты')
        p.skins.push(i)
      }
      p.skin = v.skin = i
      v.clear()
      show(page('shop', p, test))
      break
    case 'task': {
      const task = tasks(p)[i]
      if (task.value >= task.max && !p.claimed.includes(task.id)) {
        p.claimed.push(task.id)
        economy.change(task.reward, 0, 'task')
        fx('coin')
      }
      show(page('gifts', p, test))
      break
    }
    case 'claim':
      if (!p.visits.includes(today())) {
        economy.change(b.calendar[p.visits.length % 7], 1, 'daily')
        p.visits.push(today())
        event('daily_reward_claimed')
        fx('coin')
      }
      show(page('gifts', p, test))
      break
    case 'mute':
    case 'vibrate':
      if (act === 'mute') {
        sound.music = sound.sfx = 0
        audioState()
      } else sound.vibrate = !sound.vibrate
      save()
      show(page('settings', p, test))
      break
    case 'continue':
      await mon.reward('continue', () => {
        r.continued = true
        g.l.limit += b.continue
        g.crisis = 0
        finished = false
        show()
      })
      break
    case 'double':
      await mon.reward('double', () => {
        economy.change(award, 0, 'double')
        award = 0
        navigate('home')
      })
      break
    case 'adBonus':
      await mon.reward('bonus', () => {
        g.buffer += 2
        r.bonus = []
        show()
      })
      break
    case 'buy':
      await mon.buy((['no_ads', 'starter', 'theme', 'coins', 'premium'] as Sku[])[i], () => {
        if (i === 0) p.noAds = true
        else if (i === 1 || i === 3) economy.change(er.testBundle, i === 1 ? 10 : 0, 'test')
        else p.skins.push(i === 2 ? 1 : 2)
        show(page('shop', p, test))
        toast('Тест выполнен')
      })
      break
    default:
      v.deselect()
      tool = act
      draw()
  }
  save()
}
function advance() {
  const old = g.total,
    starts = g.nodes.map((m) => m.made),
    crisis = g.crisis
  while (acc >= b.step) {
    acc -= b.step
    tick(g, r.mode === 'endless')
    if (r.mode !== 'free' && (done(g) || failed(g))) break
  }
  if (!crisis && g.crisis) fx('alarm')
  for (const [i, m] of g.nodes.entries())
    if (m.made > starts[i] && m.id < 32) {
      if (!p.seen.includes(m.id)) p.seen.push(m.id)
      if (i === 0) fx('run')
    }
  if (g.total > old) {
    fx('goods')
    for (const id of [today(), week()]) p.tasks[id] = (p.tasks[id] || 0) + g.total - old
    p.deliveries += g.total - old
    const el = ui.querySelector('.goal')!
    el.animate([{ transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 270 })
  }
  if (r.mode !== 'free' && done(g)) {
    if (r.mode !== 'endless') return finish(true)
    tool = 'belt'
    v.linking = -1
    nextWave(r)
    undo.length = 0
    fx('order')
    v.reset()
    useProjection()
    stamp = ''
    if (r.bonus.length) offer()
    else {
      draw()
      toast('Новый заказ · ' + products[+Object.keys(g.l.orders)[0]])
    }
    save()
  } else if (failed(g)) finish(false)
}
let last = performance.now()
function loop(now: number) {
  requestAnimationFrame(loop)
  const dt = Math.min(0.18, (now - last) / 1000)
  last = now
  if (document.hidden) return
  if (screen === 'city') {
    v.city(p.city, dt)
    return
  }
  if (screen === 'home') {
    acc += dt
    while (acc >= b.step) {
      tick(demo)
      acc -= b.step
    }
    v.render(demo, dt, false)
    return
  }
  if (modal) return
  if (g.started) {
    acc += dt * speed
    advance()
    if (modal) return
  }
  const key = [
    g.total,
    g.l.limit ? Math.floor(g.elapsed) : 0,
    g.recent.length,
    Math.floor(g.crisis),
  ].join()
  if (stamp !== key) {
    stamp = key
    const tmp = document.createElement('div')
    tmp.innerHTML = hud()
    for (const selector of ['.goal', '.info']) {
      const current = ui.querySelector(selector),
        next = tmp.querySelector(selector)
      if (current && next) current.replaceWith(next)
      else if (current) current.remove()
      else if (next) ui.querySelector('.top')!.append(next)
      if (selector === '.info' && !!current !== !!next) v.bounds()
    }
  }
  chargeMeter()
  v.render(g, dt * speed, intro())
  const hand = document.getElementById('hand')
  if (hand) {
    hand.hidden =
      v.linking >= 0 || v.focus >= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches
    const [x, y] = v.screen(g.nodes[0].pos, g.l.n),
      [u, q] = v.screen(g.nodes[1].pos, g.l.n),
      f = Math.min(1, (v.time % 2.1) / 1.57)
    hand.style.left = x + (u - x) * (0.24 + 0.34 * f) - 10 + 'px'
    hand.style.top = y + (q - y) * (0.24 + 0.34 * f) - 9 + 'px'
    hand.style.opacity = String(Math.min(1, (2.1 - (v.time % 2.1)) * 4))
  }
}
function end() {
  event('session_end', { seconds: (Date.now() - session) / 1000, screen })
  save()
  audioState(false)
}
document.onvisibilitychange = () => {
  if (document.hidden) end()
  else {
    session = Date.now()
    event('session_start')
    audioState()
  }
}
window.onpagehide = save
setInterval(() => {
  const before = Math.floor(p.income)
  economy.accrue()
  if (screen === 'city' && before !== Math.floor(p.income)) {
    const amount = ui.querySelector('#amount')
    if (amount) amount.textContent = String(Math.floor(p.income))
    else ui.querySelector('#income')!.innerHTML = incomeButtons(Math.floor(p.income), test)
  }
  save()
}, 3000)
if (!saved) event('first_open')
event('session_start')
if (!saved) attempt()
if (r.bonus.length && screen === 'game') offer()
draw()
save()
requestAnimationFrame(loop)
if (
  import.meta.env.PROD &&
  'serviceWorker' in navigator &&
  location.protocol === 'https:' &&
  location.hostname !== 'localhost'
)
  navigator.serviceWorker.register('/sw.js').catch(() => {})
