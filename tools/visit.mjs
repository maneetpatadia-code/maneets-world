import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const server = await preview({preview:{host:'127.0.0.1',port:4276}})
const browser = await chromium.launch({channel:process.env.TEST_BROWSER || 'chrome'})
const errors=[]
try {
  for (const [width,height] of [[320,640],[390,844],[1440,900],[1024,768],[768,1024]]) {
    const small = width < 600
    const page = await browser.newPage({viewport:{width,height},hasTouch:small,isMobile:small, deviceScaleFactor:small?2:1, reducedMotion:width===320?'reduce':'no-preference'})
    page.setDefaultTimeout(4500)
    page.on('pageerror', e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.addInitScript(()=>{
      const createAnalyser = AudioContext.prototype.createAnalyser
      AudioContext.prototype.createAnalyser = function() {
        const analyser = createAnalyser.call(this)
        window.musicLevel = () => {
          const samples = new Float32Array(analyser.fftSize)
          analyser.getFloatTimeDomainData(samples)
          return Math.max(...samples.map(Math.abs))
        }
        return analyser
      }
    })
    const click = sel => small ? page.tap(sel) : page.click(sel)
    async function swipe(sel,from,to) {
      const element = page.locator(sel)
      await element.scrollIntoViewIfNeeded()
      const box = await element.boundingBox()
      const x = t => box.x + t * box.width
      const y = box.y + box.height / 2
      if (small) {
        const session = await page.context().newCDPSession(page)
        const touch = (type,t) => session.send('Input.dispatchTouchEvent',{
          type, touchPoints:type==='touchEnd'?[]:[{x:x(t),y}]
        })
        await touch('touchStart',from)
        for (let i=1;i<=5;i++) await touch('touchMove',from+(to-from)*i/5)
        // Hold the globe still before lifting, rather than simulating a fling.
        if(sel==='.shipping canvas') await page.waitForTimeout(150)
        await touch('touchEnd')
        await session.detach()
      } else {
        await page.mouse.move(x(from),y)
        await page.mouse.down()
        await page.mouse.move(x(to),y,{steps:5})
        await page.mouse.up()
      }
    }
    const shot = async id=>{
      await page.evaluate(()=>document.fonts.ready)
      await page.screenshot({path:`artifacts/${id}-${width}.png`, animations:'disabled',scale:'css',fullPage:true})
    }
    await page.goto(server.resolvedUrls.local[0])
    if(width===320) {
      assert.ok(await page.isHidden('#signature'))
    } else {
      await page.waitForSelector('#signature[open]')
      if(width===390) {
        await click('#intro-sound')
        await page.waitForSelector('#intro-sound',{state:'hidden'})
      } else if(width===768) await click('#skip-intro')
      await page.waitForSelector('#signature',{state:'hidden',timeout:6500})
    }
    await page.locator('.ribbon img').evaluate(img=>img.decode())
    const ribbon = page.locator('.ribbon canvas')
    const hasLight = (layer=ribbon) => layer.evaluate(canvas => {
      const pixels = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
      return pixels.some(value=>value!==0)
    })
    await page.waitForFunction(()=>document.querySelector('.ribbon canvas').width !== 300)
    await page.evaluate(()=>document.fonts.ready)
    const bytes = await page.evaluate(()=>performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0))
    if(width===320){
      assert.ok(await page.locator('#motion').evaluate(el=>el.hidden))
      assert.equal(await hasLight(),false)
    } else if(width===390){
      assert.ok(await hasLight())
      await click('#menu')
      await click('#motion')
      assert.equal(await hasLight(),false)
      await page.reload()
      await page.waitForSelector('html.still')
      assert.ok(await page.isHidden('#signature'))
      await click('#menu')
      await click('#motion')
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>!document.documentElement.classList.contains('still'))
    }
    await shot('obsidian')
    const metrics = await page.evaluate(()=>({
      overflow:document.documentElement.scrollWidth-innerWidth,
      images:[...document.images].map(img=>img.currentSrc.split('/').pop())
    }))
    console.log(width,bytes,metrics)
    assert.equal(metrics.overflow,0)
    assert.ok(bytes < 1000000)
    if(width===390 || width===1440) {
      const box = await ribbon.boundingBox()
      const point = [box.x+box.width*.6,box.y+box.height*.6]
      if(small) await page.touchscreen.tap(...point)
      else await page.mouse.click(...point)
      await page.waitForFunction(()=>{
        const c = document.querySelector('.ribbon canvas')
        return c.getContext('2d').getImageData(c.width*.6,c.height*.6,1,1).data[3]>130
      })
    }
    assert.equal(await page.getAttribute('header .music','aria-pressed'),'false')
    assert.equal(await page.evaluate(()=>typeof window.musicLevel),'undefined')
    await click('header .music')
    await page.waitForFunction(()=>window.musicLevel?.() > .01)
    assert.equal(await page.getAttribute('#sound','aria-pressed'),'false')
    await click('#menu')
    if(width===390) await shot('music')
    await page.press('#volume','Home')
    await page.waitForFunction(()=>window.musicLevel() < .004)
    await page.press('#volume','End')
    await page.waitForFunction(()=>window.musicLevel() > .01)
    await click('#sound')
    assert.equal(await page.getAttribute('#sound','aria-pressed'),'true')
    assert.ok(await page.isVisible('#nav'))
    await page.keyboard.press('Escape')
    for(const id of ['education','trade','about','projects','gaming','contact']){
      if (id === 'trade') {
        await click('.sections a[href="#education"]')
        await click('article a[href="#trade"]')
      } else if(id==='about') await click('.portrait')
      else await click(`.sections a[href="#${id}"]`)
      await page.waitForSelector(`#panel[open][data-section="${id}"]`)
      if (id==='trade') await page.waitForFunction(()=>document.querySelector('.shipping canvas').width!==300)
      if(width===390 || width===1440)await shot(id)
      assert.equal(await page.locator('#panel').evaluate(p=>p.scrollWidth-p.clientWidth),0,id)
      if(id==='education'){
        const course = page.locator('.study-option[href="#trade"]')
        assert.ok(await course.evaluate(a=>a.getBoundingClientRect().bottom <= document.querySelector('#panel').getBoundingClientRect().bottom))
        await click('.study-option[href="#school"]')
        await page.waitForSelector('.school-symbol')
        assert.equal(await page.locator('.subjects li').count(),5)
        await click('#back')
        await course.waitFor()
      }
      if(id==='trade'){
        const globe = page.locator('.shipping canvas')
        assert.ok(await hasLight(globe))
        const snapshot=()=>globe.evaluate(el=>el.toDataURL())
        const first=await snapshot()
        await page.waitForTimeout(160)
        assert.equal(first===await snapshot(),width===320)
        if(width===320) assert.ok(await page.isHidden('.shipping button'))
        else await click('.shipping button')
        const frozen=await snapshot()
        await page.waitForTimeout(160)
        assert.ok(frozen===await snapshot())
        await swipe('.shipping canvas',.68,.32)
        assert.ok(frozen!==await snapshot())
        if(width!==320) {
          await click('.shipping button')
          await page.waitForSelector('.shipping button[aria-label="Pause globe"]')
        }
      }
      if(id==='projects'){
        for(const project of ['museum','parivahan']){
          await click('.'+project)
          await page.waitForSelector(`#panel[data-section="${project}"]`)
          assert.match(await page.getAttribute('article .cta','href'),/onrender.com/)
          if (width===390 || width===1440) await shot(project)
          if (project==='museum') {
            await swipe('.stage input',.48,.79)
            assert.ok(+await page.inputValue('.stage input') > 65)
            await page.press('.stage input','Home')
            assert.equal(await page.locator('.showcase').evaluate(el=>el.style.getPropertyValue('--split')),'0%')
          } else if(width===320) {
            assert.ok(await page.isHidden('.replay'))
            assert.ok(await page.isHidden('.assembly'))
          } else {
            await click('.replay')
            assert.equal(await page.locator('.part').evaluateAll(parts=>parts.filter(p=>p.getAnimations().length).length),4)
          }
          await click('.expand')
          await page.waitForSelector('#viewer[open]')
          await page.keyboard.press('Escape')
          if(project==='museum')await page.goBack()
          else await click('#back')
          await page.waitForSelector('.cards')
        }
      }
      if(id==='gaming'){
        assert.equal(await page.getAttribute('#panel .music','aria-pressed'),'true')
        await click('#panel .music')
        await page.waitForFunction(()=>window.musicLevel() < .0005)
        assert.equal(await page.getAttribute('header .music','aria-pressed'),'false')
        assert.equal(await page.getAttribute('#sound','aria-pressed'),'true')
        const active = () => page.getAttribute('.memory:not([inert])','data-label')
        await swipe('.arena',.7,.27)
        await page.waitForFunction(()=>!document.querySelector('.drum').getAnimations().length)
        assert.match(await active(),/Grandmaster/)
        assert.ok(await page.isHidden('#viewer'))
        await click('.next')
        await page.waitForSelector('.memory:not([inert]) .story')
        assert.match(await active(),/started/)
        await page.press('.arena','ArrowLeft')
        await click('.prev')
        await page.waitForSelector('.memory:first-child:not([inert])')
        await page.press('.arena','ArrowLeft')
        assert.match(await active(),/My squad/)
        await page.press('.arena','ArrowRight')
        assert.match(await active(),/My profile/)
      }
      if(id==='about'){
        assert.match(await page.innerText('.bio .lead'),/web development.*gaming online/)
        assert.match(await page.innerText('.bio'),/cricket[\s\S]*badminton[\s\S]*volleyball[\s\S]*chess[\s\S]*sneakers/)
        await page.locator('.bio img').evaluate(img=>img.decode())
        await page.locator('.bio .photo').hover()
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
        assert.equal(await hasLight(page.locator('.bio canvas')),width!==320)
      }
      if(['about','gaming','trade'].includes(id)){
        await click('.photo')
        await page.waitForSelector('#viewer[open]')
        await page.waitForFunction(()=>document.querySelector('#viewer img').complete && document.querySelector('#viewer img').naturalWidth>0)
        await click('#zoom')
        assert.equal(await page.getAttribute('#zoom','aria-pressed'),'true')
        assert.ok(await page.locator('#viewer').isVisible())
        await page.keyboard.press('Escape')
        assert.ok(await page.isVisible('#panel'))
      }
      if(id==='contact')assert.equal(await page.locator('article a').count(),4)
      await click('#close')
      await page.waitForSelector('dialog[open]',{state:'hidden'})
    }
    await click('h1 a')
    await click('details:last-child summary')
    await page.waitForSelector('details[open] p')
    await click('#back')
    if(width===390){
      await click('#menu')
      await click('#replay-intro')
      await page.waitForSelector('#signature[open]')
      await page.keyboard.press('Escape')
      await page.waitForSelector('#signature',{state:'hidden'})
    }
    await click('#menu')
    await click('nav a[href="#about"]')
    await page.waitForSelector('.bio')
    await page.keyboard.press('Escape')
    await page.waitForSelector('#panel',{state:'hidden'})
    await page.close()
  }
  assert.deepEqual(errors,[])
} finally {
  console.log(errors)
  await browser.close()
  server.httpServer.close()
}
