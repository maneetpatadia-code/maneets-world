export const email = 'maneetpatadia@gmail.com'
export const links = [
  ['instagram','Instagram','https://www.instagram.com/maneet.31/','@maneet.31'],
  ['linkedin','LinkedIn','https://www.linkedin.com/in/maneet-patadia-161048283/','Maneet Patadia'],
  ['github','GitHub','https://github.com/maneetpatadia-code','maneetpatadia-code'],
  ['mail','Email','mailto:' + email,email]
]
const icon = name => `<i data-lucide="${name}"></i>`
const title = (symbol, kicker, name) => `<div class="kicker">${icon(symbol)} ${kicker}</div><h2 id="title">${name}</h2>`
const button = (href,label) => `<a class="cta" href="${href}" ${href.startsWith('https') ? 'target="_blank" rel="noopener"' : ''}>${label}${icon('arrow-up-right')}</a>`
const photo = (src,desc,full=src) => `<button class="photo" aria-label="Enlarge ${desc}" data-zoom="./images/${full}.webp"><img src="./images/${src}.webp" alt="${desc}">${icon('maximize-2')}</button>`
const details = (heading,body) => `<details><summary>${heading}</summary><p>${body}</p></details>`
const row = (href,name,sub,symbol) => `<a href="${href}" class="row" ${href.startsWith('https') ? 'target="_blank" rel="noopener"' : ''}>${icon(symbol)}<span>${name}<small>${sub}</small></span>${icon('arrow-up-right')}</a>`

const world = `<svg class="world" viewBox="0 0 600 210" aria-hidden="true">
  <defs><pattern id="dots" patternUnits="userSpaceOnUse" width="6" height="6"><circle cx="3" cy="3" r="2.2" fill="#427498"/></pattern></defs>
  <g fill="url(#dots)">
    <path d="M14 44 62 19 91 28 119 16 170 29 144 44 166 59 135 72 119 94 104 97 126 113 89 97 66 71 55 49 22 61Z M130 116 146 103 201 131 178 166 160 174 155 200 144 191 141 158 125 142Z M167 10 239 6 195 44 176 35Z"/>
    <path d="M259 72 279 47 309 23 327 40 403 15 529 30 498 43 487 68 457 74 448 107 421 94 393 121 377 84 351 108 344 84 316 72 294 76 288 65Z M252 84 280 76 310 85 326 111 346 110 321 139 300 182 281 173 282 139 270 124 245 121 237 103Z M346 145 340 166 334 160Z M433 115 458 129 491 132 487 140 452 136Z M464 156 501 139 524 174 509 186 487 171 465 179Z M546 176 554 170 543 193 532 193Z"/>
  </g>
  <path class="trail" d="M390 105 Q359 216 270 174 T171 136"/>
  <circle cx="390" cy="105" r="5"/><circle cx="171" cy="136" r="5"/>
  </svg>`

const work = {
  museum: {
    name:'Peer Ali Khan Museum', symbol:'landmark', label:'School Freedom Fest',
    slug:'peer-ali-khan-museum', subtitle:'A walk through the revolt of 1857',
    lead:'An interactive 3D museum about Peer Ali Khan, a bookseller who helped pass secret messages during British rule in India.',
    reason:'For our school’s Freedom Fest, each class was assigned an unsung hero of the revolt of 1857. Our class got Peer Ali Khan. I wanted visitors to be able to walk into his story, so I volunteered to build a museum. There was just one problem. I had no idea how to make one.',
    approach:'I started by figuring out which tools could take a room from a 3D model to a browser. I worked in Blender and used Three.js with React Three Fiber to create a space visitors could explore at their own pace, from Khan’s life story to the role of his bookshop.',
    lesson:'Getting the room to work was only the beginning. I spent just as much energy refining how it felt to explore. I came away knowing how to build a 3D website, and how to start a project before I know every step.',
    tools:'Blender, Next.js, Three.js, React Three Fiber, Claude and Codex', action:'Explore the museum'
  },
  parivahan: {
    name:'Parivahan Redesigned', symbol:'car', label:'Hackathon prototype',
    slug:'parivahan-recreation', subtitle:'A new approach to vehicle services',
    lead:'A prototype for finding and applying for 20+ transport services, including driving licences, vehicle registration and ownership transfers.',
    reason:'I’ve felt the frustration of trying to figure out where to start on a government website. When Varun Mayya’s “Build What Moves India” hackathon challenged us to redesign a public service website, I wanted to put that frustration to use.',
    approach:'Choosing a website was the first challenge. I settled on Parivahan because it brings so many everyday tasks together. I worked through different ways to organise the services, imagining what I’d look for if I needed to register a vehicle or transfer ownership.',
    lesson:'I got better at building interfaces by questioning each design decision. Could someone tell what to click next? That question helped me refine the experience as much as learning a new tool did.',
    tools:'Next.js, React, TypeScript, Three.js, Claude and Codex', action:'Try the prototype'
  }
}

export const pages = {
  puzzle: { name:'Hidden puzzle', html:`
    ${title('star','Secret found','One for the maths fans.')}
    <p class="lead">Imagine painting every face of a large cube and cutting it into 125 equal little cubes. How many little cubes have exactly two painted faces?</p>
    ${details('Give me a hint','Think about the edges. How many small cubes fit along each edge, and what happens at the corners?')}
    ${details('Show the answer','36. Each edge has five cubes. Leave out the two corners, which have three painted faces, and you get three per edge. There are twelve edges, so 12 × 3 = 36.')}` },
  about: { name:'About me', html:`
    <div class="bio"><img src="./images/maneet-1280.webp" alt="Maneet Patadia">
    <div>${title('user','About me','Hey, I’m Maneet.')}
    <p class="lead">I’m a student, a builder and a gamer from Rajkot, India.</p>
    <p>I love the moment a difficult maths problem finally clicks. That same curiosity keeps me starting projects, even when I have no idea how to build them yet.</p>
    <p>I’m in Grade 11 studying Humanities with Finance. My ambition is to start my own import and export business. I’ve already taken my first step with a course in international trade.</p>
    <p>Off the clock, you’ll usually find me playing Free Fire with the squad. I’ve been playing since early 2019.</p>
    ${button('#projects','See what I’ve built')}</div></div>` },
  projects: { name:'Projects', html:`
    ${title('folder','My desktop','Things I’ve built.')}
    <p class="lead">Two independent projects. Each started with something I didn’t know how to do.</p>
    <div class="cards">${Object.entries(work).map(([id,item])=>`
    <a class="project ${id}" href="#${id}">
    <div class="preview"><img src="./images/${item.slug}.webp" alt=""></div>
    <div class="caption"><small>${item.label}</small><h3>${item.name} ${icon('arrow-up-right')}</h3>${item.subtitle}</div></a>`).join('')}</div>` },
  education: { name:'Education', html:`
    ${title('book-open','My school notebook','Education')}
    <div class="paper">
    <small>Grade 11 &nbsp; / &nbsp; ISC &nbsp; / &nbsp; Rajkot</small>
    <h3>The Galaxy Education System</h3>
    <p>I’ve been at TGES since the beginning of my school journey. I’m studying Humanities with Finance, a mix that lets me explore both the numbers behind a business and the people making decisions.</p>
    <h4>What I’m studying</h4>
    <ul class="subjects"><li>Applied Mathematics</li><li>Economics</li><li>Entrepreneurship</li><li>Psychology</li><li>English</li></ul></div>
    ${row('#trade','Beyond the classroom','My import and export course','globe')}` },
  trade: { name:'International trade', parent:'education', html:`
    ${title('globe','Rajkot · April 2026','Import, Export & Business Management')}
    <p class="lead">To understand what it takes to run my own trading business, I completed an in-person course with Skylighted Global Pvt. Ltd.</p>
    <div class="route" aria-hidden="true">${world}${icon('ship')}</div>
    ${details('Products, markets and buyers','I learned how to select a product, research potential markets and find buyers using online business resources.')}
    ${details('Pricing and payments','I studied export costing, pricing, Incoterms, payment methods and foreign exchange.')}
    ${details('From paperwork to port','I covered export documentation, ports, trade bodies, export promotion schemes and how import and export firms operate.')}
    <h3>My certificate</h3>${photo('certificate-880','Import and export course certificate, April 2026','certificate-2400')}` },
  gaming: { name:'Gaming', html:`
    ${title('gamepad-2','Free Fire · Since early 2019','SD Infurion')}
    <div class="stats"><b>Level 73</b><b>${icon('trophy')} Grandmaster</b><b>Guild leader</b></div>
    <p class="lead">I saw my friends playing Free Fire one day and thought I’d give it a try. Seven and a half years later, we’re still saying “one more match”.</p>
    <div class="shots"><figure>${photo('profile-1600','Level 73 Free Fire player profile')}<figcaption>My profile · UID 996401270</figcaption></figure>
    <figure>${photo('grandmaster-1600','Grandmaster milestone in Clash Squad')}<figcaption>Clash Squad · Grandmaster</figcaption></figure></div>
    <h3>The people behind the matches</h3>
    <p>I’ve played in official Garena tournaments, reached Grandmaster and become a guild leader. I play every mode, but the best part is having a regular squad to come back to every day.</p>
    <p>I remember grinding the minute a season started, sneaking matches during online classes and laughing with friends after someone rage-quit. Some of those friends were complete strangers until we started talking in a match.</p>
    <h3>When to back off</h3>
    <p>Money can’t buy the patience and practice it takes to play well. The hardest thing I learned was to let go of revenge. Sometimes the best move is to back off, revive your squad and give everyone another chance.</p>
    <h3>Lessons unlocked</h3>
    ${details('Patience & consistency','Every season is a chance to start again. The small improvements that come from regular practice stay with me even when the ranks reset.')}
    ${details('Leading a squad','I’ve learned to listen, make a call under pressure and think about what gives the whole squad a chance.')}` },
  contact: { name:'Contact', html:`
    ${title('mail','Get in touch','Let’s connect.')}
    <p class="lead">Have a project in mind, want to talk business or fancy a game? I’d love to hear from you.</p>
    <div class="email"><a id="address" href="mailto:${email}">${email}</a><button id="copy" type="button" aria-live="polite">${icon('copy')} Copy</button></div>
    ${links.slice(0,3).map(([symbol,name,url,handle])=>row(url,name,handle,symbol)).join('')}` }
}
for (const [id,p] of Object.entries(work)) {
  pages[id] = { name:p.name, parent:'projects', html:`
    ${title(p.symbol,p.label+' · Completed',p.name)}
    <p class="lead">${p.lead}</p>
    ${button('https://'+p.slug+'.onrender.com/',p.action)}
    ${id==='parivahan'?'<small class="note">An independent prototype. It cannot process government applications.</small>':''}
    <div class="feature">${photo(p.slug,p.name+' homepage')}</div>
    <div class="divider" aria-hidden="true">${icon(p.symbol)}</div>
    <h3>Why I built it</h3><p>${p.reason}</p>
    <h3>How I approached it</h3><p>${p.approach}</p>
    <h3>What I learned</h3><p>${p.lesson}</p>
    <div class="tools"><strong>My toolkit</strong><p>${p.tools}</p></div>` }
}
