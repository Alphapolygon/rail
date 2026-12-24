import * as T from 'three/webgpu'
import {randomSequence} from './textures'
import {stage} from './stage'

// All flight scenery uses metres along the avenue. Keep the centreline
// continuous even across the seams between independently culled blocks.
export const distance=594
export function lane(d:number,leg:number){
  return 13*Math.sin(d*.024+leg*1.7)+7*Math.cos(d*.039+leg)-4*Math.sin(d*.017)
}
const smooth=(t:number)=>t*t*(3-2*t)
export function elevation(d:number,leg:number){
  const paths=[
    [28,17,7,5,11,26,34,14,7,6,16,24,7],
    [20,10,5,14,30,22,9,5,7,14,32,18,8],
    [40,26,12,5,6,16,32,37,22,9,5,6,9],
    [24,14,7,8,24,33,19,7,11,27,17,8,6]
  ]
  const path=paths[(leg-1)%paths.length]
  const t=Math.max(0,Math.min(11.999,d*12/distance))
  const i=Math.floor(t)
  const altitude=path[i]+(path[i+1]-path[i])*smooth(t-i)
  const landing=smooth(Math.max(0,Math.min(1,(d-539)/55)))
  return altitude*(1-landing)+3.6*landing
}

const lamps=[0xffcf5a,0xff4356,0x24ffde,0xffef87,0x64baff,0xff7022]
const ice=0xe0f3ff
const gold=0xffb43d

function atlas(leg:number){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')!
  const rng=randomSequence(1134+leg)
  const rect=(color:string,x:number,y:number,w:number,h:number)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  const cell=(n:number)=>c.setTransform(1,0,0,1,(n%4)*256,Math.floor(n/4)*256)
  const letters=(s:string,y:number,size:number,width:number,color:string)=>{
    c.fillStyle=color
    c.font='800 '+size+'px Oxanium, sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillText(s,128,y,width)
  }
  for(let n=0;n<6;n++){
    cell(n)
    const brick=['#773044','#443355','#27425b','#653047','#203259','#334261'][n]
    rect(brick,0,0,256,256)
    for(let i=0;i<64;i++)for(let j=0;j<20;j++){
      rect(rng()>.5?'#120f2c38':'#ffc4ac15',j*14-(i%2)*7,i*4,13,3)
    }
    const cool=n===4 || (leg>=6 && n===2)
    for(let row=0;row<5;row++){
      const y=row*50+6
      rect('#12102299',0,y,256,4)
      rect('#ffbd9c33',0,y-1,256,2)
      for(let j=0;j<5;j++){
        const x=10+j*51
        const lit=rng()>.22
        const color=cool?'#43cdff':rng()>.6?'#ff8b38':'#ffd170'
        if(lit){
          const glow=c.createRadialGradient(x+16,y+22,0,x+16,y+22,38)
          glow.addColorStop(0,cool?'#5ad2ffb3':'#ff7514cf');glow.addColorStop(1,'#ff912200')
          c.fillStyle=glow;c.fillRect(x-18,y-13,68,72)
        }
        rect('#120e22',x-3,y+3,38,39)
        rect(lit?color:'#20213c',x,y+6,32,32)
        rect(lit?(cool?'#baf4ff':'#fff4ad'):'#2d3556',x+2,y+7,28,12)
        rect('#0c0a2299',x+14,y+5,4,34)
        rect('#0c0a22ac',x,y+18,32,3)
        if(rng()<.45)rect('#27152e66',x,y+6,32,7)
        rect('#141229',x-4,y+41,40,4)
        rect('#cce4ff',x-4,y+38,40,3)
      }
    }
  }
  for(let n=6;n<8;n++){
    cell(n)
    rect(n===6?'#abc7eb':'#203254',0,0,256,256)
    for(let i=0;i<6000;i++)rect(rng()>.4?'#4565ad17':'#d5e5ff51',rng()*256,rng()*256,3,2)
    for(let j=0;j<4;j++)rect('#13163551',j*64,0,1,256)
  }
  {
    cell(8)
    const grad=c.createLinearGradient(0,0,256,0)
    grad.addColorStop(0,'#e1eaff');grad.addColorStop(.08,'#66749b');grad.addColorStop(.25,'#253262')
    grad.addColorStop(.5,'#475790');grad.addColorStop(.75,'#253262');grad.addColorStop(.92,'#66749b');grad.addColorStop(1,'#e1eaff')
    c.fillStyle=grad;c.fillRect(0,0,256,256)
    for(let i=0;i<3200;i++){
      const x=rng()*256
      rect(x<53||x>203?['#ffb55c37','#ff593528','#fdbd533c'][i%3]:'#94c3ff15',x,rng()*256,2+rng()*12,1+rng()*3)
    }
    for(const x of [68,91,165,188])rect('#12225387',x,0,6,256)
    for(let i=0;i<4;i++)rect('#f5cc7b',126,i*64+6,4,37)
    for(const x of [28,228]){
      rect('#ffecae',x,0,2,256)
      const glow=c.createRadialGradient(x,73,0,x,73,63)
      glow.addColorStop(0,'#ffec9abd');glow.addColorStop(.48,'#ff984755');glow.addColorStop(1,'#ff983200')
      c.fillStyle=glow;c.fillRect(0,0,256,160)
    }
  }
  cell(9)
  const river=c.createLinearGradient(0,0,256,0)
  river.addColorStop(0,'#2a4881');river.addColorStop(.24,'#186093')
  river.addColorStop(.5,'#173866');river.addColorStop(.74,'#326da2');river.addColorStop(1,'#365d98')
  c.fillStyle=river;c.fillRect(0,0,256,256)
  for(let j=0;j<1300;j++){
    const x=rng()*256
    rect(x>208||x<35?'#ffd18a5a':'#58e7f544',x,rng()*256,2+rng()*13,1)
  }
  for(let j=0;j<7;j++){
    let x=rng()*220,y=rng()*246
    c.beginPath();c.moveTo(x,y)
    for(let i=0;i<5;i++)c.lineTo(x+=rng()*32-10,y+=rng()*24-9)
    c.lineWidth=.9;c.strokeStyle='#a5edff77';c.stroke()
  }
  cell(11)
  rect('#46182b',0,0,256,256)
  for(const [r,col] of [[126,'#eda434'],[117,'#311431'],[108,'#fff2b0']] as const){
    c.fillStyle=col;c.beginPath();c.arc(128,128,r,0,7);c.fill()
  }
  c.save();c.translate(128,128)
  for(let i=0;i<12;i++){
    rect('#491927',-4,-99,8,17);c.rotate(Math.PI/6)
  }
  c.rotate(-.16);rect('#2e1226',-4,-85,8,91)
  c.rotate(-1.22);rect('#2e1226',-5,-65,10,72);c.restore()
  const signs=[stage[leg].sign,...(leg>=6?['ICE','NORTH','SKI']:leg>=3?['COAL','GEAR','TOYS']:['NOEL','TOYS','NOG'])]
  for(let i=0;i<4;i++){
    cell(i?11+i:10)
    const tone=['#ffbd2d','#ff3653','#52fff0','#ff6f35'][i]
    rect('#100e24',0,0,256,256)
    rect(tone,3,6,250,244);rect('#211332',6,16,244,224)
    for(let j=0;j<18;j++)for(const y of [26,215])rect('#ffe7a4',10+j*13.7,y,5,14)
    c.shadowBlur=22;c.shadowColor=tone
    letters(signs[i],132,i?112:102,228,tone)
    letters(signs[i],128,i?112:102,228,'#fff5dc')
    c.shadowBlur=0
  }
  cell(15);rect('#fff',0,0,256,256)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

type Point=[number,number,number]
class Block {
  xyz:number[]=[]
  rgb:number[]=[]
  uv:number[]=[]
  indices:number[]=[]
  lights:number[]=[]
  tones:number[]=[]
  private tint=new T.Color()
  // Points are specified in forward-positive coordinates and unrolled
  // around the same curve as the camera. One textured draw per city block.
  constructor(private leg:number){}
  quad(a:Point,b:Point,c:Point,d:Point,color:number,tile=15,shade=1){
    const i=this.xyz.length/3
    const light=this.tint.setHex(color).multiplyScalar(shade)
    for(const [x,y,z] of [a,b,c,d]){
      this.xyz.push(x+lane(z,this.leg),y,-z)
      this.rgb.push(light.r,light.g,light.b)
    }
    const u=(tile%4)*.25+.002,v=1-Math.floor(tile/4)*.25-.002
    this.uv.push(u,v-.246,u+.246,v-.246,u+.246,v,u,v)
    this.indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  box(x:number,y:number,z:number,w:number,h:number,l:number,col:number,tile=15){
    const a=x-w/2,b=x+w/2,s=z-l/2,t=z+l/2,k=y+h
    this.quad([a,y,s],[b,y,s],[b,k,s],[a,k,s],col,tile)
    const face=x<0?b:a
    this.quad([face,y,s],[face,y,t],[face,k,t],[face,k,s],col,tile,.81)
    this.quad([a,k,s],[b,k,s],[b,k,t],[a,k,t],col,tile===15?15:6,1.08)
    this.quad([a,y,s],[b,y,s],[b,y,t],[a,y,t],col,15,.34)
  }
  glow(x:number,y:number,z:number,r:number,col:number){
    const a=this.tint.setHex(col)
    this.lights.push(x+lane(z,this.leg),y,-z,r)
    this.tones.push(a.r,a.g,a.b)
  }
  cone(x:number,y:number,z:number,r:number,h:number,col:number,n=8){
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n
      const top:Point=[x,y+h,z]
      this.quad([x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],top,top,col,15,.68+.31*Math.cos(a+.9))
    }
  }
  geometry(){
    const geo=new T.BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    return geo
  }
}

function pine(b:Block,x:number,z:number,h:number){
  b.box(x,0,z,h*.09,h*.55,h*.09,0x563444)
  for(let i=0;i<6;i++){
    const r=h*(.28-.038*i),y=h*(.1+i*.133)
    b.cone(x,y,z,r,.27*h,i%2?0x0d635d:0x07404b,10)
    b.cone(x,y+.044*h,z,r*.84,.23*h,ice,9)
    for(let j=0;j<6;j++){
      const angle=Math.PI*j/6+i*.4
      const a=x+r*Math.cos(angle),d=z-r*Math.sin(angle)
      const col=lamps[(i*3+j)%6]
      b.glow(a,y+.031*h,d,h*.18,col)
    }
  }
  b.glow(x,h*1.03,z,h*.52,0xffcf52)
  b.box(x,h*.955,z,.015*h,.14*h,.015*h,gold)
  b.box(x,h*1.02,z,.105*h,.015*h,.015*h,gold)
}
function tower(b:Block,x:number,z:number,y:number){
  b.box(x,0,z,6,y,6,0xffe6de,0)
  b.box(x,y,z,6.6,6.6,6.6,0xb85237)
  b.quad([x-3,y+.3,z-3.32],[x+3,y+.3,z-3.32],[x+3,y+6.3,z-3.32],[x-3,y+6.3,z-3.32],0xffffff,11)
  b.box(x,y+6.6,z,7,.55,7,ice)
  b.cone(x,y+7,z,4.7,10,0x2a5078)
  b.cone(x,y+10,z,3.55,7.3,ice)
  b.glow(x,y+17.6,z,4,gold)
  for(let i=-3;i<=3;i++)b.glow(x+i,y+6.4,z-3.46,1.3,0xffb74e)
}
function garland(b:Block,z:number,height:number){
  for(let i=-12;i<=12;i++){
    const x=i*.8,y=height+.023*x*x
    b.glow(x,y,z,i%3?1:1.55,lamps[(i+12)%6])
    if(i===12)break
    const l=y+.023*(1.6*x+.64)
    b.quad([x,y,z],[x+.8,l,z],[x+.8,l+.06,z],[x,y+.06,z],0x212034)
  }
}
function avenue(b:Block,z:number,leg:number,rng:()=>number){
  const k=Math.round(z/18)
  if(leg>=6 && (k>=5 && k<12 || k>=18 && k<26)){
    // Leave the boulevard for a frozen canal on the mountain approaches.
    b.quad([-12,0,z],[12,0,z],[12,0,z+18],[-12,0,z+18],0xffffff,9)
    for(const s of [-1,1]){
      b.box(s*32,-1,z+9,43,1.52,18,0xedf6ff,6)
      for(let j=0;j<3;j++){
        pine(b,s*(12+rng()*6),z+3+j*5.7,5+rng()*9)
        pine(b,s*(26+rng()*12),z+j*6,10+rng()*18)
      }
      if(k%2===0)tower(b,s*22,z+8,8+leg)
      for(let j=0;j<5;j++)b.glow(s*10.4,.62,z+j*3.6,2.4,j%2?0xa9fcff:0x50acff)
    }
    if(k%4===2)garland(b,z+7,elevation(z+7,leg)>19?10:21)
    return
  }
  b.quad([-9,0,z],[9,0,z],[9,0,z+18],[-9,0,z+18],0xffffff,8)
  for(const s of [-1,1]){
    const x=s*15
    const h=7+Math.floor(rng()*12)
    const style=Math.floor(rng()*6)
    const chimney=leg>2 && leg<6
    const y=h+2
    b.box(s*14,-.2,z+9,14,.62,18,0xc0d4f4,6)
    const high=18+Math.floor(rng()*30)
    b.box(s*34,0,z+9,16,high,16,0xd4e7ff,style)
    b.box(s*34,high,z+9,17,.6,17,ice)
    if(k%2===0)b.box(s*34,high,z+9,9,6,9,0x9284b9,4)
    if((k+leg+s)%6===0){
      tower(b,s*13,z+11,16+leg)
      pine(b,s*9,z+5,9)
      continue
    }
    b.box(x,0,z+9,11,h,15,0xffffff,style)
    b.box(x,h,z+9,11.8,.4,15.7,ice)
    b.box(x,4,z+9,11.6,.24,15.6,0xf3bd7a)
    b.box(x,4.24,z+9,11.9,.2,15.8,ice)
    if(chimney && (k+s)%3){
      b.box(x,h,z+9,8,2,9,0x647898,7)
      for(let j=0;j<2;j++){
        const d=z+6+j*5
        b.box(x,h,d,1.8,10,1.8,0xb5413a)
        for(let i=0;i<3;i++)b.box(x,h+4+i*2,d,1.9,.94,1.9,ice)
        b.glow(x,h+10,d,3,0xff5436)
      }
    }else{
      const ridge=y+2.7
      for(const side of [-1,1]){
        const edge=x+6.1*side
        b.quad([edge,h+.41,z+1],[edge,h+.41,z+17],[x,ridge,z+17],[x,ridge,z+1],side>0?0xc0d8ff:ice,6)
      }
      const top:Point=[x,ridge,z+1]
      b.quad([x-6,h+.4,z+1],[x+6,h+.4,z+1],top,top,0x573b58)
      b.box(x+s*1.8,y+.4,z+7,1.6,3,2,0x9b483f)
      b.box(x+s*1.8,y+3.4,z+7,2,.34,2.4,ice)
      b.box(x,h+1,z+1,1.4,1.6,.2,0xffcf78)
      b.glow(x,h+1.7,z+.8,3,0xff8e36)
    }
    for(let j=0;j<14;j++){
      b.glow(s*9.15,h-.12,z+2+j,1.1,lamps[(j+style)%6])
      if(j<10)b.glow(x-4.5+j,h-.12,z+1.38,1.23,lamps[(j+style)%6])
    }
    if(k%2===0){
      b.quad([s*8.6,5,z+7+s*4.9],[s*8.6,5,z+7-s*4.9],[s*8.6,8.5,z+7-s*4.9],[s*8.6,8.5,z+7+s*4.9],0xffffff,12+style%3)
    }
    pine(b,s*8.16,z+5,4+rng()*6)
    b.box(s*6.86,0,z+13,.15,4,.15,0x261d39)
    b.box(s*6.86,4,z+13,.57,.84,.57,0xffe29b)
    b.cone(s*6.86,4.84,z+13,.6,.6,0x162036)
    b.glow(s*6.86,4.34,z+12.65,4.7,0xffaa50)
  }
  // Alternate overpasses and tunnels. Clearance is based on the actual
  // altitude so the chase camera and sleigh pass on the same side.
  if(k>0 && k<30 && (k+leg)%4===1){
    const y=elevation(z+12,leg)
    const under=y<14
    const h=under?y+6:Math.max(4,y-12)
    for(const s of [-1,1])b.box(s*9,0,z+12,2,h+2,4,0x413b60,0)
    b.box(0,h,z+12,22,2.15,3.7,0x7d8ac2,7)
    b.box(0,h+2.15,z+12,22,.41,4,ice)
    for(let j=-10;j<=10;j++)b.glow(j,h+.36,z+10,1.3,lamps[(j+12)%6])
    b.quad([-5,h+.3,z+10],[5,h+.3,z+10],[5,h+2,z+10],[-5,h+2,z+10],0xffffff,12+k%3)
  }else if(k%2===1&&k<30){
    const y=elevation(z+9,leg)
    garland(b,z+9,y>17?9:y+6)
  }
}

function glowMap(){
  const c=document.createElement('canvas')
  c.width=c.height=64
  const ctx=c.getContext('2d')!
  const g=ctx.createRadialGradient(32,32,0,32,32,32)
  for(const [k,a] of [[0,1],[.12,1],[.2,.53],[.38,.22],[.68,.065],[1,0]]){
    g.addColorStop(k,'rgba(255,255,255,'+a+')')
  }
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
  return new T.CanvasTexture(c)
}

export class FlightCity extends T.Group {
  private street=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  private bulbs=new T.MeshBasicMaterial({map:glowMap(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  private blocks:T.Group[]=[]
  private quad=new T.PlaneGeometry()
  public *build(leg:number){
    for(const block of this.blocks){
      const [road,lights]=block.children as [T.Mesh,T.InstancedMesh]
      road.geometry.dispose()
      lights.dispose()
      this.remove(block)
    }
    this.blocks=[]
    this.street.map?.dispose()
    this.street.map=atlas(leg)
    yield
    const rng=randomSequence(6563+leg)
    for(let i=0;i<11;i++){
      const block=new T.Group()
      const b=new Block(leg)
      for(let j=0;j<4;j++)avenue(b,(i*4+j-1)*18,leg,rng)
      if(i===8){
        const z=distance+18
        for(let i=0;i<13;i++){
          const d=z-59+i*4
          for(const s of [-1,1]){
            b.box(s*4.6,.02,d,.33,.15,.6,0x57f7ff)
            b.glow(s*4.6,.33,d,2,0x24cfff)
            b.quad([0,.045,d+1.6],[s*1.6,.045,d],[s*1.6,.045,d+.6],[0,.045,d+2.2],0xffeb7b)
          }
        }
        for(const s of [-1,1]){
          b.box(s*7,0,z,.6,13,.7,0xdf3048)
          for(let j=0;j<12;j++)b.box(s*7,j,z,.62,.48,.75,ice)
          pine(b,s*7,z+5,13)
        }
        b.quad([-7,8,z],[7,8,z],[7,12.7,z],[-7,12.7,z],0xffffff,10)
        b.box(0,12.7,z,14.7,.45,.97,ice)
        for(let j=-7;j<=7;j++)b.glow(j,12.83,z-.6,1.72,gold)
      }
      const lights=new T.InstancedMesh(this.quad,this.bulbs,b.lights.length/4)
      const m=new T.Matrix4(),color=new T.Color()
      for(let n=0;n<lights.count;n++){
        const r=b.lights[n*4+3]
        lights.setMatrixAt(n,m.makeScale(r,r,1).setPosition(b.lights[n*4],b.lights[n*4+1],b.lights[n*4+2]+.15))
        lights.setColorAt(n,color.fromArray(b.tones,n*3))
      }
      block.add(new T.Mesh(b.geometry(),this.street),lights)
      this.add(block)
      this.blocks.push(block)
      yield
    }
  }
  update(d:number){
    for(let i=0;i<this.blocks.length;i++){
      const near=i*72-18
      this.blocks[i].visible=near<d+185 && near+72>d-8
    }
  }
}
