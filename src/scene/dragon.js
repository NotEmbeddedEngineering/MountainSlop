import * as T from 'three'
import { U, scene, camera, common, geometry, renderer } from '../render/view.js'
import { readPack } from '../render/mesh.js'
import { random, hyp, ss } from '../world/terrain.js'
import { caveSection } from '../world/cave.js'
import { seesPlayer } from '../play/dragon.js'
import bytes from './smok.mesh'

const root = new T.Group()
const joints = {}
const shoulders = new T.Group()
const heat = { value: 0 }
const jet = { value: new T.Vector2() }
const pointScale = { value: 0 }
const focus = new T.Vector3()

// Sample scales in bind space. The torch and the warm light from the jaws
// move in world space alongside the cool mineral light from the ceiling.
function scaleMaterial() {
  return new T.ShaderMaterial({
    uniforms: { ...U, heat },
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 P,C,local;
      void main(){
        local=position; C=color;
        P=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:
      common +
      `
      varying vec3 P,C,local;
      uniform float heat;
      uniform vec4 fireLight;
      void main(){
        vec3 n=normalize(cross(dFdx(P),dFdy(P)));
        vec3 v=normalize(eye-P);
        vec3 sunken=normalize(vec3(.52,.81,-.43));
        float rim=pow(1.-clamp(dot(n,v),0.,1.),2.);
        vec3 light=vec3(.31,.43,.54)+vec3(.26,.39,.43)*max(0.,dot(n,sunken));
        light+=vec3(.98,.75,.49)*beam(P)*(.33+.56*max(0.,dot(n,v)));
        vec3 delta=fireLight.xyz-P;
        light+=vec3(1.,.28,.05)*heat*.94/(.64+dot(delta,delta));
        vec3 c=C;
        if(c.g>c.r){
          vec2 uv=vec2(local.z*12.,(local.y+.44*abs(local.x))*15.);
          uv.x+=.5*mod(floor(uv.y),2.);
          float edge=smoothstep(.33,.51,length(fract(uv)-.5));
          c*=1.08-.26*edge*(1.-smoothstep(.15,.64,length(fwidth(uv))));
        }
        vec3 lit=c*light+vec3(.043,.16,.19)*rim;
        lit=lit/(1.+.38*lit);
        if(C.r>.99 && C.b<.09) lit=vec3(1.6,.53+.4*heat,.045);
        float haze=1.-exp(-.009*distance(eye,P));
        gl_FragColor=vec4(mix(lit,vec3(.048,.108,.16),haze),1.);
      }`,
  })
}

function breath() {
  const seeds = [],
    rng = random(7482)
  for (let i = 0; i < 460; i++) seeds.push(rng(), 6.283 * rng(), rng())
  const material = new T.ShaderMaterial({
    uniforms: { jet, heat, time: U.time, pointScale },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      uniform vec2 jet;
      uniform float time,pointScale,heat;
      varying vec4 tint;
      void main(){
        float spark=step(.79,position.z);
        float t=fract(position.x+time*(1.9+position.z*.57));
        float angle=position.y+sin(7.*time+4.*t);
        float radius=(.06+jet.x*t*.086)*sqrt(position.z);
        vec2 spread=vec2(sin(angle),cos(angle))*radius;
        float z=1.69+t*jet.x;
        float y=.28+jet.y*z+.12*t*t+spark*t*t*.6;
        vec4 mv=modelViewMatrix*vec4(spread.x,y+spread.y,z,1.);
        gl_Position=projectionMatrix*mv;
        float size=mix(.22+radius*1.04,.034+.032*t,spark);
        gl_PointSize=clamp(pointScale*size/max(.12,-mv.z),1.,320.);
        vec3 c=mix(vec3(1.,.65,.17),vec3(1.,.094,.014),smoothstep(.03,.81,t));
        tint=vec4(c,heat*mix(.19,.89,spark)*(1.-smoothstep(.72,1.,t))*smoothstep(.12,.57,-mv.z));
      }`,
    fragmentShader: `
      varying vec4 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float f=max(0.,1.-dot(p,p));
        gl_FragColor=vec4(tint.rgb,tint.a*f*f);
      }`,
  })
  const fire = new T.Points(geometry(seeds), material)
  fire.frustumCulled = false
  root.add(fire)
  return fire
}

let fire
export function makeDragon() {
  const parts = readPack(bytes),
    material = scaleMaterial()
  shoulders.position.z = 0.43
  shoulders.userData.pivot = shoulders.position
  root.add(shoulders)
  // Blender exports the assembled pose. Put each pivot into its parent's
  // space so the jaw follows the neck and the spade follows the tail.
  function joint(key, x, y, z, parent = root) {
    const mesh = new T.Mesh(parts[key].translate(-x, -y, -z), material)
    mesh.position.set(x, y, z).sub(parent.userData.pivot || new T.Vector3())
    mesh.userData.pivot = new T.Vector3(x, y, z)
    parent.add(mesh)
    joints[key] = mesh
  }
  joint('body', 0, 0, 0, shoulders)
  joint('head', 0, 0.04, 0.43)
  joint('jaw', 0, 0.25, 1.18, joints.head)
  joint('tail', 0, -0.06, -0.61, shoulders)
  joint('tip', 0, -0.11, -1.58, joints.tail)
  joint('left', -0.26, 0.18, 0.24, shoulders)
  joint('right', 0.26, 0.18, 0.24, shoulders)
  fire = breath()
  root.userData.noShadow = true
  root.visible = false
  scene.add(root)
}

export function dragonFrame(a, p) {
  const lamp = U.fireLight.value
  root.visible = !!p?.underground && hyp(a.x - p.x, a.z - p.z) < 52
  if (!root.visible) {
    lamp.w = 0
    return
  }
  const t = a.age,
    flap = Math.sin(t * 4.5)
  const fold = 1 - ss(2.4, 4.8, caveSection(a.x, a.z).clearance)
  root.position.set(a.x, a.y, a.z)
  root.rotation.y = a.yaw
  shoulders.rotation.y = 0.12 * Math.sin(t * 2.2) + 0.43 * a.heat
  shoulders.rotation.z = 0.095 * Math.sin(t * 2.8)
  joints.right.rotation.z = 0.36 * fold + (0.49 - 0.23 * fold) * flap
  joints.left.rotation.z = -joints.right.rotation.z
  joints.tail.rotation.y = 0.26 * Math.sin(t * 2.2)
  joints.tip.rotation.y = 0.39 * Math.sin(t * 2.2 - 0.93)
  joints.tail.rotation.x = 0.085 * Math.sin(t * 4.5 - 0.7)
  joints.head.rotation.x = a.action === 'fly' ? 0.058 * flap : -Math.atan(a.pitch) * a.heat
  joints.jaw.rotation.x = 0.085 + 0.54 * a.heat
  heat.value = a.heat
  fire.visible = a.reach > 1.7
  jet.value.set(Math.max(0, a.reach - 1.69), a.pitch)
  pointScale.value = renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5]
  const along = fire.visible ? Math.min(5, a.reach * 0.58) : 1.65
  lamp.set(
    a.x + Math.sin(a.yaw) * along,
    a.y + 0.28 + a.pitch * along,
    a.z + Math.cos(a.yaw) * along,
    a.heat * (fire.visible ? 2.48 : 0.76) * (1 + 0.083 * Math.sin(38 * t))
  )
}

export function dragonInView(a, p) {
  if (!root.visible) return false
  focus.copy(root.position).project(camera)
  return (
    focus.z > 0 &&
    focus.z < 1 &&
    Math.abs(focus.x) < 0.92 &&
    Math.abs(focus.y) < 0.9 &&
    seesPlayer(a, p)
  )
}
