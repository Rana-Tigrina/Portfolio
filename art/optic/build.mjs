import fs from 'node:fs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dest='../../public/optic/'
const read=(path)=>fs.readFileSync(path,'utf8')
const data=(path,mime)=>'data:'+mime+';base64,'+fs.readFileSync(path).toString('base64')
const font='node_modules/@fontsource-variable/inter-tight/'
const code=(await build({entryPoints:['main.js'],bundle:true,minify:true,write:false,target:'es2021'})).outputFiles[0].text
const page=read('layout.html').replace('FONTDATA',data(font+'files/inter-tight-latin-wght-normal.woff2','font/woff2'))
 .replace('/*STYLE*/',()=>read('style.css')).replace('/*BUNDLE*/',()=>code.replace('"_OPTICS_GLB_"',()=>JSON.stringify(data('assembly.glb','model/gltf-binary'))))
const html=page+'\n<!--\n'+read('node_modules/three/LICENSE')+'\n'+read(font+'LICENSE')+'\n-->'
fs.mkdirSync(dest,{recursive:true});fs.writeFileSync(dest+'index.html',html)
if(process.argv[2])fs.writeFileSync(process.argv[2],html)
console.log('Built',html.length,'bytes')
