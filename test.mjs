import assert from 'node:assert/strict'
import {PDFDocument} from 'pdf-lib'
import worker from './worker/index.js'
import {withFallback} from './client/backend.js'
const origin='https://example.org'
const send=async(path,body,status=200,headers={})=>{
 const r=await worker.fetch(new Request(origin+'/api/'+path,{method:body===undefined?'GET':'POST',body,headers:{'X-Plykit-Action':'process',...headers}}),{})
 assert.equal(r.status,status,path)
 assert.match(r.headers.get('cache-control'),/no-store/)
 return r
}
assert.equal((await (await send('health')).json()).features.ocr,false)
await send('ocr','',503)
await send('qr',undefined,405)
await send('qr','x'.repeat(513),413)
await send('qr','hello',403,{origin:'https://other.example'})
const qr=await (await send('qr','नमस्ते')).json()
assert.equal(qr.size**2,qr.bits.length)
const data=new FormData()
for(let w of [50,90]){
 const d=await PDFDocument.create()
 d.addPage([w,100])
 data.append('files',new Blob([await d.save()],{type:'application/pdf'}),'demo.pdf')
}
const result=await PDFDocument.load(await (await send('pdf/merge',data)).arrayBuffer())
assert.deepEqual(result.getPages().map(p=>p.getWidth()),[50,90])
data.append('files',new Blob(['invalid']),'bad.pdf')
await send('pdf/merge',data,400)
let calls=0
globalThis.fetch=async()=>{calls++;throw Error('offline')}
const fallback=()=>({text:'local'})
const signal=new AbortController().signal
assert.equal((await withFallback('qr',[],'sample',{},signal,fallback)).text,'local')
assert.equal((await withFallback('pdfMerge',[new Blob([new Uint8Array(524289)])],'',{},signal,fallback)).text,'local')
assert.equal(calls,1)
console.log('Passed Worker and fallback checks')
