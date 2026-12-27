import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
const p=await browser.newPage({viewport:{width:1200,height:800}})
let errors=0
p.on('pageerror',e=>{errors++;console.log('ERR',e)})
p.setDefaultTimeout(80000)
const step=async text=>{await p.waitForFunction(txt=>document.querySelector('#coach h2').textContent.includes(txt),text);console.log(text)}
const click=async css=>p.locator(css).click()
const hint=async key=>{
 const b=p.locator('.hint[data-cmd="'+key+'"]:visible').first()
 await b.click()
}
const rate=async()=>{
 await click('#settings');await click('[data-id="模擬速度3"]');await click('#close')
}
const pic=async name=>{await p.waitForTimeout(500);await p.screenshot({path:'/private/tmp/alien-air-'+name+'.png'})}
try{
 await p.goto(pathToFileURL(path.resolve('Alien-Air.html')).href)
 await click('#guide')
 await hint('ap')
 await hint('v1')
 await step('向右轉')
 await p.keyboard.press('r')
 await p.waitForFunction(()=>document.querySelector('#radio').dataset.audio==='ended')
 console.log('COM 1 decoded and played')
 await hint('hdgUp')
 await hint('hdgUp')
 await rate()
 await step('完成練習')
 await click('#lessons');await click('[data-id="1"]')
 await rate();await click('#guide');await hint('flap')
 await step('推高油門')
 await p.keyboard.down('w')
 await step('鬆開煞車')
 await p.keyboard.up('w')
 await hint('brake')
 await step('現在抬起')
 await pic('vr')
 await p.keyboard.down('ArrowDown')
 await step('接手爬升')
 await p.keyboard.up('ArrowDown')
 await hint('ap');await step('收起起落架');await hint('gear');await step('收回襟翼')
 await p.keyboard.press('Shift+f')
 await step('完成練習')
 await click('#lessons');await click('[data-id="2"]')
 await rate();await click('#guide')
 await hint('app')
 await step('觀察下滑道')
 await pic('approach')
 await step('展開擾流板')
 await hint('spoiler');await hint('brake')
 await p.locator('#content h1').waitFor()
 console.log('finish',await p.locator('#content').textContent())
 assert.equal(await p.locator('#content h1').textContent(),'降落成功')
 assert.equal(errors,0)
}catch(err){console.log(await p.locator('#coach').innerText());await pic('training-error');throw err}finally{await browser.close()}
