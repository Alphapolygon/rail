import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from '../worker/index.js'
import {Action,Game,version} from '../src/game'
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
  async function prepare(body,id='a',elapsed=420000){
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



test('legal run yields verified score, kills, progress and independent boards',async t=>{
  const {db,api,play}=service(t)
  const body=payload()
  const accepted=await play(body)
  assert.equal(accepted.status,200)
  const {score,kills,cleared}=Game.replay(body.inputs)!
  assert.deepEqual(accepted.data,{score,kills,cleared,country:'FI'})
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM bests').get().n,8)
  for(const scope of ['world','country'])for(const period of ['all','week'])for(const metric of ['kills','score']){
    const {data}=await api({query:'?scope='+scope+'&period='+period+'&metric='+metric})
    assert.equal(data.mine.rank,1)
    assert.equal(data.rows[0][metric],accepted.data[metric])
    assert.equal(data.rows[0].me,1)
    assert.deepEqual(Object.keys(data.rows[0]).sort(),['cleared','country','kills','me','name','score'])
  }
  assert.deepEqual((await api({query:'?scope=country&country=FI',country:'SE'})).data.rows,[])
  assert.deepEqual((await api({query:'?scope=country',country:'XX'})).data.rows,[])
  assert.equal((await api({country:'CA'})).data.rows.length,1)
})

test('verified points cannot be overridden, duplicated or submitted early',async t=>{
  const {api,prepare,play,verify,db}=service(t)
  const run=payload()
  const ms=Game.replay(run.inputs)!.durationMs
  const body=await prepare(run,'a',ms-1)
  assert.equal((await api({body})).status,425)
  t.mock.timers.tick(1)
  for(const props of [{name:'123'},{name:'abcd'},{version:0},{score:100000},{kills:900},{cleared:9},{inputs:[[1,6,6]]},{inputs:[]},{inputs:[[222,0,0,0],[221,4]]}]){
    assert.equal((await api({body:{...body,...props}})).status,422)
  }
  assert.equal(verify.mock.callCount(),0)
  assert.equal((await api({body})).status,200)
  assert.equal((await api({body,country:'ES'})).status,200)
  assert.equal((await api({body:{...body,inputs:payload(34).inputs}})).status,425)
  t.mock.timers.tick(55000)
  assert.equal((await api({body:{...body,inputs:payload(34).inputs}})).status,409)
  assert.equal((await play(run,{id:'b'})).status,409)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM receipts').get().n,2)
})

test('ticket player, origin, lifetime and challenge fields are checked',async t=>{
  const {api,prepare,verification,verify}=service(t)
  const body=await prepare(payload())
  assert.equal((await api({origin:'https://other.example'})).status,403)
  assert.equal((await api({id:'b',body})).status,410)
  assert.equal((await api({body:{...body,ticket:{...body.ticket,start:body.ticket.start-1}}})).status,410)
  assert.equal((await api({body:{...body,challenge:''}})).status,403)
  for(const [key,val] of [['success',false],['hostname','other.test'],['action','other'],['cdata','other']]){
    verification[key]=val
    assert.equal((await api({body})).status,403)
    delete verification[key]
  }
  verify.mock.mockImplementationOnce(async()=>{throw Error('offline')})
  assert.equal((await api({body})).status,503)
  t.mock.timers.tick(900000)
  assert.equal((await api({body})).status,410)
  assert.deepEqual((await api()).data.rows,[])
})

test('anonymous viewer, CORS preflight, rate limits and public test keys',async t=>{
  const {api,env,prepare,verification}=service(t)
  assert.equal((await api({id:'x'})).status,401)
  const preflight=await api({method:'OPTIONS'})
  assert.equal(preflight.status,204)
  assert.equal(preflight.headers.get('access-control-allow-origin'),env.GAME_ORIGIN)
  const body=await prepare(payload())
  env.TURNSTILE_SITE_KEY='1x00000000000000000000AA'
  env.TURNSTILE_SECRET='1x0000000000000000000000000000000AA'
  verification.hostname='example.com'
  assert.equal((await api({body})).status,403)
  for(const key of ['READ_LIMIT','POST_LIMIT','RUN_LIMIT'])env[key]={limit:()=>({success:false})}
  assert.equal((await api()).status,429)
  assert.equal((await api({body})).status,429)
  assert.equal((await api({path:'/runs',method:'POST'})).status,429)
})

test('failed batch rolls back and the same ticket can retry',async t=>{
  const {db,api,prepare}=service(t)
  const body=await prepare(payload())
  db.exec("CREATE TRIGGER broken BEFORE INSERT ON bests BEGIN SELECT RAISE(FAIL,'offline'); END")
  assert.equal((await api({body})).status,503)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM receipts').get().n,0)
  db.exec('DROP TRIGGER broken')
  assert.equal((await api({body})).status,200)
})

test('local Monday UTC turnover keeps all-time results and personal rank beyond page 100',async t=>{
  const {db,api,play}=service(t,Date.parse('2026-12-20T23:52:59.500Z'))
  await play(payload())
  assert.equal((await api({query:'?period=week'})).data.rows.length,1)
  t.mock.timers.tick(1000)
  assert.equal((await api({query:'?period=week'})).data.rows.length,0)
  const insert=db.prepare("INSERT INTO bests(player,region,weekly,week,metric,value,name,country,cleared,score,kills,achieved) VALUES (?,'world',0,0,'score',999999,'ACE','SE',9,999999,71,1)")
  for(let i=0;i<101;i++)insert.run(String(i))
  const {data}=await api()
  assert.equal(data.rows.length,100)
  assert.equal(data.mine.rank,102)
})

test('a tab on the original release can finish after the walking update',async t=>{
  const {play}=service(t)
  const legacy=pilot(false,32,1)
  assert.equal(legacy.phase,'victory')
  const result=await play({version:1,name:'ACE',inputs:legacy.inputs})
  assert.equal(result.status,200)
  assert.equal(result.data.score,legacy.score)
  assert.equal(result.data.cleared,9)
  assert.equal(Game.replay(legacy.inputs),null)
})

test('a ticket issued before the route upgrade only authenticates an original replay',async()=>{
  const {validTicket}=await import('../worker/protection.js')
  const env={GAME_ORIGIN:'https://game.example',RUN_SECRET:'b'.repeat(64)}
  const player='local-player',id=crypto.randomUUID(),start=Date.now()
  const data=JSON.stringify(['crisis-vector',env.GAME_ORIGIN,1,player,id,start])
  const ticket={id,start,signature:createHmac('sha256',env.RUN_SECRET).update(data).digest('hex')}
  assert.ok(await validTicket(env,player,ticket,start+120000,1))
  assert.equal(await validTicket(env,player,ticket,start+120000,2),false)
  assert.equal(await validTicket(env,player,ticket,start+900000,1),false)
})

test('full perfect gift route grants the same rewards on the server',async t=>{
  const {play}=service(t)
  const run=pilot(true,35,undefined,true)
  assert.equal(run.phase,'victory')
  assert.equal(run.gifts,24)
  const result=await play({version,name:'ELF',inputs:run.inputs})
  assert.equal(result.status,200)
  assert.equal(result.data.score,run.score)
  assert.equal(result.data.cleared,9)
})

test('all five bounties and nine snowmen are verified from the input log',async t=>{
  const {play}=service(t)
  const run=pilot(false,35,undefined,true,1,true)
  assert.equal(run.phase,'victory')
  assert.equal(run.bounties,5)
  assert.equal(run.snowmen,9)
  const result=await play({version,name:'ICE',inputs:run.inputs})
  assert.equal(result.status,200)
  assert.equal(result.data.score,run.score)
  assert.equal(result.data.kills,run.kills)
})
test('the score service verifies a full Frost run and rejects a repeated cast',async t=>{
  const {play}=service(t)
  const run=pilot(true,35,undefined,true,1,true,true)
  const cast=run.inputs.find(c=>c[1]===Action.Frost)!
  assert.ok(cast)
  const invalid=run.inputs.flatMap(c=>c===cast?[c,c]:[c])
  assert.equal((await play({version,name:'ICE',inputs:invalid})).status,422)
  const accepted=await play({version,name:'ICE',inputs:run.inputs})
  assert.equal(accepted.status,200)
  assert.equal(accepted.data.score,run.score)
})
test('server verifies all sleigh kills and the longer campaign duration',async t=>{
  const {api,prepare}=service(t)
  const run=pilot(false,35,undefined,true,1,true,true,true)
  const elapsed=Game.replay(run.inputs)!.durationMs
  assert.ok(elapsed>360000)
  const body=await prepare({version,name:'JET',inputs:run.inputs},'a',elapsed-1)
  assert.equal((await api({body})).status,425)
  t.mock.timers.tick(1)
  const result=await api({body})
  assert.equal(result.status,200)
  assert.equal(result.data.kills,run.kills)
  assert.equal(result.data.score,run.score)
})
