import type {Cue} from './game'

export class AudioEngine {
  private ctx?:AudioContext
  private mix?:GainNode
  private noise?:AudioBuffer
  private beat=0
  private next=0
  private playing=false
  private timer=0
  private on=true
  private music=true
  private section=0

  enable(sound:boolean,music:boolean){
    this.on=sound
    this.music=music
    if(this.mix && this.ctx)this.mix.gain.setTargetAtTime(sound?.72:0,this.ctx.currentTime,.015)
  }
  unlock(){
    if(!window.AudioContext)return
    if(!this.ctx){
      const ctx=this.ctx=new AudioContext()
      this.mix=ctx.createGain()
      this.mix.gain.value=this.on?.72:0
      const compressor=ctx.createDynamicsCompressor()
      compressor.threshold.value=-16
      compressor.ratio.value=8
      this.mix.connect(compressor).connect(ctx.destination)
      this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const data=this.noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    void this.ctx.resume().catch(()=>{})
  }
  private env(duration:number,gain:number,delay:number){
    const ctx=this.ctx!,start=ctx.currentTime+delay
    const node=ctx.createGain()
    node.gain.setValueAtTime(.0001,start)
    node.gain.exponentialRampToValueAtTime(gain,start+.003)
    node.gain.exponentialRampToValueAtTime(.0001,start+duration)
    node.connect(this.mix!)
    return node
  }
  private tone(from:number,to:number,length:number,gain:number,type:OscillatorType='sine',delay=0){
    const ctx=this.ctx!
    const osc=ctx.createOscillator(),t=ctx.currentTime+delay
    osc.type=type
    osc.frequency.setValueAtTime(from,t)
    osc.frequency.exponentialRampToValueAtTime(to,t+length)
    osc.connect(this.env(length,gain,delay))
    osc.start(t);osc.stop(t+length+.02)
  }
  private hiss(hz:number,length:number,gain:number,delay=0,mode:BiquadFilterType='lowpass'){
    const ctx=this.ctx!,t=ctx.currentTime+delay
    const node=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    filter.type=mode
    filter.frequency.value=hz
    node.buffer=this.noise!
    node.connect(filter).connect(this.env(length,gain,delay))
    node.start(t,Math.random()*.08);node.stop(t+length)
  }
  cue(name:Cue|'button',combo=0){
    if(!this.ctx || !this.on)return
    const tone=this.tone.bind(this),hiss=this.hiss.bind(this)
    switch(name){
      case 'charged':
        this.bell(1480,0);this.bell(1975,.071)
        break
      case 'frost':
        hiss(3700,.68,.44,0,'bandpass')
        tone(215,39,.63,.36,'sine')
        for(let i=0;i<6;i++)this.bell(640*2**(i/5),i*.036)
        break
      case 'thaw':
        hiss(5100,.36,.25)
        tone(930,114,.29,.12,'triangle')
        break
      case 'parry':
        hiss(6100,.27,.39,0,'bandpass')
        tone(410,1800,.13,.3,'triangle')
        this.bell(1480,.06);this.bell(2217,.126)
        break
      case 'swipe':
        hiss(2800,.22,.46)
        tone(370,74,.21,.23,'triangle')
        break
      case 'crumble':
        for(let i=0;i<6;i++)hiss(800+i*330,.12,.19,.021*i)
        tone(890,175,.12,.24,'triangle')
        break
      case 'parcel':
        this.bell(988,0);this.bell(1319,.08)
        break
      case 'guard':
        for(const [i,hz] of [659,830,988,1319,1661].entries())this.bell(hz,i*.069)
        tone(330,660,.48,.12,'triangle')
        break
      case 'save':
        tone(1320,165,.35,.23,'triangle');hiss(4800,.34,.28,0,'bandpass')
        break
      case 'foot':
        tone(122,51,.115,.15,'triangle')
        hiss(this.section===1?1500:820,.16,.19)
        hiss(4200,.086,.059,.046,'bandpass')
        break
      case 'button':tone(710,1380,.08,.09,'square');break
      case 'bang': case 'gun':case 'blast':case 'pellet':{
        const long=name==='pellet'||name==='blast'
        tone(215,39,long?.32:.17,.72,'triangle')
        hiss(name==='gun'?4200:2900,long?.4:.19,.74)
        hiss(700,long?.44:.24,.23,.055)
        tone(920,190,.05,.13,'square')
        if(name==='pellet')hiss(3400,.09,.26,.23,'bandpass')
        break
      }
      case 'enemy':tone(250,60,.13,.19,'triangle');hiss(1950,.17,.35);break
      case 'impact':tone(1150,600,.08,.05,'sawtooth');break
      case 'explode':hiss(970,.8,1);tone(126,21,.75,.91);hiss(3100,.35,.37,.09);break
      case 'ouch':tone(154,49,.55,.35,'sawtooth');hiss(280,.41,.81);break
      case 'empty':hiss(5000,.04,.32);tone(500,120,.057,.12,'square');break
      case 'alarm':
        for(const t of [0,.16]){
          tone(980,1320,.14,.23,'square',t)
          tone(1740,1910,.17,.065,'sine',t)
        }
        break
      case 'throw':tone(440,1450,.29,.12,'sine');break
      case 'reload':hiss(3100,.097,.31,0,'bandpass');tone(350,120,.09,.13,'square');break
      case 'ready':hiss(2500,.094,.36);hiss(4700,.073,.39,.045);tone(910,360,.065,.09,'square',.04);break
      case 'glass':case 'fall':
        for(let i=0;i<9;i++)tone(1490+i*151,700+i*130,.3,.05,'triangle',Math.random()*.25)
        hiss(7700,.48,.54,0,'highpass');break
      case 'water':hiss(3000,.9,.3);hiss(2900,.75,.2,.26);break
      case 'crack':hiss(1700,.23,.5);break
      case 'blocked':tone(1700,800,.23,.17,'triangle');tone(998,900,.29,.16);break
      case 'hit':case 'kill':case 'counter':
        hiss(650,.19,.54)
        tone(900,480,.068,.19,'triangle')
        if(name!=='hit'){
          const pitch=[0,740,880,1109,1319,1480][combo]||740
          tone(pitch,pitch*.98,.155,.145,'sine',.04)
          if(combo===5)this.bell(pitch*1.5,.105)
        }
        if(name==='counter')tone(1920,1970,.26,.16,'triangle',.13)
        break
      case 'low':tone(560,550,.17,.18,'square');break
      default:{
        const notes={
          clear:[440,554,660,880],action:[220,440,880],pickup:[740,980,1480],
          win:[440,660,880,988,1320,1760],lose:[392,330,294,247,146]
        }[name]
        notes.forEach((f,i)=>tone(f,f,.38,.16,'triangle',i*(name==='lose'?.18:.083)))
      }
    }
  }
  // The short inharmonic overtones give each chime a metallic attack.
  private bell(hz:number,d:number){
    this.tone(hz,hz,.78,.066,'sine',d)
    this.tone(hz*2.01,hz*2.01,.36,.025,'sine',d)
    this.tone(hz*2.71,hz*2.71,.19,.014,'sine',d)
    this.hiss(6900,.05,.024,d,'bandpass')
  }
  // Look ahead two sixteenths on the audio clock instead of timing music
  // with the display. The rooftop shifts the bass pattern up a fourth.
  private schedule=()=>{
    if(!this.playing||!this.ctx)return
    const now=this.ctx.currentTime
    if(this.next<now)this.next=now
    while(this.next<now+.17){
      const d=this.next-now
      const n=this.beat++%64
      const root=[55,65.41,49,41.2][Math.floor(n/16)]*(this.section===2?4/3:this.section===3?.89:1)
      if(this.music && this.on){
        // Krampus adds a galloping low part and a second answering riff.
        if(this.section===3){
          if([0,2,3,7,10,11,15].includes(n%16)){
            this.tone(root,root*.985,.136,.11,'sawtooth',d)
            this.tone(root*1.5,root*1.51,.114,.074,'square',d)
          }
          if(n%16===6||n%16===14){
            this.tone(154,49,.16,.17,'sine',d)
            this.hiss(4300,.064,.06,d,'highpass')
          }
          if(n%4===1){
            const lead=root*[6,6,8,7.5,6,6,9,8][Math.floor(n/4)%8]
            this.tone(lead,lead*1.02,.37,.075,'sawtooth',d)
            this.tone(lead*1.5,lead*1.5,.42,.053,'triangle',d+.04)
          }
        }
        if(n%4===0 || n%16===11)this.tone(138,37,.23,.19,'sine',d)
        if(n%8===4){this.hiss(1800,.13,.12,d);this.tone(207,96,.14,.08,'triangle',d)}
        if(n%2!==0)this.hiss(9000,.055,.05,d,'highpass')
        if([0,2,3,6,8,10,12,15].includes(n%16)){
          const f=root*(n%8===2?2:1)
          this.tone(f,f,.22,.07,'sawtooth',d)
          this.tone(f*.5,f*.5,.23,.09,'sine',d)
        }
        if(n%16===0||n%16===3||n%16===6){
          const ratio=n%16===0?16:n%16===3?12:n<48?18:15
          this.bell(root*ratio,d)
        }
        if(n%8===6){
          this.hiss(7600,.13,.048,d,'highpass')
          this.hiss(8300,.095,.03,d+.049,'highpass')
        }
        if([7,11,14].includes(n%16)){
          const freq=root*[8,12,16,12,8,12,6,9][Math.floor(n/2)%8]
          this.tone(freq,freq,.24,.055,'triangle',d)
          this.tone(freq*1.005,freq*1.005,.35,.026,'triangle',d+.095)
        }
      }
      this.next+=15/(130+6*this.section)
    }
  }
  play(section:number){
    this.section=section
    if(this.playing||!this.ctx)return
    this.playing=true
    this.next=this.ctx.currentTime
    this.schedule()
    this.timer=window.setInterval(this.schedule,60)
  }
  stop(){
    this.playing=false
    window.clearInterval(this.timer)
  }
}
