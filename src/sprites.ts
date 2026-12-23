import type { Kind, PropKind } from './stage'
import { randomSequence } from './textures'
import { elves,krampus,landmarks,cookie } from './art'
export const roles:Kind[]=['trooper','marksman','heavy','shield','grenadier','cookie','boss']
export const props:PropKind[]=['drum','hydrant','glass','wall','lamp']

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
    // Riveted brass launchers, with a clump of holly at the hinge.
    const disc=(x:number,y:number,radius:number,f:string)=>{
      for(let j=-radius;j<=radius;j++){
        const width=Math.round(Math.sqrt(radius*radius-j*j))
        r(f,x-width,y+j,width*2+1,1)
      }
    }
    disc(32,32,28,ink);disc(32,32,26,'#7c3822');disc(31,30,24,'#c5873d')
    disc(30,29,21,'#ffd974');disc(32,31,20,'#5c3229');disc(32,33,18,'#251321')
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      const x=Math.round(32+23*Math.sin(a)),y=Math.round(32+23*Math.cos(a))
      disc(x,y,2,'#633626');r('#fff7b5',x-1,y-2,2,2)
    }
    for(const [x,y] of [[24,25],[40,25],[24,41],[40,41]]){
      disc(x,y,8,ink);disc(x,y,6,'#ab1423');disc(x-1,y-1,4,'#ff3e1c')
      r('#ffdf60',x-3,y-3,4,4)
    }
    poly('#068652',30,54,22,47,19,51,9,48,13,57,20,60)
    disc(31,55,4,'#fe291a');r('#fff59f',29,52,3,2)
  }else if(frame===6){
    for(let y=0;y<64;y++){
      const half=Math.floor(Math.sqrt(1024-(y-32)**2))
      r('rgba(1,2,12,.54)',32-half,y,half*2,1)
    }
  }
}
function decorations(p:Pen,frame:number){
  const {r,box,poly}=p
  const rng=randomSequence(34991)
  const rand=(max:number)=>Math.floor(rng()*max)
  const snow='#ecfbff', blue='#91bbeb', green='#0d925c', deep='#074232'
  const colors=['#ff313c','#ffd93d','#4ceeff','#ff65d8','#9aff4a']
  if(frame===0){
    box('#512d28',29,46,6,17)
    for(let i=4;i>=0;i--){
      const y=7+i*8,w=9+i*4
      poly(ink,32,y-1,33+w,y+19,39,y+18,33,y+21,28,y+19,31-w,y+20)
      poly(deep,32,y-1,32+w,y+18,32-w,y+19)
      poly(green,32,y,31+w,y+17,30,y+14,32-w,y+18)
      for(let j=0;j<25;j++){
        const k=rand(13)+4,x=32+Math.round((rng()-.5)*k*w/10)
        r(j%2?'#20b66a':deep,x,y+k,2,2)
      }
      for(let j=-w;j<w;j++){
        const py=y+10+Math.floor(Math.abs(j)*8/w)+rand(2)
        r(blue,j+32,py,1,4)
        r(snow,j+32,py,1,2+rand(2))
      }
      for(let j=-w+4;j<w-2;j+=6){
        const py=y+13-Math.floor(j*.16)
        box(colors[rand(5)],31+j,py,3,3,deep)
        r(snow,31+j,py,1,1)
      }
    }
    poly('#ffac19',32,0,35,5,41,5,36,9,38,15,32,12,26,15,28,9,23,5,29,5)
    r('#ffffac',31,2,2,10);r('#ffffac',27,6,10,2)
  }else if(frame===1){
    for(let i=0;i<50;i++){
      const x=Math.round(32+22*Math.cos(i*.126)),y=Math.round(32+22*Math.sin(i*.126))
      r(deep,x-8,y-7,15,14)
    }
    for(let i=0;i<200;i++){
      const angle=rng()*6.28,dist=rand(10)+16
      const x=Math.round(32+dist*Math.cos(angle)),y=Math.round(32+dist*Math.sin(angle))
      r(i%2?green:'#17cc7a',x-2,y-2,4,4)
      if(i%11===0)r(colors[i%2],x-2,y-2,6,6)
    }
    poly('#ff1532',12,44,32,50,52,44,52,59,32,54,12,59)
    box('#ffd554',28,47,8,9)
  }else if(frame===2){
    for(let j=0;j<64;j++){
      const h=3+rand(4)+(rand(9)===2?rand(13):0)
      r(blue,j,0,1,h);r(snow,j,0,1,Math.floor(h*.64))
    }
  }else if(frame===3){
    for(let j=0;j<64;j++){
      const h=Math.max(0,Math.round((rand(4)+8+4*Math.sin(j/9))*Math.sin(j/64*Math.PI)))
      r(blue,j,64-h,1,h);r(snow,j,64-h,1,Math.floor(h*.55))
    }
  }else if(frame===4){
    // Santa's missing ride. Curl the gold runners up around the nose.
    const gold='#ffbd26',red='#d1192f'
    box(gold,12,48,3,13);box(gold,39,48,3,13)
    box(gold,4,59,48,3)
    poly(gold,49,59,55,54,56,48,62,47,62,53,52,62)
    box('#ffcf42',55,47,5,4)
    r('#fffbc6',6,59,43,1)
    for(let i=0;i<5;i++){
      const x=6+(i%3)*10,y=16+Math.floor(i/3)*10
      box(i%2?green:'#3b51b7',x,y,11,14)
      r(gold,x+4,y,2,13);r('#ffd491',x,y+4,11,2)
    }
    poly(ink,0,20,11,20,21,34,41,34,50,24,61,24,46,54,9,54)
    poly('#800d2c',1,21,9,21,21,35,43,35,51,25,59,25,45,52,10,52)
    poly(red,1,21,9,21,21,35,43,35,51,25,59,25,46,48,10,48)
    poly(gold,0,20,11,20,21,33,41,33,50,23,61,23,59,27,51,27,43,37,19,37,9,24,0,24)
    r(snow,1,20,9,2);r(gold,9,49,37,3)
    r('#ffed9f',25,41,9,2);r('#ffed9f',28,38,3,8)
  }else if(frame===5){
    for(let j=-30;j<=30;j++){
      for(let i=-30;i<=30;i++){
        const l=Math.hypot(i,j),a=Math.atan2(j,i)
        const end=26+(Math.cos(14*a)>0?4:0)
        if(l>end || l>8 && l<18 && Math.sin(a*6)>.3)continue
        r(l>end-2||l>16&&l<18||l>6&&l<9?ink:l>24||l<6?'#e4a241':l>21?'#fecf72':'#774032',i+32,j+32,1,1)
      }
    }
    box('#68463a',29,29,6,6)
  }else{
    const wrap=frame===6?'#cb0b25':'#087b48',shine=frame===6?'#fa3d4d':'#3be497'
    const ribbon=frame===6?'#ffcd30':'#ffaa31'
    r(ink,31,0,3,25);r(silver,32,1,1,22)
    box(steel,23,2,18,4);box(silver,26,6,12,4)
    box(wrap,11,30,42,30)
    box(shine,8,24,48,10)
    for(let i=0;i<5;i++){
      r(shine,13+rand(36),37+rand(20),2,2)
    }
    r(ribbon,27,24,9,36);r(snow,29,24,2,36)
    r(ribbon,11,43,42,6);r(snow,11,44,42,1)
    poly(ribbon,19,15,30,18,33,23,42,13,48,19,43,24,19,24,15,20)
    r(snow,32,19,4,4)
  }
}
function characterStrip(c:CanvasRenderingContext2D,p:Pen,role:number){
  // The eight base poses share a silhouette. Only the dyed blue fabric
  // changes colour, leaving skin, silver hair, striped stockings and
  // leather untouched. Bake the five departments into consecutive rows.
  const y=role*128
  const sheet=elves
  const w=sheet.naturalWidth/4,h=sheet.naturalHeight/2
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  for(let f=0;f<8;f++){
    c.drawImage(sheet,w*(f%4),h*Math.floor(f/4),w,h,128*f,y,128,128)
  }
  const strip=c.getImageData(0,y,1024,128)
  const pixels=strip.data
  const [r,g,b]=[[.24,.57,1.36],[1.45,.16,.19],[1.46,1.07,.08],[.48,.57,.72],[.29,1.07,.44]][role]
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<120){pixels[i+3]=0;continue}
    pixels[i+3]=255
    const blue=pixels[i+2]
    if(blue>pixels[i]*1.45 && blue>pixels[i+1]*1.28){
      const shade=pixels[i]*.32+pixels[i+1]*.24
      pixels[i]=shade+blue*r
      pixels[i+1]=shade+blue*g
      pixels[i+2]=shade+blue*b
    }
  }
  c.putImageData(strip,0,y)
  if(role===3)for(let f=0;f<5;f++){
    c.save()
    c.translate(f*128,y)
    c.scale(2,2)
    const {r,poly,bevel,box}=p
    if(f===2)c.translate(0,11)
    if(f>2){c.translate(-1,4);c.scale(.54,.91)}
    poly(ink,15,24,21,21,43,21,49,24,49,45,32,55,15,45)
    poly('#607a97',17,25,22,22,42,22,47,25,47,44,32,53,17,44)
    bevel(19,24,26,19,black,silver)
    box('#35719d',22,26,20,4)
    r('#76cbff',22,26,19,1)
    r('#ffeed7',20,39,24,4)
    for(let i=0;i<4;i++)poly('#ff2130',20+6*i,43,22+6*i,39,25+6*i,39,23+6*i,43)
    r('#70d3f6',31,31,2,7);r('#70d3f6',28,34,8,2)
    r('#fff',32,35,1,1)
    c.restore()
  }
}
export function spriteSheet(){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=1792
  const c=canvas.getContext('2d',{willReadFrequently:true})!
  const p=pen(c)
  for(let i=0;i<5;i++)characterStrip(c,p,i)
  const w=cookie.naturalWidth/4,h=cookie.naturalHeight/2
  for(let i=0;i<8;i++){
    c.drawImage(cookie,(i%4)*w,Math.floor(i/4)*h,w,h,128*i,640,128,128)
  }
  // Trim the irregular prop sheet to independent cells. These share the
  // same instanced draw as enemies, including occlusion by balconies.
  const scenery=[
    [102,0,208,418], [401,0,449,417], [846,0,404,392],
    [0,422,403,380], [409,482,431,257], [841,411,413,406],
    [28,807,338,447], [412,813,392,441], [807,823,447,427]
  ]
  const scale=landmarks.naturalWidth/1254
  scenery.forEach(([x,y,w,h],i)=>{
    c.drawImage(landmarks,x*scale,y*scale,w*scale,h*scale,i%8*128,1024+Math.floor(i/8)*128,128,128)
  })
  // Krampus is twice as tall and uses 256px cells in the final two rows.
  c.drawImage(krampus,0,1280,1024,512)
  for(let i=6;i<8;i++)for(let j=0;j<8;j++){
    c.save()
    c.translate(j*128,i*128)
    c.scale(2,2)
    c.beginPath();c.rect(0,0,64,64);c.clip()
    if(i===7)decorations(p,j)
    else object(p,j)

    c.restore()
  }
  return canvas
}
