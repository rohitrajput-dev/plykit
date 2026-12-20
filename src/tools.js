import {$,$$,icon,escape as esc,bytes,toast,Issue,fail,act} from './ui'
import {pickerHTML,setupPicker} from './languages'
import {MB} from './files'
import {unitSets} from './logic'
import {decode,imageProcess,imagePdfs,qr} from './media'
import {withFallback} from '../client/backend.js'
const imageIds=['image-text','qr-reader','image-converter','image-compressor','image-resizer','image-editor','palette','crop','image-pdf']
const archiveIds=['encoding','zip','unzip','gzip','gunzip','checksum']
const pdfIds=['pdf-png','remove-pages','pdf-merger','pdf-splitter','pdf-pages','rotate-pdf','pdf-jpg','extract-text']
const generator=['password','uuid']
const inlineIds=['units','colors','timestamp','numbers']
const actions={'pdf-png':'Convert to PNG',encoding:'Convert to UTF-8','image-text':'Extract text','qr-reader':'Read QR code','remove-pages':'Remove pages','clean-text':'Clean text',unicode:'Inspect text',compare:'Compare texts',
'image-converter':'Convert image','pdf-merger':'Merge PDFs','image-compressor':'Compress image','json-formatter':'Format JSON','qr-code':'Generate QR code','image-resizer':'Resize image','pdf-splitter':'Split PDF','case-converter':'Convert case',zip:'Create ZIP','image-pdf':'Create PDF','pdf-jpg':'Convert to JPG','word-counter':'Count words',crop:'Crop image','image-editor':'Apply edits',unzip:'Extract files','extract-text':'Extract text','csv-json':'Convert to JSON','json-csv':'Convert to CSV',html:'Format HTML',css:'Format CSS',js:'Format JavaScript',minify:'Minify JSON',base64:'Convert text',url:'Convert text',password:'Generate password',uuid:'Generate UUIDs',palette:'Extract colors',colors:'Convert color',email:'Extract emails',links:'Extract links',replace:'Replace all',lines:'Sort lines','pdf-pages':'Extract pages','rotate-pdf':'Rotate PDF',gzip:'Compress file',gunzip:'Extract file',checksum:'Calculate checksum',numbers:'Convert number',timestamp:'Convert time',units:'Convert value'}
const samples={'clean-text':'   Good    morning!   \n\n  नमस्ते   दुनिया  ',unicode:'नमस्ते · مرحبًا · 世界 · 👩‍💻',compare:'Project notes\nReview on Tuesday\nSend update',
'json-formatter':'{"project":"Plykit","tools":["Convert","Edit"],"free":true}',
'qr-code':'https://example.com','case-converter':'Make EVERY word count. Try a different case.',
'word-counter':'A small collection of useful tools.\nWorks in your browser.',
'csv-json':'name,team,score\nMaya,Blue,18\nTheo,Green,21',
'json-csv':'[{"name":"Maya","team":"Blue","score":18},{"name":"Theo","team":"Green","score":21}]',
html:'<main><h1>Welcome</h1><p>Hello, world!</p></main>',css:'body{margin:0;color:#7040ed}h1{font-size:3rem}',
js:'function greet(name){return "Hello, " + name + "!"} \ngreet("world")',minify:'{\n  "active": true,\n  "value": 42\n}',base64:'Hello, world!',url:'green tea & coffee',email:'Contact hello@example.com or help@example.org.',links:'Start at https://example.com or visit https://example.org/help.',replace:'Hello, world! Goodbye, world!',lines:'Pear\nApple\nOrange\nApple\nBanana'}
const choices=opts=>Object.entries(opts).map(([key,value])=>`<option value="${esc(key)}">${esc(value)}</option>`).join('')
const select=(name,label,opts)=>`<label>${label}<select name="${name}">${choices(opts)}</select></label>`
const field=(name,label,placeholder='',value='')=>`<label>${label}<input type="text" dir="auto" name="${name}" placeholder="${esc(placeholder)}" value="${esc(value)}" autocomplete="off" spellcheck="false"></label>`
const num=(name,label,value,min=1,max=12000)=>`<label>${label}<input type="number" min="${min}" max="${max}" step="1" required name="${name}" value="${value}" inputmode="numeric"></label>`
const check=(name,label,yes=true)=>`<label class="tick"><input type="checkbox" name="${name}" ${yes?'checked':''}>${label}</label>`
const range=(name,label,val,min=1,max=100)=>`<label class="range">${label} <output>${val}%</output><input type="range" name="${name}" min="${min}" max="${max}" value="${val}"></label>`
const hint=text=>`<p class="hint">${text}</p>`
const jpg={jpeg:"JPG",webp:"WebP"},formats={png:"PNG",...jpg},rotate={90:"90° clockwise",180:"180°",270:"90° counterclockwise"},bases={2:"Binary",8:"Octal",10:"Decimal",16:"Hexadecimal"}
function settings(id){
const fmt=select('format','Output format',formats),pages=field('pages','Pages','All pages, e.g. 1, 3-5')
switch(id){
case 'image-converter':return select('format','Output format',{webp:'WebP',png:'PNG',jpeg:'JPG'})+range('quality','Quality',92)
case 'image-compressor':return select('format','Output format',jpg)+range('quality','Quality',75)
case 'image-editor':return select('angle','Rotation',{0:'None',...rotate})+fmt+range('brightness','Brightness',100,0,200)+range('contrast','Contrast',100,0,200)+check('mirror','Flip horizontally',false)
case 'image-resizer':return num('width','Width (px)',800)+num('height','Height (px)',600)+fmt+check('ratio','Lock aspect ratio')
case 'crop':return num('x','Left (px)',0,0)+num('y','Top (px)',0,0)+num('width','Width (px)',800)+num('height','Height (px)',600)+fmt+hint('Drag on the image or enter the crop coordinates in pixels.')
case 'image-pdf':return select('paper','Page size',{fit:'Match each image',a4:'A4'})
case 'pdf-splitter':return field('pages','Page groups','One file per page')+hint('Leave empty for one PDF per page. Enter groups like 1-3, 4-6 for two files. Results download together as a ZIP.')
case 'pdf-pages':return field('pages','Pages to keep','e.g. 1, 3-5, 8')+hint('Enter page numbers in the order you want them to appear.')
case 'encoding':return select('encoding','Original encoding',{
auto:'UTF-8 or Unicode with BOM','utf-8':'UTF-8','utf-16le':'UTF-16 LE','utf-16be':'UTF-16 BE',
'windows-1252':'Western European · Windows-1252','windows-1250':'Central European · Windows-1250','windows-1251':'Cyrillic · Windows-1251','koi8-r':'Cyrillic · KOI8-R',
'windows-1253':'Greek · Windows-1253','windows-1254':'Turkish · Windows-1254','windows-1255':'Hebrew · Windows-1255','windows-1256':'Arabic · Windows-1256','windows-1257':'Baltic · Windows-1257','windows-1258':'Vietnamese · Windows-1258','windows-874':'Thai · Windows-874',
'gb18030':'Chinese · GB18030','big5':'Traditional Chinese · Big5','shift_jis':'Japanese · Shift JIS','euc-jp':'Japanese · EUC-JP','euc-kr':'Korean · EUC-KR'})+check('bom','Add UTF-8 byte order mark',false)+hint('For older text files, choose the original encoding and check the preview. A wrong choice can produce readable but incorrect characters.')
case 'pdf-jpg':case 'pdf-png':return pages+select('scale','Resolution',{2:'144 DPI',3:'216 DPI',1:'72 DPI'})+hint('One '+(id==='pdf-png'?'PNG':'JPG')+' per page. Multiple images download together as a ZIP.')
case 'extract-text':case 'image-text':return (id==='extract-text'?pages+select('source','Text source',{auto:'Automatic',native:'Embedded only · fastest',ocr:'OCR on all pages'}):'')+select('detail','Scan quality',{fast:'Fast',detail:'Detailed · small print'})+pickerHTML()+hint(id==='extract-text'?'Automatic reads embedded text first. Choose all scan languages. With English alone, damaged Devanagari text can also trigger the included Hindi model.':'Use a clear, upright image. Choose all the languages that appear in it.')
case 'remove-pages':return field('pages','Pages to remove','e.g. 1, 3-5')+hint('The remaining pages stay in their original order.')
case 'clean-text':return check('trim','Trim each line')+check('spaces','Collapse spaces')+check('blank','Remove empty lines')
case 'unicode':return hint('Each line shows the position, Unicode code point, character, and UTF-8 bytes.')
case 'compare':return '<label class="compare-second">Second text<textarea name="second" rows="7" dir="auto" spellcheck="false" placeholder="Paste the revised text…"></textarea></label>'+check('trim','Ignore surrounding spaces',false)+hint('The result marks added lines with + and removed lines with −.')
case 'rotate-pdf':return select('angle','Rotation',rotate)
case 'zip':return select('level','Compression level',{6:'Balanced',1:'Fast',9:'Maximum'})
case 'checksum':return select('algorithm','Algorithm',{'SHA-256':'SHA-256','SHA-384':'SHA-384','SHA-512':'SHA-512'})
case 'palette':return hint('Samples up to eight common colors. Similar shades are grouped together.')
case 'pdf-merger':return check('edge','Send PDFs to this site’s Cloudflare Worker for this merge',false)+hint('Optional. Up to 4 PDFs, 512 KiB each, 1 MiB and 20 pages total. Files are processed in memory. If unavailable, processing continues locally.')
case 'qr-code':return check('edge','Send text to this site’s Cloudflare Worker for this QR code',false)+hint('Optional. Up to 512 UTF-8 bytes. Keep private links and secrets on your device. If unavailable, processing continues locally.')+select('width','Image size',{256:'256 × 256 px',512:'512 × 512 px',1024:'1,024 × 1,024 px'})
case 'case-converter':return select('mode','Text case',{upper:'UPPERCASE',lower:'lowercase',title:'Title Case',sentence:'Sentence case'})
case 'json-formatter':case 'css':case 'html':case 'js':return select('indent','Indentation',{'  ':'2 spaces','    ':'4 spaces','\t':'Tabs'})
case 'csv-json':return select('delimiter','Delimiter',{',':'Comma',';':'Semicolon','\t':'Tab','|':'Vertical bar'})+hint('The first row supplies field names. Values stay as text to preserve leading zeros.')
case 'json-csv':return hint('Use a JSON array of flat objects. Null values become empty cells. Formula-like strings get a protective apostrophe.')
case 'word-counter':return hint(typeof Intl.Segmenter==='function'?'Your browser identifies word boundaries and groups joined characters, including emoji. Reading time assumes 220 words per minute.':'Words split at whitespace. Character counts use Unicode code points. Reading time assumes 220 words per minute.')
case 'url':case 'base64':return select('mode','Action',{encode:'Encode',decode:'Decode'})
case 'password':return num('length','Length',20,8,128)+check('upper','Uppercase')+check('lower','Lowercase')+check('digits','Numbers')+check('special','Symbols')
case 'uuid':return num('count','Number of IDs',1,1,1000)
case 'replace':return field('find','Find','Case-sensitive text')+field('replacement','Replace with','Leave empty to delete')
case 'lines':return select('mode','Order',{asc:'A to Z',desc:'Z to A',reverse:'Reverse',keep:'Keep order'})+check('unique','Remove duplicates')+check('blank','Skip blank lines')
case 'units':return select('kind','Measurement',Object.fromEntries(Object.keys(unitSets).map(k=>[k,k])))+field('input','Value','e.g. 12.5','1')+select('from','From',{})+select('to','To',{})+hint('Results are rounded to 13 significant digits.')
case 'colors':return field('input','HEX code','#7040ED','#7040ED')+'<label>Pick a color<input name="picker" type="color" value="#7040ed"></label>'
case 'numbers':return field('input','Integer','e.g. 255','255')+select('from','From',bases)+select('to','To',bases)
case 'timestamp':return select('mode','Input format',{s:'Unix seconds',ms:'Unix milliseconds',date:'UTC date and time'})+field('input','Value','e.g. 1767225600',String(Math.floor(Date.now()/1000)))+'<button type="button" id="now" class="secondary">Use current time</button>'
default:return ''
}}
const txtExt={'json-formatter':'json',minify:'json','csv-json':'json','json-csv':'csv',js:'js',html:'html',css:'css'}
export function workspace(t,root){
const id=t.id,isImage=imageIds.includes(id),isArchive=archiveIds.includes(id),pdf=pdfIds.includes(id),filesOnly=isImage||isArchive||pdf,multi=['zip','image-pdf','pdf-merger'].includes(id),textInput=!filesOnly&&!generator.includes(id)&&!inlineIds.includes(id)
const limit=id==='encoding'?4:isImage?24:pdf?40:64,accept=isImage?'image/jpeg,image/png,image/webp':pdf?'.pdf,application/pdf':id==='unzip'?'.zip':id==='gunzip'?'.gz,.gzip':'',types=id==='encoding'?'Plain text':isImage?'JPG, PNG, WebP':pdf?'PDF':id==='unzip'?'ZIP':id==='gunzip'?'GZ':'Any file'
const action=actions[id],options=settings(id)
const q=s=>$(s,root)
let loading=false,files=[],urls=[],dims=null,revision=0,abort=null,busy=false,previewUrl=null
root.innerHTML=`<form id="toolform" novalidate>
<fieldset><legend class="sr">${esc(t.name)}</legend>
${filesOnly?`<input hidden type="file" id="files" accept="${accept}" ${multi?'multiple':''}>
<button type="button" id="drop"><span>${icon('Upload',28)}</span><strong>Choose ${multi?'files':'a file'} <small>or drag ${multi?'them':'it'} here</small></strong><p>${types} · up to ${limit} MB${multi?' total':''}${isImage?' · 24 MP per image':''}</p></button>
<div id="picked" hidden><div id="preview"></div><div id="file-list"></div><button class="smallbtn" id="more" type="button">${icon(multi?'Plus':'FolderOpen',16)} ${multi?'Add files':'Replace file'}</button></div>`:textInput?`<div class="input-head"><label for="input">${id==='qr-code'?'Link or text':'Input'}</label><div><button type="button" id="example">Try example</button><button id="open" type="button">${icon('FolderOpen',17)} Open file</button><input hidden type="file" id="textfile"></div></div>
<textarea dir="auto" id="input" name="input" aria-label="Input" spellcheck="false" rows="${id==='qr-code'?4:9}" placeholder="${esc(id==='qr-code'?'Paste a link or type a message…':id==='csv-json'?'Paste CSV with a header row…':['json-formatter','minify','json-csv'].includes(id)?'Paste JSON here…':'Type or paste text here…')}"></textarea>`:''}
${options?`<div class="settings settings-${id}">${options}</div>`:''}
${isImage&&['image-converter','image-compressor','image-resizer','image-editor','crop'].includes(id)?'<p class="hint" id="formatnote"></p>':''}
${pdf&&!['pdf-jpg','pdf-png','extract-text'].includes(id)?hint('Use unlocked PDFs. Page edits may remove bookmarks, forms, or digital signatures. Keep the original and review the result.'):''}
</fieldset>
<div role="alert" id="warning" hidden></div>
<div class="commands"><button class="primary" type="submit">${action}</button><button class="secondary" id="reset" type="button">Reset</button></div>
</form><section id="result" aria-live="polite" hidden></section>`
const form=q('form'),get=n=>form.elements.namedItem(n)
form.setAttribute('autocomplete','off')
for(const field of $$('textarea,input[type=text],input[type=search]',root)){
 field.setAttribute('autocorrect','off')
 field.setAttribute('autocapitalize','off')
 field.spellcheck=false
}
const ocr=id==='extract-text'||id==='image-text'
let lastJob=null
const languagePicker=ocr?setupPicker(q('.languages'),()=>{if(!loading)revision++;clear()}):null
function updateSource(){
 if(!ocr)return
 const mode=get('source')?.value||'ocr'
 languagePicker.update(mode)
 get('detail').parentNode.hidden=mode==='native'
}
function clear(){
shareFile=null
for(let u of urls)URL.revokeObjectURL(u);urls=[]
q('#result').replaceChildren();q('#result').hidden=q('#warning').hidden=true}
function idle(){busy=false;q('fieldset').disabled=false;q('.primary').disabled=false;q('.primary').textContent=action;q('#reset').textContent='Reset'}
function reset(){loading=false;lastJob=null;revision++;abort?.abort();clear();if(!busy&&previewUrl)URL.revokeObjectURL(previewUrl)}
function warn(err){clear();q('#warning').textContent=err instanceof Issue?err.message:'Unable to process this input. Check that it is complete and try a smaller file in an up-to-date browser.';q('#warning').hidden=false}
function opts(){return Object.fromEntries(new FormData(form))}
function updateUnits(){let k=get('kind').value,options=Object.keys(unitSets[k]);get('from').innerHTML=get('to').innerHTML=choices(Object.fromEntries(options.map(u=>[u,u])));get('to').selectedIndex=1}
function setNow(){
let mode=get('mode').value;get('input').value=mode==='s'?String(Math.floor(Date.now()/1000)):mode==='ms'?Date.now():new Date().toISOString().replace('T',' ').replace(/\.\d+Z$/,'');clear()}
function fmt(){
const value=get('format').value
if(get('quality'))get('quality').parentNode.hidden=value==='png'
q('#formatnote').textContent=value==='jpeg'?'JPG uses lossy compression and replaces transparent areas with white. Metadata is removed.':value==='webp'?'WebP uses lossy compression. Metadata is removed.':'PNG preserves transparency. Metadata is removed.'
}
function init(){
updateSource()
if(id==='units')updateUnits()
if(id==='numbers'){get('from').value='10';get('to').value='16'}
if(id==='zip')get('level').value='6'
if(id==='pdf-jpg'||id==='pdf-png')get('scale').value='2'
if(id==='qr-code')get('width').value='512'
if(get('format'))fmt()
$$('input[type=range]',root).forEach(el=>el.previousElementSibling.textContent=el.value+'%')
}
init()
if(id==='timestamp')q('#now').onclick=setNow
function fileList(){
q('#drop').hidden=!!files.length;q('#picked').hidden=!files.length
q('#file-list').innerHTML=files.map((f,i)=>`<div class="file"><div><strong><bdi>${esc(f.name)}</bdi></strong> <span>${bytes(f.size)}${dims?' · '+dims.w+' × '+dims.h+' px':''}</span></div>
${multi&&i>0?act('up','ChevronUp','Move up'):''}${multi&&i<files.length-1?act('down','ChevronDown','Move down'):''}${act('remove','X','Remove file')}</div>`).join('')
}
function cropRect(){
if(!dims||id!=='crop')return
let rect=q('.selection')
Object.assign(rect.style,{left:get('x').value/dims.w*100+'%',top:get('y').value/dims.h*100+'%',width:get('width').value/dims.w*100+'%',height:get('height').value/dims.h*100+'%'})}
function preview(file){
if(previewUrl)URL.revokeObjectURL(previewUrl)
previewUrl=URL.createObjectURL(file)
const box=q('#preview')
box.innerHTML=`<div class="frame${id==='crop'?' cropping':''}"><img draggable="false" alt="Original image"  src="${previewUrl}">${id==='crop'?'<i class="selection"></i>':''}</div>`
if(['image-resizer','crop'].includes(id)){get('width').value=dims.w;get('height').value=dims.h}
if(id==='crop'){
let start=null
get('x').value=get('y').value='0';cropRect()
const frame=q('.frame')
const point=e=>{const b=frame.getBoundingClientRect();return [Math.min(dims.w,Math.max(0,Math.round((e.clientX-b.x)/b.width*dims.w))),Math.min(dims.h,Math.max(0,Math.round((e.clientY-b.y)/b.height*dims.h)))]}
frame.onpointerdown=e=>{if(busy)return;e.preventDefault();if(e.isPrimary===false)return;try{frame.setPointerCapture(e.pointerId)}catch{}start=point(e)}
frame.onpointermove=e=>{if(!start||busy)return
let [x,y]=point(e),[x0,y0]=start
if(x!==x0&&y!==y0){clear();get('x').value=Math.min(x,x0);get('y').value=Math.min(y,y0);get('width').value=Math.abs(x-x0);get('height').value=Math.abs(y-y0);cropRect()}}
frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=()=>start=null
}}
async function attach(list){
if(!list.length||busy)return
const rev=++revision
clear()
loading=true
if(!multi){
 lastJob=null;files=[];dims=null
 if(previewUrl)URL.revokeObjectURL(previewUrl)
 previewUrl=null;q('#preview').replaceChildren();fileList()
}
try{
const next=multi?[...files,...list]:list
if(next.length>(multi?id==='zip'?100:30:1))fail(multi?'Choose fewer files. Limit '+(id==='zip'?100:30)+' files per batch.':'Choose one file at a time.')
let size=0
for(const f of next){
if(!f.size)fail(f.name+' is empty. Choose a file with content.')
if((size+=f.size)>limit*MB)fail(`This selection exceeds ${limit} MB. Choose smaller files or process a smaller batch.`)}
let imageDims
for(let f of list){
if(pdf&&!new TextDecoder().decode(await f.slice(0,1024).arrayBuffer()).includes('%PDF-'))fail(f.name+' is not a readable PDF. Open the original and export it as a PDF.')
if(isImage){
let img=await decode(f)
imageDims={w:img.width,h:img.height};img.close?.()}}
if(rev!==revision)return
if(isImage&&!multi){dims=imageDims;preview(next[0])}
lastJob=null;files=next;fileList()
}catch(e){if(rev===revision){
 if(files.length&&e instanceof Issue)e.message+=' No files were added. Your previous selection is still shown.'
 warn(e)
}}finally{if(rev===revision)loading=false}
}
if(filesOnly){
const input=q('#files')
q('#drop').onclick=q('#more').onclick=()=>input.click()
input.onchange=()=>{attach([...input.files]);input.value=''}
q('#file-list').onclick=e=>{
let b=e.target.closest('button')
if(!b)return
if(get('edge'))get('edge').checked=false
let idx=$$('.file',root).indexOf(b.closest('.file'))
loading=false;revision++;clear()
if(b.dataset.do==='remove'){lastJob=null;files.splice(idx,1);if(!files.length){q('#preview').innerHTML='';dims=null;if(previewUrl)URL.revokeObjectURL(previewUrl)}}
else{let n=idx+(b.dataset.do==='up'?-1:1);[files[idx],files[n]]=[files[n],files[idx]]}
fileList()}
form.ondragover=e=>{e.preventDefault();form.classList.add('over')}
form.ondragleave=()=>form.classList.remove('over')
form.ondrop=e=>{e.preventDefault();form.classList.remove('over');attach([...e.dataTransfer.files])}
}
if(textInput){
q('#example').onclick=()=>{revision++;clear();get('input').value=samples[id]
if(get('edge'))get('edge').checked=false
if(id==='compare')get('second').value='Project notes\nReview on Friday\nSend update'
if(id==='replace'){get('find').value='world';get('replacement').value='Plykit'}
if(id==='csv-json')get('delimiter').value=','
if(['base64','url'].includes(id))get('mode').value='encode'
get('input').focus()}
q('#open').onclick=()=>q('#textfile').click()
q('#textfile').onchange=async e=>{
const f=e.target.files[0];e.target.value='';if(!f)return
let rev=++revision
clear()
try{
if(!f.size||f.size>1500000)fail('Choose a nonempty UTF-8 or UTF-16 text file up to 1.5 MB.')
let data=new Uint8Array(await f.arrayBuffer())
const encoding=data[0]===255&&data[1]===254?'utf-16le':data[0]===254&&data[1]===255?'utf-16be':'utf-8'
let text=new TextDecoder(encoding,{fatal:true}).decode(data)
if(text.includes('\0'))throw Error()
if(rev===revision){if(get('edge'))get('edge').checked=false;get('input').value=text;clear()}
}catch(err){if(rev===revision)warn(new Issue((err instanceof Issue?err.message:'Cannot read this file. Save as UTF-8 or UTF-16 with a byte order mark and try again.')+(get('input').value?' The existing text is unchanged.':'')))}}
}
form.oninput=e=>{
clear()
const el=e.target,n=el.name
if(el.type!=='file'&&!loading)revision++
if(el.type==='range')el.previousElementSibling.textContent=el.value+'%'
if(n==='kind')updateUnits()
if(n==='source')updateSource()
if(n==='input'&&get('edge'))get('edge').checked=false
if(n==='format')fmt()
if(n==='mode'&&id==='timestamp'){
let el=get('input');el.value='';el.placeholder=get('mode').value==='date'?'2026-01-01 12:00:00':get('mode').value==='ms'?'1767225600000':'1767225600'
}
if(n==='picker')get('input').value=el.value.toUpperCase()
if(n==='input'&&id==='colors'&&/^#?[\da-f]{6}$/i.test(el.value))get('picker').value='#'+el.value.replace('#','')
if(id==='image-resizer'&&dims&&get('ratio').checked&&['width','height','ratio'].includes(n)){
if(n==='height')get('width').value=Math.max(1,Math.round(+el.value*dims.w/dims.h))
else get('height').value=Math.max(1,Math.round(+get('width').value*dims.h/dims.w))}
cropRect()
}
q('#reset').onclick=()=>{
reset()
if(busy){idle();return}
files=[];dims=null;form.reset();if(id==='timestamp')setNow()
if(filesOnly){fileList();q('#preview').replaceChildren()}
init()}
let shareFile
function link(blob,name,caption='Download',cls='primary'){
if(caption==='Download'&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'){
 try{
  const candidate=new File([blob],name,{type:blob.type.split(';')[0]||'application/octet-stream'})
  if(navigator.canShare({files:[candidate]}))shareFile=candidate
 }catch{}
}
const url=URL.createObjectURL(blob);urls.push(url)
return `<a class="${cls}" download="${esc(name)}" href="${url}">${icon('Download',18)}${caption}</a>`}
async function copy(text,element){
try{await navigator.clipboard.writeText(text);toast('Copied to clipboard')}
catch{if(element){element.focus();element.select();toast('Selected. Use Copy on your device.')}else toast('Copy is blocked. Select the color code below.')}}
function show(r){
const section=q('#result')
let body='',commands=''
if(r.text!==undefined){
body=`<textarea dir="auto" readonly aria-label="Result" rows="${Math.max(2,Math.min(12,r.text.split('\n',12).length+1))}" spellcheck="false"></textarea>`
if(r.colors)body='<div class="swatches">'+r.colors.map(c=>`<button style="background:${c}" data-color="${c}" title="Copy ${c}" aria-label="Copy ${c}"></button>`).join('')+'</div>'+body
commands=`<button class="primary" id="copy">${icon('Copy',17)}Copy</button>`+(id==='password'?'':link(new Blob([...(id==='json-csv'||ocr||r.bom?['\uFEFF']:[]),r.text],{type:id==='json-csv'?'text/csv;charset=utf-8':'text/plain;charset=utf-8'}),r.name||'plykit-'+id+'.'+(txtExt[id]||'txt'),'Download','secondary'))
if(r.retry)commands+='<button type="button" id="retry" class="secondary">Retry with OCR</button>'
}else if(r.items){
body=`<p>${r.items.length} files found. Only open files from sources you trust.</p><div class="entries">`+r.items.map(x=>`<div class="file"><div><strong><bdi>${esc(x.label)}</bdi></strong> <span>${bytes(x.blob.size)}</span></div>${link(x.blob,x.name,'Save','smallbtn')}</div>`).join('')+'</div>'
}else{
commands=link(r.blob,r.name)
if(r.preview)body=`<img class="output-img" alt="Output preview" src="${urls.at(-1)}">`
body+=`<p class="output-name">${esc(r.name)} · ${bytes(r.blob.size)}</p>`
}
if(shareFile)commands+=`<button type="button" id="share" class="secondary">${icon('Share',18)}Share</button>`
section.innerHTML=`<h2>${icon('CircleCheck',22)} Result</h2>${body}${r.note?hint(esc(r.note)):''}<div class="commands">${commands}</div>`
if(q('#share'))q('#share').onclick=async()=>{
 try{await navigator.share({files:[shareFile]})}
 catch(e){if(e?.name!=='AbortError')toast('Could not open the share sheet. Use Download to save this file.')}
}
if(q('#retry'))q('#retry').onclick=()=>{
  get('source').value='ocr';updateSource()
  if(form.requestSubmit)form.requestSubmit();else q('button[type=submit]').click()
}
if(q('#copy')){
if(ocr)q('#result textarea').lang=''
q('#result textarea').value=r.text;q('#copy').onclick=()=>copy(r.text,q('#result textarea'))
$$('[data-color]',root).forEach(b=>b.onclick=()=>copy(b.dataset.color))}
section.hidden=false
if(section.getBoundingClientRect().bottom>window.innerHeight-16)section.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})
}
function worker(type,files,input,o,signal){
return new Promise((resolve,reject)=>{
if(signal.aborted)return reject(new Issue('Canceled'))
const job=['html','js','css'].includes(id)?'code':type
let w
try{w=new Worker(new URL(job==='text'?'worker.js':'worker-'+job+'.js',import.meta.url))}
catch{return reject(new Issue('This browser blocked background processing. Open Plykit in a full browser over HTTPS.'))}
const end=()=>{clearTimeout(timer);w.terminate()}
const timer=setTimeout(()=>{end();reject(new Issue('Processing took over 60 seconds. Try a smaller file or fewer pages.'))},60000)
signal.addEventListener('abort',()=>{end();reject(new Issue('Canceled'))},{once:true})
w.onmessageerror=w.onerror=()=>{end();reject(new Issue('The local processing module could not start. Reload in a current browser and try again.'))}
w.onmessage=e=>{end();e.data.error?reject(new Issue(e.data.error)):resolve(e.data.result)}
try{w.postMessage({type,id,files,input,o})}
catch{end();reject(new Issue('Could not start processing this file. Try a smaller input or open Plykit in a full browser.'))}})
}
form.onsubmit=async e=>{
e.preventDefault();if(busy)return
if(loading){toast('Please wait while your file is checked.');return}
let rev=++revision
clear()
abort=new AbortController()
let signal=abort.signal
try{
if(filesOnly&&!files.length)fail('Choose '+(multi?'files':'a file')+' to get started.')
if(id==='pdf-merger'&&files.length<2)fail('Add at least two PDFs to merge. Arrange them in the order you want.')
if(!form.checkValidity()){form.reportValidity();return}
const o=opts(),input=o.input||'';delete o.input
if(ocr){
  languagePicker.close();o.codes=languagePicker.codes()
  if(o.source!=='native'&&!o.codes.length)fail('Choose at least one OCR language.')
}
if(id==='pdf-pages'&&!o.pages.trim())fail('Enter at least one page number, such as 1 or 2-4.')
busy=true;q('fieldset').disabled=true;q('.primary').disabled=true;q('.primary').textContent='Processing…';q('#reset').textContent='Cancel'
let result
const status=message=>{if(rev===revision)q('.primary').textContent=message}
if(ocr){
 const key=JSON.stringify(o),file=files[0]
 if(lastJob?.file===file&&lastJob.key===key)result=lastJob.result
 else{
   if(id==='image-text')result=await (await import('./pdftext')).imageText(file,o,signal,status)
   else result=await (await import('./readpdf')).readPDF(id,file,o,signal,status)
   if(rev===revision&&!result.temporary)lastJob={key,file,result}
 }
}
else if(id==='qr-reader')result=await (await import('./qrread')).readCode(files[0])
else if(id==='qr-code'||id==='pdf-merger'){
 const local=()=>id==='qr-code'?qr(input,o):worker('pdf',files,input,o,signal)
 get('edge').checked=false
 result=o.edge?await withFallback(id==='qr-code'?'qr':'pdfMerge',files,input,o,signal,local):await local()
}
else if(id==='image-pdf')result=await worker('pdf',await imagePdfs(files),input,o,signal)
else if(isImage)result=await imageProcess(id,files[0],o)
else if(id==='pdf-jpg'||id==='pdf-png')result=await (await import('./readpdf')).readPDF(id,files[0],o,signal,message=>{if(rev===revision)q('.primary').textContent=message})
else result=await worker(pdf?'pdf':isArchive?'archive':'text',files,input,o,signal)
if(rev===revision)show(result)
}catch(err){if(rev===revision)warn(err)}
finally{if(rev===revision)idle()}
}
return ()=>{reset();if(previewUrl)URL.revokeObjectURL(previewUrl)}
}
