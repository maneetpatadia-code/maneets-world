import { createIcons, Sun, Moon, Menu, X, VolumeX, Volume2, ArrowLeft, ArrowUpRight, MapPin, ArrowRight, 
  Instagram, Github, Linkedin, Mail, Copy, Check, Maximize2, BookOpen, Folder, Gamepad2, User, Globe, Trophy, GraduationCap, Ship, FileBadge, Car, Landmark, Star } from 'lucide'
import { pages, links, email } from './pages.js'

const icons = { Sun, Moon, Menu, X, VolumeX, Volume2, ArrowLeft, ArrowUpRight, MapPin, ArrowRight,
  Instagram, Github, Linkedin, Mail, Copy, Check, Maximize2, BookOpen, Folder, Gamepad2, User, Globe, Trophy, GraduationCap, Ship, FileBadge, Car, Landmark, Star }
const $ = selector => document.querySelector(selector)
const panel = $('#panel'), viewer = $('#viewer'), menu = $('#menu'), theme = $('#theme')
const drawIcons = () => createIcons({icons, attrs:{'aria-hidden': 'true', 'stroke-width': 1.8}})

$('.socials').innerHTML = links.map(([icon, name, url]) =>
  `<a aria-label="${name}" title="${name}" href="${url}" target="_blank" rel="noopener"><i data-lucide="${icon}"></i></a>`).join('')

// Coordinates refer to the square room illustration, independent of screen size.
const spots = [
  ['about', 'About me', 83.5, 23.5], ['education','Education',16,39],
  ['projects','Projects',74.5,34], ['gaming','Gaming',81.4,67],
  ['contact','Contact',50,75], ['trade','Import & export',19,15]
]
$('#spots').innerHTML = spots.map(([id,label,x,y],index) =>
  `<a class="spot" href="#${id}" aria-label="${label}" style="left:${x}%;top:${y}%;--delay:${index * -.5}s"><span>${label}</span></a>`).join('')

let night = true
try { night = localStorage.getItem('room') !== 'day' } catch {}
const scenes = {}
function setLighting() {
  const mode = night ? 'night' : 'day'
  theme.setAttribute('aria-checked', night)
  theme.title = night ? 'Switch to day' : 'Switch to night'
  document.documentElement.dataset.mode = mode
  if (!scenes[mode]) {
    const img = new Image()
    img.alt = ''
    img.fetchPriority = 'high'
    img.sizes = '(max-width: 830px) 94vw, 48vw'
    img.srcset = `./images/${mode}-768.webp 768w, ./images/${mode}-1254.webp 1254w`
    img.src = `./images/${mode}-1254.webp`
    scenes[mode] = img
    $('#layers').append(img)
  }
  const scene = scenes[mode]
  scene.decode().catch(() => {}).then(() => {
    if (document.documentElement.dataset.mode !== mode) return
    // Fade the top illustration only, leaving the first layer opaque.
    if ($('#layers').children.length === 2)
      $('#layers').lastElementChild.style.opacity = Number(scene === $('#layers').lastElementChild)
    $('.room').classList.add('ready')
  })
}
setLighting()
theme.onclick = () => {
  night = !night
  setLighting()
  try { localStorage.setItem('room', night ? 'night' : 'day') } catch {}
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
  tone.frequency.setValueAtTime(night ? 440 : 523, now)
  tone.frequency.setValueAtTime(night ? 659 : 784, now + .075)
  gain.gain.setValueAtTime(.045,now)
  gain.gain.exponentialRampToValueAtTime(.0001,now + .32)
  tone.connect(gain).connect(audio.destination)
  tone.start()
  tone.stop(now + .33)
}
$('#sound').onclick = () => {
  audio ??= new AudioContext()
  audio.resume()
  soundOn = !soundOn
  $('#sound').setAttribute('aria-pressed',soundOn)
  $('#sound').innerHTML = `<i data-lucide="${soundOn ? 'volume-2' : 'volume-x'}"></i>`
  drawIcons()
}
function setMenu(open) {
  menu.setAttribute('aria-expanded',open)
  $('#nav').classList.toggle('open',open)
  menu.innerHTML = `<i data-lucide="${open ? 'x' : 'menu'}"></i>`
  drawIcons()
}
menu.onclick = () => setMenu(!$('#nav').classList.contains('open'))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('#nav').classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})
document.addEventListener('click', event => {
  if (event.target.closest('button,a,summary')) chime()
  if (!event.composedPath().includes(menu) && $('#nav').classList.contains('open')) setMenu(false)
})

function renderPage() {
  const id = location.hash.slice(1)
  if (viewer.open) viewer.close()
  const page = Object.hasOwn(pages,id) ? pages[id] : null
  document.title = page ? `${page.name} · Maneet’s World` : 'Maneet’s World — Maneet Patadia'
  if (!page) {
    panel.close()
    return
  }
  panel.dataset.section = id
  $('#back').href = '#' + (page.parent || 'home')
  $('#back span').textContent = page.parent ? 'Back to ' + pages[page.parent].name : 'Back to room'
  $('article').innerHTML = page.html
  drawIcons()
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
  $('#back').focus({preventScroll:true})
}
function home() { location.hash = 'home' }
$('#close').onclick = home
panel.oncancel = event => { event.preventDefault(); home() }
panel.onclick = async event => {
  if (event.target === panel && !pointInside(panel, event)) home()
  const trigger = event.target.closest('[data-zoom]')
  if (trigger) {
    $('#zoom').setAttribute('aria-pressed','false')
    $('#viewer img').src = trigger.dataset.zoom
    $('#viewer img').alt = trigger.querySelector('img').alt
    viewer.showModal()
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
