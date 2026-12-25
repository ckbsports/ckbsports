import {DAYS} from './nba-top-10-schedule.mjs';
const today=()=>new Date(Date.now()-18000000).toISOString().slice(0,10);
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
// Omitted mode is reserved for existing clients and pre-upgrade saves.
const group=p=>p.mode ? p.challenge+'|v5|'+p.mode : p.challenge;
function valid(p){return p&&(!Object.hasOwn(p,"mode")||["standard","expert"].includes(p.mode))&&typeof p.day==='string'&&Object.hasOwn(DAYS,p.day)&&p.day<=today()&&p.challenge===DAYS[p.day]}
export async function nbaTop10Community(request,db){
 if(!db)return json({error:'Community database not configured'},503);
 const u=new URL(request.url);
 try{
  if(request.method==='POST'){
   if(request.headers.get('Origin')!==u.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Invalid origin or content type'},403);
   const raw=await request.text();if(raw.length>4096)return json({error:'Too large'},413);
   let p;try{p=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
   if(!valid(p)||p.day!==today()||typeof p.id!=='string'||!uuid.test(p.id)||!Array.isArray(p.found)||p.found.length>10||p.found.some(n=>!Number.isInteger(n)||n<1||n>10)||new Set(p.found).size!==p.found.length)return json({error:'Invalid result'},400);
   const r=await db.prepare("INSERT OR IGNORE INTO community_results(browser_id,day,game,position,challenge_hash,score,votes) VALUES(?,?,'nba-top-10','ALL',?,?,?)").bind(p.id,p.day,group(p),p.found.length,JSON.stringify(p.found)).run();
   return json({inserted:r.meta.changes===1});
  }
  if(request.method!=='GET')return json({error:'Method not allowed'},405);
  const p=Object.fromEntries(u.searchParams);if(!valid(p))return json({error:'Invalid challenge'},400);
  const cutoff=new Date(Date.now()-90*86400000).toISOString().slice(0,10);if(p.day<cutoff)return json({error:'Archive expired'},410);
  const grouped=await db.prepare("SELECT score,COUNT(*) AS n FROM community_results WHERE day=? AND game='nba-top-10' AND position='ALL' AND challenge_hash=? GROUP BY score").bind(p.day,group(p)).all();
  const histogram=Array(11).fill(0);for(const r of grouped.results){const i=Number(r.score),n=Number(r.n);if(Number.isInteger(i)&&i>=0&&i<=10&&Number.isSafeInteger(n)&&n>=0)histogram[i]=n}
  const picked=await db.prepare("SELECT CAST(j.value AS INTEGER) AS rank,COUNT(*) AS n FROM community_results,json_each(community_results.votes) j WHERE day=? AND game='nba-top-10' AND position='ALL' AND challenge_hash=? GROUP BY rank").bind(p.day,group(p)).all();
  const counts=Array(10).fill(0);for(const r of picked.results){const i=Number(r.rank),n=Number(r.n);if(Number.isInteger(i)&&i>=1&&i<=10&&Number.isSafeInteger(n)&&n>=0)counts[i-1]=n}
  return json({mode:p.mode||'historical',count:histogram.reduce((a,b)=>a+b,0),histogram,counts});
 }catch{return json({error:'Community results unavailable'},503)}
}
