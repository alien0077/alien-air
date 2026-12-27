import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome',headless:false})
try{
 const p=await browser.newPage()
 await p.goto('about:blank')
 console.log(await p.evaluate(async()=>{
   const voices=()=>speechSynthesis.getVoices().filter(v=>v.lang.startsWith('en')&&v.localService)
   voices()
   await new Promise(r=>setTimeout(r,1800))
   return voices().map(v=>v.name).filter(n=>['Daniel','Samantha','Alex','Karen','Moira'].includes(n))
 }))
}finally{await browser.close()}
