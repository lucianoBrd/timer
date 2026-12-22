import { icon, settingsButton } from '../../shared/ui.js'
import { format } from '../../shared/time.js'
import { exercises, dayId, stats } from './breath.js'
export const button = (key, text, cls = '') =>
  `<button type="button" class="${cls}" data-do="coherence:${key}">${text}</button>`
const titleFor = (c) =>
  exercises.find(([, a, b]) => a === c.inhale && b === c.exhale)?.[0] || 'Respiration personnalisée'
export const field = (key, label, value, max, step = 1) =>
  `<label>${label}<input required type="number" min="1" max="${max}" step="${step}" name="${key}" value="${value}"></label>`
export const dateLabel = (date) =>
  new Date(date).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

function landscape() {
  return `<div class="sky" aria-hidden="true">
    <div class="stars"></div><div class="sunpath"><div id="sun"></div></div>
    <svg viewBox="0 0 400 150" preserveAspectRatio="none">
      <path fill="#688796" d="M0 24L61 49 90 44 156 82 245 68 321 27 345 29 400 4V150H0Z"/>
      <path fill="#426d7c" d="M0 0L42 33 65 34 134 76 185 88 209 86 269 78 333 52 365 53 400 27V150H0Z"/>
      <path fill="#234e61" d="M0 44Q51 56 93 81L175 97H238L308 82Q360 67 400 39V150H0Z"/>
      <path fill="#193e50" d="M0 94H400V150H0Z"/>
      <path fill="#84c9c4" opacity=".55" d="M0 95H400V98H0ZM33 108H103V109H33ZM263 119H354V120H263ZM81 138H125V139H81Z"/>
      <path fill="#ffda91" opacity=".8" d="M156 95H244L217 98H170ZM178 102H233V104H178ZM169 109H219V111H169ZM187 116H226V118H187ZM181 125H212V126H181ZM198 136H216V137H198Z"/>
    </svg>
  </div>`
}

export function main(cfg, session, playing) {
  const controls = session
    ? `<div class="breath-status"><div>Temps restant<strong id="breath-time"></strong></div><div>Respirations restantes<strong id="breath-count"></strong></div></div>
      <progress id="breath-progress" max="1"></progress><p id="breath-tip"></p>`
    : `<div class="breath-config"><button data-do="coherence:config" class="breath-title"><strong>${titleFor(cfg)}</strong>${icon('edit')}</button>
      <div class="breath-values"><button data-do="coherence:config">Inspiration<b>${cfg.inhale} s</b></button>
      <button data-do="coherence:config">Expiration<b>${cfg.exhale} s</b></button>
      <button data-do="coherence:config">Durée<b>${cfg.minutes} min</b></button></div>
      <h3>Exercices</h3><div class="breath-presets">${exercises.map(([name, a, b], i) => `<button data-do="coherence:preset:${i}" aria-pressed="${a === cfg.inhale && b === cfg.exhale}"><span>${name}</span><b>${a}/${b}</b></button>`).join('')}</div>
      <h3>Durée</h3><div class="breath-quick choices">${[1, 3, 5, 10, 15].map((m) => `<button data-do="coherence:minutes:${m}" aria-pressed="${cfg.minutes === m}">${m} min</button>`).join('')}</div></div>`
  return `<header>${session ? '<div></div>' : button('reminders', icon('bell'), 'circle')}<h2>Cohérence</h2>${settingsButton('coherence', 'Cohérence')}</header>
      <div class="scroll"><div class="breath-stage ${session ? 'breathing' : ''}">${landscape()}
      ${session ? '<div class="breath-instruction"><strong id="breath-phase" aria-live="polite"></strong><span id="breath-sec"></span></div>' : '<div class="breath-caption">Inspirez à la montée · Expirez à la descente</div>'}</div>
      ${controls}</div>
      <footer>${button('toggle', icon(playing ? 'pause' : 'play') + (playing ? 'Pause' : session ? 'Reprendre' : 'Commencer'), 'primary')}
      ${session ? button('stop', 'Finir', 'text-action') : button('journal', icon('journal'), 'circle')}</footer>`
}
export function journal(entries, month, selected) {
  const totals = stats(entries)
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const monthStart = dayId(first)
  const subset = entries.filter((s) =>
    selected !== null
      ? dayId(s.date) === selected
      : dayId(s.date) >= monthStart && dayId(s.date) < monthStart + count,
  )
  const week = Array.from({ length: 7 }, (_, i) => dayId(Date.now()) - 6 + i)
  const max = Math.max(1, ...week.map((k) => totals.days.get(k) || 0))
  return `<header>${button('home', icon('back'), 'circle')}<h2>Mon journal</h2>${button('export', 'Exporter', 'text-action')}</header><div class="scroll">
      <div class="breath-stats">${[
        [entries.length, 'Séances'],
        [format(totals.seconds), 'Temps total'],
        [totals.breaths, 'Respirations'],
        [totals.days.size, 'Jours'],
        [totals.current, 'Jours de suite'],
        [totals.best, 'Record'],
      ]
        .map(([n, l]) => `<div><strong>${n}</strong>${l}</div>`)
        .join('')}</div>
      <h3>7 derniers jours</h3><div class="week-bars">${week.map((day) => `<div><small>${format(totals.days.get(day) || 0)}</small><i style="height:${3 + (48 * (totals.days.get(day) || 0)) / max}px"></i>${new Date(day * 86400000).toLocaleDateString('fr-FR', { timeZone: 'UTC', weekday: 'short' })}</div>`).join('')}</div>
      <div class="line">${button('prev', '‹', 'circle')}${button('month', first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}${button('next', '›', 'circle')}</div>
      <div class="breath-calendar">${[...'LMMJVSD'].map((x) => '<span>' + x + '</span>').join('')}${'<span></span>'.repeat((first.getDay() + 6) % 7)}
      ${Array.from({ length: count }, (_, i) => button('day:' + (monthStart + i), i + 1, (totals.days.has(monthStart + i) ? 'recorded ' : '') + (selected === monthStart + i ? 'picked' : ''))).join('')}</div>
      <h3>${selected === null ? 'Mois' : 'Journée'} · ${format(subset.reduce((s, e) => s + e.seconds, 0))}</h3>
      ${subset.map((s) => button('entry:' + s.date, `<span>${dateLabel(s.date)}<small>${titleFor(s)} · ${s.inhale}/${s.exhale}</small></span><b>${format(s.seconds)}</b>`, 'record')).join('') || '<p>Aucune séance sur cette période.</p>'}</div>`
}
export function alarms(reminders) {
  return `<header>${button('home', icon('back'), 'circle')}<h2>Rappels</h2><div></div></header>
      <div class="scroll"><p>Les rappels quotidiens fonctionnent tant que Timer reste actif. Importez le fichier dans votre calendrier pour recevoir les rappels même après fermeture.</p>
      ${reminders.map((t, i) => `<div class="record"><b>${t}</b>${button('remove:' + i, 'Supprimer')}</div>`).join('')}
      <form id="new-reminder"><label>Heure<input type="time" required value="09:00" name="time"></label>
      <footer><button class="primary">Ajouter</button></footer></form>
      ${reminders.length ? button('calendar', 'Exporter au calendrier', 'wide') : ''}
      ${'Notification' in window && Notification.permission === 'default' ? button('permission', 'Activer les notifications', 'text-action') : ''}</div>`
}
