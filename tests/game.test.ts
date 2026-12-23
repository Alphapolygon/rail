import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,Action,HZ,type Effect} from '../src/game'
import {stage,FOCAL} from '../src/stage'
import {headY,project,resolve} from '../src/combat'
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
