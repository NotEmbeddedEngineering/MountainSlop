import * as T from 'three'
import {
  ss,
  clamp,
  mix,
  hyp,
  random,
  noise,
  riverY,
  riverX,
  riverW,
  creekX,
  creekY,
  height,
  water,
  grid,
  N,
} from './terrain.js'
import { scene, camera, geometry, U, common, renderer } from './view.js'
import { Batch } from './nature.js'
const refl = new T.PerspectiveCamera(),
  target = new T.WebGLRenderTarget(720, 460),
  group = new T.Group()
group.userData.noShadow = true
scene.add(group)
const tex = new T.DataTexture(new Uint8Array(N * N), N, N, T.RedFormat)
tex.minFilter = tex.magFilter = T.LinearFilter
tex.needsUpdate = true
const rng = random(5516),
  WU = {
    ...U,
    ref: { value: target.texture },
    depth: { value: tex },
    matrixRefl: { value: new T.Matrix4() },
    plane: { value: 0 },
    withRef: { value: 0 },
  }
const material = new T.ShaderMaterial({
  uniforms: WU,
  side: T.DoubleSide,
  vertexShader: `
varying vec3 P;
varying vec4 screen;
uniform mat4 matrixRefl;
void main(){
 P=position;
 screen=matrixRefl*vec4(position,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`,
  fragmentShader:
    common +
    `
varying vec3 P;
varying vec4 screen;
uniform sampler2D ref,depth;
uniform float withRef,plane;
void main(){
 vec3 toEye=normalize(cameraPosition-P);
 vec2 p=P.xz;
 float d=distance(P,cameraPosition);
 float deep=texture2D(depth,((p+vec2(480.,585.))/1.5+.5)/641.).r*10.-1.;
 float pond=step(154.,p.x);float river=smoothstep(74.,89.,abs(p.y))*(1.-pond);
 float t=time*(.36+river*1.54);
 vec2 uv=p*vec2(.55,1.8)-vec2(.52*t,t);
 float wave=noise2(uv)+.38*noise2(uv*2.85+1.6*t)-.69;
 float fine=noise2(uv*vec2(4.,6.)-t);
 vec2 wobble=vec2(wave,noise2(uv+2.17)-.5);
 vec3 reflCol=vec3(.282,.456,.474)-dusk*vec3(.10,.29,.26);
 vec2 sampleUV=screen.xy/screen.w*.5+.5+wobble*vec2(.021,.036)+.014*(fine-.5);
 if(withRef>.5&&abs(plane-P.y)<2.&&river<.99&&screen.w>0.)reflCol=mix(reflCol,texture2D(ref,clamp(sampleUV,.002,.998)).rgb,smoothstep(.0,.08,min(min(sampleUV.x,sampleUV.y),min(1.-sampleUV.x,1.-sampleUV.y)))*(1.-river));
 float f=pow(1.-max(0.,toEye.y),3.7);
 vec3 base=mix(vec3(.243,.647,.571),vec3(.011,.405,.441),smoothstep(.0,4.7,deep));
 base=mix(base,vec3(.105,.373,.296)+.099*wave,pond*.68);
 base+=wave*.066+fine*.041;
 base*=1.-dusk*.56;
 vec3 c=mix(base,reflCol,clamp(.14+f*.83+.09*wave,.12,.87));
 float lace=1.-smoothstep(.0,.21,abs(deep+.06*cos(time*1.85+wave*6.)-.068));
 c+=lace*(.1+.36*fine);
 float whitewater=smoothstep(.78,.97,fine*.35+.46+wave*.57);
 c+=vec3(.435,.49,.5)*whitewater*river;
 float dst=length((P.xz-vec2(-21.,-87.))*vec2(.73,1.17));
 float foam=(1.-smoothstep(2.,11.,dst))*smoothstep(.26,.64,fine*.45+.22*wave+.2*sin(dst*4.-time*6.+wave*2.)+.137);
 c=mix(c,vec3(.834,.96,1.)*(1.-dusk*.56),foam);
 c*=1.-river*dusk*.39;
 float glint=smoothstep(.66,.84,wave*.53+fine*.53)*(.34+.68*f);
 c+=vec3(1.,.98,.83)*glint;
 vec3 reflected=reflect(-toEye,normalize(vec3(wobble.x*.29,1.,wobble.y*.29)));
 c+=vec3(1.,.83,.55)*pow(max(0.,dot(reflected,sun)),120.);
 if(white>.02&&d<42.){
 vec2 cell=p*2.7;
 float phase=fract(time*1.72+hash(floor(cell)));
 float ring=1.-smoothstep(.0,.053,abs(length(fract(cell)-.5)-phase*.48));
 c+=vec3(.35,.454,.48)*ring*(1.-phase)*white*(1.-smoothstep(19.,42.,d));
 }
 c*=1.-night*vec3(.69,.49,.25);
 c+=vec3(.45,.64,.89)*pow(max(0.,dot(reflected,moonDir)),94.)*night*(1.-white);
 c+=vec3(.22,.31,.29)*beam(P)*(.5+fine);
 gl_FragColor=vec4(mist(c,P),1.);
}`,
})
let spray, fallMat
export function makeWater() {
  for (let i = 0; i < grid.length; i++) {
    const x = (i % N) * 1.5 - 480,
      z = Math.floor(i / N) * 1.5 - 585
    tex.image.data[i] = clamp((water(x, z) - grid[i] + 1) * 25.5, 0, 255)
  }
  tex.needsUpdate = true
  let lake = new T.Mesh(
    geometry([-102, 0, -94.5, 96, 0, -94.5, -102, 0, 80, 96, 0, 80], null, [0, 2, 1, 1, 2, 3]),
    material
  )
  group.add(lake)
  group.add(
    new T.Mesh(
      geometry([159, 19, 149, 211, 19, 149, 159, 19, 193, 211, 19, 193], null, [0, 2, 1, 1, 2, 3]),
      material
    )
  )
  for (let creek of [false, true]) {
    let pp = [],
      ii = []
    for (let i = 0; i <= (creek ? 78 : 298); i++) {
      const z = i + (creek ? -175 : 77),
        x = creek ? creekX(z) : riverX(z),
        w = creek ? 4.7 : riverW(z) + 2.4,
        y = creek ? creekY(z) : riverY(z)
      pp.push(x - w, y, z, x + w, y, z)
      let k = 2 * i
      if (i) ii.push(k - 2, k, k - 1, k, k + 1, k - 1)
    }
    group.add(new T.Mesh(geometry(pp, null, ii), material))
  }
  const rock = new Batch()
  for (let i = 0; i < 82; i++) {
    let sign = rng() < 0.5 ? 1 : -1,
      r = 1.5 + rng() * 4.1,
      x = -21 + sign * (r + 3.3 + rng() * 12),
      y = rng() * 31,
      z = -94 - ss(4, 31, y) * 4 + rng() * 2.5
    rock.rock(
      x,
      y,
      z,
      r,
      2.4 * r,
      r * 0.83,
      new T.Color(0x696561).multiplyScalar(0.64 + rng() * 0.65),
      0.14,
      0.28,
      rng() * 0.3
    )
  }
  rock.mesh()
  fallMat = new T.ShaderMaterial({
    uniforms: U,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
 varying vec3 P;varying vec2 v;uniform float time;
 void main(){
 P=position;v=uv;
 P.x+=.12*sin(2.3*P.y+time*3.+P.x*4.)*v.y;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
    fragmentShader:
      common +
      `
 varying vec3 P;varying vec2 v;
 void main(){
 float f=noise2(vec2(v.x*25.,v.y*6.-time*2.7));
 float s=noise2(vec2(v.x*56.+.4*f,v.y*11.-time*6.4));
 float a=(.52+f*.45+s*.29)*smoothstep(.0,.19,min(v.x,1.-v.x)+.102*(f-.5));
 vec3 c=mix(vec3(.43,.75,.79),vec3(.97,.991,1.),.56*f+.54*s+.21*v.y);
 gl_FragColor=vec4(mist(c*(1.-dusk*.52-night*.26+beam(P)*.7),P),a);
 }`,
  })
  for (let i = 0; i < 5; i++) {
    let pp = [],
      coord = [],
      ii = [],
      off = i == 0 ? 0 : (rng() - 0.5) * 7
    for (let j = 0; j <= 32; j++) {
      let t = j / 32,
        w = i == 0 ? 3.77 + t * 1.53 : 0.54 + rng() * 0.8
      let y = 36.22 - 37 * t * t,
        z = -99 + t * 11 + i * 0.32
      pp.push(-21 + off - w, y, z, -21 + off + w, y, z)
      coord.push(0, t, 1, t)
      let k = 2 * j
      if (j) ii.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
    let g = geometry(pp, null, ii)
    g.setAttribute('uv', new T.Float32BufferAttribute(coord, 2))
    let ribbon = new T.Mesh(g, fallMat)
    ribbon.userData.noShadow = true
    scene.add(ribbon)
  }
  const points = []
  for (let i = 0; i < 355; i++) points.push(rng() * 2 - 1, rng(), rng())
  spray = new T.Points(
    geometry(points),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      vertexShader: `
 uniform float time;
 varying float a;
 void main(){
 float t=fract(position.y+time*.52);
 vec3 p=vec3(-21.+position.x*(4.4+t*3.1),.31+t*(1.-t)*15.*position.z,-88.75+position.z*5.+t*4.);
 vec4 q=viewMatrix*vec4(p,1.);
 a=.48*(1.-t);
 gl_PointSize=clamp(990./(-q.z),1.,129.);
 gl_Position=projectionMatrix*q;
 }`,
      fragmentShader: `varying float a;uniform float dusk,night;
 void main(){gl_FragColor=vec4(vec3(.91,.967,.99)*(1.-.56*dusk-.24*night),a*(1.-smoothstep(.18,.5,length(gl_PointCoord-.5))));}`,
    })
  )
  spray.frustumCulled = false
  spray.userData.noShadow = true
  scene.add(spray)
}
let tick = 0
export function reflection(q, force = false) {
  let pos = camera.position
  if (pos.length() > 335 || q === 0) {
    WU.withRef.value = 0
    return
  }
  if (!force && ++tick % [4, 3, 2][q] !== 0 && WU.withRef.value > 0) return
  let w = q == 1 ? 648 : 1056,
    h = Math.round(w / camera.aspect)
  if (target.width !== w || target.height !== h) target.setSize(w, h)
  const plane = hyp(pos.x - 185, pos.z - 171) < 73 ? 19 : 0
  WU.plane.value = plane
  refl.position.set(pos.x, 2 * plane - pos.y, pos.z)
  refl.rotation.set(-camera.rotation.x, camera.rotation.y, -camera.rotation.z, 'YXZ')
  refl.projectionMatrix.copy(camera.projectionMatrix)
  refl.updateMatrixWorld()
  WU.matrixRefl.value.multiplyMatrices(refl.projectionMatrix, refl.matrixWorldInverse)
  U.mirror.value = 1 + plane
  group.visible = false
  renderer.setRenderTarget(target)
  renderer.render(scene, refl)
  renderer.setRenderTarget(null)
  group.visible = true
  U.mirror.value = 0
  WU.withRef.value = 1
}
