import { icon, settingsButton, toggle } from '../../shared/ui.js'
import { presets, timeLabel } from './beat.js'
const choice = (value, label, checked) =>
  `<button data-do="metro:${value}" aria-pressed="${checked}">${label}</button>`

export function view(cfg, nav) {
  const durations = [0, ...new Set([...presets, ...cfg.custom].sort((a, b) => a - b))]
  return `<section id="metro" class="single activity ${cfg.light ? 'day' : ''}">
      <header><button class="circle" id="metro-reset" data-do="metro:reset" aria-label="Réinitialiser le temps">${icon('reset')}</button>
      <h2>Métronome</h2>${settingsButton('metro', 'Métronome')}</header>
      <div class="scroll">
      <div class="tempo">
        <div id="beats" aria-hidden="true"><i></i><i ${cfg.double ? '' : 'hidden'}></i></div>
        <div class="tempo-value"><button class="circle" data-do="metro:less" aria-label="Diminuer la cadence">${icon('minus')}</button>
        <div><strong id="cadence-value">${cfg.cadence}</strong><small>pas / min</small></div>
        <button class="circle" data-do="metro:more" aria-label="Augmenter la cadence">${icon('plus')}</button></div>
        <div class="cadence-scale">
          <input id="cadence" aria-label="Cadence en pas par minute" type="range" min="70" max="200" step="2" value="${cfg.cadence}">
          <div class="ticks" aria-hidden="true"></div>
          <div class="ends"><span>70</span><span>100</span><span>130</span><span>160</span><span>200</span></div>
        </div>
      </div>
      <h3>Séance</h3>
      <div class="metro-clock metrics">
        <div>Temps écoulé<strong id="metro-time"></strong></div>
        <label><span>Objectif</span><span class="target-value">${cfg.target ? timeLabel(cfg.target * 60) : 'Libre'}${icon('arrow')}</span>
          <select aria-label="Durée cible" id="target">${durations.map((n) => `<option value="${n}" ${cfg.target === n ? 'selected' : ''}>${n ? timeLabel(n * 60) : 'Libre'}</option>`).join('')}</select>
        </label>
      </div>
      <progress id="metro-progress" max="1" ${cfg.target ? '' : 'hidden'}></progress>
      <div class="line"><button id="add-time" class="link" data-do="metro:add">${icon('plus')}Durée personnalisée</button>
        <button class="link" id="remove-time" data-do="metro:remove" ${cfg.custom.includes(cfg.target) ? '' : 'hidden'}>Supprimer</button></div>
      <h3>Battement</h3>
      <div class="choices">${choice('single', 'Simple', !cfg.double)}${choice('double', 'Double', cfg.double)}</div>
      <button class="sound-row" data-do="settings:metro">${icon('sound')}<span>Son ${cfg.sound}</span><small>${cfg.gain ? cfg.volume + ' %' : 'Volume système'}</small>${icon('arrow')}</button>
      </div>
      <footer><button id="metro-toggle" class="primary" data-do="metro:toggle"></button>
      <button id="metro-stop" class="circle" data-do="metro:stop" aria-label="Arrêter le métronome"><span></span></button></footer>
      ${nav()}</section>`
}

export function soundPanel(cfg) {
  return `<h3>Son du battement</h3><article>
  <div class="choices sounds">${[1, 2, 3, 4, 5, 6].map((n) => `<button data-tone="${n}" aria-pressed="${n === cfg.sound}">${n}</button>`).join('')}</div>
  <button class="listen" id="metro-listen"></button></article>
  <h3>Volume</h3><article>${toggle('gain', 'Volume indépendant', cfg.gain)}
  <label id="volume-control" ${cfg.gain ? '' : 'hidden'}><input aria-label="Volume des battements" type="range" id="metro-volume" value="${cfg.volume}" min="0" max="100"><output>${cfg.volume} %</output></label></article>
  <h3>Apparence</h3><article>${toggle('light', 'Thème clair', cfg.light)}</article>`
}
