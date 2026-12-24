import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,Action,HZ} from '../src/game'
import {flyingPose,flightTicks} from '../src/flight'
import {play} from './pilot'

function firstFlight(){
  const g=new Game()
  const run=play()
  let input=0
  while(!g.flight && g.tick<4000){
    g.step()
    while(run.inputs[input]?.[0]===g.tick){
      const [,action,...args]=run.inputs[input++]
      g.input(action,...args)
    }
  }
  assert.equal(g.phase,'flight')
  assert.equal(g.node,1)
  return g
}
test('first clear launches a 30 second ride, preserves ground resources and lands at Nog Stop',()=>{
  const g=firstFlight()
  const {lives,remaining,shots}=g
  const ammo=[...g.ammo]
  assert.equal(flightTicks,30*HZ)
  for(let i=0;i<flightTicks;i++){
    if(i===210)g.input(Action.Fire,4000,3100)
    if(i===215)g.input(Action.Cover)
    assert.equal(g.phase,'flight')
    g.step()
  }
  assert.equal(g.flight,undefined)
  assert.equal(g.phase,'transit')
  assert.equal(g.level.sign,'NOG STOP')
  assert.deepEqual(g.ammo,ammo)
  assert.deepEqual([g.lives,g.remaining,g.shots,g.duck],[lives,remaining,shots,false])
})
test('flight has a bounded fire rate, two-hit armor and a real escape penalty',()=>{
  const g=firstFlight()
  const f=g.flight!
  const hit=(i:number)=>{
    const p=flyingPose(f.raiders[i],g.elapsed)!
    g.input(Action.Fire,Math.round(p.u*10000),Math.round(p.v*10000))
  }
  while(g.elapsed<216)g.step()
  hit(0)
  assert.equal(f.streak,1)
  const count=g.inputs.length
  g.input(Action.Fire,0,0)
  assert.equal(g.inputs.length,count)
  while(g.elapsed<f.raiders[4].spawn+81)g.step()
  assert.equal(f.streak,0)
  hit(4)
  assert.equal(f.raiders[4].hp,1)
  for(let i=0;i<19;i++)g.step()
  hit(4)
  assert.equal(f.kills,2)
  assert.equal(g.airScore,450)
})
test('reaching the air quota arms the shield for the next stop before its first shot',()=>{
  const g=firstFlight()
  const f=g.flight!
  assert.equal(g.shield,false)
  while(g.flight){
    g.step()
    if(!g.flight || g.elapsed%28!==0 || f.kills>=f.goal)continue
    for(const elf of f.raiders){
      const p=flyingPose(elf,g.elapsed)
      if(!p||p.p<.23)continue
      g.input(Action.Fire,Math.round(p.u*10000),Math.round(p.v*10000))
      if(f.kills<f.goal)assert.equal(g.shield,false)
      break
    }
  }
  assert.equal(f.kills,f.goal)
  assert.ok(g.shield)
})

test('early landing cannot be repeated and is replayed with the correct duration',()=>{
  const g=firstFlight()
  g.input(Action.Land)
  assert.equal(g.elapsed,0)
  for(let i=0;i<240;i++)g.step()
  g.input(Action.Land)
  const cmd=g.inputs.at(-1)!
  assert.equal(cmd[1],Action.Land)
  g.input(Action.Land)
  assert.equal(g.inputs.at(-1),cmd)
  for(let i=0;i<300;i++)g.step()
  assert.equal(g.phase,'transit')
  while(!g.finished)g.step()
  assert.equal(Game.replay(g.inputs)?.durationMs,Math.floor(g.tick*1000/HZ))
  assert.equal(Game.replay([...g.inputs,cmd]),null)
  assert.equal(Game.replay(g.inputs,6),null)
})
test('all eight formations can be cleared with taps and mouse, older rules keep their speed',()=>{
  const old=play(false,35,6,true,1,true,true)
  assert.equal(old.phase,'victory')
  assert.equal(old.airKills,0)
  assert.equal(Game.replay(old.inputs,6)?.score,old.score)
  const idle=play(false,35,undefined,true,1,true,true)
  assert.equal(idle.tick-old.tick,8*flightTicks)
  for(const mobile of [false,true]){
    const g=play(mobile,35,undefined,true,1,true,true,true)
    assert.equal(g.phase,'victory')
    assert.equal(g.airKills,164)
    assert.ok(g.airScore>100000)
    assert.equal(g.airScore,135900)
    assert.equal(Game.replay(g.inputs)?.score,g.score)
    assert.equal(Game.replay(g.inputs)?.kills,g.kills)
  }
})
