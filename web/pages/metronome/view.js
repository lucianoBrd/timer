import { icon } from '../../shared/ui.js'
import { presets, timeLabel } from './beat.js'
const choice = (value, label, checked) =>
  `<button data-do="metro:${value}" aria-pressed="${checked}">${label}</button>`

export function view(cfg, nav) {
  const targetText = () => (cfg.target ? timeLabel(cfg.target * 60) : 'Libre')

  const durations = [0, ...new Set([...presets, ...cfg.custom].sort((a, b) => a - b))]
  return `<section id="metro" class="single ${cfg.light ? 'day' : ''}">
      <header><button class="circle" id="metro-reset" data-do="metro:reset" aria-label="Réinitialiser le temps">${icon('reset')}</button>
      <h2>Métronome</h2><button class="circle theme" data-do="metro:theme" aria-label="Mode ${cfg.light ? 'sombre' : 'clair'}">${cfg.light ? '☾' : '☀'}</button></header>
      <div class="scroll">
      <div class="tempo">
        <div id="beats" aria-hidden="true"><i></i><i ${cfg.double ? '' : 'hidden'}></i></div>
        <div class="tempo-value"><button class="circle" data-do="metro:less" aria-label="Diminuer la cadence">−</button>
        <div><strong id="cadence-value">${cfg.cadence}</strong><small>pas / min</small></div>
        <button class="circle" data-do="metro:more" aria-label="Augmenter la cadence">+</button></div>
        <input id="cadence" aria-label="Cadence en pas par minute" type="range" min="70" max="200" step="2" value="${cfg.cadence}">
        <div class="ends"><span>70</span><span>200</span></div>
      </div>
      <article class="metro-clock">
        <div><small>Temps écoulé</small><strong id="metro-time"></strong></div>
        <div><small>Objectif</small><strong>${targetText()}</strong></div>
        <progress id="metro-progress" max="1" ${cfg.target ? '' : 'hidden'}></progress>
      </article>
      <article class="metro-group">
        <div class="mrow"><span>Battement</span><div class="segments">${choice('single', 'Simple', !cfg.double)}${choice('double', 'Double', cfg.double)}</div></div>
        <div class="mrow"><span>Son</span><button class="link" id="metro-listen" data-do="metro:listen"></button></div>
        <div class="segments modes">${[1, 2, 3, 4, 5, 6].map((n) => choice('sound:' + n, n, cfg.sound === n)).join('')}</div>
        <label class="mrow">Volume indépendant<input type="checkbox" id="gain" ${cfg.gain ? 'checked' : ''}></label>
        ${cfg.gain ? `<label class="mrow"><input aria-label="Volume des battements" type="range" id="metro-volume" value="${cfg.volume}" min="0" max="100"><output>${cfg.volume} %</output></label>` : ''}
      </article>
      <article class="metro-group">
        <div class="mrow"><label for="target">Durée</label><select id="target">${durations.map((n) => `<option value="${n}" ${cfg.target === n ? 'selected' : ''}>${n ? timeLabel(n * 60) : 'Libre'}</option>`).join('')}</select></div>
        <div class="mrow"><button id="add-time" class="link" data-do="metro:add">+ Durée personnalisée</button>
        <button class="link" id="remove-time" data-do="metro:remove" ${cfg.custom.includes(cfg.target) ? '' : 'hidden'}>Supprimer</button></div>
      </article>
      </div>
      <footer><button id="metro-toggle" class="primary" data-do="metro:toggle"></button>
      <button id="metro-stop" class="circle" data-do="metro:stop" aria-label="Arrêter le métronome"><span></span></button></footer>
      ${nav()}</section>`
}
