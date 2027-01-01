import { lang } from './locale'
import {
  Factory,
  Map,
  Flame,
  BookOpen,
  Store,
  Coins,
  Gem,
  Settings,
  Gift,
  CalendarDays,
  Blocks,
  Play,
  ArrowLeft,
  Trophy,
  Volume2,
  Truck,
  ChevronRight,
} from 'lucide'
import {
  balance as b,
  economyRules as er,
  enterprises,
  levels,
  machines,
  products,
  recipes,
} from './config'
import { btn, big, icon, img, meter, panel, stars } from './ui'
import { cost, today, week, unlocked, type Profile } from './services'
export const wallet = (p: Profile) =>
  '<div class="wallet">' + icon(Coins) + p.coins + ' ' + icon(Gem) + p.gems + '</div>'
export const nav = () =>
  '<div class="bottom"><div class="dock">' +
  [Factory, Map, Flame, BookOpen, Store]
    .map((ic, i) =>
      btn(
        ['city', 'campaign', 'endless', 'collection', 'shop'][i],
        icon(ic) + [lang.city, lang.campaign, lang.endless, lang.collection, lang.shop][i],
        i === 1 ? 'selected' : '',
      ),
    )
    .join('') +
  '</div></div>'
export function home(p: Profile) {
  return (
    '<div class="top"><div class="row">' +
    btn('gifts', icon(Gift), 'square gold', 'Награды') +
    wallet(p) +
    btn('settings', icon(Settings), 'square', 'Настройки') +
    '</div><div class="logo">Фабрика <em>хаоса</em></div></div><div class="home">' +
    big('play', icon(Play) + ' Играть · ' + (unlocked(p) + 1)) +
    '<div class="row">' +
    btn('daily', icon(CalendarDays) + ' Задача дня') +
    btn('free', icon(Blocks) + ' Свободная') +
    '</div></div>' +
    nav()
  )
}
export function city(p: Profile, test: boolean) {
  const i = Math.min(9, Math.floor(p.city / 5)),
    income = Math.floor(p.income)
  return (
    '<div class="top"><div class="row">' +
    btn('home', icon(ArrowLeft), 'square', 'В меню') +
    wallet(p) +
    btn('collection', icon(BookOpen), 'square', lang.collection) +
    '</div><div class="level">Город · ' +
    p.city +
    '</div><div class="info">' +
    icon(Truck) +
    ' Доход ' +
    p.city +
    ' в минуту</div></div><div class="bottom"><div class="panel"><div class="row">' +
    enterprises[i] +
    '<b>' +
    (p.city - i * 5) +
    ' / 5</b></div>' +
    meter((p.city - i * 5) / 5) +
    (p.city < b.stageMax
      ? big('upgrade', (p.city % 5 ? 'Улучшить' : 'Построить') + ' · ' + cost(p.city) + icon(Coins))
      : '<p>Империя завершена!</p>') +
    '<div id="income">' +
    incomeButtons(income, test) +
    '</div>' +
    '</div></div>'
  )
}
export function tasks(p: Profile) {
  return [
    {
      id: today(),
      text: 'Сегодня · 10 отгрузок',
      value: p.tasks[today()] || 0,
      max: er.taskGoals[0],
      reward: er.taskRewards[0],
    },
    {
      id: week(),
      text: 'Неделя · 100 отгрузок',
      value: p.tasks[week()] || 0,
      max: er.taskGoals[1],
      reward: er.taskRewards[1],
    },
    {
      id: 'link',
      text: 'Инженер · 5 лент',
      value: p.links,
      max: er.taskGoals[2],
      reward: er.taskRewards[2],
    },
    {
      id: 'master',
      text: 'Технолог · 12 товаров',
      value: p.seen.length,
      max: er.taskGoals[3],
      reward: er.taskRewards[3],
    },
    {
      id: 'survivor',
      text: 'Диспетчер · 5 заказов',
      value: p.best,
      max: er.taskGoals[4],
      reward: er.taskRewards[4],
    },
    {
      id: 'builder',
      text: 'Мэр · 10 улучшений',
      value: p.city,
      max: er.taskGoals[5],
      reward: er.taskRewards[5],
    },
  ]
}
export function page(name: string, p: Profile, test: boolean) {
  const back = 'home'
  switch (name) {
    case 'campaign':
      return panel(
        lang.campaign,
        '<p>Три звезды · ' +
          p.stars.filter((s) => s === 3).length +
          ' из ' +
          levels.length +
          ' уровней</p><div class="grid">' +
          levels
            .map((l, i) =>
              i <= unlocked(p)
                ? btn(
                    'level' + i,
                    String(i + 1) + stars(p.stars[i] || 0),
                    i === unlocked(p) ? 'gold' : '',
                  )
                : '<span class="locked">' + (i + 1) + '</span>',
            )
            .join('') +
          '</div>',
        back,
      )
    case 'collection':
      return panel(
        'Коллекция · ' + p.seen.length + '/' + products.length,
        '<div class="info">' +
          icon(Trophy) +
          ' Ур. ' +
          (1 + Math.floor(p.xp / er.experienceLevel)) +
          ' · ' +
          p.xp +
          ' опыта</div><div class="catalog">' +
          products
            .map(
              (str, i) =>
                '<div class="' +
                (p.seen.includes(i) ? '' : 'unknown') +
                '">' +
                img(i) +
                '<br>' +
                str +
                '</div>',
            )
            .join('') +
          '</div>' +
          big('gifts', 'Достижения'),
        back,
      )
    case 'shop':
      return panel(
        lang.shop,
        wallet(p) +
          '<p>Оформление острова</p>' +
          ['Лето', 'Янтарь', 'Лагуна']
            .map((s, i) =>
              btn(
                'skin' + i,
                s +
                  (p.skin === i
                    ? ' ✓'
                    : p.skins.includes(i)
                      ? ''
                      : ' · ' + (i === 1 ? er.amber + ' монет' : er.lagoon + ' кристаллов')),
                'wide ' + (i === p.skin ? 'gold' : ''),
              ),
            )
            .join('') +
          (test
            ? '<p>Тестовые покупки · без списаний</p>' +
              ['Без рекламы', 'Стартовый набор', 'Янтарь', '500 монет', 'Лагуна']
                .map((s, i) => btn('buy' + i, s, 'wide'))
                .join('')
            : ''),
        back,
      )
    case 'gifts':
      return panel(
        'Награды',
        wallet(p) +
          '<p>Календарь · дни посещений</p><div class="calendar">' +
          b.calendar
            .map(
              (num, i) =>
                '<b class="' + (i === p.visits.length % 7 ? 'current' : '') + '">' + num + '</b>',
            )
            .join('') +
          '</div>' +
          (p.visits.includes(today()) ? '<p>Награда получена</p>' : big('claim', 'Забрать подарок')) +
          tasks(p)
            .map(
              (t, i) =>
                '<div class="task">' +
                t.text +
                meter(t.value / t.max) +
                (p.claimed.includes(t.id)
                  ? 'Получено'
                  : t.value >= t.max
                    ? btn('task' + i, 'Забрать ' + t.reward, 'gold')
                    : t.value + ' / ' + t.max) +
                '</div>',
            )
            .join('') +
          '<p>Задач дня пройдено · ' +
          p.dates.length +
          '</p>' +
          p.dates.slice(-7).join(' · '),
        back,
      )
    case 'settings':
      return panel(
        'Настройки',
        icon(Volume2) +
          ['music', 'sfx']
            .map(
              (key, i) =>
                '<label>' +
                (i ? 'Эффекты' : 'Музыка') +
                '<input type="range" min="0" max="1" step=".01" id="' +
                key +
                '" value="' +
                p.sound[key as 'sfx' | 'music'] +
                '"></label>',
            )
            .join('') +
          btn('mute', 'Выключить звук', 'wide') +
          btn('vibrate', 'Вибрация · ' + (p.sound.vibrate ? 'вкл' : 'выкл'), 'wide'),
        back,
      )
    case 'endless':
      return panel(
        lang.endless,
        icon(Flame) +
          '<p>Меняй линии под новые заказы. Затор на ' +
          b.grace +
          ' секунд завершит смену. Выбери станок и открой сведения, чтобы остановить его.</p><p>Рекорд · ' +
          p.best +
          ' заказов<br>' +
          Math.floor(p.recordTime) +
          ' с · ' +
          p.recordPeak +
          ' шт. за 10 с</p>' +
          big('survive', 'Начать смену'),
        back,
      )
    case 'build':
      return panel(
        'Оборудование',
        '<div class="catalog">' +
          recipes
            .map((r, i) =>
              btn(
                'place' + i,
                (i < products.length ? img(i) + products[i] : icon(Factory) + machines[r.kind]) +
                  '<small>' +
                  machines[r.kind] +
                  '</small>',
              ),
            )
            .join('') +
          '</div>',
      )
    default:
      return ''
  }
}
export const goHome = () => btn('home', 'Меню ' + icon(ChevronRight), 'wide')

export function incomeButtons(income: number, test: boolean) {
  return income
    ? btn('collect', 'Забрать <span id="amount">' + income + '</span>' + icon(Coins), 'gold') +
        (test ? btn('doubleIncome', 'Тест ×2') : '')
    : ''
}
