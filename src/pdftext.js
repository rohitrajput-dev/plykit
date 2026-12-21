import {fail,Issue} from './ui'
import {canvas} from './media'
const devanagari=/\p{Script=Devanagari}/u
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
function suspect(text){
 if(!text.trim()||/[\u0000-\u0008\u000b\u000e-\u001f\ufffd\ue000-\uf8ff]/u.test(text))return true
 if(!devanagari.test(text))return false
 // Missing ToUnicode entries often leave raw glyph IDs (IPA, Latin symbols) next to Hindi letters.
 return /[\u0900-\u097f][\u00a1-\u02ff]|[\u00a1-\u02ff][\u0900-\u097f]|(?:^|\s)[\u093a-\u093c\u093e-\u094f\u0951-\u0957\u0962\u0963]|\u094d[\u093e-\u094c]/u.test(text)
}
// Avoid replacing a damaged text layer with OCR that lost an entire writing system.
const systems='Arabic Armenian Bengali Canadian_Aboriginal Cherokee Cyrillic Devanagari Ethiopic Georgian Greek Gujarati Gurmukhi Han Hangul Hebrew Hiragana Kannada Katakana Khmer Lao Malayalam Myanmar Oriya Sinhala Syriac Tamil Telugu Thaana Thai Tibetan'.split(' ').map(k=>new RegExp('\\p{Script='+k+'}','u'))
const retainsScripts=(before,after)=>systems.every(re=>!re.test(before)||re.test(after))
const describe=pages=>pages.slice(0,10).join(', ')+(pages.length>10?'…':'')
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
export function extractor(o,signal,onStatus){
 let worker,queued,scanned=[],skipped=[],uncertain=[],fallback=[],problem=''
 const mode=o.source||'auto',forced=mode==='ocr',detailed=o.detail==='detail'
 let addedScript=false
 const codes=o.codes||['auto']
 const notes=new Set()
 let failed=false
 function close(){
   worker?.terminate();worker=null
   if(queued)queued()
 }
 signal.addEventListener('abort',close,{once:true})
 function ready(extra=false){
   if(signal.aborted)fail('Canceled.')
   if(!codes.length)fail('Choose the languages in your scan to start OCR.')
   if(extra&&!addedScript){
     addedScript=true
     close()
   }
   if(worker)return
   if(failed)fail(problem)
   worker=new Worker(new URL('recognize.js',import.meta.url))
   worker.onmessage=({data})=>{
     if(data.failed){
       problem=data.loadProblem?'Could not load the '+(byCode[data.loadProblem]?.name||'selected')+' pack. Check your internet connection or choose an included pack.':'OCR could not start. Reload in a current browser with WebAssembly support.'
       failed=true
     }
   }
   worker.onerror=()=>{failed=true;problem='Cannot load the OCR engine. Reload the page in a current browser.'}
   worker.postMessage({codes:addedScript?['hin',...codes]:codes})
 }
 function recognize(pixels,dpi,current,block){
   if(signal.aborted)fail('Canceled.')
   if(failed)fail(problem)
   return new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>error('OCR took too long. Use fewer languages or try one page at a time.'),120000)
     function complete(){clearTimeout(timer);queued=null}
     function error(message){complete();reject(new Issue(message))}
     queued=()=>error('Canceled.')
     worker.onmessage=({data})=>{
       if(data.failed){
         if(data.loadProblem)return error('Could not load the '+(byCode[data.loadProblem]?.name||'selected')+' pack. Check your connection or choose an included pack.')
         return error('Could not process this scan. Use a current browser or try fewer languages.')
       }
       if(data.detecting)onStatus('Checking writing scripts on '+current+'…')
       if(data.result){complete();resolve(data.result)}
       else if(typeof data.progress==='number')onStatus(`Reading ${current} · ${Math.round(data.progress*100)}%`)
     }
     worker.onerror=()=>error('Could not read this scan. Try fewer languages and reload in a current browser.')
     worker.postMessage({pixels,dpi,block},[pixels])
   })
 }
 async function scan(page,current,extra=false){
   onStatus('Reading '+current+' with OCR…')
   ready(extra)
   const isImage=!page.getViewport
   const base=isImage?page:page.getViewport({scale:1})
   const target=detailed?8700000:3500000
   const scale=Math.min(isImage?(detailed?1.4:1):detailed?3.8:2.25,Math.sqrt(target/(base.width*base.height)),9000/Math.max(base.width,base.height))
   const viewport=isImage?{width:base.width*scale,height:base.height*scale}:page.getViewport({scale})
   const [c,ctx]=canvas(Math.ceil(viewport.width),Math.ceil(viewport.height))
   let pixels
   try{
     if(isImage){
       ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(page,0,0,c.width,c.height)
     }else await page.render({canvas:c,viewport,background:'#fff'}).promise
     if(signal.aborted)fail('Canceled.')
     pixels=raster(ctx,c.width,c.height)
   }finally{c.width=c.height=1}
   const result=await recognize(pixels,isImage?200:Math.max(70,Math.round(scale*72)),current,viewport.width>=viewport.height*1.65)
   if(result.codes){
    notes.add('Automatic OCR used '+result.codes.map(k=>byCode[k]?.name||k).join(' + ')+'.')
    if(result.turned)notes.add('Corrected page rotation.')
    if(result.uncertain||result.confidence<70)notes.add('Script detection or recognition was uncertain. Check the text or select languages manually.')
    if(result.missing)notes.add('Could not load '+(byCode[result.missing]?.name||result.missing)+'. Text may be incomplete. Check your connection and retry.')
   }
   result.text=result.text.replace(/([क-हक़-य़]़?्)\u200d(?=[क-हक़-य़])/gu,'$1')
   return result
 }
 return {
   async image(file){
     const bitmap=await decode(file)
     try{
       const result=await scan(bitmap,'image')
       if(!result.text)fail('No text found. Choose the languages in the image, use a sharper picture or switch to Detailed.')
       return {text:result.text,temporary:!!result.missing,note:[...notes].join(' ')+' '+(result.confidence<70?'Some letters were hard to read. ':'')+'Review names and numbers before using the text.'}
     }finally{bitmap.close?.()}
   },
   async read(page,number){
     let text=''
     if(!forced){
       try{
         const {items}=await page.getTextContent({includeMarkedContent:true,disableNormalization:true})
         text=embedded(items)
       }catch(e){if(mode==='native'||e instanceof Issue||signal.aborted)throw e}
     }
     if(forced||mode==='auto'&&suspect(text)){
       try{
         const extra=mode==='auto'&&codes.length===1&&codes[0]==='eng'&&devanagari.test(text)
         const result=await scan(page,'page '+number,extra)
         if(result.text&&(!text.trim()||forced||(result.confidence>=45&&retainsScripts(text,result.text)))){
           text=result.text
           scanned.push(number)
           if(result.confidence<70)uncertain.push(number)
         }else if(text.trim())fallback.push(number)
       }catch(e){
         if(!text.trim()||signal.aborted||forced)throw e
         fallback.push(number);problem=e instanceof Issue?e.message:'';close()
       }
     }
     if(!text.trim())skipped.push(number)
     return text
   },
   finish(pages){
     if(!pages.some(t=>t.trim()))fail(mode==='native'?'No selectable text found. Choose OCR and the languages in the document to read the page images.':'No readable text found. Try a clearer, upright scan or select the correct languages.')
     let messages=[...notes]
     if(scanned.length)messages.push('OCR used on '+scanned.length+' of '+pages.length+(pages.length===1?' page.':' pages.')+' Review names, spelling and numbers.')
     else messages.push('Used the text stored in the PDF. If characters look wrong, select the document languages and retry with OCR.')
     if(addedScript)messages.push('Included the Hindi OCR model because the damaged text contains Devanagari. For other languages, select the correct packs.')
     if(skipped.length)messages.push('No text on pages '+describe(skipped)+'.')
     if(uncertain.length)messages.push('Check the OCR on pages '+describe(uncertain)+'.')
     if(fallback.length)messages.push((problem||'OCR was inconclusive.')+' Kept embedded text on pages '+describe(fallback)+'.')
     return {text:pages.join('\n\n'),note:messages.join(' '),temporary:!!problem||fallback.length>0,retry:!forced&&scanned.length<pages.length}
   },close
 }
}
export async function imageText(file,o,signal,onStatus){
 const reader=extractor(o,signal,onStatus)
 try{return await reader.image(file)}finally{reader.close()}
}
