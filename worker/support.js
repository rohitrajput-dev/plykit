import {json,methodNotAllowed} from './lib/http.js'
import {readBodyCapped} from './lib/guards.js'

export async function support(req,env){
 if(req.method!=='POST')return methodNotAllowed('POST')
 const origin=new URL(req.url).origin
 if(req.headers.get('Origin')!==origin||req.headers.get('X-Plykit-Action')!=='support')return json({error:'origin'},403)
 if(req.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return json({error:'type'},415)
 const body=await readBodyCapped(req,8192)
 if(!body.ok)return json({error:'size'},413)
 let data
 try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body.bytes))}catch{}
 const message=typeof data?.message==='string'?data.message.trim():''
 if(!message||message.length>2000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(message)||Object.keys(data).some(k=>k!=='message'&&k!=='email'))return json({error:'message'},400)
 const email=data.email===undefined?'':data.email
 if(typeof email!=='string'||email.length>254||email&&(!/^[a-z0-9_%+'-]+(?:\.[a-z0-9_%+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(email)||email.indexOf('@')>64))return json({error:'email'},400)
 const to=env.SUPPORT_TO?.trim()
 if(!to||!/^\S+@[^\s,;@]+$/.test(to)||!env.SUPPORT_MAIL||!env.SUPPORT_LIMIT)return json({error:'unavailable'},503)
 const ip=req.headers.get('CF-Connecting-IP')||'unknown'
 if(!(await env.SUPPORT_LIMIT.limit({key:ip})).success||!(await env.SUPPORT_LIMIT.limit({key:'all'})).success)return json({error:'limit'},429)
 try{
  const sent=await env.SUPPORT_MAIL.send({
   from:'support@plykit.ashtrashastrartham.surf',to,
   ...(email?{replyTo:email}:{}),
   subject:'Plykit support request',
   text:'A visitor sent this message through Plykit. ' + (email?'Visitor-provided reply address (unverified) — '+email:'No reply address provided.') + ' Treat any links as untrusted.\n\n'+message
  })
  if(!sent?.messageId)throw Error()
  return json({ok:true},202)
 }catch{return json({error:'delivery'},502)}
}
