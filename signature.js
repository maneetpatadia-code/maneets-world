import { audioContext } from './music.js'

// Pen guides in the original PNG's 1536 × 1024 coordinate system. Their
// only job is to expose the ink. The logo supplies the actual contours.
const guides = [
  [0, 195, 'M432 696 C479 531 640 400 729 284'],
  [195, 615, 'M640 273 C681 268 789 192 737 287 C677 389 629 480 616 555 C720 431 964 175 895 313 C831 441 778 503 761 620'],
  [615, 830, 'M777 588 C825 505 861 447 878 425 C915 371 974 391 966 425 C958 463 868 484 865 443'],
  [830, 1060, 'M854 434 C762 448 627 530 759 528 C943 524 834 649 652 661 C536 668 598 568 747 553'],
  [1060, 1215, 'M470 715 C418 712 467 603 655 675 C912 775 992 677 923 649 C876 631 802 650 747 673'],
  [1215, 1430, 'M378 663 C352 694 431 660 399 640 C355 616 292 699 356 718 C454 759 730 697 831 609 C907 544 967 463 966 417'],
  [1430, 1500, 'M897 659 C1011 604 1180 532 1312 564']
]

const writtenAt = guides.at(-1)[1]
const disperseAt = writtenAt + 2000
const disperseDuration = 800
function makeStroke([start, end, d]) {
  const guide = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  guide.setAttribute('d',d)
  return {start, end, guide, path:new Path2D(d), length:guide.getTotalLength()}
}

function renderer(canvas, logo) {
  const ctx = canvas.getContext('2d')
  const width = Math.min(1536, Math.ceil(canvas.clientWidth * devicePixelRatio))
  canvas.width = width
  canvas.height = Math.round(width * 2/3)
  const scale = width / 1536
  ctx.scale(scale, scale)
  ctx.translate(-48, 26)
  const strokes = guides.map(makeStroke)

  // Pick positions on the real ink once, before the first frame.
  ctx.drawImage(logo,0,0)
  const pixels = ctx.getImageData(0,0,width,canvas.height).data
  const dust = []
  const spacing = Math.max(1, scale * (canvas.clientWidth < 640 ? 5.4 : 4))
  for (let y=0; y<canvas.height; y+=spacing) {
    for (let x=0; x<width; x+=spacing) {
      if (pixels[(Math.floor(y)*width+Math.floor(x))*4+3] < 90) continue
      const px = x/scale + 48, py = y/scale - 26
      dust.push({x:px, y:py, birth:(px-275)*.29 + Math.random()*65,
        vx:Math.random()*440-110, vy:Math.random()*390-310,
        size:Math.random()*4+1.5, phase:Math.random()*6.28})
    }
  }

  function glow(x,y,radius,strength) {
    const light = ctx.createRadialGradient(x,y,0,x,y,radius)
    light.addColorStop(0,'#fffbde')
    light.addColorStop(.14,'#ffd69baa')
    light.addColorStop(.44,'#efad5f42')
    light.addColorStop(1,'#f7a33300')
    ctx.globalAlpha = strength
    ctx.fillStyle = light
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
    ctx.globalAlpha = 1
  }

  function handwriting(t) {
    ctx.lineCap = 'round'
    let tip
    for (const {start, end, guide, path, length} of strokes) {
      if (t <= start) break
      ctx.lineWidth = start === 0 ? 25 : 32
      if (t >= end) {
        ctx.setLineDash([])
      } else {
        const p = (t-start)/(end-start)
        const distance = length * (p - .38 * Math.sin(2*Math.PI*p)/(2*Math.PI))
        ctx.setLineDash([distance,length+1])
        tip = guide.getPointAtLength(distance)
      }
      ctx.stroke(path)
    }
    ctx.globalCompositeOperation = 'source-in'
    ctx.drawImage(logo,0,0)
    ctx.globalCompositeOperation = 'source-over'
    if (tip) {
      glow(tip.x,tip.y,78,.75)
      glow(tip.x,tip.y,20,1)
    }
  }

  let holding = false
  return t => {
    // Leave the completed ink on the canvas without repainting during the hold.
    const sincePenLift = t - writtenAt
    const elapsed = t - disperseAt
    const hold = sincePenLift >= 500 && elapsed < 0
    if (hold && holding) return
    holding = hold
    ctx.clearRect(48,-26,1536,1024)
    if (sincePenLift < 0) return handwriting(t)
    if (elapsed < 0) {
      // Keep the glow close to the strokes so the surrounding black stays clean.
      ctx.save()
      if (!hold) {
        ctx.shadowColor = 'rgba(255,255,255,.5)'
        ctx.shadowBlur = Math.sin(sincePenLift/500*Math.PI)*16*scale
      }
      ctx.drawImage(logo,0,0)
      ctx.restore()
      if (sincePenLift < 125) glow(1312,564,100,1-sincePenLift/125)
      return
    }
    if (elapsed < 400) {
      ctx.drawImage(logo,0,0)
      const edge = 275 + elapsed/.29
      const fade = ctx.createLinearGradient(edge-230,0,edge,0)
      fade.addColorStop(0,'#0000')
      fade.addColorStop(1,'#000')
      ctx.globalCompositeOperation = 'destination-in'
      ctx.fillStyle = fade
      ctx.fillRect(48,-26,1536,1024)
      ctx.globalCompositeOperation = 'source-over'
    }
    ctx.fillStyle = '#ffdfac'
    for (const d of dust) {
      const p = (elapsed-d.birth)/(disperseDuration-d.birth)
      if (p<0 || p>1) continue
      const drift = p*(.42+.58*p)
      ctx.globalAlpha = (1-p*p)*(.76+.24*Math.cos(d.phase+12*p))
      const size = d.size*(1-p*.65)
      ctx.fillRect(d.x + d.vx*drift + Math.sin(d.phase+8*p)*p*50, d.y + d.vy*drift, size, size)
    }
    ctx.globalAlpha = 1
  }
}

// A low swell, a glassy chord when the pen lifts and a soft, filtered
// breath as the ink breaks up. Schedule from the same start as the replay.
function playCue(ctx) {
  const bus = ctx.createGain()
  bus.connect(ctx.destination)
  const start = ctx.currentTime
  function voice(source, offset, attack, duration, level) {
    const gain = ctx.createGain()
    const at = start + offset
    gain.gain.setValueAtTime(0,at)
    gain.gain.linearRampToValueAtTime(level, at+attack)
    gain.gain.exponentialRampToValueAtTime(.0001, at+duration)
    source.connect(gain).connect(bus)
    source.start(at)
    source.stop(at+duration)
  }
  for (const [hz,offset,attack,duration,level] of [
    [73.42,0,.62,2.65,.115], [146.83,0,1.35,2.65,.08],
    [220,.24,1.2,2.4,.05], [440,1.47,.035,1.23,.054],
    [659.25,1.5,.03,1.25,.03], [880,1.53,.05,1.2,.012]
  ]) {
    const tone = ctx.createOscillator()
    tone.frequency.value = hz
    voice(tone,offset,attack,duration,level)
  }
  const breath = ctx.createBufferSource()
  breath.buffer = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const samples = breath.buffer.getChannelData(0)
  for (let i=1; i<samples.length; i++) samples[i] = samples[i-1]*.92 + (Math.random()-.5)*.16
  voice(breath,disperseAt/1000-.2,.32,1,.17)
  return () => {
    bus.gain.setTargetAtTime(0,ctx.currentTime,.012)
    setTimeout(()=>bus.disconnect(),100)
  }
}

export function setupSignature(onHome) {
  const dialog = document.querySelector('#signature')
  const canvas = dialog.querySelector('canvas')
  const sound = document.querySelector('#intro-sound')
  const replay = document.querySelector('#replay-intro')
  const logo = new Image()
  const still = () => document.documentElement.classList.contains('still')
  let draw, frame, timeout, silence, start
  function showHome() {
    onHome?.()
    onHome = null
  }
  function finish() {
    if (!dialog.open) return
    cancelAnimationFrame(frame)
    clearTimeout(timeout)
    silence?.()
    silence = null
    dialog.close()
    canvas.width = 0
    draw = null
    showHome()
  }
  function animate(now) {
    const t = now - start
    if (t >= disperseAt + disperseDuration || still() || document.hidden) return finish()
    if (t >= disperseAt + 270) dialog.classList.add('leaving')
    draw(t)
    frame = requestAnimationFrame(animate)
  }
  function begin() {
    if (!dialog.open) return
    clearTimeout(timeout)
    cancelAnimationFrame(frame)
    start = performance.now()
    draw(0)
    frame = requestAnimationFrame(animate)
  }
  async function open() {
    if (still() || dialog.open || document.hidden) return showHome()
    dialog.classList.remove('leaving')
    dialog.showModal()
    sound.hidden = true
    timeout = setTimeout(finish,1200)
    try {
      if (!logo.src) logo.src = './images/signature-1536.webp'
      await logo.decode()
      if (!dialog.open) return
      draw = renderer(canvas,logo)
      sound.hidden = !window.AudioContext
      begin()
    } catch {
      finish()
    }
  }
  sound.onclick = () => {
    if (!draw || dialog.classList.contains('leaving')) return
    sound.hidden = true
    const ctx = audioContext()
    ctx.resume().then(()=>{
      if (!dialog.open || dialog.classList.contains('leaving')) return
      silence = playCue(ctx)
      begin()
    }).catch(()=>{ sound.hidden = false })
  }
  dialog.querySelector('#skip-intro').onclick = finish
  dialog.oncancel = e => { e.preventDefault(); finish() }
  window.addEventListener('hashchange',finish)
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) finish() })
  replay.onclick = open
  if (!location.hash || location.hash === '#home') open()
  else showHome()
  document.documentElement.classList.remove('loading-home')
}
