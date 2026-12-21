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
const tess='../node_modules/tesseract.js-core/'
fs.copyFileSync(tess+'tesseract-core-simd-lstm.wasm.js',out+'ocr-core.js')
fs.copyFileSync(tess+'tesseract-core-lstm.wasm.js',out+'ocr-basic.js')
for(let lang of ['hin','eng']){
 fs.copyFileSync('../node_modules/@tesseract.js-data/'+lang+'/4.0.0_best_int/'+lang+'.traineddata.gz',out+lang+'.bin')
}
esbuild.buildSync({define:{LOCAL_PACKS:JSON.stringify(Object.entries(require('./packs.json')).filter(([,p])=>!p.bundled&&fs.existsSync(out+'ocr-v410/'+p.hash+'.traineddata')).map(([k])=>k))},entryPoints:['recognize.js'],outfile:out+'recognize.js',format:'iife',platform:'browser',bundle:true,minify:true,legalComments:'none',target:'es2022'})
fs.appendFileSync(out+'../licenses.txt','\n\n'+fs.readFileSync('font-licenses.txt','utf8')+'\n\nPDF.js worker modified to support replacement text in marked content.\n\nTesseract.js-core and Tesseract language data (Hindi and English)\nCopyright Tesseract OCR contributors and Tesseract.js contributors\n'+fs.readFileSync(tess+'LICENSE','utf8')+'\n\nThe @tesseract.js-data/hin and @tesseract.js-data/eng packages are distributed under the MIT license.\nCopyright Balearica and contributors.\n'+fs.readFileSync('../node_modules/fflate/LICENSE','utf8').replace(/Copyright .*\n/,''))


fs.appendFileSync(out+'../licenses.txt','\nCompact script packs for Latin, Devanagari and Cyrillic were adapted from Tesseract tessdata_fast 4.1.0 by omitting the word dictionaries. Additional models come from https://github.com/tesseract-ocr/tessdata_fast/tree/4.1.0 and use the Apache 2.0 license above.\n')

fs.copyFileSync('osd.bin',out+'osd.bin')
for(const [name,variant] of [['auto','-simd'],['auto-basic','']])fs.copyFileSync(tess+'tesseract-core'+variant+'.wasm.js',out+'ocr-'+name+'.js')
fs.appendFileSync(out+'../licenses.txt','\nOSD model from Debian tesseract-ocr-osd (tessdata_fast), © 1988–1995 Hewlett Packard Company, 2006–2022 Google Inc. Apache 2.0.\n')
