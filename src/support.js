export function openSupport(){
 const box=document.querySelector('#info')
 const article=box.querySelector('article')
 article.innerHTML=`<form id="support-form">
 <h2 id="support-title">Contact support</h2>
 <p>Report a problem or suggest a tool. Add your email if you’d like a reply.</p>
 <label for="support-note">Your message</label>
 <textarea id="support-note" dir="auto" required maxlength="2000" rows="5" placeholder="What happened, or what would you like to see?" aria-describedby="support-tip"></textarea>
 <label for="support-email">Email for a reply (optional)</label>
 <input type="email" id="support-email" maxlength="254" autocomplete="email" placeholder="you@example.com" aria-describedby="support-tip">
 <small id="support-tip">Your message and any email address you enter go to Plykit support. Leave out passwords, personal details and file contents.</small>
 <p role="status" aria-live="polite"></p>
 <div><button class="primary" type="submit">Send message</button><small>0 / 2000</small></div>
 </form>`
 const email=article.querySelector('#support-email')
 const form=article.firstElementChild, note=form.querySelector('textarea'),send=form.querySelector('button'),status=form.querySelector('[role=status]')
 box.setAttribute('aria-labelledby','support-title')
 box.addEventListener('close',()=>box.removeAttribute('aria-labelledby'),{once:true})
 note.oninput=()=>{form.querySelector('div small').textContent=note.value.length+' / 2000'}
 form.onsubmit=async event=>{
  event.preventDefault()
  if(send.disabled)return
  const message=note.value.trim()
  if(!message){status.textContent='Enter a message first.';note.focus();return}
  send.disabled=email.readOnly=note.readOnly=true
  send.textContent='Sending…';status.textContent=''
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000)
  try{
   const r=await fetch('/api/support',{method:'POST',headers:{'Content-Type':'application/json','X-Plykit-Action':'support'},body:JSON.stringify({message,email:email.value.trim()}),signal:controller.signal,redirect:'error',credentials:'omit'})
   if(r.status===202&&(await r.json()).ok===true){
    email.value=note.value='';note.oninput();status.textContent='Thanks! Your message was accepted for delivery.'
    send.textContent='Sent';return
   }
   if(r.status===400&&email.value){status.textContent='Check your email address or leave it blank.'}
   else status.textContent=r.status===429?'Too many messages. Please wait a minute.':'Support is unavailable. Please try again later.'
  }catch{status.textContent='Delivery could not be confirmed. Check your connection.'}
  finally{clearTimeout(timer)}
  send.disabled=email.readOnly=note.readOnly=false;send.textContent='Try again'
 }
 box.showModal()
 note.focus()
}
