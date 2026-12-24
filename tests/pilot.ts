import {flyingPose} from '../src/flight'
import {Game,Action,maxTicks} from '../src/game'
import {giftAt,giftInterval,giftStart} from '../src/gifts'
import {project,headY,armX,armY,type Body} from '../src/combat'

export function shoot(game:Game,at:Body,dy=0,dx=0,touch=false){
  const {u,v}=project(game,at,dy,dx)
  if(Math.abs(u)>.5||Math.abs(v)>.85)return
  game.input(touch?Action.Tap:Action.Fire,Math.round(u*10000),Math.round(v*10000))
  game.input(Action.Release)
}

export function play(touch=false,delay=32,rules?:number,collect=false,route=0,hunt=false,ice=false,air=false){
  const g=new Game(undefined,rules)
  let fire=0
  while(!g.finished && g.tick<maxTicks){
    g.step()
    if(air && g.flight && g.elapsed%30===0){
      for(const elf of g.flight.raiders){
        const p=flyingPose(elf,g.elapsed)
        if(p && p.p>.26 && Math.abs(p.u)<.4){
          g.input(touch?Action.Tap:Action.Fire,Math.round(p.u*10000),Math.round(p.v*10000))
          break
        }
      }
    }
    if(route && g.choosing && g.elapsed===114)g.input(Action.Route,route)
    if(collect && g.giftRun){
      const offset=g.elapsed-giftStart-71
      if(offset>=0 && offset%giftInterval===0 && offset/giftInterval<3){
        const {u,v}=giftAt(g.node,g.elapsed,offset/giftInterval)!
        g.input(touch?Action.Tap:Action.Fire,Math.round(u*10000),Math.round(v*10000))
      }
    }
    if(g.phase!=='combat')continue
    if(ice && g.canFreeze && g.elapsed>114)g.input(Action.Frost)
    if(!g.ammo[g.gun])g.input(Action.Cover)
    if(g.duck&&g.ammo[0]===9)g.input(Action.Rise)
    if(g.tick<fire ||g.duck ||g.cover>.2)continue
    const gate=g.props.find(p=>!p.destroyed && (p.kind==='wall'||p.kind==='glass'))
    const enemy=g.enemies.filter(e=>e.hp>0 && !e.delay && e.age>54).sort((a,b)=>+b.crisis-+a.crisis || a.d-b.d)[0]
    if(hunt && g.snowman)shoot(g,g.snowman,.67,0,touch)
    else if(g.grenades.length)shoot(g,g.grenades[0],0,0,touch)
    else if(gate)shoot(g,gate,gate.height/2,0,touch)
    else if(enemy){
      const i=enemy.launchers.findIndex(x=>x>0)
      if(i>=0)shoot(g,enemy,armY,armX(i),touch)
      else shoot(g,enemy,headY(enemy),0,touch)
    }else continue
    fire=g.tick+delay
  }
  return g
}
