import {VALIDATION,LEGACY_WR_VALIDATION} from './stat-replica-validation.mjs';
const today=()=>new Date(Date.now()-18000000).toISOString().slice(0,10);
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
function entry(p){if(!p||!['stat-replica','nba-stat-replica'].includes(p.game)||typeof p.day!=='string'||p.day>today())return null;const v=VALIDATION[p.game][p.day];if(v?.id===p.challenge)return v;const old=p.game==='stat-replica'?LEGACY_WR_VALIDATION[p.day]:null;return old?.id===p.challenge?old:null}
export function verifiedScore(v,picks){
 if(!v||!Array.isArray(picks)||picks.length!==8)return null;
 let mask=0,raw=0,ids=new Set();
 for(let i=0;i<8;i++){
  const row=picks[i];if(!Array.isArray(row)||row.length!==3)return null;
  const [pi,si,id]=row;if(!Number.isInteger(pi)||pi<0||pi>=5||!Number.isInteger(si)||si<0||si>=8||mask&(1<<si)||ids.has(id))return null;
  const slate=v.rounds[i],opts=slate.slice(0,5);
  if(slate.length===6){const slot=opts.findIndex(p=>!p.a.some((a,j)=>a!==null&&!(mask&(1<<j))));if(slot>=0)opts[slot]=slate[5]}
  const p=opts[pi];if(!p||p.id!==id||p.a[si]===null)return null;
  raw+=p.a[si]*v.weights[si]/100;mask|=1<<si;ids.add(id);
 }
 return Math.abs(raw-v.best)<1e-8?100:Number(Math.min(99.99,Math.max(0,v.best>0?raw/v.best*100:0)).toFixed(2));
}
export async function statReplicaCommunity(request,db){
 if(!db)return json({error:'Community database not configured'},503);
 const u=new URL(request.url);
 try{
 if(request.method==='POST'){
  if(request.headers.get('Origin')!==u.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Invalid origin or content type'},403);
  const raw=await request.text();if(raw.length>4096)return json({error:'Too large'},413);
  let p;try{p=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
  const v=entry(p);if(!v||p.day!==today()||typeof p.id!=='string'||!uuid.test(p.id))return json({error:'Invalid result'},400);
  const score=verifiedScore(v,p.picks);if(score===null)return json({error:'Invalid picks'},400);
  const r=await db.prepare("INSERT OR IGNORE INTO community_results(browser_id,day,game,position,challenge_hash,score) VALUES(?,?,?,'ALL',?,?)").bind(p.id,p.day,p.game,v.id,score).run();
  return json({inserted:r.meta.changes===1,score});
 }
 if(request.method!=='GET')return json({error:'Method not allowed'},405);
 const p=Object.fromEntries(u.searchParams),v=entry(p),score=Number(p.score);
 if(!v||p.score===undefined||p.score===''||!Number.isFinite(score)||score<0||score>100)return json({error:'Invalid challenge'},400);
 if(p.day<new Date(Date.now()-90*86400000).toISOString().slice(0,10))return json({error:'Archive expired'},410);
 const {results}=await db.prepare("SELECT score,COUNT(*) AS n FROM community_results WHERE day=? AND game=? AND position='ALL' AND challenge_hash=? GROUP BY score").bind(p.day,p.game,v.id).all();
 let count=0,total=0,atOrBelow=0;const counts=Array(7).fill(0);
 for(const r of results){const s=Number(r.score),n=Number(r.n);if(!Number.isFinite(s)||s<0||s>100||!Number.isSafeInteger(n)||n<1)continue;count+=n;total+=s*n;if(s<=score)atOrBelow+=n;counts[s===100?6:s<50?0:s<60?1:s<70?2:s<80?3:s<90?4:5]+=n}
 return json({count,average:count?total/count:null,atOrBelow,counts});
 }catch(e){console.error('Stat Replica community request failed',String(e));return json({error:'Community results unavailable'},503)}
}
