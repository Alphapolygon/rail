import {award,selectStage,updateRoute,goldUnlocked} from './route'
import {archive,beginStory,chapter} from './story'
import {icons,icon} from './icons'
import {animateTitle} from './title'
import {Game,HZ,type Effect} from './game'
import type {Renderer} from './renderer'
import {Effects} from './effects'
import {AudioEngine} from './audio'
import {bindControls} from './input'
import {el,format,hud} from './hud'
import {closePanel,flip,panel,preferences} from './state'
import {help,pauseMenu,result,settings} from './menu'
import {Scores} from './scores'
import {ready} from './art'

icons()
const art=animateTitle()
const effects=new Effects()
const audio=new AudioEngine()
const scores=new Scores()
let renderer:Renderer|undefined
let game:Game|undefined
let paused=false,loading=false
let last=0,carry=0
let scene=''
const active=()=>paused||loading||game?.finished?undefined:game
const {fire,reset:resetInputs}=bindControls(active,effects,()=>preferences.toggle)
const deploy=el('deploy') as HTMLButtonElement
const refresh=()=>{
  el('sound').innerHTML=icon(preferences.sound?'volume':'mute')
  el('sound').setAttribute('aria-label',preferences.sound?'Mute audio':'Enable audio')
  updateRoute()
  effects.gold=goldUnlocked()
  el('best').textContent=format(scores.best)
  audio.enable(preferences.sound,preferences.music)
}
function home(){
  resetInputs()
  closePanel()
  audio.stop()
  game=undefined
  paused=false
  el('hud').hidden=true
  el('home').hidden=false
  refresh()
}
function soundAndFx(e:Effect){
  if(!game)return
  if(e.cue==='clear'){
    award(game.node,game.stars)
    effects.gold=goldUnlocked()
    if(game.stars===7)audio.cue('charged')
  }
  audio.cue(e.cue,game.combo)
  effects.event(game,e)
}
function begin(){
  if(loading)return
  audio.unlock()
  beginStory()
  chapter(0,()=>void start())
}
function practice(stop:number,flight=false){
  beginStory()
  void start(stop,flight)
}
async function start(from?:number,flight=false){
  if(loading)return
  loading=true
  audio.unlock()
  audio.cue('button')
  closePanel()
  el('home').hidden=false
  el('hud').hidden=true
  deploy.disabled=true
  deploy.innerHTML='DEPLOYING…'
  resetInputs()
  game=new Game(soundAndFx,undefined,from)
  if(flight)game.takeOff()
  effects.reset()
  try{
    if(!renderer){
      const [{Renderer}]=await Promise.all([import('./renderer'),ready()])
      const instance=new Renderer()
      await instance.init(el('world'),game)
      renderer=instance
    }
    if(from===undefined)scores.begin()
    paused=false
    scene=''
    el('hud').hidden=false
    el('home').hidden=true
    carry=0
    last=performance.now()
  }catch(error){
    console.error(error)
    home()
    panel('VIDEO ERROR','<p>Couldn’t start the 3D renderer. Check that hardware acceleration and WebGPU or WebGL 2 are available.</p><button id="again">TRY AGAIN</button>',closePanel)
    el('again').onclick=()=>void start(from,flight)
  }finally{
    loading=false
    deploy.disabled=false
    deploy.innerHTML=icon('go')+'TAP TO DEPLOY'
    if(document.hidden)pause()
  }
}
function pause(){
  if(!active())return
  resetInputs()
  paused=true
  audio.stop()
  const resume=()=>{
    closePanel()
    paused=false
    last=performance.now()
    audio.unlock()
    audio.play(game!.node===8?3:Math.floor(game!.node/3))
  }
  pauseMenu(resume,home,refresh)
}
function finish(g:Game){
  resetInputs()
  audio.stop()
  const ranked=g.practice===undefined
  const record=ranked && scores.finish(g)
  const show=()=>result(g,record,begin,home,()=>scores.board(show),()=>practice(g.node),ranked && scores.canPost?()=>scores.entry(g,show):undefined)
  if(g.phase==='victory')chapter(3,show)
  else show()
}
function draw(g:Game){
  const key=g.node+g.phase
  if(scene!==key){
    scene=key
    if(g.flight){
      effects.reset()
      audio.play(Math.floor(g.node/3))
      audio.cue('ready')
    }
    if(g.phase==='transit'){
      effects.line(g.level.arrival,g.tick)
      audio.play(g.node===8?3:Math.floor(g.node/3))
    }
    if(g.phase==='clear')effects.line(g.level.clear,g.tick)
  }
  const sockets=renderer!.render(g,effects.glow(g.tick),preferences.reduced,effects.stride)
  effects.draw(g,preferences.banter,preferences.reduced,sockets)
  hud(g,preferences.toggle)
}
function frame(now:number){
  const run=active()
  if(run && renderer){
    const ms=Math.max(0,now-last)
    renderer.adapt(ms)
    carry+=Math.min(.125,ms/1000)*HZ
    const previous=run.node
    while(carry>=1 && !run.finished){
      fire()
      run.step()
      carry--
    }
    if(run.node!==previous && run.node%3===0){
      resetInputs()
      paused=true
      audio.stop()
      chapter(run.node/3,()=>{
        paused=false
        last=performance.now()
        if(document.hidden)pause()
      })
    }
    if(!paused)draw(run)
    if(run.finished)finish(run)
  }else if(!el('home').hidden && !preferences.reduced)art(now,effects.gold)
  last=now
  requestAnimationFrame(frame)
}
new ResizeObserver(()=>{
  const root=el('game')
  renderer?.size(root.clientWidth,root.clientHeight)
  effects.resize()
  if(renderer&&game&&!loading&&!paused)draw(game)
}).observe(el('game'))

el('pause').onclick=pause
el('help').onclick=()=>help(closePanel)
el('scores').onclick=()=>scores.board(closePanel)
el('settings').onclick=()=>settings(closePanel,refresh)
el('sound').onclick=()=>{
  flip('sound')
  refresh()
  if(preferences.sound){audio.unlock();audio.cue('button')}
}
el('trail').onclick=()=>selectStage(practice)
el('book').onclick=archive
deploy.onclick=begin
window.addEventListener('keydown',e=>{
  if(e.repeat||!el('overlay').hidden)return
  if(e.code==='Escape'||e.code==='KeyP')pause()
  if(e.code==='Enter'&&!game && !(e.target instanceof HTMLButtonElement))begin()
})
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
home()
requestAnimationFrame(frame)
