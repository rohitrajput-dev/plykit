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
await send('ocr','',404)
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

// Exercise the support mail binding without sending any email.
const captured=[]
const bindings={SUPPORT_TO:'inbox@example.org',SUPPORT_LIMIT:{limit:async()=>({success:true})},
 SUPPORT_MAIL:{send:async message=>{captured.push(message);return {messageId:'local-test'}}}}
async function contact(payload){
 const r=await worker.fetch(new Request(origin+'/api/support',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Plykit-Action':'support'},body:JSON.stringify(payload)}),bindings)
 assert.match(r.headers.get('cache-control'),/no-store/)
 return r.status
}
const screenshot='/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAACAAMDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAwb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCbAWxH/9k='
assert.equal(await contact({message:'Test',tool:'image-text',email:'reply@example.org',screenshot}),202)
const attachment=captured[0].attachments[0]
assert.equal(attachment.filename,'screenshot.jpg')
assert.equal(attachment.type,'image/jpeg')
assert.equal(attachment.disposition,'attachment')
assert.ok(attachment.content instanceof ArrayBuffer)
assert.deepEqual(Buffer.from(attachment.content),Buffer.from(screenshot,'base64'))
assert.equal(captured[0].replyTo,'reply@example.org')
assert.equal(captured[0].subject,'Plykit support [Image to Text]')
assert.equal(await contact({message:'Broken',screenshot:screenshot.slice(0,180)}),422)
assert.equal(await contact({message:'Anonymous'}),202)
assert.equal(captured.length,2)
assert.equal(captured[1].subject,'Plykit support [General]')
assert.ok(!captured[1].attachments)
console.log('Passed screenshot and support checks')
