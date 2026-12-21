import {plan,format,locate,elapsed} from './clock.js'
import {createMetronome} from './metronome.js'
import {createCoherence} from './coherence.js'
import {showPace} from './pace.js'

const {workouts,sounds}=await (await fetch('./catalog.json')).json()
const $=q=>document.querySelector(q)
const root=$('#app'), modal=$('#modal')
const read=(key,fallback)=>JSON.parse(localStorage.getItem('tp2.'+key)??'null')??fallback
const save=(key,data)=>localStorage.setItem('tp2.'+key,JSON.stringify(data))
const mine=read('library',[])
const prefs=read('options',{volume:70,voice:false,vibrate:false,countdown:true,awake:true})
let run=read('active',null), current=workouts[0], tab='models', screen='list', draft, filter='', offline=false
const colors={green:'#a6ff38',red:'#ff493d',yellow:'#fffb42',orange:'#ff982d',blue:'#4196ff',magenta:'#e657ff'}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const paths={
 pace:'M3 18a10 10 0 1 1 18 0H3ZM12 14l5-6M5 12h1m1-5 1 1m4-4v2m6 6h1',
 coherence:'M2 18h20M6 15a6 6 0 0 1 12 0M12 3v3M3 7l2 2M21 7l-2 2M5 21h14',
 metro:'M4 20h16l-5-17H9L4 20ZM12 17l8-12M6 17h12',
 heart:'M12 21 3 12C-2 5 7 0 12 6 17 0 26 5 21 12Z',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 models:'M13 2l-9 12h7l-1 8 10-13h-8z',
 settings:'M3 6h4m4 0h10M3 18h10m4 0h4M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 close:'M5 5l14 14M5 19 19 5',plus:'M4 12h16M12 4v16',next:'M5 6l6 6-6 6m8-12 6 6-6 6',
 play:'M6 3l14 9-14 9Z',pause:'M7 5v14h2V5zM15 5v14h2V5z',
 edit:'M4 16 16 4l4 4L8 20H4zM14 6l4 4',back:'M19 12H5m7-7-7 7 7 7',
 check:'M3 12l6 6L21 5',reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
 sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14'
}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}" fill="${['play','pause'].includes(k)?'currentColor':'none'}"/></svg>`
const btn=(action,label,content,cls='circle')=>`<button class="${cls}" data-do="${action}" aria-label="${label}" title="${label}">${content}</button>`
const circle=(action,label,key)=>btn(action,label,icon(key))
let noticeTimer
function notify(text){
  $('#notice').textContent=text
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>$('#notice').textContent='',2500)
}
const tabs=[
  ['mine','Mes minuteurs','heart'],['models','Modèles','models'],['metro','Métronome','metro'],
  ['coherence','Cohérence','coherence'],['pace','Allure','pace'],['settings','Réglages','settings']
]
const nav=()=>`<nav>${tabs.map(([id,title,key])=>btn(id,title,icon(key)+(id==='mine'?'Minuteurs':title),id===tab?'active':'')).join('')}</nav>`
const sw=t=>t.mode==='stopwatch'
const describe=t=>t.note||(sw(t)?'Temps libre · signal '+format(t.lapTime):t.blocks.length===1?
  (t.blocks[0].repeat>1?t.blocks[0].repeat+' × ':'')+t.blocks[0].steps.map(s=>s.seconds+' s').join(' / ')+(t.cycles>1?' · '+t.cycles+' cycles':''):
  t.blocks.length+' blocs · '+t.cycles+' cycle'+(t.cycles>1?'s':''))
const list=()=>tab==='mine'?mine:workouts
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function cards(){
  const groups=Map.groupBy(list().filter(t=>norm(t.title+' '+t.group+' '+describe(t)).includes(norm(filter))),t=>tab==='models'?t.group:'Favoris')
  return Array.from(groups,([group,items])=>`<h3>${group}</h3>${items.map(t=>`
    <button class="card ${current?.id===t.id?'chosen':''}" style="--c:${colors[t.color]}" data-do="select:${t.id}">
      <span class="time">${sw(t)?'∞':format(plan(t).duration)}</span><strong>${esc(t.title)}</strong>
      <small>${esc(describe(t))}</small><span class="arrow">›</span>
    </button>`).join('')}`).join('') || `<p class="empty">${filter?'Aucun résultat': 'Touchez le cœur d’un modèle pour le retrouver ici ou créez votre propre minuteur.'}</p>`
}
const top=(title,left='',right='')=>`<header><div>${left}</div><h2>${esc(title)}</h2><div>${right}</div></header>`
function library(){
  screen='list'
  root.innerHTML=`<div class="shell"><section class="library">
    ${top(tab==='models'?'Modèles':'Mes minuteurs','',circle('search','Rechercher','search'))}
    <input type="search" id="search" placeholder="Rechercher une séance" aria-label="Rechercher une séance" ${filter?'':'hidden'} value="${esc(filter)}">
    <div id="cards">${cards()}</div>
    ${btn('new','Nouveau minuteur',icon('plus'),'fab circle') }${nav()}</section>
    <section class="detail">${current?preview():'<p class="empty">Choisissez une séance</p>'}</section></div>`
  $('#search').oninput=e=>{filter=e.target.value;$('#cards').innerHTML=cards()}
}
const row=(name,seconds,color)=>`<div class="row"><i style="background:${colors[color]}"></i><b>${esc(name)}</b><strong>${format(seconds)}</strong></div>`
function favorite(){return mine.some(x=>x.id===current.id||x.source===current.id)}
function preview(){
  const t=current
  return `${top(t.title,circle('back','Retour','back'),circle('edit','Modifier','edit'))}
    <div class="scroll"><div class="summary" style="--c:${colors[t.color]}"><strong>${sw(t)?'∞':format(plan(t).total)}</strong><span>${sw(t)?'Chronomètre': 'Temps total'}<small>${esc(describe(t))}</small></span></div>
    ${t.prepare?row('Préparation',t.prepare,'yellow'):''}
    ${t.blocks.map((block,i)=>`<h3>Bloc ${i+1} <span>× ${block.repeat}</span></h3><article>${block.steps.map(s=>row(s.name,s.seconds,s.color||(s.role==='rest'?'red':'green'))).join('')}</article>`).join('')}
    ${sw(t)?row('Signal périodique',t.lapTime,'magenta'):''}
    ${t.cycles>1?`<h3>${t.cycles} cycles</h3>${row('Entre les cycles',t.restBetweenCycles,'orange')}`:''}
    ${t.cooldown?row('Récupération',t.cooldown,'blue'):''}</div>
    <footer>${circle('edit','Personnaliser','settings')}${btn('start','Démarrer','Démarrer','primary')}${btn('favorite',favorite()?'Retirer de mes minuteurs':'Ajouter à mes minuteurs',icon('heart'),'circle '+(favorite()?'liked':''))}</footer>`
}
function show(){
  screen='preview'
  if($('.shell')){
    $('.shell').classList.add('opened')
    $('.detail').innerHTML=preview()
    for(const card of document.querySelectorAll('.card')) card.classList.toggle('chosen',card.dataset.do==='select:'+current.id)
  }else root.innerHTML='<section class="single">'+preview()+'</section>'
}
function options(){
  screen='settings'
  root.innerHTML=`<section class="single">${top('Réglages')}
  <div class="scroll"><h3>Signaux</h3><article>
  <label>Volume <input type="range" min="0" max="100" data-pref="volume" value="${prefs.volume}"></label>
  ${[['countdown','Décompte sonore de 3 s'],['voice','Annonces vocales'],['vibrate','Vibrations'],['awake','Garder l’écran allumé']].map(([k,v])=>`<label>${v}<input type="checkbox" data-pref="${k}" ${prefs[k]?'checked':''}></label>`).join('')}
  </article><button data-do="test" class="wide">Écouter le signal</button>
  <h3>Application</h3><article><label>TimerPlus <small id="status">${offline?'Disponible hors connexion':'Préparation du cache…'}</small></label></article>
  <p>Pour installer TimerPlus, utilisez « Installer l’application » ou « Sur l’écran d’accueil » dans le menu du navigateur.</p>
  <p>Les séances restent sur cet appareil. Gardez cette fenêtre ouverte au premier plan pour entendre les alertes. Voix, vibrations et veille dépendent du navigateur.</p></div>${nav()}</section>`
}
function confirmAction(message,callback){
  modal.innerHTML=`<p>${message}</p><footer><button data-do="cancel">Annuler</button><button id="yes" class="primary">Confirmer</button></footer>`
  $('#yes').onclick=()=>{modal.close();callback()}
  modal.showModal()
}
const field=(label,key,value,min=0,max=3599)=>`<label>${label}<input type="number" required min="${min}" max="${max}" data-key="${key}" value="${value}"></label>`
const textField=(key,value,label)=>`<input type="text" data-key="${key}" aria-label="${label}" placeholder="${label}" maxlength="60" ${key==='note'?'':'required pattern=".*[^ ].*"'} value="${esc(value||'')}">`
const soundNames='Corne de brume|Bip|Gong|Cloche de boxe|Gong de boxe|Bip aigu|Gong chinois|Décompte|Bip court|Sonnerie|Buzzer|Sifflet de gym|Hockey|Méditation|Arbitre|Arbitre long|Bip long|Corne|Sifflet|Tic-tac'.split('|')
const soundList=(key,value)=>`<select aria-label="Son" data-key="${key}">${[...sounds,'none'].map((s,i)=>`<option value="${s}" ${value===s?'selected':''}>${soundNames[i]||'Silence'}</option>`).join('')}</select>`
const colorList=(key,value)=>`<select class="color" aria-label="Couleur" style="background:${colors[value]}" data-key="${key}">${Object.keys(colors).map((s,i)=>`<option style="background:${colors[s]}" value="${s}" ${value===s?'selected':''}>${['Vert','Rouge','Jaune','Orange','Bleu','Rose'][i]}</option>`).join('')}</select>`
const step=(rest=false)=>({name:rest?'Repos':'Effort',seconds:rest?10:20,role:rest?'rest':'work',sound:rest?'beep':'censor'})
function editor(scroll){
  const y=$('.scroll')?.scrollTop||0
  screen='edit'
  root.innerHTML=`<form class="single">${top('Modifier la séance',circle('discard','Annuler','close'),btn('save','Enregistrer',icon('check'),'circle lime'))}
    <div class="scroll"><h3>Nom</h3><div class="line">${textField('title',draft.title,'Nom du minuteur')}${colorList('color',draft.color)}</div>${textField('note',draft.note,'Description facultative')}
    <h3>Départ</h3>${field('Préparation (s)','prepare',draft.prepare)}
    ${sw(draft)?field('Signal toutes les (s)','lapTime',draft.lapTime,1)+soundList('soundScheme',draft.soundScheme):`
    ${draft.blocks.map((b,i)=>`<h3>Bloc ${i+1} ${i?btn('up:'+i,'Monter le bloc','↑','mini'):''} ${btn('remove:'+i,'Supprimer le bloc','Supprimer','mini')}</h3>
    <article>${b.steps.map((s,j)=>{
      const key=`blocks.${i}.steps.${j}.`
      return `<div class="step"><div class="line">${colorList(key+'color',s.color||(s.role==='rest'?'red':'green'))}${textField(key+'name',s.name,'Intervalle')}${btn('delete:'+i+':'+j,'Retirer cet intervalle',icon('close'),'mini')}</div>
      <div class="line">${soundList(key+'sound',s.sound)}${field('Sec.',key+'seconds',s.seconds,1)}</div></div>`
    }).join('')}
    ${field('Répétitions','blocks.'+i+'.repeat',b.repeat,1,99)}
    ${btn('append:'+i,'Ajouter un intervalle','+ Intervalle','wide')}</article>`).join('')}
    <div class="line"><button data-do="block" class="wide">+ Intervalle seul</button><button data-do="round" class="wide">+ Round</button></div>
    <h3>Enchaînement</h3>${field('Cycles','cycles',draft.cycles,1,99)}${field('Entre les cycles (s)','restBetweenCycles',draft.restBetweenCycles)}${field('Récupération (s)','cooldown',draft.cooldown)}`}</div>
    <footer><button class="primary" data-do="save">Enregistrer</button></footer></form>`
  $('.scroll').scrollTop=scroll?$('.scroll').scrollHeight:y
  $('form').onsubmit=e=>{e.preventDefault();storeDraft()}
}
function storeDraft(){
  if(!$('form').reportValidity())return
  if(!sw(draft)&&!draft.blocks.length)return notify('Ajoutez un intervalle')
  if(draft.cycles*draft.blocks.reduce((n,b)=>n+b.repeat*b.steps.length,0)>20000)return notify('Réduisez le nombre de répétitions')
  const index=mine.findIndex(t=>t.id===draft.id)
  if(index<0){draft.id=crypto.randomUUID();mine.unshift(draft)}
  else {
    delete draft.source
    mine[index]=draft
  }
  save('library',mine)
  current=draft;tab='mine';filter=''
  show();notify('Enregistré dans Mes minuteurs')
}
document.addEventListener('input',e=>{
  const el=e.target
  if(el.dataset.pref){
    prefs[el.dataset.pref]=el.type==='range'?Number(el.value):el.checked
    save('options',prefs)
    if(el.dataset.pref==='awake')wake()
  }
  if(!el.dataset.key)return
  const path=el.dataset.key.split('.'),key=path.pop()
  const object=path.reduce((obj,k)=>obj[k],draft)
  object[key]=el.type==='number'?Number(el.value):el.value
  if(key==='color')el.style.background=colors[el.value]
  if(key==='sound'||key==='soundScheme')play(el.value)
})

let audio,lock,schedule,lastKey,lastTick,frame
const metro=createMetronome({read,save,icon,nav,notify,audio:()=>audio,wake})
const coherence=createCoherence({read,save,icon,nav,notify,audio:()=>audio,wake,confirmAction})
const clips=new Map()
function unlock(){
  if(!window.AudioContext)return
  audio??=new AudioContext()
  audio.resume().catch(()=>{})
}
async function play(sound){
  if(!prefs.volume||!audio||!sounds.includes(sound))return
  try{
    if(!clips.has(sound))clips.set(sound,fetch('./sounds/'+sound+'.wav').then(r=>r.arrayBuffer()).then(buf=>audio.decodeAudioData(buf)))
    const source=audio.createBufferSource(), gain=audio.createGain()
    source.buffer=await clips.get(sound)
    gain.gain.value=prefs.volume/100
    source.connect(gain).connect(audio.destination)
    source.start()
  }catch{clips.delete(sound);notify('Son indisponible')}
}
function signal(name,sound){
  play(sound)
  if(prefs.vibrate)navigator.vibrate?.(180)
  if(prefs.voice&&window.speechSynthesis){
    speechSynthesis.cancel()
    const voice=new SpeechSynthesisUtterance(name)
    voice.lang='fr-FR';voice.volume=prefs.volume/100
    speechSynthesis.speak(voice)
  }
}
const needsLock=()=>prefs.awake&&document.visibilityState==='visible'&&(coherence.active()||metro.active()||run?.since!=null)
let requestingLock=false
async function wake(){
  if(!needsLock()){
    lock?.release().catch(()=>{})
    lock=null
    return
  }
  if(requestingLock||!navigator.wakeLock||lock&&!lock.released)return
  requestingLock=true
  try{
    const granted=await navigator.wakeLock.request('screen')
    if(needsLock())lock=granted
    else await granted.release()
  }catch{}finally{requestingLock=false}
}
document.addEventListener('visibilitychange',wake)
function start(){
  run={timer:current,since:Date.now(),offset:0}
  session()
}
function session(){
  $('#notice').textContent=''
  current=run.timer
  screen='run';schedule=plan(current);lastKey=null;lastTick=null
  root.innerHTML=`<div class="running">
  ${top(current.title,circle('exit','Quitter','close'),'<strong id="remaining"></strong>')}
  <div class="face">
    <div class="tools">${circle('reset','Recommencer','reset')}<button class="metro-shortcut" data-do="metro:toggle" hidden></button>${circle('volume','Activer ou couper le son','sound')}</div>
    <div class="readout"><h2 id="phase"></h2><strong id="digits"></strong></div>
    <div class="tools">${circle('previous','Précédent','back')}${circle('next','Suivant','next')}</div>
    <div id="progress"></div>
  </div>
  <div id="upcoming"><small>Ensuite</small><b></b></div>
  <div class="controls"><div><small>Round</small><strong id="round"></strong></div>
  <button data-do="pause" id="pause"></button><div><small>Cycle</small><strong id="cycle"></strong></div></div></div>`
  metro.sync()
  refresh()
}
function refresh(){
  save('active',run)
  wake()
  const paused=run.since===null
  $('#pause').innerHTML=icon(paused?'play':'pause')
  $('#pause').setAttribute('aria-label',paused?'Reprendre':'Pause')
  $('[data-do="volume"]').classList.toggle('muted',!prefs.volume)
  cancelAnimationFrame(frame);tick()
}
function finish(done){
  cancelAnimationFrame(frame)
  run=null;save('active',null);wake();modal.close()
  if(done){signal('Séance terminée','boxingBell');notify('Séance terminée !')}
  show()
}
function tick(){
  const time=elapsed(run,Date.now())
  const state=locate(schedule,time,current.lapTime)
  if(!state)return finish(true)
  const {phase:p,index,display,progress,lap}=state, next=schedule.phases[index+1]
  const key=index+':'+lap, paused=run.since===null, up=p.end===Infinity
  const changed=lastKey!==key
  if(changed){
    if(!paused)signal(p.name,p.sound)
    lastKey=key
    $('.face').style.background=colors[p.color]
    $('#round').textContent=up?lap+1:p.round
    $('#cycle').textContent=p.cycle+' / '+current.cycles
    $('#upcoming b').textContent=next?.name||(up?'Tour suivant':'Fin de séance')
    $('#upcoming').style.backgroundColor=colors[next?.color||'green']
    $('[data-do="next"]').disabled=!next
  }
  if(!paused&&!up&&display<=3&&prefs.countdown&&lastTick!==key+':'+display){
    if(!changed)play('countdownPip')
    lastTick=key+':'+display
  }
  const label=paused?'Pause':p.name
  if($('#phase').textContent!==label){
    $('#phase').textContent=label
    $('#phase').classList.toggle('verbose',label.length>22)
  }
  const value=format(display)
  if($('#digits').textContent!==value){
    $('#digits').textContent=value
    $('#digits').classList.toggle('long',value.length>5)
  }
  const total=sw(current)?format(Math.floor(time)):format(schedule.total-time)
  if($('#remaining').textContent!==total)$('#remaining').textContent=total
  $('#progress').style.transform='scaleX('+progress+')'
  if(!paused)frame=requestAnimationFrame(tick)
}

function action(command){
  const [a,x,y]=command.split(':')
  const i=Number(x)
  if(a!==screen&&tabs.some(([id])=>id===a)){
    if(screen==='metro')metro.leave()
    if(screen==='coherence')coherence.leave()
  }
  switch(a){
    case 'pace':
      tab=screen='pace'
      showPace({root,read,save,nav,icon})
      break
    case 'coherence':
      if(x)coherence.action(x,y)
      else if(screen!=='coherence'){tab=screen='coherence';coherence.open()}
      break
    case 'metro':
      if(x)metro.action(x,y)
      else {tab=screen='metro';metro.render()}
      break
    case 'models':case 'mine':
      tab=a;filter='';current=list()[0];library();break
    case 'settings':options();break
    case 'search':
      $('#search').hidden=!$('#search').hidden
      if($('#search').hidden){filter='';$('#search').value='';$('#cards').innerHTML=cards()}
      else $('#search').focus()
      break
    case 'select':current=list().find(t=>t.id===x);show();break
    case 'back':library();break
    case 'favorite':
      if(favorite())confirmAction('Retirer ce minuteur de votre bibliothèque ?',()=>{
        mine.splice(mine.findIndex(t=>t.id===current.id||t.source===current.id),1)
        save('library',mine)
        if(tab==='mine')current=mine[0]
        library()
      })
      else {
        mine.unshift({...current,source:current.id,id:crypto.randomUUID()})
        save('library',mine);show();notify('Ajouté à Mes minuteurs')
      }
      break
    case 'new':
      draft={title:'',prepare:10,cycles:1,restBetweenCycles:0,cooldown:0,blocks:[],mode:'custom',color:'green',group:'Personnel'}
      editor();$('.scroll').scrollTop=0;break
    case 'edit':draft=structuredClone(current);editor();$('.scroll').scrollTop=0;break
    case 'save':storeDraft();break
    case 'discard':confirmAction('Abandonner les modifications ?',()=>draft.id?show():library());break
    case 'cancel':modal.close();break
    case 'block':case 'round':
      draft.blocks.push(a==='block'?{repeat:1,steps:[step()]}:{repeat:3,steps:[step(),step(true)]})
      editor(true);break
    case 'remove':draft.blocks.splice(i,1);editor();break
    case 'up':draft.blocks.splice(i-1,0,draft.blocks.splice(i,1)[0]);editor();break
    case 'append':draft.blocks[i].steps.push(step(draft.blocks[i].steps.at(-1).role==='work'));editor();break
    case 'delete':
      draft.blocks[i].steps.splice(Number(y),1)
      if(!draft.blocks[i].steps.length)draft.blocks.splice(i,1)
      editor();break
    case 'test':play('beep');break
    case 'start':start();break
    case 'pause':
      if(run.since===null)run.since=Date.now()
      else {run.offset=elapsed(run,Date.now());run.since=null;window.speechSynthesis?.cancel()}
      refresh();break
    case 'exit':confirmAction('Arrêter la séance ?',()=>finish(false));break
    case 'reset':confirmAction('Recommencer au début ?',start);break
    case 'volume':
      if(prefs.volume){prefs.previous=prefs.volume;prefs.volume=0}
      else prefs.volume=prefs.previous||70
      save('options',prefs);refresh();break
    case 'previous':case 'next':{
      const state=locate(schedule,elapsed(run,Date.now()),current.lapTime)
      if(!state)return finish(true)
      const phase=schedule.phases[Math.max(0,state.index+(a==='next'?1:-1))]
      if(phase){
        run.offset=phase.start
        if(run.since!==null)run.since=Date.now()
        refresh()
      }
    }
  }
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-do]')
  if(!button)return
  e.preventDefault();unlock();action(button.dataset.do)
})
document.addEventListener('pointerdown',unlock,{once:true})
document.addEventListener('keydown',e=>{
  if(modal.open||e.target.matches('input,select,button')||e.repeat)return
  if(e.code==='Space'&&screen==='coherence'){
    e.preventDefault();unlock();coherence.action('toggle');return
  }
  if(e.code==='Space'&&screen==='metro'){
    e.preventDefault();unlock();metro.action('toggle');return
  }
  if(e.code==='Space'&&(run||screen==='preview')){
    e.preventDefault();unlock();action(run?'pause':'start')
  }
  if(e.key==='Escape'){
    if(run)action('exit')
    else if(screen==='preview')library()
    else if(screen==='edit')action('discard')
  }
})
if(run)session()
else library()
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
    offline=true
    if($('#status'))$('#status').textContent='Disponible hors connexion'
  }).catch(()=>notify('Cache hors ligne indisponible'))
}
