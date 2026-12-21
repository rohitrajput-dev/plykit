import {icon,get,set} from './ui'
let snow=get('snow',true)!==false
const flakes=(count)=>'<div class="snowfall" aria-hidden="true">'+Array.from({length:count},(_,i)=>{
 const size=i%3?3+i%4:12+i%7
 return '<i style="left:'+((i*37+2)%100)+'%;width:'+size+'px;height:'+size+'px;animation-duration:'+(14+i*7%13)+'s;animation-delay:-'+((i*53+16)%100/100*(14+i*7%13))+'s">'+(i%3?'':icon('Snowflake',size))+'</i>'
}).join('')+'</div>'
document.body.insertAdjacentHTML('afterbegin',flakes(28))
export const heroSnow=flakes(10)
export const snowButton='<button type="button" data-do="snow">'+icon('Snowflake',18)+' Snowfall</button>'
export function paintSnow(value){
 if(typeof value==='boolean'){snow=value;set('snow',value)}
 document.documentElement.classList.toggle('no-snow',!snow)
 document.querySelectorAll('[data-do="snow"]').forEach(b=>{b.setAttribute('aria-pressed',String(snow));b.title=snow?'Turn off snowfall':'Turn on snowfall'})
}
export const toggleSnow=()=>paintSnow(!snow)
