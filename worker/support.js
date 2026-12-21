import {lookup} from '../src/catalog.js'
import {json,methodNotAllowed} from './lib/http.js'
import {readBodyCapped} from './lib/guards.js'

export async function support(req,env){
 if(req.method!=='POST')return methodNotAllowed('POST')
 const origin=new URL(req.url).origin
 if(req.headers.get('Origin')!==origin||req.headers.get('X-Plykit-Action')!=='support')return json({error:'origin'},403)
 if(req.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return json({error:'type'},415)
 const body=await readBodyCapped(req,1410000)
 if(!body.ok)return json({error:'size'},413)
 let data
 try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body.bytes))}catch{}
 if(data?.screenshot===undefined&&body.bytes.length>8192)return json({error:'size'},413)
 const message=typeof data?.message==='string'?data.message.trim():''
 if(!message||message.length>2000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(message)||Object.keys(data).some(k=>k!=='message'&&k!=='email'&&k!=='tool'&&k!=='screenshot'))return json({error:'message'},400)
 const email=data.email===undefined?'':data.email
 if(typeof email!=='string'||email.length>254||email&&(!/^[a-z0-9_%+'-]+(?:\.[a-z0-9_%+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(email)||email.indexOf('@')>64))return json({error:'email'},400)
 const tool=lookup(data.tool)
 if(data.tool!==undefined&&!tool)return json({error:'tool'},400)
 const tag=tool?.name||'General'
 const to=env.SUPPORT_TO?.trim()
 if(!to||!/^\S+@[^\s,;@]+$/.test(to)||!env.SUPPORT_MAIL||!env.SUPPORT_LIMIT)return json({error:'unavailable'},503)
 const ip=req.headers.get('CF-Connecting-IP')||'unknown'
 if(!(await env.SUPPORT_LIMIT.limit({key:ip})).success||!(await env.SUPPORT_LIMIT.limit({key:'all'})).success)return json({error:'limit'},429)
 try{
  let attachments
  if(data.screenshot!==undefined){
   const raw=data.screenshot
   if(typeof raw!=='string'||raw.length>1398104||!raw.startsWith('/9j/'))return json({error:'image'},422)
   let bin
   try{bin=atob(raw)}catch{return json({error:'image'},422)}
   if(bin.length<100||bin.length>1048576||!bin.endsWith('\xff\xd9'))return json({error:'image'},422)
   attachments=[{filename:'screenshot.jpg',type:'image/jpeg',disposition:'attachment',content:raw}]
  }
  const sent=await env.SUPPORT_MAIL.send({
   from:'support@plykit.ashtrashastrartham.surf',to,
   ...(email?{replyTo:email}:{}),
   ...(attachments?{attachments}:{}),
   subject:'Plykit support ['+tag+']',
   text:'Topic — '+tag+'\nA visitor sent this message through Plykit. ' + (email?'Visitor-provided reply address (unverified) — '+email:'No reply address provided.') + ' Treat any links as untrusted.\n\n'+message
  })
  if(!sent?.messageId)throw Error()
  return json({ok:true},202)
 }catch{return json({error:'delivery'},502)}
}
