import { currentAt } from '../world/flow.js'
import { poolLevel } from '../world/cave.js'
import * as T from 'three'
import { random, ground, height, water, riverY, slope } from '../world/terrain.js'
import { scene, geometry, U } from './view.js'
const rng = random(83851)
let drops,
  index = 0
const states = []
export function skyEffects() {
  let p = [],
    id = [],
    uv = []
  for (let i = 0; i < 7600; i++) {
    const x = rng(),
      y = rng(),
      z = rng(),
      k = i * 4
    for (let j = 0; j < 4; j++) p.push(x, y, z)
    uv.push(-1, 0, 1, 0, -1, 1, 1, 1)
    id.push(k, k + 1, k + 2, k + 1, k + 2, k + 3)
  }
  const g = geometry(p, null, id)
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const fx = new T.ShaderMaterial({
    uniforms: U,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
 uniform float time,white,mirror,torch;
 uniform vec3 aim;
 varying float alpha;varying vec2 particle;
 void main(){
  float snow=smoothstep(83.,174.,cameraPosition.y);
  float seed=fract(position.x*63.1+position.z*17.73);
  vec3 volume=vec3(40.,27.,40.);
  vec3 fall=vec3(1.42+.45*seed,mix(-13.-6.*seed,-1.69-seed,snow),.82+.24*position.y);
  float phase=time*.73+position.y*55.;
  vec3 q=position*volume+time*fall;
  q.x+=1.17*sin(time*.95)+(.11+snow*.79)*sin(phase);
  q.z+=.48*sin(time*.41)+snow*.72*cos(phase);
  fall.x+=1.11*cos(time*.95)+.73*(.11+snow*.79)*cos(phase);
  fall.z+=.197*cos(time*.41)-snow*.526*sin(phase);
  vec3 p=mod(q-cameraPosition+volume*.5,volume)-volume*.5;
  vec3 world=cameraPosition+p;
  float d=length(p);
  float mask=(1.-smoothstep(9.,19.,d))*smoothstep(.81,2.3,d)*(1.-smoothstep(10.,13.4,abs(p.y)));
  if(abs(world.x-62.)<8.05&&world.z>37.&&world.z<49.6&&world.y<7.9)mask=0.;
  if(length(world.xz-vec2(-180.,175.))<5.55&&world.y<64.62)mask=0.;
  if(mirror>.5)mask=0.;
  float size=mix(.0052,.026,snow)*(.52+.92*position.z);
  alpha=white*mix(.27,.78,snow)*mask*(.46+.76*seed);
  alpha*=1.+torch*1.37*smoothstep(.91,1.,dot(p/max(d,.01),aim));
  vec4 view=viewMatrix*vec4(world+fall*uv.y*mix(.012+.013*seed,.001,snow),1.);
  particle=vec2(uv.x,uv.y*2.-1.);
  vec2 slope=(viewMatrix*vec4(fall,0.)).xy;
  vec2 right=normalize(vec2(-slope.y,slope.x)+.0001);
  view.xy+=(mix(right,vec2(1.,0.),snow)*uv.x+vec2(0.,particle.y*snow*.87))*size;
  gl_Position=projectionMatrix*view;
 }`,
    fragmentShader: `varying float alpha;varying vec2 particle;uniform float dusk,night;
 void main(){gl_FragColor=vec4(vec3(.83,.901,1.)*(1.-dusk*.25-night*.22),alpha*(1.-smoothstep(.59,1.08,length(particle))));}`,
  })
  drops = new T.Mesh(g, fx)
  drops.userData.noShadow = true
  drops.frustumCulled = false
  scene.add(drops)
  // A short-lived trail of footprints in soft snow and ripples in shallow water.
  for (let i = 0; i < 36; i++) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        uniforms: { age: { value: 0 }, wet: { value: 0 } },
        depthWrite: false,
        transparent: true,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `
    varying vec2 v;uniform float age,wet;
    void main(){
     vec2 q=v-.5;
     if(wet>.5){
      float a=length(q);
      float ring=(1.-smoothstep(.0,.015,abs(a-age*.495))+.6*(1.-smoothstep(0.,.008,abs(a-age*.35))));
      gl_FragColor=vec4(.857,.96,1.,ring*.59*(1.-age));
     }else{
      vec2 p=vec2(q.x,q.y+.013);
      float shoe=length(vec2(p.x*1.29,max(0.,abs(p.y)-.19)));
      float alpha=(1.-smoothstep(.21,.291,shoe))*(1.-smoothstep(.62,1.,age));
      float tread=smoothstep(.35,.52,abs(fract((p.y+.04*abs(p.x))*9.)-.5));
      gl_FragColor=vec4(.144,.25,.32,alpha*(.31-.105*tread));
     }
    }`,
      })
    )
    mesh.visible = false
    mesh.userData.noShadow = true
    scene.add(mesh)
    states.push({ mesh, start: -100, life: 1 })
  }
}
export function trace(p, t, wet) {
  if (p.underground && !wet) return
  const side = index % 2 ? 1 : -1
  let x = p.x + Math.cos(p.yaw) * side * 0.134,
    z = p.z - Math.sin(p.yaw) * side * 0.134,
    y = ground(x, z)
  if (!wet && (y < 138 || slope(x, z) > 2.26)) return
  const a = states[index]
  index = (index + 1) % states.length
  let o = a.mesh
  o.visible = true
  a.start = a.last = t
  a.drifting = wet && !p.underground && currentAt(x, z).z > 0
  a.life = wet ? 1.32 : 37
  o.material.uniforms.wet.value = wet ? 1 : 0
  o.material.uniforms.age.value = 0
  if (wet) {
    o.position.set(x, (p.underground ? poolLevel : water(x, z)) + 0.062, z)
    o.rotation.set(-Math.PI / 2, 0, 0)
    o.scale.set(2.45, 2.45, 2.45)
  } else {
    let dx = height(x + 0.11, z) - height(x - 0.11, z),
      dz = height(x, z + 0.11) - height(x, z - 0.11)
    let n = new T.Vector3(-dx, 0.22, -dz).normalize()
    let dir = new T.Vector3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)).projectOnPlane(n).normalize()
    let rot = new T.Matrix4().makeBasis(new T.Vector3().crossVectors(dir, n).normalize(), dir, n)
    o.quaternion.setFromRotationMatrix(rot)
    o.position.set(x, y + 0.017, z)
    o.scale.set(0.32, 0.391, 0.41)
  }
}
export function weatherFrame(t) {
  drops.visible = U.white.value > 0.008 && U.cave.value < 0.08
  for (let a of states) {
    if (!a.mesh.visible) continue
    let age = (t - a.start) / a.life
    a.mesh.material.uniforms.age.value = age
    if (age > 1) a.mesh.visible = false
    else if (a.drifting) {
      const pos = a.mesh.position
      const current = currentAt(pos.x, pos.z)
      const dt = t - a.last
      a.last = t
      pos.x += current.x * dt
      pos.z += current.z * dt
      pos.y = riverY(pos.z) + 0.062
      a.mesh.rotation.x = -Math.PI / 2 - Math.atan2(riverY(pos.z + 0.45) - riverY(pos.z - 0.45), 0.9)
    }
  }
}
export function clearTraces() {
  for (let a of states) a.mesh.visible = false
}
