import { header } from '../../shared/ui.js'
export function createSettings({ root, nav, prefs, play, save, wake, offline }) {
  function options() {
    root.innerHTML = `<section class="single">${header('Réglages')}
  <div class="scroll"><h3>Signaux</h3><article>
  <label>Volume <input type="range" min="0" max="100" data-pref="volume" value="${prefs.volume}"></label>
  ${[
    ['countdown', 'Décompte sonore de 3 s'],
    ['voice', 'Annonces vocales'],
    ['vibrate', 'Vibrations'],
    ['awake', 'Garder l’écran allumé'],
  ]
    .map(
      ([k, v]) =>
        `<label>${v}<input type="checkbox" data-pref="${k}" ${prefs[k] ? 'checked' : ''}></label>`,
    )
    .join('')}
  </article><button data-do="test" class="wide">Écouter le signal</button>
  <h3>Application</h3><article><label>TimerPlus <small id="status">Préparation du cache…</small></label></article>
  <p>Pour installer TimerPlus, utilisez « Installer l’application » ou « Sur l’écran d’accueil » dans le menu du navigateur.</p>
  <p>Les séances restent sur cet appareil. Gardez cette fenêtre ouverte au premier plan pour entendre les alertes. Voix, vibrations et veille dépendent du navigateur.</p></div>${nav()}</section>`

    const status = root.querySelector('#status')
    offline.then((available) => {
      status.textContent = available ? 'Disponible hors connexion' : 'Cache hors ligne indisponible'
    })
    root.querySelector('section').oninput = (e) => {
      const el = e.target
      if (el.dataset.pref) {
        prefs[el.dataset.pref] = el.type === 'range' ? Number(el.value) : el.checked
        save('options', prefs)
        if (el.dataset.pref === 'awake') wake()
      }
    }
  }
  return {
    open: options,
    action(command) {
      if (command === 'test') play('beep')
    },
  }
}
