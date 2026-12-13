import * as T from 'three'
import { mat } from '../render/view.js'
import bytes from './fauna.mesh'

// One immutable geometry and walk clip per species, independent armatures
// per animal. Millimetre positions, RGB, two joint IDs and a blend weight.
function unpack() {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const offset = 4 + view.getUint32(0, true)
  const list = JSON.parse(new TextDecoder().decode(bytes.subarray(4, offset)))
  let cursor = offset
  for (const model of list) {
    const { count, size } = model
    const pos = new Float32Array(count * 3)
    const rgb = new Uint8Array(count * 3)
    const joints = new Uint8Array(count * 4)
    const weights = new Float32Array(count * 4)
    const index = new Uint16Array(size)
    for (let i = 0; i < count; i++, cursor += 12) {
      for (let j = 0; j < 3; j++) {
        pos[i * 3 + j] = view.getInt16(cursor + 2 * j, true) / 1000
        rgb[i * 3 + j] = bytes[cursor + 6 + j]
      }
      joints[i * 4] = bytes[cursor + 9]
      joints[i * 4 + 1] = bytes[cursor + 10]
      const w = bytes[cursor + 11] / 255
      weights[i * 4] = 1 - w
      weights[i * 4 + 1] = w
    }
    for (let i = 0; i < size; i++, cursor += 2) index[i] = view.getUint16(cursor, true)
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(pos, 3))
    g.setAttribute('color', new T.BufferAttribute(rgb, 3, true))
    g.setAttribute('skinIndex', new T.BufferAttribute(joints, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    g.setIndex(new T.BufferAttribute(index, 1))
    model.geometry = g
  }
  return list
}

const models = unpack()
const coat = mat()
// Reuse the landscape lighting including the torch. Strand variation is
// sampled in bind space so it stays attached when a joint turns.
coat.vertexShader =
  `
#include <skinning_pars_vertex>
varying vec3 pelt;
` +
  coat.vertexShader.replace(
    'vec4 local=vec4(position,1.);',
    `
  pelt=position;
  vec3 transformed=position;
  #include <skinbase_vertex>
  #include <skinning_vertex>
  vec4 local=vec4(transformed,1.);
`
  )
coat.fragmentShader =
  'varying vec3 pelt;\n' +
  coat.fragmentShader.replace(
    'vec3 c=C;',
    `
  vec2 strands=vec2(pelt.y*112.+pelt.x*69.,pelt.z*21.-pelt.y*23.);
  float grain=noise2(strands)+.52*noise2(strands*2.7)-.76;
  vec3 c=C*(1.+grain*.38*(1.-smoothstep(.15,.83,length(fwidth(strands)))));
`
  )

export function animalRig(id) {
  const model = models[id]
  const skin = new T.SkinnedMesh(model.geometry, coat)
  const bones = []
  for (const [name, parent, x, y, z] of model.bones) {
    const b = new T.Bone()
    b.name = name
    b.position.set(x, y, z)
    if (parent >= 0) {
      const [, , px, py, pz] = model.bones[parent]
      b.position.x -= px
      b.position.y -= py
      b.position.z -= pz
      bones[parent].add(b)
    } else skin.add(b)
    bones.push(b)
  }
  skin.bind(new T.Skeleton(bones))
  skin.boundingSphere = new T.Sphere(new T.Vector3(0, model.h, 0), 3 * model.l)
  return { skin, bones, model }
}

export function pose(a, t, walk, rush, nod, turn) {
  const { bones, model, phase } = a
  const frames = model.walk
  const step = ((phase / (Math.PI * 2)) % 1) * (frames.length - 1)
  const i = Math.floor(step)
  const weight = walk * (0.74 + 0.65 * rush)
  for (let j = 0; j < bones.length; j++) {
    bones[j].rotation.x = T.MathUtils.lerp(frames[i][j], frames[i + 1][j], step - i) * weight
  }
  bones[1].rotation.x += nod * 0.86
  bones[1].rotation.y = turn * 0.61
  bones[2].rotation.x += nod * 0.14 + 0.035 * Math.sin(t * 1.9 + a.z)
  bones[2].rotation.y = turn * 0.39
  const flick = Math.sin(2.42 * t + a.x)
  bones[3].rotation.z = 0.22 * Math.max(0, flick) ** 8
  bones[4].rotation.z = -0.26 * Math.max(0, -flick) ** 8
  bones[5].rotation.y = 0.34 * Math.sin(phase * 0.5) + 0.17 * Math.sin(2.8 * t)
}
