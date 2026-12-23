import type {Encounter} from './stage'

// All UV rectangles are in pixels until the geometry is uploaded.
export const atlasWidth=1024
export const tiles={
  brick:[0,0,64,64],road:[64,0,64,64],steel:[128,0,64,64],concrete:[192,0,64,64],
  caution:[256,0,64,64],vent:[320,0,64,64],crate:[384,0,64,64],metal:[448,0,64,64],
  black:[512,0,16,16],pink:[528,0,16,16],blue:[544,0,16,16],gold:[560,0,16,16],stripe:[576,0,64,64],
  window:[0,64,128,128],office:[128,64,128,128],door:[256,64,128,128],roof:[384,64,128,128],
  led:[512,64,64,64],panel:[576,64,64,64],tower:[640,0,128,256],
  hotel:[768,0,64,256],arrow:[832,0,64,128],ad:[896,0,128,192],
  snow:[0,192,64,64],ice:[64,192,64,64],candy:[128,192,64,64],
  gift:[192,192,64,64],fir:[256,192,64,64],green:[320,192,32,32],
  bow:[352,192,64,64],frost:[416,192,64,64],red:[480,192,32,32],
  purple:[512,192,32,32],white:[544,192,32,32],sleigh:[576,192,64,64],
  second:[320,192,192,32],third:[320,224,192,32],
  city:[0,256,1024,512],
  sign:[0,768,512,80],marquee:[0,848,512,32], shop:[512,768,256,80], floor:[768,768,256,256],
  notice:[512,848,128,128],big:[0,880,512,144],poster:[640,848,128,176]
}
export type Tile=keyof typeof tiles

export function randomSequence(seed:number){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
}
const matrix=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
const letters:Record<string,string>={
  A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',
  F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',I:'1f04040404041f',J:'0702020212120c',
  K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',
  P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
  U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
  '0':'0e11131519110e','1':'040c040404040e','2':'0e11010204081f','3':'1e01010e01011e','4':'02060a121f0202',
  '5':'1f10101e01011e','6':'0e10101e11110e','7':'1f010204080808','8':'0e11110e11110e','9':'0e11110f01010e',
  '!':'04040404040004','?':'0e110102040004','-':'0000001f000000','.':'00000000000606',':':'00040000000400'
}

export function print(c:CanvasRenderingContext2D,str:string,x:number,y:number,w:number,h:number,fill:string){
  const k=w/(str.length*6-1), m=h/7
  c.fillStyle=fill
  for(let i=0;i<str.length;i++){
    const rows=letters[str[i]]
    if(!rows)continue
    for(let j=0;j<7;j++){
      const n=parseInt(rows.slice(j*2,j*2+2),16)
      for(let b=0;b<5;b++)if(n&(16>>b)){
        c.fillRect(Math.floor(x+(6*i+b)*k),Math.floor(y+j*m),Math.ceil(k),Math.ceil(m))
      }
    }
  }
}

export function bake(level:Encounter,node:number){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=atlasWidth
  const c=canvas.getContext('2d',{willReadFrequently:true})!
  const random=randomSequence(8311+node)
  const rand=(n:number)=>Math.floor(random()*n)
  const pick=<T>(a:T[])=>a[rand(a.length)]
  const area=Math.floor(node/3)
  const pink='#ff3052',ice='#4be4ff',gold='#ffb230',black='#0c0c25',snow='#fff8c2'
  const neon=[pink,gold,ice][area]
  const accent=[ice,pink,pink][area]
  function paint(id:Tile,draw:(w:number,h:number)=>void){
    const [x,y,w,h]=tiles[id]
    c.save()
    c.translate(x,y)
    c.beginPath();c.rect(0,0,w,h);c.clip()
    draw(w,h)
    c.restore()
  }
  function rect(f:string,x:number,y:number,w:number,h:number){
    c.fillStyle=f
    c.fillRect(x,y,w,h)
  }
  function fill(id:Tile,f:string){
    paint(id,(w,h)=>rect(f,0,0,w,h))
  }
  function bevel(x:number,y:number,w:number,h:number,base:string,light:string,dark=black){
    rect(dark,x,y,w,h)
    rect(light,x,y,w-1,h-1)
    rect(base,x+1,y+1,w-2,h-2)
  }
  function noise(n=540,alpha='21'){
    for(let i=0;i<n;i++)rect((i%3?'#01041e':'#c3d6ff')+alpha,rand(64),rand(64),rand(2)+1,1)
  }
  function glow(x:number,y:number,w:number,h:number,f:string){
    c.shadowBlur=9;c.shadowColor=f;rect(f,x,y,w,h);c.shadowBlur=0
  }
  function line(f:string,x:number,y:number,X:number,Y:number,size=1){
    const l=Math.max(1,Math.abs(X-x),Math.abs(Y-y))
    for(let i=0;i<=l;i++)rect(f,x+Math.round((X-x)*i/l),y+Math.round((Y-y)*i/l),size,size)
  }
  fill('black','#0b0b21');fill('blue',ice);fill('gold',gold);fill('pink',pink)
  fill('red','#fa2226');fill('green','#33ff88');fill('purple','#b578ff');fill('white','#fffadc')
  paint('snow',()=>{
    rect('#e4eeff',0,0,64,64)
    for(let i=0;i<130;i++){
      const x=rand(64),y=rand(64)
      rect(pick(['#c4ddff','#b3c9f5','#ffffff']),x,y,1+rand(4),1)
    }
    for(let j=0;j<64;j++){
      const edge=44+Math.round(Math.sin(.3*j)*4+Math.cos(.6*j)*3)+rand(5)
      rect('#aec7f7',j,edge,1,16);rect('#6680b5',j,edge+8,1,22)
    }
  })
  paint('ice',()=>{
    rect('#425f9f',0,0,64,64)
    for(let i=0;i<150;i++){
      const x=rand(64),y=rand(64)
      rect(pick(['#8ba8da','#bacbf2','#e1eaff','#f0f9ff']),x,y,1+rand(12),1)
    }
    for(let j=0;j<64;j++){
      const top=25+Math.round(Math.sin(.42*j)*4+Math.cos(.86*j)*2)+rand(7)
      rect('#e0f1ff',j,0,1,top)
      rect('#a9c5ff',j,top-5,1,5)
      rect('#fff',j,top-9,1,3)
      if(rand(9)===2)rect('#b3eafe',j,top,1,rand(26))
    }
  })
  paint('candy',()=>{
    for(let i=0;i<64;i++){
      rect('#f0e2d9',0,i,64,1)
      for(let j=-1;j<3;j++){
        rect('#d01834',j*32+i%32,i,15,1);rect('#ff5347',j*32+i%32,i,3,1)
      }
    }
    rect('#34153966',0,55,64,9);rect('#ffefa999',0,0,64,5)
  })
  for(const [id,paper,shine,ribbon,shade] of [
    ['gift','#af1431','#f34132','#ffce46','#7b0d1d'],
    ['bow','#087d62','#14c47c','#ff4932','#0f2840'],
    ['sleigh','#362b9b','#675acc','#ffca45','#181244']
  ] as const){
    paint(id,()=>{
      bevel(0,0,64,64,paper,shine,shade)
      for(let i=0;i<34;i++){
        const x=rand(57)+3,y=rand(57)+3
        rect(shine,x-1,y,3,1);rect(shine,x,y-1,1,3)
      }
      rect(shade,0,13,64,4)
      bevel(0,0,64,14,shine,'#ffb39e',shade)
      for(const x of [25,28]){
        rect(x===25?shade:ribbon,x,0,10,64)
        rect(x===25?shade:ribbon,0,x,64,10)
      }
      rect(snow,29,0,2,64);rect(snow,0,29,64,2)
    })
  }
  paint('fir',()=>{
    rect('#0f2136',0,0,64,64)
    for(let j=0;j<130;j++){
      const x=rand(64),y=rand(64)
      line(pick(['#116155','#12725d','#04413c','#20a66b']),x,y,x+rand(11)-5,y+rand(11),2)
    }
    for(let j=0;j<7;j++){
      const x=rand(59),y=rand(59)
      rect(pick([gold,pink,ice]),x,y,4,4);rect(snow,x,y,2,2)
    }
  })
  paint('frost',()=>{
    bevel(0,0,64,64,'#3f547e','#a6bdea','#1e213d')
    for(let i=0;i<16;i++){
      const x=rand(64)
      line('#83affc66',x,0,x-rand(15),64,rand(4))
    }
    for(let j=0;j<64;j++){
      const height=rand(18)+4
      rect('#cce8ff',j,0,1,height);rect('#80acfb',j,height,1,5)
    }
    noise()
  })
  paint('brick',()=>{
    rect('#19152b',0,0,64,64)
    const tones=[['#623844','#553042','#5c354b','#50304b'],['#645259','#513f4c','#795147'],['#344567','#413851','#433655']][area]
    for(let j=0;j<8;j++)for(let i=-1;i<4;i++){
      const x=i*16+j%2*8,y=j*8
      rect(pick(tones),x,y,15,7)
      rect('#ffffff26',x,y,15,1);rect('#ffffff15',x,y,1,7)
    }
    noise()
  })
  paint('road',()=>{
    rect('#282e4c',0,0,64,64)
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){
      const d=(x-25)**2+(y-18)**2
      if(d<210+matrix[(y%4)*4+x%4]*14)rect('#202541',x,y,1,1)
    }
    noise(1300,'20')
    line('#121225',0,32,12,26);line('#121225',12,26,13,31);line('#121225',13,31,21,32)
    line('#121225',13,31,17,43)
  })
  paint('concrete',()=>{
    bevel(0,0,64,64,'#69708a','#949cb6','#2c3044')
    noise(1000)
    for(const x of [4,58])for(const y of [5,57])bevel(x,y,3,3,'#222338','#1a1b2e','#838798')
    for(let i=0;i<24;i++)rect('#231b2b26',rand(64),0,1,rand(32))
  })
  paint('steel',()=>{
    for(let i=0;i<8;i++){
      bevel(i*8,0,8,64,'#354064','#7184a6')
      rect('#161e37',i*8+5,0,2,64)
      for(const y of [4,58])bevel(i*8+2,y,3,3,'#20213b','#b2b3c9')
    }
    noise()
  })
  paint('vent',()=>{
    bevel(0,0,64,64,'#515a7b','#8294b7')
    for(let i=0;i<9;i++)bevel(4,4+6*i,56,6,'#17192e','#667597')
    noise(180)
  })
  paint('metal',()=>{
    bevel(0,0,64,64,'#343955','#78849e')
    bevel(2,2,60,60,'#2c3457','#18162f','#657496')
    for(const x of [5,56])for(const y of [5,56])bevel(x,y,4,4,'#414867','#9198a9')
    noise(300)
  })
  paint('crate',()=>{
    rect('#372031',0,0,64,64)
    for(let i=0;i<8;i++)bevel(1+i*8,4,8,56,'#93533e','#ad6c42')
    for(let i=0;i<2;i++)line('#562e32',6,6+i*45,51,51-i*45,7)
    for(let i=0;i<2;i++)line('#b67649',6,6+i*45,51,51-i*45,5)
    for(const x of [0,57]){
      bevel(x,0,7,64,'#81503c','#c4865a')
      bevel(0,x,64,7,'#906044','#bb8859')
    }
    noise()
    rect('#d9c198',22,23,20,16);print(c,'UP',24,26,15,9,black)
  })
  paint('caution',()=>{
    rect('#111023',0,0,64,64)
    for(let i=0;i<64;i++)for(let j=-1;j<3;j++)rect('#f8a925',j*32+Math.floor((64-i)/2),i,16,1)
    noise(650,'35')
  })
  paint('stripe',()=>{
    rect('#b9a176',0,0,64,64)
    noise(860,'54')
  })
  paint('office',(w,h)=>{
    rect('#181a35',0,0,w,h)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*16,y=j*16
      bevel(x,y,16,16,'#192041','#34375d')
      rect(random()<.36?pick(['#ff8840','#82bcfa','#ffd78a','#7894ed']):'#313764',x+3,y+3,10,9)
      rect('#0b103455',x+3,y+4,10,3);rect(black,x+8,y+3,1,9)
    }
  })
  paint('window',(w,h)=>{
    rect('#151637',0,0,w,h)
    for(let col=0;col<4;col++)for(let row=0;row<3;row++){
      const x=col*32,y=row*43
      bevel(x+1,y+1,30,40,'#141631','#515179')
      const f=pick(['#322d5a','#475393','#794964','#342e5e'])
      rect(f,x+3,y+3,25,34)
      rect('#0f103666',x+3,y+18,25,19)
      for(let i=0;i<7;i++)rect('#15173599',x+3,y+4+i*3,25,1)
      if(random()<.35)rect('#ff975a',x+3,y+4,25,3)
      rect('#141329',x+15,y+3,2,34)
      rect('#141329',x+3,y+22,25,2)
    }
  })
  paint('door',()=>{
    rect('#181630',0,0,128,128)
    for(let i=0;i<20;i++)bevel(2,i*6,124,6,'#424667','#737b93')
    rect(black,0,117,128,10);rect('#717994',0,117,128,2)
    for(let i=0;i<34;i++)rect('#0d0f233e',rand(128),0,rand(6),rand(105))
    rect('#0c0e1e',46,33,36,26);print(c,'KEEP',49,37,30,8,'#daac97');print(c,'OUT',50,47,28,8,'#daac97')
  })
  paint('led',(w,h)=>{
    rect(black,0,0,w,h)
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      rect('#a25728',i*16+1,j*16+1,14,14)
      rect(snow,i*16+3,j*16+3,10,10)
    }
  })
  paint('roof',()=>{
    for(let i=0;i<8;i++)bevel(i*16,0,16,128,'#314370','#667e95')
    for(let i=0;i<4;i++)bevel(0,i*32,128,3,'#282e56','#758596')
  })
  paint('panel',()=>{
    bevel(0,0,64,64,'#303a59','#675f83')
    for(let i=0;i<3;i++)bevel(6+i*18,5,16,22,'#1d2242','#645c79')
    for(let i=0;i<3;i++)rect(i===0?pink:gold,8+i*18,8,10,2)
    for(let i=0;i<4;i++)bevel(6,34+i*6,52,5,'#141630','#514c66')
  })
  paint('tower',(w,h)=>{
    rect('#232344',0,0,w,h)
    for(let i=0;i<12;i++){
      bevel(0,i*22,w,22,'#181b43','#424467')
      for(let j=0;j<7;j++)rect(random()<.3?pick([gold,ice,'#7794ff']):'#333954',j*18+2,i*22+3,14,14)
    }
    rect('#23234d',56,0,15,h)
    glow(60,0,2,h,neon)
  })
  paint('hotel',(w,h)=>{
    bevel(0,0,w,h,black,'#785882')
    rect(neon+'55',3,4,w-6,h-8)
    for(const x of [3,w-6])glow(x,4,2,h-8,neon)
    const word=['HOTEL','TOYS','ROOF'][area]
    for(let i=0;i<word.length;i++)print(c,word[i],15,11+i*(234/word.length),34,199/word.length,snow)
  })
  paint('arrow',(w,h)=>{
    rect(black,0,0,w,h)
    for(let i=0;i<3;i++){
      line(accent,8,10+i*39,30,30+i*39,5)
      line(accent,52,10+i*39,30,30+i*39,5)
    }
  })
  paint('ad',(w,h)=>{
    bevel(0,0,w,h,'#20162e','#737495')
    rect('#9e2840',7,6,114,178)
    print(c,'BAD',13,14,102,36,snow)
    print(c,'ELF',13,55,102,30,gold)
    print(c,'GOOD',13,96,102,32,snow)
    print(c,'NOG',13,138,102,32,gold)
  })

  paint('city',(w,h)=>{
    const g=c.createLinearGradient(0,0,0,360)
    g.addColorStop(0,'#090927')
    g.addColorStop(.42,['#34266e','#162860','#103455'][area])
    g.addColorStop(.76,['#f45453','#ad3894','#29bbaa'][area])
    g.addColorStop(1,'#ffb448')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<760;i++){
      const y=rand(260)
      rect(pick(['#ffd9a6','#a8c9ff','#fff'])+'77',rand(w),y,1,1)
    }
    for(let i=0;i<160;i++)rect('#e77e9c33',rand(w),160+rand(125),rand(90),rand(4)+1)
    if(area===2){
      for(let x=0;x<w;x++){
        const low=Math.floor(195+19*Math.cos(x/44+node)+12*Math.sin(x/17))
        const rise=68+rand(35)
        for(let i=0;i<rise;i++){
          c.globalAlpha=.76*(1-i/rise)**2
          rect(i<5?'#56ffbf':'#17b494',x,low-i,1,1)
        }
      }
      c.globalAlpha=1
      const moonX=512+(node===7?-93:86)
      for(let y=-26;y<=26;y++){
        const a=Math.round(Math.sqrt(26*26-y*y))
        rect('#ffefc3',moonX-a,154+y,a*2,1)
        if(y%9===1)rect('#efd1b4',moonX-a,154+y,a*1.46,1)
      }
    }
    for(let k=0;k<3;k++){
      for(let x=0;x<w;){
        const bw=rand(36)+19,y=rand(126)+(area===2?269:145)+k*48
        const base=['#492956','#292455','#151a40'][k]
        rect(base,x,y,bw,h-y);rect(base,x+6,y-7,bw/2,7)
        if(random()>.55){
          const height=rand(48)+12
          rect(base,x+9,y-height,2,height)
          rect(pink,x+9,y-height,2,2)
        }
        for(let j=0;j<(bw-7)/6;j++)for(let i=0;i<28;i++){
          if(rand(5)>2) rect(pick(['#8898f5','#ffaf63','#f75b54','#ffd094']),x+3+j*6,y+5+i*8,3,4)
        }
        x+=bw+rand(6)
      }
    }
  })
  paint('sign',(w,h)=>{
    bevel(0,0,w,h,black,'#645171')
    rect(neon+'44',4,4,w-8,h-8)
    for(let y=3;y<h;y+=4)rect('#100e27aa',3,y,w-6,1)
    for(const y of [4,h-6])glow(3,y,w-6,2,neon)
    const len=Math.min(442,level.sign.length*50)
    c.shadowColor=neon;c.shadowBlur=14
    print(c,level.sign,(w-len)/2,15,len,52,neon)
    c.shadowBlur=0
    print(c,level.sign,(w-len)/2,13,len,48,snow)
    for(let j=0;j<3;j++)for(const x of [10,482])rect(neon,x,23+j*13,18,6)
  })
  // Destination signs hang beyond the first arch, visible through the opening.
  const stops=[
    ['SCREEN 2'],['THE FREEZER'],['FOOD COURT','RETURNS'],
    ['PACKING'],['LEG DAY','STEAM ROOM'],['THE MINES','FURNACE'],
    ['ON THE ROCKS','LAST CALL'],['GATE 8','DEPARTURES'],['KRAMPUS']
  ]
  for(const [index,id] of (['second','third'] as const).entries()){
    paint(id,(w,h)=>{
      const light=index?neon:accent
      bevel(0,0,w,h,black,light)
      rect(light+'33',2,2,w-4,h-4)
      for(const y of [2,h-4])glow(2,y,w-4,2,light)
      const word=stops[node][index]??'NO ENTRY'
      const len=Math.min(173,word.length*17)
      print(c,word,(w-len)/2,8,len,17,light)
      print(c,word,(w-len)/2,7,len,16,snow)
    })
  }
  paint('marquee',(w,h)=>{
    rect('#140f21',0,0,w,h)
    rect('#f1c394',0,3,w,26)
    const len=Math.min(489,level.joke.length*16)
    print(c,level.joke,(w-len)/2,7,len,18,'#210c25')
  })
  paint('shop',(w,h)=>{
    rect('#100f2c',0,0,w,h)
    glow(0,0,w,5,accent);glow(0,h-5,w,5,accent)
    print(c,['XMAS','NOG','NOEL'][area],10,17,w-20,46,accent)
  })
  paint('notice',(w,h)=>{
    rect(black,0,0,w,h)
    rect('#e94923',5,5,w-10,52);print(c,'DANGER',8,14,w-16,34,snow)
    print(c,'LIVE',20,66,88,21,'#eee4c6');print(c,'ELVES',16,94,96,21,'#eee4c6')
  })
  paint('big',(w,h)=>{
    rect(black,0,0,w,h)
    print(c,'0'+(node+1),32,18,172,108,'#49506f')
    print(c,'SECTOR',228,64,222,60,'#727892')
  })
  paint('poster',(w,h)=>{
    rect('#132246',0,0,w,h)
    rect('#1a4477',4,4,w-8,h-8);print(c,'NOW',16,14,96,26,ice)
    print(c,'HIRING',10,49,108,25,snow)
    print(c,'EVIL',14,99,100,24,gold)
    print(c,'ELVES',9,134,110,24,gold)
  })
  // Broken strips of reflected signage across the wet pavement.
  paint('floor',(w,h)=>{
    rect('#263254',0,0,w,h)
    for(let i=0;i<8200;i++){
      const x=rand(w), y=rand(h)
      const strength=Math.abs((x<120?44:209)-x)
      const col=x<120?neon:accent
      rect(rand(78)>strength+26 && y<210?col+pick(['2d','48','6b']):pick(['#55578355','#080f2b88','#434f7455']),x,y,rand(9)+1,1)
    }
    for(let i=0;i<5;i++){
      const x=32+i*43
      for(let j=0;j<170;j++)rect('#b2a7af4d',x+rand(22),190+rand(17),3,1)
    }
    // Thin snow banks and dirty parallel tyre tracks.
    for(let i=0;i<256;i++){
      for(const side of [-1,1]){
        const n=rand(9)+Math.round(Math.sin(i*.32)*3)
        const width=93+n
        const left=side<0?0:256-width
        rect('#8293bd',left,i,width,1)
        rect('#bed6eb',side<0?left:left+8,i,width-8,1)
        for(let j=0;j<9;j++)rect(pick(['#6e83b6','#ddeefe','#afbfdb']),left+rand(width),i,rand(5)+1,1)
        if(rand(3)>0)rect('#141c3799',128+side*35,i,6,1)
        if(rand(3)>0)rect('#7b95c566',128+side*27+rand(10),i,4,1)
      }
    }
  })
  const raw=c.getImageData(0,0,atlasWidth,atlasWidth).data
  // Alpha is a lamp mask on opaque geometry. Keep the sky luminous too.
  for(let i=0;i<raw.length;i+=4){
    const row=i>>12
    raw[i+3]=(row>=256&&row<768)||raw[i]>=212||raw[i+2]>=220?255:0
  }
  return new Uint8Array(raw.buffer)
}
