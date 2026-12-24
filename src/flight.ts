// The combat clock, aiming and replay verifier all use width-normalized
// screen coordinates. Z is the depth of the jet in the chase camera.
export const flightTicks=3600
export const approach=3300
export const airFocal=.94
export const flightRate=17
export const routeNames=['','Candy Cane Row','Market Lights','Factory Express','Chimney Lane','Cinder Run','Polar Pass','Midnight Mile','Horn Alley']
export type Raider={id:number,spawn:number,duration:number,side:number,armor:boolean,hp:number,hit:number}
export function flyingPose(elf:Raider,tick:number){
  const age=tick-elf.spawn
  if(tick>=approach || age<0 || age>=elf.duration || !elf.hp)return
  const p=age/elf.duration
  const phase=elf.id*2.39
  const u=elf.side*(.227+.12*Math.sin(p*5+phase)+.28*Math.max(0,1-p*6)+.30*p**8)
  const v=-.14+.145*Math.cos(p*4.8+phase*.7)+.085*p**4
  const depth=14-5.8*p-3.1*p**6
  const size=airFocal*(elf.armor?2.54:2.16)/depth
  return {u,v,size,depth,p,age}
}
export class Flight {
  readonly raiders:Raider[]=[]
  readonly goal:number
  kills=0
  streak=0
  points=0
  shot=-100
  aim={u:0,v:0}
  skipped=false
  private escaped=0
  constructor(destination:number){
    const count=16+destination
    this.goal=Math.ceil(count*.6)
    for(let i=0;i<count;i++){
      const armor=(i+1)%(destination>=5?4:5)===0
      this.raiders.push({
        id:i+destination*5,spawn:180+Math.round(i*2780/(count-1)),
        duration:375-destination*9,side:(i+destination)%2?1:-1,
        armor,hp:armor?2:1,hit:-99
      })
    }
  }
  advance(tick:number){
    if(this.skipped)return
    const next=this.raiders[this.escaped]
    if(next && tick>=next.spawn+next.duration){
      if(next.hp)this.streak=0
      this.escaped++
    }
  }
  target(tick:number,u:number,v:number,touch:boolean){
    let best:Raider|undefined
    let dist=Infinity
    for(const elf of this.raiders){
      const p=flyingPose(elf,tick)
      if(!p)continue
      const d=Math.hypot(u-p.u,(v-p.v)*.84)
      if(d<dist && d<p.size*.445+(touch?.047:.024)){
        dist=d
        best=elf
      }
    }
    return best
  }
}
