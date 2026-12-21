const fs=require('node:fs')
process.chdir(__dirname)
const assets='../dist/assets/'
for(const file of fs.readdirSync(assets)){
 if(/^(?:ocr-(?:auto|auto-basic|core|basic)\.js|recognize\.js|(?:eng|hin|osd|script-(?:Latin|Devanagari|Cyrillic))\.bin)$/.test(file))fs.unlinkSync(assets+file)
}
for(const dir of ['../dist/tools/image-text',assets+'ocr-v410'])fs.rmSync(dir,{force:true,recursive:true})
require('./build.cjs')
import('./seo.mjs').catch(e=>{console.error(e.message);process.exitCode=1})
