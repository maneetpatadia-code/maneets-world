import coastlines from './globe-land.json'

const rad = Math.PI/180
const turn = Math.PI*2
const radius = 155
const tilt = 12*rad
const sinTilt = Math.sin(tilt), cosTilt = Math.cos(tilt)

// Longitude and latitude in degrees. Sea lanes are illustrative, with
// intermediate waypoints to pass around coasts and through straits.
const mundra = [69.7,22.7], singapore = [103.8,1.2], shanghai = [122,31]
const rotterdam = [4,52], mombasa = [39.7,-4], durban = [31,-30]
const santos = [-46,-24], newYork = [-74,40.6], capeTown = [18.4,-34]
const losAngeles = [-118.3,33.7], sydney = [151.3,-34]
const routes = [
  [mundra,[67,21],[69,14],[76,6],[81,5],[94,6],[99,5],singapore],
  [mundra,[67,21],[59,21],[52,12],[49,1],mombasa],
  [mundra,[67,21],[61,24],[57,25],[56.5,26.6],[55,25]],
  [mombasa,[44,-10],[42,-20],durban],
  [durban,[26,-35],[19,-36],capeTown],
  [singapore,[104,2],[110,9],[117,18],[121,25],shanghai],
  [singapore,[106.5,-6],[105,-7],[90,-15],[66,-30],[40,-36],[19,-36],capeTown],
  [capeTown,[1,-34],[-23,-31],santos],
  [santos,[-36,-19],[-32,-6],[-39,6],[-63,22],newYork],
  [santos,[-32,-12],[-21,9],[-13,30],[-10,47],[-5,49],[1.5,51],rotterdam],
  [rotterdam,[1.5,51],[-6,49],[-25,51],[-46,46],[-64,40],newYork],
  [shanghai,[126,30],[143,34],[166,45],[190,47],[219,43],[239,33],losAngeles],
  [shanghai,[123,27],[131,13],[149,0],[161,-16],sydney],
  [sydney,[174,-29],[201,-13],[224,9],[239,31],losAngeles],
  [losAngeles,[-115,23],[-101,12],[-83,6],[-79.5,9]]
]

function point(lon,lat,height=1) {
  const ring = Math.cos(lat*rad)*height
  return {x:ring*Math.sin(lon*rad), y:height*Math.sin(lat*rad), z:ring*Math.cos(lon*rad)}
}

// Sample the lanes at constant angular intervals so each travelling light
// moves evenly, including across the international date line.
function lane(stops) {
  const points = []
  for (let i=1; i<stops.length; i++) {
    const [lon,lat] = stops[i-1]
    const dx = (stops[i][0]-lon+540)%360-180, dy = stops[i][1]-lat
    const count = Math.ceil(Math.hypot(dx*Math.cos(lat*rad),dy)*1.4)
    for (let j=0; j<count; j++) {
      points.push(point(lon+dx*j/count,lat+dy*j/count,1+.018*Math.sin(Math.PI*j/count)))
    }
  }
  points.push(point(...stops.at(-1)))
  return points
}

const lanes = routes.map(lane)
const ports = [...new Set(routes.flatMap(path=>[path[0],path.at(-1)]))].map(p=>point(...p))
const land = []
for (const [lat,...edges] of coastlines) {
  const step = 1.25 / Math.cos(lat*rad)
  for (let i=0; i<edges.length; i+=2) {
    for (let x=Math.ceil(edges[i]/step)*step; x<edges[i+1]; x+=step) land.push(point(x,lat))
  }
}
const grid = []
for (let lat=-75; lat<=75; lat+=15) grid.push(Array.from({length:121},(_,i)=>point(i*3,lat)))
for (let lon=0; lon<360; lon+=15) grid.push(Array.from({length:61},(_,i)=>point(lon,i*3-90)))

export function setupGlobe(figure) {
  const canvas = figure.querySelector('canvas')
  const control = figure.querySelector('button')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  let longitude = 64*rad, elapsed = 0, last = 0, frame, drag
  let visible = false, paused = false
  const still = () => document.documentElement.classList.contains('still')
  const viewer = document.querySelector('#viewer')

  function paint() {
    const sin = Math.sin(longitude), cos = Math.cos(longitude)
    // Rotate around Earth's axis, tilt toward the northern hemisphere,
    // and discard points behind the visible face.
    let x,y,z
    function project(p) {
      const depth = p.z*cos + p.x*sin
      z = depth*cosTilt + p.y*sinTilt
      if (z<=0) return false
      x = radius*(p.x*cos-p.z*sin)
      y = radius*(depth*sinTilt-p.y*cosTilt)
      return true
    }
    function dot(size) {
      ctx.beginPath()
      ctx.arc(x,y,size,0,turn)
      ctx.fill()
    }
    function line(points) {
      let drawing = false
      ctx.beginPath()
      for (const p of points) {
        if (!project(p)) { drawing=false; continue }
        if (drawing) ctx.lineTo(x,y)
        else ctx.moveTo(x,y)
        drawing=true
      }
      ctx.stroke()
    }
    ctx.clearRect(-190,-190,380,380)
    const ocean = ctx.createRadialGradient(-60,-78,0,0,0,radius)
    ocean.addColorStop(0,'#205064')
    ocean.addColorStop(.67,'#0c2637')
    ocean.addColorStop(.95,'#061823')
    ocean.addColorStop(1,'#256175')
    ctx.fillStyle = ocean
    ctx.beginPath()
    ctx.arc(0,0,radius,0,turn)
    ctx.fill()
    ctx.strokeStyle='#8de7f9aa'
    ctx.lineWidth=1
    ctx.stroke()
    ctx.lineWidth=.55
    ctx.strokeStyle='#99e0fd38'
    for (const ring of grid) line(ring)
    ctx.fillStyle='#95d9dc'
    for (const p of land) {
      if (!project(p)) continue
      ctx.globalAlpha = .22 + z*.54 - (x+y)*.00085
      const size = 1.1 + z*.94
      ctx.fillRect(x-size/2,y-size/2,size,size)
    }
    ctx.globalAlpha=1
    ctx.lineWidth=1.1
    ctx.strokeStyle='#ffc6809e'
    ctx.fillStyle='#ffba5e'
    for (const p of ports) {
      if (!project(p)) continue
      dot(2.3)
      ctx.beginPath()
      ctx.arc(x,y,4.7,0,turn)
      ctx.stroke()
    }
    for (const [i,path] of lanes.entries()) {
      line(path)
      const head = (elapsed*24 + i*37) % path.length
      for (let j=0;j<path.length;j+=105) {
        const index = Math.floor((head+j)%path.length)
        for (let tail=14; tail>=0; tail--) {
          if (index<tail || !project(path[index-tail])) continue
          ctx.fillStyle = tail ? '#ffbb53' : '#fff6d2'
          ctx.globalAlpha = 1-tail/15
          dot(tail ? 1.25 : 2.3)
          if (!tail) {
            ctx.globalAlpha=.21
            dot(6)
          }
        }
        ctx.globalAlpha=1
      }
    }
  }

  function tick(now) {
    frame=requestAnimationFrame(tick)
    if (now-last<33) return
    const dt=Math.min(.08,(now-last)/1000)
    last=now
    elapsed+=dt
    if (!drag) longitude+=dt*turn/48
    paint()
  }
  function sync() {
    cancelAnimationFrame(frame)
    control.hidden=still()
    control.classList.toggle('paused',paused)
    control.setAttribute('aria-label',paused?'Resume globe':'Pause globe')
    if (visible && !paused && !still() && !document.hidden && !viewer.open) {
      last=performance.now()
      frame=requestAnimationFrame(tick)
    }
  }
  control.onclick=()=>{ paused=!paused; sync() }
  canvas.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,longitude}
  }
  canvas.onpointermove=e=>{
    if (!drag || !e.isPrimary) return
    longitude=drag.longitude+(drag.x-e.clientX)*Math.PI/canvas.clientWidth
    paint()
  }
  canvas.onlostpointercapture=()=>{drag=null}
  const size = new ResizeObserver(()=>{
    canvas.width=canvas.height=Math.min(780,Math.round(canvas.clientWidth*devicePixelRatio))
    const scale=canvas.width/380
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2)
    paint()
  })
  size.observe(canvas)
  const view = new IntersectionObserver(([entry])=>{ visible=entry.isIntersecting; sync() })
  view.observe(canvas)
  const state = new MutationObserver(sync)
  state.observe(document.documentElement,{attributeFilter:['class']})
  state.observe(viewer,{attributeFilter:['open']})
  document.addEventListener('visibilitychange',sync)
  return ()=>{
    cancelAnimationFrame(frame)
    view.disconnect()
    size.disconnect()
    state.disconnect()
    document.removeEventListener('visibilitychange',sync)
  }
}
