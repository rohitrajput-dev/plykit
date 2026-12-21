import {gunzipSync} from 'fflate'
import packs from './packs.json'
import {detect} from './detect.js'
let firstModels,orientation
let auto=false,active='',api,core,starting,loadProblem=''
async function bytes(response,pack){
 if(!response?.ok)throw Error('Download failed')
 const b=new Uint8Array(await response.arrayBuffer())
 if(b.length!==pack.size)throw Error('Length mismatch')
 const sig=await crypto.subtle.digest('SHA-256',b)
 if(Array.from(new Uint8Array(sig),v=>v.toString(16).padStart(2,'0')).join('')!==pack.hash)throw Error('Invalid file')
 return b
}
async function load(code){
 const p=packs[code]
 if(p.bundled)return gunzipSync(await bytes(await fetch(new URL(p.filename,self.location.href)),p))
 if(LOCAL_PACKS.includes(code)){
  try{return await bytes(await fetch(new URL('ocr-v410/'+p.hash+'.traineddata',self.location.href)),p)}catch{}
 }
 const path=p.filename
 const urls=['https://cdn.jsdelivr.net/gh/tesseract-ocr/tessdata_fast@4.1.0/'+path,'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0/'+path]
 let cache
 try{cache=await self.caches?.open('plykit-languages-4.1.0');const hit=await cache?.match(urls[0]);if(hit)return await bytes(hit,p)}catch{}
 for(const url of urls){
   try{
     const controller=new AbortController()
     const timer=setTimeout(()=>controller.abort(),30000)
     let b
     try{
       const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal})
       b=await bytes(response,p)
     }finally{clearTimeout(timer)}
     try{await cache?.put(urls[0],new Response(b))}catch{}
     return b
   }catch{}
 }
 loadProblem=code
 throw Error('Model unavailable')
}
async function initialize(codes){
 auto=codes[0]==='auto'
 if(!auto&&(!codes.length||codes.length>5||!codes.every(k=>Object.hasOwn(packs,k))))throw Error()
 if(typeof WebAssembly==='undefined')throw Error()
 const simd=WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))
 // Start required data transfers alongside WASM compilation.
 const required=auto?['eng']:codes
 firstModels=new Map(required.map(code=>[code,load(code).catch(()=>null)]))
 if(auto)orientation=fetch(new URL('osd.bin',self.location.href)).catch(()=>null)
 const variant=simd?'ocr-auto':'ocr-auto-basic'
 const binary=fetch(new URL(variant+'.wasm',self.location.href)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
 importScripts(variant+'.js')
 const buffer=await binary
 if(!buffer)throw Error('Engine unavailable')
 const engine=await self.TesseractCore({
  wasmBinary:new Uint8Array(buffer),
  TesseractProgress(percent){self.postMessage({progress:Math.min(1,Math.max(0,(percent-30)/70))})},
  printErr:()=>{}
 })
 core=engine
 if(!auto)await select(codes)
}
async function select(codes){
 if(active===codes.join('+'))return
 const models=await Promise.all(codes.map(async code=>{
   if(!firstModels.has(code))return load(code)
   const model=await firstModels.get(code)
   if(!model)throw Error('Missing language data')
   return model
 }))
 firstModels.clear()
 if(api){api.End();core.destroy(api);api=null;active=''}
 const names=codes.map(k=>k.replace('/','_'))
 models.forEach((m,i)=>core.FS.writeFile('/'+names[i]+'.traineddata',m))
 api=new core.TessBaseAPI()
 if(api.Init(null,names.join('+'),1)!==0)throw Error()
 active=codes.join('+')
 for(const name of names)core.FS.unlink('/'+name+'.traineddata')
}
self.onmessage=async({data:{pixels,codes,dpi,block}})=>{
try{
 if(!starting)starting=initialize(codes)
 await starting
 if(!pixels)return
 let info={}
 let input=new Uint8Array(pixels)
 if(auto){
  self.postMessage({detecting:true})
  try{info=await detect(core,input,dpi,orientation);input=info.input}
  catch{info={codes:['hin','eng'],uncertain:true}}
  try{await select(info.codes)}catch(e){
   if(!loadProblem)throw e
   info.missing=loadProblem;loadProblem=''
   info.codes=info.codes.filter(k=>packs[k].bundled)
   await select(info.codes)
  }
 }
 core.FS.writeFile('/input',input)
 if(api.SetImageFile(1,0)!==0)throw Error()
 core.FS.unlink('/input')
 api.SetSourceResolution(dpi)
 function read(segmentation){
   api.SetVariable('tessedit_pageseg_mode',segmentation)
   api.Recognize(null)
   return {text:api.GetUTF8Text().trim(),confidence:api.MeanTextConf()}
 }
 let result=read(block?'6':'3')
 if(!result.text||result.confidence<50){
   const single=read(block?'3':'6')
   if(single.text&&(!result.text||single.confidence>result.confidence))result=single
 }
 if(auto)Object.assign(result,{codes:info.codes,turned:info.turned,uncertain:info.uncertain,missing:info.missing})
 api.Clear()
 self.postMessage({result})
}catch{self.postMessage({failed:true,loadProblem})}
}
