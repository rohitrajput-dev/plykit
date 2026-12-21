export const warmPDF=()=>import('./reader.mjs')
import {embedded} from './pdftext'
import {data,createZip,MB,nameOf,pageList} from './files'
import {canvas,encode} from './media'
import {Issue,fail} from './ui'
let cmaps
class PDFAssets{
 async fetch({kind,filename}){
   if(kind==='cMapUrl'){
     if(!filename.endsWith('.bcmap'))throw Error()
     const name=filename.slice(0,-6)
     cmaps??=await (await fetch(new URL('maps.json',import.meta.url))).json()
     if(!Object.hasOwn(cmaps,name))throw Error()
     return Uint8Array.from(atob(cmaps[name]),c=>c.charCodeAt(0))
   }
   if(!['standardFontDataUrl','wasmUrl'].includes(kind)||!/^[a-zA-Z0-9_-]+\.(?:pfb|ttf|wasm)$/.test(filename))throw Error()
   const res=await fetch(new URL('./pdf/'+filename,import.meta.url))
   if(!res.ok)throw Error()
   return new Uint8Array(await res.arrayBuffer())
 }
}
export async function readPDF(id,file,o,signal,onStatus=()=>{}){
let task
const reader=id==='extract-text'
try{
const pdfjs=await warmPDF()
pdfjs.GlobalWorkerOptions.workerSrc=new URL('reader.worker.mjs',import.meta.url).href
const base=new URL('./pdf/',import.meta.url).href
const tail=await file.slice(-2048).text()
if(!tail.includes('%%EOF'))fail('The end of the PDF is missing. Download a complete copy or export it again.')
if(signal.aborted)fail('Canceled.')
task=pdfjs.getDocument({data:await data(file),isEvalSupported:false,maxImageSize:24000000,standardFontDataUrl:base,wasmUrl:base,iccUrl:base,BinaryDataFactory:PDFAssets,cMapUrl:base,cMapPacked:true,useWorkerFetch:false,stopAtErrors:true})
signal.addEventListener('abort',()=>task.destroy().catch(()=>{}),{once:true})
const doc=await task.promise
if(doc.numPages>2000)fail('Use a smaller PDF with up to 2,000 pages.')
const list=pageList(o.pages,doc.numPages)

let text=[],entries=[],size=0
const png=id==='pdf-png'
if(list.length>(reader?500:60))fail('Try a smaller range. Export up to 60 images or 500 pages of text at once.')
for(const i of list){
if(signal.aborted)throw Error()
const page=await doc.getPage(i+1)
if(id==='extract-text'){
onStatus('Extracting page '+(i+1)+'…')
const {items}=await page.getTextContent({includeMarkedContent:true,disableNormalization:true})
const t=embedded(items)
if((size+=t.length)>5000000)fail('Text output exceeds 5 million characters. Use fewer pages.')
text.push(t)
}else{
let viewport=page.getViewport({scale:+o.scale})
let [c]=canvas(Math.ceil(viewport.width),Math.ceil(viewport.height))
let blob
try{
 await page.render({canvas:c,viewport}).promise
 blob=await encode(c,png?'png':'jpeg',.93)
}finally{c.width=c.height=1}
if((size+=blob.size)>96*MB)fail('The images exceed 96 MB. Select fewer pages or lower the resolution.')
const stem='page-'+String(i+1).padStart(3,'0'),ext=png?'.png':'.jpg'
let name=stem+ext,k=2
while(entries.some(([entry])=>entry===name))name=stem+'-'+(k++)+ext
entries.push([name,await data(blob)])
}
page.cleanup()
}
if(reader){
 const output=text.filter(t=>t.trim()).join('\n\n')
 if(!output)fail('No selectable text found in the selected pages.')
 return {text:output}
}
if(entries.length===1)return {blob:new Blob([entries[0][1]],{type:png?'image/png':'image/jpeg'}),name:entries[0][0],preview:true}
return createZip(entries,nameOf(file)+'-images.zip',0)
}catch(e){if(e instanceof Issue)throw e
if(e?.message?.includes('Image exceeded maximum allowed size'))fail('This PDF contains an image over 24 megapixels. Export it at a lower resolution or select other pages.')
if(e?.name==='PasswordException')fail('This PDF is protected. Export an unlocked copy and try again.')
fail('Could not render this PDF. Use a current browser and a complete, unencrypted PDF. Try a smaller selection.')}
finally{if(task&&!signal.aborted)await task.destroy().catch(()=>{})}
}
