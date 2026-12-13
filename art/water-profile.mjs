// Sample the playable banks and flow times in world space for Blender.
import { generate,height } from '../src/world/terrain.js'
import { streamBed } from '../src/world/flow.js'
import { poolLevel } from '../src/world/cave.js'
generate()
function lake(left,top,w,h,n,m,level){
  return Array.from({length:m+1},(_,j)=>Array.from({length:n+1},(_,i)=>{
    const x=left+w*i/n,z=top+h*j/m
    return [x,level,z,height(x,z)-level]
  }))
}
function course(upper){
  const {pos:p,flow}=streamBed(upper),rows=[]
  for(let i=0;i<p.length;i+=6)rows.push([p[i],p[i+3],p[i+1],p[i+2],flow[i+1]])
  return rows
}
process.stdout.write(JSON.stringify({
  lake:lake(-102,-94.5,198,174.5,66,59,0),
  pond:lake(159,149,52,44,26,22,19),
  river:course(false),creek:course(true),poolLevel
}))
