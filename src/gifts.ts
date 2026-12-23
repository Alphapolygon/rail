import type {Aim} from './combat'

// Screen-space delivery paths on the rail. The game, HUD and server use
// exactly the same 120 Hz clock and units (one full screen width).
export interface Gift {u:number;v:number;size:number;age:number;slot:number}
export const giftCount=3
export const giftStart=18
export const giftInterval=88
const lifetime=164
const slots=[
  [[-.24,-.12],[.23,.055],[-.04,-.26]],
  [[.09,-.18],[-.26,.11],[.245,-.025]],
  [[.27,.14],[-.08,-.24],[-.245,.025]],
  [[-.24,-.23],[.25,-.2],[0,.13]]
]

export function giftAt(node:number,elapsed:number,slot:number):Gift|undefined{
  const age=elapsed-giftStart-slot*giftInterval
  if(age<0||age>=lifetime)return
  const t=age/lifetime
  const [x,y]=slots[node%slots.length][slot]
  const side=Math.sign(x)||1
  const u=x+side*(.095*(t-.5)+.028*Math.sin(Math.PI*2*t+slot))
  const v=y+.046*Math.cos(t*Math.PI*2.7+slot*2)
  const size=Math.min(1,.58+age/14,.48+(lifetime-age)/22)*(.93+t*.18)
  return {u,v,size,slot,age}
}

export function taggedGift(node:number,elapsed:number,mask:number,aim:Aim){
  for(let i=0;i<giftCount;i++){
    if(mask&(1<<i))continue
    const gift=giftAt(node,elapsed,i)
    if(!gift)continue
    const reach=gift.size*.071+(aim.touch?.035:.012)
    if(Math.hypot(aim.u-gift.u,aim.v-gift.v)<reach)return gift
  }
}
