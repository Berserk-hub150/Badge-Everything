import {readFileSync as read,writeFileSync as write} from 'node:fs'
write('studio.html',read('studio.template','utf8').replace('/*ENGINE*/',()=>read('engine.mjs','utf8').replace(/^export /gm,'')))
import {build} from 'esbuild'
const result=await build({entryPoints:['app.mjs'],bundle:true,write:false,minify:true,legalComments:'inline'})
write('index.html',read('universal.template','utf8').replace('/*APP*/',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')))
