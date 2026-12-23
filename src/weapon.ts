// The action view uses a separate, low-resolution foreground layer. These
// silhouettes and the bright rear sights remain legible against any street.
export function weaponArt(gun:number,slide=0){
  const sheet=document.createElement('canvas')
  sheet.width=115
  sheet.height=114
  const c=sheet.getContext('2d')!
  const poly=(f:string,...xy:number[])=>{
    c.fillStyle=f
    c.beginPath()
    for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.closePath()
    c.fill()
  }
  const r=(f:string,x:number,y:number,w:number,h:number)=>{
    c.fillStyle=f;c.fillRect(x,y,w,h)
  }
  const ink='#060819',dark='#151930',shadow='#2a324f',base='#515c7d',bright='#939eb7',rim='#d9edff'
  const color=['#6ccaff','#ffb627','#ff6329','#96ff54'][gun]
  const long=gun!==0
  // Sleeve, knuckle guard and fingers of the support hand.
  poly(ink,0,108,23,70,26,54,38,44,52,43,78,61,113,102,115,114,0,114)
  poly(dark,0,114,0,110,24,71,41,70,54,89,35,114)
  poly(base,0,111,19,78,28,82,16,96)
  poly(shadow,0,114,19,92,32,97,26,114)
  poly(ink,12,95,20,77,30,74,55,90,42,110)
  poly(base,16,92,21,80,40,89,41,102)
  poly(shadow,17,93,26,85,41,93,38,106)
  poly(dark,28,57,38,45,61,52,73,78,49,89,23,76)
  for(let i=0;i<4;i++){
    const x=22+i*6,y=61+i*4
    poly(ink,x,y+12,x+3,y,x+12,y-3,x+15,y+9,x+9,y+15)
    poly(shadow,x+2,y+9,x+4,y+1,x+10,y-2,x+13,y+8,x+9,y+13)
    poly(base,x+3,y+5,x+4,y+1,x+10,y-2,x+11,y+1)
  }
  poly(ink,45,46,76,45,82,69,101,87,111,114,61,114,51,86)
  poly(dark,55,56,75,47,80,69,98,92,107,114,68,114,63,90)
  poly(shadow,73,58,77,58,79,71,95,89,88,96,79,81)
  poly(base,75,61,78,70,93,87,90,87,77,73)
  poly(ink,61,100,98,81,105,90,63,112)
  poly(base,63,103,98,84,101,88,66,106)
  poly(shadow,74,109,102,94,115,108,115,114,76,114)
  poly('#a10e2a',62,111,102,90,115,98,115,114,64,114)
  poly('#ff3528',77,107,103,94,112,100,86,114,74,114)
  poly('#adbbd4',60,106,98,85,105,92,64,113)
  poly('#fff7df',63,105,98,85,101,88,67,109)
  // Lower receiver and trigger guard.
  poly(ink,24,23,51,18,76,40,77,56,63,63,70,84,55,87,43,59,30,52)
  poly(shadow,30,32,48,41,59,58,65,84,57,83,48,52,35,47)
  poly(base,30,36,55,53,54,57,32,44)
  poly(ink,38,42,48,49,51,61,39,58)
  poly(shadow,39,46,46,51,48,58,41,55)
  poly(ink,26,56,32,49,50,53,62,68,53,76,36,59)
  poly(base,27,56,32,50,49,54,60,67,53,72,37,57)
  poly(shadow,30,57,34,53,48,56,58,66,51,70,36,58)
  r(bright,34,51,8,2)
  c.save()
  c.translate(slide*1.35,slide)
  if(long){
    // Barrel, muzzle brake and ribbed fore-end.
    poly(ink,8,14,14,5,28,4,50,21,43,42,23,39)
    poly(base,11,14,15,7,26,6,47,24,29,30)
    poly(dark,11,14,19,11,27,14,32,34,25,32)
    poly(bright,14,9,24,6,39,17,28,18)
    for(let i=0;i<3;i++)poly(ink,14+i*4,14+i*3,17+i*4,13+i*3,19+i*4,20+i*3,16+i*4,22+i*3)
    poly(ink,13,23,29,16,48,36,31,53,18,50)
    for(let j=0;j<4;j++)poly(j%2?shadow:base,15+j*3,26+j*3,19+j*3,24+j*3,25+j*3,48+j*2,21+j*3,47+j*2)
    if(gun===2)poly(color,21,27,36,43,37,48,22,33)
  }
  if(gun===3){
    poly(ink,18,14,30,3,56,2,85,31,85,55,75,67,48,68,18,43)
    poly(base,20,16,31,5,54,4,79,31,56,59,21,42)
    poly(bright,27,10,32,5,53,4,80,32,55,36)
    poly(dark,20,15,27,11,53,37,48,62,21,42)
    poly(ink,44,37,54,28,76,28,84,34,84,55,74,66,55,66,44,57)
    poly(shadow,46,38,55,30,74,30,82,35,82,54,74,64,55,64,46,56)
    r(ink,53,37,24,19);r(color,57,41,16,8)
    for(let i=0;i<3;i++)r(ink,59+i*5,42,2,6)
    for(let i=0;i<3;i++)poly(color,24+i*6,18+i*6,27+i*6,21+i*6,27+i*6,42+i*5,24+i*6,39+i*5)
  }else{
    // Faceted slide with a stepped bevel and diagonal grip serrations.
    poly(ink,20,13,26,6,44,6,73,32,76,38,76,52,52,58,21,30)
    poly(shadow,22,14,29,10,49,22,54,54,22,29)
    poly(base,22,14,26,11,52,32,52,47,22,25)
    poly(gun===2?'#bd6430':bright,22,13,27,8,43,8,69,32,51,36)
    poly(rim,24,12,27,9,41,9,43,11,28,11,53,34,50,35)
    poly(base,31,12,41,12,58,27,48,28)
    poly(ink,37,14,43,14,54,24,47,25)
    poly(shadow,39,15,43,15,51,23,47,23)
    poly(ink,48,35,53,30,71,29,75,35,75,52,52,56)
    poly(dark,50,36,54,32,70,31,73,35,73,49,53,53)
    poly(base,50,36,54,32,70,31,73,35,53,38)
    poly(shadow,54,40,70,37,71,48,55,50)
    poly(ink,57,42,65,40,68,43,67,48,59,49)
    for(let j=0;j<4;j++)poly(ink,35+j*3,28+j*3,37+j*3,30+j*3,40+j*3,42+j*3,38+j*3,40+j*3)
    r(ink,29,5,6,6);r(color,30,5,4,3)
    r(ink,48,26,9,9);r(ink,63,24,8,10)
    r(bright,49,26,7,1);r(bright,64,24,6,1)
    r(color,51,28,4,4);r(color,65,27,4,4)
    if(gun===1){
      poly(ink,34,21,30,12,31,3,49,1,62,14,62,26,54,28)
      r(base,35,4,12,11);r(dark,38,5,8,9)
      r(shadow,43,10,17,15);r(ink,45,12,13,10);r('#8f342b',46,13,11,8)
      r('#ffec5d',50,16,3,2)
    }
  }
  c.restore()
  return sheet
}

// A three-quarter side view exposes the magwell while ducking. The support
// hand and magazine move separately from the receiver and trigger hand.
export function reloadArt(){
  const layer=(paint:(rect:(x:number,y:number,w:number,h:number,f:string)=>void)=>void)=>{
    const cv=document.createElement('canvas')
    cv.width=200;cv.height=214
    const c=cv.getContext('2d')!
    paint((x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)})
    return cv
  }
  const ink='#05081a',base='#434d70',light='#9eaecd',steel='#656e91',dark='#161832',rim='#e2f3ff'
  const grip=layer(r=>{
    for(let i=0;i<147;i++){
      const x=Math.floor(i*.41)
      r(75+x,64+i,36,1,ink)
      r(77+x,64+i,31,1,base)
      r(79+x,64+i,22,1,dark)
      if(i%6<2)r(83+x,64+i,14,1,steel)
      if(i>32){
        r(77+x,64+i,31,1,i<39?'#fff5dc':'#a41832')
        if(i>38)r(83+x,64+i,10,1,'#e83636')
      }
    }
    r(35,32,63,18,ink);r(37,34,59,12,base)
    r(56,45,7,17,ink);r(57,46,3,14,light)
    r(57,60,30,6,ink);r(59,61,26,2,steel)
    r(73,45,5,11,ink);r(70,54,6,4,ink)
    for(let y=0;y<35;y++){
      const x=75+Math.floor(y*.33)
      r(x,46+y,30,1,ink);r(x+3,46+y,24,1,base)
      r(x+4,46+y,7,1,dark)
    }
    r(84,79,31,6,ink);r(86,80,28,2,steel)
    for(let i=0;i<4;i++){
      const x=76+i*4,y=46+i*8
      r(x,y,27,10,ink);r(x+2,y,23,8,base);r(x+4,y,18,2,steel)
      r(x+4,y+6,21,2,dark)
    }
    r(74,38,19,6,ink);r(76,38,14,4,steel)
    r(99,43,9,23,dark);r(100,45,6,10,base)
    r(94,77,22,4,'#619cec')
    for(let i=0;i<10;i++){
      r(98+i,87+i,22,4,ink);r(99+i,87+i,18,2,light)
    }
  })
  const slide=layer(r=>{
    r(28,16,76,23,ink);r(31,13,70,6,ink);r(32,10,6,6,ink);r(91,9,9,7,ink)
    r(30,18,71,16,steel);r(32,15,67,6,light);r(33,15,66,2,rim)
    r(31,23,69,2,light);r(30,33,71,3,dark)
    r(53,16,24,8,ink);r(55,18,18,4,base);r(55,18,13,1,light)
    r(92,11,7,3,'#61e4ff');r(33,11,4,2,'#61e4ff')
    for(let i=0;i<5;i++)for(let j=0;j<12;j++)r(83+i*4-Math.floor(j/4),21+j,2,1,dark)
    r(42,27,15,2,dark);r(60,27,4,2,rim)
  })
  const mag=layer(r=>{
    r(86,78,16,7,ink);r(87,79,13,4,'#fcaf41');r(88,80,11,1,'#fff291')
    for(let j=0;j<39;j++){
      const x=87+Math.floor(j*.35)
      r(x,82+j,21,1,ink);r(x+2,82+j,16,1,base);r(x+4,82+j,2,1,light)
      if(j%6<3)r(x+11,82+j,3,1,ink)
    }
    r(97,119,26,6,ink);r(99,120,23,2,steel)
  })
  const hand=layer(r=>{
    for(let j=0;j<115;j++){
      const x=80-Math.floor(j*.65)
      r(x,99+j,30,1,ink);r(x+2,99+j,25,1,dark);r(x+4,99+j,7,1,base)
      if(j>=24){
        r(x+1,99+j,28,1,j<=30?'#fff2d6':'#b01a25')
        if(j>30)r(x+3,99+j,8,1,'#f8442f')
      }
    }
    r(79,98,26,26,dark)
    for(let i=0;i<4;i++){
      const x=86+i*3,y=99+i*7
      r(x,y,28,9,ink);r(x+2,y+1,23,6,base);r(x+4,y+1,17,1,light)
    }
    for(let i=0;i<16;i++){
      const x=76+i
      r(x,113-i,5,11,ink);r(x,114-i,4,7,steel)
    }
    r(82,102,7,3,light);r(74,113,5,4,base)
  })
  return {grip,slide,mag,hand}
}
