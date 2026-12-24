import {stage,district} from './stage'
import {Trail,medals,countStars} from './trail'
import {icon} from './icons'
import {el} from './hud'
import {closePanel,panel,read,store} from './state'
import './route.css'

const trail=new Trail(read('route'))
const maxStars=stage.length*3
export const goldUnlocked=()=>trail.total===maxStars
export function updateRoute(){
  el('home').classList.toggle('champion',goldUnlocked())
  el('earned').textContent=trail.total+' / '+maxStars
}
const stars=(mask:number)=>medals.map(bit=>'<i class="'+(mask&bit?'lit':'')+'">'+icon('star')+'</i>').join('')
export function award(index:number,mask:number){
  const before=goldUnlocked()
  trail.cleared(index,mask)
  store('route',trail.encoded)
  const strip=el('medals')
  strip.innerHTML=stars(mask)+(!before && goldUnlocked()?'<b>GOLDEN CLAUS UNLOCKED!</b>':'')
  strip.setAttribute('aria-label',countStars(mask)+' of 3 stars')
  strip.setAttribute('role','img')
}

export function selectStage(start:(stop:number,flight?:boolean)=>void){
  const block=(i:number)=>{
    const stop=stage[i]
    const mask=trail.stops[i]
    const locked=mask<0
    const name=stop.sign
    const note=locked?'locked':countStars(mask)+' of 3 stars'
    return '<button class="stop" id="stop'+i+'" aria-label="'+name+', '+note+'" '+(locked?'disabled':'')+'>'+
      '<span style="background-position:'+i%3*50+'% '+Math.floor(i/3)*50+'%">'+(locked?icon('lock'):'')+'</span>'+
      '<b>'+name+'</b><small>'+(locked?'LOCKED':stars(mask))+'</small></button>'
  }
  panel('STAGE SELECT',`
    <div class="select-info"><span>${icon('star')}${trail.total} / ${maxStars}</span> PRACTICE • UNRANKED</div>
    ${district.map((title,i)=>'<div class="chapter"><b>0'+(i+1)+' &nbsp; '+title+'</b><div>'+
      [0,1,2].map(n=>block(i*3+n)).join('')+'</div></div>').join('')}
    <div class="goals"><b>${icon('star')} Clear</b><b>${icon('star')} Find snowman</b><b>${icon('star')} Lose no hearts</b></div>
    <p>Start at any open stop. Only full runs from Tap to Deploy count for high scores. ${goldUnlocked()?'Golden Claus unlocked!':'Earn all 27 stars for Golden Claus.'}</p>
    <div class="row"><button id="return">MAIN MENU</button><button id="tryFlight">SLEIGH RUN ${icon('go')}</button></div>`,closePanel)
  trail.stops.forEach((v,i)=>{if(v>=0)el('stop'+i).onclick=()=>start(i)})
  el('return').onclick=closePanel
  el('tryFlight').onclick=()=>start(1,true)
}
