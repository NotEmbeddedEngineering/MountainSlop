import * as T from 'three'
import { N, step, minX, minZ, size, grid, noise, random, paths, ss, clamp, mix } from './terrain.js'
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(67, 1, 0.065, 3200)
camera.rotation.order = 'YXZ'
export const renderer =
  typeof window === 'undefined'
    ? null
    : new T.WebGLRenderer({
        canvas: document.querySelector('#view'),
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      })
if (renderer) renderer.autoClear = true
T.ColorManagement.enabled = false
const depthRT = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048) })
const sunCam = new T.OrthographicCamera(-112, 112, 112, -112, 1, 640)
const depthMat = new T.MeshBasicMaterial({ side: T.DoubleSide })
const shPos = new T.Vector3(1e4, 0, 0),
  shMatrix = new T.Matrix4(),
  sun = new T.Vector3(-0.84, 0.77, -0.44).normalize()
const texC = document.createElement('canvas')
texC.width = texC.height = 2048
const ctx = texC.getContext('2d')
ctx.fillStyle = '#000'
ctx.fillRect(0, 0, 2048, 2048)
ctx.scale(2048 / size, 2048 / size)
ctx.translate(-minX, -minZ)
ctx.lineCap = ctx.lineJoin = 'round'
for (let path of paths) {
  ctx.beginPath()
  for (let [x, z] of path) ctx.lineTo(x, z)
  for (let [w, c] of [
    [3.5, '#333'],
    [2.65, '#777'],
    [1.95, '#fff'],
  ]) {
    ctx.lineWidth = w
    ctx.strokeStyle = c
    ctx.stroke()
  }
}
const track = new T.CanvasTexture(texC)
track.flipY = false
const p = (t) => ({ value: t })
export const U = {
  time: p(0),
  sun: p(sun),
  night: p(0),
  torch: p(0),
  aim: p(new T.Vector3()),
  eye: p(new T.Vector3()),
  dusk: p(0),
  day: p(0),
  white: p(0),
  shadowMapT: p(depthRT.depthTexture),
  matSun: p(shMatrix),
  track: p(track),
  mirror: p(0),
  shadowOn: p(1),
}
export const common = `
uniform float time,dusk,day,white,mirror;
uniform vec3 sun,aim,eye;
uniform float torch,night;
const vec3 moonDir=normalize(vec3(-.22,.62,-1.));
float beam(vec3 pos){
 vec3 v=pos-eye;float d=length(v),a=dot(v/max(.01,d),aim);
 return torch*(.3*smoothstep(.835,.988,a)+.87*smoothstep(.946,.995,a))*(1.-smoothstep(24.,55.,d))/(1.+.00185*d*d);
}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 q){
 vec2 p=floor(q),f=fract(q); f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p){return noise2(p)*.54+.27*noise2(p*2.15+1.6)+.13*noise2(p*4.45)+.06*noise2(p*9.2);}
vec3 mist(vec3 col,vec3 pos){
 float d=distance(pos,cameraPosition);
 float haze=pow(max(0.,dot(normalize(pos-cameraPosition),sun)),4.);
 float f=1.-exp(-d*(.00132+.00088*haze+.00265*white)*(.72+.60*exp(-abs(pos.y-65.)*.018)));
 vec3 farCol=mix(vec3(.496,.677,.786),vec3(.99,.835,.66),haze);
 farCol=mix(farCol,vec3(.58,.50,.63)+vec3(.30,.105,.0)*haze,dusk);
 farCol=mix(farCol,vec3(.67,.75,.80),white*.72);
 farCol=mix(farCol,vec3(.112,.177,.305),night);
 return mix(col,farCol,clamp(f,0.,.98));
}
`
const vshader = `
uniform float time;
uniform mat4 matSun;
varying vec3 C,P,NS;
varying vec4 shadowCoord;
void main(){
 vec4 local=vec4(position,1.);
 C=color;
 #ifdef USE_INSTANCING
 local=instanceMatrix*local;
 #ifdef USE_INSTANCING_COLOR
 C*=instanceColor;
 #endif
 #endif
 vec4 world=modelMatrix*local;
 P=world.xyz;
 NS=normal;
 #ifdef BREEZE
 float bend=max(0.,position.y);
 #ifdef GRASS
 bend*=.25;
 #else
 bend*=bend*.0009;
 #endif
 P.x+=bend*(sin(P.z*.68+P.x*.42+time*1.77)+.4*sin(P.x*1.2+time*2.8));
 #endif
 shadowCoord=matSun*vec4(P,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const fshader =
  common +
  `
varying vec3 C,P,NS;
varying vec4 shadowCoord;
uniform sampler2D shadowMapT,track;
uniform float shadowOn;
float shadow(float li){
 if(shadowOn<.5)return 1.;
 vec3 proj=shadowCoord.xyz*.5+.5;
 float m=max(abs(proj.x-.5),abs(proj.y-.5));
 if(m>.499||proj.z>1.||proj.z<0.)return 1.;
 float bias=.000235+.00022/max(.12,li);
 float total=0.;
 for(int i=0;i<4;i++){
 vec2 uv=proj.xy+(vec2(float(i%2),float(i/2))-.5)*.00051;
 total+=step(proj.z-bias,textureLod(shadowMapT,uv,0.).r);
 }
 return mix(total*.25,1.,smoothstep(.42,.495,m));
}
void main(){
 if(mirror>.5&&P.y<mirror-1.01)discard;
 #if defined(BREEZE) && !defined(GRASS)
 if(distance(cameraPosition,P)<1.9 && hash(floor(gl_FragCoord.xy))>smoothstep(.75,1.9,distance(cameraPosition,P)))discard;
 #endif
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));
 vec3 c=C;
 #ifdef GROUND
 n=normalize(mix(n,normalize(NS),.38));
 vec2 uv=P.xz+P.y*vec2(.215,-.67);
 float d=distance(P,cameraPosition);
 float grain=noise2(uv*2.8)*.54+noise2(uv*10.4)*.31+noise2(uv*47.2)*.15;
 float crag=fbm(uv*vec2(.29,.82)+grain*.19);
 float str=noise2(vec2(P.x*.31+P.z*.14,P.y*1.25+P.x*.24+crag*.57));
 float rough=crag*.52+grain*.25+str*.23;
 float rock=smoothstep(.22,.49,.95-n.y+rough*.25+smoothstep(66.,126.,P.y)*.45);
 vec3 stone=mix(vec3(.225,.247,.296),vec3(.667,.588,.493),smoothstep(.16,.88,rough));
 stone*=.77+.34*C.g;
 c=mix(c,stone,rock);
 float frost= n.y*.92+rough*.45+.17*crag+P.y*.00305-.115*n.x;
 float snow=smoothstep(1.184,1.30,frost)*smoothstep(123.,186.,P.y);
 c=mix(c,vec3(.91,.952,.993)*(.92+.145*rough),snow);
 vec2 tp=(P.xz-vec2(-480.,-585.)+vec2(rough-.5,grain-.5)*1.3)/960.;
 float road=texture2D(track,clamp(tp,0.,1.)).r;
 float t=smoothstep(.15,.83,road+grain*.34-.15);
 vec3 path=mix(vec3(.53,.373,.21),vec3(.93,.789,.548),rough);
 path=mix(path,stone*1.22,smoothstep(64.,122.,P.y));
 path=mix(path,vec3(.627,.699,.78),snow*.64);
 c=mix(c,path,t*(1.-snow*.39)*.93);
 c*=.81+rough*.34;
 if(white>.01){
  float wet=white*(1.-smoothstep(80.,160.,P.y));
  float spec=pow(max(0.,dot(reflect(normalize(P-cameraPosition),n),sun)),28.);
  c=mix(c,c*vec3(.675,.74,.766)+vec3(.33,.384,.42)*spec,wet);
  c=mix(c,vec3(.91,.935,1.),smoothstep(105.,180.,P.y)*white*max(n.y,0.)*.47);
 }
 float pebble=noise2(uv*64.+grain*.31);
 c*=1.+(pebble-.5)*(.045+.146*rock)*(1.-smoothstep(4.,24.,d));
 float fissure=1.-smoothstep(.004,.033,abs(.455-noise2(uv*vec2(.65,1.2)+noise2(uv*3.)*.075)));
 c*=1.-fissure*.151*rock*(1.-snow)*(1.-smoothstep(5.,29.,d));
 #endif
 #ifdef GRASS
 n=normalize(vec3(n.x*.34,.93,n.z*.31));
 #endif
 float light=max(0.,dot(n,sun));
 float sh=shadow(light);
 vec3 sunCol=mix(vec3(1.,.817,.57),vec3(.88,.9,.89),day);
 vec3 amb=vec3(.408,.482,.652)*(.78+.29*n.y);
 #ifdef BREEZE
 light=light*.8+.17;
 amb*=1.08;
 #endif
 amb=mix(amb,vec3(.295,.35,.55)*(.77+.3*n.y),dusk);
 sunCol=mix(sunCol,vec3(1.,.44,.27),dusk);
 vec3 lighting=amb+sunCol*(light*sh*.92);
 lighting=mix(lighting,vec3(.66,.745,.8)*(.74+.32*n.y),white*.77);
 lighting=mix(lighting,vec3(.105,.156,.269)+vec3(.16,.225,.34)*max(0.,dot(n,moonDir))*(1.-white*.66),night);
 lighting+=beam(P)*vec3(1.,.876,.66)*(.54+.68*max(0.,dot(n,normalize(eye-P))));
 lighting+=night*vec3(.85,.45,.17)*(1.-smoothstep(.2,6.,distance(P,vec3(62.,6.9,46.6))));
 c*=lighting;
 float fireDist=min(distance(P,vec3(62.,6.05,39.87)),distance(P,vec3(66.,3.91,291.)));
 c+=C*vec3(1.,.51,.155)*(.77+.115*sin(time*8.)+.038*sin(time*19.))*(1.-smoothstep(.0,6.6,fireDist));
 #ifdef GLOW
 c=max(c,C*(1.+dusk*.25));
 #endif
 if(P.x>55.1&&P.x<68.91&&P.z>37.4&&P.z<46.1&&P.y<7.9){
  float lamp=length(vec3(abs(P.x-62.)-3.96,P.y-6.91,P.z-42.));
  c+=C*vec3(.99,.713,.421)*(.16+.48*exp(-lamp*.59));
 }
 vec3 finalColor=mist(c,P);
 if(white>.03){
  float streak=white*.34*smoothstep(30.,128.,length(P-cameraPosition))*exp(-abs(P.y-99.-33.*noise2(.016*P.xz+time*.023))*.043);
  finalColor=mix(finalColor,vec3(.72,.79,.817)*(1.-dusk*.25-night*.49),streak);
 }
 #ifdef DISTANT
 float horizon=smoothstep(528.,1100.,length(P.xz+vec2(0.,99.)));
 float cloud=(.18+.53*white)*exp(-abs(P.y-122.-33.*noise2(.009*P.xz+time*.007))*.019);
 vec3 airTint=mix(vec3(.683,.788,.815),vec3(.69,.492,.53),dusk);
 finalColor=mix(finalColor,airTint*(1.-night*vec3(.84,.68,.49)),.35*horizon+cloud);
 #endif
 gl_FragColor=vec4(finalColor,1.);
}`
export function mat(defines = {}) {
  return new T.ShaderMaterial({
    defines,
    uniforms: U,
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: vshader,
    fragmentShader: fshader,
  })
}
export const basic = mat(),
  glow = mat({ GLOW: 1 }),
  leaf = mat({ BREEZE: 1 }),
  grass = mat({ BREEZE: 1, GRASS: 1 })
const sky = new T.Mesh(
  new T.SphereGeometry(2300, 42, 24),
  new T.ShaderMaterial({
    uniforms: U,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
varying vec3 ray;
void main(){
 ray=position;
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
}`,
    fragmentShader:
      common +
      `
varying vec3 ray;
void main(){
 vec3 rd=normalize(ray);
 float y=max(.001,rd.y), a=max(0.,dot(rd,sun));
 vec3 hor=mix(vec3(.965,.84,.672),vec3(.697,.846,.946),day);
 vec3 top=mix(vec3(.042,.355,.603),vec3(.06,.338,.661),day);
 hor=mix(hor,vec3(.971,.55,.37),dusk);
 top=mix(top,vec3(.052,.073,.23),dusk);
 vec3 col=mix(hor,top,1.-exp(-y*3.4));
 col+=vec3(.38,.258,.101)*pow(a,6.);
 col+=vec3(1.,.74,.35)*(.23*pow(a,50.)+.48*pow(a,650.));
 col=mix(col,vec3(1.5,1.39,1.09),smoothstep(.99923,.99946,a));
 if(rd.y>.008){
 vec2 p=rd.xz/(y+.04)*1.24+vec2(.006*time,1.);
 float val=fbm(p*1.94+fbm(p*2.6)*1.13);
 float mask=smoothstep(.534,.67,val)*smoothstep(.01,.18,y);
 vec3 cloud=mix(vec3(.708,.769,.808),vec3(1.,.963,.84),smoothstep(.53,.72,val)+pow(a,6.)*.35);
 cloud=mix(cloud,vec3(.893,.51,.51)*(.5+val*.66),dusk);
 col=mix(col,cloud,mask*.94);
 float streak=fbm((p+2.)*vec2(.64,4.73));
 col+=.148*smoothstep(.532,.745,streak)*smoothstep(.08,.27,y)*(1.-dusk);
 float stars=hash(floor(rd.xz*590./y));
 col+=step(.99956,stars)*smoothstep(.3,.88,y)*dusk*.64;
 }
 col=mix(col,vec3(.413,.51,.575)+.172*fbm(rd.xz/(y+.15)*3.+time*.008),white*.9);
 if(night>0.){
 float r=distance(rd,moonDir);
 vec3 skyBlue=mix(vec3(.172,.249,.411),vec3(.012,.026,.097),1.-exp(-y*3.1));
 vec2 st=rd.xz/(y+.75)*126.;
 vec2 id=floor(st);float j=hash(id);
 float rad=length(fract(st)-.2-.6*vec2(hash(id+9.),hash(id-5.)));
 float star=(1.-smoothstep(.0,.114+.058*j,rad))*smoothstep(.901,.997,j);
 skyBlue+=vec3(.79,.88,1.)*star*(.74+.16*sin(time*1.83+j*172.))*smoothstep(.06,.39,y);
 skyBlue+=vec3(.32,.54,.91)*(.29*exp(-r*4.8)+.53*exp(-r*22.));
 skyBlue=mix(skyBlue,vec3(.96,.982,1.)-.18*smoothstep(.44,.8,fbm(rd.xy*124.)),1.-smoothstep(.033,.035,r));
 float clouds=fbm(rd.xz/(y+.085)*2.55+vec2(time*.007,1.));
 skyBlue=mix(skyBlue,vec3(.133,.184,.302)*(.64+clouds*.51),mix(.49*smoothstep(.55,.78,clouds),.95,white));
 col=mix(col,skyBlue,night);
 }
 gl_FragColor=vec4(col,1.);
}`,
  })
)
sky.frustumCulled = false
sky.renderOrder = -15
scene.add(sky)
export function makeGround() {
  const material = mat({ GROUND: 1 }),
    farMaterial = mat({ GROUND: 1, DISTANT: 1 }),
    rng = random(298)
  // Tiled buffers retain their shared edges and can be culled piecemeal.
  const cols = new Float32Array(N * N * 3)
  const c = new T.Color(),
    meadow = new T.Color(0x779345),
    gold = new T.Color(0xd0ab56),
    forest = new T.Color(0x345c39),
    dirt = new T.Color(0xb19468)
  for (let j = 0, k = 0; j < N; j++)
    for (let i = 0; i < N; i++, k++) {
      let x = minX + i * step,
        z = minZ + j * step,
        y = grid[k],
        v =
          noise(x * 0.041 + 9, z * 0.041) * 0.46 +
          noise(x * 0.134, z * 0.134) * 0.22 +
          noise(x * 0.014, z * 0.014) * 0.44
      c.copy(meadow)
        .lerp(gold, clamp(0.19 + v * 0.93))
        .lerp(forest, clamp(0.1 - v * 0.9))
      c.lerp(dirt, ss(74, 114, y + v * 22) * 0.9).lerp(dirt, ss(1.85, -0.56, y + v * 0.52) * 0.84)
      c.multiplyScalar(0.905 + 0.105 * noise(x * 0.085, z * 0.082) + 0.135 * rng()).toArray(cols, k * 3)
    }
  for (let z = 0; z < N - 1; z += 80)
    for (let x = 0; x < N - 1; x += 80) {
      const pos = [],
        col = [],
        nor = [],
        ind = []
      for (let j = 0; j <= 80; j++)
        for (let i = 0; i <= 80; i++) {
          let k = (z + j) * N + x + i,
            id = j * 81 + i
          pos.push(minX + (x + i) * step, grid[k], minZ + (z + j) * step)
          col.push(cols[k * 3], cols[k * 3 + 1], cols[k * 3 + 2])
          nor.push(
            (grid[k - 1] ?? grid[k]) - (grid[k + 1] ?? grid[k]),
            step * 2,
            (grid[k - N] ?? grid[k]) - (grid[k + N] ?? grid[k])
          )
          if (i < 80 && j < 80) ind.push(id, id + 81, id + 1, id + 1, id + 81, id + 82)
        }
      let g = geometry(pos, col, ind)
      g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
      scene.add(new T.Mesh(g, material))
    }
  // Three distant ranges surround the walkable valley.
  for (let ring = 0; ring < 3; ring++) {
    const pos = [],
      col = [],
      ind = [],
      segs = 860
    for (let i = 0; i <= segs; i++) {
      let a = (i * Math.PI * 2) / segs,
        u = Math.cos(a),
        v = Math.sin(a)
      const ridge = (f, h) => noise(u * f + 22 * ring, v * f + 112) * h
      let top = 74 + ring * 88 + ridge(4, 109) + ridge(10, 52) + ridge(44, 13) + ridge(118, 7)
      for (let j = 0; j <= 22; j++) {
        let t = j / 22,
          r = 396 + ring * 272 + t * (526 + ridge(15, 89)),
          h =
            mix(-31, top, t) +
            noise(u * 28 + j * 0.15, v * 28 + j * 0.23) * 30 +
            noise(u * 88, v * 88 + j * 0.54) * 9
        pos.push(r * u, h, r * v - 99)
        let k = i * 23 + j
        c.setHex(h > top * 0.75 && top > 230 ? 0xffffff : 0x536e85)
          .multiplyScalar(0.82 + rng() * 0.26)
          .toArray(col, 3 * k)
        if (i < segs && j < 22) ind.push(k, k + 1, k + 23, k + 23, k + 1, k + 24)
      }
    }
    let g = geometry(pos, col, ind)
    g.computeVertexNormals()
    scene.add(new T.Mesh(g, farMaterial))
  }
}
export function geometry(pos, col, ind) {
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  if (col) g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  if (ind) g.setIndex(ind)
  return g
}
export function shadows(force = false) {
  if (!force && shPos.distanceTo(camera.position) < 38) return
  shPos.copy(camera.position)
  sunCam.position.copy(shPos).addScaledVector(sun, 312)
  sunCam.lookAt(shPos)
  sunCam.updateMatrixWorld()
  shMatrix.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse)
  scene.overrideMaterial = depthMat
  renderer.setRenderTarget(depthRT)
  U.shadowMapT.value = null
  let skip = []
  scene.traverseVisible((o) => {
    if (o.userData.noShadow || o === sky) {
      o.visible = false
      skip.push(o)
    }
  })
  renderer.render(scene, sunCam)
  for (let o of skip) o.visible = true
  scene.overrideMaterial = null
  renderer.setRenderTarget(null)
  U.shadowMapT.value = depthRT.depthTexture
}
export function lighting(t, cloud) {
  U.night.value = ss(1, 1.34, t)
  t = Math.min(t, 1)
  U.dusk.value = ss(0.53, 1, t)
  U.day.value = ss(0.51, 0, t)
  U.white.value = cloud
  let angle = 0.98 - 0.72 * t
  sun.set(-0.86, angle, -0.44).normalize()
}
export function resize(quality = 1) {
  const w = innerWidth,
    h = innerHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      [0.78, 1.2, 1.8][quality],
      Math.sqrt([1150000, 2350000, 4800000][quality] / (w * h))
    )
  )
  renderer.setSize(w, h, false)
}
