import {flightTicks,approach,routeNames} from './flight'
import {Game, HZ, freezeTime, frostCost} from './game'
import {icon} from './icons'
import {capacities,district,guns,lockTick} from './stage'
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
  const flight=g.flight
  el('air').hidden=!flight
  el('rack').hidden=!!flight
  el('hud').classList.toggle('airborne',!!flight)
  const stop=g.node%3+1
  set('score-label',g.practice===undefined?'SCORE':'PRACTICE')
  el('medals').hidden=g.phase!=='clear'
  set('score',format(g.score))
  set('time',(Math.max(0,flight?flightTicks-g.elapsed:g.remaining)/HZ).toFixed(2).padStart(5,'0'))
  el('clock').classList.toggle('low',g.remaining<=HZ*7)
  set('area',flight?'SLEIGH '+g.node+'/8':'AREA '+area+'–'+stop)
  set('combo',g.combo>1?g.combo+'× COMBO':'')
  if(g.combo>1)el('combo').style.setProperty('--chain',Math.min(100,g.comboTime/4.2)+'%')
  if(lives!==g.lives){
    lives=g.lives
    el('health').innerHTML=icon('heart').repeat(3)
    const hearts=el('health').children
    for(let i=0;i<3;i++)hearts[i].classList.toggle('lost',i>=lives)
    el('health').setAttribute('aria-label',lives+' lives')
  }
  el('guard').hidden=!g.shield
  if(flight){
    const landing=g.elapsed>=approach
    el('hud').classList.toggle('targeting',!landing)
    el('clock').classList.remove('low')
    el('boss').hidden=el('fork').hidden=true
    el('land').hidden=landing||g.elapsed<240
    set('combo',!landing && flight.streak>=2?flight.streak+'× CHAIN':'')
    set('quota',flight.kills>=flight.goal?flight.kills+' KOs':flight.kills+' / '+flight.goal)
    set('prizeAir',flight.kills>=flight.goal?'SHIELD WON':'FOR SHIELD')
    set('legName',landing?'LANDING':routeNames[g.node])
    set('destination',g.level.sign)
    el('airbar').style.transform='scaleX('+g.elapsed/flightTicks+')'
    const box=el('banner')
    box.hidden=!landing && g.elapsed>196
    box.className='air-title'
    box.children[0].textContent=landing?'TOUCHDOWN • '+g.level.sign:'SANTA’S BACKUP SLEIGH'
    box.children[1].textContent=landing?'+'+flight.points:'SLEIGH RUN'
    box.children[2].textContent=landing?flight.kills+(flight.kills===1?' ELF  /  ':' ELVES  /  ')+(flight.kills>=flight.goal?'SHIELD WON':'FLIGHT COMPLETE'):'HOLD + DRAG TO SHOOT'
    banner='flight'
    return
  }
  const track=el('gift-track')
  track.hidden=!g.giftRun
  if(g.giftRun){
    const parcels=el('parcels').children
    for(let i=0;i<3;i++)parcels[i].classList.toggle('got',!!(g.giftMask&(1<<i)))
    set('prize',g.giftMask===7?'PERFECT!':g.shield?'BONUS PTS':'WIN A SHIELD')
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
  const frost=el('frost')
  frost.hidden=g.phase!=='combat'
  frost.classList.toggle('ready',g.canFreeze)
  frost.classList.toggle('active',!!g.frozen)
  if(!frost.hidden){
    const scale=g.frozen?g.frozen/freezeTime:g.frost/frostCost
    const dial=frost.querySelector('i')!
    dial.style.transform='scaleX('+scale+')'
    frost.setAttribute('aria-disabled',String(!g.canFreeze))
    set('ice',g.frozen?(g.frozen/HZ).toFixed(1)+'s':g.canFreeze?'FROST':g.frost+'/'+frostCost)
  }
  el('hud').classList.toggle('targeting',(g.phase==='combat'||g.giftRun)&&!g.duck)
  const pedal=el('pedal')
  pedal.classList.toggle('need',!n && !g.duck)
  pedal.classList.toggle('covered',g.duck)
  const fork=el('fork')
  fork.hidden=!g.choosing
  if(g.choosing)fork.querySelector<HTMLElement>('i')!.style.transform='scaleX('+((lockTick-g.elapsed)/(lockTick-18))+')'
  const moving=g.phase==='advance'
  pedal.classList.toggle('walking',moving||g.phase==='transit')
  let prompt=!g.duck?'COVER / RELOAD':g.reloading?'RELOADING':toggle?'TAP TO RISE':'RELEASE TO RISE'
  if(g.phase==='transit')prompt='GET READY'
  if(moving)prompt='MOVING TO WAVE '+(g.wave+2)+' / '+g.level.waves.length
  pedal.classList.toggle('steer',g.giftRun)
  if(g.giftRun)prompt='MOVE  •  WAVE '+(g.wave+2)+' / '+g.level.waves.length
  if(g.crossing)prompt=g.route===1?'BOUNTY • CLEAR FOR +5,000':g.route===-1?'ARMORY • LAUNCHER':'PICK A PATH'
  set('pedalText',prompt)
  let mode='',title='',subtitle='',detail=''
  if(g.phase==='transit'){
    mode='wait'
    title=g.node===8?'KRAMPUS':stop===1?district[area-1]:g.level.sign
    subtitle=g.node===8?'FINAL BOSS':'AREA '+pad(area)+' / '+pad(stop)
    detail=g.node===8?'GET HOLLY OUT OF HERE':g.level.waves.length+' WAVES'
  }else if(g.phase==='clear'){
    mode='clear';title='CLEAR!'
    detail=g.node===8?'KRAMPUS IS DOWN':g.route===1?'BOUNTY!   /   +6,000 PTS':'+15 SEC   /   +1,000 PTS'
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
