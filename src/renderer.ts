import {FlightRenderer} from './flight-renderer'
import * as T from 'three/webgpu'
import {attribute, clamp, color, float, floor, fract, max, mix, positionView, step, texture, uniform, uv, vec2, vec3} from 'three/tsl'
import type { Game } from './game'
import { armX, armY } from './combat'
import { EYE, FOCAL, span, waveProps, originAt, crossingSpan } from './stage'
import { bake } from './textures'
import { atlasWidth } from './atlas'
import { city } from './city'
import { props, roles, spriteSheet } from './sprites'

function shade(flash:ReturnType<typeof intensity>, lighting:ReturnType<typeof sectorLight>) {
  const d=positionView.z.negate()
  const pulse=flash.mul(clamp(float(1).sub(d.mul(.05)),0,1))
  const brightness=lighting.sub(clamp(d.mul(.018),0,.64)).add(pulse)
  return floor(clamp(brightness,.12,1.35).mul(32)).div(32)
}
function sectorLight(){ return attribute('sector','float') }
function intensity(){ return uniform(0) }

function makeWorld(tex:T.Texture,flash:ReturnType<typeof intensity>,dark:ReturnType<typeof intensity>){
  const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  const rect=attribute('tileRect','vec4')
  const sampled=texture(tex,rect.xy.add(fract(uv()).mul(rect.zw)))
  const strength=shade(flash,sectorLight()).mul(float(1).sub(dark))
  const lit=mix(color(0x0b091c),sampled.rgb.mul(strength),clamp(strength.add(.16),0,1))
  mat.colorNode=mix(lit,sampled.rgb.mul(1.16),step(.5,sampled.a))
  return mat
}

// The skyline uses the same atlas as the streets. A distant plane slides
// with the rail so the city stays distant while nearby buildings pass by.
function horizon(atlas:T.Texture){
  const mat=new T.MeshBasicNodeMaterial({depthWrite:false})
  mat.colorNode=texture(atlas,vec2(uv().x.mul(.998).add(.001),float(.749).sub(uv().y.mul(.498)))).rgb
  const mesh=new T.Mesh(new T.PlaneGeometry(144,72),mat)
  mesh.renderOrder=-2
  return mesh
}

const count=96
class SpriteBatch {
  private origin=0
  sheet=new T.CanvasTexture(spriteSheet())
  data=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  fx=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  obj=new T.Object3D()
  mesh:T.InstancedMesh
  constructor(flash:ReturnType<typeof intensity>){
    this.sheet.colorSpace=T.SRGBColorSpace
    this.sheet.minFilter=this.sheet.magFilter=T.NearestFilter
    this.sheet.generateMipmaps=false
    const mat=new T.MeshBasicNodeMaterial({transparent:true,alphaTest:.1,side:T.DoubleSide,forceSinglePass:true})
    const frames=attribute('frameData','vec4')
    const effects=attribute('spriteFx','vec4')
    const u=mix(uv().x,float(1).sub(uv().x),step(frames.y,0))
    const standard=vec2(frames.x.add(u).div(8),float(13).sub(frames.z).add(uv().y).div(14))
    const bossUV=vec2(fract(frames.x.div(4)).add(u.div(4)),float(1).sub(floor(frames.x.div(4))).add(uv().y).div(7))
    const isBoss=step(13.5,frames.z)
    const sample=texture(this.sheet,mix(standard,bossUV,isBoss))
    const depth=positionView.z.negate()
    const strength=floor(clamp(effects.z.sub(depth.mul(.018)).add(flash),.35,1.3).mul(32)).div(32)
    const lit=sample.rgb.mul(strength)
    const alarm=vec3(max(lit.r,.8),lit.g.mul(.4),lit.b.mul(.32))
    const glint=step(.9,fract(uv().x.mul(3).add(uv().y.mul(4))))
    const ice=vec3(.09,.52,.84).mul(lit.r.add(lit.g).add(lit.b).add(.24)).add(glint.mul(.19))
    const normal=mix(lit,alarm,effects.y.mul(.56))
    mat.colorNode=mix(mix(normal,ice,effects.w),vec3(1.4,1.4,1.4),effects.x)
    mat.opacityNode=sample.a.mul(frames.w)
    const geometry=new T.PlaneGeometry(1,1)
    geometry.translate(0,.5,0)
    geometry.setAttribute('frameData',this.data)
    geometry.setAttribute('spriteFx',this.fx)
    this.mesh=new T.InstancedMesh(geometry,mat,count)
    this.mesh.frustumCulled=false
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  private draw(x:number,y:number,d:number,w:number,h:number,frame:number,row:number,flip=1,fade=1,hit=0,alarm=0,light=1.2,yaw=0,flat=false) {
    const i=this.mesh.count++
    this.obj.position.set(x,y,-d-this.origin)
    this.obj.rotation.set(flat?-Math.PI/2:0,yaw,0)
    this.obj.scale.set(w,h,1)
    this.obj.updateMatrix()
    this.mesh.setMatrixAt(i,this.obj.matrix)
    this.data.setXYZW(i,frame,flip,row,fade)
    this.fx.setXYZW(i,hit,alarm,light,0)
  }
  private landmark(frame:number,x:number,y:number,d:number,w:number,h:number,flip=1,light=1.28){
    this.draw(x,y,d,w,h,frame%8,8+Math.floor(frame/8),flip,1,0,0,light)
  }
  sync(game:Game,cam:T.Camera){
    this.mesh.count=0
    for(let leg=game.leg;leg<game.level.waves.length;leg++){
      this.origin=originAt(leg)
      const side=(game.node+leg)%2?1:-1
      for(const s of [-1,1]){
        if(game.node===0)this.draw(s*2.33,.16,5.45,1.58,2.4,0,7)
        if(game.node===1||game.node===6)this.landmark(6,s*2.28,.19,5.74,1.61,2.35,-s)
        if(game.node===2||game.node===3)this.landmark(0,s*2.27,.12,5.8,1.24,2.6,-s)
        if(game.node===4)this.landmark(4,s*2.79,1.58,7.36,1.63,.88,-s)
        if(game.node===5)this.landmark(3,s*2.91,.05,7.48,2.09,2.01,-s,1.35+.15*Math.sin(game.tick*.137))
        if(game.node===7)this.landmark(6,s*2.53,.19,6.1,1.46,2.27,-s)
        this.draw(s*3.23,1.85,9.34,.72,.72,1,7)
        if(game.node<3||game.node>=6)this.draw(s*2.15,0,4.35,2.1,1.2,3,7)
        if(game.node>=6)this.draw(3.88*s,3.98,12.11,2.14,3.8,0,7)
      }
      if(game.node<3){
        if(game.node===0)this.draw(side*1.61,6.61,13.07,2.15,2.57,0,7)
        if(game.node===1)this.landmark(2,0,6.45,12.58,2.18,2.01)
        if(game.node===2)this.landmark(1,0,6.26,12.03,2.92,2.65)
        if(leg===game.level.waves.length-1)this.draw(0,1.65,9.62,7.88,1.1,2,7)
      }else if(game.node<6){
        if(game.node===3&&leg===0){
          const toyX=4.5-((game.tick/165)%9)
          this.landmark(5,toyX,6.51,12.76,1.19,1.1)
        }
        if(game.node===4)this.landmark(4,0,5.87,10.05,3,1.64)
        if(game.node===5)this.landmark(3,0,5.74,10.18,2.34,2.15)
        for(let j=0;j<7 && game.node===3;j++){
          const x=((j*1.72+game.tick*.008)%12.04)-6.02
          this.draw(x,6.39,11.24,1,1.14,6+j%2,7)
        }
        for(let i=0;leg===game.level.waves.length-1 && i<3;i++){
          this.draw((i-1)*3.02,4.52,14.48,2.08,2.08,5,7)
          this.obj.rotateZ(game.tick*(i%2?.005:-.005))
          this.obj.translateY(-1.04)
          this.obj.position.y+=1.04
          this.obj.updateMatrix()
          this.mesh.setMatrixAt(this.mesh.count-1,this.obj.matrix)
        }
       }else if(game.node===8)this.landmark(8,-1.62,4.01,11.32,2.55,2.38)
      else if(game.node===7)this.landmark(2,0,5.17,12.09,2.02,1.93)
      if(leg===1 && game.level.waves.length===3){
        if(game.node===2)this.landmark(1,0,4.23,18.3,2.38,2.19)
        if(game.node===5)this.landmark(3,0,.26,17.92,2.04,2.01)
        for(const s of [-1,1]){
          if(game.node>=6)this.landmark(6,s*5.61,.38,20.06,2.33,3.2,-s)
          else if(game.node===2)this.landmark(0,s*5.6,.38,19.28,1.35,2.73,-s)
          else if(game.node===4)this.landmark(4,s*4.44,2.12,19.36,1.94,1.02,-s)
        }
      }
      for(const p of leg===game.leg?game.props:waveProps(game.node,leg)){
        if("destroyed" in p && p.destroyed)continue
        if(p.kind==='drum'||p.kind==='hydrant')this.draw(p.x,.012,p.d-.25,p.width*1.65,.48,6,6,1,1,0,0,1,0,true)
        const width=p.kind==='drum'?p.width*1.51:p.kind==='hydrant'?p.width*1.24:p.width
        this.draw(p.x,p.y,p.d,width,p.height,props.indexOf(p.kind),6)
      }
    }
    this.origin=originAt(game.leg)
    const snowman=game.snowman
    if(snowman)this.landmark(7,snowman.x,snowman.y,snowman.d,1.1,1.32)
    for(const e of game.enemies){
      if(e.delay>0 || e.stateTime<=0)continue
      const k=e.scale
      const fade=e.frame===7?Math.max(0,e.stateTime/48):1
      // Only yaw around the up axis. The feet stay planted on high decks.
      const yaw=Math.atan2(cam.position.x-e.x,cam.position.z+this.origin+e.d)
      this.draw(e.x,e.y+.018,e.d-.35*k,1.4*k,.83*k,6,6,1,fade,0,0,1,0,true)
      this.draw(e.x,e.y,e.d,2*k,2*k,e.frame,e.kind==='boss'?14:roles.indexOf(e.kind),e.flip,fade,e.flash/8,+e.crisis,1.28,yaw)
      if(game.iced(e))this.fx.setW(this.mesh.count-1,.8)
      if(e.kind==='boss' && e.hp>0){
        for(let i=0;i<2;i++){
          if(e.launchers[i])this.draw(e.x+armX(i),e.y+armY-.49,e.d-.1,.94,1,5,6)
        }
      }
    }
    this.mesh.instanceMatrix.needsUpdate=this.data.needsUpdate=this.fx.needsUpdate=true
  }
}

const point=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const ease=(t:number)=>t*t*(3-2*t)
export class Renderer {
  private flightView?:FlightRenderer
  private gpu=new T.WebGPURenderer({alpha:false, antialias:false})
  private scene=new T.Scene()
  private camera=new T.PerspectiveCamera(71,9/16,.08,110)
  private flash=intensity()
  private dark=intensity()
  private sprites=new SpriteBatch(this.flash)
  private world?:T.Mesh
  private node=-1
  private atlas=new T.DataTexture(new Uint8Array(atlasWidth*atlasWidth*4),atlasWidth,atlasWidth)
  private sky=horizon(this.atlas)
  private path=new T.CatmullRomCurve3()
  private look=new T.CatmullRomCurve3()
  private width=0
  private height=0
  private ratio=1
  private cap=1
  private slow=0
  private fast=0
  private material=makeWorld(this.atlas,this.flash,this.dark)
  async init(parent:HTMLElement,game:Game){
    this.atlas.colorSpace=T.SRGBColorSpace
    this.atlas.magFilter=T.NearestFilter
    this.atlas.minFilter=T.NearestMipmapLinearFilter
    this.atlas.generateMipmaps=true
    this.atlas.anisotropy=4
    this.scene.background=new T.Color(0x0c0e2b)
    this.scene.add(this.sky,this.sprites.mesh)
    await this.gpu.init()
    const canvas=this.gpu.domElement
    canvas.dataset.renderer=this.gpu.coordinateSystem===T.WebGPUCoordinateSystem?'WebGPU':'WebGL2'
    parent.replaceChildren(canvas)
    this.size(parent.clientWidth,parent.clientHeight)
    this.enter(game)
    await this.gpu.compileAsync(this.scene,this.camera)
    this.render(game,0,false)
  }
  private enter(game:Game){
    this.node=game.node
    this.atlas.image.data=bake(game.level,this.node)
    this.atlas.needsUpdate=true
    if(this.world){
      this.scene.remove(this.world)
      this.world.geometry.dispose()
    }
    this.world=new T.Mesh(city(this.node),this.material)
    this.scene.add(this.world)
    const s=this.node%2 ? -1 : 1
    const high=this.node%3===2
    this.path.points=[
      point(s*1.6,high?4.6:1.04,6),
      point(s*.34,high?3.3:1.37,3.8),
      point(-s*.45,1.88,1.65),
      point(0,EYE,0)
    ]
    this.look.points=[point(-s*1.6,3,-7),point(s*.8,3.8,-9),point(0,2.4,-9),point(0,EYE,-10)]
    if(this.node===0||this.node===6){
      const offset=this.node?1:-1
      this.path.points=[
        point(offset*2.7,10.8,8.4), point(offset*1.95,8.2,6.45),
        point(offset*.38,4.2,4.3),point(-offset*.39,1.96,2.1),point(0,EYE,0)
      ]
      this.look.points=[
        point(-offset*1.1,13,-13),point(0,9.3,-17),point(0,4.08,-11),
        point(offset*.32,2.62,-9),point(0,EYE,-10)
      ]
    }
    this.sprites.sync(game,this.camera)
  }
  size(w:number,h:number){
    this.width=w;this.height=h
    this.camera.aspect=w/h
    this.camera.fov=360/Math.PI*Math.atan(h/(2*w*FOCAL))
    this.camera.updateProjectionMatrix()
    this.cap=Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.75:2,780/w)
    this.setRatio(this.cap)
  }
  private setRatio(value:number){
    this.ratio=value
    this.gpu.setSize(Math.round(this.width*value),Math.round(this.height*value),false)
    this.fast=this.slow=0
  }
  adapt(ms:number){
    this.slow=ms>18?this.slow+1:Math.max(0,this.slow-2)
    this.fast=ms<17.5?this.fast+1:0
    if(this.slow>24 && this.ratio>.65)this.setRatio(Math.max(.65,this.ratio*.8))
    if(this.fast>210 && this.ratio<this.cap)this.setRatio(Math.min(this.cap,this.ratio*1.14))
  }
  private strafe=0
  private lastStep=0
  private walk(game:Game,reduced:boolean,direction:number){
    // Ease only the ends so we travel at an even pace under the gantry.
    const t=game.walk
    const ramp=(x:number)=>ease(Math.max(0,Math.min(1,x)))
    const speed=ramp(t*6)*ramp((1-t)*6)
    const d=(game.crossing?crossingSpan:span)*(t-Math.sin(t*2*Math.PI)*.65/(2*Math.PI))
    const deck=.64*(ramp((d-6.28)/1.69)-ramp((d-12.14)/1.7))
    const stride=game.elapsed*Math.PI/36
    const swing=reduced?0:speed
    const side=(game.leg+game.node)%2?1:-1
    const x=(.056*Math.sin(stride)-side*.26*Math.sin(t*2*Math.PI))*swing
    // The entrance and exit fit through the same narrow arch. Follow the
    // selected bridge between them and look a little way around its bend.
    const lane=(z:number)=>3.35*game.route*ramp((z-12)/6.7)*ramp((28.9-z)/6.6)
    const shift=game.crossing?lane(d):0
    const heading=game.crossing&&!reduced?-Math.atan((lane(d+2.6)-shift)/5):0
    const y=EYE+deck+.039*Math.cos(stride*2)*swing
    // Keep both ends centred on the rail, and brake before the next fight.
    const delta=Math.max(0,game.elapsed-this.lastStep)
    this.lastStep=game.elapsed
    this.strafe+=(direction-this.strafe)*(1-Math.exp(-delta/15))
    const offset=game.giftRun?this.strafe*speed*.67:0
    this.camera.position.set(x+shift+offset,y,-originAt(game.leg)-d)
    this.camera.rotation.set(
      (.085*Math.sin(2*Math.PI*t)-.08*Math.sin(4*Math.PI*t))*swing,
      heading+(reduced?0:offset*.058)+(.085*side*Math.cos(2*Math.PI*t)+.009*Math.sin(stride))*swing,
      .012*Math.sin(stride)*swing
    )
  }
  render(game:Game,pulse:number,reduced:boolean,direction=0){
    if(game.phase==='clear' && game.node<8){
      this.flightView??=new FlightRenderer(this.sprites.sheet)
      this.flightView.prepare(game.node+1,this.gpu)
    }
    if(game.flight){
      this.flightView??=new FlightRenderer(this.sprites.sheet)
      return this.flightView.render(this.gpu,game,this.height/this.width,reduced)
    }
    if(!game.giftRun)this.strafe=this.lastStep=0
    if(game.node!==this.node)this.enter(game)
    const cam=this.camera
    if(game.phase==='transit' && !reduced){
      const t=ease(game.elapsed/game.transitTime)
      cam.position.copy(this.path.getPoint(t))
      cam.position.y+=Math.sin(t*23)*.04
      cam.lookAt(this.look.getPoint(t))
    }else if(game.phase==='advance'){
      this.walk(game,reduced,direction)
    }else{
      cam.position.set(0,EYE-game.cover*.65,game.cover*.25-originAt(game.leg))
      cam.rotation.set(0,0,game.roll)
    }
    const x=[0,-38,18,0,0,0,27,6,40][game.node]
    this.sky.position.set(x,game.node<6?14:8,cam.position.z-72)
    this.flash.value=pulse
    this.dark.value=game.props.some(p=>p.kind==='lamp'&&p.destroyed)?.26*(1-game.walk):0
    this.sprites.sync(game,cam)
    this.gpu.render(this.scene,this.camera)
  }
}
