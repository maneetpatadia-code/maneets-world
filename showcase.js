// An interpretation of the museum home screen at its original 800 x 500 size.
const blueprint = `<svg viewBox="0 0 800 500" class="plan" aria-hidden="true">
  <defs>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M0 20V0H20" stroke="#91754d" fill="none" opacity=".42"/>
    </pattern>
  </defs>
  <rect width="800" height="500" fill="#151512"/>
  <rect width="800" height="500" fill="url(#grid)"/>
  <g fill="none" stroke="currentColor" stroke-width="1.4">
    <path d="M0 38H800M30 446H768V500M30 500V446M160 446V500M363 48H645M36 21H220M593 21H770"/>
    <path d="M38 93L217 90 210 341 42 365ZM38 93 28 85 32 356 42 365 M47 100L209 97 204 335 48 357Z"/>
    <path d="M29 135l10 3M30 192l10 3M31 248l10 3M31 304l10 3"/>
    <circle cx="131" cy="181" r="15"/><path d="M131 157V205M109 181H153M121 170L141 192M141 170L121 192"/>
    <path d="M363 178H399M365 221H663M365 252H702M365 270H669M365 289H698M365 306H570 M363 338H575V394H363Z M542 366H555L548 360M555 366L548 372 M365 414H630 M365 432H498"/>
    <g stroke-dasharray="5 5" opacity=".65"><path d="M9 93H280M9 365H280M224 78V396M354 0V479M710 205V332M254 93V364M248 99L254 93 260 99M248 359L254 365 260 359"/></g>
  </g>
  <g fill="currentColor" font-family="Georgia,serif">
    <text x="364" y="102" font-size="41">Between</text>
    <text x="364" y="146" font-size="41">the Lines</text>
    <text x="411" y="181" font-size="15" font-style="italic">Peer Ali Khan’s bookshop · 1857</text>
    <text x="384" y="374" font-size="18">Enter the Bookstore</text>
    <text x="130" y="224" text-anchor="middle" font-size="17">BETWEEN</text>
    <text x="130" y="244" text-anchor="middle" font-size="17">THE LINES</text>
  </g>
</svg>`

function buildPreview(url) {
  // Reveal the road, header, copy, and buttons in place without resampling the image.
  return `<div class="assembly" aria-hidden="true">
    ${['road','bar','copy','actions'].map(id=>`<img class="part ${id}" src="${url}" alt="">`).join('')}
    ${['Layout','Copy','Controls'].map((label,i)=>`<span class="builder builder-${i}"><svg viewBox="0 0 20 20"><path d="M1 1 19 8 11 11 8 19Z" fill="currentColor" stroke="#111"/></svg><b><span>${label}</span></b></span>`).join('')}
  </div>`
}

export function showcase(id, project) {
  const url = './images/'+project.slug+'.webp'
  const isMuseum = id === 'museum'
  return `<div class="showcase">
    <div class="stage">
      <img class="finished" src="${url}" alt="${project.name} homepage">
      ${isMuseum ? `<div class="drawing">${blueprint}</div>
        <span class="line" aria-hidden="true"><i data-lucide="chevrons-left-right"></i></span>
        <input type="range" min="0" max="100" value="48" aria-label="Compare the museum blueprint with the finished page">` : buildPreview(url)}
      <button class="expand" data-zoom="${url}" aria-label="Enlarge ${project.name} screenshot"><i data-lucide="maximize-2"></i></button>
    </div>
    <div class="stage-actions">
      ${isMuseum ? '<span>Blueprint</span><span>Finished site</span>' :
        '<span>From layout to launch</span><button class="replay"><i data-lucide="rotate-ccw"></i>Replay build</button>'}
    </div>
  </div>`
}

export function initShowcase(stage) {
  const slider = stage.querySelector('input')
  if (slider) {
    slider.oninput = () => {
      stage.style.setProperty('--split', slider.value + '%')
      stage.classList.add('scrubbing')
    }
    return
  }
  const replay = stage.querySelector('.replay')
  let sequence = stage.querySelector('.assembly')
  replay.onclick = () => {
    const next = sequence.cloneNode(true)
    sequence.replaceWith(next)
    sequence = next
  }
}
