export const modes={
 'leetcode-rank':'LeetCode · Global rank','leetcode-solved':'LeetCode · Solved',
 'leetcode-top':'LeetCode · Contest top %','leetcode-contest':'LeetCode · Contest rank',
 'leetcode-rating':'LeetCode · Contest rating','github-rank':'GitHub · Global followers',
 'github-location':'GitHub · Location followers','github-stars':'GitHub · Stars',
 'github-forks':'GitHub · Forks','codeforces':'Codeforces · Rating',
 'stackoverflow':'Stack Overflow · Reputation','manual':'Any leaderboard · Manual rank'
}
const check=(ok,message)=>{if(!ok)throw Error(message)}
const escapeXML=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export async function request(url,token){
 const headers={}
 if(token && new URL(url).origin==='https://api.github.com')headers.Authorization='Bearer '+token
 const r=await fetch(url,{headers,signal:AbortSignal.timeout(35000)})
 check(r.ok,'Provider returned HTTP '+r.status)
 return r.json()
}
export async function generate(c,get=request){
 const {mode:m,user:u,location:l,id,color='#71e6ba'}=c
 check(typeof id==='string'&&/^[a-z0-9-]{1,60}$/.test(id),'Use lowercase letters, digits or hyphens for the filename')
 check(typeof color==='string'&&/^#[a-f0-9]{6}$/i.test(color),'Invalid color')
 check(Object.hasOwn(modes,m)||m==='board','Unknown metric')
 let label=modes[m],source,value,kind='count'
 if(m==='manual'||m==='board'){
   check(typeof c.label==='string' && c.label.trim() && c.label.length<=56 && !/[\x00-\x1f]/.test(c.label),'Enter a short leaderboard name')
   label=c.label.trim()+(m==='manual'?' · manual':'');kind='rank';value=Number(c.rank);source=c.source
 }else{
   check(typeof u==='string' && /^[a-zA-Z0-9._-]{1,60}$/.test(u)&& !/^\.+$/.test(u),'Enter a valid user or numeric ID')
   if(m.startsWith('github-')){
     source='https://github.com/'+u
     const gh='https://api.github.com/'
     if(m==='github-stars'||m==='github-forks'){
       check(typeof c.repo==='string'&&/^[\w.-]{1,100}$/.test(c.repo)&&!/^\.+$/.test(c.repo),'Enter a repository name')
       source+='/'+c.repo
       const p=await get(gh+'repos/'+u+'/'+c.repo)
       value=m==='github-stars'?p.stargazers_count:p.forks_count
     }else{
       const p=await get(gh+'users/'+u)
       check(p.type==='User'&&Number.isSafeInteger(p.followers),'Expected a GitHub user')
       let scope='type:user'
       if(m==='github-location'){
         check(typeof l==='string' && /^[\p{L}][\p{L} .-]{0,28}$/u.test(l),'Enter a location such as Italy')
         scope+=' location:"'+l+'"'
         const match=await get(gh+'search/users?q='+encodeURIComponent(scope+' '+u+' in:login')+'&per_page=100')
         check(match.incomplete_results===false && match.items.some(x=>x.login.toLowerCase()===u.toLowerCase()),'User not confirmed in this GitHub location search')
         label='GitHub · '+l+' followers'
       }
       const q=encodeURIComponent(scope+' followers:>'+p.followers)
       const hits=await get(gh+'search/users?q='+q+'&per_page=1')
       check(hits.incomplete_results===false && Number.isSafeInteger(hits.total_count),'Incomplete GitHub search')
       value=hits.total_count+1;kind='rank'
       source='https://github.com/search?q='+q+'&type=users'
     }
   }else if(m.startsWith('leetcode-')){
     source='https://leetcode.com/u/'+u+'/'
     const [endpoint,key,k]={
       'leetcode-rank':['userProfile/'+u,'ranking','rank'],
       'leetcode-solved':['userProfile/'+u,'totalSolved','count'],
       'leetcode-top':[u+'/contest','contestTopPercentage','percent'],
       'leetcode-contest':[u+'/contest','contestGlobalRanking','rank'],
       'leetcode-rating':[u+'/contest','contestRating','rating']
     }[m]
     const p=await get('https://alfa-leetcode-api.onrender.com/'+endpoint)
     value=p[key];kind=k
     if(k==='percent')label='LeetCode · Contest'
   }else if(m==='codeforces'){
     source='https://codeforces.com/profile/'+u
     value=(await get('https://codeforces.com/api/user.info?handles='+u)).result?.[0]?.rating
   }else{
     check(/^\d+$/.test(u),'Use a numeric Stack Overflow user ID')
     source='https://stackoverflow.com/users/'+u
     value=(await get('https://api.stackexchange.com/2.3/users/'+u+'?site=stackoverflow')).items?.[0]?.reputation
   }
 }
 check(typeof source==='string' && /^https:\/\/[^\s<>]+$/.test(source),'Enter an HTTPS source')
 source=new URL(source).href.replaceAll('(','%28').replaceAll(')','%29')
 check(Number.isFinite(value)&&value>=0 && (kind==='count'||value>0) && (kind==='percent'?value<=100:kind==='rating'||Number.isSafeInteger(value)),'Metric unavailable or invalid')
 const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:4})
 const result=kind==='rank'?'#'+fmt(value):kind==='percent'?'Top '+(value<0.0001?'<0.0001':fmt(value))+'%':fmt(Math.round(value))
 const light=c.theme==='light', bg=light?'#e7ebf3':'#202436',fg=light?'#151827':'#f6f7ff'
 const [r,g,b]=color.slice(1).match(/../g).map(x=>parseInt(x,16))
 const ink=r*.299+g*.587+b*.114>142?'#101427':'#ffffff'
 const a=Math.ceil(54+label.length*8.3),w=a+32+Math.ceil(result.length*9)
 const title=escapeXML(label+' '+result)
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="36" role="img" aria-label="'+title+'"><title>'+title+'</title>'+
 '<rect width="100%" height="36" rx="8" fill="'+bg+'"/><path fill="'+color+'" d="M'+a+' 0H'+(w-8)+'q8 0 8 8v20q0 8 -8 8H'+a+'Z"/>'+
 '<path d="M12 22l6-7 4 4 7-9m-6 0h6v6" stroke="'+color+'" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'+
 '<g font-family="DejaVu Sans Mono,monospace" font-size="13" font-weight="bold"><text x="39" y="23" fill="'+fg+'">'+escapeXML(label)+'</text><text x="'+((a+w)/2)+'" y="23" text-anchor="middle" fill="'+ink+'">'+escapeXML(result)+'</text></g></svg>'
 const md='[!['+label.replace(/[\[\]\\<>]/g,'')+'](./badges/'+id+'.svg)]('+source+')'
 return {svg,md,label,result}
}
