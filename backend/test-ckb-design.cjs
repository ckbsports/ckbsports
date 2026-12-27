const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../public'),source=fs.readFileSync(path.join(root,'ckb-design.js'),'utf8'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const games=['stat-replica','nba-stat-replica','stat-sniper','one-has-to-go','nba-one-has-to-go','top-10','nba-top-10','name-rush','connections','salary-cap','start-bench-cut'];
const supporting=['index','archive','records','insights','about','contact','privacy','cookies','terms','credits','stat-sniper-legacy','salary-cap-legacy'];
for(const key of [...games,...supporting]){
 const html=read(key+'.html');assert.equal((html.match(/src="\/ckb-design.js"/g)||[]).length,1,key+' shared JS');assert.equal((html.match(/href="\/ckb-design.css"/g)||[]).length,1,key+' shared CSS');assert(!/<details\s+class="ckb-tip"/.test(html),key+' strategy guide markup');
}
let nba=read('nba-stat-replica.html');assert(nba.includes('Points per game<b>30.1</b>'));assert(nba.includes('Assists per game<b>7.5</b>'));assert(!nba.includes('Passing yards<b>5,250</b>'));assert(!nba.includes('Selected statistic<b>41 TDs</b>'));
assert(read('stat-replica.html').includes('Passing yards<b>5,250</b>'));
const order=['stat-replica','stat-sniper','one-has-to-go','top-10','name-rush','connections','salary-cap','start-bench-cut','nba-stat-replica','nba-top-10','nba-one-has-to-go'];
assert(read('index.html').includes('const approvedOrder='+JSON.stringify(order).replaceAll('"',"'")));const hub=read('hub21.mjs').split('const games=[')[1].split('].map(')[0];assert.deepEqual(Array.from(hub.matchAll(/\['([^']+)'/g),m=>m[1]),order);
assert(read('about.html').includes('NFL Stat Replica</a>'));assert(read('about.html').includes('NBA Stat Replica</a>'));assert(read('privacy.html').includes('NFL and NBA sports game website'));assert(read('credits.html').includes('NBA Stat Replica and NBA One Has To Go'));
const Clock=class extends Date{constructor(...args){super(...(args.length?args:['2026-12-27T15:00:00Z']))}static now(){return Date.parse('2026-12-27T15:00:00Z')}};
function test(game,day,mode,expected){
 const root={dataset:{},classList:{contains:()=>false}},storage=new Map([['ckbGameTheme','light']]),nodes=new Map();
 const line={dataset:{},querySelector:sel=>{if(!nodes.has(sel))nodes.set(sel,{textContent:''});return nodes.get(sel)}};
 const button={textContent:mode,closest:()=>null,getAttribute:()=> 'true',classList:{contains:()=>false}};
 const ctx=vm.createContext({console,Date:Clock,URLSearchParams,localStorage:{getItem:k=>storage.get(k)||null},location:{pathname:'/'+game,search:day?'?mode=daily&day='+day:'?mode='+mode.toLowerCase()},document:{readyState:'loading',documentElement:root,addEventListener(){},getElementById:k=>k==='ckb-common-date'?line:null,querySelectorAll:s=>s==='button'?[button]:[],querySelector:()=>null},window:{ckbArchiveDay:day}});
 vm.runInContext(source.replace(/\}\)\(\);\s*$/,'globalThis.test={updateDate,dateMode,syncTheme};})();'),ctx);
 ctx.test.updateDate();assert.equal(nodes.get('span').textContent,expected[0]);assert.equal(nodes.get('b').textContent,expected[1]);ctx.test.syncTheme();assert.equal(root.dataset.ckbDesignTheme,'light');
}
test('stat-sniper',null,'Daily',['December 27, 2026 · #1','Daily']);
test('nba-stat-replica',null,'Daily',['December 27, 2026 · #2','Daily']);
test('top-10','2026-12-24','Daily',['December 24, 2026 · #7','Archive']);
test('stat-sniper',null,'Unlimited',['Unlimited','Unlimited']);
test('one-has-to-go',null,'Daily',['December 27, 2026 · #5','Daily']);
console.log('PASS: 23 pages, unified asset wiring, no strategy panels, correct NBA tutorial, universal order, updated content, date numbering, archive/unlimited labels and theme state.');
