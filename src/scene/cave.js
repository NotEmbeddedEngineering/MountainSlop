import { waterMesh } from '../render/water-mesh.js'
import poolBytes from './sapphire.mesh'
import * as T from 'three'
import { U, scene, common, geometry, stoneMat } from '../render/view.js'
import { surfaceFunctions, surfaceShader } from '../render/surfaces.js'
import { readMesh } from '../render/mesh.js'
import { Batch } from '../render/batch.js'
import { clamp, noise, random, ss } from '../world/terrain.js'
import { caveSection, passages, caveDepth, poolLevel, lampSites, crystalBeds } from '../world/cave.js'
import lampBytes from './lantern.mesh'
import oreBytes from './orecart.mesh'
import quartzBytes from './quartz.mesh'
import calciteBytes from './calcite.mesh'

const group = new T.Group()
group.userData.noShadow = true
const rng = random(80341),
  lamps = []
const rockColor = 0x897f7d
function lamp(x, y, z, range, tint) {
  lamps.push({ x, y, z, range, tint })
}

// Static coloured bounce light on the rock. Keep the beam and mineral
// reflections dynamic so they respond to the player's position and aim.
function undergroundMaterial(stone) {
  return new T.ShaderMaterial({
    uniforms: U,
    side: T.DoubleSide,
    vertexColors: true,
    defines: stone ? { CAVE: 1, ROCK: 1 } : { CAVE: 1 },
    vertexShader: `
      attribute vec3 irradiance;
      varying vec3 C,P,NS,lightTint;
      void main(){
        C=color; P=position; NS=normal; lightTint=irradiance;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:
      common +
      `
      varying vec3 C,P,NS,lightTint;
      ${surfaceFunctions}
      #ifndef ROCK
        uniform sampler2D surfaceAtlas;
      #endif
      void main(){
        vec3 n=normalize(cross(dFdx(P),dFdy(P)));
        vec3 c=C;
        ${surfaceShader}
        vec3 viewDir=normalize(eye-P);
        float b=beam(P),facing=max(0.,dot(n,viewDir));
        float outside=1.-smoothstep(0.,10.,min(length(P.xz-vec2(217.5,-58.5)),length(P.xz-vec2(-21.,-93.))));
        float flicker=1.+.034*sin(time*3.1+P.x*.2)+.018*sin(time*9.2);
        vec3 fill=lightTint*vec3(flicker,1.,1.)*(.78+.12*n.y+.21*n.x+.17*n.z);
        vec3 ambient=vec3(.094,.122,.168)*(.82+.24*n.y);
        vec3 lit=c*(ambient+fill+vec3(.58,.65,.76)*outside*(1.-.7*night)+vec3(1.,.876,.66)*b*(.49+.71*facing));
        #ifdef ROCK
          float wet=texture2D(surfaceAtlas,(P.xz+.52*P.y)*.45).g;
          lit+=(lightTint*.24+vec3(.2,.3,.49)*b)*pow(1.-facing,3.)*smoothstep(.42,.71,wet);
        #else
          // Long fibres for timber. Turn the grain along the lintels and sleepers.
          vec2 across=vec2(dot(P.xz,vec2(.8944,.4472)),dot(P.xz,vec2(.4472,-.8944)));
          bool lintel=P.y>22.95&&P.y<23.45&&P.x>259.&&P.z<-109.;
          bool tie=P.y<19.63&&P.x>259.&&P.z<-109.;
          vec2 wood=lintel||tie ? vec2(P.y+across.y*.58,across.x) : vec2(across.x+across.y*.72,P.y);
          float burl=texture2D(surfaceAtlas,wood*vec2(.73,.41)).r;
          vec4 fibres=texture2D(surfaceAtlas,wood*vec2(2.85,.126)+vec2(.10*burl,.04*burl));
          if(C.r>C.b+.068&&C.g<.7){
            float grain=.77+.80*(fibres.r-.5)+.57*(fibres.g-.5)+.44*(burl-.5);
            vec3 bounce=fill/(1.+fill*.34);
            lit=c*(ambient+bounce*vec3(.91,1.31,1.65)+vec3(.6,.52,.45)*b)*grain;
          }else if(C.r<.53&&C.b>C.r){
            float shine=pow(max(0.,dot(n,normalize(vec3(.12,.95,.21)+viewDir))),9.);
            lit=lit*(.72+.35*fibres.r)+vec3(.15,.19,.25)*shine;
          }
          if(C.b>.79&&C.g>.47&&C.r<.61){
            float shine=.65+.35*abs(dot(n,normalize(vec3(.4,.8,.2))));
            lit=mix(lit,C*shine+.28*pow(1.-facing,2.),.83);
          }
          if(C.r>.98&&C.g>.7)lit=vec3(1.34,.87,.36)*flicker;
        #endif
        float haze=1.-exp(-.009*distance(eye,P));
        gl_FragColor=vec4(mix(lit,vec3(.048,.108,.16),haze),1.);
      }`,
  })
}
function addLit(g, m) {
  const pos = g.attributes.position
  const shade = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    for (const l of lamps) {
      const dx = x - l.x
      if (Math.abs(dx) > l.range) continue
      const d = (dx * dx + (y - l.y) ** 2 + (z - l.z) ** 2) / (l.range * l.range)
      if (d < 1) {
        const f = (1 - d) ** 2 / (1 + 8 * d)
        for (let j = 0; j < 3; j++) shade[3 * i + j] += l.tint[j] * f
      }
    }
  }
  g.setAttribute('irradiance', new T.BufferAttribute(shade, 3))
  if (!g.attributes.normal) g.computeVertexNormals()
  group.add(new T.Mesh(g, m))
}

function vault(x, z, section) {
  const { base, width, clearance } = section
  const rise = Math.sqrt(clamp((clearance + 0.32) / width))
  const height = Math.min(13.9, 3.8 + 0.85 * width)
  const rim = 2.28 + noise(x * 0.37, z * 0.37) * 1.11 + 0.36 * noise(x * 0.92, z * 0.92)
  return (
    base +
    rim +
    (height - rim + noise(x * 0.22, z * 0.22) * 1.2 + noise(x * 0.62, z * 0.62) * 0.42) * rise
  )
}

function tunnels() {
  // Pair the floor and roof at their shared irregular rim. Both routes
  // are meshed as a single field, leaving the forks genuinely open.
  const pos = [],
    col = [],
    indices = [],
    prev = new Map()
  const step = 0.5
  for (let iz = -284; iz <= -92; iz++)
    for (let ix = -62; ix <= 560; ix++) {
      const x = ix * step,
        z = iz * step
      if ((x < 217.5 && z > -74) || (x < 0 && z > -93)) continue
      const section = caveSection(x, z)
      const { clearance, base, width, floor } = section
      if (clearance < -1.65) continue
      const id = iz * 1024 + ix
      const k = pos.length / 3,
        edge = ss(1.02, -0.31, clearance)
      const n = noise(x * 0.45, z * 0.45)
      const shake = ss(0.06, 3, caveDepth(x, z) * 3)
      const px = x + n * 0.24 * shake,
        pz = z + noise(x * 0.39 + 68, z * 0.4) * 0.24 * shake
      const rim = base + 2.28 + noise(x * 0.37, z * 0.37) * 1.11 + 0.36 * noise(x * 0.92, z * 0.92)
      const bottom = floor + 0.012 + (rim - floor - 0.012) * edge
      const top = vault(x, z, section)
      const lip = x > 207 && z > -74 ? ss(217.5, 219.35, x) : x < 0 ? ss(-93, -94.5, z) : 1
      // Tuck the rim behind the cliff face. The floor reaches the exact threshold.
      const inset = 1.38 * (1 - lip)
      const offsetX = x > 207 ? inset : 0,
        offsetZ = x < 0 ? -inset : 0
      pos.push(px + offsetX * edge, bottom, pz + offsetZ * edge, px + offsetX, top, pz + offsetZ)
      const tone = 0.79 + 0.29 * n + 0.08 * rng()
      const dirt = 1 - ss(0.04, 1.3, bottom - floor)
      col.push(
        (0.5 + 0.13 * dirt) * tone,
        (0.47 + 0.09 * dirt) * tone,
        0.49 * tone,
        0.5 * tone,
        0.47 * tone,
        0.49 * tone
      )
      const a = prev.get(id - 1),
        b = prev.get(id - 1024),
        d = prev.get(id - 1025)
      if (a !== undefined && b !== undefined && d !== undefined) {
        indices.push(d, a, b, a, k, b, d + 1, b + 1, a + 1, a + 1, b + 1, k + 1)
      }
      prev.set(id, k)
    }
  const g = geometry(pos, col, indices)
  g.computeVertexNormals()
  return g
}

// Merge repeated Blender assets into a few batches with baked world coordinates.
function place(b, mesh, x, y, z, s = 1, yaw = 0, invert = false) {
  const { position: p, color: c } = mesh.attributes,
    start = b.p.length / 3
  const cs = Math.cos(yaw) * s,
    sn = Math.sin(yaw) * s
  for (let i = 0; i < p.count; i++) {
    b.p.push(
      x + cs * p.getX(i) + sn * p.getZ(i),
      y + (invert ? -s : s) * p.getY(i),
      z - sn * p.getX(i) + cs * p.getZ(i)
    )
    b.c.push(c.getX(i), c.getY(i), c.getZ(i))
  }
  for (const id of mesh.index.array) b.ind.push(id + start)
}
function pool() {
  const g = waterMesh(poolBytes)
  const water = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: U,
      side: T.DoubleSide,
      vertexShader: `varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
      fragmentShader:
        common +
        `
      varying vec3 P;
      void main(){
        vec2 q=P.xz-vec2(108.,-119.);
        float d=length(q*vec2(.91,1.));
        float v=fbm(q*vec2(.8,1.1)+vec2(.08,-.28)*time);
        float rim=smoothstep(5.8,7.2,d+v*.45);
        vec2 axis=normalize(eye.xz-P.xz+.0001);
        vec2 uv=vec2(dot(q,axis),dot(q,vec2(axis.y,-axis.x)));
        float glitter=noise2(vec2(uv.x*9.,uv.y*1.8)+v*1.6-time*.13);
        float rip=0.;
        for(int i=0;i<8;i++){
          float id=float(i);
          vec2 src=vec2(sin(id*2.7),cos(id*2.7))*(1.9+3.1*fract(id*.618+.27));
          float t=fract(time*.65+id*.349);
          float r=distance(q,src);
          rip+=exp(-22.*abs(r-1.6*t))*(1.-t);
        }
        vec3 col=mix(vec3(.008,.113,.17),vec3(.06,.68,.67),.43*v+rim*.32);
        float streak=pow(max(0.,.5+.5*cos(uv.y*1.66+v*3.)),5.)*.27;
        float fresnel=pow(1.-max(0.,normalize(eye-P).y),3.);
        vec3 reflection=reflect(normalize(P-eye), normalize(vec3((glitter-.5)*.12,1.,(v-.5)*.22)));
        vec2 mirrorPos=q+reflection.xz*(2./max(.16,reflection.y));
        col=mix(col,vec3(.014,.059,.095)+vec3(.06,.41,.49)*(smoothstep(.42,.76,fbm(mirrorPos*.21))),fresnel*.87);
        col+=vec3(.29,.83,1.)*(streak*(.29+glitter)+rip*.54+smoothstep(.79,.98,glitter)*.27);
        gl_FragColor=vec4(col+vec3(.16,.29,.26)*beam(P),1.);
      }`,
    })
  )
  group.add(water)
}

function droplets() {
  const seeds = []
  for (let i = 0; i < 8; i++) {
    const d = 1.9 + 3.1 * ((i * 0.618 + 0.27) % 1)
    seeds.push(108 + Math.sin(i * 2.7) * d, poolLevel, -119 + Math.cos(i * 2.7) * d)
  }
  for (let i = 0; i < 23; i++) {
    const x = 244 + rng() * 9 - 4.5,
      z = -95 + rng() * 8 - 4
    seeds.push(x, caveSection(x, z).floor, z)
  }
  const drops = new T.Points(
    geometry(seeds),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time;varying float fade;
    void main(){
      float t=fract(.65*time+.349*float(gl_VertexID));
      vec4 p=viewMatrix*vec4(position+vec3(0.,(1.-t*t)*9.,0.),1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(19./max(.1,-p.z),1.,7.);
      fade=smoothstep(0.,.42,t);
    }`,
      fragmentShader: `varying float fade;
    void main(){gl_FragColor=vec4(.47,.95,1.,fade*(1.-smoothstep(.22,.51,length(gl_PointCoord-.5))));}`,
    })
  )
  group.add(drops)
}

export function makeCave() {
  const stone = undergroundMaterial(true),
    details = undergroundMaterial(false)
  const lampModel = readMesh(lampBytes),
    quartz = readMesh(quartzBytes),
    drip = readMesh(calciteBytes)
  const props = new Batch(),
    rocks = new Batch(),
    outer = new Batch()
  const warm = [2.5, 1.08, 0.32],
    cool = [0.21, 1.32, 1.62]
  function light(x, z) {
    const y = caveSection(x, z).floor
    props.box(x, y + 0.28, z, 0.2, 1.05, 0.2, 0x56372b)
    props.box(x, y + 0.82, z, 0.47, 0.105, 0.47, 0x54382a)
    place(props, lampModel, x, y + 0.88, z, 1.15, rng() * 5)
    lamp(x, y + 1.23, z, 12.4, warm)
  }
  // Old rail line into the abandoned side gallery.
  const theta = Math.atan2(-8, 16)
  const point = (d, w, h) => [260 + d * 0.4472 + w * 0.8944, 19.5 + h, -112 - d * 0.8944 + w * 0.4472]
  for (let i = 0; i <= 26; i++) {
    const [x, y, z] = point(i * 0.72, 0, 0.042)
    props.box(x, y, z, 1.91, 0.132, 0.243, i % 2 ? 0x604536 : 0x754727, 0, theta)
    for (const s of [-1, 1]) {
      props.box(...point(i * 0.72, 0.59 * s, 0.111), 0.31, 0.026, 0.18, 0x423e41, 0, theta)
      for (const bolt of [0.47, 0.71])
        props.box(...point(i * 0.72, bolt * s, 0.13), 0.042, 0.055, 0.05, 0x696768, 0, theta)
    }
  }
  for (const s of [-1, 1]) {
    props.beam(point(1.48, 1.52 * s, 3.97), point(13.45, 1.52 * s, 3.97), 0.2, 0x74503a)
    props.beam(point(-0.34, 0.59 * s, 0.15), point(19, 0.59 * s, 0.15), 0.088, 0x657277, 0.11)
  }
  place(props, readMesh(oreBytes), 268, 19.68, -128, 1, theta)
  lamp(268, 21.5, -128, 6, cool)
  for (const d of [1.5, 7.1, 13.2]) {
    for (const s of [-1, 1]) {
      props.beam(point(d, 2.36 * s, -0.6), point(d, 2.07 * s, 3.81), 0.34, 0x814627)
      props.beam(point(d, 2.14 * s, 2.38), point(d, 1.03 * s, 3.67), 0.22, 0x965736)
      for (const h of [0.31, 2.24, 3.43]) {
        const span = (2.32 - h * 0.066) * s
        props.box(...point(d, span, h), 0.46, 0.125, 0.46, 0x353639, 0, theta)
        for (const face of [-1, 1])
          props.gem(...point(d + 0.232 * face, span, h), 0.052, 0.051, 0.035, 0x877970, 0, theta)
      }
      props.box(...point(d, 2.23 * s, 3.73), 0.16, 0.52, 0.51, 0x484041, 0, theta)
    }
    props.beam(point(d, -2.53, 3.73), point(d, 2.53, 3.73), 0.39, 0x68351f)
  }
  for (const [x, z] of lampSites) light(x, z)
  for (const [x, z, s] of crystalBeds) {
    const y = caveSection(x, z).floor
    place(props, quartz, x, y - 0.05, z, s, rng() * 6)
    lamp(x, y + 0.76 * s, z, 7 + 2 * s, cool)
  }
  lamp(108, 3, -119, 16, [0.09, 0.61, 0.89])
  for (const path of passages)
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [u, v] = path[i],
        dist = Math.hypot(u - x, v - z)
      for (let j = 0; j < dist * 1.7; j++) {
        const t = rng(),
          a = x + (u - x) * t,
          b = z + (v - z) * t
        const offset = caveSection(a, b).width * (rng() < 0.5 ? 1 : -1) * (0.69 + 0.19 * rng())
        const px = a - ((v - z) / dist) * offset,
          pz = b + ((u - x) / dist) * offset
        const sec = caveSection(px, pz)
        if (sec.clearance < 0.12 || sec.clearance > 2.42 || caveDepth(px, pz) < 0.23) continue
        const r = 0.21 + rng() * 0.89
        rocks.rock(
          px,
          sec.floor + 0.25 * r,
          pz,
          r,
          r * (0.5 + rng()),
          r * 0.81,
          rockColor,
          rng(),
          rng(),
          rng()
        )
        if (rng() < 0.24) place(rocks, drip, px, sec.floor, pz, r * 0.93, rng() * 6)
        const roof = vault(px, pz, sec)
        if (roof - sec.floor > 4.9 && rng() < 0.49)
          place(rocks, drip, px, roof + 0.07, pz, 0.52 + rng() * 0.98, rng() * 6, true)
      }
    }
  // Irregular ribs of rock break the edges of the larger chambers.
  for (const [x, z, r] of [
    [108, -116, 12.6],
    [244, -95, 8.2],
    [183, -114, 6.1],
    [268, -128, 5.9],
  ]) {
    for (let i = 0; i < 68; i++) {
      const a = i * 2.39,
        px = x + Math.sin(a) * (r - 0.23),
        pz = z + Math.cos(a) * (r - 0.23)
      const sec = caveSection(px, pz)
      if (sec.clearance > 1.17) continue
      const w = 0.48 + rng() * 1.04
      rocks.rock(
        px,
        sec.floor + 1.5 * rng(),
        pz,
        w,
        w * (1.15 + rng()),
        w * 0.88,
        0x776a68,
        rng(),
        rng(),
        rng()
      )
      if (i % 4 === 0) place(rocks, drip, px, sec.floor, pz, 1.54, rng() * 6)
    }
  }
  for (let i = 0; i < 2350; i++) {
    const path = passages[Math.floor(rng() * passages.length)],
      j = Math.floor(rng() * (path.length - 1))
    const [x, z] = path[j],
      [u, v] = path[j + 1],
      t = rng()
    const px = x + (u - x) * t + rng() * 6 - 3,
      pz = z + (v - z) * t + rng() * 6 - 3
    const sec = caveSection(px, pz)
    if (sec.clearance < 0.45 || caveDepth(px, pz) < 0.16) continue
    const r = 0.028 + rng() ** 2 * 0.17
    rocks.gem(px, sec.floor, pz, r, 0.51 * r, r * 0.87, 0x756963, 0.27, rng() * 6, 0)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      outer.rock(
        218.5 + rng() * 0.48,
        49 + i * 1.64,
        -58.5 + side * (4.84 + 0.37 * rng()),
        1.96,
        2.04,
        1.68,
        0x726760,
        0.11,
        rng(),
        0.13
      )
      outer.rock(-21 + side * 4.05, 0.28 + i * 1.5, -94.1, 1.46, 1.92, 1.19, 0x635c55, 0.14, rng(), 0.06)
    }
  }
  for (let i = -3; i <= 3; i++)
    outer.rock(
      218.25,
      56.26 - 0.097 * i * i,
      -58.5 + i * 1.18,
      1.86,
      1.42,
      1.54,
      0x857a71,
      0.2,
      rng(),
      0.08
    )
  // Embed the foot of the arch in a talus slope instead of a straight cut.
  for (const s of [-1, 1])
    for (let i = 0; i < 27; i++) {
      const r = 0.18 + rng() ** 2 * 0.96,
        k = rng()
      outer.rock(
        217.72 - 1.6 * k,
        49 + r * 0.19,
        -58.5 + s * (2.88 + r * 0.7 + rng() * 1.7),
        r,
        0.91 * r,
        1.17 * r,
        0x847b72,
        rng(),
        rng(),
        rng()
      )
      outer.rock(
        -21 + s * (2.53 + r * 0.54 + rng()),
        0.44 + r * 0.22,
        -93.23 + k * 0.98,
        r * 0.93,
        r * 0.73,
        r,
        0x675f5a,
        rng(),
        rng(),
        rng()
      )
    }
  outer.mesh(stoneMat)
  addLit(tunnels(), stone)
  addLit(rocks.geo(), stone)
  addLit(props.geo(), details)
  pool()
  droplets()
  scene.add(group)
}
export function caveFrame(p) {
  group.visible =
    !!p?.underground ||
    !p ||
    Math.hypot(p.x - 217.5, p.z + 58.5) < 112 ||
    Math.hypot(p.x + 21, p.z + 93) < 112
  U.cave.value = p?.cave || 0
}
