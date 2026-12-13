import * as T from 'three'
import { geometry } from './view.js'
// Local millimetres for props, centimetres for the valley-scale tunnel mesh.
export function readMesh(bytes, unitsPerMetre = 1000) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const count = data.getUint32(0, true),
    size = data.getUint32(4, true)
  if (8 + 9 * count + 2 * size !== data.byteLength || size % 3)
    throw Error('Niepoprawna geometria modelu')
  const pos = new Float32Array(count * 3),
    col = new Float32Array(count * 3)
  const idx = new Uint16Array(size)
  let offset = 8
  for (let i = 0; i < count; i++, offset += 9) {
    for (let j = 0; j < 3; j++) {
      pos[3 * i + j] = data.getInt16(offset + 2 * j, true) / unitsPerMetre
      col[3 * i + j] = data.getUint8(offset + 6 + j) / 255
    }
  }
  for (let i = 0; i < size; i++) idx[i] = data.getUint16(offset + 2 * i, true)
  const g = geometry(pos, col)
  g.setIndex(new T.BufferAttribute(idx, 1))
  return g
}

// Collections exported together by art/sculpt.py. Each payload uses
// the same local coordinates and RGB8 format as the tower.
export function readPack(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const parts = {},
    decoder = new TextDecoder()
  for (let i = 0; i < bytes.length; ) {
    const key = decoder.decode(bytes.subarray(i, i + 16)).split('\0')[0]
    const n = view.getUint32(i + 16, true)
    i += 20
    if (!n || i + n > bytes.length || parts[key]) throw Error('Niepoprawny model ' + key)
    parts[key] = readMesh(bytes.subarray(i, i + n))
    i += n
  }
  return parts
}
