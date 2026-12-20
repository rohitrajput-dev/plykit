import icons from "./icons.json"
export const $=(selector,scope=document)=>scope.querySelector(selector)
export const $$=(selector,scope=document)=>Array.from(scope.querySelectorAll(selector))
export const icon=(key,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[key]||""}</svg>`
export const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
export const badge=t=>`<span class="badge ${t.color}">${icon(t.icon,26)}</span>`
export const get=(key,d)=>{try{return JSON.parse(localStorage.getItem('plykit.'+key))??d}catch{return d}}
export const set=(key,v)=>{try{localStorage.setItem('plykit.'+key,JSON.stringify(v))}catch{toast("Storage is unavailable. Changes will last until you reload.")}}
let timer
export const toast=msg=>{const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),2800)}
export const act=(action,ic,label,cls='')=>`<button type="button" data-do="${action}" class="${cls}" title="${label}" aria-label="${label}">${icon(ic)}</button>`
export const bytes=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB'
export class Issue extends Error{}
export const fail=m=>{throw new Issue(m)}

