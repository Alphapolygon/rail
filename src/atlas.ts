// All UV rectangles are in pixels until the geometry is uploaded.
export const atlasWidth=1024
export const tiles={
  brick:[0,0,64,64],road:[64,0,64,64],steel:[128,0,64,64],concrete:[192,0,64,64],
  caution:[256,0,64,64],vent:[320,0,64,64],crate:[384,0,64,64],metal:[448,0,64,64],
  black:[512,0,16,16],pink:[528,0,16,16],blue:[544,0,16,16],gold:[560,0,16,16],stripe:[576,0,64,64],
  window:[0,64,128,128],office:[128,64,128,128],door:[256,64,128,128],roof:[384,64,128,128],
  led:[512,64,64,64],panel:[576,64,64,64],tower:[640,0,128,256],
  hotel:[768,0,64,256],arrow:[832,0,64,128],ad:[896,0,128,192],
  snow:[0,192,64,64],ice:[64,192,64,64],candy:[128,192,64,64],
  gift:[192,192,64,64],fir:[256,192,64,64],green:[320,192,32,32],
  bow:[352,192,64,64],frost:[416,192,64,64],red:[480,192,32,32],
  purple:[512,192,32,32],white:[544,192,32,32],sleigh:[576,192,64,64],
  armory:[512,128,128,32],bounty:[512,160,128,32],
  second:[832,192,192,32],third:[832,224,192,32],
  city:[0,256,1024,512],
  sign:[0,768,512,80],marquee:[0,848,512,32], shop:[512,768,256,80], floor:[768,768,256,256],
  notice:[512,848,128,128],big:[0,880,512,144],poster:[640,848,128,176]
}
export type Tile=keyof typeof tiles
