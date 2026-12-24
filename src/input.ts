import {flightRate} from './flight'
import {Action, Game} from './game'
import type {Effects} from './effects'
import {el} from './hud'

export function bindControls(get:()=>Game|undefined,effects:Effects,toggle:()=>boolean){
  const area=el('hud')
  const cover=new Set<number>()
  const steerKeys=new Set<string>()
  let hand:number|undefined
  let active:number|undefined
  function steer(direction=0){
    const left=steerKeys.has('KeyA') || steerKeys.has('ArrowLeft')
    const right=steerKeys.has('KeyD') || steerKeys.has('ArrowRight')
    effects.stride=direction || Number(right)-Number(left)
  }
  let lastAim=-1
  let cannon: {id:number,u:number,v:number,touch:boolean}|undefined
  function fire(){
    const game=get()
    if(game?.flight && cannon){
      if(game.elapsed-game.flight.shot<flightRate)return
      const {u,v,touch}=cannon
      if(Math.abs(u)<=.5 && Math.abs(v)<=1.5)
        game.input(touch?Action.Tap:Action.Fire,Math.round(u*10000),Math.round(v*10000))
    }else cannon=undefined
  }

  function pedal(id:number,down:boolean){
    const game=get()
    if(!game || (down && game.phase!=='combat'))return
    if(down){
      cover.add(id)
      game.input(toggle() && game.duck?Action.Rise:Action.Cover)
      active=undefined
    }else if(cover.delete(id) && !toggle() && !cover.size){
      game.input(Action.Rise)
    }
  }
  function cycle(dir:number){
    const game=get()
    if(!game?.duck)return
    for(let i=1;i<=3;i++){
      const n=(game.gun+i*dir+4)%4
      if(!n || game.ammo[n]){
        game.input(Action.Gun,n)
        return
      }
    }
  }
  function coords(e:PointerEvent){
    const r=area.getBoundingClientRect()
    return {u:(e.clientX-r.left)/r.width-.5, v:(e.clientY-r.top-r.height/2)/r.width}
  }
  function shoot(game:Game,action:Action,e:PointerEvent){
    const {u,v}=coords(e)
    if(Math.abs(u)>.5 || Math.abs(v)>1.5)return
    game.input(action,Math.round(u*10000),Math.round(v*10000))
  }
  area.addEventListener('contextmenu',e=>e.preventDefault())
  area.addEventListener('pointerdown',e=>{
    const game=get()
    if(!game || (game.phase!=='combat'&&!game.flight&&!game.giftRun&&!game.choosing))return
    const button=(e.target as Element).closest('button')
    if(button?.id==='pause'||button?.id==='land')return
    if(game.flight){
      if(!button && e.button===0){
        e.preventDefault()
        area.setPointerCapture(e.pointerId)
        cannon={id:e.pointerId,...coords(e),touch:e.pointerType==='touch'}
        fire()
      }
      return
    }
    e.preventDefault()
    if(button?.id==='frost' && e.button===0)return game.input(Action.Frost)
    if(game.choosing){
      if(!button && e.button===0)game.input(Action.Route,coords(e).u<0?-1:1)
      return
    }
    if(game.giftRun){
      if(button?.id==='pedal'){
        area.setPointerCapture(e.pointerId)
        hand=e.pointerId
        steer(Math.max(-1,Math.min(1,coords(e).u*3)))
        return
      }
      if(!button && e.button===0)shoot(game,e.pointerType==='touch'?Action.Tap:Action.Fire,e)
      return
    }
    if(button?.id==='weapon' && e.button===0)return cycle(1)
    if(button?.id==='pedal'||e.button===2){
      area.setPointerCapture(e.pointerId)
      pedal(e.pointerId,true)
    }else if(!button && e.button===0 && e.clientY<area.getBoundingClientRect().top+area.clientHeight*.82){
      area.setPointerCapture(e.pointerId)
      if(active!==undefined)game.input(Action.Release)
      active=e.pointerId
      shoot(game,e.pointerType==='touch'?Action.Tap:Action.Fire,e)
    }
  })
  // Mouse button chords don't issue a second pointerdown.
  area.addEventListener('mousedown',e=>{
    if(e.button===2 && e.buttons===3)pedal(-2,true)
  })
  window.addEventListener('mouseup',e=>{
    if(e.button===2){
      pedal(-2,false)
      if(e.buttons===1)for(const id of cover)if(id>=0)pedal(id,false)
    }
  })
  area.addEventListener('pointermove',e=>{
    const game=get()
    if(!game)return
    if(e.pointerId===cannon?.id)Object.assign(cannon,coords(e))
    if(e.pointerId===hand && game.giftRun){
      steer(Math.max(-1,Math.min(1,coords(e).u*3)))
      return
    }
    if(e.pointerType==='mouse'){
      effects.cursor=(e.target as Element).closest('button')?null:{...coords(e),touch:false}
      area.classList.toggle('aim',!!effects.cursor)
    }
    if(e.pointerId===active && game.gun===1 && game.tick-lastAim>=4){
      lastAim=game.tick
      shoot(game,Action.Aim,e)
    }
  })
  area.addEventListener('pointerleave',()=>{effects.cursor=null})
  function end(e:PointerEvent){
    if(cannon?.id===e.pointerId)cannon=undefined
    if(hand===e.pointerId){
      hand=undefined
      steer()
    }
    pedal(e.pointerId,false)
    if(e.pointerId===active){
      get()?.input(Action.Release)
      active=undefined
    }
  }
  area.addEventListener('pointerup',end)
  area.addEventListener('pointercancel',end)
  area.addEventListener('lostpointercapture',end)
  area.addEventListener('wheel',e=>{
    if(get()){
      e.preventDefault()
      cycle(Math.sign(e.deltaY))
    }
  },{passive:false})
  window.addEventListener('keydown',e=>{
    const game=get()
    if(!game)return
    if(game.giftRun && ['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault()
      steerKeys.add(e.code)
      steer()
    }
    if(game.choosing && !e.repeat){
      if(e.code==='KeyA'||e.code==='ArrowLeft')game.input(Action.Route,-1)
      if(e.code==='KeyD'||e.code==='ArrowRight')game.input(Action.Route,1)
    }
    if(e.code==='KeyF' && !e.repeat)game.input(Action.Frost)
    if(e.code==='Space'){
      e.preventDefault()
      if(!e.repeat)pedal(-1,true)
    }
    if(/^Digit[1-4]$/.test(e.code))game.input(Action.Gun,Number(e.code[5])-1)
  })
  window.addEventListener('keyup',e=>{
    if(steerKeys.delete(e.code))steer()
    if(e.code==='Space')pedal(-1,false)
  })
  el('land').onclick=()=>get()?.input(Action.Land)
  return {fire,reset(){
    cannon=undefined
    steerKeys.clear()
    hand=undefined
    steer()
    cover.clear()
    active=undefined
    lastAim=-1
    effects.cursor=null
    get()?.input(Action.Release)
    get()?.input(Action.Rise)
  }}
}
