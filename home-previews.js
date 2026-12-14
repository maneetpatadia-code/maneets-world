import './home-previews.css'
import { swipeControl } from './effects.js'

const still = () => document.documentElement.classList.contains('still')
const icon = name => `<i data-lucide="${name}"></i>`
const arrow = icon('arrow-up-right')
const number = index => String(index+1).padStart(2, '0')
const title = `<h1 aria-label="Maneet."><span class="name" aria-hidden="true">Maneet</span><a href="#puzzle" aria-label="Hidden maths puzzle">.</a></h1>`

export function setupHome(layout) {
  const film = layout === 'b'
  const main = document.querySelector('main')
  const shell = main.closest('.shell')
  shell.classList.add('concept', film ? 'cinema' : 'collection')
  const brand = shell.querySelector('.brand')
  brand.innerHTML = '<img src="./images/signature-1536.webp" alt="">'
  const nav = shell.querySelector('#nav')
  nav.insertAdjacentHTML('afterbegin', film
    ? '<a href="?home=c">Try C · Interactive ↗</a>'
    : '<a href="?home=b">Try B · Cinematic ↗</a>')
  shell.querySelector('header .music').insertAdjacentHTML('beforebegin',
    `<a href="#contact" class="hello">Get in touch ${arrow}</a>`)
  const reset = film ? setupCinema(main) : setupDeck(main)
  brand.addEventListener('click',reset)
}

const chapters = [
  {image:'moon', label:'Home', heading:title,
    copy:'I study finance, develop websites and play Free Fire with my squad.',
    links:[['about','About me']]},
  {image:'bookshop', label:'Projects', heading:'Projects',
    copy:'I volunteered to build a 3D museum before I knew how. Then I took on a government website.',
    links:[['museum','Peer Ali Khan Museum'],['parivahan','Parivahan']]},
  {image:'voyage', label:'Education', heading:'Education',
    copy:'I study Humanities with Finance at TGES. My goal is to run an import and export business.',
    links:[['education','My studies'],['trade','Trade course']]},
  {image:'infurion', label:'Gaming', heading:'SD Infurion',
    copy:'I picked up Free Fire in 2019. I stayed for the friends, the season resets and the climb to Grandmaster.',
    links:[['gaming','My gaming story'],['contact','Contact']]}
]

function setupCinema(main) {
  main.innerHTML = `<div class="scenes" tabindex="0" aria-label="Portfolio chapters">
    ${chapters.map(({image,label,heading,copy,links},i)=>`
      <section class="scene scene-${image}" aria-label="${label}">
        <img class="landscape" src="./images/${image}-1672.webp"
          srcset="./images/${image}-960.webp 960w, ./images/${image}-1672.webp 1672w"
          sizes="100vw" alt="" fetchpriority="${i?'low':'high'}" loading="${i?'lazy':'eager'}">
        <div class="narrative">
          <span class="slate">${i ? number(i)+' / '+label : 'Rajkot, India'}</span>
          ${i ? `<h2>${heading}<span>.</span></h2>` : title}
          <p>${copy}</p>
          <div class="scene-links">
            ${links.map(([id,text])=>`<a href="#${id}">${id==='about'?'<img src="./images/maneet-320.webp" alt="">':''}${text} ${arrow}</a>`).join('')}
          </div>
        </div>
      </section>`).join('')}
    </div>
    <div class="film-controls">
      <button class="advance">${icon('arrow-right')}<span>Scroll to explore</span></button>
      <nav aria-label="Jump to chapter">
        ${chapters.map(({label},i)=>`<button aria-label="${label}"><b>${number(i)}</b><span>${label}</span></button>`).join('')}
      </nav>
    </div>`
  const rail = main.querySelector('.scenes')
  const scenes = [...rail.children]
  const jump = [...main.querySelectorAll('.film-controls nav button')]
  const advance = main.querySelector('.advance')
  let active = -1, frame
  function go(i) {
    rail.scrollTo({top:scenes[i].offsetTop, behavior:still() ? 'instant' : 'smooth'})
  }
  function update() {
    frame = null
    const progress = rail.scrollTop / scenes[0].offsetHeight
    const index = Math.max(0,Math.min(scenes.length-1, Math.round(progress)))
    if (active !== index) {
      active = index
      jump.forEach((button,i)=>button.setAttribute('aria-current',i===active?'step':'false'))
      const last = active === scenes.length-1
      advance.classList.toggle('to-top',last)
      advance.querySelector('span').textContent = last ? 'Back to top' : active ? 'Next chapter' : 'Scroll to explore'
    }
    for (const [i,scene] of scenes.entries()) {
      const offset = Math.max(-1,Math.min(1,progress-i))
      scene.style.setProperty('--depth',offset*16+'%')
      scene.style.setProperty('--fade',1-Math.abs(offset)**2)
    }
  }
  const schedule = () => { frame ??= requestAnimationFrame(update) }
  rail.addEventListener('scroll',schedule,{passive:true})
  new ResizeObserver(schedule).observe(rail)
  jump.forEach((button,i)=>button.onclick = () => go(i))
  advance.onclick = ()=>go((active+1)%scenes.length)
  update()
  return ()=>go(0)
}

const cards = [
  ['about','About me','maneet-1280', '68%'],
  ['museum','Peer Ali Khan Museum','bookshop-960','77%'],
  ['parivahan','Parivahan Redesigned','road-660','50%'],
  ['education','Education','voyage-960','86%'],
  ['gaming','Free Fire','infurion-960','88%']
]

function setupDeck(main) {
  main.innerHTML = `<div class="deck-heading">${title}<p>Student, web developer and gamer.</p></div>
    <div class="fan" role="group" aria-label="Explore my portfolio" aria-roledescription="carousel">
      ${cards.map(([id,label,image,position],i)=>`<button class="print print-${id}" aria-label="${label}">
        <img src="./images/${image}.webp" draggable="false" style="object-position:${position} center" alt="">
        <span>${number(i)}</span>
      </button>`).join('')}
    </div>
    <div class="chooser">
      <button class="round previous" aria-label="Previous card">${icon('arrow-left')}</button>
      <button class="open-print" aria-live="polite"><span>About me</span> ${arrow}</button>
      <button class="round next-print" aria-label="Next card">${icon('arrow-right')}</button>
    </div>
    <div class="deck-foot">
      <span class="slate">Rajkot, India</span><span class="swipe-hint">Drag to explore</span>
      <a href="#contact">Get in touch ${arrow}</a>
    </div>`
  const fan = main.querySelector('.fan')
  const prints = [...fan.children]
  const link = main.querySelector('.open-print')
  const n = cards.length
  let active=0, drag, suppressClick=false
  function arrange(offset=0) {
    prints.forEach((card,i)=>{
      const slot = (i-active+n+2)%n-2
      const pos = slot + offset
      card.style.setProperty('--slot',pos)
      card.style.setProperty('--distance',Math.abs(pos))
      card.style.zIndex = String(10-Math.round(Math.abs(pos)*3))
      card.setAttribute('aria-current',String(!slot))
      card.tabIndex = slot ? -1 : 0
    })
  }
  function select(i) {
    active = (i+n)%n
    arrange()
    link.querySelector('span').textContent = cards[active][1]
    if (fan.contains(document.activeElement)) prints[active].focus({preventScroll:true})
  }
  const openCard = () => { location.hash = cards[active][0] }
  prints.forEach((card,i)=>swipeControl(card,e=>{
    if (suppressClick && e.detail) return
    if (i===active) openCard()
    else select(i)
  }))
  swipeControl(link,openCard)
  swipeControl(main.querySelector('.previous'), ()=>select(active-1))
  swipeControl(main.querySelector('.next-print'), ()=>select(active+1))
  document.addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open],#nav:not([hidden])')) return
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    select(active+(e.key==='ArrowRight'?1:-1))
  })
  fan.onpointerdown = e=>{
    if (!e.isPrimary || e.button!==0) return
    suppressClick=false
    drag={x:e.clientX,step:prints[0].offsetWidth*.8}
  }
  fan.onpointermove = e=>{
    if (!drag || !e.isPrimary || !e.buttons) return
    const dx = e.clientX-drag.x
    if (!suppressClick && Math.abs(dx)<7) return
    if (!suppressClick) {
      suppressClick=true
      fan.setPointerCapture(e.pointerId)
      fan.classList.add('dragging')
    }
    if (!still()) arrange(Math.max(-.88,Math.min(.88,dx/drag.step)))
  }
  fan.onpointerup = fan.onpointercancel = e=>{
    if (!drag || !e.isPrimary) return
    const dx = e.clientX-drag.x
    fan.classList.remove('dragging')
    if (suppressClick) select(active-(e.type==='pointerup' && Math.abs(dx)>drag.step*.16 ? Math.sign(dx):0))
    drag=null
  }
  fan.onpointerleave = ()=>{ if (!suppressClick) drag=null }
  select(0)
  return ()=>select(0)
}
