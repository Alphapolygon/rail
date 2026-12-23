import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from '../worker/index.js'
import {Game,version} from '../src/game'
import {play as pilot} from './pilot'

function payload(delay=32){
  return {version,name:'VIC',inputs:pilot(false,delay).inputs}
}
// Exercise the production SQL, including the conditional upsert, in SQLite.
// Stub Siteverify and edge metadata, but use real signing and replay code.
function service(t,now=Date.now()){
  t.mock.timers.enable({apis:['Date'],now})
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec(readFileSync(new URL('../worker/schema.sql',import.meta.url),'utf8'))
  const DB={
    prepare(sql){
      const stmt=db.prepare(sql)
      return {bind(...values){
        const args=sql.includes('?1')?[Object.fromEntries(values.map((v,i)=>['?'+(i+1),v]))]:values
        return {all:()=>({results:stmt.all(...args)}),first:()=>stmt.get(...args)}
      }}
    },
    batch(statements){
      db.exec('BEGIN')
      try{
        const data=statements.map(s=>s.all())
        db.exec('COMMIT')
        return data
      }catch(e){db.exec('ROLLBACK');throw e}
    }
  }
  const GAME_ORIGIN='https://alphapolygon.github.io'
  const limiter={limit:()=>({success:true})}
  const env={DB,GAME_ORIGIN,READ_LIMIT:limiter,POST_LIMIT:limiter,RUN_LIMIT:limiter,
    RUN_SECRET:'a'.repeat(64),TURNSTILE_SECRET:'private-test',TURNSTILE_SITE_KEY:'public-test'}
  const verification={}
  const verify=t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify')
    assert.equal(options.redirect,'manual')
    const body=JSON.parse(options.body)
    assert.equal(body.secret,env.TURNSTILE_SECRET)
    return Response.json({success:true,hostname:'alphapolygon.github.io',action:'post_score',
      cdata:body.response,...verification})
  })
  const api=async({body,path='/scores',query='',id='a',country='FI',origin=GAME_ORIGIN,method=body?'POST':'GET'}={})=>{
    const headers={Origin:origin,Authorization:'Bearer '+id.repeat(64),'Content-Type':'application/json','CF-IPCountry':'ZZ'}
    const req=new Request('https://scores.example'+path+query,{method,headers,body:JSON.stringify(body)})
    req.cf={country}
    const res=await worker.fetch(req,env)
    const result=res.headers.get('content-type')?.includes('json')?await res.json():null
    return {status:res.status,data:result,headers:res.headers}
  }
  async function prepare(body,id='a',elapsed=180000){
    const res=await api({path:'/runs',method:'POST',id})
    assert.equal(res.status,200)
    assert.equal(res.data.sitekey,env.TURNSTILE_SITE_KEY)
    const {ticket}=res.data
    t.mock.timers.tick(elapsed)
    return {...body,ticket,challenge:ticket.id}
  }
  async function play(body,options={}){
    return api({...options,body:await prepare(body,options.id)})
  }
  return {db,api,env,prepare,play,verification,verify}
}


