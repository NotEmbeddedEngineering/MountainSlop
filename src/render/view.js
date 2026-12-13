import * as T from 'three'
import { N, step, minX, minZ, size, grid, noise, random, paths, ss, clamp } from '../world/terrain.js'
import { directions } from '../world/sky.js'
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
// A separate tree layer keeps off-screen shadow casters independent of the player's gaze.
export const treeShadowLayer = 1
sunCam.layers.enable(treeShadowLayer)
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
import { needleFan, leafClusters } from './sprays.js'
import { createSurfaceAtlas, surfaceFunctions, surfaceShader } from './surfaces.js'
export const U = {
  surfaceAtlas: p(createSurfaceAtlas()),
  needleMap: p(needleFan()),
  leafMap: p(leafClusters()),
  cave: p(0),
  fireLight: p(new T.Vector4(0, 0, 0, 0)),
  time: p(0),
  sun: p(sun),
  moonDir: p(new T.Vector3()),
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
uniform vec3 moonDir;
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
#ifdef NEEDLES
varying vec2 fanUV;
#endif
#ifdef WOODLAND
uniform vec3 eye;
varying vec3 treePos;
#endif
varying vec3 C,P,NS;
varying vec4 shadowCoord;
void main(){
 vec4 local=vec4(position,1.);
 C=color;
 #ifdef NEEDLES
 fanUV=uv;
 #endif
 #ifdef USE_INSTANCING
 #ifdef FLUTTER
 // Each leaf has a fixed landing point, so walking or changing the zoom
 // never moves the airborne litter with the camera.
 vec3 landing=instanceMatrix[3].xyz;
 float seed=fract(dot(landing.xz,vec2(.429,.837)));
 float age=fract(time*(.062+.035*seed)+seed*31.);
 float glide=min(1.,age*1.28);
 float sway=time*(3.25+seed)+72.*seed;
 float flutter=1.-smoothstep(.88,1.,glide);
 float roll=(1.1*sin(sway)+age*14.)*flutter;
 local.yz=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*local.yz;
 local.xyz*=smoothstep(0.,.07,age)*(1.-smoothstep(.91,1.,age));
 #endif
 local=instanceMatrix*local;
 #ifdef FLUTTER
 local.y+=(1.-glide)*(5.7+seed*1.6)+.14*sin(sway*1.7)*flutter;
 local.xz+=vec2(.64*sin(sway*.85)-1.4*(1.-glide),.46*cos(sway*.79))*flutter;
 #endif
 #ifdef USE_INSTANCING_COLOR
 C*=instanceColor;
 #endif
 #endif
 vec4 world=modelMatrix*local;
 P=world.xyz;
 NS=normal;
 #ifdef WOODLAND
 treePos=position;
 #ifdef FALLEN
 treePos=position.yxz;
 #endif
 #endif
 #ifdef ROCK
 NS=mat3(modelMatrix)*normal;
 #endif
 #ifdef BREEZE
 float bend=max(0.,position.y);
 #ifdef GRASS
 bend*=.25;
 #else
 // Lift low boughs and bend their tips back towards the trunk as the
 // walker brushes past. The real eye also drives the reflected view.
 vec2 branch=P.xz-instanceMatrix[3].xz;
 float flex=smoothstep(.4,1.38,length(position.xz))*smoothstep(.48,1.36,position.y);
 float touch=flex*(1.-smoothstep(.35,2.1,distance(eye,P)));
 P.y+=.97*touch;
 P.xz-=branch*(.23*touch);
 bend=bend*bend*.00064+.048*flex;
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
#ifdef BROADLEAF
uniform sampler2D leafMap;
#endif
#ifdef NEEDLES
uniform sampler2D needleMap;
varying vec2 fanUV;
#endif
#ifdef WOODLAND
varying vec3 treePos;
#endif
${surfaceFunctions}
float shadow(float li){
 if(shadowOn<.5)return 1.;
 vec3 proj=shadowCoord.xyz*.5+.5;
 float m=max(abs(proj.x-.5),abs(proj.y-.5));
 if(m>.499||proj.z>1.||proj.z<0.)return 1.;
 float bias=.000235+.00022/max(.12,li);
 // Bilinear comparison weights keep the penumbra continuous between texels.
 vec2 st=proj.xy*2048.-.5;
 vec2 f=fract(st);
 vec2 p=(floor(st)+.5)/2048.;
 vec2 s=vec2(1./2048.,0.);
 vec4 depths=vec4(textureLod(shadowMapT,p,0.).r,
   textureLod(shadowMapT,p+s,0.).r,textureLod(shadowMapT,p+s.yx,0.).r,
   textureLod(shadowMapT,p+s.xx,0.).r);
 vec4 shade=step(vec4(proj.z-bias),depths);
 float total=mix(mix(shade.x,shade.y,f.x),mix(shade.z,shade.w,f.x),f.y);
 return mix(total,1.,smoothstep(.42,.495,m));
}
void main(){
 if(mirror>.5&&P.y<mirror-1.01)discard;
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));
 vec3 c=C;
 float coverage=1.;
 #ifdef BROADLEAF
 vec2 sprig=treePos.xy+treePos.z*vec2(.68,-.52);
 vec4 canopy=texture2D(leafMap,sprig*.33);
 // In both Blender leaf palettes the green channel exceeds blue by at
 // least a quarter of its value. The bark and twigs are near neutral.
 float foliage=smoothstep(.19,.27,(C.g-C.b)/max(.01,C.g));
 float gaps=foliage*(1.-smoothstep(20.,57.,distance(eye,P)));
 coverage=mix(1.,canopy.a,gaps);
 c*=1.+(.53*canopy.g-.26)*gaps;
 #endif
 #ifdef NEEDLES
 vec4 tuft=texture2D(needleMap,fanUV);
 if(fanUV.y>0.){
   float farBlend=smoothstep(34.,105.,distance(P,eye));
   float density=mix(tuft.a,1.,farBlend*.47);
   coverage=smoothstep(.15,.64,density);
   c*=.86+.44*tuft.g;
 }
 #endif
 #ifdef GROUND
 if(P.x>=217.49&&P.x<220.&&P.y>=48.99&&length(vec2((P.z+58.5)/3.43,max(0.,P.y-51.)/3.6))<1.) discard;
 if(P.z<=-92.99&&P.z>-95.&&P.y>=.55&&length(vec2((P.x+21.)/2.95,max(0.,P.y-2.28)/3.28))<1.) discard;
 #endif
 ${surfaceShader}
 #if defined(NEEDLES) || defined(BROADLEAF)
 if(coverage<.32)discard;
 #endif
 #ifdef GRASS
 n=normalize(vec3(n.x*.34,.93,n.z*.31));
 #endif
 float light=max(0.,dot(n,sun));
 #if defined(GROUND) || defined(ROCK) || defined(BREEZE)
 // Large, slow patches of moving shade follow the prevailing wind.
 vec2 cloudUV=(P.xz+sun.xz*(250.-P.y)/max(.4,sun.y))*.008+time*vec2(.007,.002);
 float shadeCover=smoothstep(.35,.76,noise2(cloudUV)+.23*noise2(cloudUV*2.7));
 light*=1.-.24*shadeCover;
 #endif
 float sh=shadow(max(0.,dot(n,night>.5?moonDir:sun)));
 vec3 sunCol=mix(vec3(1.,.817,.57),vec3(.88,.9,.89),day);
 vec3 amb=vec3(.408,.482,.652)*(.78+.29*n.y);
 #if defined(BREEZE) && defined(WOODLAND)
 // Soft daylight filtering through the crown when looking into the sun.
 float scatter=pow(max(0.,dot(normalize(P-eye),sun)),3.);
 float frond=smoothstep(.04,.23,max(C.g-C.r,C.g-C.b));
 amb+=vec3(.69,.78,.39)*frond*(.14+.41*scatter)*(.46+.54*sh);
 #endif
 #ifdef FALLEN
 amb+=vec3(.112,.097,.074);
 #endif
 #ifdef BREEZE
 light=light*.8+.17;
 amb*=1.08;
 #endif
 amb=mix(amb,vec3(.295,.35,.55)*(.77+.3*n.y),dusk);
 sunCol=mix(sunCol,vec3(1.,.44,.27),dusk);
 vec3 lighting=amb+sunCol*(light*sh*.92*smoothstep(-.05,.17,sun.y));
 lighting=mix(lighting,vec3(.66,.745,.8)*(.74+.32*n.y),white*.77);
 lighting=mix(lighting,vec3(.105,.156,.269)+vec3(.16,.225,.34)*max(0.,dot(n,moonDir))*(1.-white*.66)*(.38+.62*sh),night);
 lighting+=beam(P)*vec3(1.,.876,.66)*(.54+.68*max(0.,dot(n,normalize(eye-P))));
 lighting+=night*vec3(.85,.45,.17)*(1.-smoothstep(.2,6.,distance(P,vec3(62.,6.9,46.6))));
 float lantern=length(vec3(abs(P.x+180.)-2.02,P.y-48.24,P.z-179.88));
 lighting+=night*vec3(1.,.51,.18)*(1.-smoothstep(.0,4.2,lantern));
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
 #if defined(GROUND) || defined(ROCK) || defined(BREEZE)
 // Mist collects above the water at sunrise, lifting into the side valleys.
 float mistWeight=dusk*(1.-night)+.42*white;
 if(mistWeight>.02){
   float farFade=smoothstep(37.,230.,distance(cameraPosition,P));
   float roll=noise2(P.xz*.014+vec2(time*.013,0.));
   float bank=exp(-abs(P.y-(8.+26.*roll))*.044)*farFade;
   vec3 tint=mix(vec3(.82,.74,.66),vec3(.58,.68,.76),white);
   finalColor=mix(finalColor,tint*(1.-.78*night),bank*mistWeight*.53);
 }
 #endif
 if(white>.03){
  float streak=white*.34*smoothstep(30.,128.,length(P-cameraPosition))*exp(-abs(P.y-99.-33.*noise2(.016*P.xz+time*.023))*.043);
  finalColor=mix(finalColor,vec3(.72,.79,.817)*(1.-dusk*.25-night*.49),streak);
 }
 #ifdef DISTANT
 float horizon=smoothstep(528.,1100.,length(P.xz+vec2(0.,99.)));
 float cloud=(.32+.49*white)*exp(-abs(P.y-122.-53.*noise2(.009*P.xz+time*.007))*.034);
 vec3 airTint=mix(vec3(.683,.788,.815),vec3(.69,.492,.53),dusk);
 float depthLayer=smoothstep(650.,1220.,length(P.xz+vec2(0.,99.)));
 float ridge=smoothstep(94.,302.,P.y);
 vec3 frost=mix(vec3(.58,.72,.84),vec3(1.,.72,.57),dusk);
 finalColor=mix(c,finalColor,.66+.26*depthLayer);
 finalColor+=frost*ridge*max(0.,dot(n,sun))*.11*(1.-white)*(1.-night);
 finalColor=mix(finalColor,airTint*(1.-night*vec3(.84,.68,.49)),clamp(.24*horizon+cloud,0.,.9));
 #endif
 gl_FragColor=vec4(finalColor,coverage);
}`
export function mat(defines = {}) {
  return new T.ShaderMaterial({
    defines,
    uniforms: U,
    vertexColors: true,
    alphaToCoverage: !!(defines.NEEDLES || defines.BROADLEAF),
    side: T.DoubleSide,
    vertexShader: vshader,
    fragmentShader: fshader,
  })
}
export const stoneMat = mat({ ROCK: 1 })
export const basic = mat(),
  glow = mat({ GLOW: 1 }),
  leaf = mat({ BREEZE: 1, WOODLAND: 1, DISTANT_TREE: 1 }),
  leafy = mat({ BREEZE: 1, WOODLAND: 1, BROADLEAF: 1 }),
  needles = mat({ BREEZE: 1, WOODLAND: 1, NEEDLES: 1 }),
  timber = mat({ WOODLAND: 1, FALLEN: 1 }),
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
 float veil=0.;
 if(rd.y>.008){
 vec2 p=rd.xz/(y+.04)*1.24+vec2(.006*time,1.);
 float val=fbm(p*1.94+fbm(p*2.6)*1.13);
 float mask=smoothstep(.534,.67,val)*smoothstep(.01,.18,y);
 vec3 cloud=mix(vec3(.708,.769,.808),vec3(1.,.963,.84),smoothstep(.53,.72,val)+pow(a,6.)*.35);
 cloud=mix(cloud,vec3(.893,.51,.51)*(.5+val*.66),dusk);
 veil=mask;
 col=mix(col,cloud,veil*.94);
 // Break up the pearl edges and give the cloud base a cooler underside.
 float silver=smoothstep(.38,.57,val)*(1.-mask)*pow(a,9.);
 col+=vec3(.34,.24,.14)*silver;
 col-=vec3(.078,.062,.032)*mask*(1.-smoothstep(.48,.78,val));
 float streak=fbm((p+2.)*vec2(.64,4.73));
 col+=.148*smoothstep(.532,.745,streak)*smoothstep(.08,.27,y)*(1.-dusk);
 }
 col=mix(col,vec3(.413,.51,.575)+.172*fbm(rd.xz/(y+.15)*3.+time*.008),white*.9);
 float r=distance(rd,moonDir);
 if(night>0.){
 vec3 skyBlue=mix(vec3(.172,.249,.411),vec3(.012,.026,.097),1.-exp(-y*3.1));
 vec3 galaxy=normalize(vec3(.56,-.44,.68));
 float bulge=exp(-abs(dot(rd,galaxy)+.075*(fbm(rd.xy*8.)-.5))*10.);
 skyBlue+=vec3(.107,.102,.164)*bulge*fbm(rd.xz*9.3)*smoothstep(.07,.46,y);
 vec2 st=rd.xz/(y+.75)*126.;
 vec2 id=floor(st);float j=hash(id);
 float rad=length(fract(st)-.2-.6*vec2(hash(id+9.),hash(id-5.)));
 float star=(1.-smoothstep(.0,.114+.058*j,rad))*smoothstep(.901,.997,j);
 skyBlue+=vec3(.79,.88,1.)*star*(.74+.16*sin(time*1.83+j*172.))*smoothstep(.06,.39,y);
 skyBlue+=vec3(.32,.54,.91)*(.29*exp(-r*4.8)+.53*exp(-r*22.));

 float clouds=fbm(rd.xz/(y+.085)*2.55+vec2(time*.007,1.));
 skyBlue=mix(skyBlue,vec3(.133,.184,.302)*(.64+clouds*.51),mix(.49*smoothstep(.55,.78,clouds),.95,white));
 col=mix(col,skyBlue,night);
 }
 // Discs are drawn independently of the sky gradient: the terrain hides
 // them as they pass the skyline, even during accelerated time changes.
 float cloudCover=(1.-.78*veil)*(1.-white*.96);
 float sunDisc=1.-smoothstep(.033,.035,distance(rd,sun));
 col=mix(col,vec3(1.35,1.16,.83),sunDisc*cloudCover);
 if(r<.036){
   vec3 tangent=normalize(cross(moonDir,vec3(0.,1.,0.)));
   vec2 crater=vec2(dot(tangent,rd),dot(cross(tangent,moonDir),rd));
   vec3 luna=vec3(.96,.982,1.)-.21*smoothstep(.44,.8,fbm(crater*124.));
   col=mix(col,luna,(1.-smoothstep(.033,.035,r))*cloudCover);
 }
 gl_FragColor=vec4(col,1.);
}`,
  })
)
sky.frustumCulled = false
sky.renderOrder = -15
scene.add(sky)
import { ranges } from './panorama.js'
export function makeGround(panorama, exposure) {
  const width = (N + 1) / 2
  if (exposure.length !== width * width) throw Error('Nieaktualna mapa doliny')
  function openSky(i, j) {
    const k = (i >> 1) + (j >> 1) * width
    const a = exposure[k],
      b = i % 2 ? exposure[k + 1] : a
    if (!(j % 2)) return (a + b) / 510
    const c = exposure[k + width],
      d = i % 2 ? exposure[k + width + 1] : c
    return (a + b + c + d) / 1020
  }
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
      const exposureLight = 0.66 + 0.38 * openSky(i, j)
      c.multiplyScalar(
        exposureLight * (0.905 + 0.105 * noise(x * 0.085, z * 0.082) + 0.135 * rng())
      ).toArray(cols, k * 3)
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
  for (const geo of ranges(panorama)) scene.add(new T.Mesh(geo, farMaterial))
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
  sunCam.position.copy(shPos).addScaledVector(U.night.value > 0.5 ? U.moonDir.value : sun, 312)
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
export function lighting(angle, cloud) {
  const { sunlight, moonlight } = directions(angle)
  sun.set(...sunlight).normalize()
  U.moonDir.value.set(...moonlight).normalize()
  U.night.value = ss(0.06, -0.21, sun.y)
  U.dusk.value = ss(0.51, 0.095, sun.y)
  U.day.value = ss(0.23, 0.77, sun.y)
  U.white.value = cloud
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
