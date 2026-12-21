import {breathAt,calendar,dayId,exercises,stats} from './breath.js'
import {format} from './clock.js'

const $=q=>document.querySelector(q)
const button=(key,text,cls='')=>`<button type="button" class="${cls}" data-do="coherence:${key}">${text}</button>`
const options={music:'Musique d’ambiance',bells:'Sons d’inspiration et d’expiration',end:'Son de fin',vibrate:'Vibrations',messages:'Messages de guidage'}
const prompts=['Suivez le soleil du regard','Relâchez les épaules','Gardez le visage détendu','Prenez le temps de souffler','Revenez au mouvement du soleil']
const themes=['Jour','Nuit','Auto']
const defaults={inhale:5,exhale:5,minutes:5,theme:0,music:true,bells:false,vibrate:true,end:true,messages:true}
const titleFor=c=>exercises.find(([,a,b])=>a===c.inhale&&b===c.exhale)?.[0]||'Respiration personnalisée'
const field=(key,label,value,max,step=1)=>`<label>${label}<input required type="number" min="1" max="${max}" step="${step}" name="${key}" value="${value}"></label>`
const dateLabel=date=>new Date(date).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})

function landscape(){
  return `<div class="sky" aria-hidden="true">
    <div class="sunpath"><div id="sun"></div></div>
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

export function createCoherence({read,save,nav,icon,notify,audio,wake,confirmAction}){
  const cfg={...defaults,...read('breathPrefs',{})}
  let entries=read('breathJournal',[]), reminders=read('breathReminders',[])
  let session=read('breathSession',null), since=null, phase=-1, lastSecond=-1, frame
  let month=new Date(),selected=null,view='main'
  const modal=$('#modal')
  const buffers=new Map(),nodes=new Map()
  const active=()=>since!==null
  const elapsed=()=>session.offset+(active()?Math.max(0,Date.now()-since):0)
  const persist=()=>save('breathSession',session)
  function stopSound(name){
    nodes.get(name)?.node?.stop()
    nodes.delete(name)
  }
  function stopAll(){
    for(const name of nodes.keys())stopSound(name)
    if(cfg.vibrate)navigator.vibrate?.(0)
  }
  async function sound(name){
    const ctx=audio()
    if(!ctx)return
    stopSound(name)
    const token={}
    nodes.set(name,token)
    try{
      if(!buffers.has(name)){
        buffers.set(name,fetch('./sounds/coherence-'+name+'.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)))
      }
      const buf=await buffers.get(name)
      if(nodes.get(name)!==token)return
      const node=ctx.createBufferSource()
      token.node=node
      node.buffer=buf
      node.loop=name==='music'
      const gain=ctx.createGain()
      gain.gain.value=node.loop?0.36:0.72
      node.connect(gain).connect(ctx.destination)
      node.start()
    }catch{buffers.delete(name);notify('Son indisponible')}
  }

  function tick(){
    if(!session||!$('#breath-phase'))return
    const ms=elapsed()
    const state=breathAt(cfg,ms)
    if(state.done){finish(true);return}
    const sec=Math.floor(ms/1000)
    if(phase!==state.phase){
      phase=state.phase
      if(active()&&cfg.bells){
        stopSound(state.up?'out':'in')
        sound(state.up?'in':'out')
      }
      $('#breath-phase').textContent=active()?(state.up?'Inspirez':'Expirez'):'En pause'
    }
    if(lastSecond!==sec){
      lastSecond=sec
      if(active()&&cfg.vibrate&&state.up)navigator.vibrate?.(100)
      $('#breath-tip').textContent=cfg.messages?prompts[Math.floor(sec/12)%prompts.length]:''
    }
    const label=String(state.left)
    if($('#breath-sec').textContent!==label)$('#breath-sec').textContent=label
    $('#sun').style.bottom=(state.height*100)+'%'
    const time=format(state.seconds)
    if($('#breath-time').textContent!==time){
      $('#breath-time').textContent=time
      $('#breath-count').textContent=state.breaths
    }
    $('#breath-progress').value=Math.min(1,ms/(cfg.minutes*60000))
    if(active())frame=requestAnimationFrame(tick)
  }
  function pause(){
    if(!active())return
    session.offset=elapsed()
    since=null
    cancelAnimationFrame(frame)
    stopAll();persist();wake()
  }
  function start(){
    if(!session)session={date:Date.now(),offset:0}
    stopAll()
    since=Date.now();persist()
    if(cfg.music)sound('music')
    render();wake()
  }
  function finish(complete){
    pause()
    if(modal.open)modal.close()
    const seconds=complete?cfg.minutes*60:Math.round(session.offset/1000)
    if(seconds>0){
      entries.unshift({date:session.date,seconds,inhale:cfg.inhale,exhale:cfg.exhale})
      save('breathJournal',entries)
    }
    session=null;persist()
    if(complete&&cfg.end)sound('end')
    render()
    const days=stats(entries).current
    const breaths=Math.round(seconds/(cfg.inhale+cfg.exhale))
    popup('Séance enregistrée',`<p>${format(seconds)} · ${breaths} respiration${breaths>1?'s':''}<br>${days} jour${days>1?'s':''} de suite</p>
      ${button('journal','Voir le journal','wide')}`)
  }
  function popup(title,body){
    modal.innerHTML=`<div class="breath-popup"><header><h2>${title}</h2><button class="circle" data-do="cancel" aria-label="Fermer">${icon('close')}</button></header>${body}</div>`
    if(!modal.open)modal.showModal()
  }
  function settings(){
    popup('Guidage',`${Object.entries(options).map(([k,label])=>`<label>${label}<input type="checkbox" data-breath="${k}" ${cfg[k]?'checked':''}></label>`).join('')}
      <label>Thème<select id="breath-theme">${themes.map((t,i)=>`<option value="${i}" ${cfg.theme===i?'selected':''}>${t}</option>`).join('')}</select></label>
      <p>Le soleil monte à l’inspiration et descend à l’expiration.</p>`)
    modal.querySelectorAll('[data-breath]').forEach(el=>el.onchange=()=>{
      const k=el.dataset.breath
      cfg[k]=el.checked
      save('breathPrefs',cfg)
      if(k==='music'&&active())cfg.music?sound('music'):stopSound('music')
      if(k==='bells'&&!cfg.bells){stopSound('in');stopSound('out')}
      if(k==='messages')lastSecond=-1
    })
    $('#breath-theme').onchange=e=>{
      cfg.theme=Number(e.target.value)
      save('breathPrefs',cfg)
      $('#coherence').dataset.theme=cfg.theme
    }
  }
  function config(){
    popup('Ma respiration',`<form id="breath-form">
      ${field('inhale','Inspiration (s)',cfg.inhale,999,0.1)}
      ${field('exhale','Expiration (s)',cfg.exhale,999,0.1)}
      ${field('minutes','Durée (min)',cfg.minutes,600)}
      <footer><button class="primary">Enregistrer</button></footer></form>`)
    $('#breath-form').onsubmit=e=>{
      e.preventDefault()
      for(const [key,val] of new FormData(e.target))cfg[key]=Number(val)
      save('breathPrefs',cfg);modal.close();render()
    }
  }
  function main(){
    const playing=active()
    const controls=session?`<div class="breath-status"><div>Temps restant<strong id="breath-time"></strong></div><div>Respirations restantes<strong id="breath-count"></strong></div></div>
      <progress id="breath-progress" max="1"></progress><p id="breath-tip"></p>`:
      `<div class="breath-config"><button data-do="coherence:config" class="breath-title"><span>${titleFor(cfg)}</span>${icon('edit')}</button>
      <div class="breath-values"><button data-do="coherence:config">Inspiration<b>${cfg.inhale} s</b></button>
      <button data-do="coherence:config">Expiration<b>${cfg.exhale} s</b></button>
      <button data-do="coherence:config">Durée<b>${cfg.minutes} min</b></button></div>
      <div class="breath-presets">${exercises.map(([name,a,b],i)=>`<button data-do="coherence:preset:${i}" aria-pressed="${a===cfg.inhale&&b===cfg.exhale}"><span>${name}</span><b>${a}/${b}</b></button>`).join('')}</div>
      <div class="breath-quick">${[1,3,5,10,15].map(m=>`<button data-do="coherence:minutes:${m}" aria-pressed="${cfg.minutes===m}">${m} min</button>`).join('')}</div></div>`
    return `<header>${button(session?'guidance':'reminders',session?'Guide':'Rappels','text-action')}<h2>Cohérence</h2>${button('settings',icon('settings'),'circle')}</header>
      <div class="scroll"><div class="breath-stage ${session?'breathing':''}">${landscape()}
      ${session?'<div class="breath-instruction"><strong id="breath-phase" aria-live="polite"></strong><span id="breath-sec"></span></div>':'<div class="breath-caption">Inspirez à la montée · Expirez à la descente</div>'}</div>
      ${controls}</div>
      <footer>${button('toggle',playing?'Pause':session?'Reprendre':'Commencer','primary')}
      ${session?button('stop','Finir','text-action'):button('journal','Journal','text-action')}</footer>`
  }
  function journal(){
    const totals=stats(entries)
    const first=new Date(month.getFullYear(),month.getMonth(),1)
    const count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate()
    const monthStart=dayId(first)
    const subset=entries.filter(s=>selected!==null?dayId(s.date)===selected:dayId(s.date)>=monthStart&&dayId(s.date)<monthStart+count)
    const week=Array.from({length:7},(_,i)=>dayId(Date.now())-6+i)
    const max=Math.max(1,...week.map(k=>totals.days.get(k)||0))
    return `<header>${button('home',icon('back'),'circle')}<h2>Mon journal</h2>${button('export','Exporter','text-action')}</header><div class="scroll">
      <div class="breath-stats">${[[entries.length,'Séances'],[format(totals.seconds),'Temps total'],[totals.breaths,'Respirations'],[totals.days.size,'Jours'],[totals.current,'Jours de suite'],[totals.best,'Record']].map(([n,l])=>`<div><strong>${n}</strong>${l}</div>`).join('')}</div>
      <h3>7 derniers jours</h3><div class="week-bars">${week.map(day=>`<div><small>${format(totals.days.get(day)||0)}</small><i style="height:${3+48*(totals.days.get(day)||0)/max}px"></i>${new Date(day*86400000).toLocaleDateString('fr-FR',{timeZone:'UTC',weekday:'short'})}</div>`).join('')}</div>
      <div class="line">${button('prev','‹','circle')}${button('month',first.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}))}${button('next','›','circle')}</div>
      <div class="breath-calendar">${[...'LMMJVSD'].map(x=>'<span>'+x+'</span>').join('')}${'<span></span>'.repeat((first.getDay()+6)%7)}
      ${Array.from({length:count},(_,i)=>button('day:'+(monthStart+i),i+1,(totals.days.has(monthStart+i)?'recorded ':'')+(selected===monthStart+i?'picked':''))).join('')}</div>
      <h3>${selected===null?'Mois':'Journée'} · ${format(subset.reduce((s,e)=>s+e.seconds,0))}</h3>
      ${subset.map(s=>button('entry:'+s.date,`<span>${dateLabel(s.date)}<small>${titleFor(s)} · ${s.inhale}/${s.exhale}</small></span><b>${format(s.seconds)}</b>`,'record')).join('')||'<p>Aucune séance sur cette période.</p>'}</div>`
  }
  function editEntry(date){
    const entry=entries.find(x=>x.date===date)
    popup('Ma séance',`<p>${dateLabel(date)}</p><form id="edit-record">
      ${field('seconds','Durée (s)',entry.seconds,Math.max(3600,entry.seconds))}
      <footer>${button('delete:'+date,'Supprimer')}<button class="primary">Enregistrer</button></footer></form>`)
    $('#edit-record').onsubmit=e=>{
      e.preventDefault();entry.seconds=Number(e.target.elements.seconds.value)
      save('breathJournal',entries);modal.close();render()
    }
  }

  function download(name,type,data){
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([data],{type}))
    link.download=name;link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  }
  function alarms(){
    return `<header>${button('home',icon('back'),'circle')}<h2>Rappels</h2><div></div></header>
      <div class="scroll"><p>Les rappels quotidiens fonctionnent tant que TimerPlus reste actif. Importez le fichier dans votre calendrier pour recevoir les rappels même après fermeture.</p>
      ${reminders.map((t,i)=>`<div class="record"><b>${t}</b>${button('remove:'+i,'Supprimer')}</div>`).join('')}
      <form id="new-reminder"><label>Heure<input type="time" required value="09:00" name="time"></label>
      <footer><button class="primary">Ajouter</button></footer></form>
      ${reminders.length?button('calendar','Exporter au calendrier','wide'):''}
      ${'Notification' in window&&Notification.permission==='default'?button('permission','Activer les notifications','text-action'):''}</div>`
  }
  function remind(){
    const now=new Date(),time=now.toTimeString().slice(0,5)
    if(!reminders.includes(time)||active())return
    const id=dayId(now)+' '+time
    if(read('breathLastReminder','')===id)return
    save('breathLastReminder',id)
    const text='Cohérence · Une pause respiration ?'
    notify(text)
    if(window.Notification?.permission==='granted'&&navigator.serviceWorker){
      navigator.serviceWorker.ready.then(reg=>reg.showNotification('TimerPlus',{body:text,tag:'coherence',icon:'./icon.png'})).catch(()=>{})
    }
  }
  setInterval(remind,15000)
  function render(){
    const scroll=view==='main'&&!session?$('#coherence .breath-config')?.parentElement.scrollTop:0
    cancelAnimationFrame(frame)
    $('#app').innerHTML=`<section class="single" id="coherence" data-theme="${cfg.theme}">
      ${view==='journal'?journal():view==='alarms'?alarms():main()}${nav()}</section>`
    if(scroll)$('#coherence .scroll').scrollTop=scroll
    for(const [key,label] of Object.entries({settings:'Réglages de guidage',home:'Retour',prev:'Mois précédent',next:'Mois suivant'})){
      $(`#coherence [data-do="coherence:${key}"]`)?.setAttribute('aria-label',label)
    }
    if(view==='alarms'){
      $('#new-reminder').onsubmit=e=>{
        e.preventDefault()
        reminders=[...new Set([...reminders,e.target.elements.time.value])].sort()
        save('breathReminders',reminders);render()
      }
    }
    if(view==='main'&&session){phase=-1;lastSecond=-1;tick()}
  }
  function action(key,arg){
    const i=Number(arg)
    switch(key){
      case 'home':view='main';break
      case 'journal':modal.close();month=new Date();selected=null;view='journal';break
      case 'day':selected=selected===i?null:i;break
      case 'month':selected=null;break
      case 'prev':case 'next':month=new Date(month.getFullYear(),month.getMonth()+(key==='next'?1:-1),1);selected=null;break
      case 'entry':return editEntry(i)
      case 'delete':
        modal.close()
        return confirmAction('Supprimer cette séance ?',()=>{
          entries=entries.filter(s=>s.date!==i)
          save('breathJournal',entries);render()
        })
      case 'export':return download('coherence.csv','text/csv;charset=utf-8','Date;Durée (s);Inspiration (s);Expiration (s)\r\n'+entries.map(s=>[new Date(s.date).toISOString(),s.seconds,s.inhale,s.exhale].join(';')).join('\r\n'))
      case 'reminders':view='alarms';break
      case 'remove':reminders.splice(i,1);save('breathReminders',reminders);break
      case 'calendar':return download('coherence.ics','text/calendar',calendar(reminders))
      case 'permission':return Notification.requestPermission().then(()=>{if($('#new-reminder'))render()})
      case 'preset':{
        const [,a,b]=exercises[i]
        cfg.inhale=a;cfg.exhale=b;save('breathPrefs',cfg);break
      }
      case 'minutes':cfg.minutes=i;save('breathPrefs',cfg);break
      case 'config':return config()
      case 'settings':case 'guidance':return settings()
      case 'toggle':
        if(view!=='main')return
        if(!active())return start()
        pause();break
      case 'stop':
        pause();render()
        return popup('Finir la séance ?',`<p>Temps écoulé · ${format(session.offset/1000)}</p><footer>${button('discard','Abandonner')}${session.offset>=1000?button('save','Enregistrer','primary'):''}</footer>`)
      case 'save':return finish(false)
      case 'discard':modal.close();session=null;persist();break
    }
    render()
  }
  window.addEventListener('pagehide',()=>{if(active()){pause();render()}})
  return {active,action,open:()=>{view='main';render()},leave:()=>{pause();stopAll()}}
}

