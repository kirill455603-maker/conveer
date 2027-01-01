import { type IconNode, Star, X } from 'lucide'
import { goods } from './art'
import { products } from './config'
export const ui = document.querySelector<HTMLElement>('#ui')!
export function icon(list: IconNode) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    list
      .map(
        ([n, p]) =>
          '<' +
          n +
          ' ' +
          Object.entries(p)
            .map(([k, v]) => k + '="' + v + '"')
            .join(' ') +
          '/>',
      )
      .join('') +
    '</svg>'
  )
}
const urls: string[] = []
export const img = (id: number) =>
  '<img alt="' + products[id] + '" src="' + (urls[id] ??= goods(id).toDataURL()) + '">'
export const btn = (act: string, label: string, style = '', aria = '') =>
  '<button data-act="' +
  act +
  '" class="' +
  style +
  '" ' +
  (aria ? 'aria-label="' + aria + '"' : '') +
  '>' +
  label +
  '</button>'
export const big = (act: string, label: string) => btn(act, label, 'green wide')
export const panel = (name: string, body: string, back = 'close') =>
  '<div class="veil"><div class="panel">' +
  (back ? btn(back, icon(X), 'close danger', 'Закрыть') : '') +
  '<h2>' +
  name +
  '</h2>' +
  body +
  '</div></div>'
export const stars = (num: number) =>
  '<div class="stars">' +
  [0, 1, 2]
    .map((i) => icon(Star).replace('<svg', '<svg class="' + (num > i ? 'on' : '') + '"'))
    .join('') +
  '</div>'
export const meter = (v: number) =>
  '<div class="meter"><i style="width:' + Math.min(100, v * 100) + '%"></i></div>'
let tid = 0
export function toast(msg: string) {
  const el = document.querySelector<HTMLElement>('#toast')!
  el.textContent = msg
  clearTimeout(tid)
  tid = window.setTimeout(() => (el.textContent = ''), 2100)
}
