import {flightTicks,approach,flyingPose} from './flight'
import {HZ,freezeTime,type Cue,type Effect,type Game} from './game'
import {armX,armY,headY,project,type Aim,type Body} from './combat'
import {giftAt,giftCount} from './gifts'
import {flyingGift} from './gift-art'
import {guns,hp} from './stage'
import {lines, type Quip} from './quips'
import {hands,magazine} from './art'
import {randomSequence} from './textures'

type Socket={jet:{x:number,y:number},gun:{x:number,y:number}}
interface Burst {
  x:number
  y:number
  cue:Cue
  label?:string
  start:number
  life:number
  seed:number
}
const dark='#07091e',white='#fffcdf',gold='#ffc42f',red='#ff3026',aqua='#60efff'
const redCues: Cue[]=['enemy','ouch','blocked']
const impacts:Cue[]=['bang','gun','pellet','blast']
const colors:Partial<Record<Cue,string[]>>={
  crumble:['#ad561f','#e8943c','#ffecad','#d5293c','#9cdd2a'],
  parry:[white,aqua,gold],
  parcel:[gold,white,'#ff4245',aqua,'#6cff88'],
  guard:[aqua,white,gold,'#49fedd'],
  save:[aqua,white,'#589cfb'],
  glass:['#8cd4ed','#eeeeff','#66d8ff'],
  water:['#2277d3','#61dbc8','#95fffe'],
  crack:['#59596c','#9c98a7','#b8acae'],
  fall:[white,gold,red],
  kill:['#ff5429','#dd2537','#ffab21'],
  counter:[gold,white,'#ff4323'],
  explode:['#ff6114',gold,red],
  hit:[gold,white,'#ff542a'],
  impact:[gold,white,'#b39889'],
  blocked:[white,aqua,gold]
}

const W=540
const barricade=(()=>{
  const canvas=document.createElement('canvas')
  canvas.width=W/2;canvas.height=224
  const c=canvas.getContext('2d')!
  const random=randomSequence(457)
  const r=(f:string,x:number,y:number,w:number,h:number)=>{
    c.fillStyle=f;c.fillRect(x,y,w,h)
  }
  r('#13142a',0,0,270,224)
  for(let i=0;i<3;i++){
    const x=i*92-4
    r('#39405b',x,3,90,219);r('#757e97',x,4,88,2);r('#24273c',x,12,89,6)
    r('#535871',x,14,89,2);r('#252c47',x+2,29,85,180);r('#191c34',x+4,32,82,178)
    for(let j=0;j<4;j++)r('#373e53',x+8,46+j*8,72,5)
    for(const k of [6,79]){
      r('#09091a',x+k,18,4,4);r('#798299',x+k,18,3,2)
    }
  }
  for(let i=0;i<2300;i++)r('#03091a22',Math.floor(random()*270),Math.floor(random()*120),1+Math.floor(random()*4),1)
  r('#0c0f1f',0,1,270,2)
  for(let j=0;j<7;j++)for(let i=-1;i<20;i++)r('#df9926',i*15-j,5+j,7,1)
  for(let j=0;j<270;j++){
    const n=2+Math.floor(random()*2+1.3*Math.sin(j/6))
    r('#aec4ee',j,0,1,n+1)
    r('#ebf4ff',j,0,1,n)
  }
  return canvas
})()

export class Effects {
  private canvas=document.querySelector<HTMLCanvasElement>('#effects')!
  private c=this.canvas.getContext('2d')!
  private H=960
  private pieces:Burst[]=[]
  private hitTick=-999
  private lethal=false
  private chainTick=-999
  private chain=0
  private parryTick=-999
  private shieldHit=-999
  private lastShot=-999
  private firedGun=0
  private blast=-999
  private lastLine=-999
  private text=''
  private serial:Partial<Record<Quip,number>>={}
  private aim:Aim={u:0,v:0,touch:false}
  gold=false
  stride=0
  cursor:Aim|null=null
  constructor(){this.resize()}
  resize(){
    this.canvas.width=W
    this.H=this.canvas.height=Math.round(W*this.canvas.clientHeight/this.canvas.clientWidth)
    this.c.imageSmoothingEnabled=false
    this.pieces=[]
  }
  reset(){
    this.hitTick=this.chainTick=this.parryTick=this.shieldHit=this.lastShot=this.lastLine=this.blast=-999
    this.text=''
    this.pieces=[]
  }
  line(str:string,tick:number){
    this.text=str
    this.lastLine=tick
  }
  glow(tick:number){
    return Math.max(0,.35*(1-(tick-this.lastShot)/9),.63*(1-(tick-this.blast)/23))
  }
  private locate(game:Game,at:Body,dy=0,dx=0){
    const p=project(game,at,dy,dx)
    return {x:Math.round((p.u+.5)*W),y:Math.round(this.H/2+p.v*W),s:p.scale*W}
  }
  event(game:Game,{cue,at,label,quip,aim}:Effect){
    const {tick}=game
    if(quip && tick-this.lastLine>248){
      const index=this.serial[quip]??Math.floor(Math.random()*lines[quip].length)
      this.line(lines[quip][index],tick)
      this.serial[quip]=(index+1)%lines[quip].length
    }
    if(cue==='save')this.shieldHit=tick
    if(cue==='parry')this.parryTick=tick
    if(cue==='kill'||cue==='counter'||cue==='hit'||cue==='crumble'){
      this.hitTick=tick
      this.lethal=cue!=='hit'
      if(this.lethal){
        this.chain=this.chainTick===tick?this.chain+1:1
        this.chainTick=tick
      }
    }
    if(aim && impacts.includes(cue)){
      this.lastShot=tick
      this.aim=aim
      this.firedGun=game.giftRun?0:game.gun
    }
    if(cue==='explode')this.blast=tick
    if(at||aim||label){
      const pos=at?this.locate(game,at):aim?{x:(.5+aim.u)*W,y:this.H/2+aim.v*W}:{x:W/2,y:this.H*.55}
      const life=cue==='water'?218:cue==='impact'?390:label?92:cue==='enemy'?16:impacts.includes(cue)?19:66
      if(game.frozen && (cue==='kill'||cue==='crumble'||cue==='counter')){
        this.pieces.push({x:pos.x,y:pos.y,cue:'glass',start:tick,life:52,seed:tick*61})
      }
      this.pieces.push({x:pos.x,y:pos.y,cue,label,start:tick,life,seed:tick*17+this.pieces.length*31+2})
    }
  }
  private rect(x:number,y:number,w:number,h:number,color:string){
    this.c.fillStyle=color
    this.c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  private textAt(str:string,x:number,y:number,size:number,color=white,maxW=W-30){
    const c=this.c
    c.font='800 '+size+'px Oxanium, sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.strokeStyle=dark
    c.lineJoin='round'
    c.lineWidth=5
    c.strokeText(str,x,y,maxW)
    c.fillStyle=color
    c.fillText(str,x,y,maxW)
  }
  private halo(x:number,y:number,r:number,f:string){
    const c=this.c,g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,f+'cc');g.addColorStop(.52,f+'45');g.addColorStop(1,f+'00')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  private circle(x:number,y:number,r:number,col:string,width:number,start=0,end=Math.PI*2){
    const c=this.c
    c.beginPath();c.arc(x,y,r,start,end)
    c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  private cross(x:number,y:number,r:number,col:string,width:number){
    this.circle(x,y,r,col,width)
    for(const s of [-1,1]){
      this.rect(x+s*r-r*.35,y-width/2,r*.7,width,col)
      this.rect(x-width/2,y+s*r-r*.35,width,r*.7,col)
    }
  }
  private fireball(x:number,y:number,r:number,k:number){
    const color=['#ff3b0d','#ff8a17','#ffde2b','#fff9af']
    this.halo(x,y,r*1.6,'#ff4422')
    const random=randomSequence(94+k)
    const lobes=Array.from({length:11},()=>[random()-.5,random()-.5,.2+random()*.42])
    for(let j=0;j<4;j++){
      for(const [a,b,size] of lobes){
        const scale=size*(1-j*.19)*r
        const l=Math.round((x+a*r)/5)*5,t=Math.round((y+b*r)/5)*5
        for(let i=-scale;i<scale;i+=6){
          const half=Math.floor(Math.sqrt(scale*scale-i*i)/5)*5
          this.rect(l-half,t+i,half*2,7,color[j])
        }
      }
    }
  }
  private burst(b:Burst,tick:number){
    const {x,y,cue,label,life,seed}=b
    const age=tick-b.start, t=age/life
    const c=this.c
    if(impacts.includes(cue)){
      c.globalAlpha=1-t
      this.circle(x,y,8+Math.floor(t*3)*6,white,3)
      this.rect(x-2,y-2,5,5,gold)
    }else if(cue==='parcel'||cue==='guard'||cue==='save'){
      const color=cue==='parcel'?gold:aqua
      if(age<32){
        c.globalAlpha=1-age/32
        this.halo(x,y,98,color)
        this.circle(x,y,16+age*2,color,5)
        this.circle(x,y,11+age*2,white,2)
      }
    }else if(cue==='swipe'){
      if(age<32){
        c.globalAlpha=1-age/32
        const a=age*.08
        this.circle(x+66,y-48,98,dark,17,1.3+a,2.4+a)
        this.circle(x+66,y-48,98,red,13,1.3+a,2.4+a)
        this.circle(x+66,y-48,95,white,5,1.38+a,2.34+a)
      }
    }else if(cue==='kill'||cue==='counter'||cue==='crumble'){
      if(age<19){
        c.globalAlpha=1-age/19
        c.save();c.translate(x,y)
        for(let i=0;i<9;i++){
          c.rotate(Math.PI*2/9)
          const start=9+age*2
          this.rect(start,-2,22+(i%3)*7,4,i%2?white:gold)
        }
        c.restore()
      }
    }else if(cue==='impact'){
      if(age<12)this.halo(x,y,15,white)
      this.rect(x-5,y-3,10,7,'#9b93ab');this.rect(x-4,y-4,8,7,dark)
    }else if(cue==='enemy'){
      this.halo(x,y,50,'#ff752e')
      c.globalAlpha=1-t
      c.beginPath();c.moveTo(x,y)
      c.lineTo(seed%3?W:0,this.H*.66)
      c.strokeStyle=gold;c.lineWidth=3;c.stroke()
    }else if(cue==='explode' && age<50){
      const k=Math.floor(age/10)
      c.globalAlpha=1-.12*k
      this.fireball(x,y-k*9,[42,86,115,98,69][k],k)
      if(age<27){
        c.globalAlpha=(1-age/27)*.85
        this.circle(x,y,34+age*4.6,'#ffd267',4)
        this.circle(x,y,41+age*4.6,'#ff6327',2)
      }
    }else if(cue==='fall'){
      const h=y+Math.min(190,t*t*1200)
      this.rect(x-39,h,78,23,'#412338')
      this.rect(x-34,h+6,68,10,gold)
    }
    const palette=colors[cue]
    if(palette){
      const rand=randomSequence(seed)
      const water=cue==='water'
      const len=water?80:cue==='explode'||cue==='crumble'?64:cue==='glass'||cue==='guard'||cue==='parcel'?46:18
      const k=water?t:age/(cue==='explode'?82:48)
      c.globalAlpha=Math.max(0,1-k*k)
      if(k<1)for(let i=0;i<len;i++){
        const f=water?(t*4+rand())%1:k
        const rx=(rand()-.5)*f*(water?76:len*6)
        const height=water?430:rand()*220
        const ry=-height*f+(water?320:220)*f*f
        const size=Math.floor(rand()*(cue==='crumble'?11:5))+2
        this.rect(x+rx,y+ry,size,water||cue==='glass'?size*2:size,palette[i%palette.length])
      }
    }
    if(label){
      const n=age/92
      c.globalAlpha=Math.min(1,Math.max(0,(1-n)*4))
      const half=Math.min(144,label.length*6.4)
      this.textAt(label,Math.max(half+7,Math.min(W-half-7,x)),Math.max(this.H*.185,y-61-n*38),
        cue==='ouch'?40:23,redCues.includes(cue)?'#ff7557':cue==='pickup'||cue==='guard'||cue==='save'||cue==='parry'?aqua:gold,2*half)
    }
    c.globalAlpha=1
  }
  private targets(game:Game){
    const t=game.tick
    for(const e of game.enemies){
      if(e.delay||e.hp<=0)continue
      const {x,y,s}=this.locate(game,e,headY(e))
      if(e.kind==='boss'){
        for(let i=0;i<2;i++)if(e.launchers[i]){
          const a=this.locate(game,e,armY,armX(i))
          this.cross(a.x,a.y,28,gold,2)
          for(let j=0;j<e.launchers[i];j++)this.rect(a.x-15+j*11,a.y-42,9,5,gold)
        }
      } else if(hp[e.kind]>1){
        const width=hp[e.kind]*12
        this.rect(x-width/2-2,y-.31*s-10,width+3,8,dark)
        for(let j=0;j<e.hp;j++)this.rect(x-width/2+j*12,y-.31*s-8,10,4,gold)
      }
      if(e.crisis && !game.frozen){
        const r=Math.max(34,s*.39*e.scale)+e.stateTime*.18
        this.halo(x,y,r*1.4,'#ff1512')
        this.cross(x,y,r,dark,8)
        this.cross(x,y,r,red,5)
        this.circle(x,y,r-4,white,3,-Math.PI/2,Math.PI*(2*e.stateTime/(84-game.node*3)-.5))
        this.rect(x-r*.32,y-3,r*.64,6,'#fff7bd')
        const reflect=e.stateTime<=42 && e.stateTime>=9 && !game.duck && game.cover<.25
        if(reflect){
          this.circle(x,y,r+2,aqua,4)
          this.textAt('DUCK!',x,y-r-18,24,aqua)
        }else this.textAt('!',x,y-r-15,30,'#ff3c28')
      }
    }
    for(const p of game.pickups){
      const {x,y}=this.locate(game,p,Math.sin(t*.06)*.075)
      this.halo(x,y,47,aqua)
      this.rect(x-38,y-17,76,34,aqua)
      this.rect(x-36,y-15,72,30,'#09233d')
      this.textAt(guns[p.gun],x,y+1,17,aqua,66)
    }
    for(const g of game.grenades){
      const {x,y}=this.locate(game,g)
      const r=26+g.age*.044
      this.halo(x,y,62,game.frozen?aqua:'#fa3e0a')
      this.circle(x,y,r,dark,6)
      this.circle(x,y,r,game.frozen?aqua:red,4)
      this.circle(x,y,r,white,4,-Math.PI/2,Math.PI*(1.5-2*g.age/192))
      this.rect(x-7,y-23,14,9,gold)
      this.circle(x,y,13,dark,11)
      this.circle(x,y,9,game.frozen?'#109cfd':t%20<10?'#ff6431':'#d71933',15)
      this.rect(x-16,y-3,32,6,white)
      this.rect(x-9,y-11,6,5,'#fff2b0')
    }
  }
  private snow(game:Game,reduced:boolean){
    const rand=randomSequence(953)
    const t=reduced?0:game.tick/HZ
    for(let i=0;i<125;i++){
      const speed=rand()*.78+.23
      const x=(rand()*W+32*Math.sin(i+t*.8)+speed*26*t+W)%W
      const y=(rand()*this.H+t*speed*117+game.cover*48)%this.H
      const size=Math.round(speed*2.7+.3)
      if(this.gold){
        if(speed>.85){
          this.rect(x-size,y,size*3,2,gold)
          this.rect(x,y-size,2,size*3,gold)
        }
        this.rect(x,y,size,size,'#ffee9d')
      }else this.rect(x,y,size,size,speed>.85?'#edfaffcb':'#bdeaff9e')
    }
  }
  private iceFrame(remaining:number,reduced:boolean){
    const c=this.c
    const age=freezeTime-remaining
    const rand=randomSequence(6541)
    const f=Math.min(1,remaining/28)
    c.save()
    c.globalAlpha=f
    const tint=c.createLinearGradient(0,0,W,0)
    tint.addColorStop(0,'#52d4ffaa')
    tint.addColorStop(.14,'#41cfff11')
    tint.addColorStop(.86,'#41cfff11')
    tint.addColorStop(1,'#52d4ffaa')
    c.fillStyle=tint
    c.fillRect(0,0,W,this.H)
    for(const dir of [-1,1]){
      c.save()
      c.translate(dir===1?0:W,0)
      c.scale(dir,1)
      for(let j=0;j<57;j++){
        const y=this.H*(.08+j*.014)
        const height=7+rand()*36
        const rise=(rand()-.5)*68
        const progress=reduced?1:Math.max(0,Math.min(1,(age-rand()*12)/18))
        const size=(5+rand()**3*29)*progress
        c.fillStyle=j%3?'#479ad8d0':'#b8ffffdc'
        c.beginPath()
        c.moveTo(0,y);c.lineTo(size,y+rise);c.lineTo(0,y+height)
        c.fill()
        c.fillStyle='#edffffb5'
        c.beginPath();c.moveTo(0,y);c.lineTo(size,y+rise);c.lineTo(0,y+height*.24);c.fill()
      }
      c.restore()
    }
    if(!reduced && age<26){
      c.globalAlpha=.6*(1-age/26)
      this.circle(W/2,this.H*.5,age*22,aqua,12)
      this.circle(W/2,this.H*.5,age*22+12,white,3)
    }
    c.restore()
  }
  private celebration(t:number){
    const c=this.c
    c.save()
    for(let i=0;i<5;i++){
      const age=t-23*i
      if(age<=0||age>=77)continue
      const x=[106,382,256,447,95][i],y=this.H*[.24,.32,.21,.23,.34][i]
      const tint=[gold,aqua,'#ff5472',gold,aqua][i]
      const rand=randomSequence(600+i)
      const radius=128*(1-Math.exp(-age/25))
      c.globalAlpha=(1-age/77)**.6
      this.halo(x,y,94*(1-age/77),tint)
      for(let j=0;j<48;j++){
        const angle=Math.PI*j/24
        const speed=.4+rand()*.63
        const px=x+Math.sin(angle)*radius*speed
        const py=y+Math.cos(angle)*radius*speed+age**2*.011
        this.rect(px,py,4,4,j%3?tint:white)
        this.rect(px-9*Math.sin(angle),py-9*Math.cos(angle)-4,2,2,tint)
      }
    }
    c.restore()
  }
  private foreground(game:Game,reduced:boolean){
    const c=this.c
    const t=game.tick
    const walking=Math.min(1,game.walk*7,(1-game.walk)*7)
    const step=reduced?0:walking*Math.sin(Math.PI*game.elapsed/36)
    const y=this.H*(.805-.324*game.cover+walking*.23)
    const aim=this.cursor??this.aim
    const age=t-this.lastShot
    const kick=age>=19||reduced?0:Math.sin(Math.PI*(age/19)**.5)
    const x=W*(.562+aim.u*.09)+kick*9+step*17-walking*34
    const lift=(game.phase==='transit'?Math.min(1,(game.transitTime-game.elapsed)/42):0)
    const weaponY=this.H*.81-184+game.cover*12-21*kick+lift*220+walking*(game.giftRun?23:61)+step*step*11+(reduced?0:Math.sin(t/45)*3)
    if(lift===1)return
    c.drawImage(barricade,0,y+128*lift,W,448)
    if(game.cover>.75){
      const labelX=game.reloading?111:W/2
      this.textAt(game.reloading?'RELOADING':'IN COVER',labelX,y+58,25,aqua)
      if(game.reloading){
        this.rect(labelX-60,y+75,120,5,dark)
        this.rect(labelX-60,y+75,120*game.reloadPhase,5,aqua)
      }
    }
    if(this.gold && age<12 && !reduced){
      const targetX=W*(this.aim.u+.5)
      const targetY=this.H/2+this.aim.v*W
      c.save()
      c.globalAlpha=.79*(1-age/12)
      c.beginPath()
      c.moveTo(x+42,weaponY+19)
      c.lineTo(targetX,targetY)
      c.strokeStyle=gold;c.lineWidth=7;c.stroke()
      c.strokeStyle=white;c.lineWidth=3;c.stroke()
      c.restore()
    }
    if(age<9){
      c.globalAlpha=1-age/9
      this.halo(x+42,weaponY+19,115,'#ff7120')
      this.fireball(x+42,weaponY+19,42,Math.floor(age/3))
      c.globalAlpha=1
    }
    if(game.reloading && game.cover>.45){
      const progress=game.reloadPhase
      const lift=Math.min(1,progress*5)
      const reach=Math.min(1,Math.max(0,(progress-.36)/.39))
      const pull=Math.min(1,Math.max(0,(progress-.79)*5))
      const rack=Math.sin(Math.PI*pull)
      const rightX=W*.45+11*rack
      const rightY=this.H*.813-243+4*rack
      const sw=hands.naturalWidth/2,sh=hands.naturalHeight/2
      c.save()
      c.translate(rightX+83,rightY+198)
      c.rotate(.19-.12*reach)
      if(progress<.48){
        const magY=progress*350
        this.rect(-18,-28+magY,29,100,dark)
        this.rect(-15,-26+magY,22,95,'#454e74')
      }
      c.drawImage(hands,0,0,sw,sh,-83,-198,282,282)
      c.restore()
      c.save()
      c.translate(133+222*reach-56*pull,this.H*.81-200+165*(1-lift)+23*reach+186*pull)
      c.rotate(.28-.33*reach)
      // Occlude the protruding magazine as the hand seats it in the grip.
      c.beginPath()
      c.rect(-170,Math.max(0,reach-.86)*780,310,320)
      c.clip()
      c.drawImage(magazine,-139,0,255,255)
      c.restore()
    }else{
      c.save()
      c.translate(x+142,weaponY+150)
      c.rotate(.05+kick*.145+game.cover*.15-walking*.13+step*.041)
      const gun=age<10?this.firedGun:game.giftRun?0:game.gun
      const size=gun===0?222:243
      const sw=hands.naturalWidth/2,sh=hands.naturalHeight/2
      c.drawImage(hands,(gun%2)*sw,Math.floor(gun/2)*sh,sw,sh,-142,-150,size,size)
      c.restore()
    }
    if(age>=1&&age<38 && this.firedGun!==3){
      c.save()
      c.translate(x+111+age*4.4,weaponY+46-4.1*age+.13*age*age)
      c.rotate(age*.35)
      this.rect(-10,-5,20,10,dark);this.rect(-9,-4,18,8,'#ce6d21')
      this.rect(-9,-3,18,3,gold);this.rect(5,-4,2,8,white)
      c.restore()
    }
    const hitAge=t-this.hitTick
    if(hitAge<25 && t-this.lastShot<=25){
      c.save()
      c.translate(W*(this.aim.u+.5),this.H/2+this.aim.v*W)
      c.globalAlpha=1-(hitAge/25)**2
      c.rotate(Math.PI/4)
      for(let i=0;i<4;i++){
        c.rotate(Math.PI/2)
        const start=11+hitAge*.34
        this.rect(start,-4,17,8,dark)
        this.rect(start+1,-2,15,4,this.lethal?gold:aqua)
      }
      c.restore()
    }
    if(this.cursor && (game.phase==='combat'||game.giftRun) && !game.duck){
      const px=W*(aim.u+.5),py=this.H/2+aim.v*W
      this.cross(px,py,15,dark,5);this.cross(px,py,15,this.gold?gold:white,2)
      this.rect(px-2,py-2,4,4,red)
    }
  }
  private flying(game:Game,reduced:boolean,sockets:Socket[]){
    const f=game.flight!,t=game.elapsed,c=this.c,H=this.H
    const px=(u:number)=>W*(.5+u),py=(v:number)=>H*.5+W*v
    const x=px(f.aim.u),y=py(f.aim.v)
    const age=t-f.shot
    c.save()
    if(!reduced){
      const rng=randomSequence(83654)
      for(let i=0;i<145;i++){
        const a=rng()*Math.PI*2
        const d=(rng()+t*(.004+rng()*.003))%1
        const r=60+d**2*H*.72
        const u=270+r*Math.cos(a),v=H*.415+Math.sin(a)*r
        c.strokeStyle='#c8faff';c.globalAlpha=.78*d
        c.lineWidth=.85+1.6*d
        c.beginPath();c.moveTo(u,v)
        c.lineTo(u+Math.cos(a)*d*d*13,v+Math.sin(a)*d*d*13);c.stroke()
      }
    }
    c.globalAlpha=1
    for(const elf of f.raiders){
      const p=flyingPose(elf,t)
      if(!p)continue
      const u=px(p.u),v=py(p.v),r=W*p.size*.52
      const tint=elf.armor?gold:'#ff5748'
      if(elf.armor)for(let i=0;i<elf.hp;i++)this.rect(u-15+i*16,v-r-11,13,6,gold)
      this.rect(u-6,v-r+1,12,4,tint)
      this.rect(u-3,v-r+5,6,3,tint)
      if(p.p>.69){
        for(let i=0;i<4;i++){
          const a=Math.PI*.5*(i+.22)
          this.circle(u,v,r+2,'#ffb03d',3,a,a+.6)
        }
      }
    }
    for(const {jet,gun} of sockets){
      const jx=px(jet.x/2),jy=H*(1-jet.y)*.5
      const tail=reduced?63:76+14*Math.sin(t*.43)
      const dx=(jx-W/2)*.34
      this.halo(jx,jy,46,'#12beff')
      c.globalCompositeOperation='lighter'
      for(const [w,color] of [[15,'#145aff'],[9,'#20faff'],[5,white]] as const){
        const trail=c.createLinearGradient(jx,jy,jx+dx,jy+tail)
        trail.addColorStop(0,color);trail.addColorStop(1,color+'00')
        c.fillStyle=trail
        c.beginPath();c.moveTo(jx-w,jy);c.lineTo(jx+w,jy);c.lineTo(jx+dx,jy+tail);c.fill()
      }
      c.globalCompositeOperation='source-over'
      if(age<10){
        const ax=px(gun.x/2),ay=H*(1-gun.y)*.5
        c.globalAlpha=1-age*.09
        this.halo(ax,ay,36,'#ff912a')
        c.beginPath();c.moveTo(ax,ay);c.lineTo(x,y)
        c.lineWidth=6;c.strokeStyle='#ff892e';c.stroke()
        c.lineWidth=2.2;c.strokeStyle=white;c.stroke()
        c.globalAlpha=1
      }
    }
    this.pieces=this.pieces.filter(p=>game.tick-p.start<p.life)
    for(const p of this.pieces)this.burst(p,game.tick)
    const aim=this.cursor
    if(aim && t<approach){
      this.cross(px(aim.u),py(aim.v),16,dark,6)
      this.cross(px(aim.u),py(aim.v),16,white,2)
      this.rect(px(aim.u)-2,py(aim.v)-2,4,4,red)
    }
    const fade=Math.max(1-t/54,1-(flightTicks-t)/45,f.skipped?1-(t-approach)/38:0)
    if(fade>0){c.globalAlpha=fade;this.rect(0,0,W,H,dark)}
    c.restore()
  }
  draw(game:Game,banter:boolean,reduced:boolean,sockets:Socket[]=[]){
    const c=this.c
    c.clearRect(0,0,W,this.H)
    if(game.flight)return this.flying(game,reduced,sockets)
    if(game.node<3||game.node>=6)this.snow(game,reduced)
    if(game.frozen)this.iceFrame(game.frozen,reduced)
    if(game.phase==='combat')this.targets(game)
    if(game.phase==='clear' && game.node===8 && !reduced)this.celebration(game.elapsed)
    if(game.giftRun){
      for(let slot=0;slot<giftCount;slot++){
        if(game.giftMask&(1<<slot))continue
        const gift=giftAt(game.node,game.elapsed,slot)
        if(!gift)continue
        const x=W*(.5+gift.u),y=this.H/2+W*gift.v
        this.halo(x,y,103*gift.size,gold)
        flyingGift(c,x,y,gift,reduced)
      }
    }
    this.pieces=this.pieces.filter(p=>game.tick-p.start<p.life && !(game.phase==='transit'&&p.cue==='impact') && !(game.walk>.13 && !p.label && !impacts.includes(p.cue)))
    for(const p of this.pieces)this.burst(p,game.tick)
    this.foreground(game,reduced)
    if(game.hurt){
      const f=game.hurt/135
      c.globalAlpha=f
      const g=c.createRadialGradient(270,this.H/2,150,270,this.H/2,this.H*.55)
      const saved=game.tick-this.shieldHit<135
      g.addColorStop(0,'#00000000');g.addColorStop(1,saved?'#31d8ffff':'#ff1515d9')
      c.fillStyle=g;c.fillRect(0,0,W,this.H)
      c.globalAlpha=1
    }
    const parryAge=game.tick-this.parryTick
    if(parryAge<53){
      c.save()
      c.globalAlpha=(1-parryAge/53)*.89
      const y=this.H*.48
      this.halo(W/2,y,175,aqua)
      this.rect(0,y-3,W,6,aqua)
      this.rect(0,y-1,W,2,white)
      if(!reduced){
        this.circle(W/2,y,66+parryAge*6,aqua,4)
        this.circle(W/2,y,53+parryAge*6,white,2)
      }
      c.restore()
    }
    const rewardAge=game.tick-this.chainTick
    if(this.chain>=2&&rewardAge<105){
      const pop=reduced?0:Math.sin(Math.min(1,rewardAge/23)*Math.PI)
      const title=this.chain===2?'DOUBLE!':this.chain===3?'TRIPLE!':'SLEIGHER!'
      c.save()
      c.globalAlpha=Math.min(1,(105-rewardAge)/30)
      c.translate(W*.186,this.H*.742)
      c.rotate(-.083)
      c.transform(1,0,-.17,1,0,0)
      c.scale(1+pop*.11,1+pop*.11)
      this.rect(-85,-18,170,41,dark)
      this.rect(-83,-20,166,35,'#b52e19')
      this.rect(-81,-19,162,28,'#ff571e')
      this.rect(-65,16,134,3,gold)
      this.textAt(title,0,-1,31,white,149)
      c.restore()
    }
    const age=game.tick-this.lastLine
    if(banter && this.text && age<255){
      const y=this.H*.141
      c.globalAlpha=Math.min(1,(255-age)/38)
      const width=Math.min(W-20,this.text.length*10.8+42)
      this.rect((W-width)/2,y-17,width,34,'#080a1eda')
      this.rect((W-width)/2,y-17,4,34,gold)
      this.textAt('“'+this.text+'”',W/2,y+2,19,white,width-19)
      c.globalAlpha=1
    }
    if(game.phase==='transit' || game.phase==='clear'){
      const fade=game.phase==='transit'?1-game.elapsed/32:(game.elapsed-142)/28
      if(fade>0){
        c.globalAlpha=fade;this.rect(0,0,W,this.H,dark);c.globalAlpha=1
      }
    }
  }
}
