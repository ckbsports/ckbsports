import {sniperV2Community} from './stat-sniper-v2-community.mjs';
import {statReplicaCommunity} from './stat-replica-community.mjs';
import {insightsHistory} from './insights-history.mjs';
import {nbaOhtgCommunity} from './nba-one-has-to-go-community.mjs';
import {salaryCapV2Community} from './salary-cap-v2-community.mjs';
import {nameRushCommunity} from './name-rush-community.mjs';
import {top10Community} from './top-10-community.mjs';
import {nbaTop10Community} from './nba-top-10-community.mjs';
const currentDay=()=>new Date(Date.now()-18000000).toISOString().slice(0,10);
const maxScore=g=>g==='salary-cap'?1000:100;
const scored=g=>g==='salary-cap'||g==='stat-sniper';
const games=['one-has-to-go','one-has-to-go-prompt-v1','stat-sniper','start-bench-cut','salary-cap'];
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function valid(p){return games.includes(p.game)&&(p.game==='salary-cap'?p.position==='DRAFT':['QB','RB','WR'].includes(p.position))&&/^\d{4}-\d{2}-\d{2}$/.test(p.day)&&Number.isFinite(Date.parse(p.day+'T00:00:00Z'))&&p.day<=currentDay()&&/^[0-9a-f]{64}$/.test(p.hash)}
const isIndex=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
export async function community(request,db){const u=new URL(request.url);if(!db)return json({error:'Database not configured'},503);try{
 if(request.method==='POST'){
  if(request.headers.get('Origin')!==u.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Invalid origin or content type'},403);
  const body=await request.text();if(body.length>4096)return json({error:'Too large'},413);let p;try{p=JSON.parse(body)}catch{return json({error:'Invalid JSON'},400)}
  if(!p||!valid(p)||p.day!==currentDay()||!/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(p.id||''))return json({error:'Invalid result'},400);
  let score=null,vote=null,votes=null;if(scored(p.game)){if(typeof p.score!=='number'||!Number.isFinite(p.score)||p.score<0||p.score>maxScore(p.game))return json({error:'Invalid score'},400);score=p.game==='salary-cap'?Math.round(p.score):Math.round(p.score*100)/100}else if(p.game==='one-has-to-go'||p.game==='one-has-to-go-prompt-v1'){if(!isIndex(p.vote,12))return json({error:'Invalid vote'},400);vote=p.vote}else{if(!Array.isArray(p.votes)||p.votes.length!==3||!p.votes.every(r=>Array.isArray(r)&&r.length===3&&r.every(x=>isIndex(x,3))&&new Set(r).size===3))return json({error:'Invalid choices'},400);votes=JSON.stringify(p.votes)}
  const result=await db.prepare('INSERT OR IGNORE INTO community_results (browser_id,day,game,position,challenge_hash,score,vote,votes) VALUES (?,?,?,?,?,?,?,?)').bind(p.id,p.day,p.game,p.position,p.hash,score,vote,votes).run();return json({inserted:result.meta.changes===1});
 }
 if(request.method!=='GET')return json({error:'Method not allowed'},405);const p=Object.fromEntries(u.searchParams);if(!valid(p))return json({error:'Invalid challenge'},400);const cutoff=new Date(Date.now()-90*86400000).toISOString().slice(0,10);if(p.day<cutoff)return json({error:'Archive expired'},410);const args=[p.day,p.game,p.position,p.hash];const where='day=? AND game=? AND position=? AND challenge_hash=?';
 if(scored(p.game)){const score=Number(p.score),max=maxScore(p.game);if(!Number.isFinite(score)||score<0||score>max)return json({error:'Invalid comparison score'},400);const summary=await db.prepare(`SELECT COUNT(*) AS count, AVG(score) AS average, SUM(CASE WHEN score=? THEN 1 ELSE 0 END) AS perfect, SUM(CASE WHEN score<=? THEN 1 ELSE 0 END) AS atOrBelow FROM community_results WHERE ${where}`).bind(max,score,...args).first();const {results}=await db.prepare(`SELECT MIN(9,CAST(score*10.0/? AS INTEGER)) AS bin,COUNT(*) AS n FROM community_results WHERE ${where} GROUP BY bin`).bind(max,...args).all();const bins=Array(10).fill(0);for(const r of results)bins[r.bin]=r.n;return json({...summary,bins})}
 const {count}=await db.prepare(`SELECT COUNT(*) AS count FROM community_results WHERE ${where}`).bind(...args).first();const sql=(p.game==='one-has-to-go'||p.game==='one-has-to-go-prompt-v1')?`SELECT vote AS name,COUNT(*) AS n FROM community_results WHERE ${where} GROUP BY vote ORDER BY n DESC,name LIMIT 30`:`SELECT CAST(r.key AS INTEGER) AS round,CAST(v.key AS INTEGER) AS role,v.value AS name,COUNT(*) AS n FROM community_results,json_each(votes) r,json_each(r.value) v WHERE ${where} GROUP BY round,role,name ORDER BY round,role,n DESC,name LIMIT 27`;const {results}=await db.prepare(sql).bind(...args).all();if(p.game==='start-bench-cut'){const {results:lineups}=await db.prepare(`SELECT CAST(r.key AS INTEGER) AS round,r.value AS lineup,COUNT(*) AS n FROM community_results,json_each(votes) r WHERE ${where} GROUP BY round,lineup ORDER BY round,n DESC`).bind(...args).all();const {results:completeLineups}=await db.prepare(`SELECT votes AS lineup,COUNT(*) AS n FROM community_results WHERE ${where} GROUP BY votes`).bind(...args).all();return json({count,votes:results,lineups,completeLineups})}return json({count,votes:results});
 }catch(e){console.error('community request failed',String(e));return json({error:'Community service unavailable'},503)}}
import {services,cleanup} from './site-services.mjs';
export default {async fetch(request,env){
 if(new URL(request.url).pathname==='/api/stat-sniper-v2-community')return sniperV2Community(request,env.COMMUNITY_DB);
 if(new URL(request.url).pathname==='/api/stat-replica-community')return statReplicaCommunity(request,env.COMMUNITY_DB);
 if(new URL(request.url).pathname==='/api/insights-history')return insightsHistory(request,env.COMMUNITY_DB);
 if(['/api/feedback','/api/insights','/api/connections-community'].includes(new URL(request.url).pathname))return services(request,env.COMMUNITY_DB);
 if(new URL(request.url).pathname==='/api/salary-cap-v2-community')return salaryCapV2Community(request,env.COMMUNITY_DB);if(new URL(request.url).pathname==='/api/nba-top-10-community')return nbaTop10Community(request,env.COMMUNITY_DB);if(new URL(request.url).pathname==='/api/top-10-community')return top10Community(request,env.COMMUNITY_DB);if(new URL(request.url).pathname==='/api/name-rush-community')return nameRushCommunity(request,env.COMMUNITY_DB);if(new URL(request.url).pathname==='/api/nba-one-has-to-go-community')return nbaOhtgCommunity(request,env.COMMUNITY_DB);if(new URL(request.url).pathname==='/api/community')return community(request,env.COMMUNITY_DB);return env.ASSETS.fetch(request)},async scheduled(event,env,ctx){ctx.waitUntil(cleanup(env.COMMUNITY_DB));ctx.waitUntil(env.COMMUNITY_DB.prepare("DELETE FROM community_results WHERE day < date('now','-90 days')").run())}};
