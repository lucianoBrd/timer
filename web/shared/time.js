export function format(seconds) {
  const s = Math.max(0, Math.ceil(seconds))
  const pad = (x) => String(x).padStart(2, '0')
  return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60)
}
