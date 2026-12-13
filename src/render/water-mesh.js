import * as T from 'three'

// Blender water export: positions, flow triples and triangle indices.
// Copy from the byte stream to keep alignment independent of the bundler.
export function waterMesh(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const n = view.getUint32(0, true),
    m = view.getUint32(4, true)
  if (8 + n * 24 + m * 2 !== bytes.length || m % 3) throw Error('Uszkodzona siatka wody')
  const g = new T.BufferGeometry()
  const data = new T.InterleavedBuffer(new Float32Array(bytes.slice(8, 8 + n * 24).buffer), 6)
  g.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
  g.setAttribute('channel', new T.InterleavedBufferAttribute(data, 3, 3))
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.slice(8 + n * 24).buffer), 1))
  return g
}
