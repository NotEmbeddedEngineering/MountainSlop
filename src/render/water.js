import * as T from 'three'
import { ss, clamp, hyp, random, water, grid, N } from '../world/terrain.js'
import { scene, camera, geometry, U, common, stoneMat, renderer } from './view.js'
import { Batch } from './batch.js'
import { waterMesh } from './water-mesh.js'
import valley from '../scene/valley.mesh'
import siklawa from '../scene/siklawa.mesh'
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
attribute vec3 channel;
varying vec3 P,flow;
varying vec4 screen;
uniform mat4 matrixRefl;
uniform float time,white;
void main(){
 P=position;
 flow=channel;
 // Both wave trains displace the same vertices through the outlet.
 float wind=.041*sin(dot(P.xz,vec2(.31,.44))-time*1.72)
           +.022*sin(dot(P.xz,vec2(-.52,.23))-time*1.19);
 float phase=flow.y-time;
 float rapid=(.038*cos(phase*4.1+flow.x*2.7)+.018*sin(phase*7.7-flow.x*4.))*(1.-flow.x*flow.x);
 P.y+=mix(wind,rapid,flow.z)*smoothstep(0.,2.,abs(P.z+97.))*(1.+.42*white);
 screen=matrixRefl*vec4(P,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}
`,
  fragmentShader:
    common +
    `
varying vec3 P,flow;
varying vec4 screen;
uniform sampler2D ref,depth;
uniform float withRef,plane;
vec3 waves(vec2 uv,float detail){
 float swell=noise2(uv)+.38*noise2(uv*2.85+1.1)-.69;
 return vec3(swell,noise2(uv+2.17)-.5,mix(.5,noise2(uv*vec2(4.,4.7)),detail));
}
// Random event phase, position and radius change for each individual strike.
float strike(vec2 p,float tick,float aa){
 vec2 cell=floor(p);
 float seed=hash(cell+17.6);
 float cycle=tick*(.7+.61*seed)+seed*93.;
 vec2 id=cell+floor(cycle)*vec2(4.7,9.3);
 vec2 center=.25+.50*vec2(hash(id+1.9),hash(id-1.6));
 float r=length(fract(p)-center);
 float age=fract(cycle);
 float radius=(.16+.085*hash(id+7.))*sqrt(age);
 float width=.009+aa;
 float ring=1.-smoothstep(.0,width,abs(r-radius));
 float echo=1.-smoothstep(.0,width*.75,abs(r-.64*radius));
 float splash=(1.-smoothstep(.006,.041+aa,r))*(1.-smoothstep(.0,.13,age));
 return (1.3*splash+ring+.46*echo)*(1.-age)*(.48+.48*seed)*(.009/width);
}
void main(){
 vec3 toEye=normalize(cameraPosition-P);
 vec2 p=P.xz;
 float d=distance(P,cameraPosition);
 float deep=texture2D(depth,((p+vec2(480.,585.))/1.5+.5)/641.).r*10.-1.;
 float pond=step(154.,p.x);
 float detail=1.-smoothstep(.07,.55,length(fwidth(p)));
 // Blend wave fields, never their unrelated coordinates. Wind stays
 // world-anchored and travelling ripples follow the curved streamlines.
 float river=clamp(flow.z,0.,1.);
 river*=1.-.3*smoothstep(.4,.96,abs(flow.x));
 vec3 ripple=vec3(0.);
 if(river<1.){
   vec2 wind=mat2(.96,-.28,.28,.96)*p*vec2(.55,1.8)-time*vec2(.17,.31);
   wind.y+=.36*noise2(p*.83+time*.12);
   ripple=waves(wind,detail);
 }
 vec2 current=vec2(7.5*flow.x,flow.y-time);
 if(river>0.){
   current.x+=.12*noise2(current*1.3);
   float lift=river*(1.-river);
   float strength=river+.37*lift*(noise2(p*.29)-.5);
   ripple=mix(ripple,waves(current*vec2(1.13,1.62),detail),strength);
 }
 float wave=ripple.x,fine=ripple.z;
 vec2 wobble=ripple.xy;
 vec3 reflCol=vec3(.282,.456,.474)-dusk*vec3(.10,.29,.26);
 vec2 sampleUV=screen.xy/screen.w*.5+.5+wobble*vec2(.021,.036)+.014*(fine-.5);
 float mirrorWeight=(1.-smoothstep(.08,1.85,abs(plane-P.y)))*(1.-.76*river);
 if(withRef>.5&&mirrorWeight>0.&&screen.w>0.){
   vec2 margin=min(sampleUV,1.-sampleUV);
   float fade=smoothstep(.0,.08,min(margin.x,margin.y));
   reflCol=mix(reflCol,texture2D(ref,clamp(sampleUV,.002,.998)).rgb,fade*mirrorWeight);
 }
 float f=pow(1.-clamp(toEye.y,0.,1.),3.7);
 vec3 base=mix(vec3(.263,.691,.637),vec3(.034,.32,.396),smoothstep(.0,5.4,deep));
 base=mix(base,vec3(.105,.373,.296)+.099*wave,pond*.68);
 // Rippling bands of light over the gravel in shallow water.
 float shoal=(1.-smoothstep(.05,2.4,deep))*detail;
 if(shoal>.001){
   vec2 bed=p+(.018+.064*max(0.,deep))*wobble;
   float gravel=noise2(bed*9.7)+.33*noise2(bed*26.)-.67;
   vec2 caustic=bed*2.9+wobble*.64;
   float net=abs(noise2(caustic+time*.32)-noise2(caustic*1.27-time*.21));
   float sunlit=(1.-smoothstep(.002,.063,net))*(1.-white)*smoothstep(.02,.31,sun.y);
   vec3 sand=mix(vec3(.51,.514,.402),vec3(.247,.51,.44),smoothstep(0.,1.35,deep));
   base=mix(base,sand+.27*gravel+.13*sunlit,.81*shoal);
 }
 base+=wave*.066+fine*.041;
 base*=1.-dusk*.56;
 vec3 c=mix(base,reflCol,clamp(.14+f*.83+.09*wave,.12,.87));
 float lace=1.-smoothstep(.0,.21,abs(deep+.06*cos(time*1.85+wave*6.)-.068));
 c+=lace*(.06+.34*fine)*smoothstep(.14,.79,fine+wave)*(1.-dusk*.56);
 if(river>0.){
   float whitewater=smoothstep(.78,.97,fine*.35+.46+wave*.57);
   float flecks=smoothstep(.71,.91,noise2(current*vec2(3.35,2.1))+.18*(fine-.5));
   float riffles=river*river*(.42+.58*shoal+.23*white);
   c+=vec3(.435,.49,.5)*(whitewater+flecks*.52)*riffles;
 }
 float dst=length((P.xz-vec2(-21.,-87.))*vec2(.73,1.17));
 float foam=0.;
 if(dst<14.){
   float chop=noise2(p*1.46-time*.4)-.5;
   float r=dst+.81*chop+.39*wave;
   float boiling=1.-smoothstep(1.37,5.96,r);
   float arcs=smoothstep(.33,.99,cos(r*3.1-time*4.8));
   float froth=smoothstep(.19,.9,fine+.44*chop+.36*arcs);
   foam=boiling*(.54+.34*froth)+(1.-boiling)*(1.-smoothstep(4.,14.,r))*froth*(.11+.53*arcs);
   c+=vec3(.04,.18,.19)*boiling;
 }
 c=mix(c,vec3(.834,.96,1.)*(1.-dusk*.56),foam);
 c*=1.-river*dusk*.39;
 float glint=smoothstep(.66,.84,wave*.53+fine*.53)*(.34+.68*f);
 c+=vec3(1.,.98,.83)*glint;
 vec3 reflected=reflect(-toEye,normalize(vec3(wobble.x*.29,1.,wobble.y*.29)));
 c+=vec3(1.,.83,.55)*pow(max(0.,dot(reflected,sun)),120.)*smoothstep(-.02,.16,sun.y);
 // Break the mirror image with a train of outward ripples below the falls.
 float crest=(1.-smoothstep(4.,24.,dst))*smoothstep(.67,.99,sin(3.2*dst-time*4.+wave));
 c+=vec3(.078,.116,.107)*crest*detail*(1.-.61*dusk);
 float aa=clamp(.42*length(fwidth(p)),.001,.13);
 if(white>.02&&d<50.){
   vec2 q=mat2(.8,.6,-.6,.8)*p;
   float impacts=strike(q*1.23,time*1.67,aa);
   impacts+=strike(p*1.86+19.2,time*1.88,aa*1.5);
   impacts+=strike(mat2(.28,-.96,.96,.28)*q*.92+5.1,time*1.54,aa*.9);
   c+=vec3(.57,.72,.81)*impacts*white*(1.-smoothstep(24.,50.,d));
 }
 c*=1.-night*vec3(.69,.49,.25);
 c+=vec3(.45,.64,.89)*pow(max(0.,dot(reflected,moonDir)),94.)*night*(1.-white);
 c+=vec3(.22,.31,.29)*beam(P)*(.5+fine);
 gl_FragColor=vec4(mist(c,P),1.);
}`,
})
export function makeWater() {
  for (let i = 0; i < grid.length; i++) {
    const x = (i % N) * 1.5 - 480,
      z = Math.floor(i / N) * 1.5 - 585
    tex.image.data[i] = clamp((water(x, z) - grid[i] + 1) * 25.5, 0, 255)
  }
  tex.needsUpdate = true
  group.add(new T.Mesh(waterMesh(valley), material))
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
  rock.mesh(stoneMat)
  const fallMat = new T.ShaderMaterial({
    uniforms: U,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
    attribute vec3 channel;
    varying vec3 P,v;
    uniform float time;
    void main(){
      v=channel; P=position;
      float travel=(v.y-time*.366);
      float fan=v.y*(.032+.06*step(1.5,v.z));
      P.x+=fan*(sin(travel*21.+v.z)+sin(travel*49.+P.x*1.6));
      P.z+=fan*cos(travel*26.+P.x*3.1);
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader:
      common +
      `
    varying vec3 P,v;
    void main(){
      float mainSheet=1.-step(1.5,v.z);
      float t=v.y;
      float u=v.x*mix(.68,4.7,mainSheet)+v.z*16.;
      float phase=t-time*.366;
      float bands=noise2(vec2(u*2.7,phase*6.));
      float f=noise2(vec2(u*7.+bands,phase*14.));
      float hair=noise2(vec2(u*26.+f*1.45,phase*31.));
      float foam=smoothstep(.22,.91,bands*.38+f*.23+hair*.22+t*.37+.17*(1.-mainSheet));
      float rim=1.-smoothstep(.69,1.,abs(v.x)+t*(.26-.46*f));
      float strength=mix(.27,.97,foam)*mix(.92,1.,mainSheet);
      float a=rim*strength*smoothstep(.07,.39,bands*.58+hair*.42+.21*mainSheet);
      vec3 c=mix(vec3(.095,.465,.52),vec3(.88,.97,1.),foam);
      c+=vec3(.12,.16,.17)*hair;
      c*=.93+.09*sin(u*4.+bands*1.7);
      c*=1.-dusk*.53;
      c*=mix(vec3(1.),vec3(.19,.35,.55),night);
      c+=beam(P)*vec3(.58,.52,.41);
      gl_FragColor=vec4(mist(c,P),a);
    }`,
  })
  const waterfall = new T.Mesh(waterMesh(siklawa), fallMat)
  waterfall.userData.noShadow = true
  scene.add(waterfall)
  const points = []
  for (let i = 0; i < 880; i++) points.push(rng() * 2 - 1, rng(), rng())
  const spray = new T.Points(
    geometry(points),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      vertexShader: `
 uniform float time;
 varying float a;
 void main(){
 float mistDrop=step(.73,position.z);
 float t=fract(position.y+time*(.54+.43*position.z));
 float h=mix(.9+2.2*position.z,1.3+2.4*position.y,mistDrop);
 float angle=position.y*82.;
 vec3 p=vec3(-21.+position.x*5.1+t*2.75*cos(angle),.14+4.*t*(1.-t)*h,-87.+sin(angle)*(1.53+2.1*t)+t*1.55);
 vec4 q=viewMatrix*vec4(p,1.);
 a=mix(.68,.038,mistDrop)*(1.-t*t);
 gl_PointSize=clamp(mix(31.+41.*position.z,1210.+780.*t,mistDrop)/max(.01,-q.z),1.,185.);
 gl_Position=projectionMatrix*q;
 }`,
      fragmentShader: `varying float a;uniform float dusk,night;
 void main(){gl_FragColor=vec4(vec3(.91,.967,.99)*((1.-.56*dusk)*(1.-.68*night)),a*(1.-smoothstep(.18,.5,length(gl_PointCoord-.5))));}`,
    })
  )
  spray.frustumCulled = false
  spray.userData.noShadow = true
  scene.add(spray)
}
let tick = 0
export function reflection(q, force = false) {
  let pos = camera.position
  if (pos.length() > 335 || q === 0 || U.cave.value > 0.82) {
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
