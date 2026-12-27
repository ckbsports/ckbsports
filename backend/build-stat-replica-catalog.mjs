import {POOLS,TARGETS,challenge,optimal,eligible,rate} from '../public/stat-replica-engine.mjs';
import {writeFileSync} from 'node:fs';
const catalog={},validation={};
for(const sport of ['NFL','NBA']){
 const slug=sport==='NFL'?'stat-replica':'nba-stat-replica';catalog[slug]={};validation[slug]={};
 for(let i=0;i<90;i++){
  const day=new Date(Date.parse('2026-12-26')+i*86400000).toISOString().slice(0,10);
  const b=challenge(sport,day,i),best=optimal(b);
  if(!Number.isFinite(best.value)||best.route.length!==8)throw Error(day+' '+slug);
  const id='replica-v13-'+slug+'-'+day;
  catalog[slug][day]={id,title:b.target.name+' · '+(sport==='NFL'?b.target.season:(b.target.season-1)+'–'+String(b.target.season).slice(-2))};
  validation[slug][day]={id,best:best.value,weights:b.defs.map(d=>d.weight),rounds:b.rounds.map(r=>r.map(p=>({id:p.id,a:b.defs.map(d=>eligible(p,d)?rate(p.stats[d.key],d):null)})))};
 }
 console.log(slug,Object.keys(catalog[slug]).length);
}
writeFileSync(new URL('../public/stat-replica-catalog.mjs',import.meta.url),'export const CATALOG='+JSON.stringify(catalog)+';\n');
writeFileSync(new URL('./stat-replica-validation.mjs',import.meta.url),'export const VALIDATION='+JSON.stringify(validation)+';\n');
