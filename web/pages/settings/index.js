import { header, icon, circle, toggle, esc } from '../../shared/ui.js'

export function createSettings({
  root,
  modal,
  nav,
  prefs,
  panels,
  save,
  wake,
  offline,
  canReload,
  audio,
  onMixChange,
}) {
  function showUpdate() {
    const button = root.querySelector('#update')
    if (!button) return
    button.textContent = 'Appliquer la mise à jour'
    button.disabled = false
    root.querySelector('#update-result').textContent = 'Nouvelle version prête'
  }
  offline.onUpdate = showUpdate

  function mixHint() {
    if (!audio.supportsPlayback)
      return prefs.mixMusic
        ? 'Les commandes restent libres pour votre lecteur. Le mixage dépend du navigateur.'
        : 'Lecture écran verrouillé selon le navigateur. La musique peut se couper.'
    return prefs.mixMusic
      ? 'Sur iPhone, gardez l’écran allumé et le mode silencieux désactivé. Pour verrouiller l’écran, décochez cette option.'
      : 'Lecture écran verrouillé pour les minuteurs et le métronome. La musique peut se couper.'
  }
  function open() {
    root.innerHTML = `<section class="single activity" id="settings">${header('Réglages')}
      <div class="scroll">
        <h3>Général</h3>
        <article>${toggle('awake', '<span>Garder l’écran allumé<small>Pendant les séances</small></span>', prefs.awake)}
        ${toggle('mixMusic', `<span>Garder ma musique<small id="mix-hint">${mixHint()}</small></span>`, prefs.mixMusic)}</article>
        <h3>Par activité</h3>
        ${panels
          .map(
            ({ id, title, symbol, summary }) => `
          <button class="preference-row" data-do="settings:${id}" aria-haspopup="dialog">
            ${icon(symbol)}<span><strong>${title}</strong><small>${esc(summary())}</small></span>${icon('arrow')}
          </button>`,
          )
          .join('')}
        <h3>Application</h3>
        <details><summary><img src="./timer-192.png" alt="" width="40" height="40"><strong>Timer</strong><small id="status">Préparation du cache…</small>${icon('arrow')}</summary>
        <p>Pour installer Timer, choisissez « Installer l’application » ou « Sur l’écran d’accueil » dans le menu du navigateur.</p>
        <p>Les données restent sur cet appareil. La lecture en arrière-plan, la voix, les vibrations et la veille dépendent du navigateur.</p></details>
        <div class="updates">
          <small id="version"></small>
          <button id="update" disabled>Vérifier les mises à jour</button>
          <small id="update-result" role="status"></small>
        </div>
      </div>${nav()}</section>`
    const status = root.querySelector('#status')
    const button = root.querySelector('#update')
    const result = root.querySelector('#update-result')
    const version = document.documentElement.dataset.version
    root.querySelector('#version').textContent = version ? 'Version ' + version.slice(0, 8) : ''
    offline.ready.then((registration) => {
      status.textContent = registration ? 'Disponible hors connexion' : 'Cache hors ligne indisponible'
      status.classList.toggle('ready', !!registration)
      button.disabled = !registration
      if (offline.updated) showUpdate()
    })
    button.onclick = async () => {
      if (offline.updated) {
        if (canReload()) return location.reload()
        result.textContent = 'Mettez la séance en pause avant de continuer.'
        return
      }
      button.disabled = true
      result.textContent = 'Vérification en cours…'
      try {
        await offline.check()
        if (!offline.updated) result.textContent = 'Timer est à jour.'
      } catch {
        result.textContent = 'Vérification impossible. Vérifiez votre connexion et réessayez.'
      } finally {
        button.disabled = false
      }
    }
    root.querySelector('[data-pref="awake"]').onchange = (event) => {
      prefs.awake = event.target.checked
      save('options', prefs)
      wake()
    }
    root.querySelector('[data-pref="mixMusic"]').onchange = (event) => {
      prefs.mixMusic = event.target.checked
      save('options', prefs)
      onMixChange()
      root.querySelector('#mix-hint').textContent = mixHint()
    }
  }

  // Both entry points mount the same controls without navigating away from a session.
  function action(id) {
    const panel = panels.find((p) => p.id === id)
    if (!panel) return
    modal.innerHTML = `<div class="preferences">
      <header><h2 id="panel-title">${panel.title}</h2>${circle('cancel', 'Fermer', 'close')}</header>
      <div class="panel-content"></div></div>`
    modal.setAttribute('aria-labelledby', 'panel-title')
    const cleanup = panel.mount(modal.querySelector('.panel-content'))
    modal.addEventListener(
      'close',
      () => {
        cleanup?.()
        modal.removeAttribute('aria-labelledby')
        const summary = root.querySelector('#settings [data-do="settings:' + id + '"] small')
        if (summary) summary.textContent = panel.summary()
      },
      { once: true },
    )
    modal.showModal()
  }
  return { open, action }
}
