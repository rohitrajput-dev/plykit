const fs=require('fs'),esbuild=require('esbuild')
const out='../dist/assets/'
fs.appendFileSync(out+'site.css','\n'+fs.readFileSync('scriptfonts.css','utf8'))
const workerPath=out+'reader.worker.mjs'
const src=fs.readFileSync('../node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs','utf8')
const marker='type: "beginMarkedContentProps",'
if(src.split(marker).length!==2||!src.includes('function stringToPDFString(')||!src.includes('const mcid = args[1] instanceof Dict'))throw Error('Check replacement text support.')
const extra=`actualText: (() => {
 try {
  const props = args[1] instanceof Name ? resources.get("Properties")?.get(args[1].name) : args[1]
  const value = props instanceof Dict ? props.get("ActualText") : null
  if (typeof value==="string" && value.length <= 1000000) return stringToPDFString(value)
 } catch {}
})(),`
const output=esbuild.transformSync(src.replace(marker,marker+extra),{loader:'js',target:'es2022',format:'esm',minify:true,keepNames:true,legalComments:'inline'})
fs.writeFileSync(workerPath,'// Modified for Plykit to expose PDF ActualText replacements in marked content.\n'+src.slice(0,src.indexOf('*/')+2)+'\n'+output.code)
fs.appendFileSync(out+'../licenses.txt','\n\n'+fs.readFileSync('font-licenses.txt','utf8')+'\nPDF.js worker modified to support replacement text in marked content.\n')
