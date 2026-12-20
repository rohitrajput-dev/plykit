import {fail,Issue} from "./ui"
import {parseTree,printParseErrorCode} from "jsonc-parser"
import Papa from "papaparse"
const utf8=new TextEncoder()
export function formatJSON(s,gap='  ',toCSV=false){
let errors=[],depth=0
const tokens=s.match(/"(?:[^"\\]|\\[\s\S])*"|[^\s":,\[\]{}]+|[^\s]/g)||[]
if(tokens.length>500000)fail('This JSON has too many elements. Try a smaller section.')
for(const token of tokens)if(token==='{'||token==='['){if(++depth>150)fail('This JSON is more than 150 levels deep. Reduce its nesting.')}else if(token==='}'||token===']')depth--
const doc=parseTree(s,errors,{disallowComments:true,allowTrailingComma:false})
if(errors.length){
let e=errors[0],lines=s.slice(0,e.offset).split(/\r\n?|\n/),reason=printParseErrorCode(e.error).replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase()
fail(`Invalid JSON at line ${lines.length}, column ${lines.at(-1).length+1} (${reason}). Check quotes, brackets, and commas.`)}
try{JSON.parse(s)}catch{fail("Invalid JSON. Check number values, quotes and escape sequences.")}
if(toCSV){
if(doc?.type!=='array'||!doc.children?.length||doc.children.some(d=>d.type!=='object'))fail('Use a nonempty JSON array of objects, with one object for each CSV row.')
const columns=new Set()
const asText=v=>{
 if(/[\uD800-\uDFFF]/u.test(v))fail('A text value contains an incomplete Unicode character. Review the source file.')
 return /^(?:[\n\r\t]|\s*[=+@\-＝＋＠－])/.test(v)?"'"+v:v
}
const data=doc.children.map((obj,i)=>{
 const row=new Map()
 for(const {children:[key,value]} of obj.children){
  const k=key.value
  if(!k.trim())fail('Row '+(i+1)+' contains an empty field name. Give each field a name.')
  if(row.has(k))fail('Row '+(i+1)+' contains the same field name twice. Rename one of the fields to avoid losing data.')
  if(['array','object'].includes(value.type))fail('CSV needs flat values. Remove nested arrays and objects first.')
  columns.add(k)
  if(columns.size*doc.children.length>500000)fail('Use up to 500,000 table cells. Check your field names and row count.')
  row.set(k,value.type==='number'?s.slice(value.offset,value.offset+value.length):value.type==='string'?asText(value.value):value.value??'')
 }
 return row
})
if(!columns.size)fail('Add at least one field to the JSON objects.')
const fields=[...columns],headers=fields.map(asText)
if(new Set(headers).size!==headers.length)fail('Some field names become identical after formula protection. Rename them and try again.')
return Papa.unparse([headers,...data.map(d=>fields.map(k=>d.get(k)??''))])
}
if(!gap)return tokens.join('')
let out='',level=0
for(let [i,v] of tokens.entries()){
let n=tokens[i+1],p=tokens[i-1],open=v==='['||v==='{',close=v===']'||v==='}'
if(close){level--;if(p!=='['&&p!=='{')out+='\n'+gap.repeat(level)}
out+=v
if(open)level++
if(v===','||open&&n!==']'&&n!=='}')out+='\n'+gap.repeat(level)
if(v===':')out+=' '
if(out.length>10000000)fail('The formatted output is over 10 MB. Use a smaller section or less indentation.')
}
return out
}
export function csvJSON(s,delim){
let {data,errors}=Papa.parse(s.replace(/^\uFEFF/,''),{delimiter:delim,skipEmptyLines:true})
if(errors.length)fail('Invalid CSV near row '+((errors[0].row??0)+1)+'. Check the delimiter and matching quotation marks.')
const headers=data.shift()||[]
if(!headers.length||!data.length)fail('Include column headers on the first row and at least one data row.')
if(headers.some(k=>!k.trim())||new Set(headers).size!==headers.length)fail("Give every column a unique, nonempty header.")
if(headers.length*data.length>500000||data.length*JSON.stringify(headers).length>5500000)fail('This table would create too much text. Try fewer rows or shorter headers.')
let bad=data.findIndex(a=>a.length!==headers.length)
if(bad>=0)fail(`Row ${bad+2} has ${data[bad].length} fields. Expected ${headers.length} to match the header. Check the delimiter or quote fields that contain it.`)
return JSON.stringify(data.map(a=>Object.fromEntries(headers.map((k,i)=>[k,a[i]]))),null,2)
}
export const unitSets={
Length:{Meters:1,Kilometers:1000,Centimeters:.01,Millimeters:.001,Inches:.0254,Feet:.3048,Yards:.9144,Miles:1609.344},
Mass:{Kilograms:1,Grams:.001,Milligrams:.000001,Pounds:.45359237,Ounces:.028349523125},
Temperature:{Celsius:1,Fahrenheit:1,Kelvin:1},
'Data size':{Bytes:1,KB:1000,MB:1e6,GB:1e9,TB:1e12,KiB:1024,MiB:1048576,GiB:1073741824,TiB:1099511627776}}
function units(s,o){
const n=Number(s)
if(!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)||!Number.isFinite(n))fail('Enter a finite number, such as 12.5.')
if(n===0&&/[1-9]/.test(s.split(/[eE]/)[0]))fail('This number is too small to represent. Use a different unit or a shorter exponent.')
let v=unitSets[o.kind],x=n*(v[o.from]/v[o.to])
if(o.kind==='Temperature'){
const c=o.from==='Fahrenheit'?(n-32)*5/9:o.from==='Kelvin'?n-273.15:n
if(n<({Celsius:-273.15,Fahrenheit:-459.67,Kelvin:0})[o.from])fail('This temperature is below absolute zero. Check the starting unit.')
x=o.to==='Fahrenheit'?c*9/5+32:o.to==='Kelvin'?c+273.15:c
if(o.from===o.to)x=n
else if(o.to==='Kelvin'&&o.from==='Fahrenheit')x=(n+459.67)/1.8
else if(o.to==='Fahrenheit'&&o.from==='Kelvin')x=n*1.8-459.67
}
if(!Number.isFinite(x)||x===0&&n!==0&&o.kind!=='Temperature')fail('The result is outside the supported numeric range.')
return Number(x.toPrecision(13))+' '+o.to
}
function uuid(){
 if(typeof crypto.randomUUID==='function')return crypto.randomUUID()
 const bytes=crypto.getRandomValues(new Uint8Array(16))
 bytes[6]=(bytes[6]&15)|64
 bytes[8]=(bytes[8]&63)|128
 return Array.from(bytes,(b,i)=>([4,6,8,10].includes(i)?'-':'')+b.toString(16).padStart(2,'0')).join('')
}
function randomIndex(n){let a=new Uint32Array(1);do{crypto.getRandomValues(a)}while(a[0]>=4294967296-4294967296%n);return a[0]%n}
function password(o){
const sets=[o.upper&&'ABCDEFGHIJKLMNOPQRSTUVWXYZ',o.lower&&'abcdefghijklmnopqrstuvwxyz',o.digits&&'0123456789',o.special&&'!@#$%^&*()-_+=?./,'].filter(Boolean)
if(!sets.length)fail("Choose at least one character type.")
let all=sets.join(''),arr=sets.map(set=>set[randomIndex(set.length)])
while(arr.length<Number(o.length))arr.push(all[randomIndex(all.length)])
for(let i=arr.length-1;i>0;i--){let j=randomIndex(i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}
return arr.join('')
}
export function convertColor(hex){
if(!/^#?(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex))fail('Enter a three- or six-digit HEX code, such as #7040ED.')
let h=hex.replace('#','')
if(h.length===3)h=[...h].map(v=>v+v).join('')
let rgb=h.match(/../g).map(x=>parseInt(x,16)),[r,g,b]=rgb.map(v=>v/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2
let hue=d===0?0:(max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d)*60
let sat=d===0?0:d/(1-Math.abs(2*l-1))
return '#'+h.toUpperCase()+'\nrgb('+rgb.join(', ')+')\nhsl('+ +( (hue+360)%360).toFixed(2)+', '+ +(sat*100).toFixed(2)+'%, '+ +(l*100).toFixed(2)+'%)'
}
export async function convert(id,input,o={}){
const s=input.trim()
if(!['password','uuid'].includes(id)&&(!input||!s&&id!=='unicode'))fail('Enter some text or open a file first.')
if(input.length>1500000)fail('Try a smaller section of text (up to 1.5 million characters).')
switch(id){
case 'clean-text':{
 let lines=input.split(/\r\n?|\n/)
 if(o.trim)lines=lines.map(l=>l.trim())
 if(o.spaces)lines=lines.map(l=>l.replace(/[ \t]+/g,' '))
 if(o.blank)lines=lines.filter(l=>l.trim())
 if(!lines.join('').trim())fail('There is no text left after cleaning.')
 return lines.join('\n')
}
case 'unicode':{
 if(input.length>30000)fail('Inspect up to 30,000 UTF-16 units at once.')
 const names={9:'TAB',10:'LINE FEED',13:'RETURN',32:'SPACE',160:'NON-BREAKING SPACE',173:'SOFT HYPHEN',8203:'ZERO WIDTH SPACE',8204:'ZERO WIDTH NON-JOINER',8205:'ZERO WIDTH JOINER',8206:'LEFT-TO-RIGHT MARK',8207:'RIGHT-TO-LEFT MARK',65279:'BYTE ORDER MARK'}
 const hex=n=>n.toString(16).toUpperCase()
 return [...input].map((c,i)=>{
 const n=c.codePointAt(0),label=names[n]||(/[\p{Cc}\p{Cf}]/u.test(c)?'CONTROL':(/\p{M}/u.test(c)?'◌'+c:c))
 return (i+1)+'\tU+'+hex(n).padStart(4,'0')+'\t'+label+'\t'+[...utf8.encode(c)].map(v=>hex(v).padStart(2,'0')).join(' ')
 }).join('\n')
}
case 'compare':{
 if(!o.second)fail('Add the second text to compare.')
 if(input.length+o.second.length>500000)fail('Use a combined total of up to 500,000 characters.')
 const {diffLines}=await import('diff')
 const parts=diffLines(input,o.second,{ignoreWhitespace:!!o.trim,timeout:5000,maxEditLength:5000})
 if(!parts)fail('There are too many differences. Try a smaller section.')
 if(!parts.some(p=>p.added||p.removed))return 'No differences found.'
 return parts.map(p=>p.value.replace(/\n$/,'').split('\n').map(l=>(p.added?'+ ':p.removed?'- ':'  ')+l).join('\n')).join('\n')
}
case 'units':return units(s,o)
case 'numbers':{
if(!/^[+-]?[0-9a-f]{1,4096}$/i.test(s)||[...s.replace(/^[+-]/,'')].some(c=>parseInt(c,16)>=+o.from))fail('Enter up to 4,096 valid digits for the selected base, without a prefix.')
let n=BigInt(({2:'0b',8:'0o',10:'',16:'0x'})[o.from]+s.replace(/^[+-]/,''))
return (s[0]==='-'?-n:n).toString(+o.to).toUpperCase()}
case 'colors':return convertColor(s)
case 'timestamp':{
if(o.mode==='date'){
if(!/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?Z?$/.test(s))fail('Use a UTC date like 2026-01-01 12:00:00.')
let d=new Date(s.replace(' ','T').replace(/Z?$/,'Z'))
if(isNaN(+d)||d.toISOString().slice(0,10)!==s.slice(0,10))fail('Check the date and time. That day or time is invalid.')
return (+d/1000)+' seconds\n'+ (+d)+' milliseconds'}
if(!/^-?\d+$/.test(s))fail('Enter a whole Unix timestamp using only digits and an optional minus sign.')
let d=new Date(Number(s)*(o.mode==='ms'?1:1000))
if(isNaN(+d))fail('Date out of range. Check whether your input is in milliseconds.')
return d.toISOString()}
case 'password':return password(o)
case 'uuid':return Array.from({length:Number(o.count)},uuid).join('\n')
case 'json-formatter':return formatJSON(input,o.indent)
case 'minify':return formatJSON(input,'')
case 'json-csv':return formatJSON(input,'',true)
case 'csv-json':return csvJSON(input,o.delimiter)
case 'url':try{return o.mode==='decode'?decodeURIComponent(input):encodeURIComponent(input)}catch{fail('Invalid encoding. Check for incomplete % escapes or invalid UTF-8.')}
break
case 'base64':try{
if(o.mode==='decode'){
const val=s.replace(/\s/g,'');if(val.length%4===1||!/^[A-Za-z0-9+/]*={0,2}$/.test(val))throw Error()
return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Uint8Array.from(atob(val),c=>c.charCodeAt(0)))}
const b=utf8.encode(input);let str='';for(let i=0;i<b.length;i+=32768)str+=String.fromCharCode(...b.subarray(i,i+32768))
return btoa(str)
}catch{fail('Invalid Base64 or non-text data. Check the string and use UTF-8 text.')}
break
case 'word-counter':{
const segmented=typeof Intl.Segmenter==='function'
let words=0,characters=0,visible=0
if(segmented){
 for(const item of new Intl.Segmenter(undefined,{granularity:'word'}).segment(input))if(item.isWordLike)words++
 for(const item of new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(input)){
   characters++
   if(!/^\s+$/u.test(item.segment))visible++
 }
}else{
 words=(s.match(/\S+/gu)||[]).length
 characters=[...input].length;visible=[...input.replace(/\s/g,'')].length
}
return `Words                 ${words.toLocaleString('en-US')}\nCharacters            ${characters.toLocaleString('en-US')}\nWithout whitespace    ${visible.toLocaleString('en-US')}\nLines                 ${input.split(/\r\n?|\n/).length.toLocaleString('en-US')}\nReading time          ~${Math.ceil(words/220)} min`}
case 'lines':{
let a=input.split(/\r\n?|\n/)
if(o.blank)a=a.filter(x=>x.trim())
if(o.unique)a=[...new Set(a)]
if(o.mode==='reverse')a.reverse()
if(o.mode==='asc'||o.mode==='desc'){const cmp=new Intl.Collator('en',{numeric:true}).compare;a.sort(cmp);if(o.mode==='desc')a.reverse()}
return a.join('\n')}
case 'case-converter':{
if(o.mode==='upper')return input.toUpperCase()
const t=input.toLowerCase()
if(o.mode==='lower')return t
return t.replace(o.mode==='sentence'?/(?:^|[.!?]\s+|[。！？।॥؟]|\n)\s*\p{L}/gu:/(?:^|[^\p{L}\p{M}\p{N}’'])\p{L}/gu,m=>m.toUpperCase())}
case 'replace':{
if(!o.find)fail('Enter the text you want to find.')
const a=input.split(o.find)
if(a.length===1)fail('No exact match found. Check spelling and capitalization.')
if(a.length*o.replacement.length>7500000)fail('Result too large. Try a shorter replacement.')
return a.join(o.replacement)}
case 'email':case 'links':{
let arr=id==='email'?Array.from(input.matchAll(/(?:^|[^\p{L}\p{M}\p{N}_.%+\-])([\p{L}\p{M}\p{N}_.%+\-]{1,64}@[\p{L}\p{M}\p{N}.\-]{1,253}\.(?:xn--[a-z0-9-]{2,59}|[\p{L}\p{M}]{2,63}))(?![\p{L}\p{M}\p{N}_\-])/giu),v=>v[1]).filter(address=>{
 const [local,domain]=address.split('@')
 return !local.startsWith('.')&&!local.endsWith('.')&&!local.includes('..')&&domain.length<=253&&domain.split('.').every(part=>part.length>0&&part.length<=63&&!part.startsWith('-')&&!part.endsWith('-'))
}):input.match(/https?:\/\/[^\s<>"'“”‘’$»「」]+/gi)?.map(v=>{
 const balance={')':0,']':0,'}':0,'）':0}
 const pairs={'(':')','[':']','{':'}','（':'）'}
 for(const c of v){
  if(pairs[c])balance[pairs[c]]++
  else if(c in balance)balance[c]--
 }
 let i=v.length
 while(i){
   let c=v[i-1]
   if(balance[c]<0)balance[c]++
   else if(!/[.,;:!?。！？，、；：،؟؛।]/u.test(c))break
   i--
 }
 return v.slice(0,i)
}).filter(v=>{try{return !!new URL(v).hostname}catch{return false}})
if(!arr?.length)fail(id==='email'?'No email addresses found. Try text containing an address like name@example.com.':'No links found. Include http:// or https:// in each web address.')
return [...new Set(arr)].join('\n')}
default:fail('This operation is unavailable. Reload the page and try again.')
}
}
