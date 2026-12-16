/* CKBsports shared menu anchoring. No game state or scoring changes. */
(() => {
  'use strict';
  const main = document.querySelector('main[data-ckb-layout]');
  if (!main) return;
  const header = main.querySelector(':scope > header, :scope > .header');
  if (!header) return;
  const find = s => main.querySelector(s);
  const home = find('a.home-trigger, a.topbutton.home, header a.home, .header a.home-link');
  let help = find('#helpButton, #help');
  const menu = find('#menuTrigger, #menuButton, #menu');
  const panel = find('#settingsMenu, #menuPanel, #settings');
  const theme = header.querySelector('#theme');
  if (main.dataset.ckbLayout === 'connections' && !help && menu) {
    help = document.createElement('button'); help.type='button';help.textContent='?';help.setAttribute('aria-label','How to play');
    header.insertBefore(help, menu);
    const dialog = document.createElement('dialog'); dialog.className='ckb-layout-help';
    const title=document.createElement('h2');title.textContent='How to play';
    const rules=document.createElement('p');rules.textContent='Find four groups of four players that share a connection. Select four players and submit your guess. You have four mistakes. Use the available hints if needed.';
    const close=document.createElement('button');close.type='button';close.textContent='Close';close.onclick=()=>dialog.close();
    dialog.append(title,rules,close);document.body.append(dialog);help.onclick=()=>dialog.showModal();
  }
  for (const [el, type] of [[home,'home'],[help,'help'],[menu,'menu'],[theme,'theme']]) if(el) el.dataset.ckbControl=type;
  // Match the existing Stat Sniper home and hamburger icons; preserve event targets.
  if(home) home.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>';
  if(menu) menu.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
  if(help) help.textContent='?';
  if(!header.querySelector('.brand')) {
    const brand=document.createElement('div');brand.className='brand ckb-layout-brand';brand.textContent='CKBSPORTS';header.insertBefore(brand,header.querySelector('h1'));
  }
  const brand=header.querySelector('.brand');
  if(brand && !brand.querySelector('.mark')) { brand.classList.add('ckb-layout-brand'); const mark=document.createElement('i');mark.className='mark';mark.setAttribute('aria-hidden','true');brand.prepend(mark); }
  if (!menu || !panel) return;
  panel.dataset.ckbSettings='';
  function anchor(){
    const m=main.getBoundingClientRect(), b=menu.getBoundingClientRect();
    // Relative to the main element's padding box; coordinates are CSS pixels.
    panel.style.setProperty('--ckb-menu-top',`${Math.max(0,b.bottom-m.top-main.clientTop+6)}px`);
    panel.style.setProperty('--ckb-menu-right',`${Math.max(0,m.right-b.right-main.clientLeft)}px`);
  }
  anchor();window.addEventListener('resize',anchor,{passive:true});
  menu.addEventListener('click',()=>requestAnimationFrame(anchor));
  if('ResizeObserver' in window){const observer=new ResizeObserver(anchor);observer.observe(main);observer.observe(header);observer.observe(menu);}
  if(document.fonts) document.fonts.ready.then(anchor).catch(()=>{});
})();
