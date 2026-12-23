import type {Gift} from './gifts'

// The gift and its wings have separate pixel grids. The bow and the
// moving glint stay crisp while the wings flap behind the box.
type Ctx=CanvasRenderingContext2D
const outline='#200f2d'
const paper=[
  ['#810f32','#e32838','#ff7552','#ffd091'],
  ['#064358','#08a779','#57f6a4','#d6ffbc'],
  ['#4530a5','#7853f9','#cf90ff','#ffe8ff']
]
const gold=['#ac461f','#f59022','#ffdf40','#fff7a4']
function paint(c:Ctx,color:string,x:number,y:number,w:number,h:number){
  c.fillStyle=color;c.fillRect(x,y,w,h)
}
function wing(c:Ctx,frame:number){
  const r=paint.bind(null,c)
  // Layer the feathers from the far edge inward.
  for(let i=3;i>=0;i--){
    const x=10+i*2
    const y=-1-i*2+Math.round(frame*(i+1)*.52)
    r('#203155',x-1,y-2,7,6)
    r('#203155',x+3,y-3,4,5)
    r('#9bc2ff',x,y-1,5,4)
    r('#fffbd7',x,y-1,6,2)
    r('#ffffff',x+3,y-2,3,2)
  }
}
function sprite(slot:number,frame:number){
  const image=document.createElement('canvas')
  image.width=52;image.height=42
  const c=image.getContext('2d')!
  c.translate(26,21)
  const r=paint.bind(null,c)
  for(const s of [-1,1]){
    c.save();c.scale(s,1);wing(c,frame);c.restore()
  }
  const [shadow,mid,high,edge]=paper[slot]
  r(outline,-13,-7,26,19)
  r(outline,-15,-9,30,7)
  r(shadow,-12,-4,24,15);r(mid,-11,-2,20,12)
  r(high,-11,-1,2,10);r(high,8,-2,1,11)
  r(edge,-10,-1,1,5)
  r(shadow,-14,-8,28,5);r(mid,-14,-8,25,4)
  r(high,-14,-8,25,1);r(edge,-13,-8,7,1)
  for(const x of [-11,5]){
    r(gold[0],x,2,7,4);r(gold[2],x,2,7,2)
    r(gold[3],x,2,3,1)
  }
  r(outline,-4,-9,8,21);r(gold[1],-3,-8,6,19)
  r(gold[2],-3,-8,4,18);r(gold[3],-2,-8,1,17)
  r(gold[0],-3,-4,6,2)
  for(const s of [-1,1]){
    c.save();c.scale(s,1)
    r(outline,1,-14,10,6);r(outline,4,-16,6,6)
    r(gold[0],2,-13,8,5);r(gold[2],5,-15,4,5)
    r(gold[2],2,-13,5,3);r(gold[3],5,-15,3,1)
    r(shadow,5,-12,3,2)
    c.restore()
  }
  r(outline,-3,-12,6,5);r(gold[1],-2,-11,4,3);r(gold[3],-2,-11,3,1)
  return image
}
const frames=paper.map((_,slot)=>[-2,-1,0,1,2,1,0,-1].map(f=>sprite(slot,f)))
function shine(c:Ctx,x:number,y:number,s:number){
  paint(c,'#fffec2',x-s,y-1,2*s,2)
  paint(c,'#fffffc',x-1,y-1.6*s,2,3.2*s)
}
export function flyingGift(c:Ctx,x:number,y:number,g:Gift,reduced:boolean){
  const {age,slot}=g
  c.save()
  c.translate(Math.round(x),Math.round(y))
  c.scale(g.size,g.size)
  const a=age*.047
  if(!reduced)c.rotate(.075*Math.sin(a))
  const frame=reduced?2:Math.floor(age/5)%8
  c.drawImage(frames[slot][frame],-78,-63,156,126)
  for(let i=0;i<5;i++){
    const angle=i*2.51+(reduced?0:a*.48)
    const radius=60+5*(i%3)
    const size=reduced?3:3+2*Math.cos(i*13+a*2)
    shine(c,Math.round(radius*Math.cos(angle)),Math.round(radius*.8*Math.sin(angle)),size)
  }
  shine(c,-30,-24,5)
  c.restore()
}
