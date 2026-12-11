import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {community} from './community-worker.mjs';
const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
const db={prepare(sql){return {bind(...args){const s=sqlite.prepare(sql);return {async run(){return {meta:{changes:s.run(...args).changes}}},async first(){return s.get(...args)},async all(){return {results:s.all(...args)}}}}}}};
const today=new Date(Date.now()-18000000).toISOString().slice(0,10),root='https://ckbsports.app/api/community',hash='a'.repeat(64),other='b'.repeat(64),id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const salary={game:'salary-cap',position:'DRAFT',day:today,hash};
async function post(p,origin='https://ckbsports.app'){return community(new Request(root,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(p)}),db)}
async function get(p){let r=await community(new Request(root+'?'+new URLSearchParams(p)),db);assert.equal(r.status,200);return r.json()}
assert.equal((await get({...salary,score:900})).count,0);
assert.equal((await (await post({...salary,id:id(1),score:900})).json()).inserted,true);
assert.equal((await (await post({...salary,id:id(1),score:1000})).json()).inserted,false);
assert.equal((await (await post({...salary,id:id(1),hash:other,score:1000})).json()).inserted,false);
assert.equal((await (await post({...salary,id:id(2),score:1000})).json()).inserted,true);
await post({...salary,id:id(3),hash:other,score:100});
let stats=await get({...salary,score:900});assert.equal(stats.count,2);assert.equal(stats.average,950);assert.equal(stats.perfect,1);assert.equal(stats.atOrBelow,1);assert.equal(stats.bins[9],2);
assert.equal((await post({...salary,id:id(4),score:1001})).status,400);
assert.equal((await post({...salary,id:id(4),score:900},'https://evil.example')).status,403);
assert.equal((await post({...salary,id:id(4),score:900,day:'2020-01-01'})).status,400);
const sniper={game:'stat-sniper',position:'QB',day:today,hash};await post({...sniper,id:id(1),score:0});await post({...sniper,id:id(2),score:99.23});stats=await get({...sniper,score:99.23});assert.equal(stats.count,2);assert.equal(stats.bins[0],1);assert.equal(stats.bins[9],1);assert.equal(stats.atOrBelow,2);
const elim={game:'one-has-to-go',position:'QB',day:today,hash};await post({...elim,id:id(1),vote:0});await post({...elim,id:id(2),vote:1});await post({...elim,id:id(3),vote:0});stats=await get(elim);assert.equal(stats.count,3);assert.equal(Number(stats.votes[0].name),0);assert.equal(stats.votes[0].n,2);
const sbc={game:'start-bench-cut',position:'RB',day:today,hash};let votes=[[0,1,2],[1,2,0],[2,0,1]];assert.equal((await post({...sbc,id:id(1),votes})).status,200);assert.equal((await post({...sbc,id:id(2),votes})).status,200);stats=await get(sbc);assert.equal(stats.count,2);assert.equal(stats.votes.length,9);assert.ok(stats.votes.every(r=>r.n===2));assert.equal((await post({...sbc,id:id(3),votes:[[0,0,1],...votes.slice(1)]})).status,400);
await post({...sbc,id:id(3),votes:[[0,2,1],[1,2,0],[2,1,0]]});stats=await get(sbc);assert.equal(stats.count,3);assert.equal(stats.lineups.find(r=>r.round===0&&r.lineup==='[0,1,2]').n,2);assert.equal(stats.lineups.find(r=>r.round===1&&r.lineup==='[1,2,0]').n,3);assert.equal(stats.completeLineups.find(r=>r.lineup===JSON.stringify(votes)).n,2);
console.log('PASS: exact round lineups and all-three-round combinations;  empty state, score aggregation, percentiles, histogram, perfect count, duplicate browser prevention, challenge isolation, invalid score/origin/date rejection, winner votes, SBC round/role votes.');
