import { $ } from './ui.js'
let noticeTimer
export function notify(text) {
  $('#notice').textContent = text
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => ($('#notice').textContent = ''), 2500)
}
export function confirmAction(message, callback) {
  const modal = $('#modal')
  modal.innerHTML = `<p>${message}</p><footer><button data-do="cancel">Annuler</button><button id="yes" class="primary">Confirmer</button></footer>`
  $('#yes').onclick = () => {
    modal.close()
    callback()
  }
  modal.showModal()
}
