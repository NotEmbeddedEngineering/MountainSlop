export function load(id) {
  try {
    return JSON.parse(localStorage.getItem(id))
  } catch {
    return null
  }
}
export function store(id, data) {
  try {
    localStorage.setItem(id, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
