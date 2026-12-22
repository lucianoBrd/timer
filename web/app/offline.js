export async function registerOffline(notify) {
  if (!('serviceWorker' in navigator)) return false
  try {
    await navigator.serviceWorker.register('./sw.js')
    await navigator.serviceWorker.ready
    return true
  } catch {
    notify('Cache hors ligne indisponible')
    return false
  }
}
