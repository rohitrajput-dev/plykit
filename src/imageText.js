import {fail,Issue} from './ui'
import {canvas} from './media'
import {byCode} from './languages'
import {decode} from './media'
function raster(ctx,width,height){
 // Raw PGM avoids a PNG compression and decompression round trip.
 const header=new TextEncoder().encode(`P5\n${width} ${height}\n255\n`)
 const out=new Uint8Array(header.length+width*height)
 out.set(header)
 const pixels=ctx.getImageData(0,0,width,height).data
 for(let i=0,j=header.length;i<pixels.length;i+=4,j++)out[j]=(77*pixels[i]+150*pixels[i+1]+29*pixels[i+2]+128)>>8
 return out.buffer
}
export async function imageText(file,o,signal,onStatus){
 const codes=o.codes||['auto'],notes=new Set()
 const bitmap=await decode(file)
 let worker,timer
 try{
  if(signal.aborted)fail('Canceled.')
  const detailed=o.detail==='detail'
  const target=detailed?8700000:3500000
  const scale=Math.min(detailed?1.4:1,Math.sqrt(target/(bitmap.width*bitmap.height)),9000/Math.max(bitmap.width,bitmap.height))
  const [c,ctx]=canvas(Math.ceil(bitmap.width*scale),Math.ceil(bitmap.height*scale))
  const block=c.width>=c.height*1.65
  onStatus('Loading recognition engine…')
  const pixels=(()=>{try{
   ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,0,0,c.width,c.height)
   return raster(ctx,c.width,c.height)
  }finally{c.width=c.height=1}})()
  const result=await new Promise((resolve,reject)=>{
   const error=msg=>reject(new Issue(msg))
   timer=setTimeout(()=>error('Recognition took too long. Try a smaller image or fewer languages.'),120000)
   signal.addEventListener('abort',()=>error('Canceled.'),{once:true})
   worker=new Worker(new URL('recognize.js',import.meta.url))
   worker.onerror=worker.onmessageerror=()=>error('Could not load the recognition engine. Reload and try again.')
   worker.onmessage=({data})=>{
    if(data.failed)return error(data.loadProblem?'Could not load a language model. Check your connection or choose an included language.':'Could not read this image. Try a sharper picture or fewer languages.')
    if(data.detecting)onStatus('Detecting writing scripts…')
    if(data.result)resolve(data.result)
    else if(typeof data.progress==='number')onStatus('Reading image · '+Math.round(data.progress*100)+'%')
   }
   worker.postMessage({codes,pixels,dpi:200,block},[pixels])
  })
  if(!result.text)fail('No text found. Try a clearer picture or select languages under Advanced.')
   if(result.codes){
    notes.add('Automatic OCR used '+result.codes.map(k=>byCode[k]?.name||k).join(' + ')+'.')
    if(result.turned)notes.add('Corrected page rotation.')
    if(result.uncertain||result.confidence<70)notes.add('Script detection or recognition was uncertain. Check the text or select languages manually.')
    if(result.missing)notes.add('Could not load '+(byCode[result.missing]?.name||result.missing)+'. Text may be incomplete. Check your connection and retry.')
   }
   result.text=result.text.replace(/([क-हक़-य़]़?्)\u200d(?=[क-हक़-य़])/gu,'$1')
  return {text:result.text,temporary:!!result.missing,note:[...notes,'Review names and numbers before using the text.'].join(' ')}
 }finally{clearTimeout(timer);worker?.terminate();bitmap.close?.()}
}
