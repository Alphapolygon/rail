import {stage} from './stage'

// Three stars per completed stop. A dash means the stop has never been
// reached. A digit stores the goals already earned, even on separate runs.
export const medals=[1,2,4]
export function countStars(mask:number){
  return medals.filter(goal=>(mask&goal)!==0).length
}
export class Trail {
  readonly stops:number[]=[]
  constructor(saved=''){
    let open=true
    for(let i=0;i<stage.length;i++){
      const mask:number=open && /^[1357]$/.test(saved[i])?Number(saved[i]):0
      this.stops.push(open?mask:-1)
      open=mask>0
    }
  }
  get total(){return this.stops.reduce((sum,n)=>sum+(n>0?countStars(n):0),0)}
  get encoded(){return this.stops.map(n=>n<0?'-':n).join('')}
  cleared(index:number,stars:number){
    if(!(this.stops[index]>=0))return
    this.stops[index]|=stars
    if(this.stops[index+1]===-1)this.stops[index+1]=0
  }
}
