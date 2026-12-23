import {Game,version} from './game'
import {el,format} from './hud'
import {panel,read,store} from './state'
import {challenge} from './turnstile.js'
import {icon} from './icons'
import './scores.css'

interface Row {name:string; score:number; kills:number; cleared:number; country:string; me:boolean}
interface Entry extends Row {when:number}
interface Standings {country:string;rows:Row[];mine:null|{score:number;kills:number;rank:number}}
interface Pass {ticket:{id:string;start:number;signature:string};sitekey:string}
type Board='world'|'country'|'device'

const origin=(import.meta.env.VITE_SCORE_ORIGIN as string|undefined)?.replace(/\/$/,'')||''
const enabled=!!origin
const days=86400000
const week=(now:number)=>Math.floor((now+3*days)/(7*days))
const blank=()=>({country:'',rows:[],mine:null})
const errors:Record<number,string>={
  403:'Verification failed. Try again.',409:'That replay has already been used.',
  410:'Run expired. Start a new game.',422:'Replay rejected. Check your game version.',
  425:'Check was early. Wait a second and retry.',429:'Too many requests. Try again in a minute.'
}
let id=read('player')
function player(){
  if(!/^[a-f0-9]{64}$/.test(id)){
    id=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')
    store('player',id)
  }
  return 'Bearer '+id
}
async function request<T>(path:string,signal:AbortSignal,body?:object):Promise<T>{
  const timeout=new AbortController()
  const cancel=()=>timeout.abort()
  const timer=setTimeout(cancel,10000)
  try {
    signal.throwIfAborted()
    signal.addEventListener('abort',cancel,{once:true})
    const headers=new Headers({Authorization:player()})
    if(body)headers.set('Content-Type','application/json')
    const result=await fetch(origin+path,{
      headers,method:body||path==='/runs'?'POST':'GET',body:body?JSON.stringify(body):undefined,
      redirect:'error',credentials:'omit',signal:timeout.signal
    })
    if(!result.ok)throw new Error(errors[result.status]||'Score service unavailable.')
    return await result.json()
  } catch(error) {
    if(timeout.signal.aborted&&!signal.aborted)throw new Error('Score service timed out. Try again.')
    if(error instanceof TypeError)throw new Error('Can’t reach the score service. Check your connection.')
    throw error
  } finally{
    signal.removeEventListener('abort',cancel)
    clearTimeout(timer)
  }
}

function history():Entry[]{
  try {
    const saved=JSON.parse(read('history'))
    if(Array.isArray(saved))return saved.filter(e=>e && Number.isSafeInteger(e.score) && Number.isSafeInteger(e.kills))
  } catch { /* Older or damaged local scores. */ }
  return []
}
export class Scores {
  private records=history()
  private pass:Promise<Pass|null>=Promise.resolve(null)
  private run?:AbortController
  private current?:Entry
  private scope:Board=enabled?'world':'device'
  private weekly=false
  private metric:'score'|'kills'='score'
  private posted=false
  best=Math.max(Number(read('best'))||0,0,...this.records.map(e=>e.score))

  begin(){
    this.run?.abort()
    this.run=new AbortController()
    this.posted=false
    this.current=undefined
    this.pass=enabled?request<Pass>('/runs',this.run.signal).catch(()=>null):Promise.resolve(null)
  }
  finish(game:Game){
    if(game.practice!==undefined || !game.score)return false
    const record=game.score>this.best
    if(record){
      this.best=game.score
      store('best',String(this.best))
    }
    this.current={name:'YOU',score:game.score,kills:game.kills,cleared:game.node+Number(game.phase==='victory'),country:'',me:true,when:Date.now()}
    this.records=[this.current,...this.records].slice(0,200)
    store('history',JSON.stringify(this.records))
    return record
  }
  get canPost(){return enabled&&!this.posted&&!!this.current}
  entry(game:Game,close:()=>void){
    const signal=panel('POST SCORE',`
      <div class="total"><small>FINAL SCORE</small><strong>${format(game.score)}</strong></div>
      <label for="initials">ENTER THREE INITIALS</label>
      <input id="initials" type="text" autocomplete="off" autocapitalize="characters" maxlength="3" spellcheck="false">
      <p>Posting shares your initials, country, points, kills and progress. Your inputs are checked by replaying the run.</p>
      <p id="status" role="status"></p>
      <button id="submit" class="primary">${icon('cup')}POST SCORE</button><button id="cancel">BACK</button>`,close)
    const input=el('initials') as HTMLInputElement
    const submit=el('submit') as HTMLButtonElement
    const status=el('status')
    input.value=/^[A-Z]{3}$/.test(read('name'))?read('name'):'ACE'
    input.focus();input.select()
    input.oninput=()=>{
      input.value=input.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,3)
      submit.disabled=input.value.length!==3
    }
    input.onkeydown=e=>{if(e.key==='Enter')submit.click()}
    el('cancel').onclick=close
    submit.onclick=async()=>{
      const name=input.value
      if(submit.disabled||!/^[A-Z]{3}$/.test(name))return
      input.disabled=submit.disabled=true
      status.textContent='Checking run ticket…'
      const pass=await this.pass
      if(signal.aborted)return
      if(!pass?.sitekey||!pass.ticket){
        status.textContent='No online ticket for this run. Your local score is saved.'
        return
      }
      try{
        status.textContent='Verifying with Cloudflare…'
        const token=await challenge(pass.sitekey,pass.ticket.id,signal)
        if(signal.aborted)return
        status.textContent='Replaying run…'
        const data=await request<Row>('/scores',signal,{ticket:pass.ticket,challenge:token,version,inputs:game.inputs,name})
        if(signal.aborted)return
        if(data.score!==game.score||data.kills!==game.kills)throw Error('Game version mismatch.')
        this.posted=true
        store('name',name)
        if(this.current){
          this.current.name=name
          store('history',JSON.stringify(this.records))
        }
        this.scope='world'
        this.weekly=false
        this.metric='score'
        this.board(close,game.score)
      }catch(e){
        if(!signal.aborted){
          input.disabled=submit.disabled=false
          status.textContent=e instanceof Error?e.message:'Verification failed. Try again.'
        }
      }
    }
  }
  board(close:()=>void,verified?:number){
    const signal=panel('HIGH SCORES',`
      <div class="row tabs"><button id="rank-world">WORLD</button><button id="rank-country">COUNTRY</button><button id="rank-device">DEVICE</button></div>
      <div class="row filters"><button id="period"></button><button id="metric"></button></div>
      <div id="ranking">
        <div class="record labels"><span>#</span><span>NAME</span><span>STOPS</span><span>KILLS</span><span>SCORE</span></div>
        <div id="rows"></div>
      </div>
      <p role="status" id="status"></p>
      <div class="row"><button id="prev" aria-label="Previous page">◀</button><button id="back">BACK</button><button id="next" aria-label="Next page">▶</button></div>`,close)
    let page=0, seq=0, result:Standings=blank()
    const rows=el('rows'),status=el('status')
    const prev=el('prev') as HTMLButtonElement,next=el('next') as HTMLButtonElement
    function render(){
      rows.replaceChildren()
      result.rows.slice(page*8,(page+1)*8).forEach((row,i)=>{
        const item=document.createElement('div')
        item.className='record'+(row.me?' self':'')
        const code=row.country?' '+row.country:''
        for(const label of [page*8+i+1,row.name+code,row.cleared+'/9',row.kills,format(row.score)]){
          const cell=document.createElement('span')
          cell.textContent=String(label)
          item.append(cell)
        }
        rows.append(item)
      })
      prev.disabled=!page
      next.disabled=(page+1)*8>=result.rows.length
    }
    const load=async()=>{
      const id=++seq
      page=0;result=blank()
      const {scope,weekly,metric}=this
      for(const key of ['device','world','country'])el('rank-'+key).setAttribute('aria-pressed',String(scope===key))
      el('period').textContent=weekly?'THIS WEEK ↻':'ALL TIME ↻'
      el('metric').textContent=metric==='score'?'BY SCORE ↻':'BY KILLS ↻'
      render()
      if(scope==='device'){
        const now=week(Date.now())
        result.rows=this.records.filter(r=>!weekly||week(r.when)===now)
          .sort((a,b)=>b[metric]-a[metric] || a.when-b.when).slice(0,100)
        status.textContent='Saved on this device.'
      }else if(!enabled){
        status.textContent='Online rankings aren’t connected. The Device tab shows your local scores.'
        return
      }else{
        status.textContent='Loading scores…'
        try{
          const data=await request<Standings>('/scores?'+new URLSearchParams({scope,period:weekly?'week':'all',metric}),signal)
          if(signal.aborted||id!==seq)return
          result=data
          if(scope==='country'&&!data.country){
            status.textContent='Country unavailable for this connection.'
            return
          }
          status.textContent=(verified?'Verified '+format(verified)+' • ':'')+(scope==='country'?result.country:'WORLD')+
            (result.mine?'  /  YOUR RANK #'+result.mine.rank:'')
        }catch{
          if(signal.aborted||id!==seq)return
          status.textContent='Leaderboard offline. Check Device or try again.'
          const retry=document.createElement('button')
          retry.textContent='RETRY'
          retry.onclick=load
          rows.append(retry)
          return
        }
      }
      render()
      if(!result.rows.length)rows.textContent='No scores yet. Make the first shot count.'
    }
    prev.onclick=()=>{page--;render()}
    next.onclick=()=>{page++;render()}
    el('back').onclick=close
    for(const key of ['world','country','device'] as const)el('rank-'+key).onclick=()=>{this.scope=key;void load()}
    el('period').onclick=()=>{this.weekly=!this.weekly;void load()}
    el('metric').onclick=()=>{this.metric=this.metric==='score'?'kills':'score';void load()}
    void load()
  }
}
