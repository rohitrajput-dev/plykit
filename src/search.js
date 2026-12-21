import {catalog} from './catalog.js'
export const base='https://plykit.ashtrashastrartham.surf'
export const pathFor=t=>t?'/tools/'+t.id+'/':'/'
export function metadata(t){
 const url=base+pathFor(t),name=t?t.name:'Plykit'
 const title=t?t.name+' · Plykit':'Plykit — Free PDF, Image, Text and Developer Tools'
 const description=t?t.desc+' Use Plykit’s free '+name+' online with local processing by default. No account required.':'Explore '+catalog.length+' free browser tools to edit images, merge PDFs, extract selectable PDF text, convert files and format code. No account required.'
 const data=t?{'@type':'WebApplication',name,url,description,applicationCategory:'UtilitiesApplication',operatingSystem:'Any',isAccessibleForFree:true,offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}}:{'@type':'WebSite',name,url,description}
 return {url,title,description,json:JSON.stringify({'@context':'https://schema.org',...data})}
}
