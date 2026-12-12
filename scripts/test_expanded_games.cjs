const fs=require('fs'),vm=require('vm'),assert=require('assert');
const path=require('path');const root=path.resolve(__dirname,'../public')+path.sep;
function setup(game){
 const store=new Map(),els=new Map();
 function el(id=''){if(els.has(id))return els.get(id);const x={id,value:id==='mode'?'QB':id==='length'?'5':id==='difficulty'?'normal':'',hidden:false,style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},setAttribute(){},addEventListener(){},focus(){},replaceChildren(){},querySelector(){return null},querySelectorAll(){return []},append(){},after(){},remove(){}};els.set(id,x);return x}
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 const fake=new Date('2026-12-13T18:00:00Z').valueOf();class Date2 extends Date{constructor(...args){super(...(args.length?args:[fake]))}static now(){return fake}}
 const c={console,Date:Date2,Math,localStorage,location:{protocol:'https:',search:'?mode=daily',href:'https://ckbsports.test/'+game+'.html'},document:{getElementById:el,body:el('body'),documentElement:el('root'),querySelectorAll:()=>[],addEventListener(){},createElement:()=>el(Math.random())},navigator:{},URL,URLSearchParams,history:{replaceState(){}},setTimeout:()=>0,clearTimeout(){},setInterval(){},confirm:()=>true,fetch:async()=>{throw Error('offline')},AbortController,AbortSignal};c.window=c;vm.createContext(c);for(const f of ['data/game-stats.js','expanded-games.js'])vm.runInContext(fs.readFileSync(root+f,'utf8'),c);const scripts=[...fs.readFileSync(root+game+'.html','utf8').matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim());let main=scripts[0].replace(/bootStats\(\);\s*$/,'').replace(/boot\(\);\s*$/,'');vm.runInContext(main,c,{filename:game});return {c,run:s=>vm.runInContext(s,c),store,els};
}
let sn=setup('stat-sniper');let cap=setup('salary-cap');let sc=0,cc=0;
// Actual in-game generator functions, all combinations and 3 lengths/difficulties.
for(const y of sn.c.ckbExpanded.yearList())for(const pos of ['QB','RB','WR'])for(const cat of sn.c.ckbExpanded.cats[pos])for(const length of [3,5,7]){
 sn.run(`gameType='unlimited';mode='${pos}';$('mode').value=mode;$('length').value='${length}';difficulty='${length===3?'easy':length===5?'normal':'expert'}';safeSave('ckb-expanded-sniper-settings',{year:'${y}',${pos}:'${cat}'});start();`);
 assert(sn.run(`expandedMeta().season===${y}&&expandedMeta().category==='${cat}'&&rounds.length===${length}&&new Set(rounds.flat().map(p=>p.name)).size===${length*3}&&viableSniper(rounds,target)`));sc++;
}
for(const y of cap.c.ckbExpanded.yearList())for(const cat of Object.keys(cap.c.ckbExpanded.objectives))for(let t=0;t<3;t++){
 cap.run(`kind='unlimited';save('ckb-expanded-cap-settings',{year:'${y}',QB:'${cat}'});selectData();state=generate(rng('test-${y}-${cat}-${t}'));`);
 assert(cap.run(`capMeta().season===${y}&&capMeta().category==='${cat}'&&valid(state)&&assess(state.list).ok`));
 cap.run(`state.picks=optimal(state.list,CAP).ids;state.stage=2;state.done=true;`);assert.equal(cap.run('resultScore()'),1000);cc++;
}
// Daily position switching and stored results; repeat from fresh context.
for(const pos of ['QB','RB','WR']){
 sn.run(`enterSession('daily','2026-12-13','${pos}');`);let before=sn.run('JSON.stringify([dataVersion,rounds,target])');assert(sn.run('expandedMeta().season>=2016'));
 sn.run('chosen=optimal(rounds,target).picks;total=chosen.reduce((s,p)=>s+p.yards,0);done=true;render();');
 sn.run(`enterSession('daily','2026-12-13','${pos}');`);assert(sn.run('done'));assert.equal(sn.run('JSON.stringify([dataVersion,rounds,target])'),before);
 const other=setup('stat-sniper');other.run(`enterSession('daily','2026-12-13','${pos}');`);assert.equal(other.run('JSON.stringify([dataVersion,rounds,target])'),before);
}
cap.run("kind='daily';load();");const draft=cap.run('JSON.stringify(state.list)');cap.run('state.picks=optimal(state.list,CAP).ids;state.stage=2;state.done=true;render();load()');assert.equal(cap.run('JSON.stringify(state.list)'),draft);assert(cap.run('state.done&&resultScore()===1000'));const cap2=setup('salary-cap');cap2.run('load()');assert.equal(cap2.run('JSON.stringify(state.list)'),draft);
// Verify category rotation and daily season consistency across 365 dates.
let prev={};for(let i=0;i<365;i++){const day=new Date(Date.UTC(2026,11,13+i)).toISOString().slice(0,10),e=sn.c.ckbExpanded;let ys=[];for(const pos of ['QB','RB','WR']){const m=e.decode(e.choose(day,'sniper',pos,'daily'));assert(m);assert.notEqual(m.category,prev[pos]);prev[pos]=m.category;ys.push(m.season)}assert(ys.every(y=>y===ys[0]));const m=e.decode(e.choose(day,'cap','QB','daily'));assert(m);assert.notEqual(m.category,prev.cap);prev.cap=m.category;}
// Check actual generation for 30 daily dates (not merely category rotation).
for(let i=0;i<30;i++){
 const d=new Date(Date.UTC(2026,11,13+i)).toISOString().slice(0,10);
 for(const pos of ['QB','RB','WR']){
  sn.run(`gameType='daily';day='${d}';mode='${pos}';$('mode').value=mode;$('length').value='5';difficulty='normal';SAVE=saveKey(mode);start()`);
  assert(sn.run('viableSniper(rounds,target)'));
 }
 cap.run(`kind='daily';sessionDay='${d}';selectData();state=generate(rng(key()));`);assert(cap.run('valid(state)'));
}
// Legacy archive is not reinterpreted using new categories.
sn.run("enterSession('daily','2026-12-05','QB')");assert(sn.run("!dataVersion.startsWith('x:')&&statUnit()==='YDS'"));
// Browser keys retain the prefix and suffix used by existing homepage progress.
sn.run("enterSession('daily','2026-12-13','WR')");assert(sn.run("SAVE.startsWith('ckb-sniper-p2-')&&SAVE.endsWith('-daily-2026-12-13-WR')"));
cap.run("kind='daily';load()");assert.equal(cap.run('key()'),'ckb-salary-cap-v7-daily-2026-12-13-mixed');
console.log('Passed 120 additional daily generation cases, legacy archive and existing progress-key checks.');
console.log(`Passed ${sc} Sniper generator cases, ${cc} Salary Cap generator cases, 365 days of rotation, daily restoration and deterministic challenge checks.`);
