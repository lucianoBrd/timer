import { format } from '../../shared/time.js'
import { icon } from '../../shared/ui.js'
import { distances, calculatePace, parseValue } from './model.js'
const empty = { meters: '', hours: '', minutes: '', seconds: '', split: '400' }
const pad = (n) => String(n).padStart(2, '0')
const field = (key, label, placeholder, unit = '', decimal = true) => `<label class="pace-field">
  <span>${label}</span><span class="pace-box"><input name="${key}" aria-label="${label}" inputmode="${decimal ? 'decimal' : 'numeric'}" autocomplete="off" placeholder="${placeholder}">${unit ? '<span class="pace-unit">' + unit + '</span>' : ''}</span>
</label>`

export function createPace({ root, read, save, nav }) {
  return {
    open() {
      root.innerHTML = `<section class="single" id="pace">
    <header><div></div><h2>Vitesse & allure</h2><button class="circle" id="pace-clear" aria-label="Réinitialiser le calcul">${icon('reset')}</button></header>
    <div class="scroll"><form id="pace-form" novalidate>
      <div class="pace-picks">${distances.map(([meters, title]) => `<button type="button" data-meters="${meters}">${title}</button>`).join('')}</div>
      ${field('meters', 'Distance de la course', 'Distance', 'm')}
      <fieldset><legend>Chrono réalisé ou estimé</legend><div class="pace-clock">
        ${field('hours', 'Heures', '00', '', false)}${field('minutes', 'Minutes', '00', '', false)}${field('seconds', 'Secondes', '00')}
      </div></fieldset>
      <small id="pace-error" role="alert"></small>
      <button type="submit" class="primary">Calculer</button>
      <div class="pace-results" aria-live="polite">
        <div>Vitesse moyenne<strong id="pace-speed">—</strong>km/h</div>
        <div>Allure<strong id="pace-km">—</strong>min/km</div>
      </div>
      <div class="pace-leg">
        <h3>Temps de passage</h3>
        <div>${field('split', 'Distance de passage', '400', 'm')}
        <strong id="pace-split" aria-live="polite">—</strong></div>
        <small id="split-error" role="alert"></small>
      </div>
    </form></div>${nav()}</section>`
      const form = root.querySelector('#pace-form')
      const fields = form.elements
      const set = (id, value) => {
        root.querySelector('#' + id).textContent = value
      }
      const picks = form.querySelectorAll('[data-meters]')
      function update(submitted = false) {
        const values = Object.fromEntries(new FormData(form))
        const result = calculatePace(values)
        const { errors, speed, pace, splitSeconds } = result
        const hasTime = Boolean(values.hours || values.minutes || values.seconds)
        if (!submitted && !hasTime) delete errors.minutes
        if (!submitted && !values.meters) delete errors.meters
        const invalid = Object.keys(errors)
        for (const key of Object.keys(empty))
          fields[key].setAttribute('aria-invalid', String(invalid.includes(key)))
        for (const button of picks)
          button.setAttribute(
            'aria-pressed',
            String(Number(button.dataset.meters) === parseValue(values.meters)),
          )
        set('pace-error', errors[invalid.find((key) => key !== 'split')] || '')
        set('split-error', errors.split || '')
        set('pace-speed', speed?.replace('.', ',') ?? '—')
        set('pace-km', pace === undefined ? '—' : Math.floor(pace / 60) + ':' + pad(pace % 60))
        set('pace-split', splitSeconds === undefined ? '—' : format(splitSeconds))
        if (submitted) {
          if (invalid.length) fields[invalid[0]].focus()
          else {
            document.activeElement?.blur()
            form.querySelector('.pace-leg').scrollIntoView({ block: 'nearest' })
          }
        }
        save('pace', values)
      }
      function fill(data) {
        for (const key of Object.keys(empty)) fields[key].value = data[key] ?? empty[key]
        update()
      }
      for (const button of picks)
        button.onclick = () => {
          fields.meters.value = button.dataset.meters
          update()
        }
      form.oninput = () => update()
      form.onsubmit = (e) => {
        e.preventDefault()
        update(true)
      }
      root.querySelector('#pace-clear').onclick = () => fill(empty)
      fill(read('pace', empty))
    },
  }
}
