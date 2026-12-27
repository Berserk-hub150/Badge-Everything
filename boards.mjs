import {parseDocument,DomUtils as dom} from 'htmlparser2'
import {generate} from './engine.mjs'

const requireValue=(ok,msg)=>{if(!ok)throw Error(msg)}
const maxBytes=5000000
export function publicURL(s){
 const url=new URL(s)
 requireValue(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&!/^(localhost$|127\.|0\.|10\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)/i.test(url.hostname),'Use a public HTTPS URL with no credentials')
 return url.href
}
export async function download(s){
 const response=await fetch(publicURL(s),{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(25000)})
 requireValue(response.ok,'HTTP '+response.status)
 const reader=response.body.getReader(),decoder=new TextDecoder()
 let size=0,text=''
 while(true){
  const {done,value}=await reader.read()
  if(done)return text+decoder.decode()
  size+=value.length
  if(size>maxBytes){await reader.cancel();throw Error('Limit is 5 MB')}
  text+=decoder.decode(value,{stream:true})
 }
}
function csv(text){
 const first=text.split(/\r?\n/,1)[0]
 const sep=['\t',',',';'].sort((a,b)=>first.split(b).length-first.split(a).length)[0]
 const rows=[]
 let quoted=false,cell='',row=[]
 for(let i=0;i<text.length;i++){
  const ch=text[i]
  if(ch==='"'){
   if(quoted && text[i+1]==='"'){cell+='"';i++}
   else quoted=!quoted
  }else if(!quoted && (ch===sep||ch==='\n')){
   row.push(cell.trim());cell=''
   if(ch==='\n'){rows.push(row);row=[]}
  }else cell+=ch
 }
 requireValue(!quoted,'Unclosed CSV quote')
 row.push(cell.trim());rows.push(row)
 return rows.filter(r=>r.some(Boolean))
}
function columns(rows){
 const names=rows[0]?.map((s,i)=>s.trim()||'Column '+(i+1))||[]
 requireValue(new Set(names).size===names.length,'Duplicate headers. Rename them before importing.')
 return rows.slice(1).map(row=>Object.fromEntries(names.map((n,i)=>[n,row[i]??''])))
}
function flatten(obj,prefix='',out=Object.create(null),depth=0){
 if(depth>10)return out
 for(const [k,v] of Object.entries(obj)){
  if(Array.isArray(v)||v==null)continue
  if(typeof v==='object')flatten(v,prefix+k+'.',out,depth+1)
  else out[prefix+k]=String(v)
 }
 return out
}
export function parseBoard(raw,{path='',table=1}={}){
 const text=raw.trim()
 requireValue(text && text.length<=maxBytes,'Provide data up to 5 MB')
 let rows
 if(text.startsWith('<')){
  const doc=parseDocument(text)
  const t=dom.getElementsByTagName('table',doc)[Number(table)-1]
  requireValue(t,'No such HTML table. Try a CSV export or copy the visible rows with their header.')
  const grid=dom.getElementsByTagName('tr',t).map(tr=>tr.children.filter(x=>['td','th'].includes(x.name)).map(td=>dom.textContent(td).replace(/\s+/g,' ').trim())).filter(row=>row.length>0)
  rows=columns(grid)
 }else if(/^[\[{]/.test(text)){
  let data=JSON.parse(text)
  if(path)for(const key of path.split('.')){
   requireValue(data!=null&&Object.hasOwn(data,key),'Array path not found')
   data=data[key]
  }
  if(!Array.isArray(data)&&data && typeof data==='object'){
   const arrays=Object.values(data).filter(Array.isArray)
   if(arrays.length===1)data=arrays[0]
  }
  requireValue(Array.isArray(data)&&data.every(item=>item&&typeof item==='object'&&!Array.isArray(item)),'Select a JSON array of records using its path')
  rows=data.map(o=>flatten(o))
 }else rows=columns(csv(text))
 requireValue(rows.length && rows.length<=50000,'Expected 1–50,000 rows with a header')
 return rows
}
export function findRank(rows,c){
 const norm=s=>String(s??'').trim().normalize('NFC').toLowerCase()
 requireValue(norm(c.user),'Enter your name or ID')
 const found=rows.filter(row=>Object.hasOwn(row,c.player)&&norm(row[c.player])===norm(c.user))
 requireValue(found.length===1,found.length?'Multiple matches. Use a unique ID column.':'No match. Check the user column, spelling and page.')
 if(c.method==='high'||c.method==='low'){
  const score=r=>{
   const s=String(r[c.column]??'').trim()
   requireValue(/^[+-]?\d+(\.\d+)?$/.test(s)&&Number.isFinite(Number(s)),'Scores must be plain numbers in every row')
   return Number(s)
  }
  const target=score(found[0])
  return 1+rows.filter(r=>c.method==='high'?score(r)>target:score(r)<target).length
 }
 requireValue(c.method==='rank','Select a ranking method')
 const s=String(found[0][c.column]??'').trim()
 requireValue(/^#?(\d+|\d{1,3}(,\d{3})+)$/.test(s),'Invalid place. Choose a numeric rank column.')
 const n=Number(s.replace(/[# ,]/g,''))
 requireValue(Number.isSafeInteger(n)&&n>0,'Expected a positive rank')
 return n
}
export async function boardBadge(c,raw){
 const rows=parseBoard(raw,c),rank=findRank(rows,c)
 const suffix=(c.method==='rank'?'':' · '+rows.length+' rows')+(c.snapshot?' · snapshot':'')
 requireValue(typeof c.label==='string' && c.label.trim() && c.label.length<=28,'Use a title of 1–28 characters')
 const label=c.label.trim()+suffix
 const source=publicURL(c.source||c.url)
 const data=await generate({...c,mode:'board',rank,label,source})
 return {...data,count:rows.length}
}
