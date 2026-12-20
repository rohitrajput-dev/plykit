import {archive,pdfEdit} from './files'
import {convert} from './logic'
import {Issue} from './ui'
self.onmessage=async({data:{type,id,files,input,o}})=>{
try{
const result=JOB_TYPE==='archive'?await archive(id,files,o):JOB_TYPE==='pdf'?await pdfEdit(id,files,o):JOB_TYPE==='code'?{text:await (await import('./pretty')).formatCode(id,input,o)}:{text:await convert(id,input,o)}
self.postMessage({result})
}catch(e){
self.postMessage({error:e instanceof Issue?e.message:type==='pdf'?'Could not process this document. Try exporting a smaller, unlocked PDF.':'Unable to process this input. Check its format and size, then try again.'})
}
}
