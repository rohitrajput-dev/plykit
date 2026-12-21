import {faq} from './faq.js'
import {heroSnow,snowButton,paintSnow,toggleSnow} from './snow.js'
import {metadata,pathFor} from './search.js'
import {catalog,lookup,categories} from './catalog'
import {$,$$,escape,icon,badge,get,set,toast,act} from './ui'
import {sizes,variants} from './hero.js'
const page=$('#app')
const brand=`<a class="brand" href="#home" aria-label="Plykit home"><img src="/assets/logo.svg" width="38" height="40" alt="">Plykit</a>`
const title="Plykit — Your everyday toolkit", cats=Object.keys(categories)
let mode=get("theme","light")==='dark'?'dark':'light', view=get("view","grid")==='list'?'list':'grid', sort=get("sort","popular")
if(!['popular','az','za'].includes(sort))sort='popular'
const savedList=k=>{let x=get(k,[]);return Array.isArray(x)?x.filter(lookup):[]}
let favorites=savedList('favorites'), recent=savedList('recent'), query="",category="All",scope="home",cleanup=()=>{},lastY=0,prev=''
const heart=t=>{const v=favorites.includes(t.id),label=(v?'Remove from favorites':'Add to favorites');return `<button type="button" class="heart" data-star="${t.id}" aria-label="${label} · ${t.name}" title="${label}" aria-pressed="${v}">${icon('Heart',19)}</button>`}
const categoryBtn=(c,menu=false)=>`<button data-cat="${c}" ${menu?'data-menu-item':''} aria-pressed="${category===c && scope==='home'}">${icon(categories[c],18)}${c==='All'?'All tools':c}${menu?' <small>'+catalog.filter(t=>c==='All'||t.cat===c).length+'</small>':''}</button>`
import {openSupport} from './support.js'
const nav=()=>`<header><div class="wrap nav">${brand}
<nav aria-label="Navigation"><a href="#home" class="${scope==='home'?'current':''}">Home</a>
<div class="category-menu"><button id="menu" aria-label="Categories" aria-controls="catpop" aria-expanded="false"><span class="menu-icon">${icon("LayoutGrid",20)}</span><span class="menu-title">Categories</span>${icon('ChevronDown',16)}</button>
<div class="popup" id="catpop" hidden>${cats.map(c=>categoryBtn(c,true)).join('')}</div></div>
<button data-do="support" class="support-nav" aria-label="Support" title="Support" aria-haspopup="dialog">${icon("MessageCircle",19)}<span>Support</span></button></nav>
<div class="actions"><a href="#favorites" aria-label="Favorites" class="${scope==='favorites'?'current':''}">${icon('Heart',19)}<span>Favorites</span></a>
<a href="#recent" aria-label="Recent" class="${scope==='recent'?'current':''}">${icon('History',20)}<span>Recent</span></a><i></i><span id="switch"></span></div>
</div></header>`
function theme(){paintSnow();document.documentElement.dataset.theme=mode;$('#switch').innerHTML=act('theme',mode==='dark'?'Sun':'Moon',mode==='dark'?'Use light mode':'Use dark mode','theme')}
const footer=`<footer><div class="wrap">${brand}${snowButton}<button data-do="faq" aria-haspopup="dialog">FAQs</button><button data-do="support" aria-haspopup="dialog">Support</button><button data-do="privacy">Privacy</button><button data-do="help">Help &amp; shortcuts</button><a href="/licenses.txt" target="_blank" rel="noopener">Licenses</a></div></footer><dialog id="info"><div class="info-wrap">${act('close','X','Close','close')}<article></article></div></dialog>`
function showInfo(help){
$('article').innerHTML=help?`<h2>Help &amp; shortcuts</h2><p>Choose a tool from Home, or press <kbd>/</kbd> or <kbd>Ctrl K</kbd> to search. On Mac, use <kbd>⌘ K</kbd>. Press <kbd>Enter</kbd> to open the first result. Press <kbd>Esc</kbd> to clear your search.</p><p>Use the heart on any tool to save it in Favorites. Recent shows the last 12 tools you opened on this device.</p><h3>Having trouble?</h3><p>Check the allowed formats and size limit shown beside the input. If a file won't open, export a new, unlocked copy in the original app and try again. Keep the tool open until you download your result.</p><p>On a phone or tablet, tap Download. If Share appears, you can also use the device’s save options. In an in-app browser with restricted downloads, open the site in your regular browser.</p><h3>Text files</h3><p>For plain text that looks garbled, use Text Encoding Converter and select its original encoding.</p>`:`<h2>Privacy on Plykit</h2><p>Support messages, their topic and optional screenshots and reply addresses are emailed to Plykit through Cloudflare and kept in the support inbox. No email address is required. Tool processing is local by default. Only when you check the server option for a QR code or PDF merge will that input be sent to this site’s Cloudflare Worker. The Worker processes it in memory without storing the result. A failed request may still reach the server before local fallback. The host may record ordinary requests. PDF text extraction and image recognition run on your device. Image to Text may download extra language models from jsDelivr or GitHub. These services see your IP address and the requested model.</p><p>This browser stores your favorite and recent tool names, theme, snowfall setting, sort order, view and manual language preferences. You can erase them below. Tool inputs and outputs are temporary and cleared when you leave the tool.</p><button class="secondary" data-do="forget">Clear local preferences</button>`
$('#info').showModal()
}
const search=()=>`<div class="search">${icon('Search',23)}<input type="search" id="search" autocomplete="off" aria-label="Search tools" placeholder="Search for a tool..." value="${escape(query)}"><kbd>${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd>${act('clear','X','Clear search','clear')}</div>`
function home(){
return `<main class="wrap home">${scope==='home'?`<div class="hero">${heroSnow}<div class="hero-copy"><h1>Your everyday <em>toolkit.</em></h1>
<p>Convert files, edit images and extract text in your browser.</p>${search()}
<div class="details"><span>${icon('ShieldCheck',18)}Local by default</span><b></b><span>${icon('Zap',17)}Free to use</span><b></b><span>${icon('UserRoundCheck',18)}No sign-up</span></div></div>
<div class="art"><picture><source type="image/avif" srcset="${variants('avif')}" sizes="${sizes}"><img src="/assets/hero-540.webp" srcset="${variants('webp')}" sizes="${sizes}" width="810" height="540" alt="" fetchpriority="high"></picture></div></div>`:
`<div class="sub"><h1>${scope==='favorites'?'Favorites':'Recently used'}</h1>${search()}</div>`}
<div class="catalog" id="catalog"><div class="filterbar" ${scope==='home'?'':'hidden'}>${cats.map(c=>categoryBtn(c)).join('')}</div>
<div class="toolsHead"><div class="count" aria-live="polite"></div><div class="sorts">${scope==='recent'?`<button data-do="clear-recent" class="reset">Clear history</button>`:`<div class="sort">${icon('ArrowDownWideNarrow',18)}<select aria-label="Sort tools" id="sort"><option value="popular">Popular</option><option value="az">A to Z</option><option value="za">Z to A</option></select>${icon('ChevronDown',16)}</div>`}
<div class="views">${act('grid','LayoutGrid','Grid view')}${act('list','List','List view')}</div></div></div>
<section class="cards" aria-label="Tools"></section></div>${scope==='home'?faq:''}</main>`
}
function matches(){
let words=query.toLowerCase().trim().split(/[\s,–.-]+/).filter(Boolean)
let result=scope==='recent'?recent.map(lookup):catalog.filter(t=>scope==='favorites'?favorites.includes(t.id):category==='All'||t.cat===category)
result=result.filter(t=>words.every(w=>[t.name,t.desc,t.cat,t.keys,t.id].join(' ').toLowerCase().includes(w)))
if(sort!=="popular"&&scope!=='recent')result.sort((a,b)=>a.name.localeCompare(b.name)*(sort==='az'?1:-1))
return result
}
function render(){
let result=matches()
$('.search').classList.toggle('has-query',Boolean(query))
$$('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===category&&scope==='home'))
$$('.views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.do===view))
if($('#sort'))$('#sort').value=sort
if($('.reset'))$('.reset').disabled=!recent.length
$('.count').innerHTML=`<h2>${query.trim()?'Search results':scope==='home'?(category==='All'?'All tools':category):scope==='recent'?'Recent tools':'Saved tools'}</h2><span>${result.length}</span>`
let grid=$('.cards')
grid.className='cards '+view
grid.innerHTML=result.map(t=>`<div class="card"><a href="/tools/${t.id}/">${badge(t)}<div><h3>${t.name}</h3><p>${t.desc}</p></div></a>${heart(t)}</div>`).join('')
if(!result.length){
let empty=scope==='favorites'&&!favorites.length||scope==='recent'&&!recent.length
grid.innerHTML=`<div class="empty">${icon(empty?scope==='favorites'?'Heart':'History':'SearchX',36)}<h3>${empty?scope==='favorites'?'No favorites yet':'No recent tools':'No matching tools'}</h3><p>${empty?scope==='favorites'?'Use the heart on a tool to pin it here.':'Your last 12 tools will appear here.':'Try a different word or browse the full toolkit.'}</p><button data-do="browse" class="secondary">Browse all tools</button></div>`
}
}
function goHome(){if(location.hash==='#home'||!location.hash)route();else location.hash='#home'}
function closeMenu(){$('#catpop').hidden=true;$('#menu').setAttribute("aria-expanded","false")}
function route(restore=false){
const hash=location.hash.slice(1)
const t=hash.startsWith('tool/')?lookup(hash.slice(5)):['home','favorites','recent'].includes(hash)?null:lookup(location.pathname.split('/')[2])
if(t&&hash.startsWith('tool/')||!t&&location.pathname!=='/')history.replaceState(null,'',pathFor(t)+(t?'':location.hash))
const m=metadata(t)
document.querySelector('link[rel=canonical]').href=m.url
document.querySelector('script[type="application/ld+json"]').textContent=m.json
for(const k of ['title','url','description'])document.querySelector('meta[property="og:'+k+'"]').content=m[k]
document.querySelector('meta[name=description]').content=m.description
lastURL=location.href;cleanup();cleanup=()=>{}
if(scope!=='tool'&&t)lastY=scrollY
const pageName=['favorites','recent'].includes(hash)?hash:'home'
const returning=restore&&scope==='tool'&&pageName===prev
if(!t&&!returning){query='';category='All'}
if(t&&scope!=='tool')prev=scope
scope=t?'tool':pageName
document.title=t||scope==='home'?m.title:(scope==='recent'?'Recent':'Favorites')+' · Plykit'
page.innerHTML=nav()+(t?`<main class="wrap workspace"><a class="back" href="#${prev||'home'}">${icon("ChevronLeft",18)} ${prev==='recent'?'Recent':prev==='favorites'?'Favorites':'All tools'}</a>
<div class="tool-heading">${badge(t)}<div><h1>${t.name}</h1><p>${t.desc}</p></div>${heart(t)}</div><div id="stage"></div>
<p class="safe">${icon('ShieldCheck',18)}Processing stays on your device unless you choose a server option.</p></main>`:home())+footer
theme()
if(t){
recent=[t.id,...recent.filter(id=>id!==t.id)].slice(0,12);set("recent",recent)
const stage=$('#stage')
stage.setAttribute('role','status')
stage.textContent='Loading tool…'
Promise.all([import('./tools'),t.id==='image-text'?import('./languages'):null]).then(([{workspace},languages])=>{
 if(!stage.isConnected)return
 stage.removeAttribute('role')
 stage.textContent=''
 cleanup=workspace(t,stage,languages)
}).catch(()=>{
 if(stage.isConnected)stage.innerHTML='Could not load this tool. Check your connection and <a href="'+pathFor(t)+'">reload this page</a>.'
})
scrollTo(0,0)
}else{
render();$('#search').oninput=e=>{query=e.target.value;render()}
$('#search').onkeydown=e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==='Escape'){e.preventDefault();e.target.value=query='';render()}if(e.key==='Enter')$('.card a')?.click()}
if($('#sort'))$('#sort').onchange=e=>{sort=e.target.value;set('sort',sort);render()}
scrollTo(0,returning?lastY:0)
}
}
document.addEventListener('click',e=>{
let btn=e.target.closest?.('a,button')
if(!e.target.closest?.('.category-menu'))closeMenu()
if(e.target===$('#info'))$('#info').close()
if(!btn)return
if(btn.matches('.card a')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
 e.preventDefault();history.pushState(null,'',btn.href);route();return
}
let {star,cat,do:action}=btn.dataset
if(btn.id==='menu'){$('#catpop').hidden=!$('#catpop').hidden;btn.setAttribute('aria-expanded',!$('#catpop').hidden);return}
if(cat){
if(scope!=='home'){history.pushState(null,'','/#home');route()}
category=cat;query=$('#search').value='';render();closeMenu()
if(btn.hasAttribute('data-menu-item'))$('#catalog').scrollIntoView({block:"start"})
return
}
if(star){let added=!favorites.includes(star)
favorites=added?[star,...favorites]:favorites.filter(id=>id!==star)
set("favorites",favorites)
if(scope==='favorites')render();else btn.outerHTML=heart(lookup(star))
toast(added?'Saved to Favorites':'Removed from Favorites')
return}
if(btn.getAttribute("href")==="#home"&&!btn.classList.contains('back')&&scope!=='home'){prev='';query='';category='All'}
if(btn.getAttribute("href")==="#home"&&scope==='home'){e.preventDefault();goHome();return}
if(action==='theme'){mode=mode==='dark'?'light':'dark';set('theme',mode);theme()}
if(action==='clear'){$('#search').value=query='';render();$('#search').focus()}
if(action==='grid'||action==='list'){view=action;set('view',view);render()}
if(action==='clear-recent'){recent=[];set('recent',recent);render()}
if(action==='browse')goHome()
if(action==='faq'){$('article').innerHTML=faq;$('#info').showModal();$('#info').scrollTop=0}
if(action==='snow')toggleSnow()
if(action==='support')openSupport()
if(action==='privacy'||action==='help')showInfo(action==='help')
if(action==='close')$('#info').close()
if(action==='forget'){
favorites=[];recent=[];view='grid';sort='popular';mode='light'
for(let k of ['favorites','recent','view','sort','theme','languages','snow'])try{localStorage.removeItem('plykit.'+k)}catch{}
$('#info').close();paintSnow(true);theme();if(scope!=='tool')render();else $('.heart').outerHTML=heart(lookup(location.pathname.split('/')[2]))
window.caches?.delete('plykit-languages-4.1.0').catch(()=>{});toast('Local preferences cleared')
}
})
document.addEventListener('keydown',e=>{
if(e.isComposing||e.keyCode===229)return
if(e.key==='Escape'&&!$('#catpop').hidden){closeMenu();$('#menu').focus()}
if($('dialog[open]')||!$('#search')||e.target.closest?.('input,select,textarea'))return
if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){e.preventDefault();$('#search').focus();$('#search').select()}
})
history.scrollRestoration="manual"
let lastURL=''
function restoreRoute(){if(location.href!==lastURL)route(true)}
window.addEventListener('popstate',restoreRoute)
window.addEventListener('hashchange',restoreRoute)
route()

