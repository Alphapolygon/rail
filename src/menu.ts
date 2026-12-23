import {el,format} from './hud'
import {flip,panel,preferences} from './state'
import {icon} from './icons'
import type {Game} from './game'
import {stage} from './stage'
import './menu.css'

export function settings(close:()=>void,refresh:()=>void){
  const labels={
    sound:['SOUND','ON','OFF'],
    music:['MUSIC','ON','OFF'],
    banter:['ONE-LINERS','ON','OFF'],
    toggle:['COVER MODE','TOGGLE','HOLD'],
    reduced:['CAMERA MOTION','REDUCED','FULL']
  }
  const keys=Object.keys(labels) as Array<keyof typeof labels>
  panel('SETTINGS',keys.map(k=>'<button class="option" id="opt-'+k+'">'+labels[k][0]+'<b></b></button>').join('')+
    '<p>Toggle lets you tap once to duck and again to rise. Hold keeps you in cover until you release.</p><button id="done">DONE</button>',close)
  for(const key of keys){
    const btn=el('opt-'+key)
    const update=()=>btn.querySelector('b')!.textContent=labels[key][preferences[key]?1:2]
    update()
    btn.onclick=()=>{flip(key);update();refresh()}
  }
  el('done').onclick=close
}
export function help(close:()=>void){
  const items=[
    ['target','SHOOT FIRST','Tap or left-click enemies. Aim for heads to deal double damage. Chain kills without missing for up to 5× points.'],
    ['down','DUCK TO RELOAD','Hold the bottom pedal, Space or right-click. Your pistol refills in cover. Release to fire again.'],
    ['bolt','RED SIGHT = DANGER','Drop the shooter or duck before the ring runs out. Shoot grenades in midair. Break glass to hit snipers.'],
    ['shield','HIT THEM WHERE IT HURTS','Aim above shields. Shoot drums and hanging lights. Grab weapon drops, then switch in cover with the badge, wheel or keys 1–4.']
  ]
  panel('HOW TO PLAY',items.map(([ico,title,text])=>'<div class="hint '+(ico==='bolt'?'danger':'')+'">'+icon(ico)+'<p><strong>'+title+'</strong>'+text+'</p></div>').join('')+
    '<p>Three lives. Nine stops. Clear each stop for another 15 seconds. The clock keeps running in cover.</p><button class="primary" id="done">GOT IT</button>',close)
  el('done').onclick=close
}
export function pauseMenu(resume:()=>void,quit:()=>void,refresh:()=>void){
  panel('PAUSED','<button class="primary" id="continue">'+icon('go')+'RESUME</button><button id="tune">SETTINGS</button><button id="manual">HOW TO PLAY</button><button id="leave">END RUN</button>',resume)
  const back=()=>pauseMenu(resume,quit,refresh)
  el('continue').onclick=resume
  el('tune').onclick=()=>settings(back,refresh)
  el('manual').onclick=()=>help(back)
  el('leave').onclick=()=>{
    panel('END RUN?', '<p>Leave this run and return to the title screen? Unfinished runs don’t count toward high scores.</p><button id="stay">KEEP PLAYING</button><button id="quit">END RUN</button>',back)
    el('stay').onclick=resume
    el('quit').onclick=quit
  }
}
export function result(game:Game,best:boolean,retry:()=>void,home:()=>void,scores:()=>void,submit?:()=>void){
  const win=game.phase==='victory'
  const line=win?'“Roll credits. And get my agent.”':game.remaining<=0?'“Tell my watch it’s fired.”':'“Tell my stunt double he’s fired.”'
  const bonus=win?'<p class="bonus">Includes '+(game.lives*5000+Math.floor(game.remaining/120-15)*100).toLocaleString('en-US')+' for time and lives left.</p>':''
  panel(win?'STAGE CLEAR':'GAME OVER',`
    <div class="total"><small>${best?'NEW PERSONAL BEST':'FINAL SCORE'}</small><strong>${format(game.score)}</strong></div>
    <div class="stats">
      <div><b>${game.node+Number(win)}/${stage.length}</b>STOPS</div>
      <div><b>${game.kills}</b>KILLS</div>
      <div><b>${game.heads}</b>HEADSHOTS</div>
      <div><b>${game.accuracy}%</b>ACCURACY</div>
    </div>${bonus}
    ${preferences.banter?'<p class="quote">'+line+'</p>':''}
    ${submit?'<button id="post">'+icon('cup')+'POST SCORE</button>':''}
    <button class="primary" id="retry">${icon('reload')}PLAY AGAIN</button>
    <div class="row"><button id="board">HIGH SCORES</button><button id="homeBtn">MAIN MENU</button></div>`)
  el('retry').onclick=retry
  el('board').onclick=scores
  el('homeBtn').onclick=home
  if(submit)el('post').onclick=submit
}
