import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {insightsHistory} from './insights-history.mjs';
const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
const binding={prepare(q){assert.match(q,/^SELECT /);return{bind(...v){return{async all(){return {results:db.prepare(q).all(...v)}}}}}}};
const today=new Date(Date.now()-18000000).toISOString().slice(0,10);
const shift=n=>new Date(Date.parse(today)+n*86400000).toISOString().slice(0,10);
const add=db.prepare('INSERT INTO community_results VALUES(?,?,?,?,?,?,?,?)');
const games=['one-has-to-go-prompt-v1','stat-sniper','start-bench-cut','salary-cap-v2','connections','name-rush','top-10','nba-top-10','nba-one-has-to-go'];
for(const [i,g] of games.entries()){
 add.run('private-test-id-'+i,today,g,'ALL','hash-'+i,i===0||i===2||i===8?null:5,i===0?'2':i===8?'player-id':null,i===2?'[[0,1,2],[1,2,0],[0,2,1]]':null);
}
add.run('private-test-id-duplicate',today,'stat-sniper','ALL','hash-1',7,null,null);
add.run('private-historical',shift(-29),'name-rush','ALL','historical',4,null,null);
add.run('private-expired',shift(-91),'name-rush','ALL','expired',5,null,null);
const call=(q,method='GET',d=binding)=>insightsHistory(new Request('https://example.com/api/insights-history?'+q,{method}),d);
let r=await call('start='+shift(-29)+'&end='+today+'&detail='+today);assert.equal(r.status,200);let p=await r.json();assert.equal(p.rows.length,10);assert.equal(p.rows.filter(x=>x.day===today).length,9);assert.equal(p.rows.find(x=>x.game==='stat-sniper').average,6);assert.equal(p.scores.filter(x=>x.game==='stat-sniper').length,2);assert.equal(p.votes.length,3);assert(!JSON.stringify(p).includes('private-'));assert.equal(p.labels.length,0);
assert.equal((await call('end=bad')).status,400);assert.equal((await call('end=2026-02-30')).status,400);assert.equal((await call('end='+shift(1))).status,400);assert.equal((await call('start='+shift(-30)+'&end='+today)).status,400);assert.equal((await call('detail='+shift(1))).status,400);assert.equal((await call('','POST')).status,405);assert.equal((await call('','GET',null)).status,503);assert.equal((await (await call('start='+shift(-91)+'&end='+shift(-91))).json()).rows.length,0);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM community_results').get().n,12);
console.log('PASS: all nine games, 30-day trends, score distributions, vote aggregates, retention, invalid range rejection, read-only queries, no browser IDs');
