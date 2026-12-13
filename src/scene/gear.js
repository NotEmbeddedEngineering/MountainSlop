import * as T from 'three'
import { U, renderer, camera } from '../render/view.js'
import { readPack } from '../render/mesh.js'
import equipment from './sprzet.mesh'
import { clamp, mix, ss } from '../world/terrain.js'

// Separate near field keeps the hands clear of cliffs and out of reflections,
// the shadow pass and journal photographs. The optics have their own FOV.
const foreground = new T.Scene(),
  lens = new T.PerspectiveCamera(54, 1, 0.009, 2)
const sunLocal = new T.Vector3(),
  inverse = new T.Quaternion()
const material = new T.ShaderMaterial({
  uniforms: {
    night: U.night,
    cave: U.cave,
    torch: U.torch,
    white: U.white,
    sunLocal: { value: sunLocal },
    grip: { value: 0 },
  },
  vertexColors: true,
  side: T.DoubleSide,
  vertexShader: `
    varying vec3 P,C,cloth;
    uniform float grip;
    void main(){
      vec3 local=position;
      if(grip>0.){
        // Flex distal joints first, then wrap the fingers over the hold.
        float angle=grip*smoothstep(.058,.142,local.y);
        vec2 v=local.yz-vec2(.064,0.);
        local.yz=vec2(.064,0.)+mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*v;
        local.x*=1.-grip*.11*smoothstep(.03,.12,position.y);
      }
      P=(modelViewMatrix*vec4(local,1.)).xyz;
      C=color;
      cloth=position;
      gl_Position=projectionMatrix*vec4(P,1.);
    }`,
  fragmentShader: `
    uniform vec3 sunLocal;
    uniform float night,cave,torch,white;
    varying vec3 P,C,cloth;
    void main(){
      vec3 n=normalize(cross(dFdx(P),dFdy(P))),view=normalize(-P);
      float rim=pow(1.-clamp(dot(view,n),0.,1.),3.);
      float dark=max(night,cave);
      vec3 sky=mix(vec3(.64,.74,.85),vec3(.27,.38,.54),dark);
      vec3 light=sky*(.78+.38*n.y);
      light+=vec3(.72,.63,.53)*(1.-dark)*(1.-white)*max(0.,dot(n,sunLocal));
      light+=vec3(.64,.48,.30)*torch*(.44+.34*n.y)*(.24+.76*dark);
      float gloss=pow(max(0.,dot(reflect(-view,n),normalize(vec3(-.6,.8,.21)))),24.);
      vec3 c=C*light+vec3(.12,.16,.18)*rim+.16*gloss;
      if(C.b>.68&&C.r<.23){
        c=mix(vec3(.026,.078,.115),vec3(.24,.81,.89),smoothstep(.0,.32,n.y+.22*n.x));
        c+=.12*sin(63.*P.y+P.x*39.);
      }
      // Only the small charge indicator is emissive.
      if(C.g>.99&&C.b<.8)c=vec3(.28,1.,.51);
      vec2 thread=(cloth.xy+cloth.z*vec2(.57,-.62))*1730.;
      float weave=sin(thread.x)*sin(thread.y)*(1.-smoothstep(1.,3.,length(fwidth(thread))));
      if(C.r>C.b+.07){
        c*=1.+.055*weave;
      }
      gl_FragColor=vec4(c,1.);
    }`,
})
const parts = readPack(equipment)
function piece(key) {
  const mesh = new T.Mesh(parts[key], material)
  foreground.add(mesh)
  return mesh
}
const torch = piece('torch'),
  binos = piece('binos'),
  hands = [piece('hand'), piece('hand')]
hands[0].scale.x = -1
for (const hand of hands) {
  hand.material = material.clone()
  hand.material.uniforms = { ...material.uniforms, grip: { value: 0 } }
}
let lift = 0,
  light = 0,
  climb = 0,
  carry = 0,
  owner = null

export function raiseGear(p, dt) {
  if (owner !== p) {
    owner = p
    lift = light = climb = carry = 0
  }
  lift = clamp(lift + (p.zoom ? 2.45 : -3.4) * dt)
  const busy = (p.mode === 'climb' || p.mode === 'swim') && !p.zoom
  climb = mix(climb, +busy, 1 - Math.exp(-dt * 12))
  const ready = p.holdBinos && !busy && !p.torch
  carry = mix(carry, +!!ready, 1 - Math.exp(-dt * 12))
  light = mix(light, +(p.torch && !busy && !p.zoom), 1 - Math.exp(-dt * 14))
  return ss(0.6, 0.98, lift)
}

export function drawGear(p, bob) {
  const t = p.seconds,
    walk = Math.min(p.velocity / 4, 1.4) * Number(bob)
  const bounce = 0.007 * Math.cos(p.walk * 2) * walk + 0.003 * Math.sin(t * 1.6) * Number(bob)
  const sway = 0.013 * Math.sin(p.walk) * walk
  lens.aspect = camera.aspect
  lens.updateProjectionMatrix()
  const side = Math.min(1, camera.aspect / 1.26)
  const reach = 1 / Math.min(1, Math.sqrt(camera.aspect))
  torch.visible = light > 0.02
  torch.position.set(side * 0.205 + sway, -0.14 + bounce - (1 - light) * 0.34, -0.465 * reach)
  torch.rotation.set(
    0.19 + 0.02 * walk * Math.cos(p.walk),
    0.4 + 1.6 * sway,
    -0.25 - 0.35 * (1 - light),
    'YXZ'
  )
  const up = ss(0.14, 1, lift)
  binos.visible = (lift > 0.01 || carry > 0.02) && lift < 0.97
  binos.position.set(
    sway * (1 - up),
    mix(-0.36 + 0.212 * carry + bounce, 0.004, ss(0, 0.95, lift)),
    mix(-0.435 * reach, -0.105, up)
  )
  binos.rotation.set(0.25 * (1 - up), 0.08 * (1 - up), sway * 2 + 0.09 * (1 - up))
  for (let i = 0; i < 2; i++) {
    const hand = hands[i],
      s = i ? 1 : -1
    hand.visible = climb > 0.035
    const swim = p.mode === 'swim'
    const phase = p.walk * 0.57 + i * Math.PI
    const a = Math.sin(phase)
    hand.material.uniforms.grip = swim ? 0.08 : 0.27 + 0.76 * ss(-0.74, 0.22, -Math.cos(phase))
    hand.position.set(
      s * side * (0.21 + 0.047 * a),
      -0.49 + climb * ((swim ? 0.31 : 0.37) + 0.112 * a),
      (-0.416 - 0.093 * a) * reach
    )
    hand.rotation.set(swim ? -0.94 : -0.17 - 0.26 * a, -s * 0.3, s * (0.29 - 0.14 * a))
    if (swim) {
      hand.position.x = s * side * (0.158 + 0.073 * Math.cos(phase))
      hand.position.y -= 0.03
      hand.position.z -= 0.06
    }
  }
  if (!foreground.children.some((part) => part.visible)) return
  sunLocal.copy(U.sun.value).applyQuaternion(inverse.copy(camera.quaternion).invert())
  renderer.autoClear = false
  renderer.clearDepth()
  renderer.render(foreground, lens)
  renderer.autoClear = true
}
