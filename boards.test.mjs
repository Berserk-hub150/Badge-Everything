import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseBoard,findRank,boardBadge,publicURL} from './boards.mjs'
const c={mode:'board',id:'cup',label:'Cup',user:'Luca',player:'name',column:'place',method:'rank',url:'https://example.org/'}
test('HTML selects the right table and decodes entities',async()=>{
 const raw='<table></table><table><tr><th>name</th><th>place</th></tr><tr><td><a>Luc&#97;</a></td><td>#1,202</td></tr></table>'
 const d=await boardBadge({...c,table:2},raw)
 assert.equal(d.result,'#1,202')
 assert.ok(!d.svg.includes('manual'))
})
test('CSV supports quoted commas, quotes and line breaks',()=>{
 const rows=parseBoard('name,place,note\r\n"Luca",4,"hello, ""world""\nnext"')
 assert.equal(rows[0].note,'hello, "world"\nnext')
 assert.equal(findRank(rows,c),4)
})
test('nested JSON',()=>{
 const rows=parseBoard('{"data":{"list":[{"profile":{"name":"luca"},"place":7}]}}',{path:'data.list'})
 assert.equal(findRank(rows,{...c,player:'profile.name'}),7)
})
test('ties, score direction and snapshot scope',async()=>{
 const raw='name\tplace\nBob\t1\nLuca\t2\nX\t2\nZ\t3\nY\t5'
 const high=await boardBadge({...c,method:'high',snapshot:true},raw)
 assert.equal(high.result,'#3')
 assert.match(high.svg,/5 rows · snapshot/)
 assert.equal(findRank(parseBoard(raw),{...c,method:'low'}),2)
})
test('no guessing when rank is ambiguous',()=>{
 for(const data of ['name;place\nLuca;1\nluca;2','name;place\nLuca;N/A','name;place\nOther;1'])assert.throws(()=>findRank(parseBoard(data),c))
 assert.throws(()=>parseBoard('name,name\nX,Y'))
})
test('reject invalid URLs',()=>{
 for(const s of ['http://example.org','https://u:p@example.org','https://127.0.0.1'])assert.throws(()=>publicURL(s))
})
