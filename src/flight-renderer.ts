import * as T from 'three/webgpu'
import type {Game} from './game'
import {airFocal,flightTicks} from './flight'
import {FlightCity,lane,elevation,distance} from './flight-city'
import {Convoy} from './sleigh'
import {horizon} from './art'

export class FlightRenderer {
  private scene=new T.Scene()
  private city=new FlightCity()
  private camera=new T.PerspectiveCamera(60,1,.025,310)
  private ratio=0
  private skyMap=new T.Texture(horizon)
  private sky=new T.Mesh(new T.PlaneGeometry(880,440),new T.MeshBasicMaterial({map:this.skyMap,depthWrite:false,fog:false}))
  private team:Convoy
  private leg=-1
  private building?:Generator<void>
  constructor(sheet:T.CanvasTexture){
    this.team=new Convoy(sheet)
    // Keep pilots in the near field of the chase camera. The rig shares the
    // world's perspective but will never clip through a gantry on a low pass.
    this.team.scale.setScalar(.068)
    this.skyMap.needsUpdate=true
    this.skyMap.colorSpace=T.SRGBColorSpace
    this.skyMap.repeat.set(.999,.494)
    this.sky.renderOrder=-5
    this.camera.add(this.team,this.sky)
    this.scene.add(this.camera,this.city)
    this.scene.background=new T.Color(0x040927)
    this.scene.fog=new T.FogExp2(0x38376c,.0094)
  }
  // Split city generation across the clear animation. A direct practice
  // launch can also complete the generator synchronously on the first frame.
  prepare(n:number,gpu?:T.WebGPURenderer){
    if(this.leg!==n){
      this.leg=n
      this.skyMap.offset.set(0,n>=6?.003:.503)
      this.building=this.city.build(n)
    }
    if(this.building?.next().done){
      this.building=undefined
      if(gpu){
        this.city.update(0)
        void gpu.compileAsync(this.scene,this.camera).catch(()=>{/* Render compiles on demand. */})
      }
    }
  }
  render(gpu:T.WebGPURenderer,game:Game,ratio:number,reduced:boolean){
    const t=game.elapsed,n=game.node
    do{this.prepare(n)}while(this.building)
    const cam=this.camera
    if(this.ratio!==ratio){
      this.ratio=ratio
      cam.aspect=1/ratio
      cam.fov=360/Math.PI*Math.atan(ratio/(2*airFocal))
      cam.updateProjectionMatrix()
    }
    const d=distance*t/flightTicks
    this.city.update(d)
    const x=lane(d,n),y=elevation(d,n)
    const turn=(lane(d+14,n)-x)/14
    const bank=reduced?0:T.MathUtils.clamp((lane(d+19,n)+lane(d-19,n)-2*x)*.027,-.17,.17)
    const pitch=(elevation(d+19,n)-y)/19
    const landing=Math.max(0,Math.min(1,(t-3280)/260))
    cam.position.set(x,y,-d)
    cam.rotation.set(-.178+pitch*(reduced?.11:.26)+.23*landing,-Math.atan(turn),bank,'YXZ')
    this.sky.position.set(-turn*68+([0,105,-32,-178,6,-160,80,33,56][n]),37-cam.rotation.x*171,-220)
    this.sky.rotation.z=-bank*.85
    this.team.pose(game.flight!,t,ratio,bank,reduced,landing)
    gpu.render(this.scene,cam)
    return this.team.sockets(cam)
  }
}
