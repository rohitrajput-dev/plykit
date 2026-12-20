import jsQR from 'jsqr'
import {decode,canvas} from './media'
import {fail} from './ui'
export async function readCode(file){
 const img=await decode(file)
 try{
   const scale=Math.min(1,2450/Math.max(img.width,img.height))
   let [c,ctx]=canvas(Math.max(1,Math.round(img.width*scale)),Math.max(1,Math.round(img.height*scale)))
   ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
   ctx.drawImage(img,0,0,c.width,c.height)
   const pixels=ctx.getImageData(0,0,c.width,c.height)
   c.width=c.height=1
   const result=jsQR(pixels.data,pixels.width,pixels.height,{inversionAttempts:'attemptBoth'})
   if(!result)fail('No QR code found. Crop around a single code and include the clear border.')
   if(!result.data)fail('This QR code does not contain readable text.')
   return {text:result.data,note:'Check the decoded text before opening any links.'}
 }finally{img.close?.()}
}
