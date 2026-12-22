import { icon, toggle } from '../../shared/ui.js'

export function timerPreferences({ prefs, audio, play, save, syncPlayback }) {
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
        ${prefs.mixMusic ? '<p>« Garder ma musique » est activé dans Réglages. Si la musique se coupe, désactivez les annonces vocales.</p>' : audio.supportsPlayback ? '<p>Son en mode silencieux. Pour écouter de la musique en même temps, activez « Garder ma musique » dans Réglages.</p>' : ''}
        <h3>Changements de phase</h3>
        <article>${toggle('countdown', 'Décompte sonore de 3 s', prefs.countdown)}
        ${toggle('voice', 'Annonces vocales', prefs.voice)}
        ${toggle('vibrate', 'Vibrations', prefs.vibrate)}</article>`
      const listen = panel.querySelector('.listen')
      listen.disabled = !prefs.volume
      listen.onclick = () => {
        audio.unlock()
        play('beep')
      }
      panel.oninput = ({ target }) => {
        prefs[target.dataset.pref] = target.type === 'range' ? Number(target.value) : target.checked
        panel.querySelector('output').textContent = prefs.volume + ' %'
        listen.disabled = !prefs.volume
        syncPlayback()
        save('options', prefs)
      }
    },
  }
}
