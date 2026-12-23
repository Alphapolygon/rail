import type { Kind, PropKind } from './stage'
export const roles:Kind[]=['trooper','marksman','heavy','shield','grenadier','boss']
export const props:PropKind[]=['drum','hydrant','glass','wall','lamp']

const kits=[
  ['#142456','#204eba','#388bff','#91daff','#5cfaff'],
  ['#540e32','#c51c37','#ff4834','#ff9e65','#ffe243'],
  ['#6c3112','#d47a09','#ffc321','#fff5a2','#ff4918'],
  ['#1a2336','#374566','#8292b4','#d4e5ef','#51faff'],
  ['#29341d','#4b672d','#94ad3d','#dcf77f','#ff752c'],
  ['#43165c','#8427aa','#c94dff','#ffadde','#ff4319']
]
type Pen = ReturnType<typeof pen>
const ink='#07091a', steel='#434e6d', silver='#99acca', black='#11152c'
function pen(c:CanvasRenderingContext2D){
  const r=(f:string,x:number,y:number,w:number,h:number)=>{
    c.fillStyle=f
    c.fillRect(Math.floor(x),Math.floor(y),w,h)
  }
  // Rasterize polygon spans to a 64-pixel grid. No antialiased sprite seams.
  const poly=(f:string,...xy:number[])=>{
    const yy=xy.filter((_,i)=>i%2)
    for(let y=Math.min(...yy);y<Math.max(...yy);y++){
      const cut:number[]=[]
      for(let i=0;i<xy.length;i+=2){
        const j=(i+2)%xy.length
        const a=xy[i+1],b=xy[j+1]
        if((a<=y && b>y)||(b<=y && a>y))cut.push(Math.round(xy[i]+(xy[j]-xy[i])*(y+.5-a)/(b-a)))
      }
      cut.sort((a,b)=>a-b)
      for(let i=0;i<cut.length;i+=2) r(f,cut[i],y,cut[i+1]-cut[i],1)
    }
  }
  const box=(f:string,x:number,y:number,w:number,h:number,border=ink)=>{
    r(border,x-1,y-1,w+2,h+2)
    r(f,x,y,w,h)
  }
  const bevel=(x:number,y:number,w:number,h:number,base:string,light:string)=>{
    box(base,x,y,w,h)
    r(light,x,y,w,1)
    r(light,x,y,1,h-1)
    r(black,x+1,y+h-2,w-1,2)
  }
  return {r,box,bevel,poly}
}
function soldier(c:CanvasRenderingContext2D,p:Pen,role:number,frame:number){
  const {r,box,poly,bevel}=p
  const [shade,mid,base,hi,visor]=kits[role]
  const heavy=role===2 || role===5
  const running=frame<2, crouch=frame===2, aiming=frame===3||frame===4
  const stagger=frame===5, falling=frame===6
  const dy=crouch?(role===5?1:17):stagger?-1:0
  if(frame===7){
    poly(ink,6,56,11,52,22,53,27,48,42,49,47,54,55,53,59,61,6,62)
    bevel(23,51,19,9,mid,hi);bevel(10,55,13,5,steel,silver)
    bevel(44,55,11,5,shade,base); r(ink,13,55,6,4)
    return
  }
  if(falling){c.translate(20,-4);c.rotate(.41);c.scale(.87,.87)}
  // Combat boots, bent knees and hip holsters.
  for(const sign of [-1,1]){
    c.save()
    c.translate(32,0);c.scale(sign,1)
    const raised=running && (frame===0?sign<0:sign>0)
    const foot=raised?4:crouch?14:running?9:11
    const bootY=raised?51:62
    const knee=crouch?17:raised?10:9
    const ky=crouch?49:raised?39:45
    poly(ink,-2,32+dy,8,31+dy,knee+5,ky-4,foot+5,bootY-5,foot+8,bootY-3,foot+8,bootY+1,foot-5,bootY+1,foot-5,bootY-7,knee-6,ky+2,-2,39+dy)
    poly(steel,0,35+dy,7,34+dy,knee+4,ky-1,knee-3,ky+3)
    poly(black,0,36+dy,4,36+dy,knee+1,ky+2,knee-5,ky+2)
    bevel(knee-4,ky-2,8,7,shade,base)
    r(mid,knee-2,ky,5,2)
    bevel(foot-4,bootY-9,8,8,black,steel)
    r(silver,foot+2,bootY-3,4,1)
    r(mid,foot-2,bootY-7,5,1)
    c.restore()
  }
  c.save()
  c.translate(running?3:stagger?-4:0,dy)
  if(stagger)c.transform(1,0,.13,1,-2,0)
  poly(ink,19,16,27,12,39,12,46,16,44,30,42,38,22,38,18,23)
  poly(shade,20,17,30,13,43,16,42,26,38,35,26,35)
  poly(mid,22,16,32,14,43,17,40,25,32,29,23,24)
  poly(base,23,17,31,16,31,24,24,22)
  poly(base,33,16,43,17,40,23,33,24)
  r(hi,24,17,7,1);r(hi,33,17,8,1)
  r(ink,31,17,2,9)
  for(let i=0;i<3;i++)r(steel,26,26+i*2,12,1)
  bevel(22,33,20,4,black,steel)
  bevel(30,33,5,4,silver,'#ffffff')
  for(const x of [22,26,36,40])bevel(x,31,3,6,shade,mid)
  // Hard plates catch the cool billboard light on their top edges.
  for(const sign of [-1,1]){
    c.save();c.translate(32,0);c.scale(sign,1)
    const w=heavy?12:9
    poly(ink,8,15,12,13,18,14,11+w,20,10+w,28,16,32,8,26)
    poly(mid,9,16,14,14,18,15,10+w,20,9+w,24,12,25)
    poly(base,10,16,16,15,9+w,20,12,20)
    r(hi,12,15,5,1);r(hi,11,16,1,3)
    r(shade,12,22,w-3,2)
    if(heavy){
      r(ink,14,17,2,4);r(ink,17,18,2,4)
    }
    bevel(12,24,6,7,black,steel)
    if(role===4)r('#ff2525',12,24,6,3)
    c.restore()
  }
  // Helmet crest, inset visor, jaw and comms.
  c.save()
  if(stagger)c.translate(-3,-1)
  if(running)c.translate(1,1)
  poly(ink,24,13,24,6,28,2,37,2,41,6,41,13,37,18,28,18)
  poly(mid,25,10,25,6,29,3,36,3,40,7,40,10)
  poly(base,25,8,28,4,36,4,39,7,30,6)
  r(hi,28,4,7,1);r(hi,26,6,2,2)
  r(shade,29,7,11,2)
  r(ink,26,9,15,5)
  const eye=frame===3?'#ff1615':visor
  r(eye,28,10,12,2);r('#fffcd1',29,10,7,1)
  if(role===1){r('#fff9ce',37,9,3,4);r('#ff3d26',38,10,2,2)}
  poly(steel,28,13,34,14,39,13,37,16,31,17)
  r(black,32,14,5,2)
  bevel(24,9,3,6,shade,base)
  if(role===4) r('#ff2424',25,6,15,2)
  if(role===5){
    poly(hi,24,3,29,6,29,8,24,7)
    poly(hi,41,3,40,7,36,8,36,6)
    r('#fff',32,3,2,5)
    r('#ff552d',30,14,1,2);r('#ff552d',38,14,1,2)
  }
  c.restore()
  // Weapon and forearms. Frame 4 includes an actual muzzle flare.
  if(aiming){
    for(const sign of [-1,1]){
      c.save();c.translate(32,0);c.scale(sign,1)
      poly(ink,19,25,16,33,2,29,0,21,6,19,12,24)
      poly(mid,17,26,14,30,4,27,6,21,12,25)
      r(hi,6,23,5,2);bevel(2,20,6,7,black,silver)
      c.restore()
    }
    if(role===4){
      bevel(28,16,9,10,'#4d6c28','#bcec44')
      r('#ff6231',30,18,5,2)
    }else{
      const y=frame===4?14:18
      bevel(28,y-1,9,11,steel,silver)
      box(silver,30,y,6,6)
      r(ink,31,y+1,4,4)
      r(ink,31,y-3,3,2)
      if(frame===4){
        poly('#ff751b',32,9,35,17,43,14,37,21,42,26,34,24,32,32,29,23,23,25,27,20,23,15,30,17)
        r('#ffe447',29,17,7,6);r('#fff',31,18,4,4)
      }
    }
  }else{
    bevel(18,24,16,6,shade,base)
    bevel(36,24,11,6,mid,hi)
    bevel(23,22,20,6,black,silver)
    bevel(26,20,10,3,steel,silver)
    r(ink,30,27,5,6);r(steel,30,28,2,4)
    bevel(41,23,8,3,steel,silver);r(ink,48,22,3,5)
    bevel(36,23,5,6,black,silver);bevel(24,25,5,5,black,steel)
    if(role===1)bevel(47,23,9,3,black,silver)
  }
  if(role===3){
    c.save()
    if(aiming||stagger){c.translate(-4,1);c.scale(.5,1)}
    poly(ink,16,18,22,14,43,14,48,18,48,43,42,48,22,48,16,43)
    poly(steel,17,19,23,15,42,15,47,19,47,42,41,47,23,47,17,42)
    bevel(20,18,24,26,black,silver);box('#274364',23,20,18,5)
    r('#76cbff',24,20,16,1)
    for(let i=0;i<4;i++)poly('#ffb220',21+5*i,39,23+5*i,35,26+5*i,35,24+5*i,39)
    r(steel,30,27,4,7);r(steel,27,29,10,3)
    c.restore()
  }
  c.restore()
}

function object(p:Pen,frame:number){
  const {r,box,bevel,poly}=p
  if(frame===0){
    // Pressurised drum, with recessed hoops and a hazard diamond.
    box('#821327',13,3,38,58)
    r('#db1919',16,4,31,56);r('#ff622d',18,5,7,52);r('#ff9c43',20,8,2,48)
    r('#a71720',38,4,9,54);r('#580d21',46,4,5,54)
    for(const y of [2,17,45,58])bevel(11,y,42,4,'#650f1d','#fd9151')
    r(ink,14,23,36,19)
    for(let i=0;i<4;i++)poly('#ffbf14',14+i*9,40,18+i*9,25,22+i*9,25,18+i*9,40)
    poly(ink,19,32,32,20,45,32,32,44)
    poly('#ffd626',22,32,32,22,42,32,32,42)
    r(ink,31,26,3,8);r(ink,31,35,3,2)
    r('#fff588',38,8,6,3)
  }else if(frame===1){
    bevel(16,54,32,8,'#942033','#ff993e')
    bevel(20,13,24,41,'#cd2026','#ff733c')
    r('#ff6438',23,16,6,36);r('#711e34',39,17,5,36)
    for(const y of [14,44])bevel(17,y,30,5,'#b02129','#ffb43f')
    bevel(26,3,12,9,steel,silver);bevel(20,8,24,7,'#cf2624','#ff723b')
    for(const x of [6,45])bevel(x,23,13,14,'#93242d','#ffac49')
    bevel(23,23,18,16,steel,silver);bevel(28,26,8,10,'#cb2628','#fa8734')
  }else if(frame===2){
    r('#4cdfff55',0,0,64,64)
    for(const x of [0,61])r('#66e5ff',x,0,3,64)
    for(const y of [0,61])r('#66e5ff',0,y,64,3)
    for(let i=0;i<2;i++)poly('#c8ffff99',5+i*10,33,33+i*10,5,40+i*10,5,5+i*10,40)
    poly('#ffffffcc',32,59,59,32,59,36,36,59)
  }else if(frame===3){
    bevel(1,1,62,62,'#66657c','#c7b9b2')
    for(let i=0;i<500;i++)r(i%2?'#827c87':'#56556b',i*19%62+1,(i*i*73>>4)%62+1,1,1)
    for(const x of [5,55])for(const y of [3,57])bevel(x,y,4,4,steel,silver)
    poly(ink,32,0,29,15,39,19,23,35,32,48,16,64,37,48,29,35,44,18,32,14,37,0)
    poly(ink,0,14,17,24,30,31,16,28)
    poly(ink,64,15,51,28,38,24,52,31)
    r(ink,1,49,62,5)
    for(let i=0;i<10;i++)poly('#ffc01c',1+i*6,54,3+i*6,49,6+i*6,49,4+i*6,54)
  }else if(frame===4){
    bevel(1,3,62,55,ink,silver)
    r('#b33125',3,8,58,43)
    r('#ff8325',4,13,56,31)
    r('#fff99d',6,18,52,19)
    for(let x=10;x<62;x+=15)r('#382642',x,7,2,41)
  }else if(frame===5){
    bevel(12,6,40,54,steel,silver)
    bevel(15,9,34,44,black,'#ffb839')
    for(let i=0;i<3;i++) for(let j=0;j<3;j++){
      box(steel,17+i*11,12+j*12,8,9)
      r('#f83122',18+i*11,13+j*12,6,7)
      r('#ffcd45',19+i*11,14+j*12,4,4)
    }
    r('#ffe945',15,55,33,3)
  }else if(frame===6){
    for(let y=0;y<64;y++){
      const half=Math.floor(Math.sqrt(1024-(y-32)**2))
      r('rgba(1,2,12,.54)',32-half,y,half*2,1)
    }
  }
}
export function spriteSheet(){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=1024
  const c=canvas.getContext('2d')!
  const p=pen(c)
  for(let i=0;i<7;i++)for(let j=0;j<8;j++){
    c.save()
    c.translate(j*128,i*128)
    c.scale(2,2)
    c.beginPath();c.rect(0,0,64,64);c.clip()
    if(i===6)object(p,j)
    else soldier(c,p,i,j)
    c.restore()
  }
  return canvas
}
