import {fail} from './ui'
export function embedded(items){
 const fragments=[]
 let depth=0,substitute=0,eol=false,length=0
 function push(s){
   length+=s.length
   if(length>5000000)fail('Text exceeds 5 million characters. Choose fewer pages.')
   fragments.push(s)
 }
 for(const item of items){
   if(item.type==='beginMarkedContent'||item.type==='beginMarkedContentProps'){
     depth++
     if(!substitute&&typeof item.actualText==='string'&&item.actualText.length){
       substitute=depth
       eol=false
       push(item.actualText)
     }
   }else if(item.type==='endMarkedContent'){
     if(depth&&depth===substitute){
       if(eol&&!fragments.at(-1)?.endsWith('\n'))push('\n')
       substitute=0
     }
     depth=Math.max(0,depth-1)
   }else if(substitute){
     eol=item.hasEOL
   }else if(typeof item.str==='string'){
     push(item.str)
     if(item.hasEOL)push('\n')
   }
 }
 return fragments.join('')
}
