export type Kind = 'trooper' | 'marksman' | 'shield' | 'heavy' | 'grenadier' | 'boss'
export type PropKind = 'drum' | 'hydrant' | 'lamp' | 'glass' | 'wall'
export const guns = ['PISTOL', 'SMG', 'SHOTGUN', 'LAUNCHER']
export const capacities = [9,30,6,3]
export const hp: Record<Kind,number> = {trooper:1, marksman:1, heavy:3, grenadier:2, shield:2, boss:25}
export const points: Record<Kind,number> = {trooper:500, marksman:800, heavy:1500, grenadier:1000, shield:1000, boss:10000}
export const district = ['Cinema Strip','Service Alley','Skyline Plaza']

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
  return {kind:'wall', x:side*1.56, y:0, d:6.96, width:1.56, height:2.67}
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
    sign:'CINEMA', joke:'DIE HARDER? NO. DIE TIRED.',
    arrival:"I came for the matinee.", clear:"And THAT was just the trailers.",
    props:[drum(1),water(-1)], drop:1,
    waves:[
      [['trooper',0],['trooper',5,.22],['trooper',7,.5]],
      [['trooper',4],['trooper',2,.13],['marksman',6,.65]]
    ]
  },
  {
    sign:'GUT BUSTER', joke:'BURGERS SO BIG YOU NEED A LICENSE',
    arrival:"Smells like grease and bad decisions.", clear:"Put it on my cholesterol.",
    props:[ceiling(-1),drum(-1),glass(1)], drop:2,
    waves:[
      [['trooper',3],['trooper',1,.18],['marksman',8,.55]],
      [['heavy',5],['trooper',0,.08],['trooper',6,.35],['marksman',7,1.1]]
    ]
  },
  {
    sign:'ARCADE', joke:'GAME OVER? TRY GETTING A JOB.',
    arrival:"Somebody owes me a quarter.", clear:"New high score in property damage.",
    props:[breach(1),drum(-1),water(1)], drop:2,
    waves:[
      [['shield',1],['trooper',5,.12],['trooper',6,.3]],
      [['grenadier',8],['heavy',3,.18],['marksman',7,.55],['trooper',2,.8]],
      [['trooper',0],['shield',2,.18],['marksman',6,.4]]
    ]
  },
  {
    sign:'LAUNDROMAT', joke:'WITNESS PROTECTION FOR YOUR SHORTS',
    arrival:"Time to separate the reds from the blues.", clear:"Should've read the care label.",
    props:[ceiling(1),glass(-1),water(-1)], drop:1,
    waves:[
      [['grenadier',7],['trooper',5,.1],['marksman',6,.48],['shield',0,.7]],
      [['heavy',1],['grenadier',8,.2],['trooper',3,.4],['marksman',7,1.2]]
    ]
  },
  {
    sign:'NUKE GYM', joke:'SKIP LEG DAY. GROW TWO MORE.',
    arrival:"These guys lift. I drop.", clear:"Good hustle. Terrible spotter.",
    props:[breach(-1),drum(1),ceiling(1)], drop:3,
    waves:[
      [['heavy',5],['marksman',7,.24],['shield',0,.34],['grenadier',6,.75]],
      [['marksman',8],['trooper',3,.2],['heavy',1,.3],['marksman',6,.85]],
      [['shield',2],['grenadier',7],['shield',0,.22]]
    ]
  },
  {
    sign:'DR. CHOP', joke:'SECOND OPINIONS HALF OFF',
    arrival:"My insurance covers explosions, right?", clear:"Now taking walk-ins. Anybody?",
    props:[glass(1),water(1),drum(-1)], drop:2,
    waves:[
      [['marksman',6],['marksman',8,.44],['heavy',1,.48],['trooper',3,.55]],
      [['grenadier',6],['grenadier',8,.66],['trooper',4,.3],['shield',0,.13]],
      [['trooper',2],['heavy',3,.1],['marksman',7,.36]]
    ]
  },
  {
    sign:'SKY BAR', joke:'CHEAP SHOTS. EXPENSIVE WINDOWS.',
    arrival:"Bartender! Make it a double.", clear:"Keep the change. Buy a new roof.",
    props:[glass(-1),glass(1),ceiling(-1),drum(1)], drop:1,
    waves:[
      [['marksman',8],['shield',0,.08],['grenadier',6,.25],['trooper',4,.45]],
      [['heavy',3],['heavy',5,.44],['marksman',7,.18],['trooper',1,.65]],
      [['marksman',6],['marksman',8,.73],['grenadier',7,.26],['shield',1,.33]]
    ]
  },
  {
    sign:'HOTEL EGO', joke:'NO VACANCY. I BOOKED THE WHOLE PLACE.',
    arrival:"Send up some room service.", clear:"I said EXTRA towels.",
    props:[breach(1),drum(-1),drum(1),water(-1)], drop:3,
    waves:[
      [['grenadier',7],['heavy',3,.1],['marksman',6,.26],['shield',2,.33]],
      [['marksman',7],['grenadier',8,.04],['heavy',5,.22],['shield',0,.42]],
      [['grenadier',6],['heavy',1,.32],['marksman',8,.14],['trooper',3,.61]]
    ]
  },
  {
    sign:'THE WARDEN', joke:'PLEASE SILENCE YOUR WEAPONS',
    arrival:"Cute shoulder pads. Play much football?", clear:"Roll credits. And get my agent.",
    props:[drum(-1),drum(1)], drop:3,
    waves:[[['boss',4]]]
  }
]
