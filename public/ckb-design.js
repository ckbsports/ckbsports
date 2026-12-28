/* CKBsports common chrome. Game-specific controls and state remain owned by each game. */
(()=>{
'use strict';
const slug=(location.pathname.split('/').pop()||'index').replace(/\.html$/,'');
const game=slug==='stat-sniper-legacy'?'stat-sniper':slug==='salary-cap-legacy'?'salary-cap':slug;
const titles={'stat-replica':'NFL Stat Replica','nba-stat-replica':'NBA Stat Replica','stat-sniper':'Stat Sniper','one-has-to-go':'One Has To Go','nba-one-has-to-go':'NBA One Has To Go','top-10':'NFL Top 10','nba-top-10':'NBA Top 10','name-rush':'Name Rush','connections':'NFL Connections','salary-cap':'Salary Cap','start-bench-cut':'Start Bench Cut'};
const launch={'stat-replica':'2026-12-26','nba-stat-replica':'2026-12-26','stat-sniper':slug==='stat-sniper-legacy'?'2026-12-23':'2026-12-27','one-has-to-go':'2026-12-23','nba-one-has-to-go':'2026-12-23','top-10':'2026-12-18','nba-top-10':'2026-12-21','name-rush':'2026-12-15','connections':'2026-12-13','salary-cap':'2026-12-23','start-bench-cut':'2026-12-23'};
const icons={home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M20.8 14.1A9 9 0 0 1 9.9 3.2 9 9 0 1 0 20.8 14.1Z"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',chevron:'<path d="m9 5 7 7-7 7"/>',sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>'};
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
const brand='<span class="ckb-unified-wordmark"><i aria-hidden="true"></i>CKBSPORTS</span>';
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
const q=s=>document.querySelector(s),id=s=>document.getElementById(s),isGame=!!titles[game],root=document.documentElement;
const today=()=>new Date(Date.now()-18000000).toISOString().slice(0,10);
const nav=[['Games','/'],['Community insights','/insights'],['Personal records','/records'],['Daily archive','/archive']];
const formatDate=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d||'')&&Number.isFinite(Date.parse(d));
let themeButton,settings,feedback,old;
const recordingKey='ckb-recording-mode-v1';
let recording=read(recordingKey)==='on',modeGroup,modeAnchor;
let safeGuides=false,recordingMain,fitWatch,fitResize,fitFrame=0;
let appliedRecording=null,normalScroll=null,layoutFrame=0;
const fitProperties=['--ckb-capture-scale','--ckb-content-fit','--ckb-content-offset'];
function contentFit(){
 fitFrame=0;
 if(!recording||!recordingMain)return;
 const box=document.body,bodyRect=box.getBoundingClientRect(),mainRect=recordingMain.getBoundingClientRect();
 const bodyScale=bodyRect.width/box.offsetWidth;
 if(!Number.isFinite(bodyScale)||bodyScale<=0)return;
 const cs=getComputedStyle(box);
 const availableW=box.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
 const availableH=(bodyRect.bottom-mainRect.top)/bodyScale-parseFloat(cs.paddingBottom);
 // offset/scroll sizes are untransformed logical dimensions; the CSS transform
 // scales only the game content, not the capture rectangle or reserved margins.
 const contentW=Math.max(recordingMain.offsetWidth,recordingMain.scrollWidth);
 const contentH=Math.max(recordingMain.offsetHeight,recordingMain.scrollHeight);
 if(!(contentW>0&&contentH>0&&availableW>0&&availableH>0))return;
 // Tiny layout rounding reserve prevents a last-pixel crop after browser zoom.
 const scale=Math.min(1,(availableW-2)/contentW,(availableH-2)/contentH);
 if(!(scale>0))return;
 root.style.setProperty('--ckb-content-fit',String(scale));
 root.style.setProperty('--ckb-content-offset',Math.max(0,(availableW-contentW*scale)/2)+'px');
}
function queueContentFit(){
 if(recording&&recordingMain&&!fitFrame)fitFrame=requestAnimationFrame(contentFit);
}
const fitRecording=()=>{
 if(!recording)return;
 const scale=Math.max(.12,Math.min(1,(window.innerWidth-20)/1080,(window.innerHeight-20)/960));
 root.style.setProperty('--ckb-capture-scale',String(scale));
 queueContentFit();
};
function stopContentFit(){
 // Cancel independently of observer existence: a resize or image load can
 // have queued a frame even before observers were installed.
 if(fitFrame){cancelAnimationFrame(fitFrame);fitFrame=0;}
 fitWatch?.disconnect();fitWatch=null;
 fitResize?.disconnect();fitResize=null;
 recordingMain?.removeEventListener('load',queueContentFit,true);
 recordingMain?.removeEventListener('transitionend',queueContentFit,true);
}
function syncFitObserver(){
 if(!recording||!recordingMain)return;
 if(!fitWatch){
  // All dynamically added cards, revealed stats, results and image loads re-fit.
  fitWatch=new MutationObserver(queueContentFit);
  fitWatch.observe(recordingMain,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['hidden','class','style','src']});
  if(typeof ResizeObserver!=='undefined'){
   fitResize=new ResizeObserver(queueContentFit);
   fitResize.observe(recordingMain);
   fitResize.observe(document.body);
  }
  document.fonts?.ready.then(queueContentFit);
  recordingMain.addEventListener('load',queueContentFit,true);
  recordingMain.addEventListener('transitionend',queueContentFit,true);
 }
 queueContentFit();
}
function syncGuides(){
 root.dataset.ckbSafeGuides=recording&&safeGuides?'on':'off';
 // The root uses the same data attribute for CSS. Query only the actual
 // Settings button, or the root would receive hidden and aria-pressed.
 const guide=settings?.querySelector('button[data-ckb-safe-guides]');
 if(guide){
  guide.hidden=!recording;
  guide.setAttribute('aria-pressed',String(safeGuides));
  const value=guide.querySelector('strong');
  if(value)value.textContent=safeGuides?'On':'Off';
 }
}
function syncRecording(){
 if(!isGame)return;
 const changed=appliedRecording!==recording;
 const leaving=appliedRecording===true&&!recording;
 if(changed){
  // Native dialog.close() restores focus in the current layout. Close it
  // before changing zoom/overflow, not after the regular page is restored.
  if(settings?.open)close(settings);
  if(layoutFrame){cancelAnimationFrame(layoutFrame);layoutFrame=0;}
  if(recording&&appliedRecording===false)normalScroll={left:window.scrollX||0,top:window.scrollY||0};
  appliedRecording=recording;
  if(!recording){
   stopContentFit();
   safeGuides=false;
   for(const p of fitProperties)root.style.removeProperty(p);
  }
  root.dataset.ckbRecording=recording?'on':'off';
  // Keep the original nodes, handlers and ordering. Don't reparent them
  // again each time Settings is reopened.
  if(recording&&modeGroup&&modeAnchor&&id('ckb-common-date')){
   modeGroup.classList.add('ckb-recording-mode-control');
   id('ckb-common-date').after(modeGroup);
  }else if(!recording&&modeGroup&&modeAnchor){
   if(modeAnchor.nextSibling!==modeGroup)modeAnchor.after(modeGroup);
   modeGroup.classList.remove('ckb-recording-mode-control');
  }
  if(recording){fitRecording();syncFitObserver();}
 }
 syncGuides();
 const b=q('[data-ckb-recording-toggle]');
 if(b){b.setAttribute('aria-pressed',String(recording));b.querySelector('strong').textContent=recording?'On':'Off';}
 if(leaving){
  // Resolve the ordinary CSS now that capture zoom, transform and clipping
  // no longer apply. Restore a normal scroll position without navigating or
  // touching the live game state. A second toggle cancels this layout pass.
  void root.offsetWidth;
  window.scrollTo({left:normalScroll?.left||0,top:normalScroll?.top||0,behavior:'instant'});
  normalScroll=null;
  layoutFrame=requestAnimationFrame(()=>{
   layoutFrame=0;
   if(!recording)window.dispatchEvent(new Event('resize'));
  });
 }
}
function toggleRecording(){
 // Dismiss the top-layer dialog while its old geometry is still valid.
 close(settings);
 recording=!recording;
 try{localStorage.setItem(recordingKey,recording?'on':'off')}catch{}
 syncRecording();
}
const light=()=>read('ckbGameTheme')==='light'||(!read('ckbGameTheme')&&(root.dataset.theme==='light'||root.classList.contains('light')));
function syncTheme(){root.dataset.ckbDesignTheme=light()?'light':'dark';if(themeButton){themeButton.innerHTML=svg(light()?'moon':'sun');themeButton.setAttribute('aria-label',light()?'Switch to dark mode':'Switch to light mode');themeButton.title=themeButton.getAttribute('aria-label')};for(const b of document.querySelectorAll('button[data-ckb-design-theme]')){if(b!==themeButton){b.querySelector('strong')?.replaceChildren(light()?'Light':'Dark');b.setAttribute('aria-label',light()?'Switch to dark mode':'Switch to light mode')}}}
function theme(){const native=old?.querySelector('[data-view="theme"]')||id('themeTop')||id('quickTheme')||id('theme')||id('themeToggle');if(native)native.click();syncTheme();setTimeout(syncTheme,30)}
function lockSound(){const key='ckbsports-sound-enabled',oldValue=read(key),newValue=oldValue==='off'?'on':'off';try{localStorage.setItem(key,newValue);window.dispatchEvent(new StorageEvent('storage',{key,oldValue,newValue,storageArea:localStorage}))}catch{}syncSound()}
function syncSound(){const on=read('ckbsports-sound-enabled')!=='off',b=q('button[data-ckb-unified-sound]');if(b){b.querySelector('strong').textContent=on?'On':'Off';b.setAttribute('aria-pressed',String(on))}}
function close(d){if(d?.open)d.close()}
function options(){close(settings);if(game==='stat-sniper'&&slug!=='stat-sniper-legacy')return id('setup')?.click();if(game.includes('stat-replica')){location.href=game.startsWith('nba')?'/stat-replica?mode=daily':'/nba-stat-replica?mode=daily';return}if(slug==='salary-cap-legacy')return id('menuButton')?.click();let b=old?.querySelector('[data-view="settings"]');if(b){ // Open the native game-specific options directly, not the previous generic dialog.
 const target=({'one-has-to-go':'menuTrigger','stat-sniper':'menuTrigger','start-bench-cut':'menu','salary-cap':'settings','nba-one-has-to-go':'settings'})[game]||'menu';
 return id(target)?.click();
}}
function dialog(name){let d=document.createElement('dialog');d.className='ckb-unified-dialog';d.setAttribute('aria-label',name);document.body.append(d);d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close(d)}});return d}
function head(name){return '<div class="ckb-unified-dialog-head"><div>'+brand+'<h2>'+name+'</h2></div><button type="button" class="ckb-unified-icon" data-ckb-dismiss aria-label="Close">'+svg('close')+'</button></div>'}
function showSettings(){
 if(!settings){settings=dialog('Settings');const option=game.includes('stat-replica')?'Play '+(game.startsWith('nba')?'NFL':'NBA')+' Stat Replica':game==='stat-sniper'&&slug!=='stat-sniper-legacy'?'Unlimited settings':'Game options';
 settings.innerHTML=head('Settings')+'<div class="ckb-unified-settings"><h3>Game preferences</h3><button data-ckb-options>'+option+svg('chevron')+'</button><button data-ckb-unified-sound>Sound <strong>On</strong></button><button data-ckb-design-theme>Appearance <strong></strong></button><button data-ckb-recording-toggle aria-pressed="false"><span>Recording Mode<small class="ckb-recording-setting-hint">9:8 gameplay frame · fits the board and results without scrolling</small></span><strong>Off</strong></button><button data-ckb-safe-guides hidden aria-pressed="false"><span>Safe area guides<small class="ckb-recording-setting-hint">Preview reserved overlay space; turn off before recording</small></span><strong>Off</strong></button><h3>CKBsports</h3>'+nav.map(([n,u])=>'<a href="'+u+'">'+n+svg('chevron')+'</a>').join('')+'<button data-ckb-feedback>Feedback'+svg('chevron')+'</button><button data-ckb-privacy-open>Privacy settings'+svg('chevron')+'</button></div>';
 settings.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-ckb-dismiss'))close(settings);else if(b.hasAttribute('data-ckb-options'))options();else if(b.hasAttribute('data-ckb-unified-sound'))lockSound(b);else if(b.hasAttribute('data-ckb-design-theme'))theme();else if(b.hasAttribute('data-ckb-recording-toggle'))toggleRecording();else if(b.hasAttribute('data-ckb-safe-guides')){safeGuides=!safeGuides;syncGuides();close(settings);}else if(b.hasAttribute('data-ckb-feedback')){close(settings);openFeedback()}else if(b.hasAttribute('data-ckb-privacy-open')){close(settings);window.ckbOpenPrivacy?.()}});
 }
 syncTheme();syncSound();syncRecording();settings.showModal();
}
function openFeedback(){
 // One shared form on every page, with the existing feedback API and honeypot.
 if(!feedback){feedback=dialog('Send feedback');feedback.innerHTML=head('Send feedback')+'<p>Messages go privately to CKBsports. Include your email if you’d like a reply. <a href="/privacy">Privacy policy</a></p><form><input name="website" hidden tabindex="-1" autocomplete="off"><label>Topic<select name="topic"><option>Suggestion</option><option>Bug report</option><option>Other</option></select></label><label>Message<textarea name="message" required maxlength="1500" placeholder="What would you change?"></textarea></label><label>Email (optional)<input name="email" type="email" maxlength="254" placeholder="Email (optional)"></label><p class="ckb-feedback-status" role="status"></p><button class="ckb-feedback-send" type="submit">Send feedback</button></form>';
 const top=feedback.querySelector('.ckb-unified-dialog-head');const control=document.createElement('button');control.type='button';control.className='ckb-unified-icon';const sync=()=>{control.setAttribute('aria-label',light()?'Switch to dark mode':'Switch to light mode');control.innerHTML=svg(light()?'moon':'sun')};sync();control.onclick=()=>{theme();sync()};top.insertBefore(control,top.lastElementChild);feedback.querySelector('[data-ckb-dismiss]').onclick=()=>close(feedback);
 feedback.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,data=Object.fromEntries(new FormData(f)),status=f.querySelector('[role=status]'),btn=f.querySelector('[type=submit]');if(!data.message.trim()){status.textContent='Please enter a message.';return}btn.disabled=true;try{const r=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,page:slug})});if(r.status===429){status.textContent='Please wait a minute before trying again.';return}if(!r.ok||!(await r.json()).ok)throw Error();f.reset();status.textContent='Feedback sent. Thank you.'}catch{status.textContent='Unable to send feedback. Please try again or email contact@ckbsports.app.'}finally{btn.disabled=false}}
 }feedback.showModal();
}
function dateMode(){
 const buttons=[...document.querySelectorAll('button')].filter(x=>['daily','unlimited'].includes(x.textContent.trim().toLowerCase())&&!x.closest('dialog'));const active=buttons.find(x=>x.getAttribute('aria-pressed')==='true'||x.classList.contains('selected')||x.classList.contains('active')||x.classList.contains('on'));
 const unlimited=active?active.textContent.trim().toLowerCase()==='unlimited':new URLSearchParams(location.search).get('mode')==='unlimited'&&buttons.length>0;
 let d=window.ckbArchiveDay||new URLSearchParams(location.search).get('day')||today();
 const inputs={'one-has-to-go':'daySelect','stat-sniper':'daySelect','start-bench-cut':'day','name-rush':'archive','top-10':'archive','nba-top-10':'archive'};const chosen=id(inputs[game])?.value;if(valid(chosen)&&!unlimited)d=chosen;
 if(game==='salary-cap'){const selected=id('sample')?.value; if(valid(selected))d=selected;}
 return {d:valid(d)?d:today(),unlimited};
}
function updateDate(){const line=id('ckb-common-date');if(!line)return;const {d,unlimited}=dateMode();let n=Math.round((Date.parse(d)-Date.parse(launch[game]))/86400000)+1;const ends={'stat-replica':'2027-03-25','nba-stat-replica':'2027-03-25','stat-sniper':slug==='stat-sniper-legacy'?'2026-12-26':'2027-06-24','salary-cap': '2027-03-22','top-10':'2027-03-21','nba-top-10':'2027-03-21','name-rush':'2027-03-14'};const text=unlimited?'Unlimited':formatDate(d)+(n>0&&(!ends[game]||d<=ends[game])?' · #'+n:'');const label=unlimited?'Unlimited':d===today()?'Daily':'Archive';if(line.dataset.value!==text+label){line.dataset.value=text+label;line.querySelector('span').textContent=text;line.querySelector('b').textContent=label}}
function init(){
 if(isGame){
  old=q('#bar2')||q('header,.header');if(!old)return;
  const header=document.createElement('div');header.className='ckb-unified-game-header';header.setAttribute('role','banner');header.innerHTML='<a class="ckb-unified-icon" aria-label="Home" href="/">'+svg('home')+'</a><div class="ckb-unified-title">'+brand+'<h1>'+titles[game].replace(/(\S+)$/,'<span>$1</span>')+'</h1></div><button class="ckb-unified-icon" type="button" aria-label="How to play">?</button><button class="ckb-unified-icon" type="button" data-ckb-design-theme></button><button class="ckb-unified-icon" type="button" aria-label="Settings" aria-haspopup="dialog">'+svg('menu')+'</button>';
  old.before(header);old.classList.add('ckb-design-old-header');if(slug==='salary-cap-legacy')document.querySelectorAll('.topbutton').forEach(n=>n.classList.add('ckb-design-old-header'));
  // Keep native handlers available without leaving duplicate accessible controls.
  header.querySelector('[aria-label="How to play"]').onclick=()=>{(old.querySelector('[data-view="help"]')||id('help')||id('helpButton'))?.click()};
  themeButton=header.querySelector('[data-ckb-design-theme]');themeButton.onclick=theme;header.querySelector('[aria-label="Settings"]').onclick=showSettings;
  const date=document.createElement('div');date.id='ckb-common-date';date.innerHTML='<span></span><b></b>';header.after(date);
  const selectors={'stat-replica':'.daily-line','nba-stat-replica':'.daily-line','top-10':'#dateLabel','nba-top-10':'#dateLabel','connections':'#date','name-rush':'.practice-label','salary-cap':'.previewline .eyebrow','stat-sniper':'#contextLabel'};
  if(selectors[game])q(selectors[game])?.classList.add('ckb-design-old-date');
  root.dataset.ckbDesignGame=game;
  root.dataset.ckbDesignRoute=slug;
  if(game==='one-has-to-go'||game==='nba-one-has-to-go'){
   modeGroup=old.querySelector(game==='one-has-to-go'?'#sessionBar':'.mode-row');
   if(modeGroup){modeAnchor=document.createComment('native mode control');modeGroup.before(modeAnchor);}
  }
  recordingMain=q('main');
  syncRecording();
  window.addEventListener('resize',fitRecording);
  window.addEventListener('storage',e=>{if(e.key===recordingKey||e.key===null){recording=read(recordingKey)==='on';syncRecording();}});
  updateDate();
  // Mode/date changes can occur via game controls, archive selectors and daily reset.
  document.addEventListener('click',()=>setTimeout(updateDate,0));document.addEventListener('change',()=>setTimeout(updateDate,0));setInterval(updateDate,1000);
 }
 document.querySelectorAll('.ckb-tip').forEach(el=>el.remove());
 // Existing footer copies are hidden but their scripts and navigation handlers stay intact.
 document.querySelectorAll('footer,.foot2,.ckb-site-links,.site-links').forEach(el=>{if(!el.closest('dialog'))el.classList.add('ckb-design-old-footer')});
 const f=document.createElement('div');f.setAttribute('role','contentinfo');f.className='ckb-unified-footer';f.innerHTML='<p class="ckb-unified-copyright">© '+new Date().getFullYear()+' CKBsports · Independent sports games</p><nav aria-label="Site information">'+[['Games','/'],['About','/about'],['Contact','/contact'],['Privacy','/privacy'],['Cookies','/cookies'],['Terms','/terms'],['Credits','/credits']].map(([n,u])=>'<a href="'+u+'">'+n+'</a>').join('')+'<button type="button" data-ckb-feedback>Feedback</button><button type="button" data-ckb-privacy-open>Privacy settings</button></nav>';document.body.append(f);root.classList.add('ckb-unified-ready');
 f.querySelector('[data-ckb-feedback]').onclick=openFeedback;f.querySelector('[data-ckb-privacy-open]').onclick=()=>window.ckbOpenPrivacy?.();
 syncTheme();document.addEventListener('click',()=>setTimeout(syncTheme,0),true);window.addEventListener('storage',syncTheme);
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-view="feedback"],button[data-feedback]');if(!b||b.closest('.ckb-unified-dialog'))return;e.preventDefault();e.stopImmediatePropagation();for(const d of document.querySelectorAll('dialog[open]'))d.close();openFeedback()},true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
