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
function store(){if(!state||!current)return;const old=read(key());if(old?.id===state.id&&old.expert===false&&(old.locked||old.started||old.done))state.expert=false;safeSet(key(),JSON.stringify(state))}
const extra=()=>({sport:'nfl',puzzle_date:day,stat_category:current.category,season:current.season,difficulty:current.difficulty,clue_mode:state?.expert?'expert':'standard',strikes:state?.strikes||0});
function observe(){if(current&&state)window.ckbAnalytics?.observe(current.id,gameMode(),'ALL',state.found.length,state.done,state.done?state.found.length:undefined,state.done?state.found.length===10:undefined,extra())}
function labelDate(d){return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'))}
function refreshArchive(){if(!manifest)return;let today=dayNow();$('archive').replaceChildren();for(const d of Object.keys(manifest.days).filter(d=>d<=today).sort().reverse()){const o=document.createElement('option');o.value=d;o.textContent=(d===today?'Today · ':'')+labelDate(d);$('archive').append(o)}$('archive').value=day||today}
function updateDifficulty(){
 const n=state?.strikes||0,expert=!!state?.expert,visible=!!state?.cluesVisible,btn=$('expertToggle');
 $('strikecount').textContent=n+' / 3';$('strikeDots').innerHTML=Array.from({length:3},(_,i)=>'<span class="strike-dot '+(i<n?'used':'')+'">×</span>').join('');
 btn.disabled=!current||!state||state.done;btn.setAttribute('aria-pressed',String(visible));btn.setAttribute('aria-label',visible?'Hide team clues':'Show team clues');btn.dataset.expert=String(expert);
 btn.title=expert?'Revealing clues switches this result to Standard':visible?'Hide team clues (Standard result)':'Show team clues (Standard result)';
 $('clueAction').textContent=visible?'Hide team clues':'Show team clues';$('expertStatus').textContent=expert?'EXPERT':'STANDARD';$('clueNote').hidden=!state||state.done||!expert;
}
function toggleClues(){
 if(!current||!state||state.done)return;
 state.cluesVisible=!state.cluesVisible;
 if(state.cluesVisible)state.expert=false;
 store();render();$('entry').focus();
}
$('expertToggle').onclick=toggleClues;
window.addEventListener('storage',e=>{if(current&&state&&e.key===key()&&e.newValue)load(day)});
function uiLoading(msg){updateDifficulty();$('play').hidden=false;$('results').hidden=true;$('question').textContent=msg;$('count').textContent='0/10';$('fill').style.width='0%';$('fill').parentElement.setAttribute('aria-valuenow','0');$('board').replaceChildren();$('feedback').textContent='';$('entry').value='';$('entry').disabled=$('submit').disabled=$('giveup').disabled=true;$('source').textContent='';$('challengeNote').textContent=''}
function validChallenge(c,d){return c&&c.day===d&&c.id===manifest.days[d]&&/^[a-f0-9]{64}$/.test(c.id)&&Array.isArray(c.answers)&&c.answers.length===10&&c.answers.every((p,i)=>p.rank===i+1&&typeof p.name==='string'&&typeof p.team==='string'&&Number.isFinite(p.value))&&new Set(c.answers.map(p=>norm(p.name))).size===10}
async function load(d){if(window.ckbRouteGame?.(d,"daily"))return;const token=++loading;comToken++;lastHit=null;current=state=communityData=null;day=d;refreshArchive();$('todaybutton').hidden=d===dayNow();$('dateLabel').textContent='NFL · '+(d===dayNow()?'Daily':'Archive')+' · '+labelDate(d);
 uiLoading('Loading challenge…');
 if(!manifest?.days[d]||d>dayNow()){uiLoading('No daily challenge available');$('feedback').textContent='Choose a previous challenge in settings.';return}
 try{const r=await fetch('data/top-10/'+encodeURIComponent(d)+'.json',{cache:'no-store'});if(!r.ok)throw Error('Challenge unavailable');const c=await r.json();if(token!==loading)return;if(!validChallenge(c,d))throw Error('Invalid challenge');current=c;
 const saved=read(key());state={id:c.id,found:[],done:false,at:null,strikes:0,expert:true,cluesVisible:false,locked:true,wrong:[],rules:5,started:false,reason:null,legacy:false};if(saved?.id===c.id){state.found=Array.isArray(saved.found)?[...new Set(saved.found.filter(n=>Number.isInteger(n)&&n>=1&&n<=10))]:[];state.done=!!saved.done||state.found.length===10;state.at=typeof saved.at==='string'?saved.at:null;state.strikes=Number.isInteger(saved.strikes)?Math.max(0,Math.min(3,saved.strikes)):0;state.started=!!saved.started||state.found.length>0||state.strikes>0;const committed=!!saved.locked||state.started||state.done;state.expert=!committed||saved.expert===true;state.cluesVisible=committed?(typeof saved.cluesVisible==='boolean'?saved.cluesVisible:!state.expert):false;if(state.cluesVisible)state.expert=false;state.reason=['strikes','perfect','manual'].includes(saved.reason)?saved.reason:null;state.locked=true;
 state.rules=saved.rules===5?5:0;
 state.wrong=Array.isArray(saved.wrong)?saved.wrong.filter(x=>typeof x==='string').slice(0,3):[];
 state.legacy=!!saved.legacy||saved.done&&saved.strikes===undefined;if(state.strikes===3){state.done=true;state.reason='strikes'}}
 $('source').textContent='Data: '+c.source;$('challengeNote').textContent=c.note||'';$('entry').disabled=$('submit').disabled=$('giveup').disabled=false;observe();render();if(state.done)loadCommunity();
 }catch(e){if(token===loading){uiLoading('Challenge unavailable');$('feedback').textContent='Refresh to try again or open the archive.'}}
}
function photo(p,known){if(known)return '<div class="art">'+window.ckbHeadshots.html({sport:'NFL',name:p.name,playerId:p.playerId,nbaId:p.nbaId,team:p.team,season:current.season,primary:p.photo,secondary:p.fallback})+'</div>';let logo='https://a.espncdn.com/i/teamlogos/nfl/500/'+(teamMap[p.team]||p.team.toLowerCase())+'.png',src=known?(p.photo||logo):logo,fallback=known?(p.fallback||logo):'';return '<div class="art"><img alt="" src="'+esc(src||'')+'" '+(!src?'hidden':'')+' data-fallback="'+esc(fallback||'')+'"><span class="team-fallback">'+esc(p.team)+'</span></div>'}
function wireImages(root){root.querySelectorAll('img:not([data-ckb-player])').forEach(img=>{const fail=()=>{if(img.dataset.fallback&&img.src!==img.dataset.fallback){img.src=img.dataset.fallback;img.dataset.fallback=''}else img.hidden=true};img.addEventListener('error',fail);if(img.complete&&!img.naturalWidth)fail()})}
function fmt(p){if(current.unit==='pick')return '#'+p.value;if(current.unit==='sec')return p.value.toFixed(2);if(['%','rating','PPG'].includes(current.unit))return p.value.toFixed(2);if(current.unit==='year')return String(p.value);return p.value.toLocaleString('en-US')}
function slot(p,reveal=false,pct=null){const hit=state.found.includes(p.rank),known=hit||reveal,hideTeam=!known&&!state.cluesVisible;let label=current.unit==='year'?'season':current.unit==='pick'?'pick':current.unit;
return '<div class="slot '+(hit?'found':reveal?'missed':'')+(!reveal&&lastHit===p.rank?' just-found':'')+'" aria-label="Rank '+esc(p.displayRank||p.rank)+', '+(known?esc(p.name):hideTeam?'hidden player':esc(p.team)+' hidden')+'"><div class="rank">'+esc(p.displayRank||p.rank)+'</div>'+(hideTeam?'<div class="art expert-art" aria-hidden="true">?</div>':photo(p,known))+'<div>'+(known?'<div class="name">'+esc(p.name)+'</div>':'<div class="unknown">???</div>')+'<span class="team">'+(hideTeam?'No team clue':esc(p.hint||p.team))+(reveal?' · '+(hit?'Correct':'Missed'):'')+'</span>'+(reveal&&pct!==null?'<span class="guesspct">'+pct+'% found</span>':'')+'</div>'+(known?'<div class="value">'+fmt(p)+'<small>'+esc(label)+'</small></div>':'')+'</div>'}
function endScreenV4(){const n=state.found.length,legacy=state.legacy,used=state.strikes;
 $('endlabel').textContent=n===10?'Perfect challenge':state.reason==='strikes'?'Three strikes':'Final result';
 $('endquestion').textContent=current.title;$('endFound').textContent=n+' / 10';$('score').innerHTML=n+' <small>/ 10</small>';$('tier').textContent=rank(n);
 $('completion').textContent=n*10+'%';$('resultMode').textContent=legacy?'Legacy rules':state.expert?'Expert':'Standard';
 $('resultStrikes').textContent=$('endstrikecount').textContent=legacy?'—':used+' / 3';
 $('endStrikeDots').innerHTML=legacy?'':Array.from({length:3},(_,i)=>'<span class="strike-dot '+(i<used?'used':'')+'">×</span>').join('');
 $('enddetail').textContent=n+' Found · '+(10-n)+' Missed';$('yourScore').textContent='You: '+n+'/10';
 $('endfill').style.width=n*10+'%';$('endfill').parentElement.setAttribute('aria-valuenow',String(n));$('sharestatus').textContent='';
 updateCountdown();communityDisplay(communityData,communityData?'':'Loading community results…');
}
function updateCountdown(){if(!state?.done)return;const next=Date.parse(dayNow()+'T05:00:00Z')+86400000;let s=Math.max(0,Math.ceil((next-Date.now())/1000));$('nextDaily').textContent='Next daily in '+[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')}
function resultsBoard(){const d=communityData;$('resultboard').innerHTML=current.answers.map((p,i)=>{const hit=state.found.includes(p.rank),label=current.unit==='year'?'season':current.unit==='pick'?'pick':current.unit;
 return '<div class="result-answer '+(hit?'found':'missed')+'" aria-label="Rank '+esc(p.displayRank||p.rank)+', '+esc(p.name)+', '+(hit?'correct':'missed')+'"><div class="rank">'+esc(p.displayRank||p.rank)+'</div>'+photo(p,true)+'<div><div class="name">'+esc(p.name)+'</div><div class="answer-meta"><span>'+esc(p.hint||p.team)+'</span><span>'+esc(fmt(p))+' '+esc(label)+'</span></div><div class="answer-meta"><span class="answer-status">'+(hit?'Correct':'Missed')+'</span>'+(d?.count?'<span class="answer-rate">'+Math.round(d.counts[i]/d.count*100)+'% found</span>':'')+'</div></div></div>'
 }).join('');wireImages($('resultboard'));$('guesslabel').textContent=d?.count?'Guess rates from completed community attempts.':''}
function render(){if(!current||!state)return;updateDifficulty();document.querySelector('.summary').classList.remove('score-pop');let n=state.found.length;
 $('play').hidden=state.done;$('results').hidden=!state.done;$('question').textContent=current.title;$('count').textContent=n+'/10';$('fill').style.width=n*10+'%';$('fill').parentElement.setAttribute('aria-valuenow',n);
 document.querySelector('.top10-controls').style.display='';
 $('entry').disabled=$('submit').disabled=$('giveup').disabled=state.done;
 $('giveup').hidden=state.done;
 if(!state.done){$('board').innerHTML=current.answers.map(p=>slot(p)).join('');wireImages($('board'));lastHit=null;return}
 endScreenV4();
}
function finish(reason='manual'){if(!current||!state||state.done||!state.locked)return;state.done=true;state.reason=reason;lastHit=null;state.at=new Date().toISOString();store();observe();
 const history=read(prefix+'-history'),h=Array.isArray(history)?history:[];if(!h.some(r=>r.date===day&&r.id===current.id)){h.push({id:current.id,date:day,at:state.at,score:state.found.length,mode:'ALL',kind:gameMode(),expert:state.expert,strikes:state.strikes,reason:state.reason});safeSet(prefix+'-history',JSON.stringify(h))}
 render();document.querySelector('.summary').classList.add('score-pop');window.scrollTo(0,0);loadCommunity()
}
function feedback(s,kind){$('feedback').textContent=s;$('feedback').style.color=kind==='bad'?'var(--red)':kind==='good'?'var(--green)':'var(--muted)';$('entry').classList.remove('good','bad');if(kind)$('entry').classList.add(kind)}
$('guessform').addEventListener('submit',e=>{e.preventDefault();if(!current||!state||state.done||!state.locked)return;let q=norm($('entry').value);if(!q)return;let exact=current.answers.filter(p=>norm(p.name)===q),matches=exact.length?exact:current.answers.filter(p=>aliases(p).has(q));if(matches.length>1){feedback('More than one match — enter a full name.','bad');return}if(!matches.length){
 $('entry').value='';
 if(state.wrong.includes(q)){feedback('Already tried. No extra strike.');$('entry').focus();return}
 state.wrong.push(q);state.started=true;state.strikes=Math.min(3,state.strikes+1);store();if(state.strikes===3){finish('strikes');return}feedback('Not in this top ten. '+(3-state.strikes)+' strike'+(3-state.strikes===1?'':'s')+' remaining.','bad');observe();render();$('entry').select();return}let p=matches[0];if(state.found.includes(p.rank)){feedback(p.name+' is already on your list.');$('entry').value='';return}state.started=true;state.found.push(p.rank);lastHit=p.rank;$('entry').value='';if(soundOn()){audio.currentTime=0;audio.play().catch(()=>{})}feedback('Correct — '+p.name+' is #'+(p.displayRank||p.rank)+'.','good');store();if(state.found.length===10)finish('perfect');else{observe();render()}$('entry').focus()});
function communityDisplay(data,msg){communityData=data;
 $('communityStatus').textContent=(state.rules===5?(state.expert?'Expert':'Standard'):'Historical · mixed modes')+' · '+msg;$('communityCount').textContent=data?.count?data.count.toLocaleString('en-US')+(data.count===1?' attempt':' attempts'):'';
 $('percentile').textContent=$('average').textContent=$('perfectRate').textContent='—';
 $('hist').replaceChildren();$('histNote').textContent='No distribution available yet.';$('pickHighlights').innerHTML='<p class="result-note">Pick highlights appear when community results are available.</p>';
 if(data?.count){const n=state.found.length,mean=data.histogram.reduce((s,c,i)=>s+c*i,0)/data.count;
  $('percentile').textContent=Math.round(data.histogram.slice(0,n+1).reduce((s,c)=>s+c,0)/data.count*100)+'%';$('average').textContent=mean.toFixed(1);$('perfectRate').textContent=Math.round(data.histogram[10]/data.count*100)+'%';
  const bins=[[0,3],[4,5],[6,6],[7,7],[8,8],[9,9],[10,10]].map(([a,b])=>({a,b,label:a===b?String(a):a+'–'+b,count:data.histogram.slice(a,b+1).reduce((x,y)=>x+y,0)})),max=Math.max(1,...bins.map(b=>b.count));
  $('hist').innerHTML=bins.map(b=>'<div class="histitem '+(n>=b.a&&n<=b.b?'current':'')+'" title="'+b.label+'/10: '+b.count+' attempts"><i style="height:'+(b.count?Math.max(2,b.count/max*115):0)+'px"></i>'+b.label+'</div>').join('');
  $('histNote').textContent='Your score range is highlighted.';
  const best=data.counts.indexOf(Math.max(...data.counts)),worst=data.counts.lastIndexOf(Math.min(...data.counts));
  const highlight=(i,isBest)=>{const p=current.answers[i],rate=Math.round((isBest?data.counts[i]:data.count-data.counts[i])/data.count*100);return '<div class="result-pick '+(isBest?'best':'worst')+'"><div><div class="result-tag">'+(isBest?'Most guessed':'Most missed')+'</div><span class="result-pick-name">#'+esc(p.displayRank||p.rank)+' '+esc(p.name)+' · '+esc(p.team)+'</span></div><strong>'+rate+'%</strong></div>'};
  $('pickHighlights').innerHTML=highlight(best,true)+highlight(worst,false);
 }resultsBoard();
}
function validCommunity(d){const ints=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isSafeInteger(x)&&x>=0);return d&&Number.isSafeInteger(d.count)&&d.count>=0&&ints(d.histogram,11)&&ints(d.counts,10)&&d.histogram.reduce((a,b)=>a+b,0)===d.count&&d.counts.every(x=>x<=d.count)&&d.histogram.reduce((a,b,i)=>a+b*i,0)===d.counts.reduce((a,b)=>a+b,0)}
async function request(url,opts={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),6500);try{return await fetch(url,{...opts,signal:c.signal,cache:'no-store'})}finally{clearTimeout(t)}}
async function loadCommunity(){if(!current||!state?.done)return;const token=++comToken,c=current,d=day,found=[...state.found],pool=state.rules===5?{mode:state.expert?'expert':'standard'}:{};communityDisplay(null,'Loading community results…');let note='';
 try{
 if(d===dayNow()&&communityOn()&&state.at&&new Date(Date.parse(state.at)-18000000).toISOString().slice(0,10)===d){
  try{let id=safeGet('ckb-community-id-v1');if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id||'')){id=crypto.randomUUID();safeSet('ckb-community-id-v1',id)}
   const res=await request('/api/top-10-community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,day:d,challenge:c.id,...pool,found})});if(!res.ok)note=' · Submission unavailable';
  }catch{note=' · Submission unavailable'}
 }else if(d===dayNow())note=' · Sharing is off';
 const res=await request('/api/top-10-community?'+new URLSearchParams({day:d,challenge:c.id,...pool}));if(!res.ok)throw Error();const data=await res.json();if(token!==comToken||current!==c)return;if(data.mode!==(pool.mode||'historical')||!validCommunity(data))throw Error();
 communityDisplay(data,data.count?data.count.toLocaleString('en-US')+(data.count===1?' completed attempt':' completed attempts')+note:'No community results yet'+note)
 }catch{if(token===comToken&&current===c)communityDisplay(null,'Community unavailable. Your result is saved locally.')}
}
let dark=safeGet('ckbGameTheme')!=='light';function applyTheme(){dark=safeGet('ckbGameTheme')!=='light';document.body.classList.toggle('dark',dark);$('themesetting').textContent=dark?'Dark':'Light'}
function toggleTheme(){safeSet('ckbGameTheme',dark?'light':'dark');applyTheme()}
$('theme').onclick=toggleTheme;$('themesetting').onclick=toggleTheme;$('soundsetting').textContent=soundOn()?'On':'Off';$('soundsetting').onclick=()=>{safeSet('ckbsports-sound-enabled',soundOn()?'off':'on');$('soundsetting').textContent=soundOn()?'On':'Off'};
const tutorialSteps=[
 {title:'Name all ten players',copy:'Guess in any order. A correct answer reveals the player at their rank. Use a first, last or full name; ambiguous names need more detail. There is no timer.',art:'<div><b>4 / 10</b><div>Players found</div></div>'},
 {title:'Three strikes and you’re out',copy:'Each distinct incorrect guess costs one strike. The third strike finishes your attempt and shows the full ranking. Blank, repeated and ambiguous guesses are not strikes.',art:'<div class="strike-dots"><span class="strike-dot used">×</span><span class="strike-dot used">×</span><span class="strike-dot">×</span></div>'},
 {title:'Reveal team clues if needed',copy:'Start with clues hidden. You may show or hide them anytime. Once you reveal clues, your result counts as Standard; all guesses and strikes stay the same.',art:'<div><b>?</b><div>No team clue</div></div>'}
];
let tutorialIndex=0;
function showTutorial(i=0){tutorialIndex=i;const step=tutorialSteps[i];$('tutorialTitle').textContent=step.title;$('tutorialCopy').textContent=step.copy;$('tutorialArt').innerHTML=step.art;$('tutorialStep').textContent='Step '+(i+1)+' of 3';$('tutorialBack').hidden=i===0;$('tutorialNext').textContent=i===2?'Start playing':'Next';if(!$('helpdialog').open)$('helpdialog').showModal()}
function dismissTutorial(){safeSet(prefix+'-ui-v3-tutorial','1');$('helpdialog').close()}
$('tutorialBack').onclick=()=>showTutorial(Math.max(0,tutorialIndex-1));$('tutorialNext').onclick=()=>tutorialIndex===2?dismissTutorial():showTutorial(tutorialIndex+1);$('tutorialSkip').onclick=dismissTutorial;$('helpdialog').addEventListener('cancel',()=>safeSet(prefix+'-ui-v3-tutorial','1'));
function maybeTutorial(){return;if(!current||!state||state.done||state.started||safeGet(prefix+'-ui-v3-tutorial')==='1'||$('helpdialog').open)return;const p=document.getElementById('ckb-consent-panel');if(p&&!p.hidden){const watch=new MutationObserver(()=>{if(p.hidden){watch.disconnect();maybeTutorial()}});watch.observe(p,{attributes:true,attributeFilter:['hidden']});return}showTutorial(0)}

$('help').onclick=()=>showTutorial(0);$('menu').onclick=()=>{refreshArchive();$('settings').showModal()};$('giveup').onclick=()=>{if(current&&state.locked&&!state.done)$('finishdialog').showModal()};$('confirmfinish').onclick=()=>{$('finishdialog').close();finish()};
$('privacyPrefs').onclick=()=>{$('settings').close();window.ckbOpenPrivacy?.()};
$('recordsButton').onclick=()=>{$('settings').close();let h=read(prefix+'-history');h=Array.isArray(h)?h:[];const scores=h.map(r=>r.score).filter(n=>Number.isInteger(n)&&n>=0&&n<=10);$('recordstats').innerHTML=[['Completed challenges',scores.length],['Perfect scores',scores.filter(n=>n===10).length],['Average score',scores.length?(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1)+'/10':'—'],['Best score',scores.length?Math.max(...scores)+'/10':'—']].map(([l,v])=>'<div class="recordrow"><span>'+esc(l)+'</span><strong>'+esc(v)+'</strong></div>').join('');$('records').showModal()};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());$('archive').onchange=e=>{$('settings').close();if(e.target.value)load(e.target.value)};$('todaybutton').onclick=()=>load(dayNow());
$('openArchive').onclick=()=>{refreshArchive();$('settings').showModal()};
setInterval(updateCountdown,1000);
$('share').onclick=async()=>{if(!current||!state?.done)return;window.ckbAnalytics?.event('result_share_clicked',{game_mode:gameMode(),position:'ALL',...extra()});let text='CKBSPORTS | NFL Top 10\n'+labelDate(day)+' · '+current.title+'\n'+state.found.length+'/10 · '+rank(state.found.length)+' · '+(state.legacy?'Legacy rules':(state.expert?'Expert':'Standard')+' · '+state.strikes+'/3 strikes')+'\n'+current.answers.map(p=>state.found.includes(p.rank)?'■':'□').join('')+'\nPlay: https://ckbsports.app/top-10.html';try{if(navigator.share){await navigator.share({text});return}await navigator.clipboard.writeText(text);$('sharestatus').textContent='Copied to clipboard.'}catch(e){if(e.name==='AbortError')return;const t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();let ok=document.execCommand('copy');t.remove();$('sharestatus').textContent=ok?'Copied to clipboard.':text}};
window.addEventListener('storage',e=>{if(e.key==='ckbGameTheme')applyTheme();if(e.key==='ckbsports-sound-enabled')$('soundsetting').textContent=soundOn()?'On':'Off';if(e.key==='ckb-community-enabled-v1'&&state?.done)loadCommunity();if(current&&e.key===key())load(day)});
setInterval(()=>{const t=dayNow();if(t!==activeDay){const previous=activeDay;activeDay=t;refreshArchive();if(day===previous&&(!state||state.done||!state.started))load(t);else if(day!==t)$('todaybutton').hidden=false}},10000);
applyTheme();(async()=>{try{const r=await fetch('data/top-10/manifest.json',{cache:'no-store'});if(!r.ok)throw Error();manifest=await r.json();if(!manifest?.days||typeof manifest.days!=='object')throw Error();activeDay=dayNow();const requested=new URLSearchParams(location.search).get('day');await load(requested&&requested<=activeDay&&Object.hasOwn(manifest.days,requested)?requested:activeDay);if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",maybeTutorial,{once:true});else maybeTutorial()}catch{uiLoading('Top 10 is temporarily unavailable');$('feedback').textContent='Refresh to try again.'}})();
})();
