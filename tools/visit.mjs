import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const server = await preview({preview:{host:'127.0.0.1',port:4276}})
const browser = await chromium.launch({channel:process.env.TEST_BROWSER || 'chrome'})
const errors=[]
try {
  for (const [width,height] of [[1440,900],[390,844],[320,640],[1024,768]]) {
    const small = width < 600
    const page = await browser.newPage({viewport:{width,height},hasTouch:small,isMobile:small, deviceScaleFactor:small?2:1, reducedMotion:width===320?'reduce':'no-preference'})
    page.setDefaultTimeout(4500)
    page.on('pageerror', e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    const click = sel => small ? page.tap(sel) : page.click(sel)
    const shot = async id=>{
      await page.evaluate(()=>document.fonts.ready)
      await page.screenshot({path:`artifacts/${id}-${width}.png`, animations:'disabled',scale:'css',fullPage:true})
    }
    await page.goto(server.resolvedUrls.local[0])
    await page.waitForSelector('.room.ready')
    await shot('night')
    const metrics = await page.evaluate(()=>({
      bytes:performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0),
      overflow:document.documentElement.scrollWidth-innerWidth,
      images:[...document.images].map(img=>img.currentSrc.split('/').pop())
    }))
    console.log(width,metrics)
    assert.equal(metrics.overflow,0)
    assert.ok(metrics.bytes < 2000000)
    await click('#theme')
    await page.waitForFunction(()=>document.querySelector('#layers img:last-child').style.opacity==='1')
    await shot('day')
    await page.reload()
    await page.waitForSelector('.room.ready')
    assert.equal(await page.getAttribute('html','data-mode'),'day')
    await click('#sound')
    assert.equal(await page.getAttribute('#sound','aria-pressed'),'true')
    for(const id of ['projects','gaming','education','trade','contact','about']){
      await click(`.spot[href="#${id}"]`)
      await page.waitForSelector(`#panel[open][data-section="${id}"]`)
      if(width===390 || width===1440)await shot(id)
      assert.equal(await page.locator('#panel').evaluate(p=>p.scrollWidth-p.clientWidth),0,id)
      if(id==='projects'){
        for(const project of ['museum','parivahan']){
          await click('.'+project)
          await page.waitForSelector(`#panel[data-section="${project}"]`)
          assert.match(await page.getAttribute('article .cta','href'),/onrender.com/)
          if(project==='museum')await page.goBack()
          else await click('#back')
          await page.waitForSelector('.cards')
        }
      }
      if(id==='gaming'||id==='trade'){
        await click('.photo')
        await page.waitForFunction(()=>document.querySelector('#viewer img').naturalWidth>0)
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
    await click('.hidden-cube')
    await click('details:last-child summary')
    await page.waitForSelector('details[open] p')
    await click('#back')
    if (small) await click('#menu')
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
