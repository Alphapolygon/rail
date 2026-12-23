import test from 'node:test'
import assert from 'node:assert/strict'
import {atlasWidth,tiles} from '../src/atlas'

test('all world surfaces have private texture space inside the atlas',()=>{
  const surfaces=Object.entries(tiles)
  for(const [i,[name,[x,y,w,h]]] of surfaces.entries()){
    assert.ok(x>=0 && y>=0 && x+w<=atlasWidth && y+h<=atlasWidth,name)
    for(const [other,[a,b,u,v]] of surfaces.slice(i+1)){
      assert.ok(x+w<=a || a+u<=x || y+h<=b || b+v<=y,name+' overlaps '+other)
    }
  }
})
