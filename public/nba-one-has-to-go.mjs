import {PLAYERS,SAMPLES,eligible,draw,compatible,challengeForDay,dayNow,LAUNCH_DAY} from './nba-ohtg-engine.mjs';
const P=new Map(PLAYERS.map(p=>[p.id,p]));
const TEAMS={ATL:'#c8102e',BOS:'#007a33',BRK:'#141414',CHO:'#00788c',CHI:'#ce1141',CLE:'#860038',DAL:'#00538c',DEN:'#fec524',DET:'#c8102e',GSW:'#1d428a',HOU:'#ce1141',IND:'#fdbb30',LAC:'#c8102e',LAL:'#552583',MEM:'#5d76a9',MIA:'#98002e',MIL:'#00471b',MIN:'#236192',NOP:'#85714d',NYK:'#f58426',OKC:'#007ac1',ORL:'#0077c0',PHI:'#006bb6',PHO:'#e56020',POR:'#e03a3e',SAC:'#5a2d81',SAS:'#a5acad',TOR:'#ce1141',UTA:'#6a4497',WAS:'#002b5c',SEA:'#00653a',NJN:'#002a60',VAN:'#00a89e',NOH:'#008ca8',NOJ:'#702b91',PHW:'#1d428a',SFW:'#1d428a',MNL:'#552583',CHH:'#00788c'};
const KEY='ckb-nba-ohtg-v1';
const $=id=>document.getElementById(id);const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
function read(k,def){try{return JSON.parse(localStorage.getItem(KEY+k))??def}catch{return def}}
function write(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch{}}
function safeGet(k){try{return localStorage.getItem(k)}catch{return null}}
function safeSet(k,v){try{localStorage.setItem(k,v)}catch{}}
let mode=new URLSearchParams(location.search).get('mode')==='unlimited'?'unlimited':'daily',group='mixed',activeDay=window.ckbArchiveDay||dayNow(),state,busy=false,toastTimer,communityToken=0;
if(activeDay<LAUNCH_DAY)mode='unlimited';
function slot(){return mode==='daily'?'-daily-'+activeDay+'-ALL':'-unlimited-'+group}
function pos(){return group==='mixed'?'ALL':group}
function runId(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
function fresh(){
 let promptIndex,pool,challenge=null;
 if(mode==='daily'){const c=challengeForDay(activeDay);if(!c)throw Error('Daily unavailable');({promptIndex,ids:pool,id:challenge}=c)}
 else{const list=compatible(group);promptIndex=list[Math.floor(Math.random()*list.length)];pool=draw(SAMPLES[promptIndex],group,Math.random)}
 if(!pool||pool.length!==12||new Set(pool).size!==12)throw Error('Invalid player draw');
 return {v:1,mode,group,day:mode==='daily'?activeDay:null,challenge,runId:challenge||runId(),promptIndex,all:pool,active:pool.slice(0,4),deck:pool.slice(4),out:[],undo:[],done:false,at:null};
}
function valid(s){
 if(!s||s.v!==1||s.mode!==mode||s.group!==group||!SAMPLES[s.promptIndex]||typeof s.runId!=='string'||!Array.isArray(s.all)||s.all.length!==12||new Set(s.all).size!==12||!Array.isArray(s.undo)||![s.active,s.deck,s.out].every(Array.isArray))return false;
 if(mode==='daily'){const c=challengeForDay(activeDay);if(!c||s.day!==activeDay||s.challenge!==c.id||s.promptIndex!==c.promptIndex||c.ids.some((id,i)=>id!==s.all[i]))return false}
 if(s.all.some(id=>!eligible(SAMPLES[s.promptIndex],group).some(p=>p.id===id)))return false;
 const union=[...s.active,...s.deck,...s.out];
 return s.active.length>=1&&s.active.length<=4&&s.done===(s.active.length===1)&&union.length===12&&new Set(union).size===12&&union.every(id=>P.has(id)&&s.all.includes(id))&&s.undo.every(z=>z&&[z.active,z.deck,z.out].every(Array.isArray)&&[...z.active,...z.deck,...z.out].length===12&&new Set([...z.active,...z.deck,...z.out]).size===12&&[...z.active,...z.deck,...z.out].every(id=>s.all.includes(id)));
}
function load(force=false){
 busy=false;communityToken++;if(mode==='daily'){activeDay=window.ckbArchiveDay||dayNow();group='mixed';if(activeDay<LAUNCH_DAY){mode='unlimited';toast('Daily challenges begin '+LAUNCH_DAY)}}
 const old=read(slot(),null);state=(!force||mode==='daily')&&valid(old)?old:fresh();render();
}
function extra(){return {puzzle_date:mode==='daily'?activeDay:undefined,stat_category:SAMPLES[state.promptIndex].tag,era:SAMPLES[state.promptIndex].type}}
function persist(){
 const done=state.active.length===1;
 if(done&&!state.done){state.done=true;state.at=new Date().toISOString()}
 write(slot(),state);
 if(done&&state.at){
 const records=read('-history',[]),date=mode==='daily'?activeDay:dayNow(Date.parse(state.at)),kind=mode==='daily'&&dayNow(Date.parse(state.at))!==activeDay?'archive':mode;
 if(!records.some(r=>r.id===state.runId||kind==='daily'&&r.kind==='daily'&&r.date===date))write('-history',[...records,{id:state.runId,kind,mode:'ALL',date,at:state.at,winner:P.get(state.active[0])?.name}].slice(-365));
 }
 window.ckbAnalytics?.observe(state.runId,mode,pos(),state.out.length,done,undefined,undefined,extra());
}
function updateCountdown(){
 const el=$('counter');$('newDaily').hidden=mode!=='daily'||activeDay===dayNow();
 if(mode!=='daily'){el.textContent=state?.done?'Unlimited challenge complete':'12-player challenge';return}
 if(activeDay!==dayNow()){el.textContent='A new daily challenge is available';return}
 const seconds=Math.max(0,Math.ceil((Date.parse(activeDay+'T05:00:00Z')+86400000-Date.now())/1000));
 const clock=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
 el.textContent='Next daily in '+clock;
}
function getPrompt(){return SAMPLES[state.promptIndex]}
function color(p){return TEAMS[p.team]||'#788899'}
function picture(p,small=false){const img=window.ckbHeadshots.html({sport:'NBA',name:p.name,nbaId:p.nbaId,team:p.team,recent:p.recent,primary:p.photo});return small?'<span class="smallportrait" style="--team:'+color(p)+'">'+img+'</span>':'<span class="portrait">'+img+'</span>'}
function card(id,i,win=false,enter=false){let p=P.get(id);let tag=win?'div':'button';return '<'+tag+' class="player'+(enter?' enter':'')+'" style="--team:'+color(p)+'"'+(win?'':' type="button" data-index="'+i+'" aria-label="Eliminate '+esc(p.name)+'"')+'><span class="team"><span>'+esc(p.team)+'</span><span>'+esc(p.pos)+'</span></span>'+picture(p)+'<span class="name">'+esc(p.name)+'</span>'+(win?'':'<span class="eliminate">ELIMINATE</span>')+'</'+tag+'>'}
function render(newIndex=-1){$('result').after($('counter'));$('nbaDailyPosition').hidden=mode!=='daily';persist();const done=state.active.length===1,p=getPrompt();
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));document.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===group)));
 $('positions').hidden=mode==='daily';$('context').textContent=done?(p.negative?'NBA · YOUR PICK':'NBA · YOUR WINNER'):'NBA · '+(mode==='daily'?'DAILY':'UNLIMITED')+' PROMPT';
 $('question').textContent=p.title;$('instruction').hidden=done;$('instruction').textContent=p.instruction;
 $('play').hidden=done;$('result').hidden=!done;
 if(done){renderResult();return}
 $('round').textContent='ROUND '+(state.out.length+1)+' / 11';$('remaining').textContent=(12-state.out.length)+' REMAIN';$('progress').style.width=state.out.length/11*100+'%';document.querySelector('.meter').setAttribute('aria-valuenow',state.out.length);
 $('grid').dataset.count=state.active.length;$('grid').innerHTML=state.active.map((id,i)=>card(id,i,false,newIndex===i)).join('');
 $('undo').disabled=!state.undo.length||busy;$('newgame').hidden=mode==='daily';updateCountdown();
}
function eliminate(i){if(busy||state.active.length<=1||!state.active[i])return;busy=true;const el=$('grid').querySelector('[data-index="'+i+'"]');el?.classList.add('leaving');
 setTimeout(()=>{state.undo.push({active:[...state.active],deck:[...state.deck],out:[...state.out]});state.out.push(state.active[i]);const replacement=state.deck.shift();if(replacement)state.active[i]=replacement;else state.active.splice(i,1);busy=false;render(replacement?i:-1);},matchMedia('(prefers-reduced-motion: reduce)').matches?0:125);
}
function undo(){if(busy||!state.undo.length||state.active.length<2)return;Object.assign(state,state.undo.pop());render()}
function drawCommunity(data,message){
 const box=$('communityBody');if(!box)return;
 if(!data||!data.count){box.textContent=message;return}
 const c=state.all.map((id,i)=>({id,n:data.counts[i]})).sort((a,b)=>b.n-a.n||P.get(a.id).name.localeCompare(P.get(b.id).name)),win=state.active[0],mine=c.find(x=>x.id===win),pct=Math.round(100*mine.n/data.count),negative=getPrompt().negative;
 const row=(x,i)=>{const player=P.get(x.id),percent=100*x.n/data.count;return '<div class="bar-row'+(x.id===win?' mine':'')+'" style="--team:'+color(player)+'"><span class="rankno">'+(i+1)+'</span>'+picture(player,true)+'<div><div class="barlabel">'+esc(player.name)+(x.id===win?' · Your '+(negative?'pick':'winner'):'')+'</div><div class="track"><div class="fill" style="width:'+percent+'%"></div></div></div><div class="pct">'+Math.round(percent)+'%</div></div>'};
 box.innerHTML='<p class="demo">'+esc(message)+'</p><div class="agreement"><strong>'+pct+'%</strong><div><b>'+(negative?'Pick agreement':'Winner agreement')+'</b>Picked the same player as you</div></div><div class="community-label">Community picks</div>'+c.slice(0,5).map(row).join('')+'<details class="community-more" '+(c.indexOf(mine)>=5?'open':'')+'><summary>View remaining '+(c.length-5)+' players</summary>'+c.slice(5).map((x,i)=>row(x,i+5)).join('')+'</details>';
}
const communityOn=()=>safeGet('ckb-community-enabled-v1')==='on';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
async function loadCommunity(){
 if(mode!=='daily'||!state?.done)return;const token=++communityToken,current=state;
 const live=location.protocol==='https:'&&['ckbsports.app','www.ckbsports.app'].includes(location.hostname);
 if(!live){drawCommunity(null,'Community results are available on the live website.');return}
 drawCommunity(null,'Loading community results…');let note='';
 try{
  if(communityOn()&&activeDay===dayNow()&&state.at&&dayNow(Date.parse(state.at))===activeDay){
   let id=safeGet('ckb-community-id-v1');if(!uuid.test(id||'')){id=crypto.randomUUID();safeSet('ckb-community-id-v1',id)}
   const res=await fetch('/api/nba-one-has-to-go-community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,day:activeDay,challenge:state.challenge,vote:state.active[0]})});if(!res.ok)note=' · Submission unavailable';
  }else if(!communityOn())note=' · Sharing is off';
 }catch{note=' · Submission unavailable'}
 try{
  const res=await fetch('/api/nba-one-has-to-go-community?'+new URLSearchParams({day:current.day,challenge:current.challenge}),{cache:'no-store'});
  if(!res.ok)throw Error();const d=await res.json();
  if(token!==communityToken||state!==current)return;
  if(!Number.isSafeInteger(d.count)||d.count<0||!Array.isArray(d.counts)||d.counts.length!==12||d.counts.some(x=>!Number.isSafeInteger(x)||x<0)||d.counts.reduce((a,b)=>a+b,0)!==d.count)throw Error();
  drawCommunity(d,d.count?d.count.toLocaleString('en-US')+' completed challenges'+note:'No community results yet'+note);
 }catch{if(token===communityToken&&state===current)drawCommunity(null,'Community results unavailable. Your game result is saved locally.')}
}
function renderResult(){
 const win=state.active[0],order=[win,...state.out.slice().reverse()],p=getPrompt(),top=order.slice(1,5).map((id,i)=>{let player=P.get(id);return '<div class="rankline" style="--team:'+color(player)+'"><span class="rankno">'+(i+2)+'</span>'+picture(player,true)+'<div><div class="rankname">'+esc(player.name)+'</div><div class="rankmeta">'+esc(player.team)+' / '+esc(player.pos)+'</div></div></div>'}).join('');
 const results=mode==='daily'?'<section class="panel"><h3>Community results</h3><div id="communityBody" class="muted" aria-live="polite">Loading community results…</div><button class="textbtn" id="refreshCommunity">Refresh results</button></section>':'';
 $('result').innerHTML='<div class="hero">'+card(win,0,true)+'</div><div class="result-columns'+(mode==='unlimited'?' solo':'')+'"><div class="nba-result-left"><section class="panel"><h3>'+(p.negative?'Top five matching your prompt':'Your remaining top five')+'</h3><div class="ranking">'+top+'</div></section><section class="nba-result-actions" id="resultActions"><div class="result-actions"><button class="btn secondary" id="share">Share Result</button>'+(mode==='unlimited'?'<button class="btn primary" id="again">Play Again</button>':'')+'<button class="btn '+(mode==='daily'?'primary':'nba-play-daily secondary')+'" id="switchResult">'+(mode==='daily'?'Play Unlimited':'Play Daily')+'</button></div></section></div>'+results+'</div><details class="full-order"><summary>View full rankings</summary><ol>'+order.map(id=>'<li>'+esc(P.get(id).name)+'</li>').join('')+'</ol></details>';
 $('share').onclick=shareResult;if(mode==='unlimited')$('again').onclick=()=>load(true);$('switchResult').onclick=()=>switchMode(mode==='daily'?'unlimited':'daily');if(mode==='daily'){$('resultActions').append($('counter'));$('refreshCommunity').onclick=loadCommunity;loadCommunity()}updateCountdown();
}
function switchMode(m){if(busy||m===mode)return;if(window.ckbRouteGame?.(dayNow(),m))return;mode=m;group='mixed';load()}
function newUnlimited(){if(busy)return;if(mode==='daily'){mode='unlimited';group='mixed'}load(true)}
function theme(v){document.documentElement.classList.toggle('dark',v);safeSet('ckbGameTheme',v?'dark':'light');$('theme').innerHTML=v?'<svg viewBox="0 0 24 24"><path d="M20.4 15.1A8.7 8.7 0 0 1 8.9 3.6 9 9 0 1 0 20.4 15.1z"/></svg>':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>';$('menuTheme').textContent=v?'Light mode':'Dark mode'}
function toggleTheme(){theme(!document.documentElement.classList.contains('dark'))}
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2400)}
function shareResult(){
 window.ckbAnalytics?.event('result_share_clicked',{game_mode:mode,position:pos(),...extra()});
 $('shareText').value='CKBsports | NBA One Has To Go\n'+(mode==='daily'?activeDay:'Unlimited')+'\n'+getPrompt().title+'\nMy pick: '+P.get(state.active[0]).name+'\n12 players. 11 eliminations.\nhttps://ckbsports.app/nba-one-has-to-go.html';$('shareDialog').showModal()
}
$('copy').onclick=async()=>{const el=$('shareText');try{if(navigator.clipboard){await navigator.clipboard.writeText(el.value)}else{el.select();if(!document.execCommand('copy'))throw Error()}toast('Results copied');$('shareDialog').close()}catch{el.select();toast('Select and copy the results manually.')}};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>switchMode(b.dataset.mode));
document.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{if(busy||group===b.dataset.group)return;group=b.dataset.group;window.ckbAnalytics?.event('position_selected',{game_mode:'unlimited',position:pos()});load()});
$('grid').onclick=e=>{const b=e.target.closest('[data-index]');if(b)eliminate(Number(b.dataset.index))};$('undo').onclick=undo;$('newgame').onclick=newUnlimited;
$('help').onclick=()=>$('helpDialog').showModal();$('settings').onclick=()=>$('settingsDialog').showModal();$('theme').onclick=toggleTheme;$('menuTheme').onclick=toggleTheme;
$('home').onclick=()=>{location.href='index.html'};$('menuNew').onclick=()=>{$('settingsDialog').close();newUnlimited()};
$('privacy').onclick=()=>{$('settingsDialog').close();window.ckbOpenPrivacy?.()};$('newDaily').onclick=()=>{if(!busy){if(window.ckbRouteGame?.(dayNow(),'daily'))return;mode='daily';group='mixed';load()}};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;if(/^[1-4]$/.test(e.key)&&state.active.length>1)eliminate(Number(e.key)-1)});
window.addEventListener('storage',e=>{if(e.key==='ckbGameTheme')theme(e.newValue!=='light');if(e.key==='ckb-community-enabled-v1'&&state?.done&&mode==='daily')loadCommunity()});
theme(safeGet('ckbGameTheme')!=='light');load();setInterval(updateCountdown,1000);
