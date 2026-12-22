const $ = (q) => document.querySelector(q)
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const paths = {
  pace: 'M3 18a10 10 0 1 1 18 0H3ZM12 14l5-6M5 12h1m1-5 1 1m4-4v2m6 6h1',
  coherence: 'M2 18h20M6 15a6 6 0 0 1 12 0M12 3v3M3 7l2 2M21 7l-2 2M5 21h14',
  metro: 'M4 20h16l-5-17H9L4 20ZM12 17l8-12M6 17h12',
  heart: 'M12 21 3 12C-2 5 7 0 12 6 17 0 26 5 21 12Z',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  models: 'M13 2l-9 12h7l-1 8 10-13h-8z',
  settings:
    'M3 6h4m4 0h10M3 18h10m4 0h4M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  close: 'M5 5l14 14M5 19 19 5',
  plus: 'M4 12h16M12 4v16',
  next: 'M5 6l6 6-6 6m8-12 6 6-6 6',
  play: 'M6 3l14 9-14 9Z',
  pause: 'M7 5v14h2V5zM15 5v14h2V5z',
  edit: 'M4 16 16 4l4 4L8 20H4zM14 6l4 4',
  back: 'M19 12H5m7-7-7 7 7 7',
  check: 'M3 12l6 6L21 5',
  reset: 'M4 11a8 8 0 1 1 2 7M4 4v7h7',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
}
const icon = (k) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}" fill="${['play', 'pause'].includes(k) ? 'currentColor' : 'none'}"/></svg>`
const btn = (action, label, content, cls = 'circle') =>
  `<button class="${cls}" data-do="${action}" aria-label="${label}" title="${label}">${content}</button>`
const circle = (action, label, key) => btn(action, label, icon(key))
const header = (title, left = '', right = '') =>
  `<header><div>${left}</div><h2>${esc(title)}</h2><div>${right}</div></header>`

export { $, esc, icon, btn, circle, header }
