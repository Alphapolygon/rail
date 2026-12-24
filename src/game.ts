import {Flight,approach,flightRate,flightTicks} from './flight'
import {capacities, EYE, FOCAL, guns, hp, lanes, points, stage, waveProps, walkTicks, crossingTicks, lockTick, routeEnemies, rushes, type Spawn} from './stage'
import {armX, armY, distance, headY, project, resolve, type Aim, type Body, type Enemy, type Grenade, type Pickup, type Prop} from './combat'
import {taggedGift} from './gifts'
import type {Quip} from './quips'

export const HZ=120
export const version=7
export const freezeTime=216
export const frostCost=9
export const maxTicks=HZ*570
export type Phase='flight'|'transit'|'advance'|'combat'|'clear'|'over'|'victory'
export const enum Action { Fire, Tap, Aim, Release, Cover, Rise, Gun, Route, Frost, Land }
export type Input = [number,Action,...number[]]
export type Cue='frost'|'charged'|'thaw'|'crumble'|'parry'|'swipe'|'parcel'|'guard'|'save'|'foot'|'alarm'|'bang'|'blast'|'gun'|'pellet'|'empty'|'reload'|'ready'|'kill'|'hit'|'enemy'|'crack'|'blocked'|'pickup'|'clear'|'action'|'fall'|'impact'|'water'|'glass'|'throw'|'ouch'|'low'|'win'|'lose'|'explode'|'counter'
export type Effect = {
  cue:Cue
  at?:Body
  label?:string
  quip?:Quip
  aim?:Aim
}

const lifeTicks=HZ*15
const pose=(e:Enemy,frame:number,time:number)=>{
  e.frame=frame
  e.stateTime=time
}

export class Game {
  tick=0
  phase:Phase='transit'
  elapsed=0
  node=0
  wave=0
  remaining=HZ*40
  lives=3
  score=0
  combo=0
  comboTime=0
  flight?:Flight
  airKills=0
  airScore=0
  kills=0
  heads=0
  shots=0
  hits=0
  counters=0
  parries=0
  frost=frostCost
  frozen=0
  get canFreeze(){return this.phase==='combat' && this.frost===frostCost && !this.frozen && this.enemies.some(e=>e.hp>0)}
  private coverTick=-999
  private unhurt=true
  private found=false
  get stars(){return 1+(this.found?2:0)+(this.unhurt?4:0)}
  snowmen=0
  snowman?:Body
  route=0
  bounties=0
  gifts=0
  giftMask=0
  shield=false
  perfectRuns=0
  private nextGiftShot=0
  hurt=0
  gun=0
  ammo=[9,0,0,0]
  cover=0
  duck=false
  private velocity=0
  private loading=0
  private cooldown=0
  private aim:Aim|null=null
  private gap=0
  private lastWarning=-999
  private bossPhase=0
  private nextEnemy=0
  private lastEmpty=-999
  enemies:Enemy[]=[]
  props:Prop[]=[]
  grenades:Grenade[]=[]
  pickups:Pickup[]=[]
  inputs:Input[]=[]

  constructor(private emit:(event:Effect)=>void=()=>{},private readonly rules=version,readonly practice?:number) {
    if(practice!==undefined)this.node=practice
    this.prepare()
  }
  get level(){return stage[this.node]}
  get leg(){return Math.min(this.wave,this.level.waves.length-1)}
  get crossing(){return this.rules>=4 && this.phase==='advance' && this.wave===1}
  get choosing(){return this.crossing && !this.route && this.elapsed>=18 && this.elapsed<lockTick}
  get walkTime(){return this.crossing?crossingTicks:walkTicks}
  get walk(){return this.phase==='advance'?this.elapsed/this.walkTime:0}
  get giftRun(){return this.rules>=3 && this.phase==='advance' && this.wave===0}
  get transitTime(){
    if(this.rules>=3 && (this.node===0 || this.node===6))return 320
    return this.node===0?215:this.node%3===0?250:190
  }
  get roll(){return this.cover*(this.node%2 ? -.075:.075)}
  get finished(){return this.phase==='over'||this.phase==='victory'}
  get protected(){return this.cover>.75}
  get reloading(){return this.loading>0}
  get reloadPhase(){return this.loading ? 1-this.loading/36 : 0}
  get accuracy(){return Math.round(this.hits*100/Math.max(1,this.shots))}
  get boss(){return this.enemies.find(e=>e.kind==='boss')}
  private prepare(){
    this.unhurt=true
    this.found=false
    this.props=waveProps(this.node,0).map(p=>({...p,destroyed:false}))
    this.snowman=undefined
    this.route=0
    this.wave=0
    this.gap=0
    this.enemies=[]
    this.pickups=[]
    this.grenades=[]
    this.ammo[0]=9
    this.aim=null
    this.loading=0
    this.cooldown=0
    this.duck=false
    this.cover=this.velocity=0
    this.transition('transit')
  }
  private transition(phase:Phase){
    this.phase=phase
    this.elapsed=0
  }
  private spawn([kind,lane,delay=0]:Spawn){
    const boss=kind==='boss'
    const slot=lanes[lane]
    const endX=slot.x
    const flip=endX>0?-1:endX<0?1:this.wave%2?1:-1
    const startX=endX-(boss?0:flip*(endX?1.65:2.6))
    this.enemies.push({
      ...slot,x:startX,y:boss?0:slot.y, d:boss?7.34:slot.d,
      kind, flip, hp:hp[kind], age:0, stateTime:boss?42:kind==='heavy'?115:80,
      startX,endX,frame:0,scale:boss?2:kind==='heavy'?1.17:kind==='cookie'?.87:1,
      delay:Math.round(delay*HZ), cycle:0,crisis:false,flash:0,burst:0,launchers:boss?[3,3]:[]
    })
  }
  private deploy(){
    const wave=this.level.waves[this.wave]
    wave.forEach(def=>this.spawn(def))
    if(this.rules>=4 && this.wave===0){
      const preferred=[8,6,8,8,8,7,7,7,8][this.node]
      const open=[preferred,6,8,7].find(lane=>!wave.some(([,n])=>n===lane))
      if(open!==undefined)this.snowman={...lanes[open],d:10.54}
    }
    if(this.route===1 && this.wave===2)routeEnemies(wave).forEach(def=>this.spawn(def))
    if(this.rules>=5 && rushes[this.node]?.includes(this.wave)){
      this.spawn(['cookie',1,.84])
    }
  }
  input(action:Action,...args:number[]){
    if(this.finished) return
    const command:Input=[this.tick,action,...args]
    if(this.apply(command)) this.inputs.push(command)
  }
  private choosePath(side:number){
    if(!this.choosing || this.route || (side!==-1 && side!==1))return false
    this.route=side
    this.emit({cue:'ready'})
    return true
  }
  private enterRoute(){
    const left=this.route===-1
    if(left){
      this.gun=3
      this.ammo[3]=Math.min(capacities[3]*2,this.ammo[3]+3)
      this.emit({cue:'pickup',label:'LAUNCHER +3',quip:'armory'})
    }else{
      this.emit({cue:'alarm',label:'BOUNTY LIVE',quip:'bounty'})
    }
  }
  private shootGift(aim:Aim){
    if(this.elapsed<12 || this.elapsed>=walkTicks-10 || this.tick<this.nextGiftShot)return false
    this.nextGiftShot=this.tick+14
    this.emit({cue:'bang',aim})
    const gift=taggedGift(this.node,this.elapsed,this.giftMask,aim)
    if(!gift)return true
    this.gifts++
    this.giftMask|=1<<gift.slot
    this.score+=500
    const perfect=this.giftMask===7
    if(perfect){
      this.perfectRuns++
      this.shield=true
      this.score+=1500
    }
    this.emit({cue:perfect?'guard':'parcel',aim:{u:gift.u,v:gift.v,touch:aim.touch},
      label:perfect?'PERFECT +2000':'+500',quip:perfect?'guard':undefined})
    return true
  }
  takeOff(){
    if(!this.node || this.phase!=='transit' || this.rules<7)return
    this.flight=new Flight(this.node)
    this.transition('flight')
  }
  private airInput(action:Action,x:number,y:number){
    const f=this.flight!
    if(action===Action.Land && this.elapsed>=240 && this.elapsed<approach){
      f.skipped=true
      this.elapsed=approach
      return true
    }
    if((action!==Action.Fire && action!==Action.Tap) || this.elapsed<100 ||
      this.elapsed>=approach || this.elapsed-f.shot<flightRate)return false
    const aim={u:x/10000,v:y/10000,touch:action===Action.Tap}
    f.shot=this.elapsed
    f.aim=aim
    this.emit({cue:'gun',aim})
    const elf=f.target(this.elapsed,aim.u,aim.v,aim.touch)
    if(!elf)return true
    elf.hit=this.elapsed
    if(--elf.hp){
      this.emit({cue:'crack',aim,label:'ARMOR'})
      return true
    }
    this.airKills++
    this.kills++
    f.kills++
    f.streak=Math.min(5,f.streak+1)
    const reward=(elf.armor?300:150)*f.streak
    this.airScore+=reward
    f.points+=reward
    this.score+=reward
    this.emit({cue:'explode',aim,label:'+'+reward})
    if(f.kills===f.goal){
      this.shield=true
      this.emit({cue:'guard',label:'SHIELD READY'})
    }
    return true
  }
  private apply([,action,x,y]:Input){
    if(this.phase==='flight')return this.airInput(action,x,y)
    if(action===Action.Route)return this.choosePath(x)
    if(this.giftRun && (action===Action.Fire||action===Action.Tap)){
      return this.shootGift({u:x/10000,v:y/10000,touch:action===Action.Tap})
    }
    if(this.phase!=='combat') return false
    switch(action){
      case Action.Frost:
        if(this.rules<6 || !this.canFreeze)return false
        this.frost=0
        this.frozen=freezeTime
        this.emit({cue:'frost',quip:'frost'})
        return true
      case Action.Cover:
        if(this.duck) return false
        this.duck=true
        this.coverTick=this.cover<.25?this.tick:-999
        this.aim=null
        return true
      case Action.Rise:
        if(!this.duck) return false
        this.duck=false
        return true
      case Action.Gun:
        if(!this.duck || this.gun===x || (x!==0 && !this.ammo[x])) return false
        this.gun=x
        this.aim=null
        this.emit({cue:'ready'})
        return true
      case Action.Release:
        if(!this.aim) return false
        this.aim=null
        return true
      case Action.Aim:
        if(!this.aim || this.gun!==1) return false
        this.aim.u=x/10000
        this.aim.v=y/10000
        return true
      case Action.Fire:
      case Action.Tap:{
        if(this.duck || this.cover>=.25 || this.cooldown>0) return false
        const aim={u:x/10000,v:y/10000,touch:action===Action.Tap}
        this.aim=this.gun===1?aim:null
        this.shoot(aim)
        return true
      }
    }
  }
  private shoot(aim:Aim){
    if(!this.ammo[this.gun]){
      this.cooldown=18
      this.emit({cue:'empty',quip:this.tick-this.lastEmpty>480?'empty':undefined})
      this.lastEmpty=this.tick
      return
    }
    const gun=this.gun
    this.cooldown=[14,9,54,72][gun]
    this.ammo[gun]--
    this.shots++
    this.emit({cue:(['bang','gun','pellet','blast'] as const)[gun],aim})
    const target=resolve(this,aim,this.enemies,this.props,this.grenades,this.pickups,gun===2?.095:0)
    if(!target && this.snowman){
      const center=project(this,this.snowman,.67)
      const reach=(aim.touch?.075:.061)+Number(gun===2)*.027
      if(Math.hypot(center.u-aim.u,center.v-aim.v)<=reach){
        this.hits++
        this.found=true
        this.snowmen++
        const reward=this.snowmen%3===0
        const heal=reward && this.lives<3
        const bonus=reward&&!heal?2750:750
        this.score+=bonus
        if(heal)this.lives++
        this.emit({cue:'guard',at:{...this.snowman,y:this.snowman.y+.65},
          label:this.snowmen+'/9  '+(heal?'+1 LIFE':'+'+bonus),quip:'snowman'})
        this.snowman=undefined
        if(gun!==0 && !this.ammo[gun]){
          this.gun=0
          this.aim=null
        }
        return
      }
    }
    if(target) this.hits++
    if(target?.type==='grenade'){
      const g=target.obj
      this.grenades.splice(this.grenades.indexOf(g),1)
      this.score+=500
      this.emit({cue:'explode',at:g,label:'INTERCEPT +500',quip:'grenade'})
      this.explosion(g,2.4,3)
    }else if(target?.type==='pickup'){
      this.collect(target.obj)
    }else if(target?.type==='prop'){
      this.breakProp(target.obj)
    }else if(target?.type==='enemy'){
      const {obj:e,shoulder,head,blocked}=target
      if(blocked && gun<2){
        this.emit({cue:'blocked',at:{...e,y:e.y+1},label:'SHIELD'})
      }else if(shoulder>=0){
        const damage=head||gun===2?2:gun===3?3:1
        e.launchers[shoulder]=Math.max(0,e.launchers[shoulder]-damage)
        const at={x:e.x+armX(shoulder),y:e.y+armY,d:e.d}
        if(!e.launchers[shoulder]){
          this.score+=1500
          this.emit({cue:'explode',at,label:'DISARMED +1500',quip:'boss'})
          this.wound(e,4,false)
        }else this.emit({cue:'crack',at,label:'ARMOR'})
      }else if(gun!==3){
        this.wound(e,(gun===2?2:1)*(head?2:1),head)
        if(gun===2) for(const other of this.enemies){
          if(e!==other && distance(other,e)<2.1) this.wound(other,1,false)
        }
      }
    }else if(gun!==3){
      this.combo=0
      this.emit({cue:'impact',aim})
    }
    if(gun===3){
      const d=target?.obj.d??7.7
      const center={d,x:d*aim.u/FOCAL,y:EYE-d*aim.v/FOCAL}
      this.emit({cue:'explode',at:center})
      const before=this.score
      this.explosion(center,4.2,5)
      if(!target){
        if(this.score===before) this.combo=0
        else this.hits++
      }
    }
    if(gun!==0 && !this.ammo[gun]){
      this.gun=0
      this.aim=null
    }
  }
  private collect(p:Pickup){
    this.ammo[p.gun]=Math.min(capacities[p.gun]*2,this.ammo[p.gun]+capacities[p.gun])
    this.gun=p.gun
    this.aim=null
    this.emit({cue:'pickup',at:p,label:guns[p.gun]+' +'+capacities[p.gun],quip:p.gun===3?'launcher':undefined})
    this.pickups.splice(this.pickups.indexOf(p),1)
  }
  private drop(at:Body){
    this.pickups.push({x:at.x,y:at.y+.65,d:at.d-.2,age:0,gun:this.level.drop})
  }
  private explosion(pos:Body,radius:number,damage:number){
    for(const e of this.enemies){
      if(distance(pos,e)<radius) this.wound(e,damage,false)
    }
    for(const p of this.props){
      if(!p.destroyed && p.kind==='drum' && distance(p,pos)<radius) this.breakProp(p)
    }
  }
  private breakProp(p:Prop){
    p.destroyed=true
    const at={...p,y:p.y+p.height/2}
    let label:string|undefined
    let cue:Cue='crack'
    switch(p.kind){
      case 'drum':
        cue='explode'
        this.explosion(at,4,5)
        break
      case 'hydrant':
        cue='water'
        label='STYLE +200'
        this.score+=200
        for(const e of this.enemies){
          if(e.hp>0 && !e.delay && distance(at,e)<5.4) {
            e.crisis=false
            pose(e,5,85)
          }
        }
        break
      case 'wall':
        this.drop(p)
        break
      case 'glass':
        cue='glass'
        break
      case 'lamp':
        cue='fall'
        for(const e of this.enemies){
          if(e.hp>0 && !e.delay && Math.abs(e.x-p.x)<1.05 && e.y<p.y){
            this.wound(e,5,false)
            this.score+=750
            label='CRUSH +750'
          }
        }
        break
    }
    this.emit({cue,at,label,quip:p.kind})
  }
  private wound(e:Enemy,damage:number,head:boolean){
    if(e.hp<=0 || e.delay>0) return
    const counter=e.kind==='marksman' && e.frame===3 && e.crisis
    e.hp=Math.max(0,e.hp-damage)
    e.flash=8
    const at={x:e.x,d:e.d,y:e.y+headY(e)}
    if(head){this.heads++;this.score+=500}
    if(e.hp>0){
      this.emit({cue:'hit',at,label:head?'HEAD +500':undefined})
      if(!head && e.kind!=='boss'){
        e.crisis=false
        e.burst=0
        pose(e,5,22)
      }
      return
    }
    e.crisis=false
    pose(e,6,24)
    this.kills++
    if(this.frost<frostCost && ++this.frost===frostCost)this.emit({cue:'charged'})
    this.combo=Math.min(5,this.combo+1)
    this.comboTime=420
    const reward=points[e.kind]*this.combo+(counter?1000:0)
    this.score+=reward
    if(counter) this.counters++
    this.emit({cue:e.kind==='cookie'?'crumble':counter?'counter':'kill',at,
      label:(counter?'COUNTER ':head?'HEADSHOT ':'')+'+'+(reward+(head?500:0)),
      quip:e.kind==='cookie'?'cookie':counter?'counter':this.combo===5?'combo':head?'head':undefined})
    if(e.kind==='heavy') this.drop(e)
  }
  private parry(e:Enemy){
    if(this.rules<5 || !this.protected || this.tick-this.coverTick>42)return false
    this.coverTick=-999
    this.parries++
    this.score+=750
    this.emit({cue:'parry',label:'REFLECT +750',quip:'parry'})
    this.wound(e,e.kind==='boss'?4:3,false)
    if(e.hp>0){
      e.crisis=false
      e.burst=0
      pose(e,5,25)
    }
    return true
  }
  private hurtPlayer(timeout=false){
    if(!timeout && (this.protected || this.hurt)) return
    if(!timeout && this.shield){
      this.shield=false
      this.hurt=135
      this.emit({cue:'save',label:'SHIELD BLOCK',quip:'save'})
      return
    }
    this.unhurt=false
    this.lives--
    this.combo=0
    this.hurt=135
    this.emit({cue:'ouch',label:timeout?'TIME OUT':'HIT',quip:'hit'})
    if(this.lives<=0){
      this.transition('over')
      this.emit({cue:'lose'})
    }
  }
  private warn(e:Enemy){
    // Space lethal tells so two simultaneous peeks never hide each other.
    if(this.tick-this.lastWarning<Math.max(53,92-this.node*5)) {
      e.stateTime=15
      return
    }
    e.crisis=true
    this.lastWarning=this.tick
    pose(e,3,84-this.node*3)
    this.emit({cue:'alarm',at:e})
  }
  private lob(e:Enemy,x=e.x){
    const at={x,y:e.y+headY(e)-.15,d:e.d}
    this.grenades.push({...at,origin:at,age:0})
    this.emit({cue:'throw',at})
  }
  iced(e:Enemy){
    return this.frozen>0 && e.hp>0 && (e.frame>=2 || (e.kind==='cookie' && e.age>=90))
  }
  private updateEnemy(e:Enemy){
    if(e.delay>0){e.delay--;return}
    if(e.flash) e.flash--
    // Runners can enter the arena during a freeze so they remain targetable.
    // Death poses, muzzle flashes, the player's gun and the clock still tick.
    if(this.iced(e))return
    e.age++
    if(e.kind==='cookie' && (e.frame===0||e.frame===1)){
      const t=Math.min(1,e.age/168)
      e.d=7.6-4.34*t
      e.x=e.flip*(.26+.73*Math.sin(2.15*Math.PI*t))*(1-.59*t)
      e.y=Math.abs(Math.sin(e.age*Math.PI/14))*.085
      e.frame=Math.floor(e.age/14)%2
      if(t===1){
        e.y=0
        pose(e,2,12)
      }
      return
    }
    if(e.frame<2){
      const t=Math.max(0,1-e.stateTime/(e.kind==='heavy'?115:80))
      e.frame=Math.floor(e.age/17)%2
      e.x=e.endX+(e.startX-e.endX)*(1-t)**2
    }
    if(e.kind==='boss' && e.hp>0){
      const stage=e.hp<=8?2:e.hp<=16?1:0
      e.x=Math.sin(e.age/(89-stage*17))*(.51+stage*.13)
      if(stage!==this.bossPhase) {
        this.bossPhase=stage
        this.nextEnemy=e.age+85
        this.emit({cue:'explode',at:{...e,y:2},label:'PHASE 0'+(stage+1)})
      }
      if(this.nextEnemy && e.age>=this.nextEnemy){
        this.nextEnemy=0
        this.spawn([stage===1?'trooper':'marksman',stage===1?6:8])
      }
    }
    if(--e.stateTime>0) return
    switch(e.frame){
      case 0:
      case 1:
        if(e.kind!=='boss') e.x=e.endX
        if(e.kind==='marksman') this.warn(e)
        else pose(e,2,e.kind==='boss'?60:66+Math.round(Math.abs(e.x)*21))
        break
      case 2:
        if(e.kind==='grenadier' || (e.kind==='trooper' && e.cycle===0)){
          pose(e,3,55)
        }else this.warn(e)
        break
      case 3:{
        const boss=e.kind==='boss'
        const live=e.crisis
        e.cycle++
        if(e.kind==='grenadier') this.lob(e)
        else {
          if(live && this.parry(e))return
          this.emit({cue:e.kind==='cookie'?'swipe':'enemy',at:{...e,y:e.y+headY(e)-.36*e.scale}})
          if(live) this.hurtPlayer()
          if(boss && e.burst===0){
            const i=e.cycle%2
            const side=e.launchers[i]?i:1-i
            if(e.launchers[side]) this.lob(e,e.x+armX(side))
          }
        }
        e.crisis=false
        pose(e,4,14)
        break
      }
      case 4:
        if((e.kind==='heavy'||e.kind==='boss') && e.burst<2){
          e.burst++
          pose(e,3,13)
        }else{
          e.burst=0
          pose(e,2,e.kind==='boss'?86-this.bossPhase*24:e.kind==='grenadier'?245:155-this.node*6)
        }
        break
      case 5:
        if(e.kind==='cookie' && e.age<168)pose(e,0,1)
        else pose(e,2,75)
        break
      case 6: pose(e,7,48); break
    }
  }
  private updateCover(){
    const goal=this.duck?1:0
    this.velocity+=(goal-this.cover)*.067-this.velocity*.45
    this.cover+=this.velocity
    if(Math.abs(this.cover-goal)<.0001) {this.cover=goal;this.velocity=0}
    if(this.cover>.85 && !this.loading && this.ammo[0]<9){
      this.loading=36
      this.emit({cue:'reload'})
    }
    if(this.loading && --this.loading===0){
      this.ammo[0]=9
      this.emit({cue:'ready'})
    }
  }
  private clear(){
    for(const p of [...this.pickups]) this.collect(p)
    this.aim=null
    this.grenades.length=0
    this.remaining+=lifeTicks
    this.score+=1000
    if(this.route===1){
      this.bounties++
      this.score+=5000
    }
    this.transition('clear')
    this.emit({cue:'clear'})
  }
  step(){
    if(this.finished) return
    this.tick++
    this.elapsed++
    if(this.hurt) this.hurt--
    if(this.phase==='flight'){
      this.flight!.advance(this.elapsed)
      if(this.elapsed>=flightTicks){
        this.flight=undefined
        this.transition('transit')
      }
      return
    }
    if(this.phase==='advance'){
      if(this.elapsed<=76 && this.comboTime && --this.comboTime===0)this.combo=0
      if(this.elapsed<=76){
        for(const e of this.enemies)this.updateEnemy(e)
        if(this.elapsed===76)this.enemies=[]
      }
      this.updateCover()
      if(this.elapsed%36===18)this.emit({cue:'foot'})
      if(this.crossing){
        if(this.elapsed===lockTick && !this.route)this.route=-1
        if(this.elapsed===484)this.enterRoute()
      }
      if(this.elapsed===this.walkTime){
        this.wave++
        this.props=waveProps(this.node,this.wave).map(p=>({...p,destroyed:false}))
        this.cooldown=0
        this.transition('combat')
        this.deploy()
        this.emit({cue:'action'})
      }
      return
    }
    if(this.comboTime && --this.comboTime===0) this.combo=0
    if(this.phase==='transit'){
      if(this.elapsed>=this.transitTime){
        this.transition('combat')
        this.deploy()
        this.emit({cue:'action'})
      }
      return
    }
    if(this.phase==='clear'){
      this.duck=false
      this.updateCover()
      for(const e of this.enemies) this.updateEnemy(e)
      if(this.elapsed>=170){
        if(this.node===stage.length-1){
          this.transition('victory')
          this.score+=this.lives*5000+Math.floor((this.remaining-lifeTicks)/HZ)*100
          this.emit({cue:'win'})
        }else{
          this.node++
          this.prepare()
          this.takeOff()
        }
      }
      return
    }
    this.updateCover()
    if(this.cooldown) this.cooldown--
    if(this.aim && !this.cooldown) this.shoot(this.aim)
    if(--this.remaining<=0){
      this.hurtPlayer(true)
      if(this.finished) return
      this.remaining=lifeTicks
    }
    if(this.remaining<=HZ*6 && this.remaining%HZ===0) this.emit({cue:'low'})
    for(const p of this.pickups) p.age++
    for(const e of this.enemies){
      this.updateEnemy(e)
      if(this.finished) return
    }
    for(let i=this.grenades.length-1;!this.frozen && i>=0;i--){
      const g=this.grenades[i]
      const t=++g.age/192
      g.d=g.origin.d*(1-t)+2*t
      g.x=g.origin.x*(1-t)
      g.y=g.origin.y*(1-t)+1.2*t+1.52*Math.sin(Math.PI*t)
      if(g.age===121) this.emit({cue:'alarm',at:g})
      if(g.age>=192){
        this.grenades.splice(i,1)
        this.emit({cue:'explode',at:g})
        this.hurtPlayer()
        if(this.finished) return
      }
    }
    if(this.frozen && --this.frozen===0)this.emit({cue:'thaw'})
    if(this.gap){
      if(--this.gap===0) this.deploy()
    }else if(!this.enemies.some(e=>e.hp>0)){
      this.frozen=0
      this.snowman=undefined
      if(this.wave+1===this.level.waves.length){
        this.wave++
        this.clear()
      }else if(this.rules===1){
        // Replay a run from a tab opened before the walking update.
        this.wave++
        this.gap=76
      }else{
        for(const p of [...this.pickups])this.collect(p)
        this.grenades.length=0
        this.duck=false
        this.aim=null
        this.giftMask=0
        this.transition('advance')
      }
    }
    if(this.enemies.some(e=>e.frame===7 && e.stateTime<=0))
      this.enemies=this.enemies.filter(e=>e.frame!==7 || e.stateTime>0)
  }

  static replay(inputs:unknown,rules=version){
    if(!Array.isArray(inputs)||!inputs.length||inputs.length>4096) return null
    const game=new Game(undefined,rules)
    for(const cmd of inputs){
      if(!Array.isArray(cmd)||cmd.length<2||cmd.length>4||!cmd.every(Number.isSafeInteger)) return null
      const [tick,action,x,y]=cmd
      if(tick<game.tick||tick>=maxTicks||action<0||action>Action.Land) return null
      if(action<=Action.Aim ? cmd.length!==4||Math.abs(x)>5000||Math.abs(y)>15000 :
        action===Action.Route ? cmd.length!==3||Math.abs(x)!==1 :
        action===Action.Gun ? cmd.length!==3||x<0||x>3 : cmd.length!==2) return null
      while(game.tick<tick&&!game.finished) game.step()
      if(game.finished||!game.apply(cmd as Input)) return null
    }
    while(!game.finished && game.tick<maxTicks) game.step()
    if(!game.score||!game.finished) return null
    return {score:game.score,kills:game.kills,cleared:game.node+Number(game.phase==='victory'),
      durationMs:Math.floor(game.tick*1000/HZ)}
  }
}
