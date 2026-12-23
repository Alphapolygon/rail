// Snowflakes in front of the still title illustration.
export function animateTitle() {
  const canvas = document.querySelector<HTMLCanvasElement>('#embers')!
  const c = canvas.getContext('2d')!
  const flakes = Array.from({length: 122}, () => [Math.random()*360, Math.random()*640, 12+Math.random()*32])
  let last = 0
  return (ms: number, gold=false) => {
    if (ms-last < 33) return
    last = ms
    c.clearRect(0,0,360,640)
    const t = ms/1000
    for (const [left, phase, speed] of flakes) {
      const y = Math.floor((phase+t*speed)%640)
      const x = Math.floor((left+t*speed*.23+8*Math.sin(t+phase))%360)
      c.globalAlpha = (y>195&&y<420?.55:1) * (.55+.36*Math.sin(phase+t*3))
      c.fillStyle = gold?(speed>27?'#fff5b0':'#ffb536'):speed>27?'#ffffff':'#9fc9ff'
      if(gold && speed>33){
        c.fillRect(x-2,y,6,2)
        c.fillRect(x,y-2,2,6)
      }
      c.fillRect(x,y,speed>35?2:1,1)
      if(speed>35) c.fillRect(x+1,y-1,2,1)
    }
  }
}
