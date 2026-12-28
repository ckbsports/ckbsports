import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
import * as engine from '../public/stat-replica-engine.mjs';
import {CATALOG} from '../public/stat-replica-catalog.mjs';
const Clock=class extends Date{constructor(...args){super(...(args.length?args:['2026-12-26T15:00:00Z']))}static now(){return Date.parse('2026-12-26T15:00:00Z')}};
const code=fs.readFileSync(new URL('../public/stat-replica.mjs',import.meta.url),'utf8').replace(/^import .*\n/gm,'');
for(const slug of ['stat-replica','nba-stat-replica']){
 const elements=new Map(),ls=new Map(),events=[],posts=[];
 const el=id=>{if(!elements.has(id))elements.set(id,{id,dataset:{},hidden:false,open:false,innerHTML:'',textContent:'',style:{},setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},showModal(){this.open=true},close(){this.open=false},focus(){},scrollIntoView(){},addEventListener(){},querySelectorAll(){return[]}});return elements.get(id)};
 el('ckb-consent-panel').hidden=true;
 const ctx=vm.createContext({...engine,CATALOG,console,URLSearchParams,Date:Clock,Intl,Math,crypto:globalThis.crypto,localStorage:{getItem:k=>ls.get(k)??null,setItem:(k,v)=>ls.set(k,v)},document:{readyState:'complete',addEventListener(){},getElementById:el,documentElement:el('html'),querySelector:()=>null,querySelectorAll:()=>[]},location:{pathname:'/'+slug,assign(){}},matchMedia:()=>({matches:true}),setInterval:()=>1,clearInterval(){},fetch:async (url,init)=>{if(init?.method==='POST')posts.push(JSON.parse(init.body));return {ok:true,json:async()=>({count:0,average:null,atOrBelow:0,counts:Array(7).fill(0)})}}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.ckbHeadshots={html:()=>''};ctx.ckbAnalytics={observe:(...x)=>events.push(x)};
 vm.runInContext(code,ctx);assert(el('helpDialog').open);el('stepSkip').onclick();el('menu').onclick();assert(el('settingsDialog').open);el('settingsAppearance').onclick();assert.equal(el('html').dataset.theme,'light');el('settingsClose').onclick();
 const result=vm.runInContext(`(()=>{for(const p of best.route.slice()){pi=p.pi;si=p.si;render();$('lock').onclick();if(!locked)throw Error('lock failed');$('continue').onclick()}return {score:score(),done,rounds:history.length,html:$('result').innerHTML}})()`,ctx);assert.equal(result.score,100);assert.equal(result.rounds,8);assert(result.done);assert.equal((result.html.match(/class="match-card /g)||[]).length,8);assert(!result.html.includes('Sample community'));assert.equal(posts.length,0);assert(events.some(x=>x[4]&&x[5]===100));
 const day=vm.runInContext('day',ctx),record=JSON.parse(ls.get('ckb-'+slug+'-v1-history'));assert.equal(record[0].score,100);assert.equal(record[0].date,day);assert.equal(record[0].kind,'daily');vm.runInContext('start()',ctx);assert(vm.runInContext('done',ctx));
 ls.set('ckb-community-enabled-v1','on');await vm.runInContext('loadCommunity(score())',ctx);assert.equal(posts.length,1);assert.equal(posts[0].picks.length,8);assert.equal(posts[0].game,slug);assert.equal(posts[0].day,day);
 if(slug==='stat-replica'){
  const day='2026-12-28',key='ckb-stat-replica-v1-daily-'+day+'-ALL',idx=engine.offsetFor(day),old=engine.challenge('NFL',day,idx,true),oldHistory=engine.optimal(old).route;
  ctx.ckbArchiveDay=day;
  ls.set(key,JSON.stringify({seed:day,targetIndex:idx,history:oldHistory.slice(0,2),done:false,locked:false}));
  vm.runInContext('start()',ctx);assert.equal(vm.runInContext('history.length',ctx),0);assert.ok(ls.has('ckb-stat-replica-v1-prior-board-'+day));assert.match(el('roundHint').textContent,/corrected/);
  assert.equal(vm.runInContext('activeChallengeId',ctx),CATALOG[slug][day].id);
  vm.runInContext("pi=0;si=0;persist();start()",ctx);assert.equal(vm.runInContext('activeChallengeId',ctx),CATALOG[slug][day].id);
  ls.set(key,JSON.stringify({seed:day,targetIndex:idx,history:oldHistory,done:true,locked:false,at:day+'T15:00:00Z'}));
  vm.runInContext('start()',ctx);assert.equal(vm.runInContext('activeChallengeId',ctx),CATALOG[slug][day].legacyId);assert.equal(vm.runInContext('score()',ctx),100);assert.equal(vm.runInContext('done',ctx),true);
  console.log('PASS: revised WR save migration, completed legacy result, corrected board selection');
 }
 console.log('PASS:',slug,'eight-round game, saved result, records, theme, consent-gated submission, analytics completion, restored state');
}
