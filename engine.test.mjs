import test from 'node:test'
import assert from 'node:assert/strict'
import {generate} from './engine.mjs'
const badge=(c,get)=>generate({id:'demo',user:'demo',...c},get)
test('rank skips tied users',async()=>{
 const data=await badge({mode:'github-rank'},async url=>{
   if(url.includes('/users/demo'))return {type:'User',followers:88}
   assert.match(decodeURIComponent(url),/followers:>88/)
   return {total_count:9,incomplete_results:false}
 })
 assert.equal(data.result,'#10')
})
test('unconfirmed location fails closed',async()=>{
 await assert.rejects(badge({mode:'github-location',location:'Italy'},async()=>({type:'User',followers:22,items:[],incomplete_results:false})),/not confirmed/)
})
test('location uses verified membership',async()=>{
 let list=[{type:'User',followers:22},{items:[{login:'demo'}],incomplete_results:false},{incomplete_results:false,total_count:0}]
 assert.equal((await badge({mode:'github-location',location:'Italy'},async()=>list.shift())).result,'#1')
})
test('missing contest data is not a zero percentile',async()=>{
 await assert.rejects(badge({mode:'leetcode-top'},async()=>({})))
})
test('manual claims need sources and escape markup',async()=>{
 const c={mode:'manual',label:'<Cup> & games',rank:4}
 await assert.rejects(badge(c))
 const d=await badge({...c,source:'https://example.org/'})
 assert.match(d.svg,/&lt;Cup&gt; &amp; games · manual/)
 await assert.rejects(badge({...c,id:'../x'}),/filename/)
 await assert.rejects(badge({...c,color:'red"'}),/color/)
})
test('provider fixtures',async()=>{
 for(const [mode,data,expected] of [
 ['github-stars',{stargazers_count:0},'0'],['github-forks',{forks_count:2},'2'],
 ['leetcode-top',{contestTopPercentage:2.1},'Top 2.1%'],['leetcode-rating',{contestRating:1234.5},'1,235'],
 ['leetcode-contest',{contestGlobalRanking:123},'#123'],['leetcode-rank',{ranking:90},'#90'],
 ['leetcode-solved',{totalSolved:3873},'3,873'],['codeforces',{result:[{rating:1800}]},'1,800'],
 ['stackoverflow',{items:[{reputation:900}]},'900']]){
 assert.equal((await badge({mode,user:'123',repo:'sample'},async()=>data)).result,expected)
 }
})
