import {faq} from './faq.js'
import fs from 'node:fs'
import {catalog} from './catalog.js'
import {base,pathFor,metadata} from './search.js'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
import {sizes,variants} from './hero.js'
const assets='../dist/assets/'
for(const name of fs.readdirSync('.').filter(n=>/^hero-\d+\.(webp|avif)$/.test(n)))fs.copyFileSync(name,assets+name)
const css=fs.readFileSync(assets+'site.css','utf8').replaceAll('url(fonts/','url(/assets/fonts/').replaceAll('url(sans.woff2)','url(/assets/sans.woff2)')+'.art picture{display:contents}'
const main=fs.readFileSync(assets+'app.js','utf8')
const hints=Array.from(main.matchAll(/(?:from|import)"\.\/(part-[\w-]+\.js)"/g),m=>'<link rel="modulepreload" href="/assets/'+m[1]+'">').join('\n')
const pages=[null,...catalog]
const links=items=>items.map(i=>'<li><a href="'+pathFor(i)+'">'+esc(i.name)+'</a></li>').join('')
for(const t of pages){
 const {url,title,description,json}=metadata(t)
 const dir='../dist'+pathFor(t)
 fs.mkdirSync(dir,{recursive:true})
 const intro=t?'<a href="/">All tools</a><h1>'+esc(t.name)+'</h1><p>'+esc(t.desc)+'</p><h2>Related tools</h2><ul>'+links(catalog.filter(i=>i!==t&&i.cat===t.cat).slice(0,4))+'</ul>':'<h1>Plykit</h1><p>'+description+'</p><ul>'+links(catalog)+'</ul>'+faq
 fs.writeFileSync(dir+'index.html',`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#7344ed">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta property="og:image" content="${base}/assets/kit.webp">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${json}</script>
<link rel="icon" href="/assets/logo.svg" type="image/svg+xml">
<link rel="preload" href="/assets/sans.woff2" as="font" type="font/woff2" crossorigin>
${hints}
${t?'':`<link rel="preload" as="image" type="image/avif" imagesrcset="${variants('avif')}" imagesizes="${sizes}" fetchpriority="high">`}
<style>${css}</style>
<script type="module" src="/assets/app.js"></script>
</head><body><div id="app"><main class="wrap workspace">${intro}<noscript>Enable JavaScript to run the tools.</noscript></main></div>
<div id="toast" role="status"></div></body></html>`)
}
fs.writeFileSync('../dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(t=>'<url><loc>'+base+pathFor(t)+'</loc></url>').join('\n')+'\n</urlset>')
fs.writeFileSync('../dist/robots.txt','User-agent: *\nDisallow: /api/\n\nSitemap: '+base+'/sitemap.xml\n')
