import * as T from 'three/webgpu'
import {randomSequence} from './textures'
import {atlasWidth,tiles,type Tile} from './atlas'

import {span,stage,originAt} from './stage'

// Build one indexed mesh, including roofs, signs and fire escapes. Geometry
// uses positive depth for the level designer and negative Z on the GPU.
export function city(node:number){
  const last=stage[node].waves.length-1
  let origin=originAt(last)
  const destination:Tile=last===2?'third':last===1?'second':'sign'
  const positions:number[]=[], coords:number[]=[], faces:number[]=[], maps:number[]=[], lights:number[]=[]
  const random=randomSequence(node+426)
  const area=Math.floor(node/3)
  const neon:Tile=area===0?'pink':area===1?'gold':'blue'
  const other:Tile=area===0?'blue':'pink'
  const side=node%2===0?1:-1
  function quad(tex:Tile,x:number,y:number,d:number,ax:number,az:number,by:number,bz:number,light:number,u=1,v=1,ao=1){
    d+=origin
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
  // Distant apartment towers, lit roof edges and aerials.
  for(let n=0;n<11;n++){
    const x=(n-5)*4.4+random()*1.7
    const d=23+random()*10
    const h=area===2?1.5+random()*3+Math.abs(x)*.32:4+random()*6+Math.abs(x)*.24
    box(n%3===0?'tower':'office',x,0,d,3+random()*1.8,h,3,1.08,1,2)
    box('metal',x,h,d+.25,2.4,.48,1,.85)
    box('snow',x,h,d-.05,4,.09,3)
    if(n%2===0){
      box('black',x,h,d+.8,.08,2,1)
      front('pink',x,h+1.9,d+.5,.11,.14)
    }
  }
  const approach=last===2?-2:-8
  function roof(){
    // The sleigh terminal opens up to the sky on all sides. A lower
    // maintenance deck sits below a suspended runway for the snipers.
    top('floor',0,0,approach,12,8-approach,1.08)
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
      front(destination,0,3.02,9.81,4.7,.76)
      front('marquee',0,2.69,9.81,4.7,.33)
    }else{
      // The stolen sleigh has displaced the rooftop advertising board.
      front('big',0,.8,11.98,3.7,1.13)
      front(destination,0,3.12,9.81,3.32,.64)
    }
    for(const s of [-1,1])front('led',s*2.92,3.27,9.87,.76,.19,1,3)
  }
  function workshop(){
    // Santa's assembly hall. A long belt runs between the boiler banks,
    // with an overhead sorting gantry instead of a cinema frontage.
    const glow:Tile=node===3?'green':node===4?'pink':'gold'
    const trim:Tile=node===3?'candy':'caution'
    top('metal',0,0,approach,14,8-approach,1.05,9,8-approach)
    top('roof',0,.01,approach,2.4,8-approach,1.04,1,8-approach)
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
      box('metal',s*2.94,.64,7.99,.42,5.79,.58,1.16,1,4)
      front(trim,s*2.94,1.14,7.98,.25,4.98,1,1,13)
      box('vent',s*2.19,0,5.34,.66,.85,1.19)
      box('crate',s*2.36,.85,5.58,.81,.81,.86)
      box('gift',s*2.48,1.66,6.53,.61,.65,.66)
      box('metal',s*2.92,1.02,6.78,1.1,.24,7,.88,2)
      box('black',s*2.92,1.26,6.74,1.1,.14,7)
      for(let j=0;j<6;j++)box(j%2?'bow':'gift',s*2.72,1.4,7.38+j*.91,.6,.62,.75)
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
    front(destination,0,3.09,9.88,5.69,.75)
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
    box('metal',0,7.44,11.38,11,.24,.62,1,13)
    front('gold',0,7.43,11.31,11,.041)
    front('caution',0,7.51,11.32,11,.092,1,36)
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
    top('floor',0,0,approach,12,8.1-approach,1.18)
    box('concrete',0,0,7.85,11,.64,9,.93,10,1,.55)
    box('snow',0,.56,7.82,11,.1,.1,1.27,10)
    for(const x of [-3.1,-.62,1.86])front('caution',x,.13,7.83,1.24,.36,.95,2)
    box('brick',0,.64,11.85,11,3.25,2.2,1,10,3.25)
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
    box('brick',0,3.98,12.35,8.1,2.58,2,1,8,2.5)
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
    // Cinema-style fascia with incandescent edge lights.
    box('black',0,2.74,9.86,7.78,1.23,.7)
    const signWidth=6.22
    front(destination,0,3.11,9.79,signWidth,.84)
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
      quad('brick',s*3.6,0,start,0,6,height,0,.98,6,height,.55)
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
      box('snow',s*2.72,0,-2,1,.18,9.86,1)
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
  // Each earlier fight is a through-street. Players cross the raised
  // loading dock, pass below its sniper bridge and descend into the next bay.
  function passage(leg:number){
    origin=leg*span
    const indoor=area===1, sky=area===2
    const light:Tile=leg?other:neon
    const wall:Tile=indoor?'steel':sky?'frost':'brick'
    const trim:Tile=indoor?'caution':'candy'
    const direction=(node+leg)%2?1:-1
    const start=leg?-2:-8
    top(indoor?'metal':sky?'frost':'floor',0,0,start,12,8-start,1.06,indoor?8:sky?6:1,indoor?12:sky?8:1)
    if(indoor||sky)top(sky?'ice':'roof',0,.012,start,3,7.8-start,1,3,10)
    if(indoor){
      // Three different production lines. Light grates move past the
      // player's feet as the track crosses the overhead sorting belt.
      for(let j=0;j<20;j++){
        const d=j*.46-1.6
        top('steel',0,.018,d,2.4,.40,.8,2)
        top(node===3?'green':node===4?'purple':'red',0,.021,d+.28,2.34,.026)
        top('caution',-1.32,.022,d,.21,.46)
        top('caution',1.32,.022,d,.21,.46)
      }
    }
    if(indoor){
      top('steel',0,9.44,-3,14,18.5,.85,10,14)
      for(let j=0;j<5;j++){
        box('metal',0,7.86,1+j*3,11,.48,.46,.88,12)
        front('led',0,7.91,.99+j*3,3.8,.28,1,8)
      }
    }
    // A real opening, with depth visible between the columns.
    box(indoor?'metal':'concrete',0,0,7.85,10,.64,4.52,1,8)
    top('steel',0,.646,7.85,8,4.52,1,8,5)
    for(let i=0;i<4;i++){
      const h=(i+1)*.16
      const d=6.65+.30*i
      box('metal',0,0,d,2.52,h,.302,1.05,4)
      front(i%2?'caution':'led',0,h-.107,d-.01,2.5,.08,1,6)
      box('steel',0,0,13.27-.30*i,2.52,h,.301,1,4)
    }
    for(const s of [-1,1]){
      const x=2.57*s
      top('stripe',s*1.63,.023,start,.12,7.8-start,1,1,16)
      top(light,s*1.78,.025,start,.035,7.8-start)
      box(sky?'frost':indoor?'metal':'snow',s*2.83,0,start,1.25,.18,7.85-start,1,1)
      for(let i=0;i<8;i++){
        const d=i*1.65+.05
        box('steel',s*2.2,0,d,.12,.19,1.59)
        top(i%2?light:'white',s*2.2,.195,d+.15,.085,.29)
      }
      if(!sky){
        const h=indoor?9.5:7.7+random()*3.2
        quad(wall,s*3.73,0,start,0,14.7-start,h,0,1.06,16,8,.74)
        for(let i=0;i<4;i++){
          const d=1.5+i*3.17
          box('metal',s*3.57,0,d,.33,h,.43,.84,1,6)
          front(light,s*3.57,.28,d-.03,.082,6)
          for(const y of [.5,3.24,6.12]){
            quad(indoor?'vent':'window',s*3.71,y,d+.49,0,2.37,2.12,0,.9)
            quad(light,s*3.68,y,d+.49,0,2.37,.06,0,1)
          }
        }
      }else{
        for(let i=0;i<8;i++){
          box('metal',s*3.68,0,i*1.87,.11,1.92,.1)
          front(light,s*3.68,1.77,i*1.87-.03,.14,.23)
        }
        quad('steel',s*3.67,1.58,0,0,14,.08,0,1)
        box('tower',s*5.5,-5,12,2.2,9,3,1,1,2)
      }
      for(let i=0;i<(indoor||node===2||sky?0:(node+leg)%2+1);i++){
        const y=.18+.79*i
        box(i%2?'bow':'gift',s*2.34,y,5.46,.8,.79,.79,1.15)
        if(!indoor)box('snow',s*2.34,y+.78,5.45,.81,.05,.81)
      }
      if(sky){
        // Frosted approach lights with stacked beacons.
        box('steel',s*3.35,.2,9.12,.13,7.01,.22)
        box('ice',s*3.35,.1,9.02,.52,3.75,.39,1.1,1,5)
        for(let i=0;i<5;i++){
          front(i%2?'blue':'white',s*3.35,4.2+i*.55,9.06,.105,.32)
        }
        front('pink',s*3.35,7.17,9.01,.19,.16)
      }else if(indoor){
        box('metal',s*3.25,.25,8.94,.37,7.55,.47,.86,1,5)
        for(let j=0;j<8;j++){
          box('steel',s*3.25,j+.22,8.88,.5,.18,.56)
          front(node===5?'red':'gold',s*3.25,j+.27,8.84,.43,.087)
        }
      }else{
        box('metal',s*3.18,4.45,8.7,.58,3.5,.43)
        front(s===direction?'hotel':'arrow',s*3.18,4.48,8.68,.54,3.39)
      }
      front('caution',x,.13,7.82,2.42,.34,1,4)
      if(sky){
        box('ice',s*2.98,.64,11.44,2.92,1.29,1.68,1.07,3,2)
        box('snow',s*2.98,1.9,11.32,3.06,.18,1.78,1,3)
        front('blue',x,1.75,11.36,2.16,.06)
      }else{
        box(wall,s*2.98,.64,11.44,2.92,3.29,1.68,1.07,3,3)
        front(indoor?'vent':'door',x,.67,11.39,1.93,2.46)
        front(indoor?'panel':s===direction?'poster':'notice',x,1.52,11.36,.78,1.06)
        if(indoor)for(let i=0;i<4;i++)front('gold',x,.78+i*.15,11.34,1.45,.042)
      }
      box('metal',s*1.53,.64,9.96,.28,2.94,2.42,1,1,3)
      front(trim,s*1.53,.67,9.94,.18,2.41,1,1,9)
      quad('panel',s*1.38,1.22,10.38,0,1.24,1.4,0,1)
      top(light,s*1.24,.655,7.86,.074,4.45)
      box('metal',s*3.52,.64,9.95,.36,5.83,.56,.95,1,5)
      front(trim,s*3.52,1.06,9.92,.22,4.73,1,1,12)
      if(!sky&&!indoor)front('led',s*3.23,2.8,9.74,.34,1.08,1,1,3)
    }
    box('metal',0,3.54,9.98,9,.44,2.7,.98,9)
    if(sky){
      // A low sign between open lattice trusses lets the sky show through.
      for(let i=0;i<16;i++){
        const base=positions.length, rise=i%2?.62:-.62
        front('steel',-3.75+.5*i,rise>0?2.91:3.53,10.05,.51,.1)
        positions[base+4]+=rise
        positions[base+7]+=rise
      }
      front('blue',0,3.56,9.93,8.41,.054)
      front('caution',0,3.64,9.92,8.4,.24,1,14)
      front(leg?'second':'sign',0,3.08,9.78,4.68,.76)
      front('marquee',0,2.76,9.78,4.68,.32)
      for(let k=0;k<26;k++){
        const x=(k-12.5)*.31
        if(Math.abs(x)>2.38)box('ice',x,3.71-random()*.67,9.83,.12,.33,.13)
      }
    }else if(indoor){
      box('steel',0,2.78,9.86,7,.98,2.63,1,6)
      front(leg?'second':'sign',0,3.06,9.78,5.08,.82)
      front('marquee',0,2.74,9.78,5.08,.33)
      for(const s of [-1,1]){
        front('caution',s*2.94,2.8,9.71,.69,1.08,1,1,3)
        front('led',s*2.94,3.18,9.69,.67,.23,1,3)
      }
      front('gold',0,2.69,9.77,7,.054)
    }else{
      box('black',0,2.74,9.86,7,1.11,2.63)
      front(leg?'second':'sign',0,3.1,9.78,6,.84)
      front('marquee',0,2.74,9.78,6,.36)
      front('fir',0,2.6,9.72,7.3,.14,1,15)
    }
    for(let j=0;j<4;j++)top('gold',0,2.717,10+j*.68,2.7,.087)
    box(indoor?'steel':'snow',0,3.95,9.83,8,.06,2.9,1,8)
    if(!sky){
      box(wall,0,3.98,12.41,8.1,2.66,1.14,1,8,3)
      for(let i=-1;i<=1;i++){
        front(indoor?'steel':'window',i*2.68,4.14,12.38,2.48,2.31,.84)
        front(other,i*2.68,6.37,12.34,2.03,.042)
      }
      box(indoor?'metal':'snow',0,6.63,12.25,8.3,.12,1.36,1,8)
    }else{
      for(let i=-4;i<=4;i++)box('steel',i,4,12.23,.063,1.18,.08)
      box('metal',0,5.17,12.23,8,.1,.08)
    }
    if(indoor){
      box('metal',0,7.49,11.42,11,.27,.54,1,9)
      front('gold',0,7.48,11.36,11,.05)
      front('caution',0,7.61,11.35,11,.09,1,30)
    }
    if(!indoor&&!sky)for(let i=-10;i<=10;i++){
      const y=7.19+i*i*.016
      front('black',i*.43,y,10.51,.45,.046)
      front((['pink','gold','green','blue'] as const)[(i+10)%4],i*.43,y-.16,10.5,.104,.18)
    }
  }
  // Parallel gangways share an entrance and lead to the same arena.
  // Leave the middle empty below the cooling tower for open parallax.
  function crossing(){
    origin=span
    const indoor=area===1
    const outside=area!==1
    const surface=area===0?'brick':indoor?'metal':'frost'
    box('metal',0,-.405,13.43,11,.4,3.55,.97,9)
    box('metal',0,-.405,24.4,11,.4,4.7,.97,9)
    top('black',0,-4,13,16,15)
    for(const s of [-1,1]){
      const light=s<0?'blue':'gold'
      box('metal',s*2.85,-.49,16.98,4.14,.48,7.44,1,6)
      top('roof',s*2.9,.012,13.7,4.08,14.4,1,4,14)
      for(let j=0;j<13;j++){
        const d=13.85+j
        for(const lane of [1.01,4.8]){
          top(light,s*lane,.032,d,.056,.82)
          top('caution',s*(lane+.16),.03,d,.22,.93,1,1,3)
        }
        if(j%2===0){
          box('steel',s*4.97,0,d,.12,1.15,.12)
          front(light,s*4.97,.94,d-.01,.16,.13)
          if(j>=4 && j<10)box('steel',s*.94,-.03,d,.082,.86,.081)
        }
      }
      quad('metal',s*4.97,.86,13.81,0,13,.1,0,1,14)
      quad(light,s*4.93,.89,13.81,0,13,.035,0,1)
      quad('metal',s*.94,.8,17.42,0,6.6,.083,0,.98,7)
      for(let j=0;j<3;j++){
        const d=17.42+j*3.08
        const base=2.19+(j===1?.96:0)
        box('steel',s*(base+1.88),0,d,.33,3.9,.37,1,1,4)
        front(light,s*(base+1.88),.12,d-.015,.09,3.53)
        box('steel',s*base,3.48,d,4.1,.42,.46,1,4)
        front(light,s*base,3.51,d-.03,4.1,.058)
        top(light,s*base,3.45,d,3.74,.34)
        if(j===0){
          box('black',s*base,2.77,d-.045,3.57,.79,.43)
          front(s<0?'armory':'bounty',s*base,2.84,d-.071,3.44,.63)
          front('led',s*base,3.65,d-.035,2.08,.15,1,6)
        }
      }
      if(indoor){
        quad('brick',s*6.2,-4,13.22,0,16.1,14,0,.78,13,12)
        for(let i=0;i<5;i++){
          const d=14.32+2.86*i
          box('metal',s*5.58,-3.9,d,1,11,1.8,.89,1,6)
          quad('vent',s*5.06,1.25,d+.11,0,1.58,2,0,1)
          quad('gold',s*5.04,3.38,d+.1,0,1.6,.08,0,1)
          box('steel',0,7.52,d,12,.54,.66,1,9)
          top('led',0,7.5,d,9,.25,1,24)
        }
      }else{
        box(area===0?'office':'ice',s*8.6,-6,16.3,4.4,5.5,4.7,.93,1,1)
        for(let j=0;j<3;j++){
          box('frost',s*5.85,-3,14+j*6,1.47,3.24,2.12)
          box('snow',s*5.85,.22,14+j*6,1.58,.16,2.18)
          box('gift',s*5.85,.38,14.12+j*6,1.05,1.07,1.11)
        }
      }
      top(light,s*2.91,.039,18.3,.048,5.7)
    }
    box(surface,0,-3.91,18.46,1.52,9.78,4.38,.94,2,9)
    box('steel',0,.52,18.37,1.68,3.26,4.54,.99,1,3)
    front('panel',0,1.12,18.34,1.23,1.92)
    for(const s of [-1,1]){
      front(s<0?'blue':'gold',s*.7,.6,18.34,.073,3.08)
      quad(s<0?'armory':'bounty',s*.86,1.17,18.63,0,3.97,.94,0,1.12)
      quad('caution',s*.87,.87,18.42,0,4.31,.24,0,1,9)
    }
    if(outside)box('snow',0,5.83,18.36,1.79,.22,4.62)
  }
  if(area===2)roof()
  else if(area===1)workshop()
  else street()
  for(let leg=0;leg<last;leg++)passage(leg)
  if(last===2)crossing()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  geo.setAttribute('tileRect',new T.Float32BufferAttribute(maps,4))
  geo.setAttribute('sector',new T.Float32BufferAttribute(lights,1))
  geo.setIndex(faces)
  geo.computeBoundingSphere()
  return geo
}
