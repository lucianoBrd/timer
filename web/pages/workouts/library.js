import { $, esc, header, btn, circle, icon, settingsButton } from '../../shared/ui.js'
import { format } from '../../shared/time.js'
import { colors, isStopwatch } from './config.js'
import { plan } from './clock.js'

export function createLibrary({ root, nav, workouts, read, save, notify, confirmAction }) {
  const mine = read('library', [])
  let current,
    tab,
    filter = '',
    screen
  const describe = (t) =>
    t.note ||
    (isStopwatch(t)
      ? 'Temps libre · signal ' + format(t.lapTime)
      : t.blocks.length === 1
        ? (t.blocks[0].repeat > 1 ? t.blocks[0].repeat + ' × ' : '') +
          t.blocks[0].steps.map((s) => s.seconds + ' s').join(' / ') +
          (t.cycles > 1 ? ' · ' + t.cycles + ' cycles' : '')
        : t.blocks.length + ' blocs · ' + t.cycles + ' cycle' + (t.cycles > 1 ? 's' : ''))
  const list = () => (tab === 'mine' ? mine : workouts)
  const norm = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
  function cards() {
    const groups = Map.groupBy(
      list().filter((t) => norm(t.title + ' ' + t.group + ' ' + describe(t)).includes(norm(filter))),
      (t) => (tab === 'models' ? t.group : 'Favoris'),
    )
    return (
      Array.from(
        groups,
        ([group, items]) =>
          `<h3>${group}</h3>${items
            .map(
              (t) => `
    <button class="card ${current?.id === t.id ? 'chosen' : ''}" style="--c:${colors[t.color]}" data-do="select:${t.id}">
      <span class="time">${isStopwatch(t) ? '∞' : format(plan(t).duration)}</span><strong>${esc(t.title)}</strong>
      <small>${esc(describe(t))}</small><span class="arrow">›</span>
    </button>`,
            )
            .join('')}`,
      ).join('') ||
      `<p class="empty">${filter ? 'Aucun résultat' : 'Touchez le cœur d’un modèle pour le retrouver ici ou créez votre propre minuteur.'}</p>`
    )
  }
  function renderList() {
    screen = 'list'
    root.innerHTML = `<div class="shell"><section class="library">
    ${header(tab === 'models' ? 'Modèles' : 'Mes minuteurs', circle('search', 'Rechercher', 'search'), settingsButton('timers', 'Minuteurs'))}
    <input type="search" id="search" placeholder="Rechercher une séance" aria-label="Rechercher une séance" ${filter ? '' : 'hidden'} value="${esc(filter)}">
    <div id="cards">${cards()}</div>
    ${btn('new', 'Nouveau minuteur', icon('plus'), 'fab circle')}${nav(tab)}</section>
    <section class="detail">${current ? preview() : '<p class="empty">Choisissez une séance</p>'}</section></div>`
    $('#search').oninput = (e) => {
      filter = e.target.value
      $('#cards').innerHTML = cards()
    }
  }
  const row = (name, seconds, color) =>
    `<div class="row"><i style="background:${colors[color]}"></i><b>${esc(name)}</b><strong>${format(seconds)}</strong></div>`
  function favorite() {
    return mine.some((x) => x.id === current.id || x.source === current.id)
  }
  function preview() {
    const t = current
    return `${header(t.title, circle('back', 'Retour', 'back'), circle('edit', 'Modifier', 'edit'))}
    <div class="scroll"><div class="summary" style="--c:${colors[t.color]}"><strong>${isStopwatch(t) ? '∞' : format(plan(t).total)}</strong><span>${isStopwatch(t) ? 'Chronomètre' : 'Temps total'}<small>${esc(describe(t))}</small></span></div>
    ${t.prepare ? row('Préparation', t.prepare, 'yellow') : ''}
    ${t.blocks.map((block, i) => `<h3>Bloc ${i + 1} <span>× ${block.repeat}</span></h3><article>${block.steps.map((s) => row(s.name, s.seconds, s.color || (s.role === 'rest' ? 'red' : 'green'))).join('')}</article>`).join('')}
    ${isStopwatch(t) ? row('Signal périodique', t.lapTime, 'magenta') : ''}
    ${t.cycles > 1 ? `<h3>${t.cycles} cycles</h3>${row('Entre les cycles', t.restBetweenCycles, 'orange')}` : ''}
    ${t.cooldown ? row('Récupération', t.cooldown, 'blue') : ''}</div>
    <footer>${circle('edit', 'Personnaliser', 'settings')}${btn('start', 'Démarrer', 'Démarrer', 'primary')}${btn('favorite', favorite() ? 'Retirer de mes minuteurs' : 'Ajouter à mes minuteurs', icon('heart'), 'circle ' + (favorite() ? 'liked' : ''))}</footer>`
  }
  function show() {
    screen = 'preview'
    if ($('.shell')) {
      $('.shell').classList.add('opened')
      $('.detail').innerHTML = preview()
      for (const card of document.querySelectorAll('.card'))
        card.classList.toggle('chosen', card.dataset.do === 'select:' + current.id)
    } else root.innerHTML = '<section class="single">' + preview() + '</section>'
  }

  function open(id) {
    tab = id
    filter = ''
    current = list()[0]
    renderList()
  }
  function select(timer) {
    current = timer
    show()
  }
  function saveWorkout(draft) {
    const index = mine.findIndex((t) => t.id === draft.id)
    if (index < 0) {
      draft.id = crypto.randomUUID()
      mine.unshift(draft)
    } else {
      delete draft.source
      mine[index] = draft
    }
    save('library', mine)
    current = draft
    tab = 'mine'
    filter = ''
    show()
    notify('Enregistré dans Mes minuteurs')
  }

  function action(command, id) {
    switch (command) {
      case 'search':
        $('#search').hidden = !$('#search').hidden
        if ($('#search').hidden) {
          filter = ''
          $('#search').value = ''
          $('#cards').innerHTML = cards()
        } else $('#search').focus()
        break
      case 'select':
        current = list().find((t) => t.id === id)
        show()
        break
      case 'back':
        renderList()
        break
      case 'favorite':
        if (favorite())
          confirmAction('Retirer ce minuteur de votre bibliothèque ?', () => {
            mine.splice(
              mine.findIndex((t) => t.id === current.id || t.source === current.id),
              1,
            )
            save('library', mine)
            if (tab === 'mine') current = mine[0]
            renderList()
          })
        else {
          mine.unshift({ ...current, source: current.id, id: crypto.randomUUID() })
          save('library', mine)
          show()
          notify('Ajouté à Mes minuteurs')
        }
        break
    }
  }
  return {
    open,
    select,
    action,
    show,
    renderList,
    saveWorkout,
    get current() {
      return current
    },
    get screen() {
      return screen
    },
  }
}
