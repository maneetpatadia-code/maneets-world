import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const browser = await chromium.launch({channel:'chrome'})
const results = await Promise.allSettled(['peer-ali-khan-museum','parivahan-recreation'].map(async site => {
  const page = await browser.newPage({viewport:{width:1280,height:800}})
  const response = await page.goto('https://' + site + '.onrender.com/',{waitUntil:'domcontentloaded',timeout:95000})
  await page.waitForTimeout(site.startsWith('peer') ? 22000 : 6500)
  const image = await page.screenshot()
  await sharp(image).resize(800).webp().toFile('artifacts/'+site+'.webp')
  return [response.status(),await page.title()]
}))
console.log(results)
await browser.close()
