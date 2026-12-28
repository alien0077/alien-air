import { chromium } from '../node_modules/playwright-core/index.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { wing, star, paintName } from '../brand.js'

const OUT_DIR = path.resolve('assets/glb/decals')
fs.mkdirSync(OUT_DIR, { recursive: true })

let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1024, height: 512 }, deviceScaleFactor: 1 })

  // 1. Wordmark PNG (transparent background, "Alien Air" exact SVG paths from brand.js)
  await page.setViewportSize({ width: 1024, height: 220 })
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent"><canvas id="c" width="1024" height="220"></canvas></body></html>`)
  const wordmarkDataUrl = await page.evaluate((fnStr) => {
    const c = document.getElementById('c')
    const ctx = c.getContext('2d')
    ctx.clearRect(0, 0, c.width, c.height)
    const draw = eval('(' + fnStr + ')')
    draw(ctx, 40, 14, 890, 192, 'dark')
    return c.toDataURL('image/png')
  }, paintName.toString().replace('palettes[tone][left>=171?1:0]', "(left>=171?'#007c81':'#102e48')").replace('letters', JSON.stringify([
    [0, 'M0 50 16 7Q18 2 24 2H30L48 50H36L32.5 40H15L11.5 50ZM18 31H29.5L24 14Z'],
    [51, 'M0 2H10V50H0Z'],
    [68, 'M0 15H10V50H0ZM0 7Q0 1 6 1H11V5Q11 11 5 11H0Z'],
    [83, 'M35 35H10C11 44 22 45 28 39L34 45C25 55 0 54 0 33C0 8 37 7 35 35ZM10 29H25.5C25 19 11 19 10 29Z'],
    [123, 'M0 50V15H10V19C18 10 34 13 34 28V50H24V31C24 20 10 21 10 32V50Z'],
    [171, 'M0 50 16 7Q18 2 24 2H30L48 50H36L32.5 40H15L11.5 50ZM18 31H29.5L24 14Z'],
    [222, 'M0 15H10V50H0ZM0 7Q0 1 6 1H11V5Q11 11 5 11H0Z'],
    [239, 'M0 50V15H10V21Q14 13 24 14V24C14 23 10 28 10 36V50Z']
  ])))
  fs.writeFileSync(path.join(OUT_DIR, 'wordmark.png'), Buffer.from(wordmarkDataUrl.split(',')[1], 'base64'))

  // 2. Tailfin logo PNG (transparent background: mint-aqua wing icon + white 4-point star)
  await page.setViewportSize({ width: 512, height: 512 })
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent"><canvas id="c" width="512" height="512"></canvas></body></html>`)
  const tailDataUrl = await page.evaluate(({ wing, star }) => {
    const c = document.getElementById('c')
    const ctx = c.getContext('2d')
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.save()
    ctx.translate(22, 68)
    ctx.scale(6.2, 6.2)
    ctx.fillStyle = '#69f4d5'
    ctx.fill(new Path2D(wing))
    ctx.fillStyle = '#ffffff'
    ctx.fill(new Path2D(star))
    ctx.restore()
    return c.toDataURL('image/png')
  }, { wing, star })
  fs.writeFileSync(path.join(OUT_DIR, 'tail-logo.png'), Buffer.from(tailDataUrl.split(',')[1], 'base64'))

  console.log('Generated decals in', OUT_DIR, fs.readdirSync(OUT_DIR))
} finally {
  if (browser) await browser.close()
}
