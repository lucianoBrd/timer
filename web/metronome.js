import {makeLoop,nextCadence,presets,timeLabel} from './beat.js'

const $=q=>document.querySelector(q)
const initial={cadence:180,double:false,sound:1,target:0,custom:[],volume:99,gain:false,light:false}
const choice=(value,label,checked)=>`<button data-do="metro:${value}" aria-pressed="${checked}">${label}</button>`

export function createMetronome({read,save,icon,nav,notify,audio,wake}){
  const cfg={...initial,...read('metronome',{})}
  let offset=read('metroTime',0)
  let playing=false,preview=false,began=0,generation=0,loop,finish,gain,frame
  const samples=new Map()
  const seconds=()=>offset+(playing?Math.max(0,audio().currentTime-began):0)
  const persist=()=>{save('metronome',cfg);save('metroTime',offset)}
  const level=()=>cfg.gain?cfg.volume/100:1
  const isHere=()=>!!$('#metro')
  const targetText=()=>cfg.target?timeLabel(cfg.target*60):'Libre'

  function sample(name){
    if(!samples.has(name)){
      samples.set(name,fetch('./sounds/metro'+name).then(res=>{
        if(!res.ok)throw Error('audio')
        return res.arrayBuffer()
      }).then(data=>audio().decodeAudioData(data)).catch(err=>{
        samples.delete(name)
        throw err
      }))
    }
    return samples.get(name)
  }
  function silence(){
    generation++
    cancelAnimationFrame(frame)
    if(loop){loop.node.onended=null;loop.node.stop();loop.node.disconnect();loop=null}
    if(finish){finish.stop();finish.disconnect();finish=null}
    preview=false
  }
  function stop(reset=false){
    offset=reset?0:seconds()
    playing=false
    silence()
    persist()
    sync()
  }
  function complete(){
    playing=false;loop=null;offset=0
    persist();sync()
    notify('Métronome · Durée atteinte')
  }
  async function start(audition=false){
    const ctx=audio()
    if(!ctx)return notify('Audio indisponible sur ce navigateur')
    const continuing=playing
    if(continuing)offset=seconds()
    began=ctx.currentTime
    playing=!audition
    silence()
    const token=generation
    preview=audition
    // Sample audition in SettingsFragment uses five cycles at 100 cycles/min.
    const config={...cfg,cadence:audition?200:cfg.cadence}
    sync()
    try{
      await ctx.resume()
      const [a,b,end]=await Promise.all([sample(config.sound+'a.wav'),sample(config.sound+'b.wav'),sample('-end.mp3')])
      if(token!==generation)return
      if(!gain){
        gain=ctx.createGain()
        gain.connect(ctx.destination)
      }
      gain.gain.value=level()
      loop=makeLoop(ctx,config,[a,b])
      loop.node.connect(gain)
      if(continuing)offset=seconds()+0.02
      began=ctx.currentTime+0.02
      loop.node.start(began)
      if(audition){
        loop.node.stop(began+5*loop.period)
        loop.node.onended=()=>{if(token===generation){preview=false;loop=null;sync()}}
      }else if(cfg.target){
        const expiry=began+Math.max(0,cfg.target*60-offset)
        loop.node.stop(expiry)
        finish=ctx.createBufferSource()
        finish.buffer=end
        finish.connect(gain)
        finish.start(expiry)
        loop.node.onended=()=>{if(token===generation)complete()}
      }
      sync()
    }catch{
      if(token===generation){stop();notify('Impossible de lire le métronome')}
    }
  }
  function sync(){
    document.body.classList.toggle('beating',playing)
    wake()
    if('mediaSession' in navigator && 'MediaMetadata' in window){
      const media=navigator.mediaSession
      media.playbackState=playing?'playing':offset?'paused':'none'
      if(playing||offset){
        media.metadata=new MediaMetadata({title:'Métronome · '+cfg.cadence+' pas/min',artist:'TimerPlus'})
      }else media.metadata=null
      for(const [key,fn] of Object.entries({pause:()=>stop(),play:()=>start(),stop:()=>stop(true)})){
        try{media.setActionHandler(key,playing||offset?fn:null)}catch{}
      }
    }
    const shortcut=$('[data-do="metro:toggle"].metro-shortcut')
    if(shortcut){
      shortcut.hidden=!playing&&!offset
      shortcut.textContent=(playing?'Ⅱ ':'▶ ')+cfg.cadence
      shortcut.setAttribute('aria-label',playing?'Suspendre le métronome':'Reprendre le métronome')
    }
    if(!isHere())return
    const toggle=$('#metro-toggle')
    toggle.innerHTML=icon(playing?'pause':'play')+(playing?'Pause':offset?'Reprendre':'Démarrer')
    $('#metro-listen').disabled=playing
    $('#metro-listen').textContent=preview?'Arrêter':'Écouter'
    $('#metro-stop').disabled=!playing&&!offset
    $('#metro-reset').disabled=!playing&&!offset
    $('#target').disabled=playing
    $('#add-time').disabled=playing
    $('#remove-time').disabled=playing
    paint()
  }
  function paint(){
    cancelAnimationFrame(frame)
    if(!isHere())return
    const time=seconds()
    const label=timeLabel(time)
    if($('#metro-time').textContent!==label)$('#metro-time').textContent=label
    $('#metro-progress').value=cfg.target?Math.min(1,time/(cfg.target*60)):0
    const pulse=$('#beats')
    if(loop){
      const pos=Math.max(0,audio().currentTime-began)%loop.period
      const second=loop.secondAt!==null&&pos>=loop.secondAt
      pulse.dataset.beat=(second?pos-loop.secondAt:pos)<0.14?(second?'b':'a'):''
      frame=requestAnimationFrame(paint)
    }else pulse.dataset.beat=''
  }

  function render(){
    const scroll=$('#metro .scroll')?.scrollTop||0
    const durations=[0,...new Set([...presets,...cfg.custom].sort((a,b)=>a-b))]
    $('#app').innerHTML=`<section id="metro" class="single ${cfg.light?'day':''}">
      <header><button class="circle" id="metro-reset" data-do="metro:reset" aria-label="Réinitialiser le temps">${icon('reset')}</button>
      <h2>Métronome</h2><button class="circle theme" data-do="metro:theme" aria-label="Mode ${cfg.light?'sombre':'clair'}">${cfg.light?'☾':'☀'}</button></header>
      <div class="scroll">
      <div class="tempo">
        <div id="beats" aria-hidden="true"><i></i><i ${cfg.double?'':'hidden'}></i></div>
        <div class="tempo-value"><button class="circle" data-do="metro:less" aria-label="Diminuer la cadence">−</button>
        <div><strong id="cadence-value">${cfg.cadence}</strong><small>pas / min</small></div>
        <button class="circle" data-do="metro:more" aria-label="Augmenter la cadence">+</button></div>
        <input id="cadence" aria-label="Cadence en pas par minute" type="range" min="70" max="200" step="2" value="${cfg.cadence}">
        <div class="ends"><span>70</span><span>200</span></div>
      </div>
      <article class="metro-clock">
        <div><small>Temps écoulé</small><strong id="metro-time"></strong></div>
        <div><small>Objectif</small><strong>${targetText()}</strong></div>
        <progress id="metro-progress" max="1" ${cfg.target?'':'hidden'}></progress>
      </article>
      <article class="metro-group">
        <div class="mrow"><span>Battement</span><div class="segments">${choice('single','Simple',!cfg.double)}${choice('double','Double',cfg.double)}</div></div>
        <div class="mrow"><span>Son</span><button class="link" id="metro-listen" data-do="metro:listen"></button></div>
        <div class="segments modes">${[1,2,3,4,5,6].map(n=>choice('sound:'+n,n,cfg.sound===n)).join('')}</div>
        <label class="mrow">Volume indépendant<input type="checkbox" id="gain" ${cfg.gain?'checked':''}></label>
        ${cfg.gain?`<label class="mrow"><input aria-label="Volume des battements" type="range" id="metro-volume" value="${cfg.volume}" min="0" max="100"><output>${cfg.volume} %</output></label>`:''}
      </article>
      <article class="metro-group">
        <div class="mrow"><label for="target">Durée</label><select id="target">${durations.map(n=>`<option value="${n}" ${cfg.target===n?'selected':''}>${n?timeLabel(n*60):'Libre'}</option>`).join('')}</select></div>
        <div class="mrow"><button id="add-time" class="link" data-do="metro:add">+ Durée personnalisée</button>
        <button class="link" id="remove-time" data-do="metro:remove" ${cfg.custom.includes(cfg.target)?'':'hidden'}>Supprimer</button></div>
      </article>
      </div>
      <footer><button id="metro-toggle" class="primary" data-do="metro:toggle"></button>
      <button id="metro-stop" class="circle" data-do="metro:stop" aria-label="Arrêter le métronome"><span></span></button></footer>
      ${nav()}</section>`
    $('#metro .scroll').scrollTop=scroll
    $('#cadence').oninput=e=>changeCadence(Number(e.target.value))
    $('#gain').onchange=e=>{cfg.gain=e.target.checked;volume();render()}
    if(cfg.gain)$('#metro-volume').oninput=e=>{
      cfg.volume=Number(e.target.value)
      $('#metro output').textContent=cfg.volume+' %'
      volume()
    }
    $('#target').onchange=e=>{cfg.target=Number(e.target.value);stop(true);render()}
    sync()
  }
  function volume(){
    if(gain)gain.gain.setTargetAtTime(level(),audio().currentTime,0.01)
    persist()
  }
  function changeCadence(value){
    cfg.cadence=value
    $('#cadence').value=value
    $('#cadence-value').textContent=value
    persist()
    if(playing)start()
  }
  function customTime(){
    const modal=$('#modal')
    modal.innerHTML=`<form id="metro-custom"><h2>Durée personnalisée</h2>
      <label>Heures<input type="number" min="0" max="2" value="0" required name="hours"></label>
      <label>Minutes<input type="number" min="0" max="59" value="1" required name="minutes"></label>
      <small role="alert"></small>
      <footer><button type="button" data-do="cancel">Annuler</button><button class="primary">Ajouter</button></footer></form>`
    $('#metro-custom').onsubmit=e=>{
      e.preventDefault()
      const fields=e.target.elements
      const minutes=Number(fields.hours.value)*60+Number(fields.minutes.value)
      const error=$('#metro-custom small')
      if(!minutes){error.textContent='Choisissez au moins une minute.';return}
      if(!presets.includes(minutes)&&!cfg.custom.includes(minutes)){
        if(cfg.custom.length>=4){error.textContent='Supprimez une durée personnalisée avant d’en ajouter une autre (4 maximum).';return}
        cfg.custom.push(minutes)
      }
      cfg.target=minutes
      modal.close()
      stop(true);render()
    }
    modal.showModal()
  }

  function action(key,param){
    switch(key){
      case 'toggle':
        if(playing)return stop()
        if(isHere())$('#metro .scroll').scrollTop=0
        return start()
      case 'stop':return stop(true)
      case 'reset':{
        const wasPlaying=playing
        stop(true)
        if(wasPlaying)start()
        return
      }
      case 'listen':return preview?stop():start(true)
      case 'less':case 'more':return changeCadence(nextCadence(cfg.cadence,key==='more'?2:-2))
      case 'theme':cfg.light=!cfg.light;break
      case 'add':return customTime()
      case 'remove':
        cfg.custom=cfg.custom.filter(n=>n!==cfg.target)
        cfg.target=0;stop(true);break
      case 'double':case 'single':case 'sound':
        if(key==='sound')cfg.sound=Number(param)
        else cfg.double=key==='double'
        if(playing||preview)start(preview)
        break
    }
    persist()
    render()
  }
  window.addEventListener('pagehide',()=>{
    if(playing||preview)stop()
  })
  return {render,action,sync,active:()=>playing,leave:()=>{if(preview)stop()}}
}

