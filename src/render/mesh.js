import * as T from 'three'
import { geometry } from './view.js'
// Blender export: local millimetres, RGB8 and triangle indices.
export function readMesh(bytes) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const count = data.getUint32(0, true),
    size = data.getUint32(4, true)
  const pos = new Float32Array(count * 3),
    col = new Float32Array(count * 3)
  const idx = new Uint16Array(size)
  let offset = 8
  for (let i = 0; i < count; i++, offset += 9) {
    for (let j = 0; j < 3; j++) {
      pos[3 * i + j] = data.getInt16(offset + 2 * j, true) / 1000
      col[3 * i + j] = data.getUint8(offset + 6 + j) / 255
    }
  }
  for (let i = 0; i < size; i++) idx[i] = data.getUint16(offset + 2 * i, true)
  const g = geometry(pos, col)
  g.setIndex(new T.BufferAttribute(idx, 1))
  return g
}
