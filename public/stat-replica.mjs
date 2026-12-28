import {offsetFor,eligible,rate,maskFrom,roundedScore,optionsForRound,challenge,optimal} from './stat-replica-engine.mjs';
import {CATALOG} from './stat-replica-catalog.mjs';
const today=()=>new Date(Date.now()-18000000).toISOString().slice(0,10);
const slug=location.pathname.includes('nba-stat-replica')?'nba-stat-replica':'stat-replica';
const prefix='ckb-'+slug+'-v1', archived=!!window.ckbArchiveDay;
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=(x,d)=>Number(x).toLocaleString('en-US',{maximumFractionDigits:d?.decimals||0,minimumFractionDigits:d?.decimals||0})+(d?.unit||''),pct=x=>x.toFixed(2)+'%',season=p=>p.sport==='NBA'?(p.season-1)+'–'+String(p.season).slice(-2):String(p.season);
let activeChallengeId='',revisionNotice=false;
let sport=slug.startsWith('nba')?'NBA':'NFL',mode='Daily',board,best,history=[],pi=null,si=null,locked=false,done=false,day=today(),seed='',targetIndex=0,saveOK=true;
const store=(k,v)=>{try{localStorage.setItem(k,v)}catch{saveOK=false;showSaveWarning()}},read=k=>{try{return localStorage.getItem(k)}catch{saveOK=false;return null}};
const saveKey=()=>prefix+'-daily-'+day+'-ALL';
function showSaveWarning(){if($('saveWarning'))$('saveWarning').hidden=saveOK}
const photo=p=>'<span class="photo">'+window.ckbHeadshots.html({id:p.id,name:p.name,team:p.team,pos:p.pos,sport:p.sport,season:p.season,nbaId:p.nbaId,primary:p.primary})+'</span>';
function start(){
 day=window.ckbArchiveDay||today();const offset=offsetFor(day);let v=null;
 if(!CATALOG[slug][day]){ $('banner').hidden=true;$('game').hidden=true;$('result').hidden=false;$('result').textContent='No Stat Replica challenge scheduled for this date. Check the archive for previous games.';return;}

 try{
  v=JSON.parse(read(saveKey()));

 }catch{}
 seed=day;
 targetIndex=offset;
 const entry=CATALOG[slug][day];
 const legacy=!!entry.legacyId&&v?.done===true&&Array.isArray(v.history)&&v.history.length===8&&(!v.challengeId||v.challengeId===entry.legacyId)&&v.seed===seed&&v.targetIndex===targetIndex;
 activeChallengeId=legacy?entry.legacyId:entry.id;
 revisionNotice=false;
 if(entry.legacyId&&v&&!legacy&&v.challengeId!==activeChallengeId){
  if(v.history?.length||v.pi!=null||v.si!=null){store(prefix+'-prior-board-'+day,JSON.stringify(v));revisionNotice=true;}
  v=null;
 }
 board=challenge(sport,seed,targetIndex,legacy);best=optimal(board);history=[];pi=null;si=null;locked=false;done=false;
 if(v&&v.seed===seed&&v.targetIndex===targetIndex&&Array.isArray(v.history)&&v.history.length<=8){
  let seen=new Set(),mask=0;
  for(const h of v.history){let p=optionsForRound(board,history.length,mask)[h.pi],d=board.defs[h.si];if(!p||!d||p.id!==h.id||seen.has(p.id)||mask&(1<<h.si)||!eligible(p,d))break;seen.add(p.id);mask|=1<<h.si;history.push({pi:h.pi,si:h.si,id:p.id,accuracy:rate(p.stats[d.key],d)});}
  locked=history.length===v.history.length&&history.length>0&&v.locked===true;done=history.length===8&&!locked;
  if(locked){pi=history.at(-1).pi;si=history.at(-1).si}else if(!done&&history.length===v.history.length){let opts=optionsForRound(board,history.length,mask);pi=Number.isInteger(v.pi)&&opts[v.pi]?v.pi:null;si=Number.isInteger(v.si)&&board.defs[v.si]&&!(mask&(1<<v.si))?v.si:null;if(pi!==null&&si!==null&&!eligible(opts[pi],board.defs[si]))si=null}
 }
 completionAt=done&&typeof v?.at==='string'?v.at:null;persist();render();showSaveWarning();
}
let completionAt=null;
function persist(){
 if(done&&!completionAt)completionAt=new Date().toISOString();
 store(saveKey(),JSON.stringify({seed,targetIndex,challengeId:activeChallengeId,history,locked,pi,si,done,score:done?score():null,position:'ALL',mode:'ALL',at:completionAt}));
 if(done&&!window.ckbPracticeReplay){let h;try{h=JSON.parse(read(prefix+'-history'))||[]}catch{h=[]}if(!Array.isArray(h))h=[];if(!h.some(x=>x.date===day)){h.push({id:activeChallengeId,date:day,at:completionAt,score:score(),mode:'ALL',kind:archived?'archive':'daily'});store(prefix+'-history',JSON.stringify(h));}}
}
function observe(){window.ckbAnalytics?.observe(activeChallengeId,archived?'archive':'daily','ALL',history.length,done,done?score():undefined,done?score()===100:undefined,{puzzle_date:day});}

function used(){return new Set(history.map(h=>h.id))}
function chosen(r){return board.rounds[r].find(p=>p.id===history[r].id)}
function filled(){return new Set(history.map(h=>h.si))}
function raw(){return history.reduce((a,h)=>a+h.accuracy*board.defs[h.si].weight/100,0)}
function score(){return roundedScore(raw(),best.value,history.length===8)}
// During play, average only the completed statistics, using their existing weights.
function currentAccuracy(){
 const weights=history.reduce((sum,h)=>sum+board.defs[h.si].weight,0);
 return weights?Math.max(0,Math.min(100,history.reduce((sum,h)=>sum+h.accuracy*board.defs[h.si].weight,0)/weights)):null;
}
function selectRender(selector){persist();render();let el=typeof document.querySelector==='function'?document.querySelector(selector):null;if(el&&!el.disabled)el.focus({preventScroll:true})}
function render(){
 observe();document.title=sport+' Stat Replica – Daily Sports Trivia | CKBsports';$('gameTitle').textContent=sport+' Stat';
 const round=history.length-(locked?1:0),r=Math.min(round,7),t=board.target,defs=board.defs,opts=optionsForRound(board,r,maskFrom(history.slice(0,r))),usedIds=used(),slots=filled();
 $('dailySport').textContent=sport+' · DAILY'; $('dailyDate').textContent=new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})+' · #'+Math.max(1,offsetFor(day)+1);
 $('banner').className='banner '+(done?' complete':'');$('banner').innerHTML=photo(t)+'<div><small>'+'TARGET SEASON'+'</small><h2>'+esc(t.name)+'</h2><span class="pill">'+season(t)+' · '+esc(t.team)+' · '+esc(t.pos)+'</span></div>'+(done?'':'<div class="total"><small>LIVE ACCURACY</small><strong>'+(currentAccuracy()===null?'—':pct(currentAccuracy()))+'</strong><small>'+history.length+' / 8 stats filled</small><div class="progress">'+Array.from({length:8},(_,i)=>'<i class="'+(i<history.length?'done':'')+'"></i>').join('')+'</div></div>');
 if(done){results();return}
 $('banner').hidden=false;$('game').hidden=false;$('result').hidden=true;
 $('stats').innerHTML=defs.map((d,i)=>{let ix=history.findIndex(h=>h.si===i),h=history[ix],p=h&&chosen(ix),off=locked||!!h;return '<button class="stat '+(h?'filled':si===i?'chosen':'')+'" data-stat="'+i+'" aria-pressed="'+(si===i)+'" '+(off?'disabled':'')+'><span>'+esc(d.label)+'</span><b>'+num(d.target,d)+'</b>'+(h?'<small>'+esc(p.name)+' · '+num(p.stats[d.key],d)+' · '+pct(h.accuracy)+'</small>':(off&&!locked?'<small>Ineligible</small>':''))+'</button>'}).join('');
 $('roundTitle').textContent='Round '+(r+1)+' of 8';$('roundHint').textContent=locked?'Selection locked. Review your result.':revisionNotice&&!history.length?'Player choices were corrected. Your earlier unfinished attempt was saved separately. Select a player and any open statistic.':'Select a player and any open statistic.';
 $('candidates').innerHTML=opts.map((p,i)=>{let previous=usedIds.has(p.id)&&!(locked&&i===pi),off=locked||previous;return '<button class="candidate '+(pi===i?'chosen':'')+'" data-pick="'+i+'" aria-pressed="'+(pi===i)+'" '+(off?'disabled':'')+'>'+photo(p)+'<span class="candidate-info"><strong>'+esc(p.name)+'</strong><small class="candidate-season">'+season(p)+'</small><small class="candidate-team">'+esc(p.team)+'</small></span>'+(si!==null&&!eligible(p,defs[si])&&!locked?'<small class="candidate-eligibility">Choose another stat</small>':'')+'</button>'}).join('');
 $('stats').querySelectorAll('[data-stat]').forEach(b=>b.onclick=()=>{si=si===+b.dataset.stat?null:+b.dataset.stat;if(si!==null&&pi!==null&&!eligible(opts[pi],defs[si]))pi=null;selectRender('[data-stat="'+b.dataset.stat+'"]')});
 $('candidates').querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{pi=pi===+b.dataset.pick?null:+b.dataset.pick;if(pi!==null&&si!==null&&!eligible(opts[pi],defs[si]))si=null;selectRender('[data-pick="'+b.dataset.pick+'"]')});
 let pick=pi===null?null:opts[pi],d=si===null?null:defs[si];
 $('selection').hidden=locked;$('selection').innerHTML='<div class="row"><div><h3>'+(pick?esc(pick.name)+' · '+season(pick):'Select a player')+'</h3><p class="muted">'+(d?esc(d.label)+' · Target '+num(d.target,d):'Select any unfilled statistic from the board.')+'</p></div>'+(pi!==null||si!==null?'<button id="clear">Clear</button>':'')+'</div><button id="lock" class="primary wide" '+(!pick||!d||!eligible(pick,d)?'disabled':'')+'>Lock in selection</button>';
 $('clear')?.addEventListener('click',()=>{pi=null;si=null;persist();render()});$('lock').onclick=()=>{if(!pick||!d||locked||usedIds.has(pick.id)||slots.has(si)||!eligible(pick,d))return;history.push({pi,si,id:pick.id,accuracy:rate(pick.stats[d.key],d)});locked=true;persist();render();$('reveal').focus()};
 $('reveal').hidden=!locked;if(locked){let a=history.at(-1);$('reveal').innerHTML='<h3>'+esc(pick.name)+' · '+esc(d.label)+'</h3><div class="numbers"><div><small>Target</small><strong>'+num(d.target,d)+'</strong></div><div><small>Actual</small><strong>'+num(pick.stats[d.key],d)+'</strong></div><div><small>Accuracy</small><strong>'+pct(a.accuracy)+'</strong></div></div><button id="continue" class="primary wide">'+(history.length===8?'View results':'Next round')+'</button>';$('continue').onclick=()=>{locked=false;pi=null;si=null;done=history.length===8;persist();render();$('banner').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}}
}
// Visual comparison uses the same symmetric scale as round accuracy.
// Differences are shown in their actual units, even when a marker reaches an endpoint.
function comparison(value,d){
 const precision=d.decimals||0,delta=Number((value-d.target).toFixed(precision));
 const scale=Math.max(Math.abs(d.target),d.floor,1e-9);
 const position=Math.max(0,Math.min(100,50+50*delta/scale));
 const direction=delta<0?'under':delta>0?'over':'exact';
 const magnitude=num(Math.abs(delta),{decimals:precision,unit:d.unit==='%'?'%':(d.unit||'')});
 const label=delta===0?'Exact match':magnitude+' '+direction;
 const left=Math.min(position,50),width=Math.abs(position-50);
 return '<div class="stat-comparison '+direction+'" role="img" aria-label="'+esc('Target '+num(d.target,d)+', your pick '+num(value,d)+', '+label)+'"><span class="compare-track" style="--pick:'+position.toFixed(5)+'%;--segment-left:'+left.toFixed(5)+'%;--segment-width:'+width.toFixed(5)+'%" aria-hidden="true"><span class="compare-segment"></span><span class="compare-target"></span><span class="compare-pick"></span></span><span class="compare-difference" aria-hidden="true">'+esc(label)+'</span></div>';
}
function scoreRing(final){
 return '<div class="score-ring" role="img" aria-label="Final score '+pct(final)+'" style="--ring-score:'+final+';--ring-delay:0ms"><svg viewBox="0 0 128 128" aria-hidden="true" focusable="false"><circle class="ring-track" cx="64" cy="64" r="55" /><circle class="ring-fill" cx="64" cy="64" r="55" pathLength="100" transform="rotate(-90 64 64)" stroke-dasharray="'+final+' 100" /></svg><div class="ring-center" aria-hidden="true"><small>Final score</small><strong class="big">'+pct(final)+'</strong></div></div>';
}
// Presentation-only results. Scoring and all saved progress stay in the existing engine.
const scoreBands=[
 {label:'Below 50%',min:0,max:50},{label:'50–59%',min:50,max:60},
 {label:'60–69%',min:60,max:70},{label:'70–79%',min:70,max:80},
 {label:'80–89%',min:80,max:90},{label:'90–99.99%',min:90,max:100},
 {label:'100%',min:100,max:101}
];
function bandIndex(x){return scoreBands.findIndex(b=>x>=b.min&&x<b.max)}
let communityRequest=0;
function communityMessage(message){const p=$('communityStatus');if(p)p.textContent=message}
async function loadCommunity(final){
 const token=++communityRequest,id=activeChallengeId, params={game:slug,day,challenge:id};
 let note='';
 try{
  if(!archived&&!window.ckbPracticeReplay&&day===today()&&read('ckb-community-enabled-v1')==='on'){
   let browser=read('ckb-community-id-v1');if(!/^[a-f0-9-]{36}$/i.test(browser||'')){browser=crypto.randomUUID();store('ckb-community-id-v1',browser)}
   try{const post=await fetch('/api/stat-replica-community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...params,id:browser,picks:history.map(h=>[h.pi,h.si,h.id])})});if(!post.ok)throw Error();note='Includes your submission if this is your first completed attempt.'}catch{note='Could not submit your result. Refresh to retry.'}
  }else note=archived?'Archive results are read-only.':'Community participation is off; viewing only.';
  const res=await fetch('/api/stat-replica-community?'+new URLSearchParams({...params,score:final}),{cache:'no-store'});if(!res.ok)throw Error();const c=await res.json();
  if(token!==communityRequest||!done)return;
  const count=Number(c.count)||0, bins=Array.isArray(c.counts)?c.counts:Array(7).fill(0);
  $('communityCount').textContent=count.toLocaleString()+' '+(count===1?'result':'results');
  $('communityBeat').textContent=count?pct(100*c.atOrBelow/count):'—';$('communityAverage').textContent=count?pct(c.average):'—';const delta=final-(c.average||0);$('communityDelta').textContent=count?(delta>=0?'+':'−')+Math.abs(delta).toFixed(2)+'%':'—';$('communityDelta').className=count?(delta>=0?'positive':'negative'):'';
  $('communityBars').innerHTML=count?scoreBands.map((b,i)=>'<div class="distribution-row '+(bandIndex(final)===i?'own-band':'')+'"><span>'+esc(b.label)+(bandIndex(final)===i?'<small class="your-band">Your score</small>':'')+'</span><div class="distribution-track"><i style="--bar:'+100*bins[i]/Math.max(...bins,1)+'%"></i></div><b>'+bins[i]+'</b></div>').join(''):'<p class="muted">No community results yet.</p>';
  communityMessage(note);
 }catch{if(token===communityRequest&&done){$('communityBars').textContent='Community results unavailable. Your score is saved.';$('communityCount').textContent='Unavailable';communityMessage(note);}}
}
function matchTone(accuracy){return accuracy===100?'exact':accuracy>=90?'strong':accuracy>=80?'good':accuracy>=70?'fair':'low'}
function results(){
 $('game').hidden=true;$('banner').hidden=true;$('result').hidden=false;
 const final=score(),own=history.map((h,r)=>({...h,r,p:chosen(r)})),t=board.target;
 const exact=own.filter(h=>h.accuracy===100).length;
 const rows=board.defs.map((d,si)=>{
  const h=own.find(x=>x.si===si),p=h.p,value=p.stats[d.key],tone=matchTone(h.accuracy);
  return '<article class="match-card '+tone+'"><div class="match-heading"><h3>'+esc(d.label)+'</h3><strong class="match-accuracy">'+pct(h.accuracy)+'</strong></div><div class="match-player">'+photo(p)+'<div><b>'+esc(p.name)+'</b><small>'+season(p)+' · '+esc(p.team)+'</small></div></div><div class="match-values"><div><small>Target</small><b>'+num(d.target,d)+'</b></div><div><small>Your pick</small><b>'+num(value,d)+'</b></div></div>'+comparison(value,d)+'</article>';
 }).join('');
 const next=sport==='NFL'?'NBA':'NFL';
 $('result').innerHTML='<section class="results-hero '+(final===100?'perfect':'')+'"><div class="hero-main"><div class="hero-target">'+photo(t)+'<div><small class="hero-label">TARGET SEASON</small><h2>'+esc(t.name)+'</h2><p>'+season(t)+' · '+esc(t.team)+' · '+esc(t.pos)+'</p></div></div><div class="hero-score">'+scoreRing(final)+'</div><div class="hero-community"><div><small>Beat or tied</small><strong id="communityBeat">—</strong></div><div><small>Community average</small><strong id="communityAverage">—</strong></div><div><small>vs. average</small><strong id="communityDelta">—</strong></div><p>Optional daily community submissions</p></div></div></section><section class="panel replica-panel"><div class="replica-heading"><h2>Your replica</h2><div class="comparison-legend"><span><i class="legend-target"></i>Target</span><span><i class="legend-pick"></i>Your pick</span></div></div><div class="match-grid">'+rows+'</div></section><section class="panel distribution-panel"><div class="row distribution-heading"><h2>Community performance</h2><span id="communityCount">Loading…</span></div><div class="distribution-grid" id="communityBars">Loading community results…</div><p class="muted sample-note" id="communityStatus"></p><button id="refreshCommunity">Refresh results</button></section><section class="panel finish-actions"><div class="finish-timer"><small>Next daily in</small><strong id="nextCountdown">—</strong></div><div class="actions"><button id="share" class="primary">Copy result</button><button id="downloadShare">Save image</button><button id="again">Play '+next+'</button></div></section>';
 loadCommunity(final);$('refreshCommunity').onclick=()=>loadCommunity(final);animateRing(final); if(typeof document.querySelector==='function'&&document.querySelector('.results-hero'))startCountdown();
 $('again').onclick=()=>openSport(next);
 $('share').onclick=async()=>{window.ckbAnalytics?.event('result_share_clicked',{game_mode:archived?'archive':'daily',position:'ALL',puzzle_date:day});let msg=shareText(final,own,t);try{await navigator.clipboard.writeText(msg);$('share').textContent='Copied'}catch{$('shareText').value=msg;$('shareDialog').showModal();$('shareText').select()}};
 $('downloadShare').onclick=()=>saveShareImage(final,own,t,exact);
}
function shareText(final,own,t){
 return 'CKBsports '+sport+' Stat Replica · #'+Math.max(1,offsetFor(day)+1)+'\n'+t.name+' · '+season(t)+'\nScore: '+pct(final)+'\n'+own.map(h=>h.accuracy===100?'■':h.accuracy>=90?'▣':h.accuracy>=70?'▧':'□').join('')+'\nckbsports.app';
}
// Spoiler-free result art; the demo community numbers are deliberately excluded.
function saveShareImage(final,own,t,exact){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1080;
 const c=canvas.getContext('2d');if(!c)return;
 const g=c.createLinearGradient(0,0,1080,1080);g.addColorStop(0,'#0b4a4b');g.addColorStop(1,'#14242c');c.fillStyle=g;c.fillRect(0,0,1080,1080);
 const center=(label,y,size,color='#f7fbfa',weight=700)=>{c.fillStyle=color;c.font=weight+' '+size+'px Jakarta, system-ui, sans-serif';c.textAlign='center';c.fillText(label,540,y,980)};
 center('CKBSPORTS',92,36,'#b8d9d7',800);center(sport+' Stat Replica',179,58);center('DAILY #'+Math.max(1,offsetFor(day)+1),240,29,'#b8d9d7',600);
 center(t.name+' · '+season(t),339,42);center('FINAL SCORE',456,27,'#b8d9d7');
 center(pct(final),603,132,final===100?'#f3cc68':'#a7f1db',800);
 own.forEach((h,i)=>{c.fillStyle=h.accuracy===100?'#e7bc5e':h.accuracy>=90?'#5ccba2':h.accuracy>=80?'#77bfb8':h.accuracy>=70?'#b2a16b':'#ab706b';c.fillRect(100+i*112,695,96,68)});
 center(exact+' / 8 exact matches',835,38,'#e7f4ef',600);
 center('Play today at ckbsports.app',984,35,'#b8d9d7',600);
 canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ckbsports-'+sport.toLowerCase()+'-stat-replica-'+day+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)},'image/png');
}
let countdownTimer=null;
function startCountdown(){
 clearInterval(countdownTimer);
 const reset=Date.parse(today()+'T05:00:00Z')+86400000;
 const tick=()=>{const el=$('nextCountdown');if(!el||!el.isConnected||!done){clearInterval(countdownTimer);return}const seconds=Math.max(0,Math.ceil((reset-Date.now())/1000));el.textContent=seconds===0?'New daily available':[Math.floor(seconds/3600),Math.floor(seconds%3600/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':')};
 tick();countdownTimer=setInterval(tick,1000);
}
function animateRing(final){
 const ring=document.querySelector('.ring-fill'),label=document.querySelector('.ring-center .big');
 if(!ring||!label)return;
 const stops=[[0,'#cf424b'],[45,'#cf424b'],[55,'#e18438'],[69,'#e18438'],[79,'#d4ad4f'],[89,'#42bdb4'],[95,'#68d89d'],[99.99,'#68d89d'],[100,'#f3cc68']];
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
 const color=x=>{let i=stops.findIndex(a=>x<=a[0]);if(i<=0)return stops[0][1];let a=stops[i-1],b=stops[i],f=(x-a[0])/(b[0]-a[0]);return 'rgb('+rgb(a[1]).map((v,k)=>Math.round(v+(rgb(b[1])[k]-v)*f)).join(',')+')'};
 const paint=x=>{ring.style.strokeDasharray=x+' 100';ring.style.stroke=color(x);label.textContent=pct(x)};
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){paint(final);return}
 const start=performance.now();paint(0);
 function frame(now){if(!ring.isConnected)return;let t=Math.min(1,(now-start)/3200);paint(t===1?final:final*(1-Math.pow(1-t,2.4)));if(t<1)requestAnimationFrame(frame)}
 requestAnimationFrame(frame);
}

function openSport(s){location.assign('/'+(s==='NBA'?'nba-stat-replica':'stat-replica')+'?mode=daily')}
function route(){start();if(!read('ckb-replica-tutorial-v14:'+sport)){
 const panel=$('ckb-consent-panel');if(panel&&!panel.hidden){const o=new MutationObserver(()=>{if(panel.hidden){o.disconnect();showTutorial()}});o.observe(panel,{attributes:true,attributeFilter:['hidden']})}else showTutorial();
}}
function showTutorial(){step=0;$('helpTitle').textContent=sport+' Stat Replica';renderTutorial();if(!$('helpDialog').open)$('helpDialog').showModal()}
let step=0;
function renderTutorial(){document.querySelectorAll('[data-tutorial]').forEach((p,i)=>p.hidden=i!==step);$('stepNumber').textContent='Step '+(step+1)+' of 3';$('stepBack').disabled=step===0;$('stepNext').textContent=step===2?'Play':'Next →';$('tutorialProgress').innerHTML=Array.from({length:3},(_,i)=>'<i class="'+(i<=step?'done':'')+'"></i>').join('')}
$('stepBack').onclick=()=>{step=Math.max(0,step-1);renderTutorial()};
$('stepNext').onclick=()=>{if(step===2)$('helpDialog').close();else{step++;renderTutorial()}};
$('stepSkip').onclick=()=>$('helpDialog').close();
$('helpDialog').addEventListener('close',()=>store('ckb-replica-tutorial-v14:'+sport,'1'));
const themeIcons={light:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 14.1A9 9 0 0 1 9.9 3.2 9 9 0 1 0 20.8 14.1Z"/></svg>',dark:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>'};
function updateTheme(t){t=t==='dark'?'dark':'light';document.documentElement.dataset.theme=t;$('theme').innerHTML=themeIcons[t];$('theme').setAttribute('aria-label',t==='dark'?'Switch to light mode':'Switch to dark mode');$('theme').title=$('theme').getAttribute('aria-label');$('settingsAppearance').textContent='Switch appearance · '+(t==='dark'?'Light':'Dark');}
function toggleTheme(){const t=document.documentElement.dataset.theme==='dark'?'light':'dark';updateTheme(t);store('ckbGameTheme',t);}
updateTheme(read('ckbGameTheme')||'dark');
$('theme').onclick=toggleTheme;
$('menu').onclick=()=>{$('settingsSport').textContent='Play '+(sport==='NFL'?'NBA':'NFL')+' Stat Replica';$('settingsDialog').showModal()};
$('settingsClose').onclick=()=>$('settingsDialog').close();
$('settingsAppearance').onclick=toggleTheme;
$('settingsHelp').onclick=()=>{$('settingsDialog').close();showTutorial()};
$('settingsSport').onclick=()=>{$('settingsDialog').close();openSport(sport==='NFL'?'NBA':'NFL')};
$('settingsChooser').onclick=()=>{$('settingsDialog').close();window.ckbOpenPrivacy?.()};
$('helpClose').onclick=()=>$('helpDialog').close();
$('help').onclick=showTutorial;
$('home').onclick=()=>location.assign('/');
window.addEventListener('storage',e=>{if(e.key==='ckbGameTheme')updateTheme(e.newValue);if(e.key==='ckb-community-enabled-v1'&&done)loadCommunity(score());});
if(document.readyState==='complete')route();else document.addEventListener('DOMContentLoaded',route,{once:true});
