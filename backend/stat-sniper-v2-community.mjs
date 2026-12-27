import { DAYS } from './stat-sniper-v2-validation.mjs';
const today=()=>new Date(Date.now()-18000000).toISOString().slice(0,10);
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const game='stat-sniper-v2';
function entry(p){if(!p||typeof p.day!=='string'||p.day>today()||!Object.hasOwn(DAYS,p.day))return null;const v=DAYS[p.day];return v.id===p.challenge?v:null}
export function verifiedSniperScore(v,picks){
 if(!v||!Array.isArray(picks)||picks.length<1||picks.length>5)return null;
 let slots=[0,1,2,3,4],next=5,total=[0,0,0];
 for(let j=0;j<picks.length;j++){
  const i=picks[j],slot=slots.indexOf(i);if(!Number.isInteger(i)||slot<0)return null;
  total=total.map((n,k)=>n+v.players[i][k]);
  if(total.every((n,k)=>n===v.target[k])&&j!==picks.length-1)return null;
  slots[slot]=next++;
 }
 return Number((total.reduce((sum,n,k)=>sum+(n>v.target[k]?0:100*n/v.target[k]),0)/3).toFixed(2));
}
export async function sniperV2Community(request,db){
 if(!db)return json({error:'Community database not configured'},503);
 const u=new URL(request.url);
 try{
  if(request.method==='POST'){
   if(request.headers.get('Origin')!==u.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Invalid origin or content type'},403);
   const raw=await request.text();if(raw.length>4096)return json({error:'Too large'},413);
   let p;try{p=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
   const v=entry(p);if(!v||p.day!==today()||typeof p.id!=='string'||!uuid.test(p.id))return json({error:'Invalid result'},400);
   const score=verifiedSniperScore(v,p.picks);if(score===null)return json({error:'Invalid picks'},400);
   const r=await db.prepare('INSERT OR IGNORE INTO community_results(browser_id,day,game,position,challenge_hash,score) VALUES(?,?,?,?,?,?)').bind(p.id,p.day,game,v.pos,v.id,score).run();
   return json({inserted:r.meta.changes===1,score});
  }
  if(request.method!=='GET')return json({error:'Method not allowed'},405);
  const p=Object.fromEntries(u.searchParams),v=entry(p),score=Number(p.score);
  if(!v||p.score===undefined||p.score===''||!Number.isFinite(score)||score<0||score>100)return json({error:'Invalid challenge'},400);
  if(p.day<new Date(Date.now()-90*86400000).toISOString().slice(0,10))return json({error:'Archive expired'},410);
  const {results}=await db.prepare('SELECT score,COUNT(*) AS n FROM community_results WHERE day=? AND game=? AND position=? AND challenge_hash=? GROUP BY score').bind(p.day,game,v.pos,v.id).all();
  let count=0,total=0,atOrBelow=0;for(const r of results){const s=Number(r.score),n=Number(r.n);if(!Number.isFinite(s)||s<0||s>100||!Number.isSafeInteger(n)||n<1)continue;count+=n;total+=s*n;if(s<=score)atOrBelow+=n}
  return json({count,average:count?total/count:null,atOrBelow});
 }catch(e){console.error('Stat Sniper community request failed',String(e));return json({error:'Community results unavailable'},503)}
}
