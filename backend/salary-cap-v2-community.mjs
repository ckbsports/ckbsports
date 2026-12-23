import {DAYS} from './salary-cap-v2-schedule.mjs';
const today=()=>new Date(Date.now()-18000000).toISOString().slice(0,10);
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const POS=['QB','RB','WR'],N={QB:1,RB:2,WR:2},B=[0,600,700,800,850,900,950,1000];
const valid=(p)=>p&&typeof p.day==='string'&&Object.hasOwn(DAYS,p.day)&&p.day<=today()&&p.challenge===DAYS[p.day].id;
const pair=a=>a.flatMap((x,i)=>a.slice(i+1).map(y=>[x,y]));
const spend=(c,ids)=>ids.reduce((s,i)=>s+c.players[i][2],0),value=(c,ids)=>ids.reduce((s,i)=>s+c.players[i][3],0);
const allowed=(c,ids)=>spend(c,ids)<=c.cap&&(!c.diverse||new Set(ids.map(i=>c.players[i][1])).size===ids.length);
export function validateDraft(c,ids){
 if(!Array.isArray(ids)||ids.length>5||ids.some(i=>!Number.isInteger(i)||i<0||i>=c.players.length)||new Set(ids).size!==ids.length||!allowed(c,ids))return null;
 let locked=[];
 for(const p of POS){
  const group=ids.filter(i=>c.players[i][0]===p);if(group.length>N[p])return null;
  locked.push(...group);
  if(group.length<N[p]&&c.players.some((a,i)=>a[0]===p&&!locked.includes(i)&&allowed(c,[...locked,i])))return null;
 }
 const g=POS.map(p=>c.players.map((a,i)=>a[0]===p?i:-1).filter(i=>i!==-1));let best=0;
 for(const q of g[0])for(const r of pair(g[1]))for(const w of pair(g[2])){const a=[q,...r,...w];if(allowed(c,a))best=Math.max(best,value(c,a))}
 if(!best)return null;
 const v=value(c,ids);return {score:ids.length===5&&v===best?1000:Math.min(999,Math.max(0,Math.round(v/best*1000))),spend:spend(c,ids)};
}
export async function salaryCapV2Community(request,db){
 if(!db)return json({error:'Community unavailable'},503);
 const u=new URL(request.url);
 try{
  if(request.method==='POST'){
   if(request.headers.get('Origin')!==u.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Invalid origin or content type'},403);
   const raw=await request.text();if(raw.length>4096)return json({error:'Too large'},413);
   let p;try{p=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
   if(!valid(p)||p.day!==today()||!uuid.test(p.id||''))return json({error:'Invalid challenge'},400);
   const result=validateDraft(DAYS[p.day],p.picks);if(!result)return json({error:'Invalid draft'},400);
   const r=await db.prepare("INSERT OR IGNORE INTO community_results(browser_id,day,game,position,challenge_hash,score,vote,votes) VALUES(?,?,'salary-cap-v2','DRAFT',?,?,?,?)").bind(p.id,p.day,p.challenge,result.score,String(result.spend),JSON.stringify(p.picks)).run();
   return json({inserted:r.meta.changes===1});
  }
  if(request.method!=='GET')return json({error:'Method not allowed'},405);
  const p=Object.fromEntries(u.searchParams);if(!valid(p))return json({error:'Invalid challenge'},400);
  const c=DAYS[p.day];const cutoff=new Date(Date.now()-90*86400000).toISOString().slice(0,10);if(p.day<cutoff)return json({error:'Archive expired'},410);
  const where="day=? AND game='salary-cap-v2' AND position='DRAFT' AND challenge_hash=?";
  const args=[p.day,p.challenge];
  const scores=await db.prepare("SELECT score,COUNT(*) AS n FROM community_results WHERE "+where+" GROUP BY score").bind(...args).all();
  const avg=await db.prepare("SELECT AVG(CAST(vote AS REAL)) AS budget FROM community_results WHERE "+where).bind(...args).first();
  const picks=await db.prepare("SELECT CAST(j.value AS INTEGER) AS id,COUNT(*) AS n FROM community_results,json_each(community_results.votes) j WHERE "+where+" GROUP BY CAST(j.value AS INTEGER)").bind(...args).all();
  const freq=Array(c.players.length).fill(0),hist=Array(8).fill(0),distribution=[];
  for(const r of scores.results){const n=Number(r.n),s=Number(r.score);if(Number.isInteger(s)&&s>=0&&s<=1000&&Number.isSafeInteger(n)&&n>0){hist[B.findLastIndex(v=>s>=v)]+=n;distribution.push([s,n])}}
  for(const r of picks.results){const i=Number(r.id),n=Number(r.n);if(Number.isInteger(i)&&i>=0&&i<freq.length&&Number.isSafeInteger(n)&&n>=0)freq[i]=n}
  return json({count:distribution.reduce((t,r)=>t+r[1],0),distribution,hist,freq,budget:Number(avg?.budget)||0});
 }catch(e){console.error('Salary Cap community unavailable',String(e));return json({error:'Community results unavailable'},503)}
}
