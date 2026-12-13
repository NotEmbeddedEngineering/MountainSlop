// In Node, the scene graph and colliders can be built without a GPU.
// No canvas painting is needed for pathfinding checks.
const drawing = new Proxy({}, { get: () => () => {} })
global.document = { createElement: () => ({ getContext: () => drawing }) }
import('./pointer-lock.js')
  .then(() => import('./routes.js'))
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
