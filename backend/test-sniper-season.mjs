import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({});
for(const path of ['../public/data/game-stats.js','../public/expanded-games.js'])vm.runInContext(readFileSync(new URL(path,import.meta.url),'utf8'),ctx,{filename:path});
const e=ctx.ckbExpanded, positions=['QB','RB','WR'];
const start='2026-12-27',date=i=>new Date(Date.parse(start)+i*86400000).toISOString().slice(0,10);
let checked=0;const seasons=new Set();
for(let i=0;i<365;i++)for(const pos of positions){
 const d=date(i),id=e.choose(d,'sniper',pos,'daily'),board=e.decode(id);
 assert(board&&board.season>=2021, d+' '+pos+' '+id);
 assert.equal(id,e.choose(d,'sniper',pos,'daily'),'deterministic daily selection');
 assert(board.pools[pos].length>=21,d+' '+pos);
 seasons.add(board.season);checked++;
}
for(const pos of positions)for(const year of e.yearList()){
 const id=e.choose(start,'sniper',pos,'unlimited',String(year));
 assert.equal(e.decode(id)?.season,year,'Unlimited season '+year+' '+pos);
}
for(const [d,y] of [['2026-12-23',2024],['2026-12-24',2016],['2026-12-25',2021],['2026-12-26',2025]])for(const pos of positions)
 assert.equal(e.decode(e.choose(d,'sniper',pos,'daily'))?.season,y,'Published challenge '+d+' '+pos);
assert(seasons.has(2021));assert(seasons.size>=5);
console.log('PASS:',checked,'daily date/position boards (2021+ only), all historical Unlimited seasons, published dates preserved; seasons:',[...seasons].sort());
