import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import {mkdirSync} from 'node:fs'
const dir='/private/tmp/alien-air-ref/'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
const p=await browser.newPage({viewport:{width:1280,height:800}})
p.setDefaultTimeout(80000)
p.on('pageerror',e=>{console.log('ERR',String(e).slice(0,400));process.exitCode=1})
p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,300));process.exitCode=1}})
const click=sel=>p.locator(sel).first().click()
const op=k=>click('[data-op="'+k+'"]')
const pic=async name=>{await p.waitForTimeout(780);await p.screenshot({path:dir+name+'.jpg',quality:88});console.log(name)}
try{
 await p.goto(pathToFileURL(path.resolve('Alien-Air.html')).href)
 await pic('firstnew')
 await click('#settings');await click('#testTone')
 await click('[data-id="畫質0"]');await click('#close')
 console.log('voices',await p.evaluate(()=>speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('en')).length))
 await click('#mode')
 await p.selectOption('#pickJet','5');await p.selectOption('#pickWx','5');await p.fill('#pickTime','18:20')
 await pic('dispatch');await click('#accept');await pic('brief')
 await op('read')
 for(let i=0;i<12;i++){
   await p.waitForSelector('#walk [data-check="next"]')
   if(i===2)await pic('inspectEngine')
   await click('#walk [data-check="next"]')
 };await op('tab-roof');await op('bat');await p.waitForTimeout(235);await p.screenshot({path:dir+'reach.jpg'});await pic('roof')
 for(const k of ['gpu','irs','nav','wxr'])await op(k)
 await op('tab-fmc');await pic('fmc')
 const entries=await p.locator('#unit .entries button').count()
 for(let i=0;i<entries;i++){
   const text=await p.locator('#trainer p').textContent()
   const value=text.match(/輸入 (\w+)/)?.[1]
   if(!value)throw Error(text)
   await p.keyboard.type(value);await p.keyboard.press('Enter')
 }
 await op('exec');await op('tab-front');await pic('left')
 await op('seat');await pic('right')
 await click('#settings');await click('[data-id="模擬速度5"]');await click('#close')
 await op('tab-roof')
 for(const k of ['pump','apu','bleed']){await p.locator('.todo[data-op="'+k+'"]').waitFor();await op(k)}
 await op('tab-console');await op('door');await op('board');await pic('center')
 const start=Date.now()
 let old='',screens=new Set()
 while(Date.now()-start<1300000){
   const state=await p.evaluate(()=>{
     const walk=!!document.querySelector('#walk:not([hidden]) button.active');const target=document.querySelector('#unit .todo')?.dataset.op
     const answer=!document.querySelector('#answer').hidden
     const wx=!document.querySelector('#wxAlert').hidden
     return {pa:!!document.querySelector('#paCard:not([hidden]) #speakPA:not([hidden])'),walk,target,answer,wx,tip:document.querySelector('#trainer p')?.textContent,stage:document.querySelector('#trainer small')?.textContent,go:!!document.querySelector('[data-op="go"]'),end:document.querySelector('#modal:not([hidden]) h1')?.textContent}
   })
   if(old!==state.tip){console.log(state.stage,state.tip);old=state.tip}
   if(state.end){screens.add('end');console.log(state.end);await pic('fullEnd');if(state.end!=='航班完成')process.exitCode=1;break}
   if(state.pa){await pic('cabin');await click('#speakPA');await p.waitForFunction(()=>document.querySelector('#speakPA').hidden||document.querySelector('#paCard').hidden)}
   else if(state.walk){await p.waitForSelector('#walk button.active:enabled');await pic('pin');await click('#walk button.active');await p.waitForSelector('#walk',{state:'hidden'})}
   else if(state.wx){await pic('storm');await click('[data-choice="right"]');await p.waitForSelector('#wxAlert',{state:'hidden'})}
   else if(state.answer){
     if(!screens.has('ack')){await pic('ack');screens.add('ack')}
     await click('#answer');await p.waitForSelector('#answer',{state:'hidden'})
   }else if(state.target){await op(state.target);await p.waitForTimeout(100)}
   else if(state.stage?.includes('跑道外等待')&&!screens.has('hold')){await pic('hold');screens.add('hold')}
   else if(state.go)await op('go')
   else if(state.stage?.includes('滑行至')&&!screens.has('taxi')){await pic('taxi');screens.add('taxi')}
   else await p.waitForTimeout(350)
 }
if(!screens.has('end'))throw new Error('Flight timed out')
}finally{await browser.close()}
