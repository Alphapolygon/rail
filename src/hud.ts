import {Game, HZ} from './game'
import {icon} from './icons'
import {capacities,district,guns} from './stage'
import './hud.css'

export const el=(id:string)=>document.getElementById(id)!
export const format=(score:number)=>String(score).padStart(6,'0')
const pad=(n:number)=>String(n).padStart(2,'0')
const set=(id:string,value:string)=>{
  const item=el(id)
  if(item.textContent!==value)item.textContent=value
}
let lives=-1,ammo='',banner=''
export function hud(g:Game,toggle:boolean){
  const area=Math.floor(g.node/3)+1
  const stop=g.node%3+1
  set('score',format(g.score))
  set('time',(Math.max(0,g.remaining)/HZ).toFixed(2).padStart(5,'0'))
  el('clock').classList.toggle('low',g.remaining<=HZ*7)
  set('area','AREA '+area+'–'+stop)
  set('combo',g.combo>1?g.combo+'× COMBO':'')
  if(lives!==g.lives){
    lives=g.lives
    el('health').innerHTML=icon('heart').repeat(3)
    const hearts=el('health').children
    for(let i=0;i<3;i++)hearts[i].classList.toggle('lost',i>=lives)
    el('health').setAttribute('aria-label',lives+' lives')
  }
  const boss=g.boss
  el('boss').hidden=!boss||!boss.hp
  if(boss)el('boss').querySelector('i')!.style.width=(100*boss.hp/25)+'%'
  const n=g.ammo[g.gun]
  const hasSpare=g.ammo.slice(1).some(Boolean)
  const key=g.gun+'/'+n+'/'+g.duck+'/'+hasSpare
  if(ammo!==key){
    ammo=key
    const canSwitch=g.duck && hasSpare
    set('weapon',guns[g.gun]+(canSwitch?' ↻':''))
    ;(el('weapon') as HTMLButtonElement).disabled=!canSwitch
    el('weapon').classList.toggle('switch',canSwitch)
    set('count',pad(n))
    const total=Math.max(capacities[g.gun],n)
    el('pips').classList.toggle('many',total>12)
    el('pips').innerHTML='<i class="full"></i>'.repeat(n)+'<i></i>'.repeat(total-n)
  }
  const pedal=el('pedal')
  pedal.classList.toggle('need',!n && !g.duck)
  pedal.classList.toggle('covered',g.duck)
  const moving=g.phase==='advance'
  pedal.classList.toggle('walking',moving)
  set('pedalText',moving?'MOVING TO WAVE '+(g.wave+2)+' / '+g.level.waves.length:!g.duck?'COVER / RELOAD':g.reloading?'RELOADING':toggle?'TAP TO RISE':'RELEASE TO RISE')
  let mode='',title='',subtitle='',detail=''
  if(g.phase==='transit'){
    mode='wait';title='WAIT'
    subtitle='AREA '+pad(area)+' / '+pad(stop)
    detail=g.node===8?'Boss • Krampus':district[area-1]
  }else if(g.phase==='clear'){
    mode='clear';title='CLEAR!'
    detail=g.node===8?'KRAMPUS IS DOWN':'+15 SEC   /   +1,000 PTS'
  }else if(g.elapsed<66 && g.phase==='combat'){
    mode='action';title='ACTION!'
  }else if(!moving && !n && !g.duck && !g.reloading){
    mode='empty';title='RELOAD!'
    detail=toggle?'TAP COVER':'HOLD COVER'
  }
  const id=mode+subtitle+detail
  if(id!==banner){
    banner=id
    const box=el('banner')
    box.hidden=!mode;box.className=mode
    box.children[0].textContent=subtitle
    box.children[1].textContent=title
    box.children[2].textContent=detail
  }
}
