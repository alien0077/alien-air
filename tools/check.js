import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
const p=await browser.newPage({viewport:{width:1280,height:800}})
p.on('pageerror',e=>console.log('ERR',e));p.on('console',m=>console.log(m.text().slice(0,650)))
p.setDefaultTimeout(60000)
const shot=async name=>{await p.waitForTimeout(850);await p.screenshot({path:'/private/tmp/alien-air-'+name+'.png'})}
try{
await p.goto(pathToFileURL(path.resolve('Alien-Air.html')).href)
await shot('first')
for(const [key,name] of [['Digit3','wing'],['Digit4','orbit'],['Digit5','tower'],['Digit1','chase']]){
 await p.keyboard.press(key);await shot(name)
}
for(let j=1;j<=10;j++){
 await p.click('#world');await p.click('[data-id="'+(j%10)+'"]')
 await p.waitForTimeout(300)
 if([3,6,8,9].includes(j))await shot('region'+j)
 console.log((await p.locator('#world b').textContent()).trim())
}
for(let i=1;i<=9;i++){
 await p.click('#fleet');await p.click('[data-id="'+i%9+'"]')
 await p.waitForTimeout(300);console.log(await p.locator('#fleet').textContent())
}
await p.click('#guide')
await p.click('#bar [data-cmd="ap"]')
await p.click('[data-cmd="v1"]')
await shot('inside')
await p.click('#panel [data-cmd="hdgUp"]')
await p.click('#panel [data-cmd="hdgUp"]')
await p.click('#lessons')
await p.click('[data-id="1"]')
await shot('take')
await p.keyboard.press('Digit1')
await shot('runway')
await p.click('#world')
await p.click('[data-id="online"]')
await p.click('[data-id="go"]')
await p.waitForFunction(()=>document.querySelector('#world b').textContent.includes('自選')||document.querySelector('#status')?.textContent.includes('無法'),null,{timeout:50000})
console.log('online',await p.locator('#world').textContent())
await shot('online')
}finally{await browser.close()}
