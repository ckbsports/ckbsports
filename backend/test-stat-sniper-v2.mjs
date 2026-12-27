import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {DAYS} from './stat-sniper-v2-validation.mjs';
import {verifiedSniperScore,sniperV2Community} from './stat-sniper-v2-community.mjs';
import {insightsHistory} from './insights-history.mjs';
const dates=Object.keys(DAYS);assert.equal(dates.length,180);assert.equal(dates[0],'2026-12-27');assert.equal(dates.at(-1),'2027-06-24');
function best(v){
 let found=null;
 function walk(slots,picks,next){if(found)return;let score=verifiedSniperScore(v,picks);if(score===100){found=picks;return}if(picks.length>=5)return;for(let i=0;i<slots.length;i++){let s=[...slots],n=s[i];s[i]=next;walk(s,[...picks,n],next+1)}}
 walk([0,1,2,3,4],[],5);return found;
}
for(const d of dates){const v=DAYS[d];assert.ok(best(v),d);assert.equal(verifiedSniperScore(v,[5]),null);assert.equal(verifiedSniperScore(v,[0,0]),null);assert.notEqual(verifiedSniperScore(v,[0]),null)}
const oldNow=Date.now;Date.now=()=>Date.parse('2026-12-27T12:00:00Z');
try{
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
 const db={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {async run(){return {meta:{changes:st.run(...args).changes}}},async all(){return {results:st.all(...args)}},async first(){return st.get(...args)}}}}}};
 const day=dates[0],v=DAYS[day],url='https://ckbsports.app/api/stat-sniper-v2-community',p={day,challenge:v.id,id:'00000000-0000-4000-8000-000000000001'},perfect=best(v);
 const post=(x,origin='https://ckbsports.app')=>sniperV2Community(new Request(url,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(x)}),db);
 const get=async()=>{const r=await sniperV2Community(new Request(url+'?'+new URLSearchParams({day,challenge:v.id,score:100})),db);assert.equal(r.status,200);return r.json()};
 assert.equal((await get()).count,0);
 let r=await post({...p,picks:perfect,score:0});assert.equal(r.status,200);assert.deepEqual(await r.json(),{inserted:true,score:100});
 assert.equal((await (await post({...p,picks:[0]})).json()).inserted,false);
 assert.equal((await post({...p,picks:[5]})).status,400);
 assert.equal((await post({...p,picks:[0,0]})).status,400);
 assert.equal((await post({...p,picks:perfect},'https://evil.example')).status,403);
 assert.equal((await post({...p,day:dates[1],challenge:DAYS[dates[1]].id,picks:[0]})).status,400);
 sqlite.prepare('INSERT INTO community_results(browser_id,day,game,position,challenge_hash,score) VALUES(?,?,?,?,?,?)').run(p.id,day,'stat-sniper',v.pos,'legacy',50);
 assert.deepEqual(await get(),{count:1,average:100,atOrBelow:1});
 const insight=await insightsHistory(new Request('https://ckbsports.app/api/insights-history?start='+day+'&end='+day+'&detail='+day),db);
 assert.equal(insight.status,200);assert.ok((await insight.json()).rows.some(x=>x.game==='stat-sniper-v2'));
 console.log('PASS: all 180 legal perfect routes; server-recomputed score, early lock, invalid/repeated picks, future date/origin rejection, duplicate protection, old/new cohort isolation, Insights inclusion.');
}finally{Date.now=oldNow}
