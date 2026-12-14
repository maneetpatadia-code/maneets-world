import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

await mkdir('artifacts',{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:4278}})
const url=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome'})
const errors=[]
try {
  for(const [width,height] of [[320,640],[844,390],[390,844],[1440,900],[768,1024]]) {
    const touch=width!==1440
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
      deviceScaleFactor:touch?2:1,reducedMotion:width===320?'reduce':'no-preference'})
    page.setDefaultTimeout(5000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    const click=sel=>touch?page.tap(sel):page.click(sel)
    const shot=async label=>{
      await page.evaluate(()=>document.fonts.ready)
      await page.screenshot({path:`artifacts/${label}-${width}.png`,scale:'css',animations:'disabled'})
    }
    async function open(layout) {
      await page.goto(url+'?home='+layout)
      await page.waitForSelector('.concept')
      if(width!==320) await click('#skip-intro')
      await page.waitForSelector('#signature',{state:'hidden'})
      await shot('home-'+layout)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
    }
    const panel=async id=>{
      await page.waitForSelector(`#panel[open][data-section="${id}"]`)
      await click('#close')
      await page.waitForSelector('#panel',{state:'hidden'})
    }
    await open('b')
    await click('.advance')
    await page.waitForSelector('.film-controls [aria-label="Projects"][aria-current=step]')
    await page.waitForFunction(()=>Math.abs(document.querySelector('.scenes').scrollTop-document.querySelector('.scene').offsetHeight)<2)
    await shot('home-book')
    await click('.scene-bookshop [href="#museum"]')
    await panel('museum')
    assert.equal(await page.getAttribute('.film-controls [aria-label=Projects]','aria-current'),'step')
    await click('.film-controls [aria-label=Gaming]')
    await page.waitForFunction(()=>Math.abs(document.querySelector('.scenes').scrollTop-3*document.querySelector('.scene').offsetHeight)<2)
    await shot('home-gaming')
    await click('.scene-infurion [href="#gaming"]')
    await panel('gaming')
    await open('c')
    await click('#menu')
    await shot('home-menu')
    // Test the full menu, including controls that overlap the active card.
    for (const item of await page.locator('#nav :is(a,button,input):visible').all()) {
      await item.click({trial:true,timeout:2000})
    }
    await click('#nav a[href="#contact"]')
    await panel('contact')
    assert.ok(await page.isHidden('#nav'))
    await click('.print-about')
    await panel('about')
    const fan=await page.locator('.fan').boundingBox()
    const y=fan.y+fan.height/2
    if(touch) {
      const session=await page.context().newCDPSession(page)
      const dispatch=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
      await dispatch('touchStart',width*.56)
      for(let i=1;i<=6;i++) await dispatch('touchMove',width*(.56-i*.05))
      await dispatch('touchEnd')
      await session.detach()
    } else {
      await page.mouse.move(width*.56,y)
      await page.mouse.down()
      await page.mouse.move(width*.26,y,{steps:7})
      await page.mouse.up()
    }
    await page.waitForSelector('.print-museum[aria-current=true]')
    assert.ok(await page.isHidden('#panel'))
    await shot('home-stack')
    await click('.open-print')
    await panel('museum')
    await click('.next-print')
    await page.waitForSelector('.print-parivahan[aria-current=true]')
    await shot('home-car')
    await page.keyboard.press('ArrowLeft')
    await page.waitForSelector('.print-museum[aria-current=true]')
    await click('#menu')
    await click('#nav a[href="#gaming"]')
    await panel('gaming')
    assert.equal(await page.getAttribute('.print-museum','aria-current'),'true')
    await click('#menu')
    await click('#nav a:first-child')
    await page.waitForSelector('.cinema')
    console.log(width, 'passed')
    await page.close()
  }
  assert.deepEqual(errors,[])
} finally {
  console.log(errors)
  await browser.close()
  server.httpServer.close()
}
