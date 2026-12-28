import assert from 'node:assert/strict';
import {CATALOG} from '../public/stat-replica-catalog.mjs';
import {VALIDATION,LEGACY_WR_VALIDATION} from './stat-replica-validation.mjs';
import {verifiedScore} from './stat-replica-community.mjs';
import {challenge,offsetFor,optimal,optionsForRound,eligible,rate} from '../public/stat-replica-engine.mjs';
let count=0,rounds=0,rbCount=0;
for(const [day,c] of Object.entries(CATALOG['stat-replica'])){
 if(!c.legacyId)continue;
 const b=challenge('NFL',day,offsetFor(day)),v=VALIDATION['stat-replica'][day];
 assert.equal(b.target.pos,'WR');assert.equal(v.id,c.id);
 assert.equal(LEGACY_WR_VALIDATION[day].id,c.legacyId);
 const prior=challenge('NFL',day,offsetFor(day),true);
 assert.equal(verifiedScore(LEGACY_WR_VALIDATION[day],optimal(prior).route.map(h=>[h.pi,h.si,h.id])),100);
 const ids=b.rounds.flat().map(p=>p.id);assert.equal(new Set(ids).size,ids.length);
 const backs=b.rounds.flat().filter(p=>p.pos==='RB');assert.ok(backs.length<=2);rbCount+=backs.length;
 assert.ok(backs.every(p=>p.stats.targets>=40&&p.stats.receptions>=25));
 const masks=new Set([0]);let active=masks;
 for(let r=0;r<8;r++){
  const next=new Set();
  if(b.rounds[r].length===6)assert.equal(b.rounds[r][5].pos,'WR');
  for(const mask of active){
   const opts=optionsForRound(b,r,mask);
   assert.equal(opts.length,5);
   assert.ok(opts.every(p=>p.pos==='WR'||p.pos==='RB'));
   assert.ok(opts.filter(p=>p.pos==='WR').length>=4);
   for(const p of opts){let valid=false;for(let i=0;i<8;i++)if(!(mask&(1<<i))&&eligible(p,b.defs[i])){valid=true;next.add(mask|(1<<i));}assert.ok(valid,day+' '+r);}
  }
  active=next;rounds++;
 }
 assert.ok(active.has(255));assert.equal(verifiedScore(v,optimal(b).route.map(h=>[h.pi,h.si,h.id])),100);
 count++;
}
assert.equal(count,30);console.log('PASS:',count,'WR challenges,',rounds,'rounds,',rbCount,'eligible RB slots; every reachable board, zero QBs, valid perfect route and legacy validation.');
