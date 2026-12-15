import { load, store } from './play/storage.js'
import * as T from 'three'
import { generate, clamp, hyp, mix, ss, spots, base, water } from './world/terrain.js'
import { camera, scene, renderer, makeGround, resize, shadows, lighting, U } from './render/view.js'
import exposure from './scene/dolina.mesh'
import panorama from './scene/panorama.mesh'
import rocksBytes from './scene/skaly.mesh'
import { readPack } from './render/mesh.js'
import { formations } from './scene/geology.js'
import forestBytes from './scene/las.mesh'
import broadleafBytes from './scene/lisciaste.mesh'
import fallenBytes from './scene/wykroty.mesh'
import { buildings } from './scene/buildings.js'
import { raiseGear, drawGear } from './scene/gear.js'
import { outdoors, updateForest } from './scene/nature.js'
import { makeWater, reflection } from './render/water.js'
import { stairDirection, platform, tower } from './world/tower.js'
import towerData from './scene/bukowiec.mesh'
import { lookout } from './scene/tower.js'
import { landmarks, animateHut } from './scene/landmarks.js'
import { species, wildlife, animalStep, motes, resetBears } from './scene/wildlife.js'
import { bearName, health, updateHealth } from './play/encounters.js'
import { dragon, dragonStep } from './play/dragon.js'
import { makeDragon, dragonFrame, dragonInView } from './scene/dragon.js'
import { feetAt, eyeHeight, simulate, walker, solids, restHere, region } from './play/hike.js'
import {
  soundStart,
  audioSettings,
  duck,
  landscape,
  stepSound,
  creature,
  encounterSound,
  bell,
  shutter,
} from './play/sound.js'
import { skyEffects, weatherFrame, clearTraces, trace } from './render/weather.js'
import { navigator as trailTarget, routeNames } from './play/guide.js'
import { atlas, guide } from './ui/atlas.js'
import { skyClock, targetAngle, isNight, restUntil } from './world/sky.js'
import { makeCave, caveFrame } from './scene/cave.js'
import { caveGuide, cavePlaces } from './world/cave.js'
import { undergroundMap } from './ui/cave-map.js'
import { pointerLock } from './ui/pointer-lock.js'
const advanceSky = skyClock()
let wyrm = dragon(),
  vitals = health()
function resetEncounters() {
  wyrm = dragon()
  vitals = health()
  resetBears()
}
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  icon = (s) => '<svg><use href="#i-' + s + '"/></svg>',
  key = (s) => '<kbd>' + s + '</kbd>',
  pi = Math.PI
const tap = matchMedia('(pointer:coarse)').matches
let mode = 'loading',
  source = 'home',
  p = null,
  goal = spots.at(-1),
  fresh = null,
  clock = 1.86,
  last = 0,
  frame = 0,
  lastPaint = 0
let keys = {},
  held = false,
  thumb = { x: 0, z: 0 },
  fullscreenPending = false,
  drag = false,
  finger = null,
  fp = [0, 0],
  toastTime = 0,
  queued = [],
  savedAt = 0,
  oldLighting = -1,
  weather = 0,
  zoomKey = false,
  photo = false,
  help = 0
const saveId = 'cicha-gran.walk.1',
  optId = 'cicha-gran.prefs.1',
  defaultGoal = spots.at(-1)
const prefs = {
  volume: 76,
  music: 36,
  sense: 90,
  mute: false,
  quality: tap ? 0 : 1,
  period: 0,
  magnification: 3.5,
  climate: 0,
  bob: true,
  tilt: true,
}
Object.assign(prefs, load(optId) || {})
const albumId = 'cicha-gran.album.1'
let photos = load(albumId),
  shoot = false,
  currentPhoto = 0
if (!Array.isArray(photos)) photos = []
photos = photos.filter(
  (a) =>
    typeof a?.data === 'string' &&
    a.data.startsWith('data:image/jpeg;base64,') &&
    typeof a.text === 'string'
)
function snap() {
  if (mode !== 'play') return
  if (photos.length >= 8) {
    toastTime = 0
    queued.unshift(['Album jest pełny. Otwórz dziennik i usuń wybrane zdjęcie.', 3.1])
    return
  }
  shoot = true
}
function takePhoto() {
  shoot = false
  const src = renderer.domElement,
    frame = document.createElement('canvas'),
    s = Math.min(
      1,
      1440 / Math.max(src.width, src.height),
      Math.sqrt(1000000 / (src.width * src.height))
    )
  frame.width = Math.round(src.width * s)
  frame.height = Math.round(src.height * s)
  const g = frame.getContext('2d')
  g.filter = 'saturate(1.09) contrast(1.045)'
  g.drawImage(src, 0, 0, frame.width, frame.height)
  let record = {
    data: frame.toDataURL('image/jpeg', 0.84),
    text: region(p) + ' · ' + (base + Math.round(feetAt(p))) + ' m',
  }
  photos.unshift(record)
  let success = store(albumId, photos)
  $('#flash').animate([{ opacity: 0.74 }, { opacity: 0 }], { duration: 270, easing: 'ease-out' })
  shutter()
  toastTime = 0
  queued.unshift([
    icon('camera') +
      (success
        ? 'Zdjęcie w dzienniku · ' + photos.length + ' / 8'
        : 'Zdjęcie w pamięci karty. Pobierz je z dziennika.'),
    2.6,
  ])
}
$('#snap').onclick = $('#shoot').onclick = snap
function soundPref() {
  audioSettings(prefs.volume * 0.01, prefs.music * 0.01, prefs.mute)
  $('#audio').innerHTML = icon(prefs.mute ? 'mute' : 'sound')
  $('#audio').title = prefs.mute ? 'Włącz dźwięk' : 'Wycisz dźwięk'
}
function save() {
  if (p && mode !== 'home' && mode !== 'loading') {
    fresh = {
      ...p,
      goal: goal ? { x: goal.x, z: goal.z } : null,
      stairGuide: 0,
      zoom: false,
      locked: false,
      stamina: 1,
    }
    if (!store(saveId, fresh) && !save.warn) {
      queue('Zapis dostępny tylko do zamknięcia karty.', 4)
      save.warn = true
    }
  }
}
function queue(text, seconds = 3) {
  queued.push([text, seconds])
}
function inputNotice(text) {
  $('#toast').textContent = text
  toastTime = 4
}
function discover(item, beast) {
  if (p.seen[item.id]) return
  p.seen[item.id] = Math.round(p.seconds) + 1
  if (item.id === 'peak') return
  queue(
    icon(beast ? 'paw' : 'pin') +
      '<div><b>' +
      (beast ? 'Obserwacja' : 'Odkryte miejsce') +
      '</b><strong>' +
      item.name +
      '</strong></div>',
    2.95
  )
  bell()
  if (beast?.k !== undefined) creature(beast.k, beast.x, beast.z)
  save()
}
function visited() {
  if (p.underground) {
    for (const item of cavePlaces) if (hyp(p.x - item.x, p.z - item.z) < item.r) discover(item)
    return
  }
  for (let item of spots) {
    let d = hyp(item.x - p.x, item.z - p.z)
    if (item.id === 'peak') {
      if (p.done) discover(item)
      continue
    }
    if (item.id === 'lake') {
      if (hyp(p.x + 3, p.z) < 88 || (water(p.x, p.z) === 0 && feetAt(p) < 2.5)) discover(item)
    } else if (d < item.r && (item.id !== 'tower' || feetAt(p) >= platform - 0.01)) discover(item)
  }
  if (
    goal &&
    goal !== defaultGoal &&
    (goal.id !== 'tower' || feetAt(p) >= platform - 0.01) &&
    hyp(goal.x - p.x, goal.z - p.z) < 6
  ) {
    goal = p.done ? null : defaultGoal
    queue(goal ? 'Kolejny cel · Wielka Turnia' : 'Jesteś na miejscu', 2)
  }
}
function setMode(m) {
  mode = m
  document.body.dataset.mode = m
  $('#modal').hidden = ['play', 'home', 'loading'].includes(m)
  if (m !== 'play') {
    if (p) p.stairGuide = 0
    mouseLock.release()
    keys = {}
    drag = false
    finger = null
    held = false
    thumb = { x: 0, z: 0 }
    $('#knob').style.transform = ''
    zoomKey = false
    document.body.classList.remove('zoom')
    duck(true)
  } else duck(false)
}
function home() {
  p = null
  setMode('home')
  source = 'home'
  goal = defaultGoal
  photo = false
  $('#start').innerHTML = (fresh ? 'Kontynuuj wędrówkę' : 'Wyrusz na szlak') + icon('next')
  $('#fresh').hidden = !fresh
  resetSize()
}
function resetSize() {
  resize(prefs.quality)
  if (mode === 'home' || !p) titleView()
  oldLighting = -1
}
function titleView() {
  let asp = camera.aspect
  camera.position.set(29, 11.93, 110)
  camera.fov = asp < 1 ? 68 : 56
  camera.rotation.set(asp < 1 ? 0.155 : 0.154, asp < 1 ? 0.024 : 0.159, 0, 'YXZ')
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  let pt = new T.Vector3(45, 282, -375).project(camera)
  $('#summit').style.left = (1 + pt.x) * 50 + '%'
  $('#summit').style.top = (1 - pt.y) * 50 - 0.69 + '%'
}
const view = $('#view')
const mouseLock = pointerLock(view, {
  isPlaying: () => mode === 'play',
  onLost: () => panel('pause'),
  onError: () => inputNotice('Nie udało się przejąć kursora. Przeciągnij widok myszą albo użyj strzałek.'),
})
function capture(event) {
  // Start or the next canvas click provides its own activation after fullscreen.
  if (fullscreenPending) return
  if (!tap || ['mouse', 'pen'].includes(event?.pointerType)) mouseLock.capture(event)
}
function play(event) {
  setMode('play')
  document.activeElement?.blur()
  $('#hud').style.visibility = photo ? 'hidden' : 'visible'
  $('#toast').innerHTML = ''
  toastTime = 0
  updateHUD(0)
  capture(event)
  if (event?.code === 'Escape' && !tap)
    inputNotice('Kliknij w widok, by przejąć kursor, lub użyj strzałek.')
  soundStart()
  duck(false)
}
function start(event, restart = false) {
  let data = restart ? null : fresh
  p = Object.assign(walker(), data || {})
  if (!Number.isFinite(p.hp) || p.hp <= 0 || p.hp > 100) p.hp = 100
  resetEncounters()
  // A pre-spiral save may be in the old tower's solid central frame.
  if (!Number.isFinite(p.feet) && hyp(p.x - tower.x, p.z - tower.z) < 5.2) {
    p.x = tower.x - 0.8
    p.z = tower.z + 6
    p.yaw = 0
  }
  p.velocity = 0
  p.zoom = false
  p.viewY = eyeHeight(p)
  goal = data
    ? data.goal
      ? spots.find((s) => s.x === data.goal.x && s.z === data.goal.z) || {
          ...data.goal,
          name: 'Własny punkt',
        }
      : null
    : defaultGoal
  queued = []
  photo = false
  clearTraces()
  help = data ? 0 : 9
  oldLighting = -1
  savedAt = 0
  play(event)
  save()
}
function respawn(event, defeatedBy) {
  let cp = p.checkpoint || [20, 101]
  p.x = cp[0]
  p.z = cp[1]
  p.yaw = cp[2] ?? -0.287
  p.pitch = 0.08
  p.lift = 0
  p.underground = false
  p.cave = 0
  p.feet = undefined
  p.stairGuide = 0
  p.viewY = feetAt(p) + 1.73
  p.velocity = 0
  p.mode = 'idle'
  p.zoom = false
  p.hp = 100
  resetEncounters()
  p.stamina = 1
  p.locked = false
  p.route = 0
  goal = p.done ? null : defaultGoal
  queued = []
  if (defeatedBy) {
    photo = false
    shoot = false
    panel('defeat', defeatedBy)
  } else {
    play(event)
    save()
  }
}
function rest() {
  if (!p || mode !== 'play') return
  let h = restHere(p)
  if (!h) return
  p.hp = 100
  vitals = health()
  p.stamina = 1
  p.locked = false
  p.checkpoint = h === 'hut' ? [62, 50.7, -0.64] : [66, 294, 0]
  const morning = isNight(prefs.period, p)
  if (prefs.period === 0) restUntil(p, morning)
  else {
    prefs.period = morning ? 1 : 4
    store(optId, prefs)
  }
  oldLighting = -1
  save()
  bell()
  queue(
    icon('peak') +
      '<div><b>Zapisano punkt powrotu</b>' +
      (morning ? 'Odpoczynek do rana' : 'Odpoczynek do nocy') +
      '</div>',
    3.8
  )
}
const row = (a, b) => '<div class="row">' + a + '<span>' + b + '</span></div>'
const btn = (a, b, c = 'plain') => '<button class="' + c + '" data-to="' + a + '">' + b + '</button>'
function slider(label, id, min = 0, max = 100) {
  return row(
    label,
    '<input aria-label="' +
      label +
      '" type="range" min="' +
      min +
      '" max="' +
      max +
      '" id="' +
      id +
      '" value="' +
      prefs[id] +
      '"><output>' +
      prefs[id] +
      '%</output>'
  )
}
function select(label, id, values) {
  return row(
    label,
    '<select aria-label="' +
      label +
      '" id="' +
      id +
      '">' +
      values
        .map(
          (s, i) =>
            '<option value="' + i + '" ' + (prefs[id] == i ? 'selected' : '') + '>' + s + '</option>'
        )
        .join('') +
      '</select>'
  )
}
function check(label, id) {
  return row(
    label,
    '<input aria-label="' +
      label +
      '" id="' +
      id +
      '" type="checkbox" ' +
      (prefs[id] ? 'checked' : '') +
      '>'
  )
}
function timeFmt(seconds) {
  return Math.floor(seconds / 60) + ' min ' + Math.floor(seconds % 60) + ' s'
}
function panel(m, defeatedBy) {
  if (mode === 'play') {
    save()
    source = 'play'
  }
  if (mode === 'home') source = 'home'
  if (mode === 'pause') source = 'pause'
  let title = '',
    content = '',
    tag = 'Cicha Grań',
    style = ''
  setMode(m)
  if (m === 'options') {
    title = 'Ustawienia'
    content =
      slider('Głośność', 'volume') +
      slider('Muzyka', 'music') +
      check('Wycisz dźwięk', 'mute') +
      slider('Czułość widoku', 'sense', 20, 180) +
      select('Grafika', 'quality', ['Oszczędna', 'Wysoka', 'Bardzo wysoka']) +
      select('Światło', 'period', [
        'Cykl dnia i nocy',
        'Jasny dzień',
        'Złota godzina',
        'Zmierzch',
        'Noc',
        'Świt',
      ]) +
      select('Pogoda', 'climate', ['Zmienna', 'Pogodnie', 'Opady']) +
      check('Kołysanie przy chodzeniu', 'bob') +
      check('Widok podąża za stokiem', 'tilt') +
      btn('back', 'Gotowe', 'main')
  } else if (m === 'controls') {
    title = 'Sterowanie'
    content = tap
      ? '<p>Lewy drążek służy do chodzenia. Przesuń palcem po prawej stronie, żeby się rozejrzeć. Przytrzymaj strzałkę, by biec lub wspinać się. Włącz lornetkę i użyj przycisków − i +, żeby zmienić powiększenie. Latarkę włączysz ikoną obok aparatu.</p>'
      : row('Chodzenie', ['W', 'A', 'S', 'D'].map(key).join(' ')) +
        row('Rozglądanie', 'Mysz lub strzałki') +
        row('Bieg', key('Shift')) +
        row('Wspinaczka', key('W') + ' + ' + key('Spacja')) +
        row('Prowadzenie po schodach', 'Przytrzymaj ' + key('Spacja')) +
        row('Lornetka', 'Prawy przycisk lub ' + key('Q')) +
        row('Powiększenie 2× – 12×', 'Kółko myszy lub ' + key('−') + ' ' + key('+')) +
        row('Trzymaj lornetkę w dłoniach', key('B')) +
        row('Latarka', key('L')) +
        row('Noc / poprzednie światło', key('N')) +
        row('Odpoczynek przy schronisku lub biwaku', key('E')) +
        row('Zmień szlak lub cel w jaskini', key('G')) +
        row('Mapa i dziennik', key('M') + ' ' + key('J')) +
        row('Zdjęcie do dziennika', key('C')) +
        row('Ukrycie interfejsu', key('H')) +
        row('Pełny ekran i pauza', key('F') + ' ' + key('Esc'))
    content +=
      '<p>Wspinaj się, trzymając kierunek i ' +
      (tap ? 'strzałkę' : 'spację') +
      '. Przy łańcuchach zużywasz mniej sił. Zatrzymaj się, aby odzyskać siły. W głębokiej wodzie płyniesz automatycznie. Jeśli kursor jest widoczny, przeciągnij widok myszą lub kliknij w grę.</p>' +
      '<p>Kiedy ' +
      bearName +
      ' ryknie, uskocz w bok. Gdy smok nabiera powietrza, schowaj się za zakrętem. Zdrowie wraca po chwili spokoju lub po odpoczynku przy schronisku lub na biwaku.</p>' +
      btn('back', 'Rozumiem', 'main')
  } else if (m === 'pause') {
    source = 'play'
    title = 'Przerwa na szlaku'
    tag = region(p) + ' · ' + (base + Math.round(feetAt(p))) + ' m'
    content =
      row('Czas wędrówki', timeFmt(p.seconds)) +
      row('Przebyta droga', Math.round(p.meters) + ' m') +
      btn('resume', 'Wróć na szlak ' + icon('next'), 'main') +
      '<div class="grid">' +
      btn('map', icon('map') + 'Mapa', '') +
      btn('book', icon('book') + 'Dziennik', '') +
      btn('controls', icon('key') + 'Sterowanie', '') +
      btn('options', icon('settings') + 'Ustawienia', '') +
      '</div>' +
      btn('respawn', p.checkpoint ? 'Wróć do miejsca odpoczynku' : 'Wróć na polanę startową') +
      btn('home', 'Zapisz i wyjdź do menu')
  } else if (m === 'defeat') {
    title = 'Powrót na szlak'
    tag = defeatedBy + ' · 0 HP'
    content =
      '<p>' +
      (defeatedBy === 'Smok Wawelski'
        ? 'Dosięgnął Cię ogień smoka. Gdy rozbłyśnie jego paszcza, zejdź z linii ognia lub skryj się za zakrętem.'
        : `Dopadł Cię ${bearName}. Po ryku odskocz w bok, zanim rozpędzi się na dobre.`) +
      '</p><p>Odzyskujesz pełne zdrowie. Wszystkie odkrycia i zdjęcia zostają w dzienniku.</p>' +
      btn('resume', p.checkpoint ? 'Wróć do miejsca odpoczynku' : 'Wróć na polanę', 'main')
  } else if (m === 'win') {
    title = 'Wielka Turnia'
    tag = 'Szczyt zdobyty · 2148 m n.p.m.'
    content =
      '<p>Stoisz na dachu Cichej Grani. Za Tobą widać staw, wąską wstęgę potoku i obie drogi na szczyt.</p>' +
      row('Czas wejścia', timeFmt(p.seconds)) +
      row('Pokonany dystans', Math.round(p.meters) + ' m') +
      row(
        'Wpisy w dzienniku',
        Object.keys(p.seen).length + ' / ' + (spots.length + cavePlaces.length + species.length)
      ) +
      btn('view', 'Obejrzyj panoramę ' + icon('next'), 'main') +
      btn('resume', 'Wędruj dalej') +
      btn('home', 'Zapisz i wyjdź do menu')
  } else if (m === 'confirm') {
    title = 'Nowa wyprawa'
    content =
      '<p>Obecny zapis wędrówki i wpisy w dzienniku zostaną zastąpione. Ustawienia pozostaną bez zmian.</p>' +
      btn('new', 'Rozpocznij od nowa', 'main') +
      btn('back', 'Anuluj')
  } else if (m === 'map') {
    title = 'Mapa doliny'
    style = 'wide'
    tag = 'Cicha Grań · ' + (base + Math.round(feetAt(p))) + ' m n.p.m.'
    content =
      '<div class="atlas"><canvas id="map" width="900" height="900" aria-label="Mapa szlaków"></canvas><div><h3>Cel kompasu</h3><div class="trailPicks"><button data-route="1">Przez schronisko</button><button data-route="2">Obok wodospadu</button></div><div class="mapButtons"></div><p>Wybierz szlak, by kompas prowadził Cię po zakrętach. Wskaż punkt na mapie lub na liście, by iść prosto do celu.</p><p>Żółty szlak schodzi na biwak. Wybierz Kamienne Wrota, aby dojść zielonym szlakiem do jaskini.</p>' +
      btn('back', 'Zamknij mapę', 'main') +
      '</div></div>'
  } else if (m === 'photo') {
    style = 'wide'
    title = photos[currentPhoto].text
    tag = 'Zdjęcie ' + (currentPhoto + 1) + ' z ' + photos.length
    content =
      '<img class="preview" alt="Fotografia z wędrówki"><div class="controls"><button id="toBook">Dziennik</button><button id="download" class="save">Pobierz JPG</button><button id="removePhoto">Usuń zdjęcie</button></div>'
  } else if (m === 'book') {
    style = 'log'
    title = 'Dziennik wyprawy'
    tag =
      Object.keys(p.seen).length +
      ' z ' +
      (spots.length + cavePlaces.length + species.length) +
      ' wpisów'
    const notes = (arr, animal) =>
      '<div class="notes">' +
      arr
        .map(
          (a) =>
            '<div class="note ' +
            (p.seen[a.id] ? '' : 'miss') +
            '">' +
            icon(animal ? 'paw' : 'pin') +
            '<b>' +
            a.name +
            '</b><p>' +
            (p.seen[a.id] ? a.desc : animal ? a.hint : 'Do odkrycia na szlaku') +
            '</p></div>'
        )
        .join('') +
      '</div>'
    content =
      '<div class="cap">Album · ' +
      photos.length +
      ' / 8</div><div class="gallery"></div><p>' +
      (photos.length
        ? 'Kliknij zdjęcie, żeby je powiększyć lub pobrać.'
        : 'Zrób zdjęcie ' +
          (tap ? 'przyciskiem aparatu' : 'klawiszem ' + key('C')) +
          '. W albumie zmieści się osiem ujęć.') +
      '</p><div class="cap">Zwierzęta</div><p>Przyjrzyj się zwierzętom z bliska lub użyj lornetki. Wpisy pojawią się automatycznie.</p>' +
      notes(species, true) +
      '<div class="cap">Miejsca</div>' +
      notes(spots, false) +
      '<div class="cap">Podziemia Wrót</div>' +
      notes(cavePlaces, false) +
      btn('back', 'Zamknij dziennik', 'main')
  }
  if (m === 'map' && p.underground) {
    title = 'Mapa jaskini'
    content =
      '<div class="atlas"><canvas id="map" width="900" height="900" aria-label="Plan podziemi"></canvas><div><h3>Cel kompasu</h3><div class="mapButtons"></div><p>Wybierz komorę lub wyjście. Złota linia prowadzi przez korytarze. Przy Wrotach wyjdziesz na zielony szlak, a za Siklawą prosto nad wodę.</p>' +
      btn('back', 'Zamknij mapę', 'main') +
      '</div></div>'
  }
  $('#pane').className = style
  $('#heading').textContent = title
  $('#eyebrow').textContent = tag
  $('#content').innerHTML = content
  $('#pane').scrollTop = 0
  $('#back').focus({ preventScroll: true })
  if (m === 'book') {
    photos.forEach((f, i) => {
      let tile = document.createElement('button')
      tile.innerHTML = '<img alt=""><span></span>'
      tile.firstChild.src = f.data
      tile.lastChild.textContent = f.text
      tile.onclick = () => {
        currentPhoto = i
        panel('photo')
      }
      $('.gallery').append(tile)
    })
  }
  if (m === 'photo') {
    let picture = photos[currentPhoto]
    $('.preview').src = picture.data
    $('#download').onclick = () => {
      let link = document.createElement('a')
      link.download = 'Cicha Gran - ' + picture.text + '.jpg'
      link.href = picture.data
      link.click()
    }
    $('#toBook').onclick = () => panel('book')
    $('#removePhoto').onclick = () => {
      $('#removePhoto').textContent = 'Potwierdź usunięcie'
      $('#removePhoto').onclick = () => {
        photos.splice(currentPhoto, 1)
        store(albumId, photos)
        panel('book')
      }
    }
  }
  if (m === 'options') {
    for (let el of all('#content input,#content select'))
      el.oninput = () => {
        prefs[el.id] = el.type === 'checkbox' ? el.checked : Number(el.value)
        if (el.type === 'range') el.nextElementSibling.textContent = el.value + '%'
        if (el.id === 'period' && p) p.sunShift = 0
        if (el.id === 'quality' || el.id === 'period' || el.id === 'climate') resetSize()
        if (el.id === 'volume' && prefs.volume > 0) {
          prefs.mute = false
          $('#mute').checked = false
        }
        if (el.id === 'music' || el.id === 'volume' || el.id === 'mute') soundStart()
        store(optId, prefs)
        soundPref()
      }
  }
  if (m === 'map' && p.underground) {
    undergroundMap(p)
    return
  }
  if (m === 'map') {
    function draw() {
      for (let b of all('[data-route]')) {
        b.classList.toggle('chosen', p.route === Number(b.dataset.route))
        b.onclick = () => {
          p.route = Number(b.dataset.route)
          goal = defaultGoal
          draw()
        }
      }
      atlas(p, goal)
      let choices = [...spots].reverse()
      if (goal && !goal.id) choices.unshift(goal)
      $('.mapButtons').innerHTML = choices
        .map(
          (s, i) =>
            '<button data-idx="' +
            i +
            '" class="row ' +
            ((p.route === 3 ? s.id === 'arch' : !p.route && s === goal) ? 'selected' : '') +
            '">' +
            icon(!p.route && s === goal ? 'pin' : 'peak') +
            s.name +
            '<small>' +
            Math.round(hypotGoal(s)) +
            ' m</small></button>'
        )
        .join('')
      for (let b of all('[data-idx]'))
        b.onclick = () => {
          goal = choices[+b.dataset.idx]
          p.route = goal.id === 'arch' ? 3 : 0
          draw()
        }
    }
    draw()
    $('#map').onclick = (e) => {
      let r = e.target.getBoundingClientRect(),
        x = clamp(((e.clientX - r.left) / r.width) * 900 - 450, -410, 410),
        z = clamp(((e.clientY - r.top) / r.height) * 900 - 550, -529, 325)
      p.route = 0
      goal = spots.find((a) => hyp(x - a.x, z - a.z) < 14) || { x, z, name: 'Własny punkt' }
      if (goal.id === 'arch') p.route = 3
      draw()
    }
  }
}
function back(event) {
  if (mode === 'photo') {
    panel('book')
    return
  }
  if (mode === 'pause' || mode === 'win' || source === 'play') play(event)
  else if (source === 'pause') panel('pause')
  else home()
}
function action(a, event) {
  if (a === 'back') back(event)
  else if (a === 'home') {
    save()
    home()
  } else if (a === 'resume') play(event)
  else if (a === 'view') {
    p.yaw = pi - 0.038
    p.pitch = -0.357
    p.lift = 0
    play(event)
    queue('Wielka Turnia · ' + (tap ? 'Zrób zdjęcie aparatem' : 'Klawiszem C zrobisz zdjęcie'), 4.5)
  } else if (a === 'new') start(event, true)
  else if (a === 'respawn') respawn(event)
  else panel(a)
}
function hypotGoal(g) {
  return hyp(g.x - p.x, g.z - p.z)
}
$('#start').onclick = (event) => start(event)
$('#back').onclick = back
$('#fresh').onclick = () => panel('confirm')
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-to]')
  if (b) action(b.dataset.to, e)
})
$('#audio').onclick = () => {
  soundStart()
  prefs.mute = !prefs.mute
  soundPref()
  store(optId, prefs)
}
function fullscreenError() {
  const text = 'Nie udało się zmienić trybu pełnoekranowego.'
  if (mode === 'play') inputNotice(text)
  else if (mode === 'home') $('#display-status').textContent = text
}
async function full(event) {
  if (!event.isTrusted || fullscreenPending) return
  fullscreenPending = true
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen()
    else fullscreenError()
  } catch {
    fullscreenError()
  } finally {
    fullscreenPending = false
  }
}
$('#full').onclick = full
$('#full').hidden = !document.fullscreenEnabled
document.addEventListener('fullscreenchange', () => {
  $('#full').setAttribute('aria-pressed', String(!!document.fullscreenElement))
  $('#display-status').textContent = ''
  resetSize()
})
document.addEventListener('fullscreenerror', fullscreenError)
function turn(dx, dy) {
  let sens = ((0.00204 * prefs.sense) / 90) * (p.zoom ? 1 / prefs.magnification : 1)
  p.yaw -= dx * sens
  p.pitch = clamp(p.pitch - dy * sens, -1.47, 1.47)
}
function magnify(delta) {
  prefs.magnification = clamp(prefs.magnification + delta, 2, 12)
  $('#power').textContent = String(prefs.magnification).replace('.', ',') + '×'
  store(optId, prefs)
}
function switchLamp() {
  if (mode !== 'play') return
  p.torch = !p.torch
  if (p.torch) p.holdBinos = false
}
$('#lamp').onclick = switchLamp
$('#less').onclick = () => magnify(-0.5)
$('#more').onclick = () => magnify(0.5)
$('#power').textContent = String(prefs.magnification).replace('.', ',') + '×'
window.addEventListener(
  'wheel',
  (e) => {
    if (mode === 'play' && (zoomKey || keys.KeyQ) && !e.ctrlKey && e.deltaY) {
      e.preventDefault()
      magnify(-Math.sign(e.deltaY) * 0.5)
    }
  },
  { passive: false }
)
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || mode === 'loading') return
  if (e.code === 'Escape') {
    if (e.repeat) return
    if (mode === 'play') panel('pause')
    else if (mode !== 'home') back(e)
    return
  }
  if (mode === 'play') {
    e.preventDefault()
    // Ignore repeats of keys that were cleared when the game paused.
    if (!e.repeat) keys[e.code] = true
    if (zoomKey || keys.KeyQ) {
      if (['Equal', 'NumpadAdd'].includes(e.code)) magnify(0.5)
      if (['Minus', 'NumpadSubtract'].includes(e.code)) magnify(-0.5)
    }
    if (e.repeat) return
    if (e.code === 'KeyM') panel('map')
    if (e.code === 'KeyJ' || e.code === 'Tab') panel('book')
    if (e.code === 'KeyP') panel('pause')
    if (e.code === 'KeyG' && p.underground) {
      p.caveGoal = (p.caveGoal + 1) % cavePlaces.length
      return
    }
    if (e.code === 'KeyG') {
      p.route = ((p.route || 0) + 1) % routeNames.length
      goal = defaultGoal
      toastTime = 0
      queued.unshift([
        icon('map') +
          (p.route
            ? routeNames[p.route] + ' · Kompas wskazuje szlak'
            : 'Wielka Turnia · Kierunek w linii prostej'),
        2.3,
      ])
    }
    if (e.code === 'KeyC') snap()
    if (e.code === 'KeyE') rest()
    if (e.code === 'KeyL') switchLamp()
    if (e.code === 'KeyB') {
      p.holdBinos = !p.holdBinos
      if (p.holdBinos) p.torch = false
    }
    if (e.code === 'KeyN') {
      if (prefs.period === 4) {
        prefs.period = prefs.previousLight ?? 0
        if (prefs.period === 0 && isNight(0, p)) restUntil(p, true)
      } else if (prefs.period === 0 && isNight(0, p)) restUntil(p, true)
      else {
        prefs.previousLight = prefs.period
        prefs.period = 4
      }
      store(optId, prefs)
      oldLighting = -1
    }
    if (e.code === 'KeyF') full(e)
    if (e.code === 'KeyH') {
      photo = !photo
      $('#hud').style.visibility = photo ? 'hidden' : 'visible'
    }
  } else if (
    !e.repeat &&
    ((mode === 'map' && e.code === 'KeyM') ||
      (mode === 'book' && (e.code === 'KeyJ' || e.code === 'Tab')))
  )
    back(e)
  else if (!e.repeat && mode === 'home' && e.code === 'Enter' && document.activeElement === document.body)
    start(e)
})
window.addEventListener('keyup', (e) => (keys[e.code] = false))
window.addEventListener('blur', () => {
  if (mode === 'play') panel('pause')
})
window.addEventListener('pagehide', save)
document.addEventListener('contextmenu', (e) => e.preventDefault())
document.addEventListener('mousemove', (e) => {
  if (mode !== 'play') return
  if (!(e.buttons & 1)) drag = false
  if (document.pointerLockElement === view || drag) turn(e.movementX, e.movementY)
})
document.addEventListener('mouseup', (e) => {
  if (e.button === 0) drag = false
  if (e.button === 2) zoomKey = false
})
view.onpointerdown = (e) => {
  if (mode !== 'play') return
  if (e.pointerType === 'touch') {
    finger = e.pointerId
    fp = [e.clientX, e.clientY]
    return
  }
  if (e.button === 2) zoomKey = true
  if (e.button === 0) {
    drag = true
    capture(e)
  }
}
view.onpointermove = (e) => {
  if (mode === 'play' && finger === e.pointerId) {
    turn((e.clientX - fp[0]) * 2.4, (e.clientY - fp[1]) * 2.4)
    fp = [e.clientX, e.clientY]
  }
}
view.onpointerup = (e) => {
  if (e.pointerId === finger) finger = null
}
view.onpointercancel = (e) => {
  if (e.pointerId === finger) finger = null
  if (e.pointerType !== 'touch') {
    drag = false
    zoomKey = false
  }
}
function joystick(e) {
  let r = $('#stick').getBoundingClientRect(),
    dx = e.clientX - r.left - r.width / 2,
    dz = e.clientY - r.top - r.height / 2,
    f = Math.max(37, hyp(dx, dz))
  thumb.x = dx / f
  thumb.z = -dz / f
  $('#knob').style.transform = 'translate(' + thumb.x * 37 + 'px,' + -thumb.z * 37 + 'px)'
}
$('#stick').onpointerdown = (e) => {
  e.currentTarget.setPointerCapture(e.pointerId)
  joystick(e)
}
$('#stick').onpointermove = (e) => {
  if (e.currentTarget.hasPointerCapture(e.pointerId)) joystick(e)
}
$('#stick').onlostpointercapture = () => {
  thumb = { x: 0, z: 0 }
  $('#knob').style.transform = ''
}
$('#grip').onpointerdown = (e) => {
  e.currentTarget.setPointerCapture(e.pointerId)
  held = true
}
$('#grip').onlostpointercapture = () => (held = false)
$('#binos').onclick = () => {
  zoomKey = !zoomKey
}
$('#rest').onclick = rest
if (tap) document.body.classList.add('touch')

function updateHealthHUD() {
  const panel = $('#health')
  const visible = p.hp < 100 || (vitals.source && vitals.quiet < 2)
  panel.hidden = !visible
  $('#hurt').style.opacity = vitals.flash
  if (!visible) return
  const value = Math.max(1, Math.floor(p.hp))
  $('#points').textContent = value + ' HP'
  $('#healthBar').setAttribute('aria-valuenow', value)
  $('#healthBar i').style.transform = 'scaleX(' + p.hp / 100 + ')'
  const warning = vitals.warning
    ? vitals.source + ' · ' + vitals.warning
    : vitals.quiet > 8
      ? 'Regeneracja'
      : 'Zdrowie'
  if ($('#threat').textContent !== warning) $('#threat').textContent = warning
}

function updateHUD(dt) {
  updateHealthHUD()
  let alt = Math.round(feetAt(p) + base)
  $('#height').textContent = alt
  $('#place').textContent = region(p)
  $('#progress div').style.width = 100 * clamp((alt - base) / 276) + '%'
  const next = p.underground ? caveGuide(p) : trailTarget(p)
  guide(p, next || goal)
  $('#gps').textContent = next
    ? next.name + '  ·  ok. ' + next.remaining + ' m'
    : goal
      ? goal.name + '  ·  ' + Math.round(hypotGoal(goal)) + ' m'
      : ''
  $('#energy').hidden = p.stamina >= 0.994
  $('#energy i').style.width = p.stamina * 100 + '%'
  $('#energy i').style.background = p.locked ? '#f18755' : '#ffc477'
  let text = '',
    h = restHere(p)
  $('#rest').hidden = !h
  if (p.underground && !p.torch && !p.zoom)
    text = tap
      ? 'Włącz latarkę · Mapa jaskini'
      : key('L') + ' Latarka　 ' + key('M') + ' Mapa jaskini　 ' + key('G') + ' Cel'
  else if (h && !tap)
    text =
      key('E') +
      ' Odpocznij do ' +
      (isNight(prefs.period, p) ? 'rana' : 'nocy') +
      ' i zapisz punkt powrotu'
  else if (stairDirection(p) && !p.stairGuide && !p.zoom)
    text =
      (tap ? 'Przytrzymaj strzałkę' : 'Przytrzymaj ' + key('Spacja')) +
      (stairDirection(p) > 0 ? ' · Wejście na wieżę' : ' · Zejście z wieży')
  else if (p.mode === 'steep')
    text = tap
      ? 'Trzymaj strzałkę, by się wspinać'
      : 'Strome podejście · ' + key('Spacja') + ' + kierunek ruchu'
  else if (p.mode === 'climb')
    text = p.chain
      ? 'Wspinaczka przy łańcuchu · Mniejszy wysiłek'
      : 'Wspinaczka · Zatrzymaj się, by odpocząć'
  else if (p.mode === 'recover') text = 'Złap oddech…'
  else if (p.mode === 'edge') text = 'Koniec doliny · Zawróć w stronę grani'
  else if (p.mode === 'swim') text = 'Pływanie'
  else if (help > 0 && !p.zoom)
    text = tap
      ? 'Lewy drążek porusza postacią. Przesuń po prawej, by się rozejrzeć.'
      : key('W') +
        ' ' +
        key('A') +
        ' ' +
        key('S') +
        ' ' +
        key('D') +
        '  Ruch　 ' +
        key('Shift') +
        '  Bieg　 ' +
        key('Q') +
        '  Lornetka　 ' +
        key('G') +
        '  Szlak'
  if ($('#tip').dataset.last !== text) {
    $('#tip').innerHTML = text
    $('#tip').dataset.last = text
  }
  help -= dt
  $('#toast').hidden = !!vitals.warning
  if (vitals.warning) return
  toastTime -= dt
  if (toastTime <= 0) {
    let a = queued.shift()
    $('#toast').innerHTML = a?.[0] || ''
    toastTime = a?.[1] || 0
  }
}
function refreshView(dt) {
  let { pitch, yaw, lift } = p,
    walk = clamp(p.velocity / 3) * Number(prefs.bob) * (p.zoom ? 0.16 : 1)
  let top =
    p.viewY - 0.046 * Math.cos(p.walk * 2) * walk + 0.012 * Math.sin(clock * 1.56) * Number(prefs.bob)
  camera.position.set(p.x, top, p.z)
  camera.rotation.set(
    clamp(pitch + (prefs.tilt ? lift : 0), -1.49, 1.49),
    yaw,
    0.0065 * walk * Math.sin(p.walk),
    'YXZ'
  )
  const optics = raiseGear(p, dt)
  document.body.classList.toggle('zoom', mode === 'play' && optics > 0.8)
  camera.fov = mix(
    camera.fov,
    mix(68, (360 / pi) * Math.atan(Math.tan((68 * pi) / 360) / prefs.magnification), optics),
    dt ? 1 - Math.exp(-11 * dt) : 1
  )
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
function steps(p, climb, run, wet) {
  stepSound(p, climb, run, wet)
  trace(p, clock, wet)
}
function run(dt) {
  const val = (k) => (keys[k] ? 1 : 0)
  p.zoom = !!(zoomKey || keys.KeyQ)
  p.yaw += dt * (val('ArrowLeft') - val('ArrowRight')) * (p.zoom ? 1.75 / prefs.magnification : 1.75)
  p.pitch = clamp(
    p.pitch + dt * (val('ArrowUp') - val('ArrowDown')) * (p.zoom ? 1.39 / prefs.magnification : 1.39),
    -1.45,
    1.45
  )
  let control = {
    fw: val('KeyW') - val('KeyS') + thumb.z,
    right: val('KeyD') - val('KeyA') + thumb.x,
    hold: keys.Space || held,
    run: keys.ShiftLeft || keys.ShiftRight || held,
  }
  let n = Math.max(1, Math.ceil(dt * 60)),
    win = false
  const wasInside = p.underground
  for (let i = 0; i < n && !win; i++) win = simulate(p, control, dt / n, steps)
  refreshView(dt)
  if (!wasInside && p.underground) {
    p.route = 0
    if (goal?.id === 'arch') goal = defaultGoal
    queue(icon('map') + 'Mapa jaskini · Wybierz cel kompasu', 3.3)
  }
  if (frame % 5 === 0) visited()
  const bear = animalStep(clock, dt, p, !p.underground, discover, creature, encounterSound)
  if (wasInside && !p.underground) wyrm = dragon()
  const fire = dragonStep(wyrm, p, dt, encounterSound)
  updateHealth(p, vitals, dt, bear || fire, encounterSound)
  if (p.hp <= 0) {
    respawn(null, vitals.source)
    return
  }
  if (frame % 3 === 0) landscape(p, weather, dt, U.night.value)
  if (win) {
    p.seen.peak = p.seconds + 1
    p.route = 0
    goal = null
    bell(true)
    save()
    panel('win')
  } else updateHUD(dt)
  if (p.seconds - savedAt > 4) {
    savedAt = p.seconds
    save()
  }
}
function lightTime(dt) {
  const t = advanceSky(targetAngle(prefs.period, p), dt)
  weather =
    prefs.climate === 0
      ? ss(0.49, 0.997, Math.sin((p?.seconds || 0) * 0.023 - 1.55)) * 0.76
      : prefs.climate === 1
        ? 0
        : 0.93
  lighting(t, weather)
  let f = Math.abs(t - oldLighting) > 0.036
  if (f) oldLighting = t
  return f
}
function loop(ms) {
  requestAnimationFrame(loop)
  const elapsed = clamp((ms - last) / 1000, 0, 0.25)
  let dt = Math.min(elapsed, 0.1)
  if (mode !== 'play' && ms - lastPaint < (mode === 'home' ? 33 : 165)) return
  last = lastPaint = ms
  if (mode === 'play' || !p) clock += dt
  frame++
  U.time.value = clock
  if (mode === 'play') run(dt)
  if (!p) {
    titleView()
    animalStep(clock, 0, camera.position, false)
  } else if (mode !== 'play') refreshView(0)
  animateHut(clock)
  const refresh = oldLighting === -1
  let force = lightTime(elapsed)
  caveFrame(p)
  dragonFrame(wyrm, p)
  if (mode === 'play' && p.underground && !p.seen.dragon && dragonInView(wyrm, p)) {
    discover(species.find((animal) => animal.id === 'dragon'), wyrm)
  }
  weatherFrame(clock)
  U.eye.value.copy(camera.position)
  camera.getWorldDirection(U.aim.value)
  U.torch.value = p?.torch ? 1 : 0
  document.body.classList.toggle('dark', p?.underground || U.night.value > 0.23)
  document.body.classList.toggle('lit', !!p?.torch)
  updateForest(prefs.quality, refresh)
  shadows(force)
  reflection(prefs.quality, refresh)
  renderer.render(scene, camera)
  if (shoot && p) takePhoto()
  else if (p && mode === 'play') drawGear(p, prefs.bob)
}
function init() {
  try {
    generate()
    makeGround(panorama, exposure)
    const rocks = readPack(rocksBytes)
    formations(rocks)
    outdoors(forestBytes, rocks.rock, readPack(broadleafBytes), readPack(fallenBytes))
    makeWater()
    makeCave(rocks.rib)
    makeDragon()
    landmarks(buildings)
    lookout(towerData)
    wildlife()
    motes()
    skyEffects()
    solids()
    fresh = load(saveId)
    if (!Number.isFinite(fresh?.x) || !Number.isFinite(fresh?.z) || !fresh?.seen) fresh = null
    window.addEventListener('resize', resetSize)
    soundPref()
    home()
    loop(performance.now())
    $('#loading').hidden = true
  } catch (err) {
    console.error(err)
    $('#status').textContent = 'Nie udało się uruchomić doliny. ' + err.message
  }
}
requestAnimationFrame(() => setTimeout(init, 20))
