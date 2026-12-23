import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {preview} from 'vite'
import {chromium} from 'playwright'

// Serve the actual release under the repository prefix, as Pages would.
const server=await preview({preview:{port:5192,host:'127.0.0.1',strictPort:true}})
const address='http://127.0.0.1:5192/rail/'
const browser=await chromium.launch({
  ...(process.env.PLAYWRIGHT_CHROMIUM?{}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader']
})
const folder='.test/browser'
const errors=[]
async function check(mobile){
  const prefix=mobile?'phone':'desktop'
  const p=await browser.newPage({
    viewport:mobile?{width:390,height:844}:{width:1400,height:900},
    isMobile:mobile,hasTouch:mobile
  })
  if(mobile)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  p.on('pageerror',err=>errors.push(err.message))
  p.on('response',resp=>{
    if(resp.url().startsWith(address) && resp.status()>=400)errors.push(resp.url()+' '+resp.status())
  })
  p.setDefaultTimeout(20000)
  const snap=async label=>p.locator('#game').screenshot({path:folder+'/'+prefix+'-'+label+'.png'})
  const read=id=>p.locator('#'+id).textContent()
  const waitText=(id,text)=>p.waitForFunction(([id,value])=>document.getElementById(id)?.textContent===value,[id,text])
  const press=id=>mobile?p.tap('#'+id):p.click('#'+id)
  const hit=async(u,v,button='left')=>{
    const {x,y,width,height}=await p.locator('#game').boundingBox()
    const pos=[x+(.5+u)*width,y+.5*height+v*width]
    if(mobile)await p.touchscreen.tap(...pos)
    else await p.mouse.click(...pos,{button})
  }
  await p.goto(address)
  await p.evaluate(()=>document.fonts.ready)
  await snap('home')
  await press('help')
  await snap('howto')
  await press('done')
  await press('settings')
  await press('opt-music')
  if(mobile)await press('opt-toggle')
  await snap('settings')
  await press('done')
  await press('scores')
  await press('rank-device')
  await snap('empty')
  await press('back')
  await press('book')
  await press('storyNext')
  await press('deploy')
  await snap('comic')
  assert.equal(await p.locator('#hud').isVisible(),false)
  await press('storyNext')
  await p.waitForSelector('#hud')
  const backend=await p.locator('#world canvas').getAttribute('data-renderer')
  console.log(prefix,backend)
  if(mobile)assert.equal(backend,'WebGL2')
  await p.waitForFunction(()=>Number(document.querySelector('#time').textContent)<39)
  await snap('action')
  await hit(.157,.22)
  await waitText('score','001500')
  await snap('boom')
  if(mobile)await press('pedal')
  else await p.keyboard.down('Space')
  await waitText('count','09')
  await snap('cover')
  if(mobile)await press('pedal')
  else await p.keyboard.up('Space')
  await waitText('pedalText','COVER / RELOAD')
  if(!mobile){
    await p.mouse.down({button:'right'})
    await waitText('pedalText','RELEASE TO RISE')
    await p.mouse.up({button:'right'})
  }
  await press('pause')
  await snap('paused')
  const time=await read('time')
  await p.waitForTimeout(240)
  assert.equal(await read('time'),time)
  await press('manual')
  await press('done')
  await press('continue')
  await p.waitForTimeout(270)
  await hit(0,-.389)
  await p.waitForFunction(()=>Number(document.querySelector('#score').textContent)>1500)
  await waitText('pedalText','MOVING TO WAVE 2 / 2')
  const walkingTime=await read('time')
  await p.waitForSelector('#gift-track')
  await p.waitForTimeout(570)
  await hit(-.24,-.15)
  await p.waitForSelector('#parcels i.got')
  await p.waitForTimeout(570)
  await snap('walk')
  assert.equal(await read('time'),walkingTime)
  await waitText('pedalText','COVER / RELOAD')
  await p.waitForTimeout(975)
  await snap('second-wave')
  await p.waitForFunction(()=>document.querySelector('#heading')?.textContent==='GAME OVER',null,{timeout:35000})
  const score=await read('score')
  await snap('result')
  await press('board')
  await press('rank-device')
  await p.waitForFunction(()=>document.querySelector('#rows').children.length===1)
  await snap('scores')
  assert.ok((await read('rows')).includes(score))
  await press('back')
  await press('retry')
  await p.waitForSelector('#hud')
  await waitText('score','000000')
  await press('pause')
  await press('leave')
  await press('quit')
  await p.reload()
  await waitText('best',score)
  await p.close()
  console.log(prefix,'saved best',score)
}
try{
  await mkdir(folder,{recursive:true})
  await Promise.all([check(false),check(true)])
  assert.deepEqual(errors,[])
  console.log('Both layouts passed.')
}finally{
  await browser.close()
  server.httpServer.close()
}
