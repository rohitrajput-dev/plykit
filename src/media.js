import {fail,Issue,bytes} from './ui'
import {asFile,createZip,data,nameOf,MB,pageList,crc32} from './files'
export const pixelLimit=(w,h)=>{
if(!Number.isInteger(w)||!Number.isInteger(h)||Math.min(w,h)<1||Math.max(w,h)>12000||w*h>24000000)fail('Choose dimensions from 1 to 12,000 pixels per side and up to 24 megapixels total.')}
export function inspect(b){
const d=new DataView(b.buffer,b.byteOffset,b.length),n=b.length
const word=(i)=>String.fromCharCode(...b.subarray(i,i+4))
let w=0,h=0
if(n>=33&&d.getUint32(0)===0x89504e47&&d.getUint32(4)===0x0d0a1a0a){
let p=8,end=false
while(p<=n-12){
const l=d.getUint32(p),k=word(p+4)
if(l>n-p-12||crc32(b.subarray(p+4,p+8+l))!==d.getUint32(p+l+8))fail('PNG integrity check failed. Try another copy or re-export the original image.')
if(p===8&&k!=='IHDR'||k==='IHDR'&&(p!==8||l!==13)||k==='IEND'&&l!==0)fail('This PNG has an invalid header or ending. Re-export the image and try again.')
if(k==='IHDR'){w=d.getUint32(p+8);h=d.getUint32(p+12)}
if(k==='acTL')fail('Animated PNGs are unsupported. Choose a single frame instead.')
if(k==='IEND'){end=true;break}p+=l+12}
if(!end)fail("Incomplete PNG. Download the image again.")}
else if(n>24&&word(0)==='RIFF'&&word(8)==='WEBP'){
if(d.getUint32(4,true)+8>n)fail('This WebP file is incomplete. Re-export the original image.')
const kind=word(12)
if(d.getUint32(16,true)>n-20)fail('This WebP file is incomplete. Re-export the original image.')
if(kind==='VP8X'&&n>29){
if(b[20]&2)fail('Animated WebP images are unsupported. Choose a single frame instead.')
w=1+b[24]+b[25]*256+b[26]*65536;h=1+b[27]+b[28]*256+b[29]*65536}
if(kind==='VP8L'){const z=d.getUint32(21,true);w=1+(z&16383);h=1+((z>>>14)&16383)}
if(kind==='VP8 '&&n>=30){w=d.getUint16(26,true)&16383;h=d.getUint16(28,true)&16383}}
else if(n>10&&d.getUint16(0)===0xffd8){
let pos=2
while(pos<n-9&&b[pos]===255){
while(b[pos]===255)pos++
const typ=b[pos++]
if(typ===218||pos+2>=n)break
if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(typ)&&pos+7<n){w=d.getUint16(pos+5);h=d.getUint16(pos+3);break}
const len=d.getUint16(pos);if(len<2)break;pos+=len}
let end=false
for(let i=n-2;i>0;i--){if(b[i]===255&&b[i+1]===217){end=true;break}}
if(!end)fail('Incomplete JPEG. Download the entire file or choose another image.')}
if(!w||!h)fail('Cannot read the image header. Choose a valid, still JPG, PNG, or WebP file.')
pixelLimit(w,h)
}
export async function decode(file){
inspect(await data(file))
try{
if(typeof createImageBitmap==='function'){
 let img
 try{img=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{}
 if(img){
   try{pixelLimit(img.width,img.height);return img}catch(err){img.close?.();throw err}
 }
}
const src=URL.createObjectURL(file)
const domImage=new Image()
try{
 await new Promise((resolve,reject)=>{domImage.onload=resolve;domImage.onerror=reject;domImage.src=src})
 pixelLimit(domImage.naturalWidth,domImage.naturalHeight)
 domImage.close=()=>{URL.revokeObjectURL(src);domImage.removeAttribute('src')}
 return domImage
}catch(err){URL.revokeObjectURL(src);throw err}
}catch(e){if(e instanceof Issue)throw e;fail('Cannot open '+file.name+'. It may be damaged. Try exporting it as a new PNG or JPEG.')}
}
export function canvas(w,h){
pixelLimit(w,h)
const c=document.createElement('canvas')
c.width=w;c.height=h
const g=c.getContext('2d')
if(!g)fail('Your browser is low on graphics memory. Try a smaller image.')
g.imageSmoothingQuality='high'
return [c,g]
}
export async function encode(c,format,q=.9){
 const mime='image/'+format
 let b
 try{b=await new Promise((resolve,reject)=>c.toBlob(resolve,mime,q))}catch{}
 if(b?.type===mime&&b.size)return b
 if(format==='webp'){
   try{return await (await import('./webp')).exportWebP(c,q)}
   catch{fail('WebP export needs more memory or WebAssembly support. Try a smaller image or choose PNG or JPG.')}
 }
 fail('This device could not export the image. Try a smaller size, reduce PDF resolution or close other tabs.')
}
function toneMap(ctx,canvas,brightness,contrast){
 const table=Uint8ClampedArray.from({length:256},(_,v)=>(Math.min(v*brightness/100,255)-127.5)*contrast/100+127.5)
 const rows=Math.max(1,Math.floor(256000/canvas.width))
 for(let y=0;y<canvas.height;y+=rows){
   const pixels=ctx.getImageData(0,y,canvas.width,Math.min(rows,canvas.height-y))
   const data=pixels.data
   for(let i=0;i<data.length;i+=4){
     data[i]=table[data[i]];data[i+1]=table[data[i+1]];data[i+2]=table[data[i+2]]
   }
   ctx.putImageData(pixels,0,y)
 }
}
function palette(img){
let side=160,scale=Math.min(side/Math.max(img.width,img.height),1)
let [c,g]=canvas(Math.max(1,Math.round(img.width*scale)),Math.max(1,Math.round(img.height*scale)))
g.drawImage(img,0,0,c.width,c.height)
let d=g.getImageData(0,0,c.width,c.height).data,map=new Map()
c.width=c.height=1
for(let i=0;i<d.length;i+=4){
if(d[i+3]<128)continue
let r=d[i],g=d[i+1],b=d[i+2],key=(r>>4)*256+(g>>4)*16+(b>>4)
let bin=map.get(key)||[0,0,0,0];bin[0]+=r;bin[1]+=g;bin[2]+=b;bin[3]++;map.set(key,bin)}
if(!map.size)fail('No opaque colors found. Try a less transparent image.')
let colors=[...map.values()].sort((a,b)=>b[3]-a[3]).slice(0,8).map(row=>'#'+row.slice(0,3).map(v=>Math.round(v/row[3]).toString(16).padStart(2,'0')).join('').toUpperCase())
return {colors,text:colors.join('\n')}
}
export async function imageProcess(id,file,o){
let img=await decode(file),output
try{
if(id==='palette')return palette(img)
let {width:w,height:h}=img
let angle=+o.angle||0,fmt=o.format||'png'
let [c,g]=id==='image-resizer'||id==='crop'?canvas(+o.width,+o.height):angle%180?canvas(h,w):canvas(w,h)
output=c
if(id==='crop'){
if(+o.x + +o.width>w||+o.y + +o.height>h)fail('The selection extends past the edge of the image. Check its position and dimensions.')
g.drawImage(img,+o.x,+o.y,+o.width,+o.height,0,0,c.width,c.height)
}else if(id==='image-editor'){
g.save()
g.translate(c.width/2,c.height/2);g.rotate(angle*Math.PI/180);g.scale(o.mirror?-1:1,1)
const changes=+o.brightness!==100||+o.contrast!==100
let native=false
if(changes&&'filter' in g){
 try{
  g.filter=`brightness(${o.brightness}%) contrast(${o.contrast}%)`
  native=!!g.filter&&g.filter!=='none'
 }catch{}
}
g.drawImage(img,-w/2,-h/2)
g.restore()
if(changes&&!native)toneMap(g,c,+o.brightness,+o.contrast)
}else g.drawImage(img,0,0,c.width,c.height)
if(fmt==='jpeg'){
 g.globalCompositeOperation='destination-over'
 g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)
}
let blob=await encode(c,fmt,+o.quality/100||.92)
const saved=100*(1-blob.size/file.size)
return {blob,name:nameOf(file)+'-'+({'image-compressor':'compressed','image-editor':'edited','image-resizer':'resized','image-converter':'converted',crop:'cropped'}[id]||'image')+'.'+(fmt==='jpeg'?'jpg':fmt),preview:true,note:`${c.width} × ${c.height} px · ${bytes(file.size)} to ${bytes(blob.size)}`+(id==='image-compressor'?(saved>0?' · '+saved.toFixed(1)+'% smaller':' · No size savings. Try a lower quality or switch format.'):'')}
}finally{img.close?.();if(output)output.width=output.height=1}
}
// A plain baseline JPEG can be embedded without decoding a second time.
// Keep the normal rendering path for EXIF orientation, color profiles, CMYK,
// progressive scans, comments, thumbnails and other metadata.
function plainJpeg(b){
 if(b[0]!==255||b[1]!==216||b[2]!==255||b[3]!==224||b[4]!==0||b[5]!==16||
    b[6]!==74||b[7]!==70||b[8]!==73||b[9]!==70||b[10]||b[18]||b[19])return false
 let frame=false
 for(let i=20;i+4<b.length&&b[i]===255;){
  const kind=b[i+1],len=256*b[i+2]+b[i+3]
  if(len<2||i+len+2>b.length)return false
  if(kind===192){
   if(frame||len!==17||b[i+4]!==8||b[i+9]!==3)return false
   frame=true
  }else if(kind===218){
   if(!frame||len!==12||b[i+4]!==3)return false
   for(let j=i+len+2;j<b.length-1;j++)if(b[j]===255){
    const marker=b[++j]
    if(marker===217)return j===b.length-1
    if(marker!==0&&(marker<208||marker>215))return false
   }
   return false
  }else if(![196,219,221].includes(kind))return false
  i+=len+2
 }
 return false
}
export async function imagePdfs(files,signal){
let converted=[],size=0
for(const f of files){
if(signal?.aborted)fail('Canceled.')
const blob=f.type==='image/jpeg'&&plainJpeg(await data(f))?f:(await imageProcess('image-pdf',f,{format:'png'})).blob
if((size+=blob.size)>96*MB)fail('These images expand to over 96 MB. Create a smaller batch.')
converted.push(blob)}
return converted
}
export async function qr(input,o){
if(!input.trim())fail('Enter a link or text to generate your QR code.')
if(new TextEncoder().encode(input).length>1500)fail('Use up to 1,500 UTF-8 bytes. Shorter codes are easier to scan.')
const qr=(await import('qrcode')).default
const c=document.createElement('canvas')
try{await qr.toCanvas(c,input,{width:Number(o.width),margin:4,errorCorrectionLevel:'M'})}catch(err){fail('This text is too long for one QR code. Try a shorter message.')}
try{return {blob:await encode(c,'png'),name:'plykit-qr.png',preview:true,note:c.width+' × '+c.height+' px · Scan to verify before printing.'}}finally{c.width=c.height=1}
}

