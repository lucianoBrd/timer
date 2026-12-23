export function registerOffline(notify, canReload) {
  const workers = navigator.serviceWorker
  const offline = { ready: register(), updated: false, check }
  let controller = workers?.controller
  let lastCheck = Date.now()
  let touched = false
  // Never reload over an edit, a restored session or a running metronome.
  for (const type of ['pointerdown', 'keydown', 'input', 'click'])
    document.addEventListener(type, () => (touched = true), { once: true, capture: true })

  workers?.addEventListener('controllerchange', () => {
    const previous = controller
    controller = workers.controller
    if (!previous || !controller || previous === controller) return
    offline.updated = true
    if (!touched && !document.hidden && canReload()) return location.reload()
    offline.onUpdate?.()
    notify('Mise à jour prête dans Réglages')
  })

  async function register() {
    if (!workers) return null
    try {
      await workers.register('./sw.js', { updateViaCache: 'none' })
      return await workers.ready
    } catch {
      notify('Cache hors ligne indisponible')
      return null
    }
  }

  async function check() {
    const registration = await offline.ready
    if (!registration || !navigator.onLine) throw new Error('Vérification indisponible')
    lastCheck = Date.now()
    await registration.update()
    const worker = registration.installing || registration.waiting
    if (!worker) return
    await new Promise((resolve, reject) => {
      function changed() {
        if (worker.state === 'activated') resolve()
        else if (worker.state === 'redundant') reject(new Error('Installation impossible'))
        else return
        worker.removeEventListener('statechange', changed)
      }
      worker.addEventListener('statechange', changed)
      changed()
    })
  }
  // Opening the iPhone icon can resume an existing page without navigation.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !offline.updated && Date.now() - lastCheck > 60000) check().catch(() => {})
  })
  return offline
}
