import sprite from './assets/guide.webp'
const ids='rio wall petra rome taj inca maya fuji alps kumamoto kawagoe taipei harbor fukuoka osaka giza sphinx khafre menkaure dubai abusimbel athens paris henge angkor opera bridge liberty'.split(' ')
export function thumbnail(key){
 const i=ids.indexOf(key)
 return i<0?'':'<i class="guideIcon" aria-hidden="true" style="background-image:url('+sprite+');background-position:'+(i%4*100/3)+'% '+(Math.floor(i/4)*100/6)+'%"></i>'
}
