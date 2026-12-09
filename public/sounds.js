(()=>{
'use strict';
const key='ckbsports-sound-enabled';
let enabled=true;try{enabled=localStorage.getItem(key)!=='off'}catch{}
const audio=new Audio(new URL('control-click.mp3',new URL('sounds/',document.baseURI)).href);audio.preload='auto';audio.volume=.5;
const selector='a[href="index.html"],a[href*=".html?mode="],#dailyQuick,#unlimitedQuick,button[data-mode],button[data-kind],button[data-position],button[data-era],button.player,button.choice,button[data-role]';
function sync(){document.querySelectorAll('[data-sound-toggle]').forEach(b=>{b.textContent='SOUND: '+(enabled?'ON':'OFF');b.setAttribute('aria-pressed',String(enabled))})}
function play(){if(!enabled)return;try{audio.currentTime=0;audio.play().catch(()=>{})}catch{}}
document.addEventListener('click',e=>{const el=e.target.closest?.('button,a');if(!el||el.disabled||el.getAttribute('aria-disabled')==='true')return;
if(el.hasAttribute('data-sound-toggle')){enabled=!enabled;try{localStorage.setItem(key,enabled?'on':'off')}catch{}sync();return}
if(!el.matches(selector)||el.closest('#publicDialog,dialog'))return;
if(el.tagName==='A'&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&(!el.target||el.target==='_self')&&enabled){const url=new URL(el.href,location.href);if(url.origin===location.origin||location.protocol==='file:'){e.preventDefault();play();setTimeout(()=>location.assign(url.href),85);return}}
play();},true);
window.addEventListener('storage',e=>{if(e.key===key){enabled=e.newValue!=='off';sync()}});sync();
})();