import test from 'node:test'
import assert from 'node:assert/strict'
import {Trail} from '../src/trail'
import {Game,Action,HZ,freezeTime,type Effect} from '../src/game'
import {stage,FOCAL,walkTicks} from '../src/stage'
import {headY,project,resolve} from '../src/combat'
import {giftAt,giftInterval,giftStart} from '../src/gifts'
import {play,shoot} from './pilot'

function advance(game:Game,n:number){
  for(let i=0;i<n;i++)game.step()
}
function live(){
  const cues:Effect[]=[]
  const g=new Game(e=>cues.push(e))
  advance(g,g.transitTime+112)
  return {g,cues}
}

test('mouse and touch can clear all nine nodes and replay identically',()=>{
  for(const touch of [false,true]){
    const g=play(touch)
    assert.equal(g.phase,'victory','node '+g.node+' score '+g.score+' kills '+g.kills)
    assert.equal(g.node,8)
    assert.ok(g.kills>65)
    const result=Game.replay(g.inputs)
    assert.deepEqual(result,{score:g.score,kills:g.kills,cleared:9,durationMs:Math.floor(g.tick*1000/HZ)})
  }
})

test('camera projection and analytic aim agree at both cover thresholds',()=>{
  const {g}=live()
  for(const cover of [0,.15,.23]){
    g.cover=cover
    for(const e of g.enemies){
      const aim={...project(g,e,headY(e)),touch:false}
      assert.ok(Math.abs(aim.u)<.5)
      const target=resolve(g,aim,g.enemies,g.props,[],[],0)
      assert.ok(target?.type==='enemy' && target.head && target.obj===e)
    }
  }
  assert.ok(Math.abs(2*Math.atan(.5/FOCAL)*180/Math.PI-44)<.001)
})
test('input is locked during transit, then cover reload takes 36 ticks and blocks shots',()=>{
  const g=new Game()
  g.input(Action.Fire,0,0)
  assert.equal(g.shots,0)
  advance(g,g.transitTime)
  g.input(Action.Fire,0,0)
  assert.equal(g.ammo[0],8)
  g.input(Action.Cover)
  advance(g,20)
  g.input(Action.Fire,0,0)
  assert.ok(g.protected && g.reloading)
  assert.equal(g.ammo[0],8)
  advance(g,29)
  assert.equal(g.ammo[0],9)
  assert.equal(g.shots,1)
  g.input(Action.Rise)
  advance(g,22)
  assert.ok(g.cover<.01)
})
test('warning shots miss, a crisis warns and hurts, cover blocks it',()=>{
  const {g,cues}=live()
  while(!cues.some(e=>e.cue==='alarm') && g.elapsed<580)g.step()
  assert.ok(cues.some(e=>e.cue==='enemy'))
  assert.equal(g.lives,3)
  assert.ok(g.enemies.some(e=>e.frame===3 && e.crisis))
  advance(g,83)
  assert.equal(g.lives,3)
  g.step()
  assert.equal(g.lives,2)
  g.input(Action.Cover)
  advance(g,700)
  assert.equal(g.lives,2)
})
test('countdown continues in cover and zero lives ends the run',()=>{
  const g=new Game()
  advance(g,g.transitTime)
  g.input(Action.Cover)
  advance(g,40*HZ)
  assert.equal(g.lives,2)
  advance(g,30*HZ)
  assert.equal(g.phase,'over')
  assert.equal(g.lives,0)
})
test('drum damages a cluster, chain resets on a miss, hydrant adds style',()=>{
  const {g}=live()
  shoot(g,g.props[0],.52)
  assert.equal(g.kills,2)
  assert.equal(g.combo,2)
  assert.equal(g.score,1500)
  advance(g,16)
  g.input(Action.Fire,0,-5800)
  assert.equal(g.combo,0)
  advance(g,16)
  shoot(g,g.props[1],.32)
  assert.equal(g.score,1700)
})
test('reject malformed commands and replay streams outside legal game states',()=>{
  const {g}=live()
  for(const invalid of [null,{},[],[1],[[1,0,0,0]],[[320,0,6000,0]],[[320,0,2.2,0]],[[320,6,9]],[[222222,0,1,1]],[[320,-1]],[[320,3]],[[320,4],[320,4]],Array(4500).fill([100,0,0,0])]){
    assert.equal(Game.replay(invalid),null)
  }
  shoot(g,g.props[0],.5)
  assert.ok(Game.replay(g.inputs))
  assert.equal(Game.replay([...g.inputs,[100,0,0,0]]),null)
  assert.equal(stage.length,9)
})

test('special weapons switch only in cover, SMG holds fire and reverts when empty',()=>{
  const {g}=live()
  g.ammo[1]=5
  g.input(Action.Gun,1)
  assert.equal(g.gun,0)
  g.input(Action.Cover)
  g.input(Action.Gun,1)
  assert.equal(g.gun,1)
  g.input(Action.Rise)
  g.input(Action.Fire,0,-4100)
  advance(g,39)
  assert.equal(g.ammo[1],0)
  assert.equal(g.shots,5)
  assert.equal(g.gun,0)
  advance(g,16)
  assert.equal(g.shots,5)
})

test('shield protects the body while the head remains vulnerable',()=>{
  const {g}=live()
  const e=g.enemies[0]
  e.kind='shield'; e.hp=2
  shoot(g,e,.73)
  assert.equal(e.hp,2)
  advance(g,15)
  shoot(g,e,headY(e))
  assert.equal(e.hp,0)
  assert.equal(g.heads,1)
})
test('shooting through glass breaks the pane first and crisis counters score separately',()=>{
  const {g}=live()
  const e=g.enemies[2]
  e.kind='marksman'
  e.x=0; e.frame=3;e.crisis=true;e.stateTime=70
  g.props=[{kind:'glass',x:0,y:3.98,d:10.12,width:1.65,height:2.15,destroyed:false}]
  shoot(g,e,headY(e))
  assert.equal(e.hp,1)
  assert.ok(g.props[0].destroyed)
  advance(g,16)
  shoot(g,e,headY(e))
  assert.equal(g.counters,1)
  assert.equal(g.score,2300)
})
test('grenade interception and a defensive duck both prevent damage',()=>{
  const {g}=live()
  const origin={x:0,y:3,d:8}
  g.grenades.push({...origin,origin,age:0})
  advance(g,90)
  shoot(g,g.grenades[0])
  assert.equal(g.grenades.length,0)
  assert.equal(g.score,500)
  g.grenades.push({...origin,origin,age:0})
  g.input(Action.Cover)
  advance(g,192)
  assert.equal(g.lives,3)
  assert.equal(g.grenades.length,0)
})
test('boss launchers are separate hit targets and stop firing once destroyed',()=>{
  const {g,cues}=live()
  g.node=8
  const e=g.enemies[1]
  e.kind='boss';e.launchers=[3,3];e.d=7.34;e.y=0;e.x=0;e.hp=25;e.scale=2;e.frame=2
  g.enemies=[e];g.props=[]
  for(const s of [-1,1])for(let i=0;i<3;i++){
    shoot(g,e,2.75,1.08*s)
    advance(g,15)
  }
  assert.deepEqual(e.launchers,[0,0])
  assert.equal(e.hp,17)
  g.input(Action.Cover)
  advance(g,680)
  assert.equal(g.lives,3)
  assert.equal(cues.filter(e=>e.cue==='throw').length,0)
  assert.ok(cues.filter(e=>e.cue==='alarm').length>=2)
})

test('each cleared wave advances without charging ammo or time',()=>{
  const {g,cues}=live()
  shoot(g,g.props[0],.52)
  advance(g,20)
  const last=g.enemies.find(e=>e.hp>0)!
  shoot(g,last,headY(last))
  advance(g,1)
  assert.equal(g.phase,'advance')
  assert.equal(g.leg,0)
  const {remaining,shots,score}=g
  const ammo=[...g.ammo]
  advance(g,walkTicks/2)
  assert.equal(g.walk,.5)
  assert.equal(g.enemies.length,0)
  g.input(Action.Cover)
  g.input(Action.Fire,0,0)
  assert.equal(g.duck,false)
  assert.equal(g.shots,shots)
  assert.deepEqual(g.ammo,ammo)
  advance(g,walkTicks/2)
  assert.equal(g.phase,'combat')
  assert.equal(g.leg,1)
  assert.equal(g.score,score)
  assert.equal(g.remaining,remaining)
  assert.ok(g.enemies.length)
  assert.ok(g.props.every(p=>!p.destroyed))
  assert.equal(cues.filter(e=>e.cue==='foot').length,10)
})

test('a perfect delivery takes three distinct hits, protects once and replays',()=>{
  for(const action of [Action.Fire,Action.Tap]){
    const {g,cues}=live()
    shoot(g,g.props[0],.52)
    advance(g,20)
    const last=g.enemies.find(e=>e.hp>0)!
    shoot(g,last,headY(last))
    advance(g,1)
    assert.ok(g.giftRun)
    const {score,shots,remaining}=g
    const ammo=[...g.ammo]
    for(let i=0;i<3;i++){
      advance(g,giftStart+i*giftInterval+53-g.elapsed)
      const {u,v}=giftAt(g.node,g.elapsed,i)!
      g.input(action,Math.round(u*10000),Math.round(v*10000))
      advance(g,22)
      g.input(action,Math.round(u*10000),Math.round(v*10000))
      assert.equal(g.gifts,i+1)
    }
    assert.equal(g.perfectRuns,1)
    assert.equal(g.score,score+3000)
    assert.deepEqual(g.ammo,ammo)
    assert.equal(g.remaining,remaining)
    assert.equal(g.shots,shots)
    assert.ok(g.shield)
    while(g.shield && !g.finished)g.step()
    assert.equal(g.lives,3)
    assert.equal(cues.filter(e=>e.cue==='save').length,1)
    while(!g.finished)g.step()
    assert.equal(Game.replay(g.inputs)?.score,g.score)
    assert.equal(Game.replay(g.inputs,2),null)
  }
})

test('all flying targets fit a portrait tablet and remain visually separated',()=>{
  for(let n=0;n<8;n++)for(let t=0;t<walkTicks;t++){
    const visible=[0,1,2].map(i=>giftAt(n,t,i)).filter(g=>!!g)
    for(const g of visible){
      assert.ok(Math.abs(g.u)+.15*g.size<=.5)
      assert.ok(Math.abs(g.v)+.105*g.size<=.42)
    }
    if(visible.length===2){
      const [a,b]=visible
      assert.ok(Math.hypot(a.u-b.u,a.v-b.v)>.2)
    }
  }
})

test('safe and risky crossings are distinct, replayable and never double count a choice',()=>{
  const safe=play(true,35,undefined,true,-1)
  const risky=play(false,35,undefined,true,1)
  for(const g of [safe,risky]){
    assert.equal(g.phase,'victory')
    const choices=g.inputs.filter(e=>e[1]===Action.Route)
    assert.equal(choices.length,5)
    assert.equal(Game.replay(g.inputs)?.score,g.score)
    const replacement=g.inputs.flatMap(e=>e===choices[0]?[e,e]:[e])
    assert.equal(Game.replay(replacement),null)
    assert.equal(Game.replay(g.inputs,3),null)
  }
  assert.equal(safe.bounties,0)
  assert.equal(risky.bounties,5)
  assert.ok(risky.kills>=safe.kills+9)
  assert.equal(play(true,35,undefined,true).score,safe.score)
})

test('snowman hunt grants one reward per stop and restores a missing life every third hit',()=>{
  const {g}=live()
  g.lives=2
  g.snowmen=2
  const secret=g.snowman!
  shoot(g,secret,.67)
  assert.equal(g.lives,3)
  assert.equal(g.snowmen,3)
  assert.equal(g.snowman,undefined)
  advance(g,20)
  shoot(g,secret,.67)
  assert.equal(g.snowmen,3)
  for(const touch of [false,true]){
    // 36 ticks lines up with the launcher's 72-tick cycle.
    const all=play(touch,36,undefined,true,-1,true)
    assert.equal(all.snowmen,9)
    assert.equal(all.phase,'victory')
    assert.equal(Game.replay(all.inputs)?.score,all.score)
  }
})
test('a late duck reflects one live shot, early cover stays defensive',()=>{
  for(const late of [false,true]){
    const {g,cues}=live()
    while(!cues.some(e=>e.cue==='alarm') && g.elapsed<580)g.step()
    const gunner=g.enemies.find(e=>e.frame===3 && e.crisis)!
    if(late)advance(g,gunner.stateTime-24)
    g.input(Action.Cover)
    advance(g,gunner.stateTime)
    assert.equal(g.lives,3)
    assert.equal(g.parries,Number(late))
    assert.equal(gunner.hp===0,late)
    assert.equal(cues.filter(e=>e.cue==='parry').length,Number(late))
    advance(g,500)
    assert.equal(g.parries,Number(late))
  }
})

test('gingerbread runs toward Santa, previous score tickets keep their original waves',()=>{
  const g=new Game()
  g.node=2
  advance(g,g.transitTime+125)
  const cookie=g.enemies.find(e=>e.kind==='cookie')!
  const start=cookie.d
  advance(g,145)
  assert.ok(start>6 && cookie.d<3.3)
  const old=play(false,35,4,true,1,true)
  assert.equal(old.phase,'victory')
  assert.equal(old.score,484200)
  assert.equal(Game.replay(old.inputs,4)?.score,old.score)
  assert.ok(play(false,35,5,true,1,true).kills>=old.kills+10)
})
test('Frost stops live attacks and grenades while reload and stage clock continue',()=>{
  const {g,cues}=live()
  g.ammo[0]=4
  while(!cues.some(e=>e.cue==='alarm') && g.elapsed<580)g.step()
  const e=g.enemies.find(e=>e.crisis)!
  const at={x:1,y:1,d:4}
  g.grenades.push({...at,origin:at,age:140})
  const {stateTime}=e
  const remain=g.remaining
  g.input(Action.Frost)
  g.input(Action.Frost)
  assert.equal(g.inputs.length,1)
  g.input(Action.Cover)
  advance(g,freezeTime)
  assert.equal(e.stateTime,stateTime)
  assert.equal(g.grenades[0].age,140)
  assert.equal(g.ammo[0],9)
  assert.equal(g.frozen,0)
  assert.equal(g.remaining,remain-freezeTime)
  assert.equal(g.lives,3)
  advance(g,1)
  assert.equal(e.stateTime,stateTime-1)
  assert.equal(g.grenades[0].age,141)
})

test('Frost recharges on kills and replay checks reject duplicate or pre-Frost activations',()=>{
  const g=play(false,35,undefined,true,1,true,true)
  const casts=g.inputs.filter(cmd=>cmd[1]===Action.Frost)
  assert.equal(g.phase,'victory')
  assert.ok(casts.length>=7 && casts.length<=1+Math.floor(g.kills/9))
  assert.equal(Game.replay(g.inputs)?.score,g.score)
  assert.equal(Game.replay(g.inputs,5),null)
  assert.equal(Game.replay(g.inputs.flatMap(c=>c===casts[0]?[c,c]:[c])),null)
  const legacy=play(false,35,5,true,1,true)
  assert.equal(legacy.score,550100)
  assert.equal(Game.replay(legacy.inputs,5)?.score,legacy.score)
})

test('stage stars persist across attempts, require clearing and only open adjacent stops',()=>{
  const route=new Trail()
  assert.equal(route.encoded,'0--------')
  route.cleared(4,7)
  assert.equal(route.total,0)
  route.cleared(0,5)
  route.cleared(0,3)
  route.cleared(1,1)
  const restored=new Trail(route.encoded)
  assert.equal(restored.total,4)
  assert.equal(restored.encoded,'710------')
  assert.equal(new Trail('77X732').encoded,'770------')
  for(let i=0;i<stage.length;i++)restored.cleared(i,7)
  assert.equal(restored.total,27)
  for(const node of [0,2,4,8]){
    const g=new Game(undefined,undefined,node)
    assert.equal(g.node,node)
    assert.deepEqual(g.props.map(p=>p.kind),stage[node].props.map(p=>p.kind))
    // Let the balcony elf run past the snowman.
    advance(g,g.transitTime+120)
    assert.equal(g.stars,5)
    shoot(g,g.snowman!,.67)
    assert.equal(g.stars,7)
    while(g.lives===3)g.step()
    assert.equal(g.stars,3)
  }
})
