import * as T from 'three/webgpu'
import type {Flight} from './flight'
import {airFocal,flyingPose} from './flight'

// Small, rigid parts share a single baked mesh. Paint a cool rim from the
// sky and warm light from below, with a tighter specular lobe on brass.
const red=0xe41228,velvet=0x8c0922,white=0xfff6df,gold=0xffad25,black=0x21172c
const sample=new T.Color(),v=new T.Vector3(),normal=new T.Vector3()
const base=new T.BoxGeometry()
const orb=new T.SphereGeometry(1,16,10)
class Model {
  pos:number[]=[]
  rgb:number[]=[]
  indices:number[]=[]
  part(geometry:T.BufferGeometry,col:number,x:number,y:number,z:number,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    const first=this.pos.length/3
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))
    m.scale(v.set(w,h,d)).setPosition(x,y,z)
    const n=new T.Matrix3().getNormalMatrix(m)
    const {position,normal:ns}=geometry.attributes
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(m)
      this.pos.push(v.x,v.y,v.z)
      normal.fromBufferAttribute(ns,i).applyNormalMatrix(n)
      const {x:a,y:b,z:c}=normal
      const light=.5+Math.max(0,-.52*a+.68*b+.45*c)*.87
      const rim=Math.max(0,.64*a+.37*b-.62*c)**3
      const spec=Math.max(0,-.46*a+.62*b+.635*c)**24*(col===gold?1.4:.17)
      sample.setHex(col)
      this.rgb.push(sample.r*light+rim*.16+spec,sample.g*light+rim*.42+spec,sample.b*light+rim*.85+spec)
    }
    const idx=geometry.index
    if(idx)for(let i=0;i<idx.count;i++)this.indices.push(idx.getX(i)+first)
    else for(let i=0;i<position.count;i++)this.indices.push(i+first)
  }
  box(c:number,x:number,y:number,z:number,w:number,h:number,l:number,rx=0,ry=0,rz=0){
    this.part(base,c,x,y,z,w,h,l,rx,ry,rz)
  }
  ball(c:number,x:number,y:number,z:number,w:number,h=w,l=w){
    this.part(orb,c,x,y,z,w,h,l)
  }
  tube(c:number,r:number,points:number[][]){
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
    this.part(new T.TubeGeometry(curve,Math.max(10,points.length*3),r,8,false),c,0,0,0)
  }
  mesh(){
    const geo=new T.BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}))
  }
}

function sleigh(){
  const m=new Model()
  m.box(velvet,0,.16,.12,1.44,.47,2.24)
  m.box(gold,0,-.1,.12,1.52,.092,2.34)
  m.box(red,0,.2,1.24,1.6,.56,.11)
  m.box(gold,0,.5,1.25,1.7,.065,.16)
  m.box(gold,0,.2,1.31,.27,.27,.06,0,0,.785)
  m.ball(0x20fbec,0,.2,1.355,.092,.092,.06)
  for(let i=0;i<9;i++){
    const x=(i-4)*.173
    m.ball(i%2?gold:white,x,.498,1.323,.04)
  }
  for(const s of [-1,1]){
    const x=s*.79
    m.tube(gold,.05,[[x,.17,-1.47],[x,.3,-1.65],[x,.18,-1.83],[x,-.21,-1.65],[x,-.4,-1.08],[x,-.4,.76],[x,-.45,1.62]])
    for(const z of [-.67,.66])m.box(gold,x,-.21,z,.077,.42,.1,.36)
    const rail=[[x,.51,1.28],[x,.63,.95],[x,.49,.25],[x,.36,-.46],[x,.54,-1],[x,.75,-1.3]]
    m.tube(gold,.058,rail)
    m.box(red,x,.14,.08,.105,.52,2.47)
    m.box(red,x,.36,.78,.105,.33,.92)
    for(let j=0;j<4;j++)m.ball(gold,s*(.31+j*.115),.19,1.298,.036)
    // Twin cannon housings, barrel bands and blue exhaust ports.
    const gun=s*1.01
    m.box(gold,x,.23,-.76,.49,.12,.51)
    for(const [z,r,l,c] of [[-.99,.151,1.1,black],[-.65,.17,.35,0x772432],[-1.42,.163,.08,gold],[-.46,.165,.085,gold],[-1.76,.106,.5,0x354966],[-1.97,.124,.08,gold]]){
      m.part(new T.CylinderGeometry(r,r,l,12),c,gun,.41,z,1,1,1,Math.PI/2)
    }
    m.ball(gold,x,.04,1.19,.25,.25,.35)
    m.ball(black,x,.04,1.39,.214,.214,.18)
    m.ball(0x31caff,x,.04,1.48,.168,.168,.14)
    m.ball(0xdeffff,x,.04,1.55,.105,.105,.105)
    m.ball(gold,s*.36,.51,-.63,.092)
  }
  // Gift boxes behind the seat.
  for(const [x,z,r,h,c] of [[-.51,.77,.23,.54,0x15886b],[.43,.88,.26,.45,0x344dd6],[0,1.01,.22,.33,0xea3137],[.01,.62,.22,.68,0x0f7d8f]]){
    const y=.42+h*.5
    m.box(c,x,y,z,2*r,h,2*r)
    m.box(gold,x,y,z,.075,h+.022,2*r+.012)
    m.box(gold,x,y,z,2*r+.012,h+.016,.066)
    for(const s of [-1,1])m.ball(gold,x+.06*s,y+h*.5+.03,z,.072,.054,.041)
  }
  return m.mesh()
}

function claus(){
  const m=new Model()
  m.ball(red,0,.87,-.25,.515,.568,.416)
  m.ball(black,0,.726,-.25,.538,.13,.433)
  m.box(gold,0,.75,.19,.19,.118,.035)
  for(const s of [-1,1]){
    m.tube(red,.162,[[s*.34,1.15,-.3],[s*.549,.885,-.36],[s*.413,.85,-.726]])
    m.ball(white,s*.45,.86,-.677,.17,.163,.12)
    m.ball(black,s*.39,.86,-.82,.15)
    m.ball(0xdf9269,s*.319,1.55,-.39,.1,.13,.104)
  }
  m.ball(0xffaf79,0,1.54,-.38,.36,.39,.336)
  // Scalloped lambswool collar and windblown silver hair.
  for(let i=0;i<16;i++){
    const a=2*Math.PI*i/16
    m.ball(white,.38*Math.cos(a),1.266+.04*Math.cos(3*a),-.28+.353*Math.sin(a),.145,.132,.131)
    m.ball(i%3?0xffead9:0xe9e5e3,.321*Math.cos(a),1.495+.055*Math.sin(i),-.346+.35*Math.sin(a),.126,.20,.124)
  }
  m.ball(red,0,1.85,-.32,.414,.388,.387)
  m.tube(red,.156,[[0,2.067,-.31],[.114,2.34,-.24],[.408,2.372,-.118],[.583,2.14,.074]])
  m.ball(red,.12,2.209,-.26,.237,.235,.252)
  m.ball(red,.078,2.04,-.29,.3,.274,.305)
  for(let i=0;i<22;i++){
    const t=i*Math.PI/11
    m.ball(white,.385*Math.cos(t),1.754-.06*Math.sin(t),-.31+.375*Math.sin(t),.1,.113,.1)
  }
  m.ball(white,.612,2.04,.132,.178)
  return m.mesh()
}

function jet(){
  const m=new Model()
  for(const s of [-1,1]){
    m.box(red,s*.74,-.55,0,.94,.13,.65,0,-s*.21,s*.17)
    m.box(gold,s*1.12,-.36,-.04,.105,.38,.57,0,0,-s*.33)
    m.ball(black,s*.72,-.56,.31,.217,.217,.24)
    m.ball(gold,s*.72,-.56,.42,.18,.18,.15)
    m.ball(0xfffaba,s*.72,-.56,.5,.13,.13,.11)
  }
  m.ball(red,0,-.68,0,.57,.284,.81)
  m.ball(gold,0,-.655,.51,.29,.16,.382)
  m.box(black,0,-.67,.88,.29,.057,.032)
  for(const s of [-1,1]){
    m.box(gold,s*.415,-.61,.35,.08,.28,.18)
    m.box(white,s*.72,-.56,.54,.24,.048,.22)
  }
  return m.mesh()
}

export class Convoy extends T.Group {
  private sled=new T.Group()
  private driver=claus()
  private scarf:T.Mesh[]=[]
  private enemies:T.Group[]=[]
  private outfits:T.MeshBasicMaterial[]=[]
  constructor(sheet:T.CanvasTexture){
    super()
    this.sled.add(sleigh(),this.driver)
    this.add(this.sled)
    for(let i=0;i<9;i++){
      const mat=new T.MeshBasicMaterial({color:i%3===2?0xffbd30:0xc71327,fog:false})
      const link=new T.Mesh(new T.BoxGeometry(.136,.04,.192),mat)
      this.scarf.push(link);this.sled.add(link)
    }
    const skiff=jet()
    const plane=new T.PlaneGeometry(1.74,1.74)
    for(const row of [0,2]){
      const tex=sheet.clone()
      tex.repeat.set(.124,.071)
      tex.offset.set(.3754,(13-row)/14)
      this.outfits.push(new T.MeshBasicMaterial({map:tex,alphaTest:.47,fog:false}))
    }
    for(let i=0;i<4;i++){
      const group=new T.Group()
      const pilot=new T.Mesh(plane,this.outfits[0])
      pilot.position.set(0,.136,.04)
      group.add(pilot,skiff.clone())
      this.add(group);this.enemies.push(group)
    }
  }
  pose(f:Flight,t:number,ratio:number,bank:number,reduced:boolean,landing:number){
    const bob=reduced?0:Math.sin(t*.036)
    const z=6.9
    const scale=Math.min(1,ratio*.54)*(1-landing*.23)
    this.sled.position.set(-bank*4,-z*ratio*.224/airFocal-.83*scale+.04*bob+landing*.25,-z)
    this.sled.scale.setScalar(scale)
    this.sled.rotation.set(.218-Math.atan(ratio*.244)+.016*bob,bank*1.21+.094*Math.sin(t*.012),-bank*.93)
    this.driver.rotation.z=bank*.52
    this.driver.rotation.y=-f.aim.u*.48
    for(let i=0;i<9;i++){
      const link=this.scarf[i]
      link.position.set(-.35-.055*i+.034*Math.sin(t*.082-i*.5),1.36+.043*i+.092*Math.cos(i*.86-t*.12),-.02+i*.151)
      link.rotation.set(.38*Math.sin(i*.86-t*.12)-.22,-.35,.17)
    }
    let n=0
    for(const elf of f.raiders){
      const p=flyingPose(elf,t)
      if(!p)continue
      const model=this.enemies[n++]
      model.visible=true
      model.position.set(p.u*p.depth/airFocal,-p.v*p.depth/airFocal,-p.depth)
      model.scale.setScalar(elf.armor?1.185:1)
      model.rotation.z=(reduced?0:Math.sin(p.p*6+elf.id)*.15)+(t-elf.hit<11?.23:0)
      ;(model.children[0] as T.Mesh).material=this.outfits[+elf.armor]
    }
    for(;n<this.enemies.length;n++)this.enemies[n].visible=false
  }
  sockets(camera:T.Camera){
    return [-1,1].map(s=>({
      gun:this.sled.localToWorld(new T.Vector3(s*1.01,.41,-2)).project(camera),
      jet:this.sled.localToWorld(new T.Vector3(s*.79,.04,1.64)).project(camera)
    }))
  }
}
