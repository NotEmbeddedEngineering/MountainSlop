import * as T from 'three'
import { scene, U, common } from '../render/view.js'
export function sign(text, x, y, z, w, h, ang = 0, light = false) {
  let canvas = document.createElement('canvas'),
    ct = canvas.getContext('2d')
  canvas.width = 1024
  canvas.height = (1024 * h) / w
  ct.fillStyle = light ? '#e1ac58' : '#422a1b'
  ct.fillRect(0, 0, 1024, canvas.height)
  ct.strokeStyle = ct.fillStyle = light ? '#322619' : '#f3d9a8'
  ct.lineWidth = 4
  ct.strokeRect(12, 12, 1000, canvas.height - 24)
  ct.font = 'bold ' + Math.min(canvas.height * 0.63, 1550 / text.length) + 'px Arial'
  ct.textAlign = 'center'
  ct.textBaseline = 'middle'
  ct.fillText(text, 512, canvas.height * 0.525, 875)
  for (const px of [41, 983]) {
    ct.beginPath()
    ct.arc(px, canvas.height / 2, 8, 0, Math.PI * 2)
    ct.fill()
  }
  let map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  const face = new T.ShaderMaterial({
    uniforms: { ...U, lettering: { value: map } },
    vertexShader: `
      varying vec2 coord;
      varying vec3 world;
      void main(){
        coord=uv;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:
      common +
      `
      uniform sampler2D lettering;
      varying vec2 coord;
      varying vec3 world;
      void main(){
        vec3 c=texture2D(lettering,coord).rgb;
        c*=mix(vec3(1.-.13*dusk),vec3(.31,.36,.48),night)+vec3(.69,.64,.5)*beam(world);
        gl_FragColor=vec4(mist(c,world),1.);
      }`,
  })
  let m = new T.Mesh(new T.PlaneGeometry(w, h), face)
  m.userData.noShadow = true
  m.position.set(x, y, z)
  m.rotation.y = ang
  scene.add(m)
}
