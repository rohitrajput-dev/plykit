import webp from '@jsquash/webp/codec/enc/webp_enc.js'
import {defaultOptions} from '@jsquash/webp/meta.js'
export async function exportWebP(canvas,quality){
 const res=await fetch(new URL('webp_enc.wasm',import.meta.url))
 if(!res.ok)throw Error()
 const encoder=await webp({wasmBinary:new Uint8Array(await res.arrayBuffer())})
 const {width,height}=canvas
 const pixels=canvas.getContext('2d').getImageData(0,0,width,height)
 const packed=encoder.encode(pixels.data,width,height,{...defaultOptions,quality:Math.round(quality*100),low_memory:1})
 if(!packed?.byteLength)throw Error()
 return new Blob([packed],{type:'image/webp'})
}
