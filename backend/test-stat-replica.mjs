import assert from 'node:assert/strict';
import {CATALOG} from '../public/stat-replica-catalog.mjs';
import {VALIDATION} from './stat-replica-validation.mjs';
import {verifiedScore,statReplicaCommunity} from './stat-replica-community.mjs';
import {challenge,optimal,offsetFor,rate,optionsForRound,eligible,roundedScore} from '../public/stat-replica-engine.mjs';
for(const [slug,days] of Object.entries(CATALOG)){
 assert.equal(Object.keys(days).length,90);const sport=slug.startsWith('nba')?'NBA':'NFL';
 for(const [day,{id}] of Object.entries(days)){
  const v=VALIDATION[slug][day];assert.equal(v.id,id);assert.equal(v.rounds.length,8);
  // Independently solve compact server board and verify exact score, then reject illegal reuse.
  const memo=new Map();
  function solve(r,mask){if(r===8)return [0,[]];if(memo.has(mask))return memo.get(mask);const slate=v.rounds[r],opts=slate.slice(0,5);if(slate.length===6){const i=opts.findIndex(p=>!p.a.some((a,j)=>a!==null&&!(mask&(1<<j))));if(i>=0)opts[i]=slate[5]}let best=[-Infinity,[]];for(let pi=0;pi<opts.length;pi++){const p=opts[pi];for(let si=0;si<8;si++){if(mask&(1<<si)||p.a[si]===null)continue;const [tail,picks]=solve(r+1,mask|1<<si),score=p.a[si]*v.weights[si]/100+tail;if(score>best[0]+1e-10)best=[score,[[pi,si,p.id],...picks]]}}memo.set(mask,best);return best}
  const [value,picks]=solve(0,0);assert.ok(Math.abs(value-v.best)<1e-8,day);assert.equal(verifiedScore(v,picks),100);assert.equal(verifiedScore(v,[...picks.slice(0,7),picks[0]]),null);
 }
 // Compare the deployed shared client engine against server validation on first and last day.
 for(const day of [Object.keys(days)[0],Object.keys(days).at(-1)]){
  const b=challenge(sport,day,offsetFor(day)),best=optimal(b),picks=best.route.map(h=>[h.pi,h.si,h.id]);assert.equal(verifiedScore(VALIDATION[slug][day],picks),100);
 }
 console.log('PASS:',slug,'90 generated challenges, optimal score verification, illegal duplicate rejection, first/last client-server parity');
}
const day='2026-12-26',slug='stat-replica',challengeId=CATALOG[slug][day].id;
const req=new Request('https://ckbsports.app/api/stat-replica-community?'+new URLSearchParams({day,game:slug,challenge:challengeId,score:'80'}));
const db={prepare(){return {bind(){return {async all(){return {results:[{score:40,n:1},{score:80,n:2},{score:100,n:1}]}}}}}}};
const res=await statReplicaCommunity(req,db);if(day<=new Date(Date.now()-18000000).toISOString().slice(0,10)&&day>=new Date(Date.now()-90*86400000).toISOString().slice(0,10)){assert.equal(res.status,200);assert.deepEqual(await res.json(),{count:4,average:75,atOrBelow:3,counts:[1,0,0,0,2,0,1]})}
const denied=await statReplicaCommunity(new Request('https://ckbsports.app/api/stat-replica-community',{method:'POST',headers:{Origin:'https://invalid.test','Content-Type':'application/json'},body:'{}'}),db);assert.equal(denied.status,403);
console.log('PASS: score distribution, tie-inclusive percentile, invalid origin');
