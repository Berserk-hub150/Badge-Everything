import {boardBadge,download} from './boards.mjs'
import {generate,request} from './engine.mjs'
import {readFile,mkdir,writeFile,rename} from 'node:fs/promises'
const config=JSON.parse(await readFile(process.argv[2]||'badges.json','utf8'))
const cache=new Map()
function load(url){
 if(!cache.has(url))cache.set(url,request(url,process.env.GITHUB_TOKEN))
 return cache.get(url)
}
const files=new Map(), links=[]
for(const c of config){
 if(files.has(c.id))throw Error('Duplicate file name')
 let data
 if(c.mode==='board'){
   if(c.snapshot)throw Error('Snapshots cannot auto-refresh. Supply a live URL.')
   const key='board:'+c.url
   if(!cache.has(key))cache.set(key,download(c.url))
   data=await boardBadge(c,await cache.get(key))
 }else data=await generate(c,load)
 const {md,svg}=data
 files.set(c.id,svg)
 links.push(md)
 console.log(c.id,md)
}
await mkdir('badges',{recursive:true})
for(const [id,svg] of files){
 const path='badges/'+id+'.svg'
 await writeFile(path+'.tmp',svg+'\n')
 await rename(path+'.tmp',path)
}
await writeFile('snippets.md',links.join('\n\n')+'\n')
