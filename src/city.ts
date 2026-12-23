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
  front('city',0,-15,47,114,65,1)
  for(let n=0;n<11;n++){
    const x=(n-5)*4.4+random()*1.7
    const d=23+random()*10
    const h=7+random()*8+Math.abs(x)*.24
    box(n%3===0?'tower':'office',x,0,d,3+random()*1.8,h,3,1.08,1,2)
    box('metal',x,h,d+.25,2.4,.48,1,.85)
    box('snow',x,h,d-.05,4,.09,3)
    if(n%2===0){
      box('black',x,h,d+.8,.08,2,1)
      front('pink',x,h+1.9,d+.5,.11,.14)
    }
  }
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
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  geo.setAttribute('tileRect',new T.Float32BufferAttribute(maps,4))
  geo.setAttribute('sector',new T.Float32BufferAttribute(lights,1))
  geo.setIndex(faces)
  geo.computeBoundingSphere()
  return geo
}
