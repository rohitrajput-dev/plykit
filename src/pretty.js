import {format as pretty} from 'prettier/standalone'
import * as babel from 'prettier/plugins/babel'
import * as estree from 'prettier/plugins/estree'
import * as html from 'prettier/plugins/html'
import * as postcss from 'prettier/plugins/postcss'
export const format=(id,input,indent)=>pretty(input,{parser:id==='js'?'babel':id,plugins:[babel,estree,html,postcss],tabWidth:indent.length,useTabs:indent==='\t'})

import {fail} from './ui'
export async function formatCode(id,input,o){
 if(!input.trim())fail('Enter some code or open a file first.')
 if(input.length>250000)fail('Format up to 250,000 characters at once. Try one section of your code.')
 try{return await format(id,input,o.indent)}catch(e){fail('Check your '+id.toUpperCase()+' syntax. '+String(e.message).split('\n')[0].slice(0,160))}
}
