// The two rails trace the ridges of the 1586 × 992 titanium artwork.
// Sample them once so that lights travel at a constant speed along each curve.
function rail(d) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', d)
  const length = path.getTotalLength()
  return Array.from({length: 321}, (_, i) => path.getPointAtLength(i * length / 320))
}

export function setupMotion(control, onChange = () => {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = false
  try { paused = localStorage.getItem('motion') === 'paused' } catch {}
  function sync() {
    const still = paused || reduced.matches
    document.documentElement.classList.toggle('still', still)
    control.hidden = reduced.matches
    control.querySelector('span').textContent = paused ? 'Resume motion' : 'Pause motion'
    onChange(still)
  }
  control.onclick = () => {
    paused = !paused
    try { localStorage.setItem('motion', paused ? 'paused' : 'playing') } catch {}
    sync()
  }
  reduced.addEventListener('change', sync)
  sync()
}

export function setupRibbon(canvas, control, musicEnergy) {
  const context = canvas.getContext('2d')
  const shell = canvas.closest('.shell')
  const rails = [
    rail('M-100 881 C264 116 851 355 1700 225'),
    rail('M-100 742 C329 392 1100 1090 1680 21')
  ]
  const sparks = Array.from({length: 72}, (_, i) => ({
    x: Math.random() * 1586, y: Math.random() * 990,
    speed: 4 + Math.random() * 12, radius: .7 + Math.random() * 1.8, phase: i * 2.4
  }))
  const glow = context.createRadialGradient(0, 0, 0, 0, 0, 1)
  glow.addColorStop(0, '#fff9d9')
  glow.addColorStop(.08, '#ffdfa2b0')
  glow.addColorStop(.35, '#ffbd573a')
  glow.addColorStop(1, '#ffb66000')

  let elapsed = 0, frame = 0, previous = 0, still = false
  let x = 0, y = 0, targetX = 0, targetY = 0
  let pulseTime = -2, pulseX = 0, pulseY = 0

  function light(cx, cy, radius, opacity) {
    context.save()
    context.translate(cx, cy)
    context.scale(radius, radius)
    context.globalAlpha = opacity
    context.fillStyle = glow
    context.fillRect(-1, -1, 2, 2)
    context.restore()
  }

  function paint(t) {
    context.clearRect(0, 0, 1586, 992)
    const energy = musicEnergy()
    const age = t - pulseTime
    const strength = Math.max(0, 1 - age / 1.35) ** 2
    if (strength) light(pulseX, pulseY, 120 + age * 420, strength)
    context.fillStyle = '#ffdaa2'
    for (const s of sparks) {
      const px = s.x + 18 * Math.sin(s.phase + t * .32) + x * s.speed
      const py = (s.y - (t * s.speed % 990) + 990) % 990 + y * s.speed
      context.globalAlpha = .34 + .28 * Math.sin(s.phase + t * .9) + energy * .35
      context.beginPath()
      context.arc(px, py, s.radius, 0, 2 * Math.PI)
      context.fill()
    }

    for (const [index, points] of rails.entries()) {
      const direction = index ? -1 : 1
      const phase = (t * .108 + index * .55 + 1.24 + x * .045) % 1
      const head = Math.round((index ? 1 - phase : phase) * 320)
      const wave = Math.sin(t * .68 + index * 2)
      const offset = y * 68 + direction * (wave * 49 + 24)
      const tip = points[head]
      const intensity = Math.min(1, phase * 8, (1 - phase) * 8)
      const gold = context.createLinearGradient(tip.x - direction * 480, 0, tip.x + direction * 70, 0)
      gold.addColorStop(0, '#bd955f44')
      gold.addColorStop(.71, '#f1bc6fcc')
      gold.addColorStop(.87, '#fff8d4')
      gold.addColorStop(1, '#e0b47555')
      context.strokeStyle = gold
      for (let line = 0; line < 6; line++) {
        context.lineWidth = line ? 1 : 2
        context.globalAlpha = line ? .46 - line * .05 : .96
        context.beginPath()
        for (let i = 0; i <= 320; i += 4) {
          const p = points[i]
          const spread = Math.sin(i / 53 + t * .68 + index + x)
          let ripple = 0
          if (strength) {
            const distance = Math.abs(p.x - pulseX) - age * 1080
            ripple = Math.cos(distance / 64) * Math.exp(-((distance / 210) ** 2))
              * (58 + line * 9) * strength * direction
          }
          context.lineTo(p.x, p.y + offset + line * (spread * (13 + energy * 17) + 4) + ripple)
        }
        context.stroke()
      }
      light(tip.x, tip.y + offset, 60 + energy * 105, intensity * .85)
      light(tip.x, tip.y + offset, 15, intensity)
    }
    context.globalAlpha = 1
  }

  function tick(now) {
    frame = requestAnimationFrame(tick)
    if (now - previous < 1000 / 32) return
    elapsed += Math.min(.06, (now - previous) / 1000)
    previous = now
    x += (targetX - x) * .1
    y += (targetY - y) * .1
    paint(elapsed)
  }
  function sync() {
    cancelAnimationFrame(frame)
    if (still) {
      pulseTime = -2
      context.clearRect(0, 0, 1586, 992)
    }
    else if (!document.hidden && !document.querySelector('dialog[open]')) frame = requestAnimationFrame(tick)
  }
  shell.addEventListener('pointermove', point, { passive:true })
  shell.addEventListener('pointerdown', point, { passive:true })
  function point(event) {
    targetX = 2 * event.clientX / innerWidth - 1
    targetY = 2 * event.clientY / innerHeight - 1
    if (event.type !== 'pointerdown' || still || event.target.closest('a,button')) return
    const box = canvas.getBoundingClientRect()
    pulseX = (event.clientX - box.left) * 1586 / box.width
    pulseY = (event.clientY - box.top) * 992 / box.height
    if (pulseX >= 0 && pulseX <= 1586 && pulseY >= 0 && pulseY <= 992) pulseTime = elapsed
  }
  shell.addEventListener('pointerleave', () => { targetX = targetY = 0 })
  new ResizeObserver(([entry]) => {
    const {width, height} = entry.contentRect
    const scale = Math.min(devicePixelRatio, 1500 / width, 1100 / height)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    context.setTransform(canvas.width / 1586, 0, 0, canvas.height / 992, 0, 0)
    if (!still) paint(elapsed)
  }).observe(canvas.parentElement)
  const observer = new MutationObserver(sync)
  document.querySelectorAll('dialog').forEach(el => observer.observe(el, {attributeFilter:['open']}))
  document.addEventListener('visibilitychange', sync)
  setupMotion(control, value => {
    still = value
    sync()
  })
}
