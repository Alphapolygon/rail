import {el} from './hud'
import {closePanel,panel,read,store} from './state'
import {icon} from './icons'
import './story.css'

const pages=[
  {
    title:'Sleighjacked!', place:'CHRISTMAS EVE',
    scenes:[
      ['Tonight','Krampus kidnapped Holly, Santa’s girlfriend and mechanic, in Santa’s own sleigh.','Krampus escapes over the rooftops with Holly in the sleigh.'],
      ['Santa','He’s got my girl, my ride and a full tank of eggnog. I’m taking back two of those.','Santa tightens his gloves outside the cinema.']
    ]
  },
  {
    title:'Red nose radio', place:'TINSEL TOWN • CLEARED',
    scenes:[
      ['Holly','Nick? I wired a radio into Rudolph’s spare nose. We’re over the toy works.','Holly speaks into a makeshift radio behind Krampus.'],
      ['Santa','I hear you, honey. Any chance you can make that thing land?','Santa answers on his radio in the wrecked mall.']
    ]
  },
  {
    title:'Cut the red wire', place:'WORKSHOP • CLEARED',
    scenes:[
      ['Holly','Sure. How attached are you to the landing gear?','Holly cuts the power to the sleigh above the factory.'],
      ['Krampus','MY SLEIGH! My beautiful, freshly stolen sleigh!','Stranded at the rooftop sleighport, Krampus arms his rocket launchers.']
    ]
  },
  {
    title:'Home for Xmas', place:'KRAMPUS • DEFEATED',
    scenes:[
      ['Santa','You saved Christmas, Holly. Anything you want, just name it.','Santa and Holly embrace on the snowy rooftop.'],
      ['Holly','The keys.','Holly floors it into the sunrise while Santa hangs on to his hat.']
    ]
  }
]
let unlocked=Math.max(1,Math.min(pages.length,Number(read('comic'))||1))
const seen=new Set<number>()
let skipped=false
export function beginStory(){skipped=false}
export function archive(){
  const show=(page:number)=>illustrate(page,closePanel,true,show)
  show(0)
}

// Nothing in this layer advances a simulation tick or adds replay inputs.
// New pages appear once. Skipping suppresses cutscenes through this run.
export function chapter(index:number,done:()=>void){
  const fresh=!seen.has(index) && !read('read'+index)
  unlocked=Math.max(unlocked,index+1)
  store('comic',String(unlocked))
  if(skipped || !fresh){done();return}
  const leave=()=>{seen.add(index);store('read'+index,'1');done()}
  illustrate(index,leave,false,()=>{skipped=true;leave()})
}

function illustrate(index:number,done:()=>void,library:boolean,go:(page:number)=>void){
  const page=pages[index]
  const end=index===pages.length-1
  const forward=library?(index===unlocked-1?'CLOSE':'NEXT'):end?'RESULTS':index===0?'LET’S GO':'CONTINUE'
  const back=library?(index===0?'CLOSE':'PREV'):end?'CLOSE':'SKIP STORY'
  const exit=()=>{if(!library)closePanel();done()}
  const art=import.meta.env.BASE_URL+'comic-'+(1+Math.floor(index/2))+'.webp'
  const body=page.scenes.map(([name,line,alt],i)=>
    '<figure><div role="img" aria-label="'+alt+'" style="--frame:url('+art+');--origin:'+
    (i?'99.5%':'0.5%')+' '+(index%2?'99.5%':'0.5%')+'"></div>'+
    '<figcaption><b>'+name+'</b> '+line+'</figcaption></figure>').join('')
  panel(page.title,`
    <div class="comic">
      <div class="issue"><span>NO. 0${index+1}</span> ${page.place}</div>
      <h3>${page.title}</h3>
      ${body}
      <div class="row">
        <button id="storyBack">${back}</button>
        <button autofocus class="primary" id="storyNext">${forward}${icon('go')}</button>
      </div>
      ${library?'<div class="storyNote">'+(index+1)+' / '+pages.length+'   •   '+unlocked+' UNLOCKED</div>':''}
    </div>`,exit)
  el('storyNext').focus({preventScroll:true})
  el('storyNext').onclick=()=>library && index<unlocked-1?go(index+1):exit()
  el('storyBack').onclick=()=>{
    if(library){if(index)go(index-1);else exit()}
    else {closePanel();if(end)done();else go(index)}
  }
}
