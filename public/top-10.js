(()=>{'use strict';
const $=id=>document.getElementById(id),prefix='ckb-top10-v1',dayNow=()=>new Date(Date.now()-18000000).toISOString().slice(0,10),safeGet=k=>{try{return localStorage.getItem(k)}catch{return null}},safeSet=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
const read=k=>{try{return JSON.parse(safeGet(k))}catch{return null}};
const audio=new Audio('sounds/name-rush-correct.mp3');audio.volume=0.30;audio.preload='auto';
let manifest=null,current=null,state=null,day='',activeDay=dayNow(),loading=0,lastHit=null,comToken=0,communityData=null;
const soundOn=()=>safeGet('ckbsports-sound-enabled')!=='off',communityOn=()=>safeGet('ckb-community-enabled-v1')==='on';
const teamMap={JAX:'jax',JAC:'jax',LAR:'lar',LA:'lar',STL:'lar',LAC:'lac',SD:'lac',SF:'sf',TB:'tb',TEN:'ten',OAK:'lv',WAS:'wsh',WSH:'wsh'};
const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases=p=>{let names=[p.name,...(p.aliases||[])],all=[];for(let name of names){let words=name.trim().split(/\s+/);if(/^(jr\.?|sr\.?|ii|iii|iv)$/i.test(words.at(-1)))words.pop();all.push(name,words.join(' '),words[0],words.at(-1))}return new Set(all.map(norm).filter(Boolean))};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rank=n=>n===10?'Hall of Fame':n>=8?'All-Pro':n>=6?'Pro Bowl':n>=4?'Starter':n>=2?'Backup':'Rookie';
const gameMode=()=>day===dayNow()?'daily':'archive';
const key=()=>prefix+'-daily-'+day+'-ALL';
function store(){if(!state||!current)return;safeSet(key(),JSON.stringify(state))}
const extra=()=>({sport:'nfl',puzzle_date:day,stat_category:current.category,season:current.season,difficulty:current.difficulty});
function observe(){if(current&&state)window.ckbAnalytics?.observe(current.id,gameMode(),'ALL',state.found.length,state.done,state.done?state.found.length:undefined,state.done?state.found.length===10:undefined,extra())}
function labelDate(d){return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'))}
function refreshArchive(){if(!manifest)return;let today=dayNow();$('archive').replaceChildren();for(const d of Object.keys(manifest.days).filter(d=>d<=today).sort().reverse()){const o=document.createElement('option');o.value=d;o.textContent=(d===today?'Today · ':'')+labelDate(d);$('archive').append(o)}$('archive').value=day||today}
function uiLoading(msg){$('play').hidden=false;$('results').hidden=true;$('question').textContent=msg;$('count').textContent='0/10';$('fill').style.width='0%';$('fill').parentElement.setAttribute('aria-valuenow','0');$('board').replaceChildren();$('feedback').textContent='';$('entry').value='';$('entry').disabled=$('submit').disabled=$('giveup').disabled=true;$('source').textContent='';$('challengeNote').textContent=''}
function validChallenge(c,d){return c&&c.day===d&&c.id===manifest.days[d]&&/^[a-f0-9]{64}$/.test(c.id)&&Array.isArray(c.answers)&&c.answers.length===10&&c.answers.every((p,i)=>p.rank===i+1&&typeof p.name==='string'&&typeof p.team==='string'&&Number.isFinite(p.value))&&new Set(c.answers.map(p=>norm(p.name))).size===10}
async function load(d){const token=++loading;comToken++;lastHit=null;current=state=communityData=null;day=d;refreshArchive();$('todaybutton').hidden=d===dayNow();$('dateLabel').textContent='NFL · '+(d===dayNow()?'Daily':'Archive')+' · '+labelDate(d);
 uiLoading('Loading challenge…');
 if(!manifest?.days[d]||d>dayNow()){uiLoading('No daily challenge available');$('feedback').textContent='Choose a previous challenge in settings.';return}
 try{const r=await fetch('data/top-10/'+encodeURIComponent(d)+'.json',{cache:'no-store'});if(!r.ok)throw Error('Challenge unavailable');const c=await r.json();if(token!==loading)return;if(!validChallenge(c,d))throw Error('Invalid challenge');current=c;
 const saved=read(key());state={id:c.id,found:[],done:false,at:null};if(saved?.id===c.id){state.found=Array.isArray(saved.found)?[...new Set(saved.found.filter(n=>Number.isInteger(n)&&n>=1&&n<=10))]:[];state.done=!!saved.done||state.found.length===10;state.at=typeof saved.at==='string'?saved.at:null}
 $('source').textContent='Data: '+c.source;$('challengeNote').textContent=c.note||'';$('entry').disabled=$('submit').disabled=$('giveup').disabled=false;observe();render();if(state.done)loadCommunity();
 }catch(e){if(token===loading){uiLoading('Challenge unavailable');$('feedback').textContent='Refresh to try again or open the archive.'}}
}
function photo(p,known){let src=known?p.photo:'https://a.espncdn.com/i/teamlogos/nfl/500/'+(teamMap[p.team]||p.team.toLowerCase())+'.png',fallback=known?p.fallback:'';return '<div class="art"><img alt="" src="'+esc(src||'')+'" '+(!src?'hidden':'')+' data-fallback="'+esc(fallback||'')+'"><span class="team-fallback">'+esc(p.team)+'</span></div>'}
function wireImages(root){root.querySelectorAll('img').forEach(img=>{const fail=()=>{if(img.dataset.fallback&&img.src!==img.dataset.fallback){img.src=img.dataset.fallback;img.dataset.fallback=''}else img.hidden=true};img.addEventListener('error',fail);if(img.complete&&!img.naturalWidth)fail()})}
function fmt(p){if(current.unit==='pick')return '#'+p.value;if(current.unit==='sec')return p.value.toFixed(2);if(current.unit==='year')return String(p.value);return p.value.toLocaleString('en-US')}
function slot(p,reveal=false,pct=null){const hit=state.found.includes(p.rank),known=hit||reveal;let label=current.unit==='year'?'season':current.unit==='pick'?'pick':current.unit;
return '<div class="slot '+(hit?'found':reveal?'missed':'')+(!reveal&&lastHit===p.rank?' just-found':'')+'" aria-label="Rank '+esc(p.displayRank||p.rank)+', '+(known?esc(p.name):esc(p.team)+' hidden')+'"><div class="rank">'+esc(p.displayRank||p.rank)+'</div>'+photo(p,known)+'<div>'+(known?'<div class="name">'+esc(p.name)+'</div>':'<div class="unknown">???</div>')+'<span class="team">'+esc(p.hint||p.team)+(reveal?' · '+(hit?'Correct':'Missed'):'')+'</span>'+(reveal&&pct!==null?'<span class="guesspct">'+pct+'% found</span>':'')+'</div>'+(known?'<div class="value">'+fmt(p)+'<small>'+esc(label)+'</small></div>':'')+'</div>'}
function resultsBoard(){const d=communityData;$('resultboard').innerHTML=current.answers.map((p,i)=>slot(p,true,d&&d.count?Math.round(d.counts[i]/d.count*100):null)).join('');wireImages($('resultboard'));$('guesslabel').textContent=d&&d.count?'Community guess rates':''}
function render(){if(!current||!state)return;document.querySelector('.summary').classList.remove('score-pop');let n=state.found.length;
 $('play').hidden=state.done;$('results').hidden=!state.done;$('question').textContent=current.title;$('count').textContent=n+'/10';$('fill').style.width=n*10+'%';$('fill').parentElement.setAttribute('aria-valuenow',n);
 if(!state.done){$('board').innerHTML=current.answers.map(p=>slot(p)).join('');wireImages($('board'));lastHit=null;return}
 $('endlabel').textContent=n===10?'Perfect challenge':'Attempt complete';$('score').innerHTML=n+'<small>/10</small>';$('tier').textContent=rank(n);$('endquestion').textContent=current.title;$('enddetail').textContent=n===10?'All ten correct.':n+' correct · '+(10-n)+' missed';$('endfill').style.width=n*10+'%';$('sharestatus').textContent='';resultsBoard();
}
function finish(){if(!current||!state||state.done)return;state.done=true;lastHit=null;state.at=new Date().toISOString();store();observe();
 const history=read(prefix+'-history'),h=Array.isArray(history)?history:[];if(!h.some(r=>r.date===day&&r.id===current.id)){h.push({id:current.id,date:day,at:state.at,score:state.found.length,mode:'ALL',kind:gameMode()});safeSet(prefix+'-history',JSON.stringify(h))}
 render();document.querySelector('.summary').classList.add('score-pop');window.scrollTo(0,0);loadCommunity()
}
function feedback(s,kind){$('feedback').textContent=s;$('feedback').style.color=kind==='bad'?'var(--red)':kind==='good'?'var(--green)':'var(--muted)';$('entry').classList.remove('good','bad');if(kind)$('entry').classList.add(kind)}
$('guessform').addEventListener('submit',e=>{e.preventDefault();if(!current||!state||state.done)return;let q=norm($('entry').value);if(!q)return;let exact=current.answers.filter(p=>norm(p.name)===q),matches=exact.length?exact:current.answers.filter(p=>aliases(p).has(q));if(matches.length>1){feedback('More than one match — enter a full name.','bad');return}if(!matches.length){feedback('Not in this top ten. Keep going!','bad');$('entry').select();return}let p=matches[0];if(state.found.includes(p.rank)){feedback(p.name+' is already on your list.');$('entry').value='';return}state.found.push(p.rank);lastHit=p.rank;$('entry').value='';if(soundOn()){audio.currentTime=0;audio.play().catch(()=>{})}feedback('Correct — '+p.name+' is #'+(p.displayRank||p.rank)+'.','good');store();if(state.found.length===10)finish();else{observe();render()}$('entry').focus()});
function communityDisplay(data,msg){communityData=data;$('communityStatus').textContent=msg;$('percentile').textContent='—';$('average').textContent='—';$('delta').textContent='—';$('hist').replaceChildren();if(data?.count){const n=state.found.length;let mean=data.histogram.reduce((s,c,i)=>s+c*i,0)/data.count;
 $('percentile').textContent=Math.round(data.histogram.slice(0,n+1).reduce((s,c)=>s+c,0)/data.count*100)+'%';$('average').textContent=mean.toFixed(1);$('delta').textContent=(n>=mean?'+':'')+(n-mean).toFixed(1);
 $('hist').innerHTML=data.histogram.map((c,i)=>'<div class="histitem '+(i===n?'current':'')+'" title="'+i+'/10: '+c+' attempts"><i style="height:'+Math.max(2,c/Math.max(1,...data.histogram)*69)+'px"></i>'+i+'</div>').join('');
 }resultsBoard()
}
function validCommunity(d){const ints=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isSafeInteger(x)&&x>=0);return d&&Number.isSafeInteger(d.count)&&d.count>=0&&ints(d.histogram,11)&&ints(d.counts,10)&&d.histogram.reduce((a,b)=>a+b,0)===d.count&&d.counts.every(x=>x<=d.count)&&d.histogram.reduce((a,b,i)=>a+b*i,0)===d.counts.reduce((a,b)=>a+b,0)}
async function request(url,opts={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),6500);try{return await fetch(url,{...opts,signal:c.signal,cache:'no-store'})}finally{clearTimeout(t)}}
async function loadCommunity(){if(!current||!state?.done)return;const token=++comToken,c=current,d=day,found=[...state.found];communityDisplay(null,'Loading community results…');let note='';
 try{
 if(d===dayNow()&&communityOn()&&state.at&&new Date(Date.parse(state.at)-18000000).toISOString().slice(0,10)===d){
  try{let id=safeGet('ckb-community-id-v1');if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id||'')){id=crypto.randomUUID();safeSet('ckb-community-id-v1',id)}
   const res=await request('/api/top-10-community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,day:d,challenge:c.id,found})});if(!res.ok)note=' · Submission unavailable';
  }catch{note=' · Submission unavailable'}
 }else if(d===dayNow())note=' · Sharing is off';
 const res=await request('/api/top-10-community?'+new URLSearchParams({day:d,challenge:c.id}));if(!res.ok)throw Error();const data=await res.json();if(token!==comToken||current!==c)return;if(!validCommunity(data))throw Error();
 communityDisplay(data,data.count?data.count.toLocaleString('en-US')+' completed attempts'+note:'No community results yet'+note)
 }catch{if(token===comToken&&current===c)communityDisplay(null,'Community unavailable. Your result is saved locally.')}
}
let dark=safeGet('ckbGameTheme')!=='light';function applyTheme(){dark=safeGet('ckbGameTheme')!=='light';document.body.classList.toggle('dark',dark);$('themesetting').textContent=dark?'Dark':'Light'}
function toggleTheme(){safeSet('ckbGameTheme',dark?'light':'dark');applyTheme()}
$('theme').onclick=toggleTheme;$('themesetting').onclick=toggleTheme;$('soundsetting').textContent=soundOn()?'On':'Off';$('soundsetting').onclick=()=>{safeSet('ckbsports-sound-enabled',soundOn()?'off':'on');$('soundsetting').textContent=soundOn()?'On':'Off'};
$('help').onclick=()=>$('helpdialog').showModal();$('menu').onclick=()=>{refreshArchive();$('settings').showModal()};$('giveup').onclick=()=>{if(current&&!state.done)$('finishdialog').showModal()};$('confirmfinish').onclick=()=>{$('finishdialog').close();finish()};
$('privacyPrefs').onclick=()=>{$('settings').close();window.ckbOpenPrivacy?.()};
$('recordsButton').onclick=()=>{$('settings').close();let h=read(prefix+'-history');h=Array.isArray(h)?h:[];const scores=h.map(r=>r.score).filter(n=>Number.isInteger(n)&&n>=0&&n<=10);$('recordstats').innerHTML=[['Completed challenges',scores.length],['Perfect scores',scores.filter(n=>n===10).length],['Average score',scores.length?(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1)+'/10':'—'],['Best score',scores.length?Math.max(...scores)+'/10':'—']].map(([l,v])=>'<div class="recordrow"><span>'+esc(l)+'</span><strong>'+esc(v)+'</strong></div>').join('');$('records').showModal()};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());$('archive').onchange=e=>{$('settings').close();if(e.target.value)load(e.target.value)};$('todaybutton').onclick=()=>load(dayNow());
$('share').onclick=async()=>{if(!current||!state?.done)return;window.ckbAnalytics?.event('result_share_clicked',{game_mode:gameMode(),position:'ALL',...extra()});let text='CKBSPORTS | NFL Top 10\n'+labelDate(day)+' · '+current.title+'\n'+state.found.length+'/10 · '+rank(state.found.length)+'\n'+current.answers.map(p=>state.found.includes(p.rank)?'■':'□').join('')+'\nPlay: https://ckbsports.app/top-10.html';try{if(navigator.share){await navigator.share({text});return}await navigator.clipboard.writeText(text);$('sharestatus').textContent='Copied to clipboard.'}catch(e){if(e.name==='AbortError')return;const t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();let ok=document.execCommand('copy');t.remove();$('sharestatus').textContent=ok?'Copied to clipboard.':text}};
window.addEventListener('storage',e=>{if(e.key==='ckbGameTheme')applyTheme();if(e.key==='ckbsports-sound-enabled')$('soundsetting').textContent=soundOn()?'On':'Off';if(e.key==='ckb-community-enabled-v1'&&state?.done)loadCommunity();if(current&&e.key===key())load(day)});
setInterval(()=>{const t=dayNow();if(t!==activeDay){const previous=activeDay;activeDay=t;refreshArchive();if(day===previous&&(!state||state.done||state.found.length===0))load(t);else if(day!==t)$('todaybutton').hidden=false}},10000);
applyTheme();(async()=>{try{const r=await fetch('data/top-10/manifest.json',{cache:'no-store'});if(!r.ok)throw Error();manifest=await r.json();if(!manifest?.days||typeof manifest.days!=='object')throw Error();activeDay=dayNow();await load(activeDay)}catch{uiLoading('Top 10 is temporarily unavailable');$('feedback').textContent='Refresh to try again.'}})();
})();
