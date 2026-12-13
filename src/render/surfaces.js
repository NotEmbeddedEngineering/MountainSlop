import * as T from 'three'

// A single tileable, linear-data map. Packing the four materials together means
// the same lookup can supply both gravel and turf at the edge of a path.
export function createSurfaceAtlas() {
  const size = 512,
    wrap = size - 1
  const data = new Uint8ClampedArray(size * size * 4)
  let seed = 93761
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const source = Float32Array.from({ length: 256 * 256 }, random)
  const ease = (t) => t * t * (3 - 2 * t)
  function noise(x, y, period) {
    const u = x * period,
      v = y * period,
      mask = period - 1
    const i = Math.floor(u),
      j = Math.floor(v)
    const a = i & mask,
      b = (i + 1) & mask
    const c = (j & mask) << 8,
      d = ((j + 1) & mask) << 8
    const fx = ease(u - i),
      fy = ease(v - j)
    return (
      (source[c + a] * (1 - fx) + source[c + b] * fx) * (1 - fy) +
      (source[d + a] * (1 - fx) + source[d + b] * fx) * fy
    )
  }

  // R: multi-scale grain. G: fractured stone. Warp the joins so a whole
  // hillside never looks tiled with regular Voronoi polygons.
  for (let y = 0, k = 0; y < size; y++) {
    for (let x = 0; x < size; x++, k += 4) {
      const u = x / size,
        v = y / size
      const fine = noise(u, v, 128) * 0.55 + noise(u, v, 256) * 0.3 + random() * 0.15
      const body = noise(u, v, 8) * 0.45 + noise(u, v, 16) * 0.3 + noise(u, v, 32) * 0.25
      const grit = noise(u, v, 64) * 0.4 + fine * 0.6
      data[k] = 128 + (body - 0.5) * 180 + (grit - 0.5) * 117
      const px = 8 * u + 0.64 * body + 0.126 * grit,
        py = 8 * v + 0.41 * noise(v, u, 16) + 0.14 * noise(v, u, 64) + 0.031 * fine
      const ix = Math.floor(px),
        iy = Math.floor(py)
      let first = 8,
        second = 8,
        slab = 0
      for (let j = iy - 1; j <= iy + 1; j++) {
        for (let i = ix - 1; i <= ix + 1; i++) {
          const id = (i & 7) + 8 * (j & 7)
          const dx = px - i - 0.17 - source[id] * 0.66,
            dy = py - j - 0.17 - source[id + 64] * 0.66
          const d = dx * dx + dy * dy
          if (d < first) {
            second = first
            first = d
            slab = source[id + 128]
          } else if (d < second) second = d
        }
      }
      const seam = Math.sqrt(second) - Math.sqrt(first)
      const joint = Math.max(0, 1 - seam / 0.064)
      const lip = Math.max(0, 1 - Math.abs(seam - 0.087) / 0.046)
      data[k + 1] = 130 + (slab - 0.5) * 54 - (69 + body * 58) * joint + 32 * lip
      data[k + 2] = data[k + 3] = 128
    }
  }

  // B: grains of scree with dark contact edges. A: fine grass and fallen
  // needles. Wrap individual strokes as well as the underlying noise.
  for (let i = 0; i < 6800; i++) {
    const grass = i >= 1200
    const x = random() * size,
      y = random() * size,
      angle = random() * Math.PI
    const cs = Math.cos(angle),
      sn = Math.sin(angle)
    const r = grass ? 2 + random() * 5 : 1.15 + random() ** 3 * 6
    const width = grass ? 0.52 + random() * 0.64 : r * (0.47 + random() * 0.47)
    const value = grass ? random() * 235 - 103 : 39 + random() * 85
    const reach = Math.ceil(r * 1.16)
    for (let j = Math.floor(y) - reach; j <= y + reach; j++) {
      for (let k = Math.floor(x) - reach; k <= x + reach; k++) {
        const u = ((k - x) * cs + (j - y) * sn) / r,
          v = ((j - y) * cs - (k - x) * sn) / width
        const d = u * u + v * v
        if (d >= 1.32) continue
        const idx = 4 * ((j & wrap) * size + (k & wrap))
        if (grass) data[idx + 3] += value * (1 - d * 0.75)
        else data[idx + 2] = d < 0.82 ? 128 + value * (1 - d * 0.48) : 128 - 89 * (1.32 - d)
      }
    }
  }
  const atlas = new T.DataTexture(new Uint8Array(data.buffer), size, size, T.RGBAFormat)
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping
  atlas.magFilter = T.LinearFilter
  atlas.minFilter = T.LinearMipmapLinearFilter
  atlas.generateMipmaps = true
  atlas.needsUpdate = true
  return atlas
}

// Batch stores a separate vertex at every face corner. Average only the normals
// of coincident corners so that the original geometry and colours are preserved.
export function smoothStoneNormals(geometry) {
  if (geometry.hasAttribute('normal')) return
  geometry.computeVertexNormals()
  const pos = geometry.getAttribute('position').array
  const normals = geometry.getAttribute('normal').array
  const first = new Map(),
    shared = new Uint32Array(pos.length / 3)
  for (let i = 0; i < pos.length; i += 3) {
    const key = pos[i] * 0.771731 + pos[i + 1] * 0.642677 + pos[i + 2] * 0.214173
    const j = first.get(key)
    if (j === undefined || pos[j] !== pos[i] || pos[j + 1] !== pos[i + 1] || pos[j + 2] !== pos[i + 2]) {
      first.set(key, i)
      shared[i / 3] = i
    } else {
      shared[i / 3] = j
      for (let d = 0; d < 3; d++) normals[j + d] += normals[i + d]
    }
  }
  for (let i = 0; i < pos.length; i += 3) {
    const j = shared[i / 3]
    for (let d = 0; d < 3; d++) normals[i + d] = normals[j + d]
  }
  geometry.normalizeNormals()
}

export const surfaceFunctions = `
#if defined(GROUND) || defined(ROCK) || defined(WOODLAND)
uniform sampler2D surfaceAtlas;

// Blend perpendicular projections, so cliffs and overhangs keep their scale.
vec4 mineralSample(vec3 p,vec3 n) {
 vec3 w=n*n;
 w*=w;
 w/=max(.001,w.x+w.y+w.z);
 return texture2D(surfaceAtlas,p.zy)*w.x+
        texture2D(surfaceAtlas,p.xz)*w.y+
        texture2D(surfaceAtlas,p.xy)*w.z;
}

// Recover the tangent-space gradient from a height in metres. Clamp the
// perturbation near silhouettes and keep the underlying low-poly profile.
vec3 surfaceRelief(vec3 p,vec3 normal,float h) {
 vec3 dx=dFdx(p),dy=dFdy(p);
 vec3 r1=cross(dy,normal),r2=cross(normal,dx);
 vec3 slope=(dFdx(h)*r1+dFdy(h)*r2)/max(.0000001,abs(dot(dx,r1)));
 return normalize(normal-slope*inversesqrt(1.+6.*dot(slope,slope)));
}
#endif
`

export const surfaceShader = `
#if defined(WOODLAND) && !defined(DISTANT_TREE)
 {
 // Sample the repeating, mip-filtered atlas in the unbent tree's frame.
 // Stretch its fractured channel along the trunk. Flecks in the litter
 // channel add finer scales to the fans of needles and patches of moss.
 float weight=1.-smoothstep(8.,32.,distance(eye,P));
 vec3 p=treePos;
 vec2 uv=p.xz+vec2(.38,-.71)*p.y;
 vec4 fleck=texture2D(surfaceAtlas,uv*.86);
 vec3 barkPos=p*vec3(1.47,.25,1.47);
 vec2 warp=vec2(.042,.023)*(fleck.r-.5);
 vec4 xBark=texture2D(surfaceAtlas,barkPos.xy+warp);
 vec4 zBark=texture2D(surfaceAtlas,barkPos.zy+warp);
 vec2 bark=(xBark.rg+zBark.rg-1.);
 float green=smoothstep(.02,.067,C.g-C.r);
 float gold=smoothstep(.37,.58,(C.g-C.b)/max(.01,C.g));
 float wood=1.-max(green,gold);
 float grooves=.46*bark.x+.97*bark.y;
 float leaflets=.51*(fleck.r-.5)+.74*(fleck.a-.5);
 c*=1.+weight*mix(leaflets,grooves,wood);
 #ifndef FALLEN
 float base=1.-smoothstep(.22,1.42,p.y+.5*grooves);
 float lichen=wood*weight*base*smoothstep(.35,.68,fleck.r+.1*fleck.a);
 c=mix(c,vec3(.34,.39,.14)*(.82+leaflets),lichen*.76);
 #endif
 n=surfaceRelief(P,n,weight*mix(.002*leaflets,.006*grooves,wood));
 }
#endif
#if defined(GROUND) || defined(ROCK)
 {
 #ifdef GROUND
 const float smoothing=.72;
 #else
 const float smoothing=.58;
 #endif
 // The distant ring and cave walls may face inward. Keep the interpolated
 // normal in the same hemisphere as the visible geometric surface.
 if(dot(NS,NS)>.0001) n=normalize(mix(n,normalize(NS)*(dot(NS,n)<0.?-1.:1.),smoothing));
 float closeUp=1.-smoothstep(8.,39.,distance(P,cameraPosition));
 vec2 drift=P.xz+P.y*vec2(.48,-.81);
 float broad=texture2D(surfaceAtlas,drift*.0083).r;
 vec4 plate=mineralSample(P*vec3(.113,.195,.133)+broad*.052,n);
 vec2 beds=vec2(dot(P.xz,vec2(.053,.068)),P.y*.102+P.x*.017-P.z*.008);
 float layer=texture2D(surfaceAtlas,beds+.074*broad+.023*plate.r).r;
 vec4 grain=mineralSample(P*vec3(.73,.97,.81),n);
 float rough=clamp(.5+1.32*(plate.r*.36+layer*.35+grain.r*.15+broad*.14-.5),0.,1.);
 float joints=plate.g-.51;
 float sand=grain.r-.5;
 float vein=smoothstep(.626,.76,layer+.13*sand)*smoothstep(.42,.67,plate.r);
 float stoneLight=1.+joints*.73+(.23*sand+.19*(grain.g-.51))*closeUp;
 float ridge= n.y*.92+rough*.45+.17*plate.r+P.y*.00305-.115*n.x;
 float snow=smoothstep(1.184,1.30,ridge)*smoothstep(123.,186.,P.y);
 float stoneWeight=1., moss=0., pathMask=0., leafLitter=0., grit=0.;
 #ifdef GROUND
 stoneWeight=smoothstep(.219,.50,.95-n.y+rough*.24+smoothstep(66.,126.,P.y)*.45);
 vec3 stone=mix(vec3(.207,.237,.282),vec3(.675,.607,.526),smoothstep(.19,.81,rough));
 stone*=.77+.34*C.g;
 // Gravel and fibrous vegetation use their own, finer world scales.
 vec4 earth=texture2D(surfaceAtlas,P.xz*.389+vec2(.11,.18));
 vec4 chips=texture2D(surfaceAtlas,mat2(.8,.6,-.6,.8)*P.xz*.91);
 grit=(earth.b-.51)*.85+(chips.b-.51)*.49;
 leafLitter=earth.a-.5+(chips.a-.5)*.51;
 vec3 turf=C*(.77+.28*earth.r+.18*broad+.52*leafLitter);
 turf+=vec3(.12,.078,.018)*smoothstep(.56,.82,broad+.4*sand);
 c=mix(turf,stone,stoneWeight);
 #ifndef DISTANT
 vec2 tp=(P.xz+vec2(480.,585.)+vec2(plate.r-.5,sand)*.93)/960.;
 float trackDensity=texture2D(track,clamp(tp,0.,1.)).r;
 pathMask=smoothstep(.12,.84,trackDensity+.36*sand+.18*(earth.r-.5));
 #endif
 vec3 soil=mix(vec3(.47,.308,.181),vec3(.928,.793,.579),rough);
 soil=mix(soil,stone*1.21,smoothstep(64.,122.,P.y));
 soil*=.91+.14*earth.r+.15*sand;
 soil+=vec3(.28,.31,.35)*grit;
 c=mix(c,soil,pathMask*.96);
 stoneWeight*=1.-pathMask*.82;
 #else
 #ifndef CAVE
 // Some outdoor batches include bushes alongside boulders.
 float shrub=max(smoothstep(.025,.107,C.g-C.r),smoothstep(.215,.322,C.r-C.g));
 stoneWeight=1.-shrub;
 snow*=stoneWeight;
 #endif
 c=C*(1.+stoneWeight*(rough-.5)*.91);
 #endif
 #ifndef CAVE
 moss=smoothstep(.61,.79,broad+.42*sand+.10*n.y)*stoneWeight*
      (1.-smoothstep(69.,137.,P.y))*smoothstep(-.23,.52,n.y);
 c=mix(c,vec3(.32,.425,.196)*(.74+.52*plate.r),moss*.72);
 #endif
 c*=mix(1.,stoneLight,stoneWeight);
 c+=vec3(.139,.134,.119)*vein*stoneWeight;
 float relief=(.019*joints+.013*(plate.r-.5)+.0036*sand)*stoneWeight;
 relief+=.0052*grit*pathMask+.0015*leafLitter*(1.-pathMask)*(1.-stoneWeight);
 #ifndef CAVE
 float dusting=smoothstep(105.,180.,P.y)*white*max(n.y,0.)*.47;
 snow=mix(snow,1.,dusting);
 vec3 ice=mix(vec3(.785,.847,.948),vec3(.992,.991,.979),smoothstep(.23,.72,rough));
 ice=mix(ice,vec3(.66,.728,.82)+.12*sand,pathMask*.57);
 ice+=.061*sand+.037*(grain.a-.5);
 c=mix(c,ice,snow);
 relief=mix(relief,.0018*sand+.0028*(plate.r-.5),snow);
 #endif
 #ifndef DISTANT
 n=surfaceRelief(P,n,relief*closeUp);
 #endif
 #ifndef CAVE
 float wet=white*(1.-smoothstep(80.,160.,P.y));
 if(wet>.01) {
  float spec=pow(max(0.,dot(reflect(normalize(P-cameraPosition),n),sun)),28.);
  c=mix(c,c*vec3(.675,.74,.766)+vec3(.33,.384,.42)*spec,wet);
 }
 #endif
 }
#endif
`
