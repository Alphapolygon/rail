import {el} from './hud'
import {icon} from './icons'

export function read(key:string){
  try{return localStorage.getItem('vector.'+key)??''}catch{return ''}
}
export function store(key:string,value:string){
  try{localStorage.setItem('vector.'+key,value)}catch{ /* Private mode. */ }
}

export const preferences={
  sound:read('sound')!=='0',
  music:read('music')!=='0',
  banter:read('banter')!=='0',
  toggle:read('toggle')==='1',
  reduced:read('reduced')?read('reduced')==='1':matchMedia('(prefers-reduced-motion: reduce)').matches
}
export function flip(key:keyof typeof preferences){
  preferences[key]=!preferences[key]
  store(key,preferences[key]?'1':'0')
}
let back:(()=>void)|undefined
let scope=new AbortController()
let previous:HTMLElement|null=null

export function closePanel(){
  back=undefined
  scope.abort()
  el('overlay').hidden=true
  el('panel').replaceChildren()
  el('home').inert=false
  el('hud').inert=false
  previous?.focus({preventScroll:true})
  previous=null
}

export function panel(heading:string,content:string,cancel?:()=>void){
  if(el('overlay').hidden)previous=document.activeElement as HTMLElement
  scope.abort()
  scope=new AbortController()
  back=cancel
  el('home').inert=true
  el('hud').inert=true
  el('overlay').hidden=false
  const p=el('panel')
  p.innerHTML='<h2 id="heading">'+heading+'</h2>'+
    (cancel?'<button id="close" class="icon" aria-label="Back">'+icon('close')+'</button>':'')+content
  if(cancel)el('close').onclick=cancel
  p.scrollTop=0
  p.querySelector<HTMLElement>('[autofocus],button:not(.icon)')?.focus({preventScroll:true})
  return scope.signal
}
window.addEventListener('keydown',e=>{
  if(e.code==='Escape' && !el('overlay').hidden){
    e.preventDefault()
    e.stopImmediatePropagation()
    back?.()
  }
})
