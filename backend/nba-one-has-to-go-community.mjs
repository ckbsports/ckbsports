import {challengeForDay,dayNow} from '../public/nba-ohtg-engine.mjs';
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const valid=p=>{if(!p||typeof p.day!=='string'||p.day>dayNow()||typeof p.challenge!=='string')return null;const c=challengeForDay(p.day);return c&&p.challenge===c.id?c:null};
export async function nbaOhtgCommunity(request,db){
 if(!db)return json({error:'Database not configured'},503);
 const u=new URL(request.url);
 try{
  if(request.method==='POST'){
   if(request.headers.get('Origin')!==u.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Invalid origin or content type'},403);
   const raw=await request.text();if(raw.length>4096)return json({error:'Too large'},413);
   let p;try{p=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
   const c=valid(p);if(!c||p.day!==dayNow()||typeof p.id!=='string'||!uuid.test(p.id)||typeof p.vote!=='string'||!c.ids.includes(p.vote))return json({error:'Invalid result'},400);
   const result=await db.prepare("INSERT OR IGNORE INTO community_results(browser_id,day,game,position,challenge_hash,vote) VALUES(?,?,'nba-one-has-to-go','ALL',?,?)").bind(p.id,p.day,p.challenge,p.vote).run();
   return json({inserted:result.meta.changes===1});
  }
  if(request.method!=='GET')return json({error:'Method not allowed'},405);
  const p=Object.fromEntries(u.searchParams),c=valid(p);if(!c)return json({error:'Invalid challenge'},400);
  if(p.day<new Date(Date.now()-90*86400000).toISOString().slice(0,10))return json({error:'Archive expired'},410);
  const {results}=await db.prepare("SELECT vote,COUNT(*) AS n FROM community_results WHERE day=? AND game='nba-one-has-to-go' AND position='ALL' AND challenge_hash=? GROUP BY vote").bind(p.day,p.challenge).all();
  const counts=c.ids.map(id=>{const n=Number(results.find(r=>r.vote===id)?.n||0);return Number.isSafeInteger(n)&&n>=0?n:0});
  return json({count:counts.reduce((a,b)=>a+b,0),counts});
 }catch(e){console.error('NBA One Has To Go community request failed',String(e));return json({error:'Community results unavailable'},503)}
}
