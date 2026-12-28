import {registerHooks} from 'node:module'
registerHooks({
 load(url,context,next){
  if(/\.(jpg|jpeg|png|webp|bin)$/i.test(url))return {format:'module',shortCircuit:true,source:'export default '+JSON.stringify(url)}
  return next(url,context)
 }
})
