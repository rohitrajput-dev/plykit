import menu from './menu.json'
import {icon,escape as esc,$,$$,get,set,toast,bytes} from './ui'
const getList=()=>menu.filter(x=>!x.script&&!x.code.includes('_'))
export const byCode=Object.fromEntries(menu.map(o=>[o.code,o]))
const key='languages'
const norm=s=>s.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'')
function defaults(){
 const saved=get(key,[])
 if(Array.isArray(saved)&&saved.length&&saved.length<=5&&saved.every(v=>Object.hasOwn(byCode,v)))return [...new Set(saved)]
 const tag=navigator.language||'en',iso=tag.split('-')[0]
 if(iso==='zh')return [/TW|HK|Hant/i.test(tag)?'chi_tra':'chi_sim']
 if(tag==='en-IN')return ['eng','hin']
 const code=getList().find(p=>p.iso===iso)?.code
 return [code||'eng']
}
export const pickerHTML=quality=>`<details class="languages"><summary>Advanced<span id="manual-status"></span></summary>
${quality}
<div class="lang-heading"><strong>OCR languages</strong><button type="button" class="secondary" id="auto-mode" aria-pressed="true">Auto-detect</button></div>
<div id="manual-heading" class="lang-heading"><strong>Manual selection</strong><small id="pack-count"></small></div>
<div class="selection-row"><div class="chosen"></div><button type="button" id="edit-langs" aria-controls="lang-panel" aria-expanded="false">${icon('Languages',17)} Choose languages</button></div>
<div id="lang-panel" hidden>
<input type="search" id="lang-search" placeholder="Search languages or scripts" aria-label="Search languages or scripts" autocomplete="off">
<div class="lang-options"></div>
<div class="lang-foot"><span>Choose up to five. Put the main language first.</span><button type="button" id="lang-done">Done</button></div></div>
<p id="pack-info"></p></details>`
export function setupPicker(el,onEdit){
 const q=s=>$(s,el),panel=q('#lang-panel'),button=q('#edit-langs'),search=q('#lang-search'),area=q('.lang-options')
 let chosen=defaults(),automatic=true
 const mode=q('#auto-mode')
 function switchMode(value){
   automatic=value
   panel.hidden=true;button.setAttribute('aria-expanded','false')
   draw();onEdit()
 }
 mode.onclick=()=>switchMode(!automatic)
 function draw(){
   q('#manual-status').textContent=automatic?'':' · '+(chosen.length?chosen.map(k=>byCode[k].name).join(', '):'Choose a language')
   mode.setAttribute('aria-pressed',String(automatic))
   mode.textContent=automatic?'✓ Auto-detect':'Use auto-detect'
   q('#manual-heading').hidden=automatic
   q('.chosen').hidden=automatic
   if(automatic){
    q('#pack-info').textContent='Detects writing scripts on each scan. Short or mixed text may need manual correction. Extra models may download from jsDelivr or GitHub. Your files stay on this device.'
    return
   }
   const codeSet=new Set(chosen)
   q('.chosen').innerHTML=chosen.map(k=>`<button type="button" data-pack="${k}" aria-label="Remove ${esc(byCode[k].name)}">${esc(byCode[k].name)}${icon('X',14)}</button>`).join('')
   q('#pack-count').textContent=chosen.length+' of 5 selected'
   const extra=chosen.map(k=>byCode[k]).filter(p=>!p.bundled)
   q('#pack-info').textContent=!chosen.length?'Choose a language to read scanned text.':(extra.length?'First use may download '+bytes(extra.reduce((sum,x)=>sum+x.size,0))+' of language data from jsDelivr or GitHub. ':'Selected packs are included. ')+'Files stay on your device. '+(chosen.some(v=>byCode[v].script)?'Script packs offer approximate recognition across related languages.':'Choose only the languages in your document for faster scans.')
   const term=norm(search.value.trim())
   let html=''
   for(const flag of [false,true]){
     const arr=menu.filter(v=>v.script===flag&&norm([v.name,v.local,v.extra,v.code,v.iso].join(' ')).includes(term))
     if(!arr.length)continue
     html+=`<div class="lang-group">${flag?'Shared scripts':'Languages and variants'}</div>`
     for(const v of arr){
       const selected=codeSet.has(v.code)
       html+=`<button type="button" data-pack="${v.code}" aria-pressed="${selected}"><span>${esc(v.name)}${v.local?' <bdi>'+esc(v.local)+'</bdi>':''}</span><small>${selected?icon('Check',17):v.bundled?'Included':bytes(v.size)}</small></button>`
     }
   }
   area.innerHTML=html||'<p>Try a writing system such as Latin, Arabic, or Cyrillic.</p>'
 }
 function toggle(show){
   panel.hidden=!show;button.setAttribute('aria-expanded',show)
   if(show){search.value='';draw();search.focus();area.scrollTop=0}
   else button.focus()
 }
 search.oninput=ev=>{ev.stopPropagation();draw();area.scrollTop=0}
 search.onkeydown=ev=>{
   if(ev.isComposing||ev.keyCode===229)return
   if(ev.key==='Escape'){ev.preventDefault();toggle(false)}
   if(ev.key==='Enter'){ev.preventDefault();area.querySelector('button')?.click()}
 }
 button.onclick=()=>{if(automatic)switchMode(false);toggle(panel.hidden)}
 q('#lang-done').onclick=()=>toggle(false)
 el.onclick=ev=>{
   const b=ev.target.closest('[data-pack]')
   if(!b||!el.contains(b))return
   const code=b.dataset.pack,inside=area.contains(b)
   if(chosen.includes(code))chosen=chosen.filter(k=>k!==code)
   else if(chosen.length<5)chosen.push(code)
   else return toast('Remove a language before adding another.')
   if(chosen.length)set(key,chosen)
   const y=area.scrollTop;draw();area.scrollTop=y
   if(inside)area.querySelector(`[data-pack="${code}"]`)?.focus({preventScroll:true})
   if(!chosen.length)toggle(true)
   onEdit()
 }
 draw()
 return {reset:()=>{el.open=false;switchMode(true)},codes:()=>{if(!automatic&&!chosen.length&&!el.hidden){el.open=true;toggle(true)}return automatic?['auto']:[...chosen]},update:mode=>{el.hidden=mode==='native';panel.hidden=true;button.setAttribute('aria-expanded','false')},close:()=>{panel.hidden=true;button.setAttribute('aria-expanded','false')}}
}
