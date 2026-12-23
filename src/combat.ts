import { EYE, FOCAL, type Kind, type SetPiece } from './stage'

export interface Body { x:number; y:number; d:number }
export interface Enemy extends Body {
  kind:Kind
  frame:number
  scale:number
  age:number
  delay:number
  stateTime:number
  hp:number
  endX:number
  startX:number
  flip:number
  cycle:number
  burst:number
  crisis:boolean
  flash:number
  launchers:number[]
}
export interface Prop extends SetPiece { destroyed:boolean }
export interface Grenade extends Body { origin:Body; age:number }
export interface Pickup extends Body { gun:number; age:number }
export interface Aim { u:number; v:number; touch:boolean }
export interface Pose { cover:number; roll:number }
export type Target =
  | {type:'grenade'; obj:Grenade}
  | {type:'pickup'; obj:Pickup}
  | {type:'prop'; obj:Prop}
  | {type:'enemy'; obj:Enemy; head:boolean; blocked:boolean; shoulder:number}

export function project(pose: Pose, obj: Body, dy=0, dx=0) {
  const scale=FOCAL / (obj.d + pose.cover*.25)
  const x = (obj.x+dx)*scale
  const y = (EYE - pose.cover*.65 - obj.y - dy)*scale
  const c=Math.cos(pose.roll), s=Math.sin(pose.roll)
  return {u:c*x-s*y,v:s*x+c*y,scale}
}

export function headY(e:Enemy) {
  if(e.kind==='cookie')return e.scale*(e.frame===3?1.26:e.frame===2?1.22:1.47)
  return e.scale*(e.kind==='boss'?1.68:e.frame===2?1.09:e.frame===5?1.62:1.55)
}
export function armX(i:number) { return i ? 1.08 : -1.08 }
export const armY=2.75
export function distance(a:Body,b:Body) {
  return Math.hypot(a.x-b.x,a.y-b.y,a.d-b.d)
}

// Aim is in units of screen width, relative to the centre. Inverting the
// projection gives the same camera ray on a tall phone and a 9:16 desktop.
// The only solid intersections in these narrow lanes are the set pieces,
// platform lips and barricades. Test their front planes nearest first.
export function resolve(pose:Pose,aim:Aim,enemies:Enemy[],props:Prop[],grenades:Grenade[],pickups:Pickup[],spread:number): Target | undefined {
  const c=Math.cos(pose.roll), s=Math.sin(pose.roll)
  const rx=(aim.u*c+aim.v*s)/FOCAL, ry=(aim.u*s-aim.v*c)/FOCAL
  const eye=EYE-.65*pose.cover
  const depth=(d:number)=>d+.25*pose.cover
  const x=(d:number)=>rx*depth(d)
  const y=(d:number)=>eye+ry*depth(d)
  const tolerance=(d:number)=>spread*depth(d)/FOCAL
  let limit=Infinity
  let target:Target|undefined
  if (y(7.85)<.64) limit=7.85
  if (y(9.98)<3.98 && y(9.98)>3.54) limit=Math.min(limit,9.98)
  for(const p of props){
    if (p.destroyed || p.d>=limit) continue
    const pad=(aim.touch?.012:0)*p.d/FOCAL
    if(Math.abs(x(p.d)-p.x)>p.width/2+pad || y(p.d)<p.y-pad || y(p.d)>p.y+p.height+pad) continue
    target={type:'prop',obj:p}
    limit=p.d
  }
  for(const p of pickups){
    if(p.d<limit && Math.hypot(x(p.d)-p.x,y(p.d)-p.y)<Math.max(.39, (aim.touch?.068:.052)*p.d/FOCAL)){
      target={type:'pickup',obj:p}
      limit=p.d
    }
  }
  for(const g of grenades){
    if(g.d<limit && Math.hypot(x(g.d)-g.x,y(g.d)-g.y)<Math.max(.24,(aim.touch?.068:.05)*g.d/FOCAL)+tolerance(g.d)){
      target={type:'grenade',obj:g}
      limit=g.d
    }
  }
  let assist=aim.touch ? 22/375 : 0
  let near:Target|undefined
  for(const e of enemies){
    if(e.d>=limit || e.hp<=0 || e.delay>0) continue
    const sx=(x(e.d)-e.x), sy=(y(e.d)-e.y)
    const headLevel=headY(e)
    const k=e.scale, extra=tolerance(e.d)
    if(e.kind==='boss'){
      const side=sx>0?1:0
      if(e.launchers[side]>0 && Math.hypot(sx-armX(side),sy-armY)<.47+extra){
        target={type:'enemy',obj:e,shoulder:side,head:false,blocked:false}
        limit=e.d
        continue
      }
    }
    const head=Math.hypot(sx,sy-headLevel) <= (e.kind==='cookie'?.38:.225)*k*(aim.touch?1.35:1.15)
    const dy = Math.max(.32*k-sy,0,sy-headLevel+.26*k)
    const delta=Math.hypot(sx,dy) - (.405*k*(aim.touch?1.2:1)+extra)
    const shield=e.kind==='shield' && e.frame<=2
    const blocked=shield && !head && Math.abs(sx)<.59 && sy>0 && sy<headLevel
    const hit:Target={type:'enemy',obj:e,head,blocked:shield && !head,shoulder:-1}
    if(head || delta<=0 || blocked){
      target=hit
      limit=e.d
    } else if(!target && delta*FOCAL/depth(e.d)<assist) {
      // Only pull empty-space taps onto a nearby visible silhouette.
      assist=delta*FOCAL/depth(e.d)
      near=hit
    }
  }
  return target ?? near
}
