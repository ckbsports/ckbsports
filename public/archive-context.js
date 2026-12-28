/* CKBsports: past challenge routing and isolated practice storage. */
(()=>{
 const q=new URLSearchParams(location.search),d=q.get('day'),now=new Date(Date.now()-18000000).toISOString().slice(0,10),game=location.pathname.replace(/^\//,'').replace(/\.html$/,'');
 const validDay=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString().slice(0,10)===x&&x<=now;
 const archived=validDay(d)&&d<now;
 window.ckbRouteGame=(target,mode='daily')=>{
  const past=mode==='daily'&&validDay(target)&&target<now;
  if(!archived&&!past||archived&&past&&target===d)return false;
  const url=new URL(location.pathname,location.origin);
  url.searchParams.set('mode',mode);
  if(past)url.searchParams.set('day',target);
  location.assign(url.href);
  return true;
 };
 if(!archived)return;
 window.ckbArchiveDay=d;window.ckbPracticeReplay=!!q.get('replay');
 const replay=q.get('replay'),prefix='ckb-replay:'+game+':'+d+':'+(replay||'')+':',proto=Storage.prototype,get=proto.getItem,set=proto.setItem,del=proto.removeItem;
 const shared=k=>/^(ckbGameTheme|ckb-recording-mode-v1|ckbsports-sound-enabled|ckb-community-enabled-v1|ckb-community-id-v1|ckb-shared-stats-v1)$/.test(k)||/privacy|consent|analytics|tutorial|cookie|v2-seen-/i.test(k);
 const session=k=>/-session$/.test(k);
 proto.getItem=function(k){k=String(k);if(this!==localStorage)return get.call(this,k);if(replay&&!shared(k))return get.call(this,prefix+k);if(session(k))return get.call(this,'ckb-archive-session:'+game+':'+d+':'+k);return get.call(this,k)};
 proto.setItem=function(k,v){k=String(k);if(this!==localStorage)return set.call(this,k,v);if(k==='ckb-daily-streak-ledger-v2')return;if(replay&&!shared(k))return set.call(this,prefix+k,v);if(session(k))return set.call(this,'ckb-archive-session:'+game+':'+d+':'+k,v);return set.call(this,k,v)};
 proto.removeItem=function(k){if(this!==localStorage)return del.call(this,k);if(replay&&!shared(k))return del.call(this,prefix+k);if(session(k))return del.call(this,'ckb-archive-session:'+game+':'+d+':'+k);return del.call(this,k)};
 const f=window.fetch;window.fetch=function(input,init){const u=new URL(typeof input==='string'?input:input.url||String(input),location.href);if(u.origin===location.origin&&(/^\/api\/.*community$/.test(u.pathname))&&(init?.method||input?.method||'GET').toUpperCase()!=='GET')return Promise.resolve(new Response(JSON.stringify({ok:true,inserted:false}),{headers:{'Content-Type':'application/json'}}));return f.call(this,input,init)};
 document.addEventListener('DOMContentLoaded',()=>{const bar=document.createElement('aside');bar.style.cssText='position:relative;z-index:2;margin:8px auto;padding:10px 14px;max-width:1100px;display:flex;justify-content:space-between;gap:12px;align-items:center;border:1px solid #8886;border-radius:9px;font:600 12px Arial;color:inherit;background:#8881';bar.innerHTML='<span>'+ (replay?'Practice replay · original saved result preserved':'Archive challenge')+' · '+d+'</span><a style="color:inherit" href="/archive?date='+d+'">Back to archive</a>';document.body.prepend(bar);});
})();
