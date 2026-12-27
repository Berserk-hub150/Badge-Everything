import {download,parseBoard,boardBadge} from './boards.mjs'
const $=id=>document.getElementById(id)
const status=s=>$('status').textContent=s
const local=()=>$('type').value==='local'
function settings(){
 const c={mode:'board'}
 for(const id of ['user','id','player','column','method','color','theme','label','source','path','table'])c[id]=$(id).value.trim()
 if(local())c.snapshot=true
 else c.url=$('url').value.trim()
 return c
}
let raw='',version=0
function reset(clear=false){
 version++
 $('save').disabled=$('copy').disabled=true
 $('image').removeAttribute('src')
 $('md').value=$('config').value=''
 if(clear){raw='';$('player').replaceChildren();$('column').replaceChildren()}
 status(raw?'Generate to update your badge.':'Read the leaderboard to load columns.')
}
document.oninput=e=>{
 const id=e.target.id
 if(id==='type'){$('live').hidden=local();$('local').hidden=!local()}
 reset(['type','url','file','raw','table','path'].includes(id))
}
$('file').onchange=async()=>{
 const file=$('file').files[0]
 if(!file)return
 if(file.size>5000000)return status('Choose a file up to 5 MB.')
 $('raw').value=await file.text()
 reset(true)
}
$('read').onclick=async()=>{
 reset(true)
 const n=version
 status('Reading source…')
 try{
  const c=settings()
  const text=local()?$('raw').value:await download(c.url)
  if(n!==version)return
  const rows=parseBoard(text,c)
  const keys=[...new Set(rows.slice(0,100).flatMap(Object.keys))]
  if(!keys.length)throw Error('No columns found')
  raw=text
  for(const id of ['player','column'])for(const k of keys)$(id).add(new Option(k,k))
  const match=re=>keys.find(k=>re.test(k))
  $('player').value=match(/(name|user|player|handle|login|team)$/i)||keys[0]
  const rank=match(/^(#|rank|place|position|pos|ranking)$/i)
  $('column').value=rank||match(/(score|points|contributions|time)$/i)||keys[1]||keys[0]
  $('method').value=rank?'rank':'high'
  status(rows.length+' rows loaded. Check both columns and the ranking direction.')
 }catch(e){if(n===version)status(e.message+'. For blocked sites, paste the table or upload an export.')}
}
$('example').onclick=async()=>{
 $('type').value='live';$('live').hidden=false;$('local').hidden=true
 Object.entries({url:'https://api.github.com/repos/expressjs/express/contributors?per_page=30',source:'https://github.com/expressjs/express/graphs/contributors',user:'tj',label:'Express contributors',id:'express',path:'',table:'1'}).forEach(([k,v])=>$(k).value=v)
 await $('read').onclick()
 if(raw)await $('go').onclick()
}
$('go').onclick=async()=>{
 reset()
 const n=version,c=settings()
 try{
  if(!raw)throw Error('Read the leaderboard first')
  if(c.snapshot&&!c.source)throw Error('Add a public leaderboard link')
  const d=await boardBadge(c,raw)
  if(n!==version)return
  $('image').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(d.svg)
  $('save').disabled=$('copy').disabled=false
  $('md').value=d.md
  $('config').value=c.snapshot?'Snapshot only. Use a public feed for refreshes.':JSON.stringify(c,null,2)
  status(c.user+' · '+d.result+' · '+d.count+' rows read')
 }catch(e){status(e.message)}
}
$('save').onclick=()=>{const a=document.createElement('a');a.download=$('id').value+'.svg';a.href=$('image').src;a.click()}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('md').value);status('Copied')}catch{$('md').select();status('Press Ctrl+C or ⌘C')}}
