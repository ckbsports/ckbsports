// Read-only aggregate API. Same existing D1 binding; no new tables or writes.
const send=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const day=()=>new Date(Date.now()-18000000).toISOString().slice(0,10);
const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(Date.parse(s)).toISOString().slice(0,10)===s;
const shift=(s,n)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10);
const games="'one-has-to-go','one-has-to-go-prompt-v1','stat-sniper','stat-sniper-v2','start-bench-cut','salary-cap','salary-cap-v2','connections','name-rush','top-10','nba-top-10','nba-one-has-to-go','stat-replica','nba-stat-replica'";
export async function insightsHistory(request,db){
 if(request.method!=='GET')return send({error:'Method not allowed'},405);
 if(!db)return send({error:'Community unavailable'},503);
 const p=new URL(request.url).searchParams, end=p.get('end')||day(),start=p.get('start')||(date(end)?shift(end,-29):''),detail=p.get('detail');
 const today=day(),cutoff=shift(today,-90);
 if(!date(start)||!date(end)||start>end||end>today||Date.parse(end)-Date.parse(start)>29*86400000||detail!==null&&(!date(detail)||detail<start||detail>end))return send({error:'Invalid date range'},400);
 if(end<cutoff)return send({end,rows:[],scores:[],votes:[],labels:[]});
 try{
 const lo=start<cutoff?cutoff:start;
 const rows=(await db.prepare(`SELECT day,game,position,challenge_hash AS hash,COUNT(*) AS attempts,AVG(score) AS average FROM community_results WHERE day BETWEEN ? AND ? AND game IN (${games}) GROUP BY day,game,position,challenge_hash`).bind(lo,end).all()).results;
 if(!detail||detail<cutoff)return send({end,rows,scores:[],votes:[],labels:[]});
 const scores=(await db.prepare(`SELECT game,day,position,challenge_hash AS hash,score,COUNT(*) AS n FROM community_results WHERE day=? AND score IS NOT NULL AND game IN (${games}) GROUP BY game,position,challenge_hash,score`).bind(detail).all()).results;
 const votes=(await db.prepare(`SELECT game,day,position,challenge_hash AS hash,vote,votes,COUNT(*) AS n FROM community_results WHERE day=? AND game IN ('one-has-to-go','one-has-to-go-prompt-v1','nba-one-has-to-go','start-bench-cut','salary-cap-v2') AND (vote IS NOT NULL OR votes IS NOT NULL) GROUP BY game,position,challenge_hash,vote,votes`).bind(detail).all()).results;
 return send({end,rows,scores,votes,labels:[]});
 }catch(e){console.error('Insights aggregation failed',String(e));return send({error:'Community unavailable'},503)}
}
