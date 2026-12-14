import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

await mkdir('artifacts',{recursive:true})
const server = await preview({preview:{host:'127.0.0.1',port:4277}})
const browser = await chromium.launch({channel:process.env.TEST_BROWSER || 'chrome'})
try {
  for (const width of [390,1440]) {
    const page = await browser.newPage({viewport:{width,height:width===390?844:900},deviceScaleFactor:width===390?2:1})
    page.setDefaultTimeout(5000)
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
    await page.clock.pauseAt(new Date('2026-01-01T00:00:05Z'))
    await page.goto(server.resolvedUrls.local[0])
    await page.locator('#intro-sound').waitFor()
    const background = await page.locator('#signature').evaluate(el=>{
      const style = getComputedStyle(el,'::before')
      return [style.backgroundColor, style.backgroundImage]
    })
    assert.deepEqual(background,['rgb(0, 0, 0)','none'])
    let previous = 0
    for (const ms of [440,955,1499,1730,2500,3499,3810,4350]) {
      await page.clock.fastForward(ms - previous)
      previous = ms
      if (width===390 || ms===1730) {
        await page.screenshot({path:`artifacts/intro-${width}-${ms}.png`,scale:'css'})
      }
      if(ms===4350) {
        assert.ok(await page.isHidden('#signature'))
        continue
      }
      const coverage = await page.locator('#signature canvas').evaluate(async canvas=>{
        const img = new Image()
        img.src = './images/signature-1536.webp'
        await img.decode()
        const w = canvas.width, h = canvas.height
        const ref = document.createElement('canvas')
        ref.width=w
        ref.height=h
        const ctx = ref.getContext('2d')
        ctx.scale(w/1536,w/1536)
        ctx.drawImage(img,-48,26)
        const target = ctx.getImageData(0,0,w,h).data
        const frame = canvas.getContext('2d').getImageData(0,0,w,h).data
        let count=0, missed=0
        for(let i=3;i<target.length;i+=4) {
          if(target[i]<140) continue
          count++
          if(frame[i]>=100) continue
          missed++
        }
        return 1-missed/count
      })
      console.log(width,ms,coverage)
      if(ms===440) assert.ok(coverage>0 && coverage<.65)
      if(ms===955) assert.ok(coverage>.5 && coverage<.9)
      if(ms>=1499 && ms<3500) assert.ok(coverage>.99)
      if(ms===3810) assert.ok(coverage<.3)
    }
    await page.goto(server.resolvedUrls.local[0]+'?direct#gaming')
    await page.locator('#panel[open]').waitFor()
    assert.ok(await page.isHidden('#signature'))
    await page.close()
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
