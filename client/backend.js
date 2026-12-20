// Only called following an explicit opt-in for the current operation.
export async function withFallback(feature,files,input,o,signal,local){
 const reason=async note=>({...await local(),note})
 if(feature==='pdfMerge'&&(files.length>4||files.some(f=>f.size>524288)||files.reduce((t,f)=>t+f.size,0)>1048576))
   return reason('Processed locally. The selection exceeds the server limits.')
 if(feature==='qr'&&(!input.trim()||new TextEncoder().encode(input).length>512))
   return reason('Processed locally. Server QR generation supports up to 512 UTF-8 bytes.')
 const ctl=new AbortController()
 const cancel=()=>ctl.abort()
 if(signal.aborted)throw Error('Canceled')
 signal.addEventListener('abort',cancel,{once:true})
 const timer=setTimeout(cancel,5000)
 const opts={signal:ctl.signal,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'}
 let sent=false
 try{
  const health=await fetch('/api/health',opts)
  if(!health.ok||!(await health.json()).features?.[feature])throw Error()
  const qr=feature==='qr'
  const body=qr?input:new FormData()
  if(!qr)files.forEach((f,i)=>body.append('files',f,'part-'+i+'.pdf'))
  if(signal.aborted||ctl.signal.aborted)throw Error()
  sent=true
  const r=await fetch(qr?'/api/qr':'/api/pdf/merge',{...opts,method:'POST',body,headers:{'X-Plykit-Action':'process'}})
  if(!r.ok)throw Error()
  const note='Processed by the Cloudflare Worker.'
  if(!qr){
   const blob=await r.blob()
   if(blob.type!=='application/pdf'||!(await blob.slice(0,5).text()).startsWith('%PDF-')||!(await blob.slice(-1024).text()).includes('%%EOF'))throw Error()
   return {blob,name:'merged.pdf',note}
  }
  const {size,bits}=await r.json()
  if(!Number.isInteger(size)||size<21||size>177||typeof bits!=='string'||bits.length!==size*size||/[^01]/.test(bits))throw Error()
  const c=document.createElement('canvas'),w=Number(o.width)
  c.width=c.height=w
  const ctx=c.getContext('2d'),scale=w/(size+8),pos=i=>Math.round((i+4)*scale)
  ctx.fillStyle='white';ctx.fillRect(0,0,w,w);ctx.fillStyle='black'
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(bits[y*size+x]==='1')ctx.fillRect(pos(x),pos(y),pos(x+1)-pos(x),pos(y+1)-pos(y))
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
  c.width=c.height=1
  if(!blob)throw Error()
  return {blob,name:'plykit-qr.png',preview:true,note:note+' Scan to verify before printing.'}
 }catch{
  if(signal.aborted)throw Error('Canceled')
 }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
 return reason(sent?'Server processing failed. Your input may have reached the server. This result was generated locally.':'Server unavailable. Processed locally without uploading the input.')
}
