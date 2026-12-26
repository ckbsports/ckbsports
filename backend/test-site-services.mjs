import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from './community-worker.mjs'
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
const db={prepare(q){const stmt=sql.prepare(q);return {bind(...args){return {all(){return {results:stmt.all(...args)}},run(){return {meta:stmt.run(...args)}}}},run(){return stmt.run()}}}}
const host='https://ckbsports.app'
const call=(path,data,origin=host)=>worker.fetch(new Request(host+'/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(data)}:{}),{COMMUNITY_DB:db})
const feedback={message:'Suggestion test',email:'',topic:'Suggestion',page:'index'}
assert.equal((await call('feedback',feedback,'https://other.invalid')).status,403)
assert.equal((await call('feedback',{...feedback,message:' '})).status,400)
assert.equal((await call('feedback',{...feedback,email:'bad'})).status,400)
assert.equal((await call('feedback',feedback)).status,201)
assert.equal((await call('feedback',feedback)).status,429)
assert.equal((await call('feedback')).status,405)
assert.equal(sql.prepare('SELECT message FROM site_feedback').get().message,feedback.message)
const day=new Date(Date.now()-18e6).toISOString().slice(0,10)
const data={id:crypto.randomUUID(),day,groups:4}
assert.equal((await call('connections-community',{...data,day:'2000-01-01'})).status,400)
for(let i=0;i<2;i++)assert.equal((await call('connections-community',data)).status,200)
assert.deepEqual(await (await call('insights')).json(),[{game:'connections',attempts:1}])
sql.exec("INSERT INTO site_feedback(created_at,topic,page,message,email) VALUES('2000-01-01','Other','index','old','')")
const jobs=[]
await worker.scheduled(null,{COMMUNITY_DB:db},{waitUntil(job){jobs.push(job)}})
await Promise.all(jobs)
assert.equal(sql.prepare("SELECT count(*) as n FROM site_feedback").get().n,1)
console.log('PASS feedback storage, invalid requests, deduplication, private reads, insights, retention')
