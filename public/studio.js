(()=>{
const q=s=>document.querySelector(s),slug=(location.pathname.split('/').pop().replace('.html','')||'index').replace('stat-sniper-legacy','stat-sniper'),sniperV2=document.body.dataset.sniperVersion==='2'
const games={
'one-has-to-go':['One Has To Go','#936006','#ffcf67','Eliminate the player who fits the prompt least. Read the line below the question before you choose.'],
'nba-one-has-to-go':['One Has To Go','#936006','#ffcf67','Compare guards, forwards and centers together. Keep the players who fit the prompt best.'],
'salary-cap':['Salary Cap','#007653','#5ce2ad','Check the season and stat. Build the lineup with the highest total under today’s salary cap.','Draft one QB, two RBs and two WRs. Leave enough cash for every open slot.','The best affordable lineup earns 1,000. Compare your picks with the optimal roster.'],
'stat-sniper':['Stat Sniper','#7039cb','#bf9aff','Match the target for the season and stat shown. Stay at or below the line.','Choose one player at a time. Their hidden stat is added to your total.','Lock in early if another pick could push you over. An exact hit is perfect.'],
'start-bench-cut':['Start Bench Cut','#1756bd','#84baff','Read the scenario. Decide which player you would start, bench and cut.','Assign each role once. Change your mind before locking in the round.','Complete three rounds to see your decisions together. Daily results can show how other fans voted.'],
connections:['NFL Connections','#7144ac','#cda9ff','Find four groups of four NFL players. Think teams, draft classes and career milestones.','Select four players and submit. Open Hints if you need a clue about an unsolved group.','Solve all four groups before you run out of mistakes. Hints are tracked separately.'],
'name-rush':['Name Rush','#b84207','#ffab65','Read the category first. The 60-second clock starts with your first correct answer.','Type a matching player and submit. Try a surname to save time. Wrong guesses cost only time.','Each different correct player adds one. Review the names you missed when time runs out.'],
'top-10':['NFL Top 10','#193969','#91bfff'],
'nba-top-10':['NBA Top 10','#bc4506','#ff9955'],
'stat-replica':['NFL Stat Replica','#006c73','#75d9cf'],
'nba-stat-replica':['NBA Stat Replica','#006c73','#75d9cf']}
const g=games[slug],home=slug==='index',read=k=>{try{return localStorage.getItem(k)}catch{}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
const root=document.documentElement
function colors(){root.dataset.studio=read('ckbGameTheme')==='light'?'light':'dark'}
colors();document.addEventListener('click',()=>setTimeout(colors),true)
const nav='<a href="/">Games</a><a href="/insights">Insights</a><a href="/records">Records</a><a href="/archive">Archive</a><button data-view="feedback">Feedback</button>' 
const modal=document.createElement('dialog');modal.id='studio';document.body.append(modal)
const close='<button class="x2" aria-label="Close" data-close>×</button>'
function show(title,content){const branded=title==='Send feedback'||title==='Feedback sent';modal.classList.toggle('ckb-feedback-branded',branded);modal.innerHTML=close+(branded?'<a class="ckb-wordmark" href="/" aria-label="CKBsports home"><i aria-hidden="true"></i>CKBSPORTS</a>':'<small>CKBSPORTS</small>')+'<h2>'+title+'</h2>'+content;if(branded){const themeControl=(document.getElementById('theme')||document.getElementById('themeTop')||document.getElementById('themeToggle'));if(themeControl){const button=document.createElement('button');button.type='button';button.className='ckb-feedback-theme';const update=()=>{const light=read('ckbGameTheme')==='light';button.setAttribute('aria-label',light?'Switch to dark mode':'Switch to light mode');button.title=button.getAttribute('aria-label');button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(light?'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>')+'</svg>'};update();button.onclick=()=>{themeControl.click();colors();update()};modal.prepend(button)}}if(!modal.open)modal.showModal();modal.scrollTop=0;modal.querySelector('[data-close]').focus()}
const now=()=>new Date(Date.now()-5*36e5).toISOString().slice(0,10)
const fmt=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const label=k=>(k.includes('one-has')?(k.startsWith('nba')?'NBA · ':'NFL · '):'')+games[k][0]
const footer=document.createElement('div');footer.className='foot2';footer.innerHTML='<a href="/">Games</a>'+['About','Contact','Privacy','Cookies','Terms','Credits'].map(x=>'<a href="/'+x.toLowerCase()+'">'+x+'</a>').join('')+'<button data-view="feedback">Feedback</button><button data-view="privacy">Privacy settings</button>'
if(g||home){document.querySelectorAll('.ckb-site-links').forEach(el=>el.hidden=true);document.body.append(footer)}
const theme={'stat-sniper':'themeToggle','start-bench-cut':'themeTop','one-has-to-go':'quickTheme'}[slug]||'theme'
const settings={'stat-sniper':'menuTrigger','one-has-to-go':'menuTrigger','salary-cap':'settings','nba-one-has-to-go':'settings'}[slug]||'menu'
const seen='v2-seen-'+slug
let step=0
function tutorial(i){
 step=i
 const answers=slug.includes('one-has')?[g[3],'Choose one of four to eliminate. A new player takes the open spot while the pool lasts.','After 11 eliminations, your last player is your answer. Compare your daily pick with the community.']:g.slice(3)
 if(!answers.length)answers.push('Name all ten players in the category in any order. Check the season and qualifications.','Start with team clues hidden. Reveal or hide them any time; showing clues makes your result Standard.','Each wrong answer costs a strike. Find all ten before your third strike.')
 const samples=slug.includes('one-has')?['12 players|4 on screen','Keep|Eliminate|Keep|Keep','12 → 1|Your pick']:{
 'salary-cap':['$100M|5 open slots','QB|RB|RB|WR|WR','950|/ 1,000'],
 'stat-sniper':['Target|112 TD','62 + 25|87 TD','109 / 112|Lock in'],
 'start-bench-cut':['A|B|C','Start|Bench|Cut','Round 1|2|3'],
 connections:['A B C D|E F G H|I J K L|M N O P','A|F|K|P','4 groups|16 players'],
 'name-rush':['01:00|Ready','Smith ✓|00:59','14 found|6 missed']}[slug]||['#1|#2|…|#10','Clues hidden|Reveal clues','×|×|○']
 show(g[0],'<div class="demo2">'+samples[i].split('|').map(x=>'<b>'+x+'</b>').join('')+'</div><div class="steps2">'+[0,1,2].map(j=>'<i class="'+(j<=i?'lit':'')+'"></i>').join('')+'</div><small>STEP '+(i+1)+' OF 3</small><h3>'+['Your goal','How to play',slug.includes('one-has')||slug==='start-bench-cut'?'Your results':'How to score'][i]+'</h3><p>'+answers[i]+'</p><div class="row2"><button data-close>Skip</button><button data-prev '+(!i?'disabled':'')+'>Back</button><button class="go2" data-next>'+(i===2?'Play':'Next →')+'</button></div>')
 modal.querySelector('[data-next]').focus()
 const demo=modal.querySelector('.demo2')
 if(i===1){
 const trial=slug.includes('one-has')?['Eliminate B','A · B · C · D','A · E · C · D','B is out. E joins the board.']:({
 'stat-sniper':['Pick +25','62 / 112','87 / 112','25 left to the target'],
 'salary-cap':['Draft $18M QB','$100M · 5 open','$82M · 4 open','Two RBs and two WRs left'],
 'start-bench-cut':['Start A','A · B · C','A starts','Assign Bench and Cut to B and C.'],
 'connections':['Submit four','A · F · K · P','Group solved','12 players remain'],
 'name-rush':['Submit Smith','01:00 · 0 found','00:59 · 1 found','The clock is running.']
 })[slug]||['Show team clues','Team clue hidden','Team clue · DAL','Standard result · Three strikes still apply.']
 demo.innerHTML='<strong>'+trial[1]+'</strong><button type="button">'+trial[0]+'</button><small aria-live="polite">Practice example</small>'
 demo.classList.add('practice2')
 demo.querySelector('button').onclick=e=>{const on=e.currentTarget.textContent===trial[0];demo.querySelector('strong').textContent=trial[on?2:1];demo.querySelector('small').textContent=on?trial[3]:'Practice example';e.currentTarget.textContent=on?'Reset example':trial[0]}
 }
}
if(g&&!sniperV2){
 root.dataset.game=slug;root.style.setProperty('--sport',g[1]);root.style.setProperty('--night',g[2])
 const old=q('header,.header'),bar=document.createElement('div');bar.id='bar2'
 const svg=d=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
 bar.innerHTML='<a href="/" aria-label="Home">'+svg('M3 10L12 3L21 10V21H15V14H9V21H3Z')+'</a><div><small>CKBSPORTS</small><h1>'+g[0].replace(/(\S+)$/,'<span>$1</span>')+'</h1></div><button data-view="help" aria-label="How to play">?</button><button data-view="theme" aria-label="Toggle theme">'+svg('M21 13A9 9 0 0 1 11 3A9 9 0 1 0 21 13Z')+'</button><button data-view="settings" aria-label="Settings">'+svg('M4 6H20M4 12H20M4 18H20')+'</button>'
 old.before(bar);old.classList.add('old2')
 const modes=q('#sessionBar,.mode-row,.segments[aria-label="Game mode"],.mode')
 if(modes){modes.classList.add('modes2');bar.after(modes)}
 const check=()=>{if(read(seen)||modal.open)return;const panel=q('#ckb-consent-panel');if(panel&&!panel.hidden){new MutationObserver((_,o)=>{if(panel.hidden){o.disconnect();check()}}).observe(panel,{attributes:true,attributeFilter:['hidden']});return}
 if(!q('dialog[open]'))tutorial(0)}
 modal.onclose=()=>{if(modal.querySelector('.steps2'))set(seen,'1')}
 document.addEventListener('DOMContentLoaded',()=>setTimeout(check,300))
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.hasAttribute('data-close'))return modal.close()
 if(b.hasAttribute('data-next'))return step===2?modal.close():tutorial(step+1)
 if(b.hasAttribute('data-prev'))return tutorial(step-1)
 const view=b.dataset.view;if(!view)return
 if(view==='theme'){q('#'+theme).click();colors();return}
 if(view==='help')return tutorial(0)
 if(view==='settings')return show('Settings','<div class="options2"><button data-view="native">'+g[0]+' options →</button><button data-view="theme">Switch appearance</button>'+nav+'<button data-view="privacy">Privacy settings</button></div>')
 if(view==='native'||view==='privacy'){modal.close();return setTimeout(()=>view==='privacy'?window.ckbOpenPrivacy?.():q('#'+settings).click())}
 if(view==='feedback'){
 show('Send feedback','<p>Messages go privately to CKBsports. Include your email if you’d like a reply. <a href="/privacy.html">Privacy policy</a></p><form id="feedback2"><input name="website" hidden tabindex="-1" autocomplete="off" style="display:none"><select aria-label="Topic" name="topic"><option>Suggestion</option><option>Bug report</option><option>Other</option></select><textarea name="message" required maxlength="1500" placeholder="What would you change?" aria-label="Message"></textarea><input type="email" name="email" maxlength="254" placeholder="Email (optional)" aria-label="Email"><button class="go2">Send feedback</button></form>')
 q('#feedback2').onsubmit=async ev=>{ev.preventDefault();const data=Object.fromEntries(new FormData(ev.target));if(!data.message.trim())return alert('Please enter a message.')
 const form=ev.target,button=form.querySelector('button');button.disabled=true
 try{const r=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,page:slug})})
 if(r.status===429)return alert('Duplicate message or too many submissions. Please wait a minute.')
 if(!r.ok||!(await r.json()).ok)throw Error()
 if(form.isConnected&&modal.open)show('Feedback sent','<p>Thank you for helping improve CKBsports.</p>')
 }catch{alert('Unable to send feedback. Please try again or email contact@ckbsports.app.')}finally{button.disabled=false}}}
 if(view==='records'){
 const prefixes=['elimination-p2','nba-ohtg-v1','salary-cap-v7','sniper-p2','sbc-v1','connections-v1','name-rush-v1','top10-v1','nba-top10-v1','stat-replica-v1','nba-stat-replica-v1']
 show('Personal records','<p>Completed daily challenges saved in this browser, by game.</p>'+Object.keys(games).map((k,i)=>{
 const dates=new Set()
 try{
 const ledger=JSON.parse(read('ckb-daily-streak-ledger-v2')||'{}')
 for(const [date,ids] of Object.entries(ledger))if(Array.isArray(ids)&&ids.some(id=>id.startsWith(k+':')))dates.add(date)
 const prefix='ckb-'+prefixes[i]
 const history=JSON.parse(read(prefix+'-history')||'[]')
 if(Array.isArray(history))for(const r of history)if(r?.date&&(r.kind==='daily'||r.mode==='daily')&&(!r.at||new Date(Date.parse(r.at)-18e6).toISOString().slice(0,10)===r.date))dates.add(r.date)
 for(const key of Object.keys(localStorage)){
 if(!key.startsWith(prefix+'-')||!key.includes('-daily-'))continue
 const date=key.match(/-daily-(\d{4}-\d\d-\d\d)/)?.[1];if(!date)continue
 const state=JSON.parse(read(key))
 if((state?.done||state?.active?.length===1)&&(!state.at||new Date(Date.parse(state.at)-18e6).toISOString().slice(0,10)===date))dates.add(date)
 }
 }catch{}
 return '<div class="line2">'+label(k)+'<b>'+dates.size+'</b></div>'}).join(''))}
 if(view==='archive'){
 show('Daily archive','<p>Choose an earlier puzzle from games with published archives.</p><select aria-label="Game" id="game2">'+['connections','name-rush','top-10','nba-top-10','stat-replica','nba-stat-replica'].map(k=>'<option value="'+k+'">'+label(k)+'</option>').join('')+'</select><div class="options2" id="dates2"></div>')
 const select=q('#game2'),list=q('#dates2')
 select.onchange=async()=>{const k=select.value;list.textContent='Loading…';try{const d=k.includes('stat-replica')?{days:Object.keys((await import('/stat-replica-catalog.mjs')).CATALOG[k])}:await(await fetch('/data/'+k+'/'+(k==='connections'?'daily':'manifest')+'.json')).json();if(select.value!==k)return
 const days=Array.isArray(d.days)?d.days:d.days?Object.keys(d.days):d.puzzles.map((_,i)=>new Date(Date.parse(d.start)+864e5*i).toISOString().slice(0,10))
 list.innerHTML=days.filter(x=>x<now()&&/^\d{4}-\d\d-\d\d$/.test(x)).sort().reverse().map(x=>'<a href="/'+k+'?day='+x+'">'+fmt(x)+' →</a>').join('')||'No earlier dates available.'}catch{list.textContent='Archive unavailable.'}}
 select.onchange()}
 if(view==='insights'){
 show('Community insights','<p>'+fmt(now())+' · Daily submissions from players who opted in. Counts refresh when you reopen this panel.</p><div id="stats2">Loading…</div>')
 const list=q('#stats2')
 try{const res=await fetch('/api/insights');if(!res.ok)throw Error()
 const rows=await res.json(),counts={}
 for(const r of rows){const k=({'salary-cap-v2':'salary-cap','one-has-to-go-prompt-v1':'one-has-to-go','stat-sniper-v2':'stat-sniper'})[r.game]||r.game;if(Object.hasOwn(games,k))counts[k]=(counts[k]||0)+Number(r.attempts)}
 list.textContent=''
 for(const k of Object.keys(games).sort((a,b)=>(counts[b]||0)-(counts[a]||0))){const el=document.createElement('div'),n=document.createElement('b');el.className='line2';el.textContent=label(k);n.textContent=(counts[k]||0).toLocaleString();el.append(n);list.append(el)}
 }catch{list.textContent='Community results are temporarily unavailable.'}}

})

if(home){
 const feedbackFromLink=()=>{if(location.hash==='#feedback'){const button=document.querySelector('.foot2 button[data-view="feedback"]');if(button){button.click();history.replaceState(history.state,'',location.pathname+location.search)}}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',feedbackFromLink,{once:true});else feedbackFromLink();
 window.addEventListener('hashchange',feedbackFromLink);
}

})()
