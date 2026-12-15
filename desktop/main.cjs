const { app, BrowserWindow, dialog, Menu, screen } = require('electron')
const { mkdirSync } = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

// Keep the same Chromium profile in development, portable and installed builds.
const profile = path.join(app.getPath('appData'), 'CichaGran')
mkdirSync(profile, { recursive: true })
app.setPath('userData', profile)
app.setPath('sessionData', profile)

const entry = path.join(app.isPackaged ? process.resourcesPath : path.dirname(__dirname), 'index.html')
let game

function restrictToGame(contents) {
  const localURL = pathToFileURL(entry).href
  const allowed = (sender, permission) =>
    sender === contents && (permission === 'pointerLock' || permission === 'fullscreen')
  const session = contents.session
  session.setPermissionCheckHandler(allowed)
  session.setPermissionRequestHandler((sender, permission, reply) => reply(allowed(sender, permission)))
  session.webRequest.onBeforeRequest(({ url }, reply) => {
    reply({ cancel: url !== localURL && !url.startsWith('data:') })
  })
  contents.on('will-navigate', (event) => event.preventDefault())
  contents.on('will-frame-navigate', (event) => event.preventDefault())
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
}

function openGame() {
  if (game) {
    if (game.isMinimized()) game.restore()
    game.focus()
    return
  }
  const { width, height } = screen.getPrimaryDisplay().workAreaSize
  game = new BrowserWindow({
    title: 'Cicha Grań',
    width: Math.min(width, 1440),
    height: Math.min(height, 900),
    backgroundColor: '#1d3432',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  game.on('closed', () => { game = null })
  const contents = game.webContents
  restrictToGame(contents)
  // F and the in-game button use HTML fullscreen. F11 must leave the same mode.
  contents.on('before-input-event', (event, key) => {
    if (key.code !== 'F11' || key.type !== 'keyDown') return
    event.preventDefault()
    if (key.isAutoRepeat || key.control || key.alt || key.meta) return
    contents.executeJavaScript(
      'document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()',
      true
    ).catch((error) => console.error(error))
  })
  game.loadFile(entry).catch((error) => {
    if (contents.isDestroyed()) return
    dialog.showErrorBox('Cicha Grań', 'Nie udało się otworzyć pliku gry.\n' + error.message)
    app.quit()
  })
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null)
    openGame()
    app.on('activate', openGame)
    app.on('second-instance', openGame)
  })
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
