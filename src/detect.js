import packs from './packs.json'
import {gunzipSync} from 'fflate'
let detector
function pgm(data,w,h){
 const header=new TextEncoder().encode('P5\n'+w+' '+h+'\n255\n')
 const buffer=new Uint8Array(header.length+w*h)
 buffer.set(header);buffer.set(data,header.length)
 return buffer
}
function rotate(data,w,h,turn){
 const rotated=new Uint8Array(data.length)
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)
  rotated[turn===2?data.length-1-i:turn===1?(w-1-x)*h+y:x*h+h-1-y]=data[i]
 return rotated
}
export async function detect(core,input,dpi){
 if(!detector){
  const res=await fetch(new URL('osd.bin',self.location.href))
  if(!res.ok)throw Error()
  core.FS.writeFile('/osd.traineddata',gunzipSync(new Uint8Array(await res.arrayBuffer())))
  const d=new core.TessBaseAPI()
  if(d.Init(null,'osd',0)!==0)throw Error()
  core.FS.unlink('/osd.traineddata');detector=d
 }
 function probe(bytes,min){
  core.FS.writeFile('/input',bytes)
  if(detector.SetImageFile(1,0)!==0)throw Error()
  core.FS.unlink('/input')
  detector.SetSourceResolution(dpi)
  detector.SetVariable('min_characters_to_try',String(min))
  const r=new core.OSResults()
  try{
   if(!detector.DetectOS(r))return {}
   const b=r.best_result
   return {name:r.unicharset.get_script_from_script_id(b.script_id),score:b.sconfidence,turn:b.oconfidence>=4?b.orientation_id:0}
  }finally{core.destroy(r);detector.Clear()}
 }
 const head=new TextDecoder().decode(input.subarray(0,60)).match(/^P5\n(\d+) (\d+)\n255\n/)
 let w=Number(head[1]),h=Number(head[2]),data=input.subarray(head[0].length)
 const main=probe(input,30)
 if(main.turn){
  data=rotate(data,w,h,main.turn)
  if(main.turn!==2)[w,h]=[h,w]
  input=pgm(data,w,h)
 }
 const scripts=new Set()
 function add(s){
  const id=({Latin:'eng',Devanagari:'hin',Han:'chi_sim',Japanese:'jpn',Hangul:'kor',Korean:'kor',Katakana:'jpn',Hiragana:'jpn',Arabic:'ara'})[s]||'script/'+s
  if(Object.hasOwn(packs,id))scripts.add(id)
 }
 add(main.name)
 // Sample separated lines across the page so a minority script can participate.
 const lines=[]
 let start=-1,run=0,headline=false
 for(let y=0;y<=h;y++){
  let count=0,longest=0
  run=0
  if(y<h)for(let x=0;x<w;x++){
   if(data[y*w+x]<155){count++;longest=Math.max(longest,++run)}else run=0
  }
  if(count>Math.max(2,w*.002)){
   if(start<0)start=y
   if(longest>75)headline=true
  }else if(start>=0){
   if(y-start>=12&&y-start<260)lines.push([start,y])
   start=-1
  }
 }
 const n=Math.min(lines.length,5)
 if(lines.length>1||!main.name)for(let i=0;i<n;i++){
  const [a,b]=lines[n===1?0:Math.round(i*(lines.length-1)/(n-1))]
  const top=Math.max(0,a-4),end=Math.min(b+4,h)
  const slice=data.subarray(top*w,end*w)
  const sample=probe(pgm(slice,w,end-top),5)
  if(sample.score>=1.5||sample.name==='Devanagari'&&headline)add(sample.name)
 }
 if(!scripts.size||headline&&scripts.size===1&&scripts.has('eng'))scripts.add('hin')
 const codes=[...scripts].filter(k=>k!=='eng').slice(0,4)
 if(!codes.length)codes.push('script/Latin')
 codes.push('eng')
 return {input,codes,turned:!!main.turn,uncertain:!main.name||main.score<1||scripts.size>5}
}
