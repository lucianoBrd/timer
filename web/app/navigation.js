import { btn, icon } from '../shared/ui.js'

// A page owns its local actions. A qualified action (e.g. metro:toggle)
// can also reach a background page without changing the selected tab.
export function createNavigation(tabs) {
  const routes = new Map()
  for (const { id, page } of tabs) {
    if (!id || id.includes(':') || routes.has(id) || typeof page?.open !== 'function')
      throw new Error('Onglet invalide ' + id)
    routes.set(id, page)
  }
  let selected
  function open(id) {
    const page = routes.get(id)
    if (!page) throw new Error('Onglet inconnu ' + id)
    if (id !== selected) routes.get(selected)?.leave?.()
    else if (page.keepOnReselect) return
    selected = id
    page.open(id)
  }
  function dispatch(command) {
    const [key, ...args] = command.split(':')
    if (!routes.has(key)) return routes.get(selected)?.action?.(key, ...args)
    if (args.length) return routes.get(key).action?.(...args)
    open(key)
  }
  function shortcut(code) {
    const page = routes.get(selected)
    if (code === 'Space') page?.space?.()
    if (code === 'Escape') page?.escape?.()
  }
  function nav(active = selected) {
    return (
      '<nav>' +
      tabs
        .map(({ id, title, label = title, symbol = id }) =>
          btn(id, title, icon(symbol) + label, id === active ? 'active' : ''),
        )
        .join('') +
      '</nav>'
    )
  }
  return { open, dispatch, shortcut, nav }
}

export function listen({ navigation, unlock, modal }) {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-do]')
    if (!button) return
    event.preventDefault()
    const command = button.dataset.do
    if (command === 'cancel') return modal.close()
    unlock()
    navigation.dispatch(command)
  })
  document.addEventListener('pointerdown', unlock, { once: true })
  document.addEventListener('keydown', (event) => {
    if (modal.open || event.target.matches('input,select,button,textarea') || event.repeat) return
    if (event.code === 'Space') {
      event.preventDefault()
      unlock()
    }
    navigation.shortcut(event.code)
  })
}
