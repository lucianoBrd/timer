import { icon, toggle } from '../../shared/ui.js'

export function timerPreferences({ prefs, play, save }) {
  return {
    summary: () =>
      [
        `Volume ${prefs.volume} %`,
        prefs.countdown && 'Décompte 3 s',
        prefs.voice && 'Voix',
        prefs.vibrate && 'Vibrations',
      ]
        .filter(Boolean)
        .join(' · '),
    mount(panel) {
      panel.innerHTML = `<h3>Signal sonore</h3>
        <article><label>Volume<input type="range" min="0" max="100" data-pref="volume" value="${prefs.volume}"><output>${prefs.volume} %</output></label>
        <button class="listen">${icon('sound')}Écouter le signal</button></article>
        <h3>Changements de phase</h3>
        <article>${toggle('countdown', 'Décompte sonore de 3 s', prefs.countdown)}
        ${toggle('voice', 'Annonces vocales', prefs.voice)}
        ${toggle('vibrate', 'Vibrations', prefs.vibrate)}</article>`
      const listen = panel.querySelector('.listen')
      listen.disabled = !prefs.volume
      listen.onclick = () => play('beep')
      panel.oninput = ({ target }) => {
        prefs[target.dataset.pref] = target.type === 'range' ? Number(target.value) : target.checked
        panel.querySelector('output').textContent = prefs.volume + ' %'
        listen.disabled = !prefs.volume
        save('options', prefs)
      }
    },
  }
}
