import * as T from 'three'

// Polar strips, closed by wrapping indices instead of a duplicate seam.
// Each sample stores distance to the valley centre and elevation in dm.
export function ranges(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const layers = view.getUint16(0, true),
    cols = view.getUint16(2, true),
    rows = view.getUint16(4, true)
  const result = []
  let cursor = 6
  if (bytes.length !== layers * cols * rows * 4 + cursor) throw Error('Uszkodzona siatka panoramy')
  for (let layer = 0; layer < layers; layer++) {
    const pos = [],
      col = [],
      indices = []
    for (let i = 0; i < cols; i++) {
      const a = (i / cols) * Math.PI * 2
      for (let j = 0; j < rows; j++) {
        const r = view.getUint16(cursor, true) / 10,
          h = view.getInt16(cursor + 2, true) / 10
        cursor += 4
        pos.push(Math.cos(a) * r, h, Math.sin(a) * r - 99)
        const air = layer * 0.063 + (0.05 * j) / rows
        col.push(0.23 + air, 0.32 + air, 0.385 + air)
        if (j < rows - 1) {
          const k = i * rows + j,
            n = ((i + 1) % cols) * rows + j
          indices.push(k, k + 1, n, n, k + 1, n + 1)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    result.push(g)
  }
  return result
}
