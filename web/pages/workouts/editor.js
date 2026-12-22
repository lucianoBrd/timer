import { createDraft, changeBlocks, draftError } from './draft.js'
import { $, esc, header, btn, circle, icon } from '../../shared/ui.js'
import { colors, isStopwatch } from './config.js'

export function createEditor({ root, sounds, notify, confirmAction, play, onSave, onCancel }) {
  let draft
  const field = (label, key, value, min = 0, max = 3599) =>
    `<label>${label}<input type="number" required min="${min}" max="${max}" data-key="${key}" value="${value}"></label>`
  const textField = (key, value, label) =>
    `<input type="text" data-key="${key}" aria-label="${label}" placeholder="${label}" maxlength="60" ${key === 'note' ? '' : 'required pattern=".*[^ ].*"'} value="${esc(value || '')}">`
  const soundNames =
    'Corne de brume|Bip|Gong|Cloche de boxe|Gong de boxe|Bip aigu|Gong chinois|Décompte|Bip court|Sonnerie|Buzzer|Sifflet de gym|Hockey|Méditation|Arbitre|Arbitre long|Bip long|Corne|Sifflet|Tic-tac'.split(
      '|',
    )
  const soundList = (key, value) =>
    `<select aria-label="Son" data-key="${key}">${[...sounds, 'none'].map((s, i) => `<option value="${s}" ${value === s ? 'selected' : ''}>${soundNames[i] || 'Silence'}</option>`).join('')}</select>`
  const colorList = (key, value) =>
    `<select class="color" aria-label="Couleur" style="background:${colors[value]}" data-key="${key}">${Object.keys(
      colors,
    )
      .map(
        (s, i) =>
          `<option style="background:${colors[s]}" value="${s}" ${value === s ? 'selected' : ''}>${['Vert', 'Rouge', 'Jaune', 'Orange', 'Bleu', 'Rose'][i]}</option>`,
      )
      .join('')}</select>`
  function editor(scroll) {
    const y = $('.scroll')?.scrollTop || 0

    root.innerHTML = `<form class="single">${header('Modifier la séance', circle('discard', 'Annuler', 'close'), btn('save', 'Enregistrer', icon('check'), 'circle lime'))}
    <div class="scroll"><h3>Nom</h3><div class="line">${textField('title', draft.title, 'Nom du minuteur')}${colorList('color', draft.color)}</div>${textField('note', draft.note, 'Description facultative')}
    <h3>Départ</h3>${field('Préparation (s)', 'prepare', draft.prepare)}
    ${
      isStopwatch(draft)
        ? field('Signal toutes les (s)', 'lapTime', draft.lapTime, 1) +
          soundList('soundScheme', draft.soundScheme)
        : `
    ${draft.blocks
      .map(
        (
          b,
          i,
        ) => `<h3>Bloc ${i + 1} ${i ? btn('up:' + i, 'Monter le bloc', '↑', 'mini') : ''} ${btn('remove:' + i, 'Supprimer le bloc', 'Supprimer', 'mini')}</h3>
    <article>${b.steps
      .map((s, j) => {
        const key = `blocks.${i}.steps.${j}.`
        return `<div class="step"><div class="line">${colorList(key + 'color', s.color || (s.role === 'rest' ? 'red' : 'green'))}${textField(key + 'name', s.name, 'Intervalle')}${btn('delete:' + i + ':' + j, 'Retirer cet intervalle', icon('close'), 'mini')}</div>
      <div class="line">${soundList(key + 'sound', s.sound)}${field('Sec.', key + 'seconds', s.seconds, 1)}</div></div>`
      })
      .join('')}
    ${field('Répétitions', 'blocks.' + i + '.repeat', b.repeat, 1, 99)}
    ${btn('append:' + i, 'Ajouter un intervalle', '+ Intervalle', 'wide')}</article>`,
      )
      .join('')}
    <div class="line"><button data-do="block" class="wide">+ Intervalle seul</button><button data-do="round" class="wide">+ Round</button></div>
    <h3>Enchaînement</h3>${field('Cycles', 'cycles', draft.cycles, 1, 99)}${field('Entre les cycles (s)', 'restBetweenCycles', draft.restBetweenCycles)}${field('Récupération (s)', 'cooldown', draft.cooldown)}`
    }</div>
    <footer><button class="primary" data-do="save">Enregistrer</button></footer></form>`
    $('.scroll').scrollTop = scroll ? $('.scroll').scrollHeight : y
    $('form').oninput = (e) => updateField(e.target)
    $('form').onsubmit = (e) => {
      e.preventDefault()
      storeDraft()
    }
  }
  function storeDraft() {
    if (!$('form').reportValidity()) return
    const error = draftError(draft)
    if (error) return notify(error)

    onSave(draft)
  }
  function updateField(el) {
    if (!el.dataset.key) return
    const path = el.dataset.key.split('.'),
      key = path.pop()
    const object = path.reduce((obj, k) => obj[k], draft)
    object[key] = el.type === 'number' ? Number(el.value) : el.value
    if (key === 'color') el.style.background = colors[el.value]
    if (key === 'sound' || key === 'soundScheme') play(el.value)
  }
  function open(timer) {
    draft = createDraft(timer)
    editor()
    $('.scroll').scrollTop = 0
  }
  function action(command, index, stepIndex) {
    if (command === 'save') return storeDraft()
    if (command === 'discard')
      return confirmAction('Abandonner les modifications ?', () => onCancel(Boolean(draft.id)))
    changeBlocks(draft.blocks, command, Number(index), Number(stepIndex))
    editor(command === 'block' || command === 'round')
  }
  return { open, action }
}
