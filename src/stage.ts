export type Kind = 'trooper' | 'marksman' | 'shield' | 'heavy' | 'grenadier' | 'cookie' | 'boss'
export type PropKind = 'drum' | 'hydrant' | 'lamp' | 'glass' | 'wall'
export const guns = ['PISTOL', 'SMG', 'SHOTGUN', 'LAUNCHER']
export const capacities = [9,30,6,3]
export const hp: Record<Kind,number> = {trooper:1, marksman:1, heavy:3, grenadier:2, shield:2, cookie:2, boss:25}
export const points: Record<Kind,number> = {trooper:500, marksman:800, heavy:1500, grenadier:1000, shield:1000, cookie:1250, boss:10000}
export const district = ['Tinsel Town','The Workshop','Sleighport Roof']

// Each row runs left to right. The back two ranks stand on raised decks.
// Positions are in metres, with positive d pointing into the scene.
export const FOCAL = 1 / (2 * Math.tan(22 * Math.PI/180))
export const EYE = 1.62
export const lanes = Array.from({length:9}, (_,i) => {
  const d = [5.35,8.5,10.6][Math.floor(i/3)]
  return {d, x: (i%3-1)*.278*d/FOCAL, y:[0,.64,3.98][Math.floor(i/3)]}
})
export type Spawn = [Kind, number, number?] // role, lane, delay in seconds
export interface SetPiece {
  kind:PropKind
  x:number
  y:number
  d:number
  width:number
  height:number
}
function drum(side:number):SetPiece {
  return {kind:'drum', x:side*.74, y:0, d:5.82, width:.68, height:1.04}
}
function water(side:number):SetPiece {
  return {kind:'hydrant', x:side*1.41, y:0, d:4.54, width:.54, height:.81}
}
function ceiling(side:number):SetPiece {
  return {kind:'lamp', x:side*1.8, y:2.11, d:8.33, width:1.25, height:.36}
}
function glass(side:number):SetPiece {
  return {kind:'glass', x:side*2.35, y:3.98, d:10.12, width:1.65, height:2.15}
}
function breach(side:number):SetPiece {
  return {kind:'wall', x:side*1.56, y:0, d:6.96, width:1.56, height:2.36}
}

export interface Encounter {
  sign:string
  joke:string
  arrival:string
  clear:string
  props:SetPiece[]
  waves:Spawn[][]
  drop:number
}

export const stage:Encounter[] = [
  {
    sign:'CINEMA', joke:'NOW PLAYING: JINGLE HELL',
    arrival:"Holly, hang on. I'm right behind you.", clear:"So much for a silent night.",
    props:[drum(1),water(-1)], drop:1,
    waves:[
      [['trooper',0],['trooper',5,.22],['trooper',7,.5]],
      [['trooper',4],['trooper',2,.13],['marksman',6,.65]]
    ]
  },
  {
    sign:'NOG STOP', joke:'EGGNOG: NOW WITH 2 PERCENT EGG',
    arrival:"I see you when you're drinking.", clear:"Put it on my tab. Under Claus.",
    props:[ceiling(-1),drum(-1),glass(1)], drop:2,
    waves:[
      [['trooper',3],['trooper',1,.18],['marksman',8,.55]],
      [['heavy',5],['trooper',0,.08],['trooper',6,.35],['marksman',7,1.1]]
    ]
  },
  {
    sign:'ELF MALL', joke:'BUY ONE. REGRET BOTH.',
    arrival:"Mall Santa? That hack owes me money.", clear:"Ho. Ho. Holy property damage.",
    props:[breach(1),drum(-1),water(1)], drop:2,
    waves:[
      [['shield',1],['trooper',5,.12],['trooper',6,.3]],
      [['grenadier',8],['heavy',3,.18],['marksman',7,.55],['trooper',2,.8]],
      [['trooper',0],['shield',2,.18],['marksman',6,.4]]
    ]
  },
  {
    sign:'TOY WORKS', joke:'SOME DISASSEMBLY REQUIRED',
    arrival:"I said make toys. Who gave 'em guns?", clear:"Next year I outsource.",
    props:[ceiling(1),glass(-1),water(-1)], drop:1,
    waves:[
      [['grenadier',7],['trooper',5,.1],['marksman',6,.48],['shield',0,.7]],
      [['heavy',1],['grenadier',8,.2],['trooper',3,.4],['marksman',7,1.2]]
    ]
  },
  {
    sign:'ELF GYM', joke:'NEVER SKIP SLEIGH DAY',
    arrival:"All those reps. Still on the low shelf.", clear:"That's a wrap. Gift wrap.",
    props:[breach(-1),drum(1),ceiling(1)], drop:3,
    waves:[
      [['heavy',5],['marksman',7,.24],['shield',0,.34],['grenadier',6,.75]],
      [['marksman',8],['trooper',3,.2],['heavy',1,.3],['marksman',6,.85]],
      [['shield',2],['grenadier',7],['shield',0,.22]]
    ]
  },
  {
    sign:'COAL CO.', joke:'THE OFFICIAL FUEL OF BAD KIDS',
    arrival:"This place runs on naughty kids.", clear:"Time to go up the chimney.",
    props:[glass(1),water(1),drum(-1)], drop:2,
    waves:[
      [['marksman',6],['marksman',8,.44],['heavy',1,.48],['trooper',3,.55]],
      [['grenadier',6],['grenadier',8,.66],['trooper',4,.3],['shield',0,.13]],
      [['trooper',2],['heavy',3,.1],['marksman',7,.36]]
    ]
  },
  {
    sign:'ICE BAR', joke:'HAPPY HOUR. ANGRY ELVES.',
    arrival:"Make mine a double. Candy cane twist.", clear:"I said on the rocks.",
    props:[glass(-1),glass(1),ceiling(-1),drum(1)], drop:1,
    waves:[
      [['marksman',8],['shield',0,.08],['grenadier',6,.25],['trooper',4,.45]],
      [['heavy',3],['heavy',5,.44],['marksman',7,.18],['trooper',1,.65]],
      [['marksman',6],['marksman',8,.73],['grenadier',7,.26],['shield',1,.33]]
    ]
  },
  {
    sign:'RUDOLPH', joke:'PARKING: EIGHT BUCKS',
    arrival:"I can smell reindeer from here.", clear:"Nine reindeer. Eight parking spots.",
    props:[breach(1),drum(-1),drum(1),water(-1)], drop:3,
    waves:[
      [['grenadier',7],['heavy',3,.1],['marksman',6,.26],['shield',2,.33]],
      [['marksman',7],['grenadier',8,.04],['heavy',5,.22],['shield',0,.42]],
      [['grenadier',6],['heavy',1,.32],['marksman',8,.14],['trooper',3,.61]]
    ]
  },
  {
    sign:'KRAMPUS', joke:'SLEIGH THEFT IS A FELONY',
    arrival:"Nice horns. Where's Holly?", clear:"Hey, Holly! Nice parking job.",
    props:[drum(-1),drum(1)], drop:3,
    waves:[[['boss',4]]]
  }
]

// Combat positions are local to the current stop on the rail. The camera
// crosses the intervening ground while input and the countdown are locked.
export const span=15.5
export const walkTicks=372
export function waveProps(node:number,wave:number){
  if(!wave)return stage[node].props
  const side=(node+wave)%2?1:-1
  return wave===1?[drum(side),ceiling(-side)]:[water(side),drum(-side)]
}

// The last walk in a three-wave location splits beyond the catwalk.
// One origin per arena keeps all hit tests in local combat coordinates.
export const crossingSpan=29
export const crossingTicks=660
export const lockTick=285
export const originAt=(leg:number)=>leg<2?leg*span:span+crossingSpan
export function routeEnemies(wave:Spawn[]):Spawn[]{
  const open=[4,7,3,8,1,6,5,2,0].filter(slot=>!wave.some(([,lane])=>lane===slot))
  const high=open.find(slot=>slot>=6)??open[0]
  const low=open.find(slot=>slot!==high)!
  return [['heavy',low,.52],['marksman',high,1.08]]
}

// Surprise rushes are deliberately separated by ordinary waves. The
// runner starts on the floor and closes the distance, ignoring side lanes.
export const rushes:number[][]=[[],[1],[0,2],[1],[2],[0,1],[2],[0,2],[]]
