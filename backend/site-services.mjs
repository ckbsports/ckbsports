const send=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
const day=()=>new Date(Date.now()-18e6).toISOString().slice(0,10)
const schema="CREATE TABLE IF NOT EXISTS site_feedback(id INTEGER PRIMARY KEY,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,topic TEXT NOT NULL,page TEXT NOT NULL,message TEXT NOT NULL,email TEXT NOT NULL)"
export async function services(req,db){
 try{
 const u=new URL(req.url)
 if(u.pathname==='/api/insights'){
 if(req.method!=='GET')return send({},405)
 const {results}=await db.prepare('SELECT game,COUNT(*) AS attempts FROM community_results WHERE day=? GROUP BY game').bind(day()).all()
 return send(results)
 }
 if(req.method!=='POST')return send({},405)
 if(req.headers.get('Origin')!==u.origin||req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return send({},403)
 if(Number(req.headers.get('Content-Length'))>12000)return send({},413)
 const reader=req.body?.getReader();if(!reader)return send({},400)
 let bytes=0,s='',decoder=new TextDecoder()
 while(true){const a=await reader.read();if(a.done)break;bytes+=a.value.length;if(bytes>12000){await reader.cancel();return send({},413)}s+=decoder.decode(a.value,{stream:true})}
 let d;try{d=JSON.parse(s+decoder.decode())}catch{return send({},400)}
 if(!d||typeof d!=='object')return send({},400)
 if(u.pathname==='/api/connections-community'){
 if(d.day!==day()||typeof d.id!=='string'||!/^([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.test(d.id)||!Number.isInteger(d.groups)||d.groups<0||d.groups>4)return send({},400)
 await db.prepare("INSERT OR IGNORE INTO community_results(browser_id,day,game,position,challenge_hash,score) VALUES(?,?,'connections','ALL',?,?)").bind(d.id,d.day,'connections-'+d.day,d.groups).run()
 return send({ok:true})
 }
 const {topic,page,message,email}=d
 if(!['Suggestion','Bug report','Other'].includes(topic)||typeof page!=='string'||!/^[a-z0-9-]{1,40}$/.test(page)||typeof message!=='string'||!message.trim()||message.length>1500||typeof email!=='string'||email.length>254||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||d.website)return send({},400)
 await db.prepare(schema).run()
 const result=await db.prepare("INSERT INTO site_feedback(topic,page,message,email) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM site_feedback WHERE created_at>=datetime('now','-1 minute'))<30 AND NOT EXISTS(SELECT 1 FROM site_feedback WHERE message=? AND created_at>=datetime('now','-1 minute'))").bind(topic,page,message.trim(),email,message.trim()).run()
 return result.meta.changes?send({ok:true},201):send({},429)
 }catch{return send({error:'Service unavailable'},503)}
}
export async function cleanup(db){
 await db.prepare(schema).run()
 await db.prepare("DELETE FROM site_feedback WHERE created_at < datetime('now','-180 days')").run()
}
