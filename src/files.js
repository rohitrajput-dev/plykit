import {fail,Issue} from './ui'
import {zipSync,inflateSync,gunzipSync,gzipSync} from 'fflate'
export const data=async f=>new Uint8Array(await f.arrayBuffer())
export const MB=1024*1024
export function nameOf(f){return f.name.replace(/\.[^.]+$/,'')||'plykit'}
export const asFile=(content,name,type)=>({blob:new Blob([content],{type}),name})
export function createZip(entries,name='archive.zip',level=6){
const obj=Object.create(null)
let size=0
for(const [key,b] of entries){
if(Object.hasOwn(obj,key))fail('Two files have the same name. Rename one and try again.')
if(/[/\\\x00-\x1f\u202a-\u202e]/.test(key)||/^[a-z]:/i.test(key)||['__proto__','constructor','prototype','.','..'].includes(key))fail('Rename files that contain special characters and try again.')
if((size+=b.length)>96*MB)fail('Output exceeds 96 MB. Process fewer files together.')
obj[key]=b}
return asFile(zipSync(obj,{level}),name,'application/zip')
}
async function inflate(blob,type,budget){
let decoder
try{decoder=new DecompressionStream(type)}catch{}
if(!decoder||typeof blob.stream!=='function'||typeof globalThis.ReadableStream?.prototype?.pipeThrough!=='function'){
 const b=await data(blob)
 const gz=type==='gzip'
 let expected=budget,checksum
 if(gz){
   if(b.length<18||b[0]!==31||b[1]!==139||b[2]!==8||(b[3]&224))throw Error()
   const view=new DataView(b.buffer,b.byteOffset)
   expected=view.getUint32(b.length-4,true)
   checksum=view.getUint32(b.length-8,true)
   if(expected>budget)fail('The unpacked size exceeds the 96 MB safety limit.')
 }
 const output=new Uint8Array(expected+1)
 const raw=(gz?gunzipSync:inflateSync)(b,{out:output})
 if(raw.length!==expected||gz&&crc32(raw)!==checksum)fail('Archive size or checksum mismatch. Try a complete, single-member archive.')
 return new Blob([raw],{type:'application/octet-stream'})
}
let reader=blob.stream().pipeThrough(decoder).getReader(),out=[],size=0
try{
while(true){let {value,done}=await reader.read();if(done)break
size+=value.length
if(size>budget)fail('The unpacked size exceeds the archive record or the 96 MB safety limit.')
out.push(value)}
return new Blob(out,{type:'application/octet-stream'})
}finally{reader.cancel().catch(()=>{})}
}
const crcTable=Uint32Array.from({length:256},(_,n)=>{
for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0})
export function crc32(arr){let c=0xffffffff;for(let byte of arr)c=crcTable[(c^byte)&255]^(c>>>8);return (c^0xffffffff)>>>0}
export async function unzip(file){
const b=await data(file),dv=new DataView(b.buffer,b.byteOffset,b.length)
const u=(o)=>dv.getUint32(o,true),v=(o)=>dv.getUint16(o,true)
let i=b.length-22
for(;i>=Math.max(0,b.length-65557);i--)if(u(i)===0x06054b50&&i+22+v(i+20)===b.length)break
if(i<Math.max(0,b.length-65557))fail('Cannot find the ZIP directory. Choose a complete, standard ZIP file.')
const n=v(i+10)
if(v(i+4)||v(i+6)||n===65535||n!==v(i+8))fail('Use a single, standard ZIP file without ZIP64 or split volumes.')
if(n>500)fail('This ZIP contains more than 500 items. Try a smaller archive.')
let pos=u(i+16),total=0,items=[]
if(pos+u(i+12)!==i)throw Error()
for(let j=0;j<n;j++){
if(u(pos)!==0x02014b50)throw Error()
const flag=v(pos+8),method=v(pos+10),crc=u(pos+16),csize=u(pos+20),size=u(pos+24),k=v(pos+28),offset=u(pos+42)
if(flag&1)fail('Encrypted ZIP files are unsupported. Unlock the archive in its original app first.')
if(![0,8].includes(method))fail('This ZIP uses an unsupported method. Create a ZIP using Deflate or Store.')
const pathBytes=b.subarray(pos+46,pos+46+k)
let path
try{path=new TextDecoder('utf-8',{fatal:true}).decode(pathBytes)}catch{fail('Some filenames use an unsupported encoding. Re-create the archive with UTF-8 names.')}
if(!path||/(^|[\\/])\.\.([\\/]|$)|^[\\/]|^[a-z]:|[\x00-\x1f\u202a-\u202e]/i.test(path))fail('This archive contains unsafe paths. Re-create it with simple relative filenames.')
pos+=46+k+v(pos+30)+v(pos+32)
if(u(offset)!==0x04034b50||v(offset+8)!==method||v(offset+26)!==k||pathBytes.some((v,i)=>v!==b[offset+30+i]))throw Error()
const start=offset+30+k+v(offset+28)
if(start+csize>u(i+16))throw Error()
if((total+=size)>96*MB)fail('This ZIP expands beyond 96 MB. Choose a smaller archive.')
if(path.endsWith('/')&&!size)continue
let blob=file.slice(start,start+csize,'application/octet-stream')
if(method===8)blob=await inflate(blob,'deflate-raw',size)
if(blob.size!==size||crc32(await data(blob))!==crc)fail('A file failed the ZIP integrity check. Re-download the original archive.')
items.push({blob,name:path.split(/[\\/]/).pop(),label:path})
}
if(pos!==i)fail('The ZIP directory is inconsistent. Download a fresh copy.')
if(!items.length)fail('This ZIP has no files to extract.')
return {items}
}
export async function archive(id,files,o){
const [f]=files
if(id==='encoding'){
 const b=await data(f)
 if((b[0]===0xff&&b[1]===0xfe&&b[2]===0&&b[3]===0)||(b[0]===0&&b[1]===0&&b[2]===0xfe&&b[3]===0xff))fail('UTF-32 files are unsupported. Export the original as UTF-8 or UTF-16.')
 const marked=b[0]===255&&b[1]===254?'utf-16le':b[0]===254&&b[1]===255?'utf-16be':b[0]===239&&b[1]===187&&b[2]===191?'utf-8':null
 const code=o.encoding==='auto'?(marked||'utf-8'):o.encoding
 if(marked&&marked!==code)fail('The file begins with a '+marked.toUpperCase()+' byte order mark. Select that encoding or the first option.')
 let text
 try{text=new TextDecoder(code,{fatal:true}).decode(b)}catch{fail('This file could not be decoded as '+code.toUpperCase()+'. Choose its original encoding and try again.')}
 if(!text||/[\0-\x08\x0e-\x1a\x1c-\x1f]/.test(text))fail('This does not look like plain text. Check the encoding or export a plain text file first.')
 return {text,name:nameOf(f)+'-utf8.txt',bom:!!o.bom,note:'Read as '+code.toUpperCase()+' and converted to UTF-8'+(o.bom?' with a byte order mark.':'.')+' Check the preview before saving.'}
}
if(id==='checksum'){
if(!globalThis.crypto?.subtle)fail('Open Plykit over HTTPS in a full browser to calculate checksums.')
const hash=await crypto.subtle.digest(o.algorithm,await f.arrayBuffer())
return {text:[...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')}}
if(id==='zip')return createZip(await Promise.all(files.map(async f=>[f.name,await data(f)])),'plykit-files.zip',+o.level)
if(id==='gzip'){
let compressor
try{compressor=new CompressionStream('gzip')}catch{}
if(!compressor||typeof f.stream!=='function'||typeof globalThis.ReadableStream?.prototype?.pipeThrough!=='function'){
 return asFile(gzipSync(await data(f),{mtime:0}),f.name+'.gz','application/gzip')
}
return {blob:await new Response(f.stream().pipeThrough(compressor)).blob(),name:f.name+'.gz'}}
try{
if(id==='unzip')return await unzip(f)
return {blob:await inflate(f,'gzip',96*MB),name:/\.gz$/i.test(f.name)?nameOf(f):f.name+'.out'}
}catch(e){if(e instanceof Issue)throw e;fail('Unable to unpack this archive. It may be damaged or in a different format. Try a freshly exported copy.')}
}
export function pageList(str,max){
if(!str.trim())return Array.from({length:max},(_,i)=>i)
let out=[]
for(let part of str.split(',')){
let m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)
if(!m)fail('Use page numbers or ascending ranges separated by commas, such as 1, 3-5.')
let start=+m[1],end=+(m[2]||start)
if(start<1||end>max||start>end)fail('Use ascending page numbers from 1 to '+max+'. Check each range.')
for(let i=start;i<=end;i++){if(out.length>=1000)fail("Select at most 1,000 pages at a time.");out.push(i-1)}
}
return out
}
export async function pdfEdit(id,files,o){
const {PDFDocument,degrees}=await import('pdf-lib')
const out=await PDFDocument.create()
const save=async(doc,name)=>asFile(await doc.save(),name+'.pdf','application/pdf')
let total=0
for(const f of files){
if(id==='image-pdf'){
const img=f.type==='image/jpeg'?await out.embedJpg(await data(f)):await out.embedPng(await data(f))
const {width:w,height:h}=img,sz=o.paper==='fit'?[w*.75,h*.75]:w>h?[841.89,595.28]:[595.28,841.89]
let p=out.addPage(sz),scale=Math.min(sz[0]/w,sz[1]/h)
p.drawImage(img,{x:(sz[0]-w*scale)/2,y:(sz[1]-h*scale)/2,width:w*scale,height:h*scale})
continue}
let doc
try{const b=await data(f)
if(!new TextDecoder().decode(b.slice(0,1024)).includes('%PDF-')||!new TextDecoder().decode(b.slice(-2048)).includes('%%EOF'))throw Error()
doc=await PDFDocument.load(b,{throwOnInvalidObject:true,updateMetadata:false})
}catch(e){if(/encrypt/i.test(e.message))fail(f.name+' is protected. Save an unlocked copy first.');fail('Cannot read '+f.name+'. Check that it is a complete, unencrypted PDF or export a new copy.')}
const n=doc.getPageCount()
if(!n)fail(f.name+' has no pages.')
if((total+=n)>1000)fail('The PDFs exceed 1,000 pages. Work with a smaller batch.')
if(id==='rotate-pdf'){
for(let p of doc.getPages())p.setRotation(degrees((p.getRotation().angle+Number(o.angle))%360))
return save(doc,nameOf(f)+'-rotated')}
if(id==='pdf-splitter'){
if((o.pages?.trim()?o.pages.split(',',151).length:n)>150)fail('Split at most 150 files at a time. Use a smaller selection.')
const groups=o.pages?.trim()?o.pages.split(',').map(s=>{if(!s.trim())fail('Remove empty ranges between commas.');return pageList(s,n)}):doc.getPageIndices().map(i=>[i])
if(groups.length>150||groups.flat().length>500)fail('Split at most 500 pages into 150 files at a time. Use a smaller selection.')
let entries=[],size=0
for(let [i,indices] of groups.entries()){
const dst=await PDFDocument.create()
for(let p of await dst.copyPages(doc,indices))dst.addPage(p)
let a=await dst.save()
if((size+=a.length)>96*MB)fail('The split files exceed 96 MB. Select fewer pages.')
entries.push(['part-'+String(i+1).padStart(3,'0')+'.pdf',a])}
return createZip(entries,nameOf(f)+'-split.zip',0)}
let indices=id==='pdf-pages'?pageList(o.pages,n):doc.getPageIndices()
if(id==='remove-pages'){
if(!o.pages.trim())fail('Enter the pages to remove.')
const remove=new Set(pageList(o.pages,n))
indices=indices.filter(i=>!remove.has(i))
if(!indices.length)fail('This would remove every page. Leave at least one page in the PDF.')
}
for(const p of await out.copyPages(doc,indices))out.addPage(p)
}
return save(out,id==='pdf-merger'?'merged':id==='pdf-pages'?'extracted-pages':id==='remove-pages'?'remaining-pages':'images')
}
