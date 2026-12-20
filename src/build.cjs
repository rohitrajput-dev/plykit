process.chdir(__dirname)
const fs=require("node:fs"),path=require('node:path'),esbuild=require('esbuild')
const out='../dist/assets/'
const lucide=require('lucide')
const all=fs.readdirSync('.').filter(n=>n.endsWith('.js')).map(n=>fs.readFileSync(n,'utf8')).join('\n')
const icons=[...new Set([...all.matchAll(/["']([A-Z]\w*)["']/g)].map(m=>m[1]).filter(k=>Array.isArray(lucide[k])))]
let iconMap={}
for(let key of icons){
iconMap[key]=lucide[key].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')}
fs.writeFileSync('icons.json',JSON.stringify(iconMap))
const target=['chrome96','edge96','firefox102','safari15.4','ios15.4']
const entryPoints={app:'app.js'}
const cfg={bundle:true,entryPoints,outdir:out,target,splitting:true,chunkNames:'part-[hash]',format:'esm',minify:true,legalComments:'none',metafile:true,external:['./reader.mjs']}
let result=esbuild.buildSync(cfg)
for(const kind of ['text','pdf','archive','code']){
 const file=kind==='text'?'worker.js':'worker-'+kind+'.js'
 const job=esbuild.buildSync({entryPoints:['worker.js'],outfile:out+file,define:{JOB_TYPE:JSON.stringify(kind)},platform:'browser',target,format:'iife',bundle:true,minify:true,legalComments:'none',metafile:true})
 Object.assign(result.metafile.inputs,job.metafile.inputs)
}
fs.copyFileSync('../node_modules/@jsquash/webp/codec/enc/webp_enc.wasm',out+'webp_enc.wasm')
const built=Object.keys(result.metafile.outputs).map(f=>path.basename(f))
for(let f of fs.readdirSync(out))if(/^part-.*\.js$/.test(f)&&!built.includes(f))fs.unlinkSync(out+f)
fs.writeFileSync(out+'site.css',esbuild.transformSync(fs.readFileSync('style.css','utf8'),{loader:'css',minify:true,target}).code)
let pdfRoot='../node_modules/pdfjs-dist/'
fs.mkdirSync(out+'pdf',{recursive:true})
for(let [src,tgt] of [['pdf.min.mjs','reader.mjs'],['pdf.worker.min.mjs','reader.worker.mjs']])fs.copyFileSync(pdfRoot+'legacy/build/'+src,out+tgt)
let maps={}
for(let f of fs.readdirSync(pdfRoot+'cmaps'))if(f.endsWith('.bcmap'))maps[f.split('.')[0]]=fs.readFileSync(pdfRoot+'cmaps/'+f).toString('base64')
fs.writeFileSync(out+'maps.json',JSON.stringify(maps))
const license=['Plykit · Third-party notices\n\nThe custom folded P logo (assets/logo.svg) was made for Plykit. You may use, adapt and redistribute it without attribution. The following notices apply to third-party components only.\n']
function notices(dir,name){
for(let f of fs.readdirSync(dir)){
if(/^(licen[cs]e|copying|notice)/i.test(f)&&fs.statSync(dir+'/'+f).isFile())license.push(name+'\n'+fs.readFileSync(dir+'/'+f,'utf8'))}}
for(let dir of ['standard_fonts','wasm','cmaps','iccs']){
notices(pdfRoot+dir,'PDF.js '+dir)
if(dir!=='cmaps')for(let f of fs.readdirSync(pdfRoot+dir))if(!f.startsWith('LICENSE')&&!f.startsWith('quickjs-eval'))fs.copyFileSync(pdfRoot+dir+'/'+f,out+'pdf/'+f)}
notices('../node_modules/@jsquash/webp/codec','WebP codec')
let modules=new Set(['pdfjs-dist','@fontsource-variable/dm-sans','lucide'])
for(let input of Object.keys(result.metafile.inputs)){
const m=input.split('node_modules/').at(-1)
if(m!==input)modules.add(m.split('/').slice(0,m.startsWith('@')?2:1).join('/'))}
for(const name of modules){
let dir='../node_modules/'+name
if(!fs.existsSync(dir))dir='../node_modules/.pnpm/node_modules/'+name
if(fs.existsSync(dir))notices(dir,name);else console.log('Missing',name)}
fs.writeFileSync(out+'../licenses.txt',license.join('\n\n--------------------------\n\n'))
console.log({icons:icons.length,built,modules:[...modules]})

require('./language-build.cjs')
