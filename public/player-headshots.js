/* CKB shared player image fallback v1. Only explicit player art uses this service. */
(()=>{
'use strict';
const NFL=window.CKB_NFL_IMAGE_DATA||{}, NBA=window.CKB_NBA_IMAGE_DATA||{};
const testMode=typeof location!=='undefined'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)?new URLSearchParams(location.search).get('ckb-headshots-test'):null;
const norm=v=>String(v||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const short=v=>norm(v).replace(/(?:iii|ii|jr|sr)$/,'');
const esp=(s,id)=>/^\d+$/.test(String(id||''))?'https://a.espncdn.com/i/headshots/'+s.toLowerCase()+'/players/full/'+id+'.png':'';
const names=new Map(),espIds=new Map(),nflUrls=new Map();
for(const [id,r] of Object.entries(NFL)){
 for(const k of new Set([norm(r.n),short(r.n)])){if(!names.has(k))names.set(k,[]);names.get(k).push(r)}
 if(r.e){if(!espIds.has(r.e))espIds.set(r.e,[]);espIds.get(r.e).push(r)}
 if(r.h){if(!nflUrls.has(r.h))nflUrls.set(r.h,[]);nflUrls.get(r.h).push(r)}
}
const nbaNames=new Map(Object.values(NBA).map(x=>[norm(x.n),x]));
const only=a=>a?.length===1?a[0]:null;
const teamsNFL={ARI:['#97233f','#111','#fff'],ATL:['#a71930','#111','#fff'],BAL:['#241773','#d0b240','#fff'],BUF:['#16468e','#df424d','#fff'],CAR:['#0085ca','#101820','#fff'],CHI:['#14274a','#e64100','#fff'],CIN:['#232323','#f66b31','#fff'],CLE:['#311d00','#ff3c00','#fff'],DAL:['#003594','#8694a0','#fff'],DEN:['#fb4f14','#002244','#fff'],DET:['#0076b6','#b0b7bc','#fff'],GB:['#203731','#ffb612','#fff'],HOU:['#03202f','#a71930','#fff'],IND:['#002c5f','#a2aaad','#fff'],JAX:['#006778','#d7a22a','#fff'],KC:['#be2036','#ffb81c','#fff7e8'],LAC:['#0080c6','#ffc20e','#fff'],LAR:['#003594','#ffd100','#fff'],LV:['#222','#a5acaf','#fff'],MIA:['#008e97','#fc4c02','#fff'],MIN:['#512d85','#ffca40','#fff'],NE:['#002244','#c60c30','#fff'],NO:['#212121','#d3bc8d','#fff'],NYG:['#0b2265','#a71930','#fff'],NYJ:['#125740','#fff','#fff'],PHI:['#004c54','#a5acaf','#fff'],PIT:['#252525','#ffb612','#fff'],SEA:['#002244','#69be28','#fff'],SF:['#aa0000','#b3995d','#fff'],TB:['#d50a0a','#ff7900','#fff'],TEN:['#0c2340','#4b92db','#fff'],WAS:['#5a1414','#ffb612','#fff']};
const teamsNBA={ATL:['#c8102e','#fdb927','#fff'],BOS:['#007a33','#fff','#fff'],BRK:['#171717','#fff','#fff'],CHI:['#ce1141','#171717','#fff'],CHO:['#00788c','#1d1160','#fff'],CLE:['#860038','#fdbb30','#fff'],DAL:['#00538c','#b8c4ca','#fff'],DEN:['#182948','#fec524','#fff'],DET:['#1d42ba','#c8102e','#fff'],GSW:['#1d428a','#ffc72c','#ffdb5e'],HOU:['#ce1141','#202020','#fff'],IND:['#002d62','#fdbb30','#fff'],LAC:['#1d428a','#c8102e','#fff'],LAL:['#f0bd2d','#552583','#552583'],MEM:['#5d76a9','#12173f','#fff'],MIA:['#98002e','#f9a01b','#fff'],MIL:['#00471b','#eee3ce','#fff'],MIN:['#0c2340','#78be20','#fff'],NOP:['#0c2340','#85714d','#fff'],NYK:['#006bb6','#f58426','#fff'],OKC:['#007ac1','#ef3b24','#fff'],ORL:['#0077c0','#c4ced4','#fff'],PHI:['#006bb6','#ed174c','#fff'],PHO:['#1d1160','#e56020','#fff'],POR:['#222','#e03a3e','#fff'],SAC:['#5a2d81','#b5b5b5','#fff'],SAS:['#222','#c4ced4','#fff'],TOR:['#ce1141','#222','#fff'],UTA:['#341c5c','#bba4dc','#fff'],WAS:['#002b5c','#e31837','#fff'],SEA:['#00653a','#ffc200','#fff'],NJN:['#002a60','#c8102e','#fff'],VAN:['#00a89e','#ce1141','#fff'],NOH:['#008ca8','#fdb927','#fff'],CHH:['#00788c','#1d1160','#fff'],PHW:['#1d428a','#ffc72c','#fff'],SFW:['#1d428a','#ffc72c','#fff'],MNL:['#552583','#f0bd2d','#fff']};
function team(s,t){t=String(t||'').trim().toUpperCase().split(/\s*\/\s*/).at(-1);
 return (s==='NFL'?{LA:'LAR',JAC:'JAX',WSH:'WAS',OAK:'LV',SD:'LAC',STL:'LAR'}:{BKN:'BRK',CHA:'CHO',PHX:'PHO',NO:'NOP',GS:'GSW',SA:'SAS',UTAH:'UTA',WSH:'WAS'})[t]||t}
function safe(s,url){
 if(typeof url!=='string'||!url)return '';
 try {const u=new URL(url);if(u.protocol!=='https:'||/(?:^|[\/_-])(?:no[_-]?(?:image|photo|headshot)|default|silhouette|generic|placeholder|unknown|undefined|null|0)(?:[._/-]|$)/i.test(u.pathname.split('/').pop()))return '';
 if(u.hostname==='a.espncdn.com'&&new RegExp('/i/headshots/'+s.toLowerCase()+'/players/').test(u.pathname))return u.href;
 if(s==='NFL'&&u.hostname==='static.www.nfl.com'&&u.pathname.startsWith('/image/'))return u.href;
 if(s==='NBA'&&u.hostname==='cdn.nba.com'&&u.pathname.startsWith('/headshots/nba/'))return u.href;
 }catch{}return '';
}
function season(v){const m=String(v||'').match(/^(\d{4})(?:[–-](\d{2}|\d{4}))?$/);if(!m)return null;const a=Number(m[1]),b=m[2]?Number(m[2].length===2?m[1].slice(0,2)+m[2]:m[2]):a;return b===a||b===a+1?b:null}
function getRecord(s,p){
 if(s==='NBA'){const id=String(p.nbaId||String(p.primary||'').match(/\/(\d+)\.png(?:\?|$)/)?.[1]||'');return NBA[id]||nbaNames.get(norm(p.name))||null}
 const id=p.playerId||p.gsisId||p.id;
 if(NFL[id])return NFL[id];
 // Use exact mapped ID/source only when name agrees; do not let a stale ID map to a different person.
 const ep=String(p.espn||String(p.primary||'').match(/\/players\/full\/(\d+)\.png/)?.[1]||'');
 let r=only(espIds.get(ep))||only(nflUrls.get(p.primary))||only(nflUrls.get(p.secondary));
 if(r&&short(r.n)===short(p.name))return r;
 const arr=names.get(norm(p.name))||names.get(short(p.name))||[];
 const t=team(s,p.team),y=season(p.season),pos=p.pos||p.position;
 const matching=arr.filter(r=>(!pos||!r.pos||pos===r.pos)&&(!t||team(s,r.t)===t||Object.keys(r.j||{}).some(k=>k.endsWith('/'+t)&&(!y||k.startsWith(y+'/')))));
 return only(matching)||only(arr)||null;
}
function resolve(p){
 const s=p.sport==='NBA'?'NBA':'NFL',r=getRecord(s,p),n=p.name||r?.n||'',t=team(s,p.team||r?.t),y=season(p.season);
 const mappedEsp=esp(s,r?.e),mappedAlt=s==='NFL'?safe(s,r?.h):'';
 const explicit=safe(s,p.primary||p.photo||p.headshot);
 const urls=[explicit,safe(s,p.secondary||p.fallback),mappedEsp,mappedAlt].filter(Boolean);
 let unique=[];for(const url of urls){let k=url.split('?')[0];if(!unique.some(x=>x.split('?')[0]===k))unique.push(url)}
 // ESPN is primary for NFL when original page has no primary; NBA's primary stays NBA CDN.
 let number='';
 const j=r?.j||{},keys=Object.keys(j);
 if(t&&y)number=j[y+'/'+t]||'';
 else if(t){const values=new Set(keys.filter(k=>k.endsWith('/'+t)).map(k=>j[k]));if(values.size===1)number=[...values][0]}
 // No team supplied: use the registry's latest team/season, not an invented team.
 if(!p.team&&s==='NFL'&&r?.t&&r.y)number=j[r.y+'/'+team(s,r.t)]||number;
 return {s,n,t,y,urls:unique.slice(0,2),number,record:r,recent:p.recent===true};
}
const cache=new Map(),rosters=new Map(),jerseys=new Map(),tokens=new WeakMap();
function probe(url){if(cache.has(url))return cache.get(url);
 const promise=new Promise(resolve=>{const im=new Image();let settled=false;const done=ok=>{if(settled)return;settled=true;clearTimeout(timer);im.onload=im.onerror=null;resolve(ok)};const timer=setTimeout(()=>done(false),3500);im.onload=()=>done(im.naturalWidth>2&&im.naturalHeight>2);im.onerror=()=>done(false);im.src=url;});cache.set(url,promise);return promise}
const nbaTeams={BRK:'bkn',CHO:'cha',GSW:'gs',NOP:'no',NYK:'ny',PHO:'phx',SAS:'sa',UTA:'utah',WAS:'wsh'};
function roster(t){if(!teamsNBA[t])return Promise.resolve([]);if(rosters.has(t))return rosters.get(t);
 const p=(async()=>{const c=new AbortController(),timer=setTimeout(()=>c.abort(),2500);try{const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/'+(nbaTeams[t]||t.toLowerCase())+'/roster',{signal:c.signal});if(!r.ok)return [];const d=await r.json();return (d.athletes||[]).flatMap(a=>a.items||[a])}catch{return []}finally{clearTimeout(timer)}})();rosters.set(t,p);return p;
}
function jersey(q){
 const colors=(q.s==='NBA'?teamsNBA:teamsNFL)[q.t]||['#687584','#c7d0d8','#fff'];
 const name=String(q.n||'').trim().replace(/\s+(?:Jr\.?|Sr\.?|II|III|IV)$/i,'').split(/\s+/).pop().toUpperCase().slice(0,24);
 const key=[q.s,q.t,name,q.number].join('|');if(jerseys.has(key))return jerseys.get(key);
 const c=document.createElement('canvas');c.width=360;c.height=300;const x=c.getContext('2d');
 if(!x)return '';x.scale(2,2);
 const [body,trim,letters]=colors;
 const poly=(points,fill)=>{x.beginPath();points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=fill;x.fill()};
 const box=q.s==='NBA'?[[45,8],[70,8],[77,26],[103,26],[110,8],[135,8],[131,38],[143,57],[143,142],[37,142],[37,57],[49,38]]:[[57,10],[73,5],[80,16],[100,16],[107,5],[123,10],[170,37],[153,72],[127,60],[127,142],[53,142],[53,60],[27,72],[10,37]];
 const g=x.createLinearGradient(22,0,158,0);g.addColorStop(0,body);g.addColorStop(.46,body);g.addColorStop(1,body);
 x.save();x.shadowColor='#0004';x.shadowBlur=5;x.shadowOffsetY=3;poly(box,g);x.restore();
 x.save();x.beginPath();box.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.clip();
 const shade=x.createLinearGradient(10,0,170,0);shade.addColorStop(0,'#0003');shade.addColorStop(.5,'#ffffff17');shade.addColorStop(1,'#0003');x.fillStyle=shade;x.fillRect(0,0,180,150);
 poly([[73,5],[80,16],[100,16],[107,5],[105,23],[90,34],[75,23]],trim);
 poly([[77,5],[83,16],[97,16],[103,5],[100,22],[90,29],[80,22]],body);
 if(q.s==='NBA'){x.fillStyle=trim;x.fillRect(39,32,5,111);x.fillRect(136,32,5,111)}
 else{poly([[13,43],[45,58],[42,65],[10,50]],trim);poly([[167,43],[135,58],[138,65],[170,50]],trim)}
 x.fillStyle=letters;x.textAlign='center';x.textBaseline='middle';x.font='900 12px Arial, sans-serif';x.fillText(name,90,q.number?49:75,q.s==='NBA'?91:69);
 if(q.number){x.font='900 52px Arial, sans-serif';x.fillText(q.number,90,96,q.s==='NBA'?94:71)}
 x.fillStyle=trim;x.globalAlpha=.65;x.fillRect(q.s==='NBA'?127:116,133,7,4);x.restore();
 const src=c.toDataURL('image/png');jerseys.set(key,src);return src
}
function signature(p){return JSON.stringify([p.sport,p.name,p.playerId,p.gsisId,p.id,p.nbaId,p.espn,p.team,p.season,p.primary,p.secondary,p.photo,p.headshot,p.fallback,p.recent])}
async function apply(img,p,force=false){
 const key=signature(p);if(!force&&tokens.get(img)?.key===key)return;
 const token={key};tokens.set(img,token);const q=resolve(p),alive=()=>tokens.get(img)===token;
 img.alt='';img.decoding='async';img.removeAttribute('hidden');img.dataset.ckbStage='loading';
 const displayJersey=()=>{if(!alive())return;img.onerror=null;img.src=jersey(q);img.dataset.ckbStage='jersey';img.setAttribute('aria-label',q.n+' jersey'+(q.number?' number '+q.number:''))};
 // Do not render broken-image placeholders while asynchronous images are being tried.
 displayJersey();
 if(testMode==='jersey')return;
 async function show(urls){for(const url of urls){if(!alive())return true;if(!await probe(url))continue;if(!alive())return true;
  img.onerror=()=>{if(alive()){cache.set(url,Promise.resolve(false));apply(img,p,true)}};img.src=url;img.dataset.ckbStage='headshot';img.removeAttribute('aria-label');return true}return false}
 if(await show(testMode==='secondary'?q.urls.slice(1):q.urls))return;
 // Current NBA rosters provide alternate ESPN identity when a unique exact name matches.
 if(q.s==='NBA'&&q.t&&!q.record?.e&&alive()){
  const list=await roster(q.t);if(!alive())return;const matches=list.filter(a=>norm(a.fullName||a.displayName)===norm(q.n));
  if(matches.length===1){const a=matches[0];const url=esp('NBA',a.id);
   // Do not attach a current roster number to historical or dated challenges.
   if(q.recent&&!q.y&&/^\d{1,2}$/.test(String(a.jersey??'')))q.number=String(a.jersey);
   if(url&&await show([url]))return;
  }
 }
 displayJersey()
}
function create(p){const img=document.createElement('img');apply(img,p);return img}
function html(p){return '<img alt="" data-ckb-player="'+encodeURIComponent(JSON.stringify(p)).replace(/'/g,'%27')+'">'}
function mount(host,p,force=false){
 if(!host)return;host.classList.add('has-photo');let img=host.querySelector('img[data-ckb-managed]');
 if(!img){host.querySelectorAll('img').forEach(a=>a.remove());img=document.createElement('img');img.dataset.ckbManaged='1';host.append(img)}
 apply(img,p,force);
}
function scan(root){if(root.nodeType!==1&&root.nodeType!==9)return;const list=root.matches?.('img[data-ckb-player]')?[root]:root.querySelectorAll?.('img[data-ckb-player]')||[];for(const im of list){try{const p=JSON.parse(decodeURIComponent(im.dataset.ckbPlayer));apply(im,p)}catch{}}}
const start=()=>{scan(document);new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)scan(n)}).observe(document.documentElement,{childList:true,subtree:true})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
window.ckbHeadshots={create,html,mount,resolve,reset(){cache.clear();rosters.clear()},scan};
})();
