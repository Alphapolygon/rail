// Slow sparks in front of the still title illustration.
export function animateTitle() {
  const canvas = document.querySelector<HTMLCanvasElement>('#embers')!
  const c = canvas.getContext('2d')!
  const sparks = Array.from({length: 50}, () => [Math.random()*360, Math.random()*640, 12+Math.random()*32])
  let last = 0
  return (ms: number) => {
    if (ms-last < 33) return
    last = ms
    c.clearRect(0,0,360,640)
    const t = ms/1000
    for (const [left, phase, speed] of sparks) {
      const y = Math.floor(570 - (phase+t*speed)%540)
      const x = Math.floor((left+t*speed*.42+8*Math.sin(t+phase))%360)
      c.globalAlpha = Math.min(1,(570-y)/90,(y-30)/170) * (.55+.36*Math.sin(phase+t*3))
      c.fillStyle = speed>27?'#ff6026':'#ffb34e'
      c.fillRect(x,y,speed>35?2:1,1)
      if(speed>35) c.fillRect(x+1,y-1,2,1)
    }
  }
}
