const ru = {
  pause: 'Пауза',
  speed: 'Скорость',
  level: 'Уровень',
  daily: 'Задача дня',
  free: 'Фабрика',
  wave: 'Заказ',
  belt: 'Лента',
  move: 'Перенос',
  remove: 'Удалить',
  undo: 'Отмена',
  start: 'Соедини шахту с пунктом отгрузки',
  paused: 'Стоп',
  setup: 'Монтаж',
  blocked: 'Нет выхода',
  overload: 'Затор',
  waiting: 'Ждёт груз',
  city: 'Город',
  campaign: 'Кампания',
  endless: 'Перегрузка',
  collection: 'Коллекция',
  shop: 'Магазин',
}
export type Locale = Record<keyof typeof ru, string>
const locales: Record<string, Locale> = { ru }
export const lang = locales[import.meta.env?.VITE_LANGUAGE] ?? ru
