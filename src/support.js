import {icon} from './ui.js'
import {lookup} from './catalog.js'

async function prepare(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error()
 const url=URL.createObjectURL(file)
 try{
  const img=new Image()
  await new Promise((ok,fail)=>{img.onload=ok;img.onerror=fail;img.src=url})
  const canvas=document.createElement('canvas')
  const w=img.naturalWidth,h=img.naturalHeight
  if(!w||!h||w*h>24000000)throw Error()
  for(const edge of [1920,1440,1024]){
   const scale=Math.min(1,edge/Math.max(w,h))
   canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(img,0,0,canvas.width,canvas.height)
   const result=canvas.toDataURL('image/jpeg',.88)
   if(result.startsWith('data:image/jpeg;base64,')&&result.length<1398100)return result
  }
  throw Error()
 }finally{URL.revokeObjectURL(url)}
}
export function openSupport(){
 const tool=lookup(location.pathname.split('/')[2])
 const box=document.querySelector('#info')
 const article=box.querySelector('article')
 article.innerHTML=`<form id="support-form">
 <h2 id="support-title">Contact support</h2>
 <span id="support-tag"></span>
 <p>Report a problem or suggest a tool. Add your email if you’d like a reply.</p>
 <label for="support-note">Your message</label>
 <textarea id="support-note" dir="auto" required maxlength="2000" rows="5" placeholder="What happened, or what would you like to see?" aria-describedby="support-tip"></textarea>
 <label for="support-email">Email for a reply (optional)</label>
 <input type="email" id="support-email" maxlength="254" autocomplete="email" placeholder="you@example.com" aria-describedby="support-tip">
 <label for="support-shot">Screenshot (optional)</label>
 <input id="support-shot" type="file" accept="image/png,image/jpeg,image/webp" aria-describedby="shot-tip">
 <small id="shot-tip">PNG, JPEG or WebP · up to 10 MB and 24 MP</small>
 <section hidden id="shot-preview"><img alt="Screenshot to be sent"><button type="button" class="secondary">Remove screenshot</button></section>
 <small id="support-tip">Plykit receives your message, topic and any email or screenshot you include. Hide sensitive details before sending.</small>
 <p role="status" aria-live="polite"></p>
 <div><button class="primary" type="submit">${icon("Send",17)} Send message</button><small>0 / 2000</small></div>
 </form>`
 const email=article.querySelector('#support-email')
 const form=article.firstElementChild, note=form.querySelector('textarea'),send=form.querySelector('[type=submit]'),status=form.querySelector('[role=status]')
 article.querySelector('#support-tag').textContent=tool?.name||'General'
 const shot=form.querySelector('#support-shot'),preview=form.querySelector('#shot-preview'),remove=preview.querySelector('button'),image=preview.querySelector('img')
 let screenshot,preparing=false,submitting=false
 function clearShot(){
  screenshot=undefined;shot.value='';image.removeAttribute('src');preview.hidden=true
 }
 remove.onclick=()=>{clearShot();status.textContent='';shot.focus()}
 shot.onchange=async()=>{
  if(preparing||submitting)return
  const file=shot.files[0]
  clearShot()
  if(!file)return
  preparing=shot.disabled=send.disabled=true
  preview.setAttribute('aria-busy','true')
  status.textContent='Preparing screenshot…'
  try{
   const url=await prepare(file)
   if(!box.open||!form.isConnected)return
   await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>finish(false),15000)
    function finish(ok){
     clearTimeout(timer);image.onload=image.onerror=null
     if(ok)resolve();else reject(Error('Preview failed'))
    }
    image.onload=()=>finish(image.naturalWidth>0)
    image.onerror=()=>finish(false)
    image.src=url
   })
   if(image.decode)await image.decode()
   if(!box.open||!form.isConnected)return
   screenshot=url.split(',')[1];preview.hidden=false
   status.textContent='Screenshot ready · '+Math.ceil(screenshot.length*0.75/1024)+' KB'
  }catch{clearShot();status.textContent='Screenshot not attached. Choose a readable PNG, JPEG or WebP under the limits, or send without it.'}
  finally{preparing=false;preview.removeAttribute('aria-busy');shot.disabled=send.disabled=submitting}
 }
 box.addEventListener('close',clearShot,{once:true})
 box.setAttribute('aria-labelledby','support-title')
 box.addEventListener('close',()=>box.removeAttribute('aria-labelledby'),{once:true})
 note.oninput=()=>{form.querySelector('div small').textContent=note.value.length+' / 2000'}
 form.onsubmit=async event=>{
  event.preventDefault()
  if(preparing||submitting||send.disabled)return
  const message=note.value.trim()
  if(!message){status.textContent='Enter a message first.';note.focus();return}
  submitting=shot.disabled=remove.disabled=send.disabled=email.readOnly=note.readOnly=true
  send.innerHTML=icon('LoaderCircle',18)+' Sending…';send.classList.add('sending');status.textContent=''
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000)
  try{
   const r=await fetch('/api/support',{method:'POST',headers:{'Content-Type':'application/json','X-Plykit-Action':'support'},body:JSON.stringify({message,email:email.value.trim(),tool:tool?.id,screenshot}),signal:controller.signal,redirect:'error',credentials:'omit'})
   if(r.status===202&&(await r.json()).ok===true){
    const canReply=!!email.value.trim()
    clearShot();email.value=note.value=''
    if(!form.isConnected||!box.open)return
    article.innerHTML=`<section class="support-success">
     <span class="support-check" aria-hidden="true">${icon("Check",36)}</span>
     <h2 id="support-title" tabindex="-1" aria-describedby="support-confirm">Thank you!</h2>
     <p id="support-confirm" role="status">Your message was sent to Plykit support.${canReply?' We’ll use your email if we need to follow up.':''}</p>
     <button class="primary" type="button" data-do="close">Done</button>
    </section>`
    box.scrollTop=0
    article.querySelector('h2').focus({preventScroll:true})
    return
   }
   if(r.status===413||r.status===422)status.textContent='Please remove the screenshot or choose a smaller image.'
   else if(r.status===400&&email.value){status.textContent='Check your email address or leave it blank.'}
   else status.textContent=r.status===429?'Too many messages. Please wait a minute.':'Support is unavailable. Please try again later.'
  }catch{status.textContent='Delivery could not be confirmed. Check your connection.'}
  finally{clearTimeout(timer)}
  submitting=shot.disabled=remove.disabled=send.disabled=email.readOnly=note.readOnly=false;send.classList.remove('sending');send.innerHTML=icon('RotateCw',17)+' Try again'
 }
 box.showModal()
 note.focus()
}
