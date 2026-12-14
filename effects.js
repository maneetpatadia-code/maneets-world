const still = () => document.documentElement.classList.contains('still')
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

// Sample the same typeface and glyph positions as the heading. The live text
// remains selectable and readable independently of the temporary particle layer.
export function dustTitle(heading) {
  let playing = false
  async function reveal() {
    if (playing || still() || document.querySelector('dialog[open]')) return
    playing = true
    await document.fonts.ready
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    const box = heading.getBoundingClientRect()
    const font = getComputedStyle(heading)
    const size = parseFloat(font.fontSize)
    const margin = size * .9
    canvas.width = Math.ceil(box.width + margin*2)
    canvas.height = Math.ceil(box.height + margin*2)
    canvas.style.inset = `-${margin}px auto auto -${margin}px`
    const ctx = canvas.getContext('2d', {willReadFrequently:true})
    ctx.font = `${font.fontWeight} ${size}px DM`
    ctx.fillStyle = '#fff'
    const baseline = margin + (box.height + ctx.measureText('M').actualBoundingBoxAscent) / 2
    for (const letter of heading.querySelectorAll('.name span')) {
      ctx.fillText(letter.textContent, margin + letter.offsetLeft, baseline)
    }
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    const step = Math.max(1.25, size/55)
    const points = []
    for (let y=margin; y<margin+box.height; y+=step) {
      for (let x=margin; x<margin+box.width; x+=step) {
        if (pixels[(Math.floor(y)*canvas.width+Math.floor(x))*4+3] < 100) continue
        points.push({x,y, delay:(x-margin)/box.width*.35+Math.random()*.22,
          dx:(Math.random()-.25)*size, dy:(Math.random()-.5)*size*1.6, r:Math.random()*1.6+.5})
      }
    }
    ctx.clearRect(0,0,canvas.width,canvas.height)
    heading.append(canvas)
    const start = performance.now()
    ctx.fillStyle = '#ffda97'
    function frame(now) {
      const t = (now-start)/1250
      if (t>1.18 || still() || document.hidden || document.querySelector('dialog[open]')) {
        canvas.remove()
        playing = false
        return
      }
      ctx.clearRect(0,0,canvas.width,canvas.height)
      for (const p of points) {
        const phase = (t-p.delay)*1.7
        if (phase < 0 || phase > 1) continue
        const k = (1-phase)**2
        ctx.globalAlpha = Math.sin(phase*Math.PI)*.94
        ctx.fillRect(p.x+k*p.dx, p.y+k*p.dy+Math.sin(k*8+p.x*.02)*k*18,p.r,p.r)
      }
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
  reveal()
  heading.addEventListener('pointerenter', reveal)
  document.querySelector('.brand').addEventListener('click', reveal)
}

// A short-lived ink trail uncovers the original photo beneath the monochrome
// version. Use the same cover crop for both, even when the viewport rotates.
export function liquidPhoto(button) {
  const img = button.querySelector('img')
  const layer = document.createElement('canvas')
  layer.setAttribute('aria-hidden', 'true')
  button.append(layer)
  const ctx = layer.getContext('2d')
  const drops = []
  let frame, rect, radius, start = 0
  function fit() {
    rect = button.getBoundingClientRect()
    const scale = Math.min(devicePixelRatio, 2)
    layer.width = button.clientWidth * scale
    layer.height = button.clientHeight * scale
    radius = Math.min(layer.width,layer.height) * .43
  }
  function add(x,y,now) {
    const last = drops.at(-1)
    if (last && now-last.time < 14) return
    drops.push({x:x*layer.width,y:y*layer.height,time:now})
    if (!frame) frame = requestAnimationFrame(paint)
  }
  function paint(now) {
    frame = 0
    const w = layer.width, h = layer.height
    ctx.clearRect(0,0,w,h)
    if (still() || !button.isConnected || !button.closest('dialog[open]')) return
    const age = (now-start)/1050
    if (start && age < 1) add(.15+age*.9, .72-.46*age, now)
    while (drops.length && now-drops[0].time > 820) drops.shift()
    if (!drops.length) return
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#fff'
    for (const d of drops) {
      const t = (now - d.time)/820
      const r = radius * Math.min(1,.45+t*8) * (1-t*t)
      ctx.beginPath()
      for (let i=0; i<=48; i++) {
        const a = Math.PI*2*i/48
        const edge = r*(1+.11*Math.sin(a*3+t*6)+.06*Math.cos(a*5-t*9))
        ctx.lineTo(d.x+edge*Math.cos(a), d.y+edge*Math.sin(a)-t*radius*.38)
      }
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-in'
    const scale = Math.max(w/img.naturalWidth, h/img.naturalHeight)
    const iw = img.naturalWidth*scale, ih = img.naturalHeight*scale
    ctx.drawImage(img, (w-iw)*.69,(h-ih)*.5,iw,ih)
    if (!frame) frame = requestAnimationFrame(paint)
  }
  function pointer(e) {
    if (still() || !img.naturalWidth) return
    start = 0
    if (!frame) fit()
    rect = button.getBoundingClientRect()
    add((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height,performance.now())
  }
  button.addEventListener('pointermove', pointer)
  button.addEventListener('pointerdown', pointer)
  img.decode().then(()=>{
    if (!button.isConnected || still()) return
    fit()
    start = performance.now()
    add(.15,.72,start)
  }).catch(()=>{})
}

// Project cards lean toward the pointer. Reset on release for touch devices.
export function spatialCards(cards) {
  for (const card of cards) {
    const move = e => {
      if (still()) return
      const rect = card.getBoundingClientRect()
      const x = clamp((e.clientX-rect.left)/rect.width,0,1)
      const y = clamp((e.clientY-rect.top)/rect.height,0,1)
      card.style.transform = `perspective(840px) rotateY(${(x-.5)*15}deg) rotateX(${(.5-y)*13}deg)`
      card.style.setProperty('--light-x', x*100+'%')
      card.style.setProperty('--light-y', y*100+'%')
    }
    card.addEventListener('pointermove',move)
    card.addEventListener('pointerdown',move)
    card.addEventListener('pointerleave',()=>card.style.transform='')
    card.addEventListener('pointercancel',()=>card.style.transform='')
  }
}

// Chrome can suppress the click immediately after a flick. Handle touch
// release directly while leaving mouse and keyboard activation native.
export function swipeControl(button, activate) {
  button.onpointerup = e => {
    if (e.isPrimary && e.pointerType === 'touch' &&
        button.contains(document.elementFromPoint(e.clientX, e.clientY))) activate(e)
  }
  button.onclick = e => {
    if (e.pointerType !== 'touch' && !e.sourceCapabilities?.firesTouchEvents) activate(e)
  }
}

export function setupGallery(gallery) {
  const arena = gallery.querySelector('.arena')
  const drum = gallery.querySelector('.drum')
  const cards = [...drum.children]
  const step = 360 / cards.length
  let turn = 0, drag
  const observer = new ResizeObserver(() => {
    // Put the front face at z=0, leaving a small gap between faces.
    const radius = (drum.clientWidth + 14) / (2 * Math.tan(Math.PI / cards.length))
    gallery.style.setProperty('--radius', radius+'px')
  })
  observer.observe(drum)
  function rotate(amount) {
    turn += amount
    const active = (turn % cards.length + cards.length) % cards.length
    cards.forEach((card,i)=>{ card.inert = i !== active })
    drum.style.setProperty('--angle', -turn*step+'deg')
    gallery.querySelector('[aria-live]').textContent = (active+1)+' / '+cards.length+'   ·   '+cards[active].dataset.label
  }
  rotate(0)
  swipeControl(gallery.querySelector('.prev'), () => rotate(-1))
  swipeControl(gallery.querySelector('.next'), () => rotate(1))
  gallery.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    if (drum.contains(e.target)) arena.focus({preventScroll:true})
    rotate(e.key === 'ArrowLeft' ? -1 : 1)
  }
  arena.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return
    drag = {start:e.clientX, last:e.clientX, time:e.timeStamp, speed:0, moved:false}
  }
  arena.onpointermove = e => {
    if (!drag || !e.isPrimary || !e.buttons) return
    const dx = e.clientX - drag.start
    if (!drag.moved && Math.abs(dx)<6) return
    if (!drag.moved) arena.setPointerCapture(e.pointerId)
    drag.moved = true
    drag.speed = (e.clientX - drag.last) / Math.max(8,e.timeStamp - drag.time)
    drag.last = e.clientX
    drag.time = e.timeStamp
    drum.classList.add('dragging')
    if (!still()) drum.style.setProperty('--angle', (-turn+clamp(dx/drum.clientWidth,-1,1))*step+'deg')
  }
  function finish(e) {
    if (!drag || !e.isPrimary) return
    if (drag.moved) {
      const speed = e.timeStamp - drag.time < 100 ? drag.speed : 0
      const shift = (e.clientX-drag.start) + clamp(speed*110,-90,90)
      drum.classList.remove('dragging')
      rotate(e.type==='pointercancel' || Math.abs(shift)<drum.clientWidth*.18 ? 0 : -Math.sign(shift))
    }
    drag = null
  }
  arena.onpointerup = arena.onpointercancel = finish
  arena.onpointerleave = e => { if (!drag?.moved) drag=null }
  return () => observer.disconnect()
}
