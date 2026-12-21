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
 <div><button class="primary" type="submit">Send message</button><small>0 / 2000</small></div>
 </form>`
 const email=article.querySelector('#support-email')
 const form=article.firstElementChild, note=form.querySelector('textarea'),send=form.querySelector('[type=submit]'),status=form.querySelector('[role=status]')
 article.querySelector('#support-tag').textContent=tool?.name||'General'
 const shot=form.querySelector('#support-shot'),preview=form.querySelector('#shot-preview'),remove=preview.querySelector('button'),image=preview.querySelector('img')
 let screenshot
 function clearShot(){
  screenshot=undefined;shot.value='';image.removeAttribute('src');preview.hidden=true
 }
 remove.onclick=()=>{clearShot();status.textContent='';shot.focus()}
 shot.onchange=async()=>{
  const file=shot.files[0]
  clearShot()
  if(!file)return
  shot.disabled=send.disabled=true;status.textContent='Preparing screenshot…'
  try{
   const url=await prepare(file)
   if(!box.open||!form.isConnected)return
   screenshot=url.split(',')[1];image.src=url;preview.hidden=false;status.textContent=''
  }catch{status.textContent='Screenshot not attached. Choose a readable PNG, JPEG or WebP under the limits, or send without it.'}
  finally{shot.disabled=send.disabled=false}
 }
 box.addEventListener('close',clearShot,{once:true})
 box.setAttribute('aria-labelledby','support-title')
 box.addEventListener('close',()=>box.removeAttribute('aria-labelledby'),{once:true})
 note.oninput=()=>{form.querySelector('div small').textContent=note.value.length+' / 2000'}
 form.onsubmit=async event=>{
  event.preventDefault()
  if(send.disabled)return
  const message=note.value.trim()
  if(!message){status.textContent='Enter a message first.';note.focus();return}
  shot.disabled=remove.disabled=send.disabled=email.readOnly=note.readOnly=true
  send.textContent='Sending…';status.textContent=''
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000)
  try{
   const r=await fetch('/api/support',{method:'POST',headers:{'Content-Type':'application/json','X-Plykit-Action':'support'},body:JSON.stringify({message,email:email.value.trim(),tool:tool?.id,screenshot}),signal:controller.signal,redirect:'error',credentials:'omit'})
   if(r.status===202&&(await r.json()).ok===true){
    clearShot();email.value=note.value='';note.oninput();status.textContent='Thanks! Your message was accepted for delivery.'
    send.textContent='Sent';return
   }
   if(r.status===413||r.status===422)status.textContent='Please remove the screenshot or choose a smaller image.'
   else if(r.status===400&&email.value){status.textContent='Check your email address or leave it blank.'}
   else status.textContent=r.status===429?'Too many messages. Please wait a minute.':'Support is unavailable. Please try again later.'
  }catch{status.textContent='Delivery could not be confirmed. Check your connection.'}
  finally{clearTimeout(timer)}
  shot.disabled=remove.disabled=send.disabled=email.readOnly=note.readOnly=false;send.textContent='Try again'
 }
 box.showModal()
 note.focus()
}
