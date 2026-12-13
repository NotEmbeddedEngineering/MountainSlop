import * as T from 'three'
import { Batch } from '../render/batch.js'
import { common, U, glow, scene, geometry } from '../render/view.js'
import { ground, random, solid } from '../world/terrain.js'

const tau = Math.PI * 2
const iron = 0x30363c,
  rope = 0xe9c384,
  cedar = 0x724629,
  coal = 0x241a19
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// Bark, sapwood, heartwood and two broken strips of glowing char per burning log.
function log(batch, embers, a, b, r, lit = false) {
  const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
  const across = new T.Vector3(axis.z, 0, -axis.x).normalize()
  const up = new T.Vector3().crossVectors(axis, across)
  const edge = (angle, t) =>
    new T.Vector3(...between(a, b, t))
      .addScaledVector(across, Math.cos(angle) * r)
      .addScaledVector(up, Math.sin(angle) * r)
      .toArray()
  batch.beam(a, b, r, lit ? coal : cedar, r, true)
  for (const [end, side] of [
    [a, -1],
    [b, 1],
  ]) {
    const cap = new T.Vector3(...end)
    const inset = (d) =>
      cap
        .clone()
        .addScaledVector(axis, d * side)
        .toArray()
    batch.beam(end, inset(0.008), r * 0.81, lit ? 0x8e5033 : 0xe3aa70, r * 0.81, true)
    batch.beam(inset(0.008), inset(0.012), r * 0.56, lit ? 0x61311c : 0xc98b50, r * 0.56, true)
  }
  for (let k = 0; k < 6; k++) {
    const angle = (k * tau) / 6 + r * 10
    batch.beam(edge(angle, 0.05), edge(angle, 0.94), 0.012, lit ? 0x4e3229 : 0x492b18)
    if (lit && k % 2 === 0) {
      embers.beam(edge(angle, 0.23), edge(angle + 0.19, 0.55), 0.011, 0xe13a0c)
      embers.beam(edge(angle + 0.19, 0.55), edge(angle - 0.1, 0.77), 0.009, 0xff841b)
    }
  }
}

function firepit(batch, embers, rng, x, y, z) {
  batch.rock(x, y - 0.018, z, 1.08, 0.104, 1.03, 0x37261c)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      r = 0.9 + 0.063 * rng()
    const xx = x + r * Math.sin(a),
      zz = z + r * Math.cos(a)
    const color = new T.Color(0x918479).multiplyScalar(0.64 + 0.55 * rng())
    batch.rock(
      xx,
      ground(xx, zz) + 0.08,
      zz,
      0.205 + rng() * 0.065,
      0.135 + 0.091 * rng(),
      0.175 + rng() * 0.045,
      color,
      rng() * 0.27,
      a,
      rng() * 0.51
    )
  }
  for (let i = 0; i < 98; i++) {
    const a = tau * rng(),
      r = 0.72 * Math.sqrt(rng()),
      s = 0.044 + 0.078 * rng()
    const hot = rng() > 0.57
    const color = hot ? (rng() > 0.63 ? 0xff6a13 : 0xb71e06) : rng() > 0.67 ? 0x73605b : coal
    const pieces = hot ? embers : batch
    pieces.gem(
      x + r * Math.sin(a),
      y + 0.065 + rng() * 0.031,
      z + r * Math.cos(a),
      s,
      0.67 * s,
      s * 0.87,
      color,
      rng(),
      a,
      rng()
    )
  }
  for (const s of [-1, 1]) {
    log(
      batch,
      embers,
      [x - 0.64, y + 0.225, z + s * 0.24],
      [x + 0.67, y + 0.225, z + s * 0.24],
      0.108,
      true
    )
    log(
      batch,
      embers,
      [x + s * 0.225, y + 0.416, z - 0.59],
      [x + s * 0.225, y + 0.416, z + 0.57],
      0.088,
      true
    )
    log(
      batch,
      embers,
      [x + 0.57 * s, y + 0.166, z + 0.31 * s],
      [x + 0.06 * s, y + 0.639, z + 0.114 * s],
      0.074,
      true
    )
  }
  solid(x, z, 0.92)
}

// Each tongue has a separate circular cross-section and a tapered, curling
// spine. The samples travel upwards along each spine as the flame burns.
function fire(x, y, z) {
  const pos = [],
    index = [],
    rings = 13,
    sides = 8
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j <= rings; j++) {
      for (let k = 0; k < sides; k++) {
        const a = pos.length / 3,
          b = k === sides - 1 ? a + 1 - sides : a + 1
        pos.push((k * tau) / sides, j / rings, i)
        if (j < rings) index.push(a, a + sides, b, b, a + sides, b + sides)
      }
    }
  }
  const geo = geometry(pos, null, index)
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0.82, 0), 1.6)
  const mat = new T.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time,white;
      varying float level,heat;
      void main(){
        float id=position.z, h=position.y, phase=id*2.39996;
        float radial=sqrt(id/16.);
        float speed=7.6+1.6*sin(id*3.93);
        float tick=time*speed+phase*3.7;
        float wave=tick-h*5.7;
        float pulse=sin(tick)*.15+.09*sin(tick*1.63+id)+.08*sin(time*8.);
        float reach=(1.34-.72*radial)*(1.+pulse)*(1.-white*.12);
        float r=(.225-.09*radial)*(.7+.43*sin(h*3.8))*pow(max(0.,1.-h),.76);
        r*=1.+.21*sin(wave)+.08*sin(3.*position.x+wave);
        vec2 axis=vec2(cos(phase),sin(phase))*.475*radial*(1.-h*.44);
        axis+=vec2(.09+.105*sin(wave),.075*cos(wave*1.38+phase))*h*h;
        axis.x+=.112*h*sin(time*2.1-h*1.75);
        vec2 q=axis+r*vec2(cos(position.x),sin(position.x));
        level=h;
        heat=.1 + .68*(1.-h)+.23*(1.-radial)+.058*sin(wave);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q.x,reach*h,q.y,1.);
      }
    `,
    fragmentShader: `
      varying float level,heat;
      void main(){
        vec3 c=mix(vec3(1.,.16,.009),vec3(1.,.57,.026),smoothstep(.15,.55,heat));
        c=mix(c,vec3(1.,.99,.64),smoothstep(.49,.85,heat));
        float a=smoothstep(.0,.13,level)*(1.-smoothstep(.44,1.,level));
        gl_FragColor=vec4(c,.86*a);
      }
    `,
  })
  const flames = new T.Mesh(geo, mat)
  flames.position.set(x, y + 0.153, z)
  flames.renderOrder = 2
  flames.userData.noShadow = true
  scene.add(flames)
}

// Soft wind-borne smoke and incandescent splinters use one quad batch each.
// Their positions and lifetimes are independent of frame rate.
function plume(x, y, z, smoke, rng) {
  const pos = [],
    data = [],
    index = []
  const n = smoke ? 18 : 54
  for (let i = 0; i < n; i++) {
    const k = 4 * i,
      a = rng(),
      b = rng()
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      pos.push(u, v, i / n)
      data.push(a, b)
    }
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  const geo = geometry(pos, null, index)
  geo.setAttribute('uv', new T.Float32BufferAttribute(data, 2))
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 2, 0), 5)
  const mat = new T.ShaderMaterial({
    uniforms: U,
    defines: smoke ? { SMOKE: 1 } : {},
    transparent: true,
    depthWrite: false,
    blending: smoke ? T.NormalBlending : T.AdditiveBlending,
    vertexShader: `
      uniform float time;
      varying vec2 offset;
      varying float age,seed;
      void main(){
        seed=uv.x;
        float a=seed*6.28318;
        #ifdef SMOKE
          age=fract(position.z+time*(.21+uv.y*.1));
          float rise=.72+age*4.25;
          vec2 shape=vec2(.29+age*.88);
          vec2 drift=vec2(.24*cos(a)+age*age*2.16+.31*sin(time*1.4-age*5.),sin(a)*.23+age*.6);
        #else
          age=fract(position.z+time*(.55+uv.y*.55));
          float rise=.34+(2.6+uv.y*1.8)*age*(1.-age*.47);
          vec2 shape=vec2(.009,.027)*(.68+uv.y)*(1.-age*.63);
          vec2 drift=vec2(cos(a),sin(a))*(.21+.53*age)+vec2(.48,.2)*age*age;
          drift.x+=sin(time*5.+a+age*3.)*.085;
        #endif
        vec4 v=modelViewMatrix*vec4(drift.x,rise,drift.y,1.);
        offset=position.xy;
        v.xy+=offset*shape;
        gl_Position=projectionMatrix*v;
      }
    `,
    fragmentShader:
      common +
      `
      varying vec2 offset;
      varying float age,seed;
      void main(){
        float edge=1.-smoothstep(.12,1.,length(offset));
        #ifdef SMOKE
          float wisps=fbm(offset*1.32+vec2(seed*19.,-age*2.));
          float density=smoothstep(.2,.8,wisps)*smoothstep(0.,.26,age)*(1.-age);
          vec3 color=mix(vec3(.82,.61,.41),vec3(.55,.61,.64),smoothstep(.03,.46,age));
          gl_FragColor=vec4(color*(1.-night*.59),edge*density*.19);
        #else
          vec3 color=mix(vec3(1.,.8,.29),vec3(1.,.18,.012),age);
          gl_FragColor=vec4(color,edge*(1.-smoothstep(.18,1.,age)));
        #endif
      }
    `,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.position.set(x, y, z)
  mesh.renderOrder = smoke ? 3 : 4
  mesh.userData.noShadow = true
  scene.add(mesh)
}

function halo(x, y, z, size) {
  const m = new T.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 offset;
      void main(){
        offset=uv*2.-1.;
        vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
        v.xy+=position.xy;
        gl_Position=projectionMatrix*v;
      }
    `,
    fragmentShader: `
      varying vec2 offset;
      uniform float time,night;
      void main(){
        float falloff=max(0.,1.-length(offset));
        float glow=pow(falloff,2.4)*(.55+.35*night+.09*sin(time*8.)+.05*sin(time*19.));
        gl_FragColor=vec4(1.,.37,.066,glow);
      }
    `,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(size, size), m)
  mesh.position.set(x, y, z)
  mesh.renderOrder = 5
  mesh.userData.noShadow = true
  scene.add(mesh)
}

function flysheetMaterial() {
  return new T.ShaderMaterial({
    uniforms: U,
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: `
      varying vec3 localPos,world,canvas;
      void main(){
        canvas=color;
        localPos=position;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:
      common +
      `
      varying vec3 localPos,world,canvas;
      void main(){
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        float daylight=.54+.53*max(0.,dot(n,sun))*(1.-white);
        vec3 light=mix(vec3(daylight),vec3(.11,.17,.26),night);
        float lamp=length(localPos-vec3(.88,.7,1.73));
        float hearth=length(world-vec3(66.,3.91,291.));
        float shimmer=.77+.115*sin(time*8.)+.038*sin(time*19.);
        light+=vec3(1.,.76,.42)*(.37+.77*night)*exp(-.85*lamp);
        light+=vec3(1.,.75,.39)*shimmer*(1.-smoothstep(.0,6.6,hearth));
        light+=vec3(.97,.84,.64)*beam(world);
        vec2 st=vec2(localPos.x+localPos.y*.38,localPos.z);
        float weave=.95+.083*noise2(st*124.)+.058*sin(24.*st.x+2.3*sin(3.*st.y));
        gl_FragColor=vec4(mist(canvas*light*weave,world),1.);
      }
    `,
  })
}

function tent() {
  const panel = new Batch(),
    gear = new Batch(),
    light = new Batch()
  const golden = 0xf28b2e,
    red = 0x9e3f1e,
    spruce = 0x204241,
    canvas = 0xe6b776
  const group = new T.Group()
  group.position.set(70, 3.085, 290)
  group.rotation.y = -1.38
  scene.add(group)
  // Sag the canvas between poles and give both ends a darker weather strip.
  const fabric = (s, u, v) => [
    s * 1.6 * u,
    (1 - u) * (1.96 - 0.108 * Math.cos(v * 1.57)) + 0.055 - 0.085 * Math.sin(Math.PI * u),
    v * 1.76,
  ]
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 12; j++) {
        const a = i / 5,
          b = (i + 1) / 5,
          c = (j - 6) / 6,
          d = (j - 5) / 6
        const p = fabric(s, a, c),
          q = fabric(s, b, c),
          r = fabric(s, a, d),
          t = fabric(s, b, d)
        const dye = j === 0 || j === 11 ? red : golden
        panel.tri(p, q, r, dye)
        panel.tri(q, t, r, dye)
        if (i === 4) gear.beam(q, t, 0.032, spruce)
        if (j === 3 || j === 9) gear.beam(p, q, 0.012, red)
        if (j === 0) gear.beam(p, q, 0.024, canvas)
        if (j === 11) gear.beam(r, t, 0.024, canvas)
        if (i === 0 && s === 1) gear.beam(p, r, 0.036, red)
      }
    }
    const apex = [0, 1.96, 1.654],
      foot = [s * 1.57, 0.013, 1.654],
      mid = [s * 1.06, 0.02, 1.674]
    const opening = [0, 1.54, 1.674]
    panel.tri(apex, foot, mid, golden)
    panel.tri(apex, mid, opening, golden)
    gear.beam(apex, foot, 0.034, cedar, 0.034, true)
    gear.beam(mid, opening, 0.053, canvas, 0.053, true)
    for (const f of [0.26, 0.73])
      gear.beam(between(mid, opening, f), between(mid, opening, f + 0.042), 0.061, red, 0.061, true)
    for (const end of [-1, 1]) {
      const pin = [s * 2.08, 0.015, 2.1 * end]
      gear.beam(fabric(s, 0.57, end), pin, 0.013, rope)
      gear.beam(pin, [s * 2.12, -0.115, 2.145 * end], 0.046, iron)
    }
  }
  panel.tri([0, 1.97, -1.691], [-1.59, 0.01, -1.691], [1.59, 0.01, -1.691], red)
  gear.box(0, 0.01, 0, 3.23, 0.158, 3.52, spruce)
  gear.box(-0.16, 0.124, 0.05, 1.09, 0.076, 2.79, 0xc3a17a)
  for (let i = 0; i < 9; i++) {
    gear.rock(-0.14, 0.239, -0.8 + i * 0.223, 0.483, 0.15, 0.182, i === 8 ? 0x72938f : 0x226568)
  }
  gear.rock(-0.15, 0.22, -1.193, 0.397, 0.16, 0.286, canvas)
  // Lantern on a short cord at the doorway.
  const vertical = (y, h, r, dye, batch = gear) =>
    batch.beam([0.88, y, 1.815], [0.88, y + h, 1.815], r, dye, r, true)
  gear.beam([0.82, 0.973, 1.68], [0.88, 0.97, 1.815], 0.022, iron)
  vertical(0.852, 0.119, 0.012, iron)
  vertical(0.78, 0.087, 0.11, iron)
  vertical(0.57, 0.215, 0.086, 0xffdb96, light)
  vertical(0.531, 0.058, 0.114, iron)
  for (const s of [-1, 1]) gear.box(0.88 + 0.098 * s, 0.674, 1.815, 0.013, 0.235, 0.013, iron)
  gear.mesh(undefined, group)
  panel.mesh(flysheetMaterial(), group)
  light.mesh(glow, group)
  const lamp = group.localToWorld(new T.Vector3(0.88, 0.67, 1.815))
  halo(lamp.x, lamp.y, lamp.z, 1.42)
  solid(70, 290, 1.63, 1.7, true)
}

function furniture(batch) {
  // Seat by the downstream bank, a stump table and an enamel mug.
  const seat = ground(63.79, 290.7)
  for (const z of [290.02, 291.35]) {
    const y = ground(63.79, z)
    log(batch, null, [63.49, y + 0.083, z], [64.12, y + 0.083, z], 0.108)
  }
  log(batch, null, [63.79, seat + 0.339, 289.65], [63.79, seat + 0.407, 291.77], 0.198)
  solid(63.79, 290.71, 0.19, 1.04, true)
  const sx = 64.48,
    sz = 292.64,
    h = ground(sx, sz) + 0.53
  batch.beam([sx, h - 0.6, sz], [sx, h, sz], 0.312, cedar, 0.312, true)
  batch.beam([sx, h, sz], [sx, h + 0.01, sz], 0.268, 0xc48642, 0.268, true)
  batch.beam([sx, h + 0.01, sz], [sx, h + 0.144, sz], 0.079, 0x297583, 0.079, true)
  batch.beam([sx, h + 0.144, sz], [sx, h + 0.159, sz], 0.082, 0xf2e5be, 0.082, true)
  batch.beam([sx, h + 0.159, sz], [sx, h + 0.16, sz], 0.073, 0x442718, 0.073, true)
  batch.shape(new T.TorusGeometry(0.046, 0.009, 5, 12), sx + 0.096, h + 0.085, sz, 1, 1, 1, 0x297583)
  solid(sx, sz, 0.294)
  const woodY = ground(68.48, 292.62)
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4 - row; i++) {
      const z = 292.31 + 0.193 * i + row * 0.096,
        y = woodY + 0.097 + 0.165 * row
      log(batch, null, [67.99 + 0.09 * Math.sin(i + row), y, z], [69.03, y, z], 0.092)
    }
  }
  solid(68.49, 292.6, 0.54, 0.35, true)
}

export function camp() {
  const x = 66,
    z = 291,
    y = ground(x, z)
  const batch = new Batch(),
    embers = new Batch()
  firepit(batch, embers, random(611), x, y, z)
  furniture(batch)
  batch.mesh()
  embers.mesh(glow)
  tent()
  fire(x, y, z)
  plume(x, y, z, false, random(89))
  plume(x, y, z, true, random(45))
  halo(x, y + 0.61, z, 3.04)
}
