import { createIcons, ChevronLeft, ChevronRight, ChevronsLeftRight, RotateCcw, Users, Flame, ArrowRight, Pause, Play,
  X, VolumeX, Volume2, ArrowLeft, ArrowUpRight, Instagram, Github, Linkedin, Mail,
  Copy, Check, Maximize2, BookOpen, Folder, Gamepad2, User, Globe, Trophy, Ship, Car, Landmark, Star } from 'lucide'
import { pages, email } from './pages.js'
import { setupMotion, setupRibbon } from './ribbon.js'
import { setupMusic, audioContext } from './music.js'
import { dustTitle, liquidPhoto, spatialCards, setupGallery } from './effects.js'
import { initShowcase } from './showcase.js'
import { setupSignature } from './signature.js'

const icons = { ChevronLeft, ChevronRight, ChevronsLeftRight, RotateCcw, Users, Flame, ArrowRight, Pause, Play,
  X, VolumeX, Volume2, ArrowLeft, ArrowUpRight, Instagram, Github, Linkedin, Mail,
  Copy, Check, Maximize2, BookOpen, Folder, Gamepad2, User, Globe, Trophy, Ship, Car, Landmark, Star }
const $ = selector => document.querySelector(selector)
const panel = $('#panel'), viewer = $('#viewer'), menu = $('#menu'), nav = $('#nav')
const drawIcons = () => createIcons({icons, attrs:{'aria-hidden': 'true', 'stroke-width': 1.55}})

$('#close').before($('.music').cloneNode(true))
const musicEnergy = setupMusic()
const layout = new URLSearchParams(location.search).get('home')
const preview = layout === 'b' || layout === 'c'
if (preview) {
  const { setupHome } = await import('./home-previews.js')
  setupMotion($('#motion'))
  setupHome(layout)
} else {
  setupRibbon($('.ribbon canvas'), $('#motion'), musicEnergy)
}
const name = $('.name')
name.replaceChildren(...Array.from(name.textContent, (letter, index) => {
  const glyph = document.createElement('span')
  glyph.textContent = letter
  glyph.style.setProperty('--index', index)
  return glyph
}))

// Each detail panel opens from the link that led to it, including touch taps.
let origin
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"],[data-zoom]')
  origin = link?.getBoundingClientRect()
}, {capture:true})
function setOrigin(dialog) {
  const x = origin ? origin.left + origin.width / 2 - dialog.offsetLeft : dialog.clientWidth / 2
  const y = origin ? origin.top + origin.height / 2 - dialog.offsetTop : dialog.clientHeight / 2
  dialog.style.transformOrigin = x + 'px ' + y + 'px'
  origin = null
}

const localTime = new Intl.DateTimeFormat('en-US',{ timeZone:'Asia/Kolkata', hour:'2-digit', minute:'2-digit' })
function showTime() { $('#time').textContent = localTime.format(new Date()) }
showTime()
setInterval(showTime, 10000)

let audio, soundOn = false
function chime() {
  if (!soundOn) return
  const tone = audio.createOscillator(), gain = audio.createGain()
  const now = audio.currentTime
  tone.frequency.setValueAtTime(440, now)
  tone.frequency.setValueAtTime(659, now + .075)
  gain.gain.setValueAtTime(.045,now)
  gain.gain.exponentialRampToValueAtTime(.0001,now + .32)
  tone.connect(gain).connect(audio.destination)
  tone.start()
  tone.stop(now + .33)
}
$('#sound').onclick = () => {
  audio ??= audioContext()
  audio.resume()
  soundOn = !soundOn
  $('#sound').setAttribute('aria-pressed',soundOn)
  $('#sound').innerHTML = `<i data-lucide="${soundOn ? 'volume-2' : 'volume-x'}"></i>`
  drawIcons()
}
function setMenu(open) {
  menu.setAttribute('aria-expanded',open)
  nav.hidden = !open
}
menu.onclick = () => setMenu(nav.hidden)
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !nav.hidden) {
    setMenu(false)
    menu.focus()
  }
})
document.addEventListener('focusin', event => {
  if (!nav.hidden && !event.target.closest('header')) setMenu(false)
})
document.addEventListener('click', event => {
  if (!event.target.closest('#signature') && event.target.closest('button:not(.music),a,summary')) chime()
  if (!nav.hidden && !event.composedPath().includes(menu) && (!event.composedPath().includes(nav) || event.target.closest('a'))) {
    if (nav.contains(event.target)) menu.focus({preventScroll:true})
    setMenu(false)
  }
})

let releasePage
function renderPage() {
  releasePage?.()
  releasePage = null
  const id = location.hash.slice(1)
  if (viewer.open) viewer.close()
  const page = Object.hasOwn(pages,id) ? pages[id] : null
  document.title = page ? `${page.name} · Maneet.` : 'Maneet.'
  if (!page) {
    panel.close()
    return
  }
  panel.dataset.section = id
  $('#back').href = '#' + (page.parent || 'home')
  $('#back span').textContent = page.parent ? 'Back to ' + pages[page.parent].name : 'Back to home'
  $('article').innerHTML = page.html
  drawIcons()
  if (!panel.open) {
    panel.showModal()
    setOrigin(panel)
  } else origin = null
  panel.scrollTop = 0
  $('#back').focus({preventScroll:true})
  if (id === 'about') liquidPhoto($('.bio .photo'))
  if (id === 'projects') spatialCards(document.querySelectorAll('.project'))
  if ($('.showcase')) initShowcase($('.showcase'))
  if (id === 'gaming') releasePage = setupGallery($('.memories'))
  if (id === 'trade') {
    const figure = $('.shipping')
    import('./trade-globe.js').then(({setupGlobe})=>{
      if (figure.isConnected) releasePage = setupGlobe(figure)
    })
  }
}
function home() { location.hash = 'home' }
$('#close').onclick = home
panel.oncancel = event => { event.preventDefault(); home() }
panel.onclick = async event => {
  if (event.target === panel && !pointInside(panel, event)) home()
  const trigger = event.target.closest('[data-zoom]')
  if (trigger) {
    $('#zoom').setAttribute('aria-pressed','false')
    const target = $('#viewer img')
    target.src = trigger.dataset.zoom
    target.alt = (trigger.querySelector('img') || trigger.closest('.stage').querySelector('.finished')).alt
    await target.decode().catch(() => {})
    if (!trigger.isConnected || !panel.open || viewer.open) return
    viewer.showModal()
    setOrigin(viewer)
  }
  const copy = event.target.closest('#copy')
  if (copy) {
    try {
      await navigator.clipboard.writeText(email)
      copy.innerHTML = '<i data-lucide="check"></i> Copied'
      drawIcons()
    } catch {
      copy.textContent = 'Select email to copy'
      const range = document.createRange()
      range.selectNodeContents($('#address'))
      window.getSelection().removeAllRanges()
      window.getSelection().addRange(range)
    }
  }
}
function pointInside(el,event) {
  const box = el.getBoundingClientRect()
  return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
}
viewer.onclick = event => {
  if (event.target.closest('.round') || !pointInside(viewer,event)) viewer.close()
}
$('#zoom').onclick = event => {
  const zoom = event.currentTarget, image = zoom.querySelector('img')
  const bounds = image.getBoundingClientRect()
  const full = zoom.getAttribute('aria-pressed') !== 'true'
  zoom.setAttribute('aria-pressed',full)
  if (full) {
    const x = event.detail ? (event.clientX - bounds.left) / bounds.width : .5
    const y = event.detail ? (event.clientY - bounds.top) / bounds.height : .5
    zoom.scrollTo(x * image.width - zoom.clientWidth / 2, y * image.height - zoom.clientHeight / 2)
  }
}
window.addEventListener('hashchange',renderPage)
drawIcons()
renderPage()
setupSignature(preview ? null : () => dustTitle($('h1')))
