import * as T from 'three/webgpu'
import {atlasWidth, randomSequence, tiles, type Tile} from './textures'

// Build one indexed mesh, including roofs, signs and fire escapes. Geometry
// uses positive depth for the level designer and negative Z on the GPU.
export function city(node:number){
  const positions:number[]=[], coords:number[]=[], faces:number[]=[], maps:number[]=[], lights:number[]=[]
  const random=randomSequence(node+426)
  const area=Math.floor(node/3)
  const neon:Tile=area===0?'pink':area===1?'gold':'blue'
  const other:Tile=area===0?'blue':'pink'
  const side=node%2===0?1:-1
  function quad(tex:Tile,x:number,y:number,d:number,ax:number,az:number,by:number,bz:number,light:number,u=1,v=1,ao=1){
    const i=positions.length/3
    const [tx,ty,tw,th]=tiles[tex]
    positions.push(x,y,-d,x+ax,y,-d-az,x+ax,y+by,-d-az-bz,x,y+by,-d-bz)
    coords.push(0,v,u,v,u,0,0,0)
    for(let j=0;j<4;j++)maps.push((tx+.5)/atlasWidth,(ty+.5)/atlasWidth,(tw-1)/atlasWidth,(th-1)/atlasWidth)
    lights.push(light*ao,light*ao,light,light)
    faces.push(i,i+1,i+2,i,i+2,i+3)
  }
  function front(tex:Tile,x:number,y:number,d:number,w:number,h:number,l=1,u=1,v=1,ao=1){
    quad(tex,x-w/2,y,d,w,0,h,0,l,u,v,ao)
  }
  function top(tex:Tile,x:number,y:number,d:number,w:number,depth:number,l=1,u=1,v=1){
    quad(tex,x-w/2,y,d,w,0,0,depth,l,u,v)
  }
  function box(tex:Tile,x:number,y:number,d:number,w:number,h:number,depth:number,l=1,u=1,v=1,ao=.7){
    front(tex,x,y,d,w,h,l,u,v,ao)
    top(tex,x,y+h,d,w,depth,l*1.12,u,1)
    if(y>0)top(tex,x,y,d,w,depth,l*.35,u,1)
    for(const s of [-1,1])quad(tex,x+s*w/2,y,d,0,depth,h,0,l*(s<0?.85:.64),1,v,ao)
  }
  // Horizon, distant apartment towers, lit roof edges and aerials.
  front('city',0,area===2?-24:-15,47,114,65,1)
  for(let n=0;n<11;n++){
    const x=(n-5)*4.4+random()*1.7
    const d=23+random()*10
    const h=area===2?3+random()*6+Math.abs(x)*.4:7+random()*8+Math.abs(x)*.24
    box(n%3===0?'tower':'office',x,0,d,3+random()*1.8,h,3,1.08,1,2)
    box('metal',x,h,d+.25,2.4,.48,1,.85)
    box('snow',x,h,d-.05,4,.09,3)
    if(n%2===0){
      box('black',x,h,d+.8,.08,2,1)
      front('pink',x,h+1.9,d+.5,.11,.14)
    }
  }
  function roof(){
    // The sleigh terminal opens up to the sky on all sides. A lower
    // maintenance deck sits below a suspended runway for the snipers.
    top('floor',0,0,-8,12,16,1.08)
    top('roof',0,.006,-4,4.2,12,1.02,4,10)
    for(let i=0;i<8;i++){
      for(const s of [-1,1]){
        top('stripe',s*1.41,.016,i-.35,.15,.65)
        top('blue',s*1.59,.017,i-.35,.041,.65)
        top('metal',s*2,.021,i-.35,.75,1,1.13)
        top('snow',s*2.35,.03,i-.32,.77,.99)
      }
    }
    box('frost',0,0,7.85,10,.64,9,1,9)
    top('metal',0,.644,7.85,10,7,1,9,7)
    front('blue',0,.48,7.82,10,.04)
    box('metal',0,.67,12.84,12,1.63,.37,.82,8)
    box('snow',0,2.25,12.77,12,.13,.5,1,10)
    for(const s of [-1,1]){
      box('metal',s*3.4,.65,9.95,.49,3.75,.41,.83,1,4)
      front('candy',s*3.4,.69,9.93,.19,2.62,1,1,7)
      box('metal',s*2.93,0,8.48,.78,1.28,.8)
      front('vent',s*2.93,.25,8.46,.65,.85)
      box('snow',s*2.93,1.24,8.41,.87,.14,.88)
      box('metal',s*2.97,1.34,8.66,.08,4.06,.08)
      front('pink',s*2.97,5.25,8.61,.12,.17)
      for(let j=0;j<3;j++)front('white',s*2.97,4.8-j*.7,8.61,.077,.15)
      box('frost',s*2.54,0,5.4,.73,1.8,.65,1.2)
      box('snow',s*2.54,1.78,5.37,.74,.1,.7)
      box('frost',s*1.99,0,5.1,.63,.94,.85)
      box('snow',s*1.99,.92,5.08,.67,.1,.86)
      box('gift',s*2.26,1.04,5.24,.61,.62,.65,1.15)
      box('brick',s*(4.75+side*.22),0,13.4,1.58,6.1,2,1.06,2,6)
      box('ice',s*(4.75+side*.22),6,13.26,1.86,.42,2,1.16)
      if(node===6){
        box('frost',s*2.96,.68,11.38,1.82,2.35,1,1.2)
        front('shop',s*2.96,2.03,11.35,1.76,.6)
      }
    }
    // Criss-cross trusses on the lower face of the elevated catwalk.
    for(let i=0;i<16;i++){
      const base=positions.length, rise=i%2?.62:-.62
      front('steel',-3.75+.5*i,rise>0?2.91:3.53,10.05,.51,.1)
      positions[base+4]+=rise
      positions[base+7]+=rise
    }
    box('metal',0,3.54,9.98,9,.44,2.8,.98,9)
    front('caution',0,3.64,9.97,8,.24,1,14)
    front('blue',0,3.51,9.92,8,.041)
    box('snow',0,3.9,9.94,9,.1,2.9,1,9)
    for(let i=-4;i<=4;i++){
      box('metal',i,4,12.1,.065,.96,.08)
      front(i%2?'pink':'blue',i,4.8,12.04,.12,.13)
    }
    for(let i=0;i<3;i++)box('steel',0,4.1+i*.32,12.2,9,.04,.05)
    if(node!==8){
      front('sign',0,3.02,9.81,4.7,.76)
      front('marquee',0,2.69,9.81,4.7,.33)
    }else{
      // The stolen sleigh has displaced the rooftop advertising board.
      front('big',0,.8,11.98,3.7,1.13)
      front('sign',0,3.12,9.81,3.32,.64)
    }
    for(const s of [-1,1])front('led',s*2.92,3.27,9.87,.76,.19,1,3)
  }
  function workshop(){
    // Santa's assembly hall. A long belt runs between the boiler banks,
    // with an overhead sorting gantry instead of a cinema frontage.
    const glow:Tile=node===3?'green':node===4?'pink':'gold'
    const trim:Tile=node===3?'candy':'caution'
    top('metal',0,0,-8,14,16,1.05,9,16)
    top('roof',0,.01,-8,2.4,16,1.04,1,16)
    for(const s of [-1,1]){
      top(trim,s*1.46,.014,-6,.245,14,.91,1,38)
      top('black',s*1.77,.013,-6,.26,14)
      for(let j=0;j<20;j++){
        top('steel',s*1.78,.019,j*.54-2,.25,.49,1.12)
        top(glow,s*1.6,.02,j*.54-2,.035,.43)
      }
    }
    top('steel',0,9.44,-4,18,24,.65,18,8)
    box('brick',0,0,16.75,16,10.2,1,1.03,16,10)
    for(let i=-3;i<=3;i++){
      const x=2.15*i
      box('metal',x,4.07,16.16,2.12,5.25,.78,.87,2,4)
      front(node===5?'steel':'window',x,4.23,16.13,1.88,4.87,.9,1,2)
      front('gold',x,8.85,16.12,1.67,.04)
      front('black',x,7.17,16.1,2.07,.23)
      for(let j=0;j<4;j++)front('black',x-.75+j*.49,4.07,16.11,.036,5.05)
    }
    for(let j=0;j<5;j++){
      box('steel',0,8.03,15.2-j*3.1,14,.3,.36,.95,9)
      box('metal',0,7.73,15.2-j*3.1,14,.24,.41,.8,10)
      for(const s of [-1,1]){
        box('black',s*2.35,7.47,15.2-j*3.1,2.3,.28,.51)
        front('led',s*2.35,7.48,15.17-j*3.1,2,.19,1,5)
        top('gold',s*2.35,7.45,15.2-j*3.1,1.84,.39)
      }
    }
    for(const s of [-1,1]){
      const x=s*3.5
      quad('brick',x,0,-4,0,20,10,0,.98,19,10)
      for(let j=0;j<5;j++){
        const d=4+j*2.3
        box('steel',x,0,d,.61,8.66,.47,.86,1,4)
        for(let k=0;k<4;k++){
          box('metal',x,1.83*k+.48,d-.09,.7,.27,.68)
          front(trim,x,1.83*k+.53,d-.11,.67,.15,1,2)
        }
        front(glow,x,0,d-.02,.085,7.2)
      }
      box('metal',s*2.68,.64,7.99,.53,5.79,.58,1.16,1,4)
      front(trim,s*2.68,1.14,7.98,.39,4.98,1,1,13)
      box('vent',s*2.19,0,5.34,.66,.85,1.19)
      box('crate',s*2.36,.85,5.58,.81,.81,.86)
      box('gift',s*2.48,1.66,6.53,.61,.65,.66)
      box('metal',s*2.69,1.02,6.78,1.48,.24,7,.88,2)
      box('black',s*2.63,1.26,6.74,1.38,.14,7)
      for(let j=0;j<6;j++)box(j%2?'bow':'gift',s*2.49,1.4,7.38+j*.91,.72,.72,.75)
    }
    box('metal',0,0,7.85,10,.64,7,.89,7)
    front(trim,0,.39,7.8,9,.21,1,15)
    front(glow,0,.32,7.78,9,.038)
    for(let j=-1;j<=1;j++){
      const x=j*2.41
      box('steel',x,.64,10.63,2.23,2.63,1,.95,2,3)
      front(node===4?'metal':'door',x,.68,10.62,1.99,2.37,.78)
      front(j?'panel':'notice',x,1.11,10.6,1.1,1.08,.88)
      front('black',x,2.49,10.56,1.97,.41)
      front(glow,x,2.61,10.51,1.76,.11)
      box('metal',x+1.12,.64,10.47,.21,2.81,.53)
      front('gold',x+1.13,.77,10.45,.042,2.45)
    }
    box('steel',0,3.54,9.98,9,.44,3.5,.87,9)
    top('metal',0,3.99,10,9,4.8,1,9,4)
    box('metal',0,2.89,9.96,9,.64,1,.97,9)
    front('sign',0,3.09,9.88,5.69,.75)
    front('marquee',0,2.76,9.87,5.69,.32)
    for(const s of [-1,1]){
      front(trim,s*3.27,2.81,9.87,.82,1.07,1,1,2)
      box('metal',s*2.99,3.94,10.09,.12,3.79,.16,.9)
      front('gold',s*2.99,4.02,10.07,.04,3.39)
      box('candy',s*2.21,3.99,12.77,.18,2.56,.36,1,1,7)
      box('steel',s*3.64,4,12.9,.6,3.2,.7,.88,1,4)
      box('black',s*2.99,5.77,10.02,.52,.76,.19)
      front('arrow',s*2.99,5.79,9.99,.48,.7)
    }
    front('fir',0,3.88,9.94,7.86,.13,1,16)
    box('black',0,4.05,14.61,12,1.55,.61)
    front('big',0,4.18,14.56,5.15,1.32)
    front('gold',0,5.54,14.55,11,.05)
    for(let j=-5;j<=5;j++){
      box('black',j*.83,6.49,12.91,.042,2.64,.07)
      box('metal',j*.83,6.37,12.81,.28,.18,.16)
      front(j%2?'pink':'gold',j*.83,6.32,12.78,.14,.12)
    }
  }
  function street(){
  for(const s of [-1,1]){
    const x=(5+random())*s
    const h=6.9+random()*5
    box('brick',x,0,13,3.8,h,3,.94,4,h)
    box('ice',x,h,12.85,4,.24,2.8)
    for(let i=0;i<3;i++){
      front('window',x,i*3+.4,12.98,3.5,2.38,.93)
      box('metal',x,i*3+2.76,12.67,3.65,.16,.51)
    }
    for(let i=0;i<5;i++){
      box('metal',s*3.48,1+i*1.55,11.24,.15,.13,2)
      box('metal',s*3.34,1+i*1.55,11.24,.15,.13,2)
    }
    box('metal',s*3.34,0,11.27,.1,9.3,.14)
    box('metal',s*3.8,0,11.27,.1,9.3,.14)
  }

  // Raised service bay and its shop doors.
  top('floor',0,0,-8,12,16.1,1.18)
  box('concrete',0,0,7.85,11,.64,9,.93,10,1,.55)
  box('snow',0,.56,7.82,11,.1,.1,1.27,10)
  for(const x of [-3.1,-.62,1.86])front('caution',x,.13,7.83,1.24,.36,.95,2)
  box(area===1?'steel':'brick',0,.64,11.85,11,3.25,2.2,1,10,3.25)
  for(let i=-1;i<=1;i++){
    const x=i*2.7
    box('metal',x,.65,11.65,2.57,2.42,.34)
    front(i===0&&node%2===0?'window':'door',x,.65,11.63,2.43,2.34,.93)
    front(i===0?'shop':i<0?'poster':'notice',x,i===0?2.11:1.75,11.59,i===0?2.32:.58,i===0?.52:.7)
    box('black',x+1.32,.64,11.3,.22,2.98,.65)
    front(other,x+1.31,.78,11.29,.046,2.35)
    box('black',x,3.03,11.2,2.32,.21,.6)
    front('led',x,3.07,11.18,1.85,.106,1,5)
  }
  // Catwalk with alternating gaps between the posts so upstairs silhouettes
  // have a dark backdrop. Its thin lip is the upper occlusion band.
  box('metal',0,3.54,9.98,9,.44,2.7,1,10)
  top('roof',0,3.99,9.98,9,2.72)
  for(const s of [-1,1]){
    box('metal',s*3.56,3.97,10.03,.1,1.05,.14)
    box('metal',s*3.28,5,10.02,.66,.07,.17)
    box('metal',s*3.28,4.52,10.02,.66,.06,.17)
    front(neon,s*3.28,4.98,10,.64,.04)
  }
  if(area!==2){
    box(area===1?'steel':'brick',0,3.98,12.35,8.1,2.58,2,1,8,2.5)
    for(let i=-1;i<=1;i++){
      const x=i*2.68
      front('metal',x,4.01,12.29,2.6,2.38,.81)
      front(node%3===0?'window':node%3===1?'vent':'roof',x,4.12,12.27,2.32,2.09,.77)
      box('metal',x,6.14,12.13,2.41,.2,.26,1)
      front(other,x,6.17,12.11,1.94,.035)
    }
    box('snow',0,6.52,12.18,8.2,.15,1,1.05,8)
    box('vent',side*2.1,6.67,12.71,1.8,.72,1.22)
    front('blue',side*2.1,7.17,12.7,.3,.06)
  }else{
    box('metal',0,3.98,12.1,9,1.14,.18,.84,7)
    box('black',0,5.08,12,9,.15,.34)
    front('blue',0,5.1,11.96,9,.035)
    for(let i=-2;i<=2;i++)box('steel',i*2,4,12.3,.08,1.9,.12,.8)
    for(let i=0;i<3;i++)box('steel',0,5.28+i*.27,12.34,8,.027,.02)
  }
  // Cinema-style fascia with incandescent edge lights.
  box('black',0,2.74,9.86,7.78,1.23,.7)
  const signWidth=area===0?6.22:area===1?6.76:6.42
  front('sign',0,3.11,9.79,signWidth,.84)
  front('marquee',0,2.74,9.79,signWidth,.37)
  for(const s of [-1,1]){
    front('led',s*(signWidth/2+.24),2.79,9.78,.37,1.08,1,1,3)
    front(neon,s*(signWidth/2+.53),2.78,9.8,.04,1.11)
    box('metal',s*3.46,.63,9.84,.18,2.14,.32)
    front('candy',s*3.46,.71,9.82,.175,1.94,1,1,6)
  }
  for(const y of [2.67,3.96]){
    box('metal',0,y,9.69,7.97,.085,.72)
    front(neon,0,y+.015,9.68,7.86,.035)
  }
  front('snow',0,3.968,9.66,7.99,.095,1,9)
  front('fir',0,2.61,9.71,7.86,.12,1,14)

  // Alley sides converge in perspective. A different side opens on each stop.
  for(const s of [-1,1]){
    const x=s*3.9
    const height=7+random()*3
    const start=s===side?6.8:5.7
    box('brick',x*1.28,0,start,2.73,height,6,1.05,3,height)
    quad(area===1?'steel':'brick',s*3.6,0,start,0,6,height,0,.98,6,height,.55)
    for(const y of [2.85,5.83]){
      box('metal',x*1.23,y,start-.13,2.7,.18,5,1.2,3)
      quad(neon,s*3.415,y+.04,start,0,5,.05,0,1)
      quad('window',s*3.59,y+.32,start,0,5,2.21,0,.78,1,1)
      quad('black',s*3.42,y+.2,start,0,5,.05,0,1)
    }
    box('black',s*3.24,4.71,8.91,.56,3.26,.61)
    front(s===side?'hotel':'arrow',s*3.24,4.74,8.88,.52,3.2)
    box('steel',s*3.14,.63,8.4,.64,1.66,1)
    front('panel',s*3.14,1.06,8.39,.59,.78)
    front(s===side?'ad':'poster',s*3.91,.84,7.95,1.36,1.95)
    // Reflected strip lights, curb, stacked freight and a fire-escape ladder.
    top('stripe',s*1.72,.004,-3,.072,10.55,1.1,1,12)
    box('snow',s*2.72,0,-5,1,.18,12.86,1)
    for(let i=0;i<5;i++)box('metal',s*2.19,0,i*1.55,.1,.15,1.5)
    for(let i=0;i<(node%3)+1;i++){
      const y=.18+i*.81
      box((['gift','bow','sleigh'] as const)[(i+(s>0?0:1))%3],s*2.29,y,5.57+.06*i,.79,.81,.8,1.13)
      box('snow',s*2.29,y+.79,5.56+.06*i,.81,.045,.8,1)
    }
    box('gift',s*2.98,.18,6.58,.89,.92,.89,1.21)
    box('metal',s*2.6,0,6.88,.08,3.62,.1)
    box('metal',s*3.09,0,6.88,.08,3.62,.1)
    for(let i=0;i<9;i++)box('metal',s*2.84,.42*i+.16,6.87,.52,.044,.08)
  }
  // Wires and blinking warning bulbs over the skyline.
  for(let i=0;i<3;i++){
    for(let j=-12;j<12;j++){
      const x=j*.5
      const y=7.21+i*.23+Math.abs(x*x*.045)
      const delta=(x+.5)**2*.045-x*x*.045
      const base=positions.length
      front('black',x+.25,y,10.26+i*.46,.5,.028)
      positions[base+4]+=delta
      positions[base+7]+=delta
      if(i===2){
        const bulb=(['gold','pink','green','blue','red','purple'] as const)[(j+12+node)%6]
        front('black',x,y-.12,10.24+i*.46,.062,.14)
        front(bulb,x,y-.26,10.21+i*.46,.105,.17)
        front('white',x-.025,y-.18,10.19+i*.46,.031,.062)
      }
    }
  }
  }
  if(area===2)roof()
  else if(area===1)workshop()
  else street()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  geo.setAttribute('tileRect',new T.Float32BufferAttribute(maps,4))
  geo.setAttribute('sector',new T.Float32BufferAttribute(lights,1))
  geo.setIndex(faces)
  geo.computeBoundingSphere()
  return geo
}
