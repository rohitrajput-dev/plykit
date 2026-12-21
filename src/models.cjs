const fs=require('node:fs'), crypto=require('node:crypto')
const packs=require('./packs.json')
const root='../dist/assets/ocr-v410/'
const list=(process.env.OCR_PACKS||'').trim()
async function load(code){
 if(!Object.hasOwn(packs,code))throw Error('Unknown OCR pack '+code)
 const p=packs[code]
 if(p.bundled)return
 const dest=root+p.hash+'.traineddata'
 function valid(b){return b.length===p.size&&crypto.createHash('sha256').update(b).digest('hex')===p.hash}
 if(fs.existsSync(dest)&&valid(fs.readFileSync(dest)))return
 for(const base of ['https://cdn.jsdelivr.net/gh/tesseract-ocr/tessdata_fast@4.1.0/','https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0/']){
  try{
   const res=await fetch(base+p.filename,{signal:AbortSignal.timeout(60000)})
   if(!res.ok)continue
   const b=Buffer.from(await res.arrayBuffer())
   if(!valid(b))continue
   fs.mkdirSync(root,{recursive:true});fs.writeFileSync(dest,b);return
  }catch{}
 }
 throw Error('Failed verification or download for '+code)
}
async function main(){
 process.chdir(__dirname)
 for(const n of ['ocr-core.js','ocr-basic.js'])fs.rmSync('../dist/assets/'+n,{force:true})
 const codes=list==='all'?Object.keys(packs):list.split(',').map(x=>x.trim()).filter(Boolean)
 while(codes.length)await Promise.all(codes.splice(0,4).map(load))
 require('./build.cjs')
 await import('./seo.mjs')
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
