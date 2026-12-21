// ==UserScript==
// @name         Steam Family
// @name:ru      Steam Family: у кого есть, кто хочет
// @namespace    https://github.com/KNPIOIIIA/steam-family
// @author       Andrei Zhaliaznou, Kiryl Patachyts
// @homepageURL  https://github.com/KNPIOIIIA/steam-family
// @supportURL   https://github.com/KNPIOIIIA/steam-family/issues
// @license      MIT
// @version      2.7.2
// @description  Shows on Steam store, search and wishlist pages who in your Steam Family already owns a game and who has it on their wishlist. No API key: uses your own Steam sign-in.
// @description:ru В магазине, поиске и желаемом Steam показывает, у кого в семье игра уже есть и у кого она в желаемом. Без ключей, через твой вход в Steam.
// @match        https://store.steampowered.com/app/*
// @match        https://store.steampowered.com/search*
// @match        https://store.steampowered.com/sale/*
// @match        https://store.steampowered.com/wishlist*
// @match        https://store.steampowered.com/specials*
// @match        https://store.steampowered.com/category/*
// @match        https://store.steampowered.com/tags/*
// @match        https://store.steampowered.com/genre/*
// @match        https://store.steampowered.com/explore/*
// @match        https://store.steampowered.com/festival/*
// @match        https://store.steampowered.com/
// @match        https://store.steampowered.com/bundle/*
// @run-at       document-start
// @grant        none
// ==/UserScript==
(function () {
  'use strict';
  if(location.hostname!=='store.steampowered.com'||window.__sfo270) return;
  const app=Number(location.pathname.match(/^\/app\/(\d+)/)?.[1]);

  window.__sfo270=true;
  const prefKey='steamFamily.preferences.v1';
  const client26=false;
  const marker26=()=>new URL(location.href).searchParams.get('sf_family')||(location.hash==='#sf-family'?'family':'');
  const defaults={startTab:'7',lang:'auto',theme:'auto',editions:true,badges:true,compact:false,restricted:true,avatars:true,profilePopup:false,bundles:true,expanded:true,dlc:true,dlcOpen:false,exclude:false};
  const palettes=['auto','steam','graphite','violet'];
  const prefs={...defaults};
  try{
    const saved=JSON.parse(localStorage.getItem(prefKey));
    for(const k in defaults)if(typeof defaults[k]==='boolean'?typeof saved?.[k]==='boolean':
      (k==='lang'?['auto','ru','uk','en']:k==='startTab'?['0','3','4','5','6','7']:palettes).includes(saved?.[k]))prefs[k]=saved[k];
  }catch{}
  let cached22;
  function locale22(){if(cached22)return cached22;
    if(prefs.lang!=='auto')return prefs.lang;
    let cfg;
    try{cfg=JSON.parse(document.querySelector('#application_config')?.dataset.config||'{}').LANGUAGE}catch{}
    const raw=String(new URLSearchParams(location.search).get('l')||cfg||window.g_strLanguage||document.documentElement?.lang||ssr().Config?.LANGUAGE||document.cookie.match(/(?:^|;\s*)Steam_Language=([^;]+)/i)?.[1]||navigator.language).toLowerCase().split(/[-_]/)[0];
    return raw==='ru'||raw==='russian'?'ru':raw==='uk'||raw==='ukrainian'?'uk':'en';
  }
  const tr22=(ru,en,uk)=>({ru,en,uk})[locale22()];
  function applyTheme22(){
    const root=document.documentElement;
    if(!root||prefs.theme==='steam')return;
    let accent='#66c0f4',base='#101e2c';
    if(prefs.theme==='violet'){accent='#c4a1ff';base='#201a31'}
    else if(prefs.theme==='graphite'){accent='#cad5e1';base='#141619'}
    else{
      const style=getComputedStyle(root);
      const rgb=v=>v?.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*1)?\)$/)?.slice(1).map(Number);
      const color=v=>{
        const probe=el('span');probe.style.color=v;
        if(!probe.style.color)return;
        probe.style.display='none';document.body.append(probe);
        const c=rgb(getComputedStyle(probe).color);probe.remove();return c;
      };
      const css=['--sf-family-accent','--SystemAccentColor','--accent-color','--color-accent','--accent','--gpColor-Blue'].map(k=>style.getPropertyValue(k).trim()).filter(Boolean);
      let picked;
      for(let v of css){
        if(/^\d+\s*,\s*\d+\s*,\s*\d+$/.test(v))v='rgb('+v+')';
        if((picked=color(v)))break;
      }
      const a=document.querySelector('.game_area_purchase_game a.btnv6_blue_blue_innerfade,.breadcrumbs a,.block_header a,.store_nav a,#store_nav_area a');
      if(!picked&&a){const c=rgb(getComputedStyle(a).color);if(c&&Math.max(...c)-Math.min(...c)>55)picked=c}
      if(picked)accent='rgb('+picked.join(',')+')';
      for(const node of [document.body,root]){
        const c=rgb(getComputedStyle(node).backgroundColor);
        if(c&&Math.max(...c)<105){base='rgb('+c.join(',')+')';break}
      }
    }
    root.style.setProperty('--sf22-base',base);
    root.style.setProperty('--sf22-surface','color-mix(in srgb, '+base+' 92%, '+accent+')');
    root.style.setProperty('--sf22-control','color-mix(in srgb, '+base+' 76%, '+accent+')');
    root.style.setProperty('--sf22-accent',accent);
    root.style.setProperty('--sf22-link','color-mix(in srgb, '+accent+' 55%, white)');
  }
  function watchTheme22(){
    cached22=locale22();applyTheme22();
    if(prefs.theme!=='auto')return;
    let timer;
    const sync=()=>{clearTimeout(timer);timer=setTimeout(applyTheme22,120)};
    const watcher=new MutationObserver(sync);
    for(const n of [document.body,document.documentElement])watcher.observe(n,{attributes:true,attributeFilter:['class','data-theme','data-skin']});
    if(document.head)watcher.observe(document.head,{subtree:true,childList:true,characterData:true});
    addEventListener('load',sync,{once:true});setTimeout(sync,2500);
  }
  if(document.readyState!=='loading'&&document.body)watchTheme22();else document.addEventListener('DOMContentLoaded',watchTheme22,{once:true});
  const shapes24={
    minimize:'M4 16h16',maximize:'M4 4h16v16H4Z',restore:'M4 8h12v12H4Z M8 8V4h12v12h-4',
    close:'M5 5l14 14M19 5L5 19',refresh:'M20 4v6h-6 M20 10a8 8 0 1 0-1.5 7',
    settings:'M9.6 2h4.8l.6 2.7 1.9 1.1 2.6-.8 2.3 4-2 1.9v2.2l2 1.9-2.3 4-2.6-.8-1.9 1.1-.6 2.7H9.6L9 19.3l-1.9-1.1-2.6.8-2.3-4 2-1.9v-2.2L2.2 9l2.3-4 2.6.8L9 4.7Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
    check:'M3 12l6 6L21 5',star:'M12 2l3 6.5 7 .9-5.2 5 1.4 7.1-6.2-3.4-6.2 3.4 1.4-7.1-5.2-5 7-.9Z',
    blocked:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M5.6 5.6l12.8 12.8',
    unknown:'M8 8a4 4 0 1 1 6 3.5c-1.5.8-2 1.5-2 3 M12 19v.2',
    left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7'
  };
  const native24={minimize:'Minimize',maximize:'Maximize',restore:'Restore',close:'Close',settings:'Settings',refresh:'Refresh',check:'Check',star:'Star',blocked:'Blocked',left:'ArrowLeft',right:'ArrowRight',down:'ArrowDown',unknown:'QuestionMark'};
  const icons24=new Map();
  function glyph(name,size=16){
    const ns='http://www.w3.org/2000/svg',node=k=>document.createElementNS(ns,k);
    if(!icons24.has(name)){
      const svg=node('svg'),kind=native24[name];
      svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
      svg.setAttribute('data-sf-icon',name);
      svg.style.cssText='display:inline-block;flex:none;vertical-align:middle;pointer-events:none;color:inherit;overflow:visible';
      // Use only simple, local vector geometry. Never import page markup or external references.
      const source=prefs.theme==='auto'&&document.querySelector('svg.SVGIcon_'+kind+':not([data-sf-icon]),svg.SVGIcon_Button'+kind+':not([data-sf-icon]),svg[data-steam-icon="'+name+'"]');
      const vb=source?.viewBox?.baseVal,paths=source?[...source.children]:[];
      if(vb?.width>0&&vb.height>0&&paths.length&&paths.length<=10&&paths.every(p=>p.localName==='path'&&p.getAttribute('d')&&!p.hasAttribute('transform')&&!p.hasAttribute('mask')&&!p.hasAttribute('clip-path'))){
        svg.setAttribute('viewBox',source.getAttribute('viewBox'));svg.dataset.source='steam';
        for(const src of paths){
          const p=node('path'),cs=getComputedStyle(src);
          p.setAttribute('d',src.getAttribute('d'));
          p.setAttribute('fill',cs.fill==='none'?'none':'currentColor');p.setAttribute('fill-rule',cs.fillRule);
          if(cs.stroke!=='none'){p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width',cs.strokeWidth);p.setAttribute('stroke-linecap',cs.strokeLinecap);p.setAttribute('stroke-linejoin',cs.strokeLinejoin)}
          svg.append(p);
        }
      }else{
        svg.setAttribute('viewBox','0 0 24 24');const p=node('path');
        for(const [k,v] of Object.entries({d:shapes24[name],stroke:'currentColor',fill:name==='star'?'currentColor':'none','stroke-linejoin':'round','stroke-linecap':name==='maximize'?'square':'round','stroke-width':name==='check'?3:2}))p.setAttribute(k,v);
        svg.append(p);
      }
      icons24.set(name,svg);
    }
    const svg=icons24.get(name).cloneNode(true);
    svg.style.width=svg.style.height=size+'px';svg.setAttribute('width',size);svg.setAttribute('height',size);
    return svg;
  }
  function marked24(cls,type,text,description){
    const b=el('span',cls);b.append(glyph(type,13));if(text)b.append(' '+text);
    b.title=description;b.setAttribute('aria-label',description);return b
  }
  function gear22(){
    const b=el('button','sfgear');b.append(glyph('settings',17));b.type='button';
    b.title=tr22('Настройки Steam Family','Steam Family settings','Налаштування Steam Family');
    b.setAttribute('aria-label',b.title);
    b.onclick=settings22;return b;
  }
  function frame(d,prefsWindow=false){
    const t=tr22, key='sf.window.v1.'+(prefsWindow?'settings':'family');
    const style=el('style','',`
      dialog.sfWindow{position:fixed!important;inset:auto;margin:0;padding:0;box-sizing:border-box;max-width:none;max-height:none;min-width:0;min-height:0;overflow:hidden;background:var(--sf22-base,#132234);color:white;z-index:2147483630;border:1px solid #94bdda44;border-radius:6px;box-shadow:0 12px 54px #0009;zoom:1;color-scheme:dark}
      dialog.sfWindow[open]{display:flex;flex-direction:column}
      dialog.sfWindow:not([open]){display:none}
      .sfWindow .sfTitle{display:flex;align-items:center;height:38px;flex:none;background:linear-gradient(110deg,var(--sf22-control,#264360),var(--sf22-surface,#1b3146));cursor:move;touch-action:none;user-select:none;padding-left:14px}
      .sfWindow .sfTitle span{font:600 13px 'Motiva Sans',Arial,sans-serif;letter-spacing:.45px;color:#e4f0fb;flex:1;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
      .sfWindow .sfTitle button{height:100%;width:42px;display:grid;place-items:center;padding:0;background:transparent;color:#cce0ef;cursor:pointer;font:18px/1 Arial;border:none;border-radius:0}
      .sfWindow .sfTitle button:focus-visible{outline:2px solid var(--sf22-link,#87ceff);outline-offset:-3px}
      .sfWindow .sfTitle button{color:var(--sf22-link,#cce0ef)}
      .sfWindow .sfTitle button:hover{color:white;background:#ffffff20}
      .sfWindow .sfTitle .sfClose:hover{background:#bd3947;color:white}
      .sfWindow .sfContent{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#506980 transparent;padding:0 10px 10px}
      .sfWindow .sfContent #sf17bar{margin:0 0 5px;border-radius:0;position:sticky;top:0;z-index:8;border-bottom:1px solid #ffffff14;padding:8px 0}
      .sfWindow .sfContent{container-type:inline-size}
      .sfWindow .sfContent #sf17bar button:not(.sfgear,.sfrefresh){min-width:116px}
      @container(max-width:700px){
        .sfWindow .sfContent #sf17bar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr)) 34px;position:static}
        .sfWindow .sfContent #sf17bar button:not(.sfgear,.sfrefresh){min-width:0;white-space:normal;min-height:34px;padding:5px}
        .sfWindow .sfContent #sf17bar .sfrefresh{grid-area:1/3}
        .sfWindow .sfContent #sf17bar .sfgear{grid-area:2/3}
      }
      .sfWindow .sfContent #sf17bar>b{display:none}
      .sfWindow .sfEdge{position:absolute;touch-action:none;z-index:10}
      .sfWindow .sfEdge[data-e=se]{background:repeating-linear-gradient(135deg,transparent 0 2px,#c6dcef99 2px 3px);clip-path:polygon(100% 0,100% 100%,0 100%)}
      .sfWindow[data-state] .sfEdge,.sfWindow[data-state=mini] .sfContent{display:none}
    `);
    d.className='sfWindow';d.style.cssText='';
    const title=el('div','sfTitle'),text=el('span','',d.getAttribute('aria-label')||'Steam Family'),content=el('div','sfContent');
    d.setAttribute('aria-label',text.textContent);title.append(text);
    if(prefsWindow){content.style.padding='0';content.append(...d.childNodes)}
    d.append(style,title,content);d.sfContent=content;
    let state='',rect,drag,previous='';const caption=text.textContent;
    const limit=(v,a,b)=>Math.max(a,Math.min(v,b));
    function dimensions(){
      const W=document.documentElement.clientWidth,H=innerHeight;
      return {W,H,mw:Math.min(W,prefsWindow?340:420),mh:Math.min(H,250)}
    }
    try{
      const r=JSON.parse(localStorage.getItem(key));
      if(r&&['x','y','w','h'].every(k=>Number.isFinite(r[k])))rect=r
    }catch{}
    function normal(){
      const {W,H,mw,mh}=dimensions();
      const w=limit(rect?.w??Math.min(W*.92,prefsWindow?500:1080),mw,W);
      const h=limit(rect?.h??Math.min(H*.88,prefsWindow?768:800),mh,H);
      return {w,h,x:limit(rect?.x??(W-w)/2,0,W-w),y:limit(rect?.y??(H-h)/2,0,H-h)};
    }
    function paint(){
      const {W,H}=dimensions();
      const r=state==='full'?{x:0,y:0,w:W,h:H}:state==='mini'?{x:0,y:Math.max(0,H-40),w:Math.min(W,310),h:40}:normal();
      Object.assign(d.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});
    }
    function control(cls,icon,name,fn){
      const b=el('button',cls);b.append(glyph(icon,18));b.type='button';b.title=name;b.setAttribute('aria-label',name);b.onclick=fn;title.append(b);return b;
    }
    const maximize=t('Развернуть','Maximize','Розгорнути'),restore=t('Восстановить','Restore','Відновити');
    const mini=prefsWindow?null:control('sfMin','minimize',t('Свернуть','Minimize','Згорнути'),()=>change('mini'));
    const max=control('sfMax','maximize',maximize,()=>change(state==='mini'?previous:state?'':'full'));
    control('sfClose','close',t('Закрыть','Close','Закрити'),()=>d.close());
    function change(mode){
      if(mode==='mini')previous=state;
      text.textContent=mode==='mini'?(content.querySelector('#sf17bar [aria-pressed=true]')?.textContent||caption):caption;
      title.style.cursor=mode==='mini'?'pointer':mode?'default':'move';
      state=mode;if(mode)d.dataset.state=mode;else delete d.dataset.state;
      max.title=mode?restore:maximize;max.setAttribute('aria-label',max.title);max.replaceChildren(glyph(mode?'restore':'maximize',18));
      if(mini)mini.style.display=mode==='mini'?'none':'';
      paint();
    }
    title.onclick=e=>{if(state==="mini"&&!e.target.closest("button"))max.click()};
    title.ondblclick=e=>{if(!e.target.closest('button'))max.click()};
    function start(e){
      if(state||drag||e.button!==0||e.target.closest('button'))return;
      e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,r:normal(),edge:e.currentTarget.dataset.e||''};
    }
    title.onpointerdown=start;
    for(const edge of ['n','e','s','w','ne','nw','se','sw']){
      const g=el('div','sfEdge'),corner=edge.length===2;
      g.dataset.e=edge;g.style.cursor=edge+'-resize';
      for(const [letter,side] of [['n','top'],['s','bottom'],['e','right'],['w','left']]){
        if(edge.includes(letter))g.style[side]='0';
        else if(!corner&&('ns'.includes(edge)!=='ns'.includes(letter)))g.style[side]='10px';
      }
      if(corner||/[we]/.test(edge))g.style.width=corner?'11px':'5px';
      if(corner||/[ns]/.test(edge))g.style.height=corner?'11px':'5px';
      g.onpointerdown=start;d.append(g);
    }
    d.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const {W,H,mw,mh}=dimensions(),{r,edge}=drag,dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      let {x,y,w,h}=r;
      if(!edge){x=limit(x+dx,0,W-w);y=limit(y+dy,0,H-h)}
      if(edge.includes('e'))w=limit(w+dx,mw,W-x);
      if(edge.includes('s'))h=limit(h+dy,mh,H-y);
      if(edge.includes('w')){x=limit(x+dx,0,r.x+w-mw);w+=r.x-x}
      if(edge.includes('n')){y=limit(y+dy,0,r.y+h-mh);h+=r.y-y}
      rect={x,y,w,h};paint();
    });
    function finish(){
      if(!drag)return;drag=null;
      if(rect)try{localStorage.setItem(key,JSON.stringify(rect))}catch{}
    }
    d.addEventListener('lostpointercapture',finish);
    const esc=e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!prefsWindow&&!document.querySelector('dialog:modal')&&d.open)d.close()};
    d.addEventListener('close',()=>{finish();removeEventListener('resize',paint);removeEventListener('keydown',esc)});
    d.sfShow=()=>{
      change('');if(!d.open){if(prefsWindow)d.showModal();else d.show()}
      addEventListener('resize',paint);addEventListener('keydown',esc);
    };
  }
  function settings22(){
    if(document.getElementById('sf22prefs'))return;
    const modal=el('dialog');modal.id='sf22prefs';
    modal.style.cssText='padding:0;border:none;max-width:94vw;width:490px;max-height:90vh;margin:auto;background:#172535;color:white;box-shadow:0 12px 55px #0009;border-radius:5px;overflow:auto;color-scheme:dark';
    const host=el('div');modal.append(host);
    const ui=host.attachShadow({mode:'open'}),t=tr22;
    const title=t('Настройки','Settings','Налаштування');
    modal.setAttribute('aria-label','Steam Family · '+title);
    ui.append(el('style','',`
      :host{display:block;background:var(--sf22-base,#172535);font:14px/1.35 "Motiva Sans",Arial,sans-serif;color:#e7eff6;text-align:left}
      main{padding:18px 22px;background:linear-gradient(150deg,#ffffff0d,transparent 45%)}
      header,footer,label{display:flex;align-items:center;gap:10px;justify-content:space-between}
      header{font-size:21px}small,h3{display:block;color:var(--sf22-link,#89d4ff);font-size:11px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase}
      small{margin-bottom:2px}h3{margin:16px 0 4px}
      label{cursor:pointer;padding:6px 0;border-bottom:1px solid #ffffff0e}
      input{appearance:none;flex:none;width:32px;height:18px;border-radius:12px;cursor:pointer;margin:0;background:#526172}
      input:before{content:'';display:block;width:12px;height:12px;margin:3px;border-radius:50%;background:#eee}
      input:checked{background:var(--sf22-link,#75c6fa)}input:checked:before{transform:translateX(14px);background:#132737}
      label:has(:disabled){opacity:.45}
      button,select{font:inherit;border:0;background:#ffffff14;border-radius:3px;color:inherit;cursor:pointer;padding:7px 12px}
      select{width:48%;padding:5px}option{background:#223448}button:hover{background:#ffffff26}
      footer{margin-top:14px;flex-wrap:wrap}footer button:last-child{background:var(--sf22-link,#80caff);color:#102133;font-weight:600}
      p{font-size:12px;color:#adc0d1;margin:14px 0 0}
    `));
    const main=el('main');ui.append(main);
    const fields={};
    function row(k,name,choices){
      const line=el('label','',name),field=fields[k]=el(choices?'select':'input');field.name=k;
      if(choices){for(const [id,text] of Object.entries(choices))field.add(new Option(text,id));field.value=prefs[k]}
      else{field.type='checkbox';field.checked=prefs[k]}
      line.append(field);main.append(line);
    }
    function group(...args){main.append(el('h3','',t(...args)))}
    group('Интерфейс','Interface','Інтерфейс');
    row('lang',t('Язык','Language','Мова'),{auto:t('Как в Steam','Match Steam','Як у Steam'),ru:'Русский',uk:'Українська',en:'English'});
    if(client26)row('startTab',t('Кнопка «Семья»','Family button opens','Кнопка «Родина»'),{7:t('Библиотека','Library','Бібліотека'),3:t('Желаемое семьи','Family wishlist','Бажане родини'),4:t('Общие интересы','Shared interests','Спільні інтереси'),5:t('Моя семья','My family','Моя родина'),6:t('Во что поиграть','Play together','У що пограти'),0:t('Все игры','All games','Усі ігри')});
    row('theme',t('Оформление','Theme','Оформлення'),{auto:t('По теме магазина','Match store','Як у крамниці'),steam:'Steam Classic',graphite:t('Графит','Graphite','Графіт'),violet:t('Фиолетовое','Violet','Фіолетове')});
    row('avatars',t('Аватары на странице игры','Avatars on game pages','Аватари на сторінці гри'));
    row('profilePopup',t('Профили в отдельном окне или вкладке','Open profiles in a new window or tab','Профілі в окремому вікні або вкладці'));
    group('Магазин и желаемое','Store and wishlist','Крамниця та бажане');
    row('badges',t('Семейные значки на карточках','Family badges on store cards','Родинні позначки на картках'));
    row('compact',t('Только символы и числа','Icons and counts only','Лише символи й числа'));
    row('restricted',t('Отмечать игры без семейного доступа','Mark games that cannot be shared','Позначати ігри без сімейного доступу'));
    row('exclude',t('Скрывать купленное в желаемом семьи','Hide owned games in family wishlist','Приховувати придбане в бажаному родини'));
    group('Сравнение','Comparisons','Порівняння');
    row('editions',t('Сравнение изданий','Compare editions','Порівняння видань'));
    row('bundles',t('Цены комплектов','Bundle prices','Ціни комплектів'));
    row('expanded',t('Сразу раскрывать цены','Expand prices by default','Одразу розгортати ціни'));
    row('dlc',t('Сравнение DLC','DLC comparison','Порівняння DLC'));
    row('dlcOpen',t('Сразу раскрывать таблицу DLC','Expand DLC by default','Одразу розгортати таблицю DLC'));
    function sync(){
      fields.restricted.disabled=fields.compact.disabled=!fields.badges.checked;
      fields.expanded.disabled=!fields.bundles.checked;fields.dlcOpen.disabled=!fields.dlc.checked;
    }
    main.onchange=sync;sync();
    const note=el('p','',t('Настройки хранятся здесь. В клиенте и браузере они независимы.','Preferences are local to each browser or Steam client.','Налаштування зберігаються окремо в клієнті й браузері.'));
    const foot=el('footer'),reset=el('button','',t('Сбросить','Reset','Скинути')),save=el('button','',t('Сохранить и обновить','Save and reload','Зберегти й оновити'));
    foot.append(reset,save);main.append(note,foot);
    reset.onclick=()=>{for(const [k,v] of Object.entries(defaults))if(fields[k])fields[k][typeof v==='boolean'?'checked':'value']=v;sync()};
    save.onclick=()=>{
      const next={};for(const [k,f] of Object.entries(fields))next[k]=f.type==='checkbox'?f.checked:f.value;
      try{localStorage.setItem(prefKey,JSON.stringify(next))}catch{note.textContent=t('Сохранение недоступно','Storage unavailable','Збереження недоступне');return}
      modal.close();location.reload();
    };
    modal.onclose=()=>modal.remove();frame(modal,true);document.body.append(modal);modal.sfShow();
  }

  if(/^\/wishlist(?:\/|$)/.test(location.pathname)&&document.readyState==='loading'){
    const initStyle=document.createElement('style');initStyle.textContent=`body:not(:has(#sf17bar)) #StoreTemplate div:has(>div>a[href*="steamcommunity.com"] + h2)::after,
body:not(:has(#sf17bar)) #wishlist_ctn::before {
 content:"Steam Family · …";display:block;box-sizing:border-box;
 width:100%;padding:11px 14px;margin:10px 0;color:#b3d6ee;background:#1b3043;
 font:14px/20px "Motiva Sans",Arial,sans-serif;
}
`;
    (document.head||document.documentElement)?.append(initStyle);
    document.addEventListener('DOMContentLoaded',()=>initStyle.remove(),{once:true});
  }
  // Steam store Browser API. Encode uint64 and fixed64 without rounding Steam IDs.
  function uint(n){
    n=BigInt(n);
    const a=[];
    while(n>=128n){a.push(Number(n&127n)|128); n>>=7n;}
    return [...a,Number(n)];
  }
  function fixed(n){
    const b=new Uint8Array(8);
    new DataView(b.buffer).setBigUint64(0,BigInt(n),true);
    return b;
  }
  function fields(b){
    if(!b) throw Error(tr22("Неполный ответ Steam","Incomplete Steam response","Неповна відповідь Steam"));
    const f={};
    let i=0;
    function read(){
      let n=0n;
      for(let j=0n;j<70n && i<b.length;j+=7n){
        const x=b[i++]; n|=BigInt(x&127)<<j;
        if(x<128) return n;
      }
      throw Error(tr22("Ошибка формата ответа Steam","Invalid Steam response","Помилка формату відповіді Steam"));
    }
    while(i<b.length){
      const tag=Number(read()),k=tag>>>3,w=tag&7;
      let v;
      if(w===0) v=read();
      else if(w===1){v=new DataView(b.buffer,b.byteOffset+i,8).getBigUint64(0,true); i+=8;}
      else if(w===2){const len=Number(read()); v=b.subarray(i,i+len); i+=len;}
      else if(w===5){i+=4;continue;}
      else throw Error(tr22("Неизвестный формат ответа Steam","Unknown Steam response format","Невідомий формат відповіді Steam"));
      if(i>b.length) throw Error(tr22("Обрыв ответа Steam","Interrupted Steam response","Відповідь Steam перервано"));
      (f[k]??=[]).push(v);
    }
    return f;
  }
  // Reuse only the current page's family reads for a short interval.
  // A refresh starts a separate batch even if a previous request is still pending.
  let pageBatch;
  function familyReads(account,force=false){
    if(!app)return get;
    const now=Date.now();
    if(!force&&pageBatch?.account===account&&now<pageBatch.until)return pageBatch.read;
    const pending=new Map();
    function read(method,data){
      const key=method+':'+data.join(',');
      if(!pending.has(key)){
        const result=get(method,data).then(value=>{
          if(method==='FamilyGroups/GetSharedLibraryApps'&&!value[1]?.length)pending.delete(key);
          return value;
        }).catch(err=>{pending.delete(key);throw err});
        pending.set(key,result);
      }
      return pending.get(key);
    }
    pageBatch={account,until:now+60000,read};
    setTimeout(()=>{if(pageBatch?.read===read)pageBatch=undefined},60000);
    return read;
  }
  // Store request pacing and per-viewer cache (SF-09). At most 3 requests in flight, starts at least 250 ms apart,
  // a 429 pauses every request for Retry-After (or 2 s, 4 s) and is retried twice. Answers are kept for 10 minutes
  // per signed-in SteamID in sessionStorage (memory when storage is blocked); Refresh clears them.
  const net27={gap:250,max:3,active:0,last:0,pause:0,wait:[],ttl:600000,mem:new Map()};
  try{net27.pause=Number(sessionStorage.getItem('sf272.pause'))||0}catch{}
  async function slot27(){
    while(net27.active>=net27.max)await new Promise(done=>net27.wait.push(done));
    net27.active++;
    for(let at;(at=Math.max(net27.last+net27.gap,net27.pause))>Date.now();)await new Promise(done=>setTimeout(done,at-Date.now()));
    net27.last=Date.now();
  }
  function free27(){net27.active--;net27.wait.shift()?.()}
  async function fetch27(url,init={},ms=15000){
    for(let attempt=0;;attempt++){
      if(net27.pause-Date.now()>60000)throw Error('HTTP 429');
      await slot27();
      let r;
      try{r=await fetch(url,{...init,signal:AbortSignal.timeout(ms)})}finally{free27()}
      if(r.status!==429)return r;
      const after=(r.headers.get('retry-after')||'').trim();
      let wait=/^\d+$/.test(after)?Number(after)*1000:after?Date.parse(after)-Date.now():NaN;
      if(!(wait>=0))wait=2000*2**attempt;
      net27.pause=Math.max(net27.pause,Date.now()+wait);
      try{sessionStorage.setItem('sf272.pause',String(net27.pause))}catch{}
      if(attempt>=2||wait>60000)return r;
    }
  }
  function viewer27(){
    const id=String(identity().steamid||ssr().UserConfig?.steamid||window.g_steamID||'');
    return /^\d{17}$/.test(id)?id:'';
  }
  function key27(viewer,name){
    let h=2166136261;for(let i=0;i<name.length;i++)h=Math.imul(h^name.charCodeAt(i),16777619);
    return 'sf272.'+viewer+'.'+name.length+'.'+(h>>>0).toString(36);
  }
  function recall27(name){
    const viewer=viewer27();if(!viewer)return null;
    const k=key27(viewer,name);let v=net27.mem.get(k);
    if(!v)try{v=JSON.parse(sessionStorage.getItem(k))}catch{}
    return v&&v.name===name&&Date.now()-v.at<net27.ttl?v.value:null;
  }
  function keep27(name,value){
    const viewer=viewer27();if(!viewer)return;
    const k=key27(viewer,name),v={at:Date.now(),name,value};net27.mem.set(k,v);
    try{sessionStorage.setItem(k,JSON.stringify(v))}catch{}
  }
  function forget27(viewer){
    for(const k of [...net27.mem.keys()])if(k.startsWith('sf272.'+viewer+'.'))net27.mem.delete(k);
    try{for(let i=sessionStorage.length-1;i>=0;i--){const k=sessionStorage.key(i);if(k?.startsWith('sf272.'+viewer+'.'))sessionStorage.removeItem(k)}}catch{}
  }
  async function get(method,data){
    const b64=btoa(String.fromCharCode(...data)),name='um.'+method+'.'+b64,saved=recall27(name);
    if(typeof saved==='string')return fields(Uint8Array.from(atob(saved),c=>c.charCodeAt(0)));
    const q=new URLSearchParams({input_protobuf_encoded:b64});
    const r=await fetch27('/um/'+method+'/?'+q,{credentials:'same-origin',redirect:'error',cache:'no-store',
      headers:{Accept:'application/octet-stream'}},15000);
    const code=r.headers.get('x-eresult');
    if(!r.ok) throw Error(method+' HTTP '+r.status);
    if(code && code!=='1') throw Error(method+' EResult '+code);
    if(!r.headers.get('content-type')?.includes('octet-stream')) throw Error(method+tr22(" — неожиданный ответ"," — unexpected response"," — неочікувана відповідь"));
    const bytes=new Uint8Array(await r.arrayBuffer()),value=fields(bytes);
    let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
    if(method!=='FamilyGroups/GetSharedLibraryApps'||value[1]?.length)keep27(name,btoa(bin));
    return value;
  }
  function owners(a){
    const ids=[];
    for(const x of a[2]||[]){
      if(typeof x==='bigint') ids.push(String(x));
      else for(let i=0;i<x.length;i+=8) ids.push(String(new DataView(x.buffer,x.byteOffset+i,8).getBigUint64(0,true)));
    }
    return ids;
  }
  const reasons=()=>({
    1:tr22("Издатель отключил семейный доступ для игры.","The publisher disabled Family Sharing.","Видавець вимкнув сімейний доступ."),2:tr22("Лицензия не допускает передачу.","License cannot be shared.","Ліцензія не дозволяє передачу."),
    3:tr22("Бесплатная игра. Можно добавить самостоятельно.","Free to play. Add it to your own library.","Безкоштовна гра. Додай її самостійно."),4:tr22("Лицензия скрыта владельцем.","Hidden by owner.","Власник приховав ліцензію."),
    6:tr22("Этот тип приложения нельзя передать.","This app type cannot be shared.","Цей тип застосунку не можна передати."),7:tr22("Дополнение без возможности возврата.","Non-refundable DLC.","Доповнення без можливості повернення."),
    8:tr22("Игра ещё не вышла.","Not released yet.","Гра ще не вийшла."),9:tr22("Для основной игры отключён семейный доступ.","Family Sharing is disabled for the base game.","Для основної гри вимкнено сімейний доступ."),
    10:tr22("Издатель исключил этот комплект.","Package excluded by publisher.","Видавець виключив цей пакунок."),11:tr22("Специальный комплект.","Special package.","Спеціальний пакунок."),12:tr22("Копия разработчика.","Developer copy.","Копія розробника."),
    13:tr22("Бесплатные выходные.","Free weekend.","Безкоштовні вихідні."),15:tr22("Недействительный комплект.","Invalid package.","Недійсний пакунок."),16:tr22("Доступ по подписке.","Subscription required.","Доступ за підпискою."),
    17:tr22("Этот тип лицензии нельзя передать.","This license type cannot be shared.","Цей тип ліцензії не можна передати."),19:tr22("В комплекте нет доступных для передачи игр.","No shareable games in package.","У пакунку немає ігор для спільного доступу."),
    24:tr22("Лицензия ожидает активации.","Activation pending.","Очікується активація."),25:tr22("Ожидается возврат средств.","Refund pending.","Очікується повернення коштів."),26:tr22("Копия получена во временное пользование.","Borrowed copy.","Позичена копія."),
    28:tr22("Ограниченная пробная версия.","Limited trial.","Обмежена пробна версія."),29:tr22("Бесплатная лицензия.","Free license.","Безкоштовна ліцензія."),30:tr22("Лицензия неактивна.","Inactive license.","Ліцензія неактивна.")
  });
  function el(tag,cls='',text=''){
    const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
  }
  function ssr(){
    try{return JSON.parse(document.getElementById('valve-ssr-data')?.textContent||'{}')}catch{return {}}
  }
  function identity(){
    try{return JSON.parse(document.getElementById('application_config')?.getAttribute('data-userinfo')||'null')||ssr().UserConfig||{}}catch{return {}}
  }
  const bundlePage=/^\/bundle\/\d+/.test(location.pathname);
  // Steam's own format for the currency, read from a price Steam printed (SF-01): symbol side, the space between
  // symbol and number, decimal mark, fraction digits and thousands separator ("$19.99", "R$ 59,90", "59,90€", "1 991₴").
  function money(n,sample){
    const s=String(sample||'').trim(),m=s.match(/^(.*?)(\d(?:[\d.,\s\u00a0\u202f']*\d)?)(.*)$/);
    if(!m)return (n/100).toLocaleString(locale22(),{maximumFractionDigits:2});
    const [,head,num,tail]=m,dec=num.match(/([.,])(\d{1,2})$/),whole=dec?num.slice(0,-dec[0].length):num;
    const digits=dec?dec[2].length:0,group=whole.match(/\D/)?.[0]??(dec?dec[1]===','?'.':',':/\S/.test(head)?',':' ');
    const v=Math.round(Math.abs(n)*10**digits/100),int=String(Math.floor(v/10**digits)).replace(/\B(?=(\d{3})+$)/g,group);
    return (n<0?'-':'')+head+int+(digits?(dec[1])+String(v%10**digits).padStart(digits,'0'):'')+tail;
  }
  let licenses;
  function personalData(){
    if(!licenses)licenses=fetch27('/dynamicstore/userdata/',{credentials:'same-origin',cache:'no-store'},7000)
      .then(r=>r.ok?r.json():null).then(v=>v&&Array.isArray(v.rgOwnedApps)&&Array.isArray(v.rgOwnedPackages)?
      {apps:new Set(v.rgOwnedApps.map(Number)),packs:new Set(v.rgOwnedPackages.map(Number))}:null).catch(()=>null);
    return licenses;
  }
  function displayed(sample){
    const clean=sample?.replace(/[^0-9.,]/g,'')||'';
    if(!clean)return null;
    const dec=clean.match(/[.,](\d{1,2})$/);
    return Number(clean.replace(/\D/g,''))*(dec?dec[1].length===1?10:1:100);
  }
  function personalize(node,o,lic){
    if(o.fixed)return o;
    const n=o.items.length,ds=window.GDynamicStore;
    const live=node.isConnected&&node.ownerDocument===document;
    const p=live&&ds?.m_bLoadComplete&&ds.s_rgPersonalizedBundleData?.[o.id];
    const caption=node.querySelector('.package_contents')?.textContent||'';
    const match=caption.match(/(\d+)\s*(?:of|из|\/|von|de)\s*(\d+)/i);
    const gift=/purchase as a gift|купить в подарок|приобрести в подарок/i.test(node.querySelector('.game_purchase_action')?.textContent||'');
    let count,amount,known;
    if(lic&&o.items.every(x=>x.pkg)){
      known=o.items.filter(x=>lic.packs.has(x.pkg)||x.ids.length&&x.ids.every(id=>lic.apps.has(id)));
      count=known.length;
      amount=o.items.filter(x=>!known.includes(x)).reduce((sum,x)=>sum+x.cost,0);
    }
    if(p&&p.m_cTotalItemsInBundle===n&&Number.isInteger(p.m_cUserItemsInBundle)){
      count=n-p.m_cUserItemsInBundle;
      amount=p.m_nFinalPriceInCentsWithBundleDiscount;
      if(Array.isArray(p.m_rgBundleItems))known=o.items.filter(x=>!p.m_rgBundleItems.some(y=>Number(y.m_nPackageID)===x.pkg));
    }
    const full=o.items.reduce((s,x)=>s+x.cost,0),visible=displayed(o.sample);
    const domCount=node.querySelector('.collectionComplete')?n:match&&Number(match[2])===n?Number(match[1]):null;
    if(live&&domCount!==null&&domCount<=n)count=domCount;
    if(count===n){amount=0;known=o.items}
    else if(live&&visible!==null&&(visible<full||domCount!==null&&count===0||amount==null))amount=visible;
    if(gift&&count!==n)amount=null;
    if(known?.length!==count)known=null;
    return {...o,count,known,amount,gift,visible,live};
  }
  function offer(node){
    const d=JSON.parse(node.getAttribute('data-ds-bundle-data'));
    if(!d?.m_rgItems?.length||d.m_bIsCommercial)return null;
    const id=Number(node.dataset.dsBundleid);
    const items=d.m_rgItems.map(x=>({pkg:Number(x.m_nPackageID),ids:[...new Set(x.m_rgIncludedAppIDs.map(Number))],cost:x.m_nFinalPriceWithBundleDiscount}));
    for(const a of node.querySelectorAll('.package_contents a[href]')){
      const m=a.getAttribute('href').match(/\/(sub|app)\/(\d+)/),name=a.textContent.trim();
      if(m&&name)for(const x of items)if(m[1]==='sub'?x.pkg===Number(m[2]):x.ids.length===1&&x.ids[0]===Number(m[2]))x.name??=name;
    }
    const sale=node.querySelector('.game_purchase_discount[data-price-final]')||node.querySelector('[data-price-final]'),sample=sale?.querySelector('.discount_final_price')?.textContent.trim();
    const title=node.querySelector('h1,h2')?.firstChild?.textContent.trim().replace(/^Buy /,'')||tr22("Комплект ","Bundle ","Комплект ")+id;
    return {id,items,title,sample,total:sample&&sale?.dataset.priceFinal?Number(sale.dataset.priceFinal):null,
      fixed:![0,false,'0'].includes(d.m_bMustPurchaseAsSet),discount:d.m_nDiscountPct};
  }
  function offers(doc,focus){
    const out=new Map();
    for(const node of doc.querySelectorAll('[data-ds-bundle-data][data-ds-bundleid]')){
      try{
        const o=offer(node);
        if(o?.id&&(!focus||o.items.some(x=>x.ids.includes(focus))))out.set(o.id,{node,o});
      }catch{}
    }
    return [...out.values()];
  }
  // Positive evidence only. A missing app never proves lack of a license.
  let listen262;const callbacks263=new Map();
  async function lenders262(account,base){
    if(!client26)return;
    const client=window.SteamClient,view=client?.BrowserView;
    try{
      if(client?.FamilySharing?.GetAvailableLenders){
        const raw=await Promise.race([client.FamilySharing.GetAvailableLenders(base),new Promise(resolve=>setTimeout(resolve,2000))]);
        if(Array.isArray(raw)&&raw.some(x=>x.vecDLC?.length))return raw.map(x=>[String(x.steamid),x.vecDLC?.map(v=>v.unAppID)]);
      }
    }catch{}
    if(!view?.RegisterForMessageFromParent||!view.PostMessageToParent)return;
    if(!listen262){
      view.RegisterForMessageFromParent((type,payload)=>{
        if(type==='SF263Result')try{const o=JSON.parse(payload);callbacks263.get(o.nonce)?.(o)}catch{}
      });
      listen262=true;
    }
    return new Promise(resolve=>{
      const nonce=Date.now()+'-'+Math.random();
      const done=value=>{clearTimeout(end);clearInterval(retry);callbacks263.delete(nonce);resolve(value)};
      callbacks263.set(nonce,o=>{if(o.nonce===nonce&&o.account===account&&o.id===base)done(o.rows)});
      const send=()=>{try{view.PostMessageToParent('SF263DLC',JSON.stringify({id:base,nonce,account,page:location.pathname.split("/").slice(1,3).join("/")}))}catch{done()}};
      const end=setTimeout(done,4500),retry=setInterval(send,900);send();
    });
  }
  const jobs263=new Map();
  function query263(me,base){
    const key=me+'.'+base;
    if(!jobs263.has(key)){
      const task=lenders262(me,base).catch(()=>null);
      jobs263.set(key,task);
      setTimeout(()=>{if(jobs263.get(key)===task)jobs263.delete(key)},15000);
    }
    return jobs263.get(key);
  }
  async function collect263(d,who,ids){
    if(!client26)return;
    const queue=[...new Set(ids)].filter(id=>d.games[id]?.o?.length&&(!d.games[id].type||d.games[id].type===1)).slice(0,32);
    async function worker(){
      while(queue.length){
        const base=queue.shift(),rows=await query263(who,base);
        if(!Array.isArray(rows))continue;
        for(const [s,dlcs] of rows){
          if(!d.games[base].o.includes(s)||!Array.isArray(dlcs))continue;
          const k=key261(who,s,base),values=dlcs.map(Number).filter(x=>Number.isSafeInteger(x)&&x>0);
          checked261.set(k,values);
          try{sessionStorage.setItem('auto.'+k,JSON.stringify({at:Date.now(),ids:values}))}catch{}
        }
      }
    }
    await Promise.all([worker(),worker(),worker()]);
  }
  function cached262(me,s,base){
    try{
      const v=JSON.parse(sessionStorage.getItem('auto.'+key261(me,s,base)));
      return v&&Date.now()-v.at<300000&&Array.isArray(v.ids)?v.ids:[];
    }catch{return []}
  }
  const checked261=new Map();
  const key261=(me,s,id)=>'sf261.'+me+'.'+s+'.'+id;
  function reported261(me,s,id){
    try{
      const v=JSON.parse(localStorage.getItem(key261(me,s,id)));
      if(v&&Date.now()-v.at<30*86400000&&Array.isArray(v.ids))return v.ids;
    }catch{}
    return [];
  }
  function extra261(me,s,id){
    return new Set([...reported261(me,s,id),...cached262(me,s,id),...checked261.get(key261(me,s,id))||[]]);
  }
  function comparison(o,d,who,focus,standalone){
    const host=el('div','sf18compare'),root=host.attachShadow({mode:'open'});
    const style=el('style','',`
    :host{display:block;clear:both;margin:10px 0 16px}
    section{padding:13px 16px;background:linear-gradient(110deg,var(--sf22-surface,#1a354a),var(--sf22-surface,#142433));border-left:3px solid var(--sf22-link,#66c0f4);color:#deefff;font:14px/1.5 "Motiva Sans",Arial,sans-serif;text-align:left}
    header,.line{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    header{justify-content:space-between}a,b{color:var(--sf22-link,#86d4ff);text-decoration:none}a:hover{color:white;text-decoration:none}
    .line{border-top:1px solid #ffffff18;padding:6px 0}.line span{flex:1;min-width:110px;overflow-wrap:anywhere}
    .line em{font:13px "Motiva Sans",Arial,sans-serif;color:#afc8d9}strong{color:#b7eb92}small{display:block;color:#aec5d6;font-size:13px;margin:5px 0}
    select{color:white;background:var(--sf22-control,#28475e);border:0;padding:6px;max-width:100%}summary{cursor:pointer;padding:6px 0}img{width:25px;height:25px;border-radius:3px}
    `);
    const panel=el('section'),head=el('header'),link=el('a','',o.title),body=el('div');
    link.href='/bundle/'+o.id+'/';head.append(el('b','',tr22("СЕМЬЯ STEAM · ЦЕНЫ КОМПЛЕКТА","STEAM FAMILY · BUNDLE PRICES","РОДИНА STEAM · ЦІНИ КОМПЛЕКТУ")),link);
    panel.append(head);root.append(style,panel);
    if(o.fixed){panel.append(el('small','',tr22("Комплект продаётся целиком. Вычета за уже купленные игры нет.","Sold as a set. Owned items are not deducted.","Комплект продається цілком. Придбані ігри не віднімаються.")));return host}
    if(o.items.some(x=>!x.ids.length||x.ids.some(id=>!id)||!Number.isSafeInteger(x.cost)||x.cost<0)||!o.sample||!Number.isSafeInteger(o.total)){
      panel.append(el('small','',tr22("Steam не передал полную разбивку цены. Сравнение недоступно.","Steam did not provide a full price breakdown.","Steam не надав повного розрахунку ціни.")));return host;
    }
    const label=id=>(d.people[id]?.n||tr22("Участник …","Member …","Учасник …")+id.slice(-4))+(id===who?tr22(" (ты)"," (you)"," (ти)"):'');
    const members=d.members||Object.keys(d.lists).concat(d.failed);
    const extras=new Map();
    for(const s of members)if(s!==who){
      const ids=new Set();
      for(const base of new Set([focus,...o.items.flatMap(x=>x.ids)])){
        if(!base||!d.games[base]?.o.includes(s))continue;
        for(const id of extra261(who,s,base))ids.add(id);
      }
      extras.set(s,ids);
    }
    const own=(id,s)=>d.games[id]?.o.includes(s)||extras.get(s)?.has(id);
    const fmt=n=>money(n,o.sample);
    const titles=new Map();
    for(const row of document.querySelectorAll('.bundle_package_item [data-ds-appid]')){
      const name=row.querySelector('.tab_item_name')?.textContent.trim();
      const item=o.items.find(x=>x.pkg&&x.pkg===Number(row.dataset.dsPackageid))||
        o.items.find(x=>x.ids.join(',')===row.dataset.dsAppid);
      if(item&&name)titles.set(item,name);
    }
    const itemName=x=>titles.get(x)||x.name||x.ids.map(id=>d.games[id]?.n).find(Boolean)||'App '+x.ids[0];
    let select;
    if(!focus){
      select=el('select');select.setAttribute('aria-label',tr22('Позиция комплекта','Bundle item','Позиція комплекту'));
      select.add(new Option(tr22('Все позиции комплекта','All bundle items','Усі позиції комплекту'),'0'));
      o.items.forEach((x,i)=>select.add(new Option(itemName(x),x.ids.length===1?String(x.ids[0]):'pkg'+i)));
      select.onchange=()=>paint(0);panel.append(select);
    }
    panel.append(body);
    function paint(target){
      body.replaceChildren();
      const picked=select&&o.items[select.selectedIndex-1];
      if(picked){
        const membersWith=members.filter(s=>s===who&&o.known?o.known.includes(picked):picked.ids.every(id=>own(id,s)));
        body.append(el('small','',tr22('Есть у','Owned by','Мають')+' · '+(membersWith.map(label).join(', ')||tr22('Нет подтверждения','Unconfirmed','Немає підтвердження'))));
        body.append(el('small','',tr22('Цена справа за весь оставшийся комплект.','Prices cover all remaining bundle items.','Ціна праворуч за весь залишок комплекту.')));
      }
      const rows=members.map(s=>{
        let lo=0,hi=0,owned=0,partial=false;
        for(const x of o.items){
          const count=x.ids.filter(id=>own(id,s)).length;
          if(count===x.ids.length){owned++;continue}
          hi+=x.cost;
          if(!count)lo+=x.cost;else partial=true;
        }
        const self=s===who;
        if(self&&o.count!=null){owned=o.count;partial=false}
        const complete=owned===o.items.length;
        const hasGame=picked?(self&&o.known?o.known.includes(picked):picked.ids.every(id=>own(id,s))):!!(target&&(self&&o.known?o.known.some(x=>x.ids.includes(target)):own(target,s)));
        const skip=complete||!!(picked&&hasGame);
        const uncertain=self&&!complete&&(o.gift||o.amount==null||!o.live&&!o.known);
        if(self&&o.amount!=null)lo=hi=o.amount;
        return {s,lo,hi,owned,partial,skip,hasGame,complete,uncertain,mismatch:uncertain};
      }).sort((a,b)=>Number(!!a.skip)-Number(!!b.skip)||a.hi-b.hi);
      const candidates=rows.filter(x=>!x.skip&&x.hi>0),best=candidates[0];
      const doubtful=rows.some(x=>x.mismatch);
      const blocked=target&&d.games[target]?.r;
      const definite=!rows.some(r=>r.partial||extras.get(r.s)?.size)&&best&&!doubtful&&!blocked&&candidates.length>1&&candidates.slice(1).every(x=>x.lo>best.hi);
      if(blocked)body.append(el('small','',tr22("Для выбранной игры есть ограничения семейного доступа. ","Family Sharing is restricted for this game. ","Сімейний доступ до цієї гри обмежено. ")+(reasons()[blocked]||'')));
      if(doubtful)body.append(el('small','',tr22("Персональная цена пока не подтверждена. Открой комплект в магазине.","Personal price unconfirmed. Open the bundle in the store.","Персональну ціну не підтверджено. Відкрий комплект у крамниці.")));
      if(definite){
        const mine=candidates.find(x=>x.s===who);
        body.append(el('strong','',tr22("По оценке дешевле всего у ","Lowest estimate for ","Найнижча оцінка в ")+label(best.s)+(mine&&mine!==best?tr22(" · экономия от "," · save at least "," · економія від ")+fmt(mine.hi-best.hi)+tr22(" относительно твоего комплекта"," compared to your bundle"," порівняно з твоїм комплектом"):'')));
      }
      if([...extras.values()].some(v=>v.size))body.append(el('small','',tr22('Оценка учитывает дополнительные данные о DLC, включая введённые коды.','Estimates include additional DLC information and any imported codes.','Оцінка враховує додаткові дані DLC та введені коди.')));
      if(!definite&&!doubtful&&!blocked&&best&&candidates.some(x=>x.partial))body.append(el('small','',tr22("Подтверждены не все позиции пакета. Проверьте DLC.","Some package contents are unconfirmed. Check DLC ownership.","Підтверджено не всі позиції пакунка. Перевірте DLC.")));
      if(standalone&&best&&!blocked&&!doubtful&&standalone.text.replace(/[\d.,\s]+/g,'')===o.sample.replace(/[\d.,\s]+/g,'')){
        const gap=standalone.n-best.hi;
        body.append(el('small','',tr22("Отдельно в магазине — ","Standalone price — ","Окремо в крамниці — ")+standalone.text+(gap>0?tr22(" · комплект для "," · bundle for "," · комплект для ")+label(best.s)+tr22(" дешевле примерно на "," costs less by about "," дешевший приблизно на ")+fmt(gap):tr22(" · подтверждённой выгоды от комплекта нет"," · no confirmed bundle savings"," · вигоду від комплекту не підтверджено"))));
      }
      const list=el('details');list.open=prefs.expanded;
      list.append(el('summary','',tr22("Сравнить цены · ","Compare prices · ","Порівняти ціни · ")+o.items.length+tr22(" поз. · скидка "," items · discount "," поз. · знижка ")+o.discount+'%'));
      for(const r of rows){
        const line=el('div','line'),hash=d.people[r.s]?.a;
        if(/^[a-f0-9]{40}$/.test(hash)){const img=el('img');img.src='https://avatars.steamstatic.com/'+hash+'.jpg';img.onerror=()=>img.remove();line.append(img)}
        const cost=r.partial&&r.s!==who&&r.lo===0?tr22('Цена неизвестна','Price unknown','Ціна невідома'):r.s===who?(r.uncertain?'—':o.visible===r.hi?o.sample:fmt(r.hi)):'≈ '+(r.lo===r.hi?fmt(r.hi):fmt(r.lo)+' – '+fmt(r.hi));
        let caption=r.partial&&r.s!==who?
          (r.hasGame?tr22('Игра есть · ','Game owned · ','Гра є · '):'')+tr22('По пакетам ','By package ','За пакунками ')+o.items.map(x=>itemName(x)+' '+x.ids.filter(id=>own(id,r.s)).length+'/'+x.ids.length).join(' · '):
          (r.complete?tr22("Всё есть · ","All owned · ","Є все · "):r.hasGame?tr22("Игра уже есть · ","Game owned · ","Гра вже є · "):tr22("Есть ","Owned ","Є "))+r.owned+tr22(" из "," of "," з ")+o.items.length+(r.partial?tr22(" · часть пакета"," · partial package"," · частина пакунка"):'');
        if(picked){
          const n=r.hasGame?picked.ids.length:picked.ids.filter(id=>own(id,r.s)).length;
          caption=(r.hasGame?tr22('Игра уже есть','Game owned','Гра вже є'):tr22('Подтверждено','Confirmed','Підтверджено'))+' · '+n+tr22(' из ',' of ',' з ')+picked.ids.length;
        }
        line.append(el('span','',label(r.s)),el('em','',caption),el(r.skip?'em':'strong','',r.complete?'—':cost));
        list.append(line);
      }
      body.append(list,el('small','',tr22("Для тебя учтены данные магазина. Цены остальных — оценки по видимым играм в твоём регионе. Пакеты и DLC могут быть видны не полностью.","Your price uses store data. Other estimates use visible games and prices in your region. Packages and DLC may be incomplete.","Для тебе враховано дані крамниці. Решта цін орієнтовні за видимими іграми у твоєму регіоні. Дані пакунків і DLC можуть бути неповними.")));
    }
    paint(focus);return host;
  }
  function catalog27(doc,focus){
    const names=new Map(),editions=[],singles=[],seen=new Set();
    const idOf=a=>Number(a?.getAttribute('href')?.match(/\/app\/(\d+)/)?.[1]);
    const parent=idOf(doc.querySelector('.game_area_dlc_bubble a[href*="/app/"]'))||focus;
    function price(node){
      const tag=node.querySelector('[data-price-final]'),sample=(tag?.querySelector('.discount_final_price')||node.querySelector('.game_purchase_price,.game_area_dlc_price'))?.textContent.trim()||'';
      const cost=tag?.dataset.priceFinal?Number(tag.dataset.priceFinal):displayed(sample);
      return {sample,cost:Number.isSafeInteger(cost)&&cost>0&&sample?cost:null};
    }
    for(const a of doc.querySelectorAll('a.game_area_dlc_row')){
      const id=idOf(a),n=a.querySelector('.game_area_dlc_name')?.cloneNode(true);
      if(!id||!n)continue;
      n.querySelectorAll('.dlc_highlight_reason_container,.ds_flag').forEach(x=>x.remove());
      const title=n.textContent.trim();
      names.set(id,title);singles.push({node:a,title,ids:[id],url:'/app/'+id+'/',...price(a)});
    }
    for(const node of doc.querySelectorAll('.game_area_purchase_game')){
      if(node.closest('[data-ds-bundleid]'))continue;
      const pkg=Number(node.querySelector('input[name="subid"]')?.value||node.querySelector('a[href*="/sub/"]')?.getAttribute('href').match(/\/sub\/(\d+)/)?.[1]);
      if(!pkg||seen.has(pkg))continue;
      const title=node.querySelector('h2')?.textContent.trim().replace(/^(Buy|Купить|Придбати)\s+/i,'').trim();
      if(!title)continue;
      const ids=new Set();
      for(const a of node.querySelectorAll('.package_contents a[href*="/app/"],.package_contents_capsules a[href*="/app/"]')){
        const id=idOf(a);
        if(id){ids.add(id);if(a.textContent.trim()&&!names.has(id))names.set(id,a.textContent.trim())}
      }
      const count=Number(node.querySelector('.package_contents b')?.textContent.match(/\d+/)?.[0]);
      const offer={node,pkg,title,ids:[...ids],url:'/sub/'+pkg+'/',...price(node)};
      if(ids.size>1){
        offer.incomplete=!!count&&count!==ids.size;
        editions.push(offer);seen.add(pkg);
      }else if(!ids.size&&!count&&!node.querySelector('.package_contents,.package_contents_ctn')&&node.closest('#game_area_purchase')&&!singles.some(x=>x.ids.includes(focus))){
        const game=doc.querySelector('#appHubAppName')?.textContent.trim();
        if(!game||game.toLowerCase()===title.toLowerCase()){
          names.set(focus,game||title);singles.unshift({...offer,ids:[focus],url:'/app/'+focus+'/'});
        }
      }
    }
    return {names,editions,singles,parent,focus,doc};
  }
  // Exact cover of missing, explicitly listed app IDs. Fixed packages always cost full price.
  function plan27(missing,choices,singles){
    if(!missing.length)return {cost:0,parts:[]};
    const mask=x=>missing.reduce((m,id,i)=>x.ids.includes(id)?m|(1n<<BigInt(i)):m,0n);
    const full=(1n<<BigInt(missing.length))-1n;
    const dp=new Map([[0n,{cost:0,parts:[]}]]);
    for(const x of choices){
      const bits=mask(x);if(!bits)continue;
      for(const [m,old] of [...dp]){
        const next=m|bits;if(next===m)continue;
        const current=dp.get(next),cost=old.cost+x.cost;
        if(!current||cost<current.cost||cost===current.cost&&old.parts.length+1<current.parts.length)
          dp.set(next,{cost,parts:[...old.parts,x]});
      }
    }
    let best=dp.get(full);
    for(const [bits,plan] of dp){
      if(best&&best.cost<=plan.cost)continue;
      const extras=missing.filter((_,i)=>!(bits&(1n<<BigInt(i)))).map(id=>singles.get(id));
      if(extras.some(x=>!x))continue;
      const cost=plan.cost+extras.reduce((a,b)=>a+b.cost,0);
      if(!best||cost<best.cost)best={cost,parts:[...plan.parts,...extras]};
    }
    return best;
  }
  function edition27(cat,offer,data,me,lic){
    const t=tr22,host=el('div','sfedition27'),ui=host.attachShadow({mode:'open'});
    const {names,editions,singles,parent,focus}=cat;
    const title=id=>names.get(id)||data.games[id]?.n||'App '+id;
    const link=(url,text)=>{const a=el('a','',text);a.href=url;return a};
    const format=n=>money(n,offer.sample);
    const unit=x=>x.sample?.replace(/[\d.,\s]/g,'');
    const members=[...new Set([me,...data.members])],nick=s=>(data.people[s]?.n||'…'+s.slice(-4))+(s===me?t(' (ты)',' (you)',' (ти)'):'');
    const needBase=!offer.ids.includes(parent)&&(parent!==focus||offer.ids.some(id=>singles.some(x=>x.ids.includes(id)))||editions.some(x=>x.ids.includes(parent)&&x.ids.some(id=>offer.ids.includes(id))));
    const allIds=new Set(editions.flatMap(x=>x.ids));
    const resolved=new Map();
    for(const s of members){
      const set=new Set();
      if(s===me&&lic){
        for(const id of allIds)if(lic.apps.has(id))set.add(id);
        if(lic.apps.has(parent))set.add(parent);
        for(const x of editions)if(lic.packs.has(x.pkg))x.ids.forEach(id=>set.add(id));
      }
      for(const id of new Set([parent,...allIds])){
        if(data.games[id]?.o.includes(s)){
          set.add(id);
          if(data.games[id].type===1||id===parent)for(const dlc of extra261(me,s,id))set.add(dlc);
        }
      }
      resolved.set(s,set);
    }
    const missing=s=>offer.ids.filter(id=>!resolved.get(s).has(id));
    const mine=missing(me),full=members.filter(s=>!missing(s).length);
    const details=el('details'),head=el('summary'),body=el('section');
    ui.append(el('style','',`
      :host{display:block;clear:both;font:14px/1.45 "Motiva Sans",Arial,sans-serif;color:#dce9f3;margin:12px 0 5px;text-align:left;container-type:inline-size}
      *{box-sizing:border-box}details{background:var(--sf22-surface,#192f42);border-left:3px solid var(--sf22-link,#67c1f5)}
      summary,header,.row,.choice{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
      summary{padding:10px 13px;cursor:pointer;list-style:none;font-size:13px}summary::-webkit-details-marker{display:none}
      summary:hover{background:#ffffff09}summary b{letter-spacing:.5px;text-transform:uppercase;font-size:12px;color:var(--sf22-link,#82ceff)}
      summary em{margin-left:auto;color:var(--sf22-link,#82ceff);font-style:normal;display:flex;align-items:center;gap:6px}
      details[open] summary svg{transform:rotate(180deg)}
      section{padding:0 13px 12px}header{justify-content:space-between;padding:8px 0;font-size:16px}
      a{color:var(--sf22-link,#89d5ff);text-decoration:none;overflow-wrap:anywhere}a:hover{color:white}
      .row{border-top:1px solid #ffffff14;padding:7px 0}.row span{flex:1;min-width:85px;overflow-wrap:anywhere}
      .row small{text-align:right}small,.muted{color:#a8bfce;font-size:12px}small{display:block;margin:4px 0}
      .good{color:#b7e48c}.warn{color:#f6ce89}.row img{width:22px;height:22px;border-radius:2px}
      .choice{padding:9px 0}select{background:var(--sf22-control,#284760);color:#e1edf7;border:0;padding:7px;max-width:100%;min-width:0;flex:1;font:inherit}
      .plan{background:var(--sf22-base,#102131);padding:10px 12px;margin:6px 0 10px}
      .plan div+div{margin-top:5px}.line{display:flex;gap:10px;justify-content:space-between}.line span{white-space:nowrap}
      .diff{padding:6px 0}.diff div{margin:4px 0}strong{font-weight:500}
      @container(max-width:460px){summary em{margin-left:0}.choice select{flex-basis:100%}.row small{width:100%;text-align:left}}
    `),details);
    const count=offer.ids.length;
    const status=!mine.length?t('Всё есть','All owned','Усе є'):t('У тебя ','You own ','У тебе ')+(count-mine.length)+' / '+count;
    const toggle=el('em','',t('Сравнить','Compare','Порівняти'));toggle.append(glyph('down',14));
    head.append(el('b','',t('Семья Steam · Издание','Steam Family · Edition','Родина Steam · Видання')),el('span',!mine.length?'good':'',lic?status:t('Состав','Contents','Склад')+' · '+count),toggle);
    details.append(head,body);
    const header=el('header');header.append(link(offer.url,offer.title),el('span','',offer.sample));body.append(header);
    body.append(el('small','',t('Фиксированная цена. Уже купленные позиции не вычитаются.','Fixed price. Owned items are not deducted.','Фіксована ціна. Придбані позиції не віднімаються.')));
    if(offer.incomplete){body.append(el('small','warn',t('Steam показал неполный состав.','Steam provided only partial contents.','Steam показав неповний склад.')));return host}
    const family=full.filter(s=>s!==me);
    if(family.length){
      const blocked=offer.ids.some(id=>data.games[id]?.r)||data.games[parent]?.r;
      body.append(el('div',blocked?'warn':'good',t('Весь состав есть у ','All items owned by ','Увесь склад є в ')+family.map(nick).join(', ')));
      body.append(el('small','',blocked?t('Есть ограничения семейного доступа.','Family Sharing restrictions apply.','Є обмеження сімейного доступу.'):t('Проверь доступность DLC у выбранной копии в библиотеке.','Check DLC availability on the selected library copy.','Перевір доступність DLC у вибраній копії.')));
    }
    const plan=el('div','plan');body.append(plan);
    const owned=resolved.get(me);
    const line=(label,value,cls='')=>{const row=el('div','line');row.append(typeof label==='string'?el('span','',label):label,el('span',cls,value));plan.append(row)};
    const wanted=[...mine];
    if(needBase&&!owned.has(parent)){
      wanted.unshift(parent);
      plan.append(el('div','warn',t('Для улучшения нужна базовая игра. Она включена в расчёт.','Upgrade requires the base game. Its cost is included below.','Для оновлення потрібна базова гра. Її вартість враховано.')));
    }
    if(!lic)plan.append(el('div','muted',t('Не удалось проверить твои лицензии.','Your licenses could not be checked.','Не вдалося перевірити твої ліцензії.')));
    else if(!wanted.length)plan.append(el('div','good',t('Все позиции уже есть. Повторная покупка не нужна.','You already own every item. No additional purchase needed.','Усі позиції вже є. Повторна купівля не потрібна.')));
    else{
      const valid=x=>x.cost>0&&unit(offer)&&unit(x)===unit(offer)&&!x.incomplete;
      const individual=singles.filter(valid);
      const byId=new Map(individual.map(x=>[x.ids[0],x]));
      const separate=wanted.every(id=>byId.has(id))?wanted.reduce((v,id)=>v+byId.get(id).cost,0):null;
      line(t('По отдельности · ','Individually · ','Окремо · ')+wanted.length,separate===null?t('Не все цены известны','Some prices unavailable','Не всі ціни відомі'):format(separate));
      const sets=editions.filter(valid);
      for(const {node,o} of offers(cat.doc,focus)){
        const b=personalize(node,o,lic);
        if(b.fixed||b.gift||!b.known||!b.amount||!b.items.every(x=>x.ids.length))continue;
        const x={ids:b.items.filter(x=>!b.known.includes(x)).flatMap(x=>x.ids),cost:b.amount,title:b.title,url:'/bundle/'+b.id+'/',sample:b.sample};
        if(valid(x))sets.push(x);
      }
      // Only enumerate overlapping packages. Individual items fill each remaining gap.
      const options=sets.filter(x=>x.ids.some(id=>wanted.includes(id))).sort((a,b)=>Number(b.pkg===offer.pkg)-Number(a.pkg===offer.pkg));
      const limited=options.length>12;
      const route=plan27(wanted,options.slice(0,12),byId);
      if(route){
        line(t('Минимум по найденным ценам','Lowest checked total','Найдешевше з перевірених'),format(route.cost),'good');
        for(const x of route.parts)line(link(x.url,x.title),format(x.cost));
        const reference=offer.cost+(needBase&&!owned.has(parent)?byId.get(parent)?.cost??NaN:0);
        if(offer.cost&&reference>route.cost)line(t('Экономия','Savings','Економія'),format(reference-route.cost),'good');
        if(limited)plan.append(el('small','',t('Проверены первые 12 наборов.','First 12 sets checked.','Перевірено перші 12 наборів.')));
      }else plan.append(el('small','',t('Нет полной цены за нужный состав.','No complete price available.','Немає повної ціни.')));
      plan.append(el('small','',t('По ценам страницы и явному составу Steam. Сверь итог в корзине.','Based on listed items and page prices. Verify in cart.','За складом і цінами сторінки. Перевір кошик.')));
    }
    for(const s of members){
      const row=el('div','row'),n=missing(s).length,hash=data.people[s]?.a;
      if(/^[a-f0-9]{40}$/.test(hash)){const img=el('img');img.src='https://avatars.steamstatic.com/'+hash+'.jpg';img.alt='';img.onerror=()=>img.remove();row.append(img)}
      const name=el('span');name.append(link('https://steamcommunity.com/profiles/'+s,nick(s)));
      row.append(name,el('strong',n?'':'good',(count-n)+' / '+count),el('small',n?'':'good',!n?t('Всё есть','All owned','Усе є'):(s===me&&lic?t('Не хватает · ','Missing · ','Бракує · '):t('Не подтверждено · ','Unconfirmed · ','Не підтверджено · '))+n));
      body.append(row);
    }
    const label=el('label','choice',t('Сравнить с','Compare with','Порівняти з')),select=el('select'),diff=el('div','diff');
    for(const s of members)select.add(new Option(nick(s),'u'+s));
    const other=editions.filter(x=>x!==offer&&!x.incomplete);
    for(const x of other)select.add(new Option(x.title,'p'+x.pkg));
    select.value='u'+me;
    label.append(select);body.append(label,diff);
    function show(){
      const key=select.value,otherEdition=other.find(x=>'p'+x.pkg===key);
      const have=otherEdition?new Set(otherEdition.ids):resolved.get(key.slice(1));
      if(!have)return;
      diff.replaceChildren();
      const group=(name,ids,cls)=>{
        const r=el('div');r.append(el('strong',cls,name+' · '+ids.length+' '));
        ids.forEach((id,i)=>{if(i)r.append(', ');r.append(link('/app/'+id+'/',title(id)))});
        diff.append(r);
      };
      group(otherEdition?t('Только в этом издании','Only in this edition','Лише в цьому виданні'):key==='u'+me&&lic?t('Не хватает','Missing','Бракує'):t('Не подтверждено','Unconfirmed','Не підтверджено'),offer.ids.filter(id=>!have.has(id)),'warn');
      if(otherEdition)group(t('Только в выбранном','Only in selected edition','Лише у вибраному'),[...have].filter(id=>!offer.ids.includes(id)),'');
      group(otherEdition?t('В обоих','In both','В обох'):t('Уже есть','Owned','Уже є'),offer.ids.filter(id=>have.has(id)),'good');
    }
    select.onchange=show;show();return host;
  }
  let stop27,update27;
  async function mount27(d,me){
    stop27?.();update27=null;
    const cat=catalog27(document,app);
    if(!cat.editions.length)return;
    let closed=false,timer,lic;
    const hosts=new Map();
    function paint(){
      if(closed)return;
      for(const offer of cat.editions){
        if(!offer.node.isConnected)continue;
        const old=hosts.get(offer.pkg),prev=old?.shadowRoot;
        const host=edition27(cat,offer,d,me,lic),ui=host.shadowRoot;
        if(prev?.querySelector('details')?.open)ui.querySelector('details').open=true;
        const value=prev?.querySelector('select')?.value,sel=ui.querySelector('select');
        if(value&&sel&&[...sel.options].some(o=>o.value===value)){sel.value=value;sel.onchange()}
        if(old?.isConnected)old.replaceWith(host);
        else (offer.node.closest('.game_area_purchase_game_wrapper')||offer.node).before(host);
        hosts.set(offer.pkg,host);
      }
    }
    const watch=new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>{if(closed)return;const next=catalog27(document,app);if(next.editions.length){Object.assign(cat,next);paint()}},150)});
    for(const x of [...cat.editions,...cat.singles])if(x.node)watch.observe(x.node,{subtree:true,childList:true,attributes:true,attributeFilter:['data-price-final'],characterData:true});
    stop27=()=>{closed=true;watch.disconnect();clearTimeout(timer);hosts.forEach(h=>h.remove())};
    update27=paint;
    paint();
    const pending=collect263(d,me,[cat.parent,...cat.editions.flatMap(x=>x.ids)]);
    lic=await personalData();paint();await pending;if(client26)paint();
  }

  let disconnect,refresh261;
  async function mountOffers(d,who){
    disconnect?.();
    document.querySelectorAll('.sf18compare').forEach(n=>n.remove());
    const game=document.querySelector('#game_area_purchase .game_area_purchase_game:not(.bundle) [data-price-final]');
    const direct=game&&{n:Number(game.dataset.priceFinal),text:game.querySelector('.discount_final_price')?.textContent.trim()};
    const entries=offers(document,app).filter(({o})=>!bundlePage||o.id===Number(location.pathname.split('/')[2]));
    if(!entries.length)return;
    let lic,closed=false,timer;
    function refreshOffers(){
      if(closed)return;
      for(const rec of entries){
        const {node}=rec;
        if(!node.isConnected)continue;
        const o=personalize(node,offer(node),lic);
        const stamp=JSON.stringify([o.count,o.sample,o.amount,o.gift,o.known?.map(x=>x.pkg)]);
        if(stamp===rec.stamp&&rec.host?.isConnected)continue;
        const prev=rec.host?.shadowRoot,open=prev?.querySelector('details')?.open,value=prev?.querySelector('select')?.value;
        const next=comparison(o,d,who,app,direct?.text?direct:null);
        const select=next.shadowRoot.querySelector('select');
        if(value&&select){select.value=value;select.onchange()}
        if(open!==undefined&&next.shadowRoot.querySelector('details'))next.shadowRoot.querySelector('details').open=open;
        rec.host?.remove();node.before(next);rec.host=next;rec.stamp=stamp;
      }
    }
    const observer=new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(refreshOffers,100)});
    for(const {node} of entries)observer.observe(node,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-price-final','data-ds-bundle-data']});
    disconnect=()=>{closed=true;observer.disconnect();clearTimeout(timer)};
    refresh261=()=>{for(const rec of entries)rec.stamp=null;refreshOffers()};
    refreshOffers();
    window.GDynamicStore?.OnReady?.(()=>setTimeout(refreshOffers,200));
    const pending=collect263(d,who,entries.flatMap(({o})=>o.items.flatMap(x=>x.ids)));
    lic=await personalData();refreshOffers();
    await pending;
    if(!closed&&client26)refresh261();
  }
  function lists(dialog=null,initialMode=3){
    let wish=!!dialog||/^\/wishlist(?:\/|$)/.test(location.pathname);
    const text=b=>b?new TextDecoder().decode(b):'';
    const field=(k,b)=>[k,...uint(b.length),...b];
    const str=(k,v)=>field(k,new TextEncoder().encode(v));
    let marker=marker26();
    let data,me,cc,key,tip,bar,pane,mode=dialog?initialMode:wish&&marker?+prefs.startTab:0,page=0,revision=0,busy=false,missing=0;
    const seen=new Map(),details=new Map(),step=20;
    function shared(id){
      const a=data.games[id];return !!(a&&!a.r&&a.o.some(s=>s!==me));
    }
    async function load(force){
      const read=familyReads(me,force);
      const g=await read('FamilyGroups/GetFamilyGroupForUser',[8,...uint(me),16,1]);
      if(!g[1]?.[0]||g[2]?.[0]===1n)throw Error(tr22("Нет семейной группы","No Steam family","Немає родини Steam"));
      const ids=fields(g[8]?.[0])[2].map(x=>String(fields(x)[1][0]));
      const d={gid:String(g[1][0]),members:ids,at:Date.now(),games:{},wants:{},people:{},lists:{},failed:[]};
      async function library(){
        const lib=await read('FamilyGroups/GetSharedLibraryApps',[9,...fixed(g[1][0]),16,1,24,1,56,1,65,...fixed(me)]);
        for(const x of lib[1]||[]){
          const a=fields(x),id=Number(a[1]?.[0]),r=Number(a[10]?.[0]||0);
          if(id&&r!==3)d.games[id]={o:[...new Set(owners(a))],r,type:Number(a[14]?.[0]??1),date:Number(a[11]?.[0]||0),n:text(a[6]?.[0])};
        }
      }
      async function people(){
        const ps=await read('Player/GetPlayerLinkDetails',ids.flatMap(id=>[8,...uint(id)]));
        for(const x of ps[1]||[]){
          const p=fields(fields(x)[1][0]),hash=p[9]?.[0];
          d.people[String(p[1][0])]={n:text(p[10]?.[0]),a:hash?.length===20&&hash.some(Boolean)?Array.from(hash,b=>b.toString(16).padStart(2,'0')).join(''):''};
        }
      }
      async function list(id){
        try{
          const w=await read('Wishlist/GetWishlist',[9,...fixed(id)]);
          const items=(w[1]||[]).map(x=>fields(x)).sort((a,b)=>Number(a[2]?.[0]||0)-Number(b[2]?.[0]||0));
          d.lists[id]=[...new Set(items.map(a=>Number(a[1]?.[0])).filter(Boolean))];
          for(const game of d.lists[id])(d.wants[game]??=[]).push(id);
        }catch{d.failed.push(id)}
      }
      await Promise.all([library(),people().catch(()=>{}),...ids.map(list)]);
      return d;
    }
    const css=`
    #sf17bar,.sf17tip,.sf17badge,#sf17pane{font:14px/1.4 Arial,sans-serif;color:#dcefff;text-align:left;letter-spacing:normal;text-transform:none;box-sizing:border-box}
    .sf17badge{display:flex!important;position:absolute;top:5px;left:5px;z-index:20;gap:4px;max-width:98%;flex-wrap:wrap;width:max-content;cursor:help}
    .sf17badge.sfsearch{left:138px;top:auto;bottom:2px}
    .sf17badge.sfline{position:relative;top:auto;left:auto;margin:5px 0}
    .sf17badge>span{display:block!important;font:500 12px/18px "Motiva Sans",Arial,sans-serif!important;border-radius:2px;padding:1px 6px;box-shadow:0 1px 4px #0005;white-space:nowrap}
    .sf17badge .sfown{color:#c5f7a2;background:#1c402e}.sf17badge .sfwant{color:#ffda87;background:#493923}.sf17badge .sfno{color:#ffb5a5;background:#512f36}
    .sf17tip{position:fixed;z-index:2147483647;pointer-events:none;max-width:min(340px,94vw);background:var(--sf22-surface,#203b52);padding:12px 16px;box-shadow:0 6px 18px #0009;border-top:2px solid var(--sf22-link,#66c0f4)}
    .sf17tip div{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0}.sf17tip span{display:flex;align-items:center;gap:5px;overflow-wrap:anywhere}.sf17tip img{width:24px;height:24px;border-radius:3px}
    .sf17tip b,#sf17bar b{color:var(--sf22-link,#91d6ff);font-size:13px}
    #sf17bar,#sf17pane,.sf17tip,.sf17badge{font-family:"Motiva Sans","MotivaSans",Arial,sans-serif}
    #sf17bar,#sf17pane{width:100%;max-width:none;min-width:0;align-self:stretch;grid-column:1/-1;clear:both;margin:0 0 12px;box-sizing:border-box}
    #sf17bar{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;padding:6px 8px;min-height:46px;background:var(--sf22-surface,#1a2c3d);border-radius:2px}
    #sf17bar b{color:#c6d4df;font-weight:500;letter-spacing:.6px;margin:0 10px 0 5px;font-size:13px}
    #sf17bar small{font-size:13px;color:#9fb4c5;order:5;margin-left:auto;padding:0 5px}
    #sf17bar button:is(.sfrefresh,.sfgear){display:grid;place-items:center;width:34px;height:34px;padding:0;flex:none;order:6;color:var(--sf22-link,#a9d9fa)}
    #sf17bar button.sfrefresh{margin-left:auto}
    #sf17bar[aria-busy=true] button{cursor:progress}
    #sf17bar small~button.sfrefresh{margin-left:0}
    #sf17bar button,#sf17pane button,#sf17pane input,#sf17pane select{font-family:inherit;font-size:14px;line-height:20px;border-radius:2px;box-sizing:border-box}
    #sf17bar button,#sf17pane button{background:#ffffff12;color:#d6e5f2;padding:7px 12px;cursor:pointer;border:0;white-space:nowrap}
    #sf17bar button:hover,#sf17pane button:hover{background:var(--sf22-control,#45627c);color:#fff}
    #sf17bar button[aria-pressed=true],#sf17pane button[aria-pressed=true]{background:var(--sf22-control,#2b536e);color:#a4dcff;box-shadow:inset 0 -2px var(--sf22-link,#66c0f4)}
    #sf17bar button:focus-visible,#sf17pane :focus-visible{outline:2px solid var(--sf22-link,#66c0f4);outline-offset:1px}
    #sf17bar[aria-busy=true]{color:#b4c9db;font-size:14px;padding-left:15px;gap:10px}
    #sf17bar[aria-busy=true]::before{content:"";width:12px;height:12px;border:2px solid var(--sf22-control,#456179);border-top-color:var(--sf22-link,#80c9ff);border-radius:50%;animation:sfspin .8s linear infinite}
    @keyframes sfspin{to{transform:rotate(360deg)}}
    @media(prefers-reduced-motion:reduce){#sf17bar[aria-busy=true]::before{animation:none}}
    #sf17pane{padding:0;background:transparent}
    #sf17pane a,#sf17pane a:link,#sf17pane a:visited,#sf17pane a:hover,#sf17pane a *,#sf17pane summary,#sf17bar *,.sf17badge,.sf17badge *{text-decoration:none!important}
    #sf17pane a{display:flex;align-items:center;gap:16px;position:relative;min-width:0;color:#fff;background:var(--sf22-surface,#1b3146);padding:10px;margin:10px 0 0;font-size:18px;line-height:1.3}
    #sf17pane a:hover,.sfcard:focus-within{background:var(--sf22-control,#263f55)}
    #sf17pane img{width:23%;max-width:220px;aspect-ratio:460/215;object-fit:cover}
    #sf17pane strong{margin-left:auto;color:#e1ebf3;white-space:nowrap;font-size:15px;font-weight:400;display:flex;align-items:center;background:var(--sf22-surface,#101b26);padding:5px 9px;gap:8px;flex-wrap:wrap;justify-content:flex-end}
    #sf17pane strong div{font-size:12px;color:#acc4da}
    #sf17pane .sfdiscount{background:#4c6b22;color:#beee11;font-size:18px;padding:3px 7px;margin:-5px 0 -5px -9px}
    #sf17pane .sfcard{position:relative;background:var(--sf22-surface,#1b3146);margin:10px 0}
    #sf17pane .sfcard a{margin:0;min-height:102px;padding-right:16px}
    #sf17pane .sfcard strong{margin-bottom:37px}
    #sf17pane .sfcompare{position:absolute;right:16px;bottom:12px;color:#a2d7fa;background:var(--sf22-control,#30516a);padding:4px 10px;font-size:13px}
    #sf17pane .sfcompare:hover{background:var(--sf22-control,#41799d);color:white}
    #sf17pane .sfinfo{min-width:0;overflow-wrap:anywhere}
    #sf17pane .sfinfo small{margin:3px 0 0}
    #sf17pane details{background:var(--sf22-surface,#17293a);padding:10px 14px}
    #sf17pane .filters18{display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin:10px 0 0}
    #sf17pane summary{cursor:pointer;color:#c6d4df}#sf17pane small{display:block;color:#9daec0;font-size:13px;line-height:1.4;margin:8px 0}
    #sf17pane .filters18 select,#sf17pane input[type=search]{background:var(--sf22-surface,#34414e);color:#fff;border:0;padding:7px 10px;max-width:100%}
    #sf17pane .filters18 label{display:flex;align-items:center;gap:4px;font-size:13px;color:#c6d4df}
    #sf17pane input{accent-color:var(--sf22-link,#1a9fff)}
    @media(max-width:760px){
      #sf17bar button{padding:5px 8px;font-size:13px}
      #sf17pane .sfcard a,#sf17pane a{flex-wrap:wrap;gap:9px;font-size:16px}
      #sf17pane .sfinfo{flex:1 1 54%}#sf17pane img{width:32%}
      #sf17pane .sfcard strong{margin:0 auto 0 0;max-width:100%}
      #sf17pane .sfcompare{position:static;margin:0 10px 10px}
    }
    #sf17pane strong:empty{visibility:hidden}
    #sf17pane.sfNativeList:not([hidden]) ~ div:not(#footer,[role=dialog],[id^=sf17]){display:none!important}
    #sf17pane .sfcard a:focus-visible{outline-offset:-2px}
    #sf17pane input[type=search]::placeholder{color:#a9b7c5}
    .sf17hidden{display:none!important}
    @media(max-width:600px){.sf17badge.sfsearch{left:4px}.sf17badge>span{font-size:11px!important;padding:0 4px}}
    `;
    function hide(){tip?.remove()}
    function hover(node,id){
      hide();tip=el('div','sf17tip');
      const a=data.games[id];
      function group(label,ids){
        if(!ids?.length)return;
        tip.append(el('b','',label));const line=el('div');
        for(const sid of ids){
          const p=data.people[sid],chip=el('span','',p?.n||(sid===me?tr22("Ты","You","Ти"):'…'+sid.slice(-4)));
          if(/^[a-f0-9]{40}$/.test(p?.a)){const img=el('img');img.src='https://avatars.steamstatic.com/'+p.a+'.jpg';img.onerror=()=>img.remove();chip.prepend(img)}
          line.append(chip);
        }
        tip.append(line);
      }
      if(a?.r)tip.append(el('div','',reasons()[a.r]||tr22("Семейный доступ ограничен","Family Sharing restricted","Сімейний доступ обмежено")));
      group(tr22("Владельцы","Owners","Власники"),a?.o);group(tr22("В желаемом","On wishlist","У бажаному"),data.wants[id]);
      if(missing)tip.append(el('small','',tr22("Недоступно списков — ","Unavailable wishlists — ","Недоступних списків — ")+missing));
      document.body.append(tip);
      const r=node.getBoundingClientRect();
      tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-8,r.left))+'px';
      tip.style.top=Math.max(4,r.bottom+tip.offsetHeight+10>innerHeight?r.top-tip.offsetHeight-6:r.bottom+6)+'px';
    }
    function badge(id,type='',compact=false){
      const a=data.games[id],n=data.wants[id]?.length,b=el('span','sf17badge '+type);
      const blocked=tr22('Без семейного доступа','Not shareable','Без сімейного доступу');
      if(a?.r&&(prefs.restricted||type==='sfline'))b.append(marked24('sfno','blocked',compact?'':blocked,blocked));
      else if(shared(id)){
        const label=tr22('В семье · ','In family · ','У родині · ')+a.o.length;
        b.append(marked24('sfown','check',compact?String(a.o.length):label,label))
      }
      if(n){
        const label=tr22('Хотят · ','Wanted · ','Хочуть · ')+n;
        b.append(marked24('sfwant','star',compact?String(n):label,label))
      }
      if(!b.childNodes.length)return;
      b.tabIndex=0;
      for(const event of ['mouseenter','focus'])b.addEventListener(event,()=>hover(b,id));
      for(const event of ['mouseleave','blur'])b.addEventListener(event,hide);
      b.onkeydown=e=>{if(e.key==='Escape')hide()};
      return b;
    }
    const selector='a[href*="/app/"],[data-ds-appid],[data-appid],.wishlist_row';
    function scan(){
      if(dialog)return;
      if(!data||bundlePage)return;
      if(wish)place();
      if(!prefs.badges)return;
      for(const [node,rec] of seen)if(!node.isConnected){seen.delete(node);rec.b.remove()}
      const used=new Set();
      for(const link of document.querySelectorAll(selector)){
        if(link.closest('#sf17pane,#global_header,footer,nav,[data-ds-packageid],[data-ds-bundleid]'))continue;
        const id=Number(link.getAttribute('href')?.match(/\/app\/(\d+)/)?.[1]||link.dataset.dsAppid||link.dataset.appid);
        const card=link.closest('.search_result_row,.wishlist_row,.sale_capsule,.store_capsule,.tab_item,.game_area_dlc_row,[data-ds-itemkey^="App_"]')||link;
        if(used.has(card)||!id)continue;
        const search=card.matches('.search_result_row');
        let node=card;
        if(!search&&!card.matches('.wishlist_row,.tab_item,.sale_capsule,.store_capsule')&&!card.querySelector('img,video')&&!card.style.backgroundImage)continue;
        if(!seen.has(card)&&!data.games[id]&&!data.wants[id])continue;
        if(card.offsetWidth<65||card.offsetHeight<23)continue;
        used.add(card);
        const old=seen.get(node);
        if(old?.id===id&&old.b.parentNode===node)continue;
        if(old){old.b.remove();seen.delete(node)}
        const b=badge(id,search?'sfsearch':'',prefs.compact||(!search&&node.offsetWidth<285));
        if(!b)continue;
        if(getComputedStyle(node).position==='static')node.style.position='relative';
        if(search){
          const platforms=node.querySelector('.search_platforms');
          if(platforms){
            b.style.left=Math.round(platforms.getBoundingClientRect().left-node.getBoundingClientRect().left)+Math.min(90,platforms.childElementCount*22)+6+'px'}
        }
        node.append(b);seen.set(node,{id,b});
      }
    }
    let timer;
    function schedule(){if(!timer)timer=setTimeout(()=>{timer=0;scan()},160)}
    function place(){
      if(dialog){if(!bar.isConnected)dialog.sfContent.append(bar,pane);return}
      const h=[...document.querySelectorAll('h2,h1,#wishlist_header,.wishlist_header')].find(x=>x.getClientRects().length&&(/wishlist|желаем/i.test(x.textContent)||x.parentElement?.querySelector('a[href*="steamcommunity.com"]')));
      const legacy=document.querySelector('#wishlist_ctn');
      const header=h?.closest('div')?.parentElement;
      if(legacy&&legacy.previousElementSibling!==pane)legacy.before(bar,pane);
      else if(!legacy&&header&&header!==document.body&&header.nextElementSibling!==bar)header.after(bar,pane);
      else if(!bar.isConnected)(h||document.body).prepend(bar,pane);
      pane.classList.toggle('sfNativeList',!!header&&header.nextElementSibling===bar&&header.parentElement!==document.body&&header.parentElement?.id!=='StoreTemplate'&&!legacy);
      if(bar.parentNode===document.body&&!legacy){bar.style.cssText='position:fixed;top:60px;left:5%;width:90%;z-index:1000'}
      else if(bar.parentNode!==document.body)bar.removeAttribute('style');
      if(!bar.getClientRects().length&&bar.parentNode!==document.body){document.body.prepend(bar,pane);bar.style.cssText='position:relative;z-index:1000;margin-top:90px'}
    }
    function target(){
      if(dialog)return me;
      const encoded=ssr().loaderData?.at(-1);
      let owner;try{owner=(typeof encoded==='string'?JSON.parse(encoded):encoded).steamid}catch{}
      return location.pathname.match(/\/profiles\/(\d+)/)?.[1]||(owner!=='0'&&owner)||(/^\/wishlist\/?$/.test(location.pathname)?me:null);
    }
    function gameInfo(a,cats){
      const sub=(v,k)=>v[k]?fields(v[k][0]):{};
      const extra=sub(a,75),genres=(sub(extra,22)[7]||[]).map(Number);
      const features=new Set([...(cats[2]||[]),...(cats[3]||[])].map(Number));
      const has=(...ids)=>ids.some(id=>features.has(id));
      const win=(sub(extra,28)[1]||[]).map(fields).find(x=>Number(x[1]?.[0])===1)||{};
      const storage=sub(sub(win,2),8);
      const amount=parseFloat(text(storage[1]?.[0]).replace(',','.')),unit=text(storage[2]?.[0]).trim().toUpperCase();
      const gb=amount*({MB:1/1000,'МБ':1/1000,GB:1,'ГБ':1,TB:1000,'ТБ':1000}[unit]||0);
      const modes=[];
      if(has(38))modes.push('coop');
      if(has(36,20))modes.push('net');
      if(has(47,48))modes.push('lan');
      if(has(44))modes.push('remote');
      if(has(24,37,39))modes.push('local');
      if(!modes.length&&has(1,9,49))modes.push('other');
      return {modes,genres,gb:gb>0?gb:null,free:!!a[13]?.[0],upcoming:!!a[34]?.[0]};
    }
    function together(rev){
      const host=el('div','sfplay'),root=host.attachShadow({mode:'open'});
      pane.append(host);
      const style=el('style','',`
      :host{display:block;font:14px/1.45 "Motiva Sans",Arial,sans-serif;color:#d6e1ed}
      *{box-sizing:border-box}section{padding:15px 18px;background:linear-gradient(105deg,var(--sf22-surface,#203b52),var(--sf22-surface,#17293a))}
      h2{font-size:22px;font-weight:400;margin:0;color:white}
      .line,.members,.filters,.actions,.tags,.nav{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
      .line,.actions{justify-content:space-between}.members,.filters{margin-top:12px}
      .members span,small{font-size:13px;color:#a8bed1}
      button,select,input{font:inherit;background:var(--sf22-surface,#344251);color:#e0eaf3;cursor:pointer;border:none;border-radius:2px;padding:7px 11px;max-width:100%}
      button:hover,button[aria-pressed=true]{color:white;background:var(--sf22-control,#376381)}
      button[aria-pressed=true]{box-shadow:inset 0 -2px var(--sf22-link,#66c0f4)}
      button:disabled{opacity:.5;cursor:default}
      .members button{display:flex;align-items:center;gap:7px;padding:5px 9px}
      .members img{width:24px;height:24px;border-radius:2px}
      .members span{margin-right:4px}.filters input{flex:1;min-width:140px;cursor:text}.filters input::placeholder{color:#a5bacb}
      .actions{margin:12px 0}.random{background:linear-gradient(100deg,#168dce,#275cbb);color:white;padding:8px 16px}
      .entry{display:flex;gap:16px;align-items:center;padding:10px 14px 10px 10px;background:var(--sf22-surface,#1b3146);color:#fff;text-decoration:none;margin:8px 0}
      .entry:hover{background:var(--sf22-control,#28465f)}.entry img{width:21%;max-width:200px;aspect-ratio:460/215;object-fit:cover}
      .main{flex:1;min-width:0;overflow-wrap:anywhere}.name{font-size:18px}.tags{margin:6px 0;gap:4px}
      .tags span{padding:2px 7px;font-size:12px;color:#c3dcf3;background:var(--sf22-control,#324d67);border-radius:2px}
      .side{text-align:right;max-width:32%}.side small{display:block;margin-top:4px}.yes{color:#b8df8e}.no{color:#ffcf83}
      .chosen{border-left:3px solid var(--sf22-link,#66c0f4);background:var(--sf22-control,#24445e)}.nav{justify-content:center}.status{margin:8px 0;color:#9ebbd0}
      .note{display:block;margin:10px 0}.nav:empty{display:none}
      @media(max-width:680px){.entry{flex-wrap:wrap;gap:9px}.entry img{width:30%}.side{max-width:100%;width:100%;text-align:left}section{padding:10px}.filters>*{flex:1 1 160px}.members button{font-size:13px}.name{font-size:16px}}
      `);
      const group=new Set([me,...data.members.filter(x=>x!==me).slice(0,1)]);
      const people=data.members, nick=s=>(data.people[s]?.n||'…'+s.slice(-4))+(s===me?tr22(" (ты)"," (you)"," (ти)"):'');
      const db=Object.keys(data.games).map(Number).filter(id=>{const g=data.games[id];return g.type===1&&g.o.some(s=>people.includes(s))&&(!g.r||g.r===1||g.r===2||g.r===10)}).sort((a,b)=>data.games[b].o.length-data.games[a].o.length);
      const modes={coop:tr22("Онлайн-кооператив","Online co-op","Онлайн-кооператив"),net:tr22("Сетевое PvP / ММО","Online PvP / MMO","Мережеве PvP / ММО"),lan:tr22("Локальная сеть","LAN","Локальна мережа"),remote:'Remote Play Together',local:tr22("Один экран","Shared screen","Один екран"),other:tr22("Мультиплеер без уточнения","Other multiplayer","Інша мережева гра")};
      const genres={1:tr22("Экшен","Action","Екшн"),2:tr22("Стратегия","Strategy","Стратегії"),3:tr22("Ролевые","RPG","Рольові"),4:tr22("Симуляторы","Simulation","Симулятори"),9:tr22("Гонки","Racing","Перегони"),18:tr22("Спорт","Sports","Спорт"),23:tr22("Инди","Indie","Інді"),25:tr22("Приключения","Adventure","Пригоди"),28:tr22("Казуальные","Casual","Казуальні"),29:tr22("ММО","MMO","ММО"),37:tr22("Бесплатные","Free to play","Безкоштовні"),70:tr22("Ранний доступ","Early Access","Ранній доступ")};
      const section=el('section'),top=el('div','line'),users=el('div','members'),filters=el('div','filters'),progress=el('small','status'),results=el('div'),nav=el('div','nav'),actions=el('div','actions'),total=el('div'),pick=el('div');
      const random=button(tr22("Случайная игра","Random game","Випадкова гра"),choose),all=button(tr22("Выбрать всех","Select all","Вибрати всіх"),()=>{group.clear();people.forEach(s=>group.add(s));update()});
      random.className='random';
      top.append(el('h2','',tr22("Во что поиграть","Play together","У що пограти")),progress);
      section.append(top,users,filters);
      const search=el('input');search.type='search';search.placeholder=tr22("Найти игру","Find a game","Знайти гру");search.oninput=update;
      function options(label,set){
        const select=el('select');select.setAttribute('aria-label',label);
        for(const [k,v] of set)select.add(new Option(v,k));
        select.onchange=update;return select;
      }
      const format=options(tr22("Режим","Mode","Режим"),[['any',tr22("Все режимы","All modes","Усі режими")],['online',tr22("Игра по сети","Online","Гра в мережі")],...Object.entries(modes)]);
      const genre=options(tr22("Жанр","Genre","Жанр"),[['all',tr22("Все жанры","All genres","Усі жанри")],...Object.entries(genres)]);
      const disk=options(tr22("Место на диске","Disk space","Місце на диску"),[['0',tr22("Любой размер","Any size","Будь-який розмір")],...[1,5,10,25,50,100].map(n=>[n,tr22("До ","Up to ","До ")+n+tr22(" ГБ"," GB"," ГБ")]),['unknown',tr22("Размер неизвестен","Size unknown","Розмір невідомий")]]);
      const availability=options(tr22("Копии","Copies","Копії"),[['ready',tr22("Копий хватает","Enough copies","Копій вистачає")],['more',tr22("Нужно докупить","Extra copies needed","Треба докупити")],['all',tr22("Все варианты","All options","Усі варіанти")]]);
      const order=options(tr22("Сортировка","Sort","Сортування"),[['name',tr22("По названию","Name","За назвою")],['size',tr22("По размеру","Size","За розміром")],['cost',tr22("По сумме доплаты","Extra cost","За сумою доплати")],['want',tr22("По желающим","Wishlist count","За кількістю охочих")]]);
      filters.append(format,genre,disk,availability,order,search);
      section.append(el('small','note',tr22("Для сети нужна копия каждому. Для одного экрана и Remote Play Together достаточно одной. Проверь лимит игроков и занятость копий в Steam.","Online play needs one copy per player. Shared screen and Remote Play Together need one. Check player limits and copy availability in Steam.","Для мережі потрібна копія кожному. Для одного екрана та Remote Play Together достатньо однієї. Перевір ліміт гравців і доступність копій у Steam.")));
      actions.append(total,random);
      root.append(style,section,actions,pick,results,nav,el('small','note',tr22("Размер — минимум для Windows по данным магазина. Доплата рассчитана по текущей цене одной копии в твоём регионе. Скидки могут измениться.","Minimum Windows storage per Steam. Extra cost uses the current price per copy in your region. Discounts may change.","Мінімальний розмір для Windows за даними крамниці. Доплату розраховано за ціною однієї копії у твоєму регіоні. Знижки можуть змінитися.")));
      const buttons=new Map();
      users.append(el('span','',tr22("Кто играет","Players","Хто грає")));
      for(const sid of people){
        const btn=button('',()=>{if(group.has(sid))group.delete(sid);else group.add(sid);update()});
        const hash=data.people[sid]?.a;
        if(/^[a-f0-9]{40}$/.test(hash)){const avatar=el('img');avatar.alt='';avatar.onerror=()=>avatar.remove();avatar.src='https://avatars.steamstatic.com/'+hash+'.jpg';btn.append(avatar)}
        btn.append(nick(sid));buttons.set(sid,btn);users.append(btn);
      }
      users.append(all);
      let list=[],offset=0,previous=null,loading=true;
      const live=()=>rev===revision&&host.isConnected&&(!dialog||dialog.open);
      function evaluate(id){
        const d=details.get(id),g=data.games[id];
        if(!d?.modes?.length||d.upcoming||group.size<2)return;
        const name=d.name||g.n||'App '+id;
        if(!name.toLowerCase().includes(search.value.trim().toLowerCase()))return;
        if(genre.value!=='all'&&!d.genres.includes(Number(genre.value)))return;
        if(disk.value==='unknown'?d.gb:disk.value!=='0'&&(!d.gb||d.gb>Number(disk.value)))return;
        const owners=g.o.filter(s=>people.includes(s)),available=g.r?owners.filter(s=>group.has(s)):owners;
        const matching=d.modes.filter(k=>format.value==='any'||k===format.value||(format.value==='online'&&['net','coop'].includes(k)));
        if(!matching.length)return;
        const one=matching.some(k=>k==='remote'||k==='local');
        const needNet=Math.max(0,group.size-available.length);
        const need=one?Number(!available.length):needNet;
        const cost=!need?0:!d.bundle&&d.amount>0&&d.price?d.amount*need:null;
        const wants=(data.wants[id]||[]).filter(s=>group.has(s));
        return {id,d,g,name,owners,available,matching,one,needNet,need,cost,wants};
      }
      function card(x){
        const {id,d,g,name,owners,available,matching,one,needNet,need,cost,wants}=x;
        const link=el('a','entry'),img=el('img'),main=el('div','main'),tags=el('div','tags'),side=el('div','side');
        link.href='/app/'+id+'/';img.alt='';img.loading='lazy';img.onerror=()=>img.remove();img.src=d.image||'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+id+'/header.jpg';
        for(const k of matching)tags.append(el('span','',modes[k]));
        tags.append(el('span','',d.gb?d.gb<1?Math.round(d.gb*1000)+tr22(" МБ"," MB"," МБ"):d.gb.toLocaleString(locale22())+tr22(" ГБ"," GB"," ГБ"):tr22("Размер неизвестен","Size unknown","Розмір невідомий")));
        main.append(el('div','name',name),tags,el('small','',tr22("Владельцы · ","Owners · ","Власники · ")+owners.map(nick).join(', ')));
        if(wants.length)main.append(el('div','', tr22("Хотят · ","Wanted · ","Хочуть · ")+wants.map(nick).join(', ')));
        if(g.r)main.append(el('div','no',tr22("Без семейной передачи · учитываются только выбранные владельцы","Not shareable · only selected owners count","Без сімейного доступу · враховано лише вибраних власників")));
        const label=need?tr22("Докупить · ","Buy · ","Докупити · ")+need:one&&needNet?tr22("Хватит одной копии","One copy is enough","Достатньо однієї копії"):tr22("Копий хватает","Enough copies","Копій вистачає");
        side.append(el('div',need?'no':'yes',label));
        if(need)side.append(el('small','',cost?'≈ '+money(cost,d.price)+tr22(" за "," for "," за ")+need+tr22(" шт."," copies"," шт."):tr22("Цена недоступна","Price unavailable","Ціна недоступна")));
        side.append(el('small','',tr22("Копий в группе · ","Copies in group · ","Копій у групі · ")+available.length+' / '+group.size));
        if(one&&needNet&&matching.some(k=>!['remote','local'].includes(k)))side.append(el('small','',tr22("Для отдельных запусков не хватает · ","Extra copies for separate sessions · ","Бракує для окремих запусків · ")+needNet));
        if(one&&!need&&needNet)side.append(el('small','',tr22("Ведущий · ","Host · ","Ведучий · ")+(available.filter(s=>group.has(s)).map(nick).join(', ')||tr22("любой из группы","any player","будь-хто з групи"))));
        link.append(img,main,side);return link;
      }
      function paint(){
        results.replaceChildren();nav.replaceChildren();
        for(const x of list.slice(offset,offset+12))results.append(card(x));
        if(list.length>12){
          if(offset)nav.append(button(tr22("‹ Назад","‹ Back","‹ Назад"),()=>{offset-=12;paint();actions.scrollIntoView()}));
          nav.append((offset+1)+'–'+Math.min(offset+12,list.length)+tr22(" из "," of "," з ")+list.length);
          if(offset+12<list.length)nav.append(button(tr22("Далее ›","Next ›","Далі ›"),()=>{offset+=12;paint();actions.scrollIntoView()}));
        }
      }
      function draw(){
        const matches=db.map(evaluate).filter(Boolean);
        const ready=matches.filter(x=>!x.need).length;
        list=matches.filter(x=>availability.value==='all'||(availability.value==='ready')===!x.need);
        const score=x=>order.value==='size'?x.d.gb??Infinity:order.value==='cost'?x.cost??Infinity:order.value==='want'?-x.wants.length:0;
        list.sort((a,b)=>score(a)-score(b)||a.name.localeCompare(b.name,locale22()));
        random.disabled=!list.length;
        total.textContent=group.size<2?tr22("Выбери минимум двух участников","Select at least two players","Вибери щонайменше двох учасників"):!list.length&&loading?tr22("Ищу подходящие игры…","Finding games…","Шукаю ігри…"):tr22("Игроков · ","Players · ","Гравців · ")+group.size+tr22("　 Хватает копий · ","　 Enough copies · ","　 Копій вистачає · ")+ready+tr22("　 Нужно докупить · ","　 Extra copies needed · ","　 Треба докупити · ")+(matches.length-ready)+tr22("　 Показано · ","　 Showing · ","　 Показано · ")+list.length;
        if(!loading&&!list.length&&group.size>=2)total.textContent+=tr22("　 Измени фильтры.","　 Try other filters.","　 Зміни фільтри.");
        paint();
      }
      function update(){
        for(const [sid,btn] of buttons)btn.setAttribute('aria-pressed',String(group.has(sid)));
        offset=0;pick.replaceChildren();draw();
      }
      function choose(){
        const pool=list.length>1?list.filter(x=>x.id!==previous):list;
        if(!pool.length)return;
        const x=pool[Math.floor(Math.random()*pool.length)];previous=x.id;
        const c=card(x);c.classList.add('chosen');pick.replaceChildren(el('small','',tr22("Случайный выбор","Random pick","Випадковий вибір")),c);
      }
      async function read(){
        loading=true;update();
        const queue=db.filter(id=>!details.get(id)?.modes);
        let failures=0;
        for(let i=0;i<queue.length&&live();i+=30){
          progress.textContent=tr22("Проверяю игры · ","Checking games · ","Перевіряю ігри · ")+(db.length-queue.length+i)+tr22(" из "," of "," з ")+db.length;
          try{await lookup(queue.slice(i,i+30),true);failures=0}catch{if(++failures>=2)break}
          if(!live())return;
          if(!offset&&!pick.childElementCount)draw();if(i+30<queue.length)await new Promise(done=>setTimeout(done,450));
        }
        if(!live())return;
        loading=false;draw();
        const missing=db.filter(id=>!details.get(id)?.modes).length;
        progress.textContent=tr22("Проверено · ","Checked · ","Перевірено · ")+(db.length-missing)+tr22(" из "," of "," з ")+db.length;
        if(missing)progress.append(' ',button(tr22("Повторить","Retry","Повторити"),read));
      }
      read();
    }
    async function lookup(ids,play=false){
      const todo=ids.filter(id=>play?!details.get(id)?.modes:!details.has(id));if(!todo.length)return;
      const ctx=[...str(10,({ru:'russian',uk:'ukrainian',en:'english'})[locale22()]),...str(26,cc)];
      const res=await get('StoreBrowse/GetItems',[...todo.flatMap(id=>field(10,[8,...uint(id)])),...field(18,ctx),...field(26,play?[8,1,16,1,80,1,144,1,1]:[8,1,16,1,80,1])]);
      for(const raw of res[1]||[]){
        const a=fields(raw),id=Number(a[2]?.[0]),p=a[40]?fields(a[40][0]):{},assets=a[30]?fields(a[30][0]):{};
        const path=text(assets[1]?.[0]).replace('$'+'{FILENAME}',text(assets[4]?.[0])||'header.jpg');
        const cats=a[22]?fields(a[22][0]):{},date=Number(a[31]?fields(a[31][0])[1]?.[0]:0);
        details.set(id,{...details.get(id),...(play?gameInfo(a,cats):{}),bundle:!!p[2]?.[0]&&Number(p[2][0])>0,amount:p[5]?Number(p[5][0]):undefined,sale:Number(p[10]?.[0]||0),released:date>0&&date*1000<=Date.now()&&!a[34]?.[0],share:(cats[3]||[]).includes(62n),name:text(a[6]?.[0]),price:text(p[8]?.[0]),image:path.startsWith('steam/apps/')?'https://shared.fastly.steamstatic.com/store_item_assets/'+path:''});
      }
    }
    function button(label,fn){
      const b=el('button','',label);b.type='button';b.onclick=fn;
      if(label.startsWith('‹ '))b.replaceChildren(glyph('left',14),' '+label.slice(2));
      if(label.endsWith(' ›'))b.replaceChildren(label.slice(0,-2)+' ',glyph('right',14));
      return b;
    }
    const selected=new Set();
    let sort='votes',query='',discount=false,released=false,sharing=false,exclude=prefs.exclude,collapsed=false;
    function statistics(rev){
      const root=el('div','sfstats'),shadow=root.attachShadow({mode:'open'});
      pane.append(root);
      shadow.append(el('style','',`
        :host{display:block;font:14px/1.45 "Motiva Sans",Arial,sans-serif;color:#c5d3e0}
        *{box-sizing:border-box}h2,h3,p{padding:0;margin:0}h2{font-size:22px;font-weight:400;color:white}
        h3{font-size:16px;font-weight:500;color:#fff;margin-bottom:10px}
        .top,.tools,.row,.person,.game,.split{display:flex;align-items:center;gap:10px}
        .top,.tools{justify-content:space-between;flex-wrap:wrap;margin-bottom:12px}
        .summary,.bottom{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}
        .bottom{grid-template-columns:repeat(2,minmax(0,1fr))}
        .metric,section{background:var(--sf22-surface,#182c40);padding:16px;min-width:0}
        .metric{background:linear-gradient(112deg,var(--sf22-control,#203e59),var(--sf22-surface,#192f44));padding:12px 16px}
        .metric span{color:#9eb9ce;font-size:13px}.metric b{display:block;font-size:25px;color:white;font-weight:400}
        .metric:last-child b{font-size:20px;color:#bce68f}
        button,input,select{font:inherit;padding:7px 11px;border:0;color:#d7edff;background:var(--sf22-control,#30516b);border-radius:2px;max-width:100%}
        button,select{cursor:pointer}button:hover,button[aria-pressed=true]{color:white;background:var(--sf22-control,#41799d)}button:disabled{cursor:wait;opacity:.8}
        .metric button{padding:3px 8px;margin-top:3px;font-size:13px}
        input,select{background:var(--sf22-surface,#344251)}input::placeholder{color:#c1ccda}
        .scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;white-space:nowrap;text-align:right}
        th,td{font-weight:400;padding:9px 12px;border-bottom:1px solid #ffffff12}
        th{color:#92acc2;font-size:13px;padding-top:0}td{font-size:15px;color:#e8f0fa;font-variant-numeric:tabular-nums}
        th:first-child,td:first-child{text-align:left;padding-left:0}
        .person{background:transparent;padding:4px 7px 4px 0;font-size:15px}
        .avatar{width:32px;height:32px;display:grid;place-items:center;background:var(--sf22-control,#31536f);color:#c0eaff;border-radius:2px;overflow:hidden}
        img{width:100%;height:100%;object-fit:cover}.bar{height:5px;background:var(--sf22-surface,#0f2133);width:90px;border-radius:4px;overflow:hidden}.bar i{display:block;height:100%;background:var(--sf22-link,#66c0f4)}
        .split{justify-content:flex-end}.split span{width:60px}
        .num{padding:3px 7px;background:transparent;color:var(--sf22-link,#8bd4ff);font-size:15px}
        small,p{color:#9fb4c6;font-size:13px}p{margin-top:10px}
        .game{padding:9px 4px;justify-content:space-between;border-top:1px solid #ffffff12;color:#e1effb;text-decoration:none}
        .game:hover{background:var(--sf22-control,#25445d)}.game span{min-width:0;overflow-wrap:anywhere}.game small{display:block}.game em{font-style:normal;white-space:nowrap;color:var(--sf22-link,#8ed6ff);font-size:13px}
        .tools{justify-content:flex-start}.tools input{flex:1;min-width:130px}
        details{margin-top:10px;color:#a2bed3;font-size:13px}summary{cursor:pointer}
        @media(max-width:760px){.summary{grid-template-columns:1fr 1fr}.bottom{grid-template-columns:1fr}.metric,section{padding:10px}th,td{padding:6px}.bar{display:none}.metric b{font-size:20px}}
      `));
      const ids=data.members,valid=new Set(ids);
      const nick=s=>(data.people[s]?.n||tr22("Участник …","Member …","Учасник …")+s.slice(-4))+(s===me?tr22(" (ты)"," (you)"," (ти)"):'');
      const games=Object.entries(data.games).filter(([,g])=>!g.r&&g.type===1).map(([id,g])=>({id:+id,name:g.n||'App '+id,owners:g.o.filter(s=>valid.has(s)),date:g.date})).filter(g=>g.owners.length);
      const byId=new Map(games.map(g=>[g.id,g]));
      const copies=games.reduce((n,g)=>n+g.owners.length,0);
      const top=el('div','top'),summary=el('div','summary'),table=el('table'),members=el('section'),bottom=el('div','bottom'),recent=el('section'),popular=el('section'),explore=el('section');
      top.append(el('h2','',tr22("Моя семья","My family","Моя родина")),el('small','',tr22("Обновлено в ","Updated at ","Оновлено о ")+new Date(data.at).toLocaleTimeString(locale22(),{hour:'2-digit',minute:'2-digit'})));
      shadow.append(top,summary,members,bottom,explore);
      function metric(label,value){
        const card=el('div','metric');card.append(el('span','',label),el('b','',String(value)));summary.append(card);return card;
      }
      metric(tr22("Игр в семье","Family games","Ігор у родині"),games.length);metric(tr22("Всего копий","Total copies","Усього копій"),copies);metric(tr22("Игр с несколькими копиями","Games with multiple copies","Ігор з кількома копіями"),games.filter(g=>g.owners.length>1).length);
      const price=metric(tr22("Стоимость по ценам Steam","Value at Steam prices","Вартість за цінами Steam"),''),calc=button(tr22("Рассчитать","Calculate","Розрахувати"),estimate);
      price.append(calc);
      const live=()=>revision===rev&&root.isConnected&&(!dialog||dialog.open);
      async function estimate(){
        calc.disabled=true;
        const sums=new Map();let found=0;
        try{
          for(let i=0;i<games.length;i+=40){
            if(!live())return;
            const chunk=games.slice(i,i+40);
            calc.textContent=tr22("Проверяю ","Checking ","Перевіряю ")+Math.min(i+40,games.length)+tr22(" из "," of "," з ")+games.length;
            await lookup(chunk.map(g=>g.id));
            for(const g of chunk){
              const a=details.get(g.id);
              if(!a?.price||!Number.isSafeInteger(a.amount)||a.amount<0||a.bundle)continue;
              const currency=a.price.replace(/[\d.,\s]+/g,'');
              if(!currency)continue;
              const sum=sums.get(currency)||{n:0,sample:a.price};sum.n+=a.amount;sums.set(currency,sum);found++;
            }
            if(i+40<games.length)await new Promise(done=>setTimeout(done,450));
          }
        }catch{}finally{
          price.querySelector('b').textContent=found?[...sums.values()].map(x=>'≈ '+money(x.n,x.sample)).join(' + '):tr22("Нет цен","No prices","Немає цін");
          calc.textContent=tr22("Учтено ","Counted ","Враховано ")+found+tr22(" из "," of "," з ")+games.length+(found<games.length?tr22(" · повторить"," · retry"," · повторити"):'');
          calc.disabled=false;
        }
      }
      const scroll=el('div','scroll'),head=el('tr');
      for(const name of [tr22("Участник","Member","Учасник"),tr22("Игр","Games","Ігор"),tr22("Только у него","Unique","Лише в нього"),tr22("Дубликаты","Duplicates","Дублікати"),tr22("В желаемом","On wishlist","У бажаному"),tr22("Вклад","Contribution","Внесок")])head.append(el('th','',name));
      table.append(head);scroll.append(table);members.append(el('h3','',tr22("Библиотеки участников","Member libraries","Бібліотеки учасників")),scroll);
      let owner='',kind='all',offset=0;
      const filters=el('div','tools'),select=el('select'),type=el('select'),search=el('input'),items=el('div'),pages=el('div','tools'),explain=el('p');
      select.add(new Option(tr22("Вся семья","All members","Уся родина"),''));select.setAttribute('aria-label',tr22("Участник","Member","Учасник"));
      type.setAttribute('aria-label',tr22("Владение","Ownership","Володіння"));
      for(const [k,t] of [['all',tr22("Все игры","All games","Усі ігри")],['single',tr22("Один владелец","One owner","Один власник")],['multi',tr22("Несколько владельцев","Multiple owners","Кілька власників")]])type.add(new Option(t,k));
      search.type='search';search.placeholder=tr22("Поиск по библиотеке","Search library","Пошук у бібліотеці");
      filters.append(select,type,search);explore.append(el('h3','',tr22("Игры семьи","Family library","Ігри родини")),filters,explain,items,pages);
      function choose(s,k){
        select.value=s;type.value=k;search.value='';draw();
        explore.scrollIntoView({block:'start',behavior:'instant'});
      }
      for(const id of ids){
        select.add(new Option(nick(id),id));
        const mine=games.filter(g=>g.owners.includes(id)),single=mine.filter(g=>g.owners.length===1).length;
        const weight=100*mine.reduce((n,g)=>n+1/g.owners.length,0)/(games.length||1);
        const tr=el('tr'),person=button('',()=>choose(id,'all')),avatar=el('span','avatar',Array.from(nick(id))[0]),hash=data.people[id]?.a;
        if(/^[a-f0-9]{40}$/.test(hash)){const img=el('img');img.alt='';img.onerror=()=>avatar.textContent=Array.from(nick(id))[0];img.src='https://avatars.steamstatic.com/'+hash+'.jpg';avatar.replaceChildren(img)}
        person.className='person';person.append(avatar,nick(id));const name=el('td');name.append(person);tr.append(name);
        for(const [k,n] of [['all',mine.length],['single',single],['multi',mine.length-single]]){
          const cell=el('td'),link=button(String(n),()=>choose(id,k));link.className='num';link.title=nick(id)+' · '+type.querySelector('[value="'+k+'"]').textContent;cell.append(link);tr.append(cell);
        }
        const td=el('td'),split=el('div','split'),bar=el('div','bar'),fill=el('i');
        fill.style.width=weight+'%';bar.append(fill);split.append(bar,el('span','',weight.toLocaleString(locale22(),{maximumFractionDigits:1})+' %'));td.append(split);
        tr.append(el('td','',String(data.lists[id]?.length??'—')),td);table.append(tr);
      }
      members.append(el('p','',tr22("Нажми на число в столбце «Только у него», чтобы увидеть, какие игры остальные могут потерять при выходе участника.","Select a number under Unique to see which games others may lose if this member leaves.","Натисни число у стовпці «Лише в нього», щоб побачити, які ігри інші можуть втратити після виходу учасника.")));
      const help=el('details');help.append(el('summary','',tr22("Как считаются показатели","How these numbers work","Як розраховано показники")),el('p','',tr22("Учитываются видимые игры с семейным доступом и известным владельцем. «Дубликаты» — игры участника, купленные ещё кем-то. Вклад каждой игры делится поровну между владельцами. Прочерк означает недоступный список. Стоимость учитывает по одной копии каждой игры с известной ценой в твоём регионе, включая текущие скидки. Реальные расходы семьи могут отличаться.","Includes visible shareable games with known owners. Duplicates have multiple owners. Each game counts equally toward its owners’ contributions. A dash marks an unavailable list. Value counts one copy per game with a known local price including current discounts. Actual spending may differ.","Враховано видимі ігри із сімейним доступом і відомим власником. Дублікати мають кількох власників. Внесок гри ділиться порівну між власниками. Риска означає недоступний список. Вартість враховує одну копію кожної гри з відомою місцевою ціною та поточними знижками. Реальні витрати можуть відрізнятися.")));members.append(help);
      function gameRow(g,value){
        const link=el('a','game'),label=el('span','',g.name);
        label.append(el('small','',g.owners.map(nick).join(', ')));link.href='/app/'+g.id+'/';link.append(label,el('em','',value));return link;
      }
      function draw(){
        owner=select.value;kind=type.value;offset=0;
        const list=games.filter(g=>(!owner||g.owners.includes(owner))&&(kind==='all'||(kind==='single')===(g.owners.length===1))&&g.name.toLowerCase().includes(search.value.trim().toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name,locale22()));
        explain.textContent=owner&&kind==='single'?tr22("Единственный владелец — ","Sole owner — ","Єдиний власник — ")+nick(owner)+tr22(". В группе могут потерять доступ к играм из этого списка.",". Others may lose access to these games.",". Інші можуть втратити доступ до цих ігор."):tr22("Найдено игр — ","Games found — ","Знайдено ігор — ")+list.length;
        function render(){
          items.replaceChildren();pages.replaceChildren();
          for(const g of list.slice(offset,offset+20))items.append(gameRow(g,tr22("Копий · ","Copies · ","Копій · ")+g.owners.length));
          if(!list.length)items.append(el('p','',tr22("Игры не найдены.","No games found.","Ігор не знайдено.")));
          if(offset)pages.append(button(tr22("‹ Назад","‹ Back","‹ Назад"),()=>{offset-=20;render()}));
          if(list.length>20)pages.append((offset+1)+'–'+Math.min(offset+20,list.length)+tr22(" из "," of "," з ")+list.length);
          if(offset+20<list.length)pages.append(button(tr22("Далее ›","Next ›","Далі ›"),()=>{offset+=20;render()}));
        }render();
      }
      select.onchange=type.onchange=search.oninput=draw;draw();
      bottom.append(recent,popular);
      recent.append(el('h3','',tr22("Недавние пополнения","Recently added","Нещодавні поповнення")));
      const dated=games.filter(g=>g.date>0&&g.date<=Date.now()/1000).sort((a,b)=>b.date-a.date).slice(0,5);
      for(const g of dated)recent.append(gameRow(g,new Date(g.date*1000).toLocaleDateString(locale22())));
      recent.append(el('p','',dated.length?tr22("По дате получения из Steam. Игра могла появиться в семье позже.","Steam acquisition date. Games may have joined the family later.","За датою отримання в Steam. Гра могла з’явитися в родині пізніше."):tr22("Steam не передал даты получения игр.","Steam did not provide acquisition dates.","Steam не надав дати отримання ігор.")));
      popular.append(el('h3','',tr22("По времени игры","By playtime","За часом гри")));
      const status=el('p','',tr22("Загружаю сводку Steam…","Loading Steam summary…","Завантажую дані Steam…"));popular.append(status);
      async function activity(){
        try{
          const report=await get('FamilyGroups/GetPlaytimeSummary',[9,...fixed(data.gid)]);
          if(!live())return;
          const totals=new Map();
          for(const entry of report[1]||[]){
            const v=fields(entry),id=Number(v[2]?.[0]),seconds=Number(v[5]?.[0]);
            if(seconds>0&&byId.has(id)&&valid.has(String(v[1]?.[0])))totals.set(id,(totals.get(id)||0)+seconds);
          }
          if(!totals.size)throw Error();
          status.remove();
          for(const [id,seconds] of [...totals].sort((a,b)=>b[1]-a[1]).slice(0,5))popular.append(gameRow(byId.get(id),seconds<3600?Math.ceil(seconds/60)+tr22(" мин"," min"," хв"):(seconds/3600).toLocaleString(locale22(),{maximumFractionDigits:1})+tr22(" ч"," h"," год")));
          popular.append(el('p','',tr22("Сумма по доступным записям Steam. Под игрой указаны владельцы.","Sum of available Steam records. Owners are listed under each game.","Сума за доступними записами Steam. Під грою вказано власників.")));
        }catch{
          status.textContent=tr22("Steam не вернул сводку времени. Показаны игры с наибольшим числом владельцев.","Playtime unavailable. Showing games with the most owners.","Steam не надав час гри. Показано ігри з найбільшою кількістю власників.");
          for(const g of games.filter(g=>g.owners.length>1).sort((a,b)=>b.owners.length-a.owners.length).slice(0,5))popular.append(gameRow(g,tr22("Копий · ","Copies · ","Копій · ")+g.owners.length));
        }
      }
      activity();
    }
    function familyView(rev){
      const ids=Object.keys(data.wants).map(Number),votes=id=>data.wants[id].length;
      const tools=el('details'),stats=el('summary'),filters=el('div','filters18'),rows=el('div'),status=el('small');
      tools.open=!collapsed;tools.ontoggle=()=>collapsed=!tools.open;
      const change=()=>{page=0;draw()};
      const search=el('input');search.type='search';search.placeholder=tr22("Название игры","Game title","Назва гри");search.value=query;search.oninput=()=>{query=search.value;change()};
      const order=el('select');
      for(const [k,t] of Object.entries({votes:tr22("По числу желающих","Most wanted","За кількістю охочих"),sale:tr22("По скидке","Biggest discount","За знижкою"),price:tr22("Сначала дешевле","Lowest price","Спершу дешевші"),share:tr22("Цена на человека","Cost per person","Ціна на людину")}))order.add(new Option(t,k));
      order.value=sort;order.onchange=()=>{sort=order.value;change()};
      filters.append(search,order);
      function check(t,value,fn){
        const l=el('label'),c=el('input');c.type='checkbox';c.checked=value;c.onchange=()=>{fn(c.checked);change()};l.append(c,' '+t);filters.append(l);
      }
      check(tr22("Со скидкой","On sale","Зі знижкою"),discount,x=>discount=x);check(tr22("Уже вышли","Released","Уже вийшли"),released,x=>released=x);
      check(tr22("Семейный доступ","Family Sharing","Сімейний доступ"),sharing,x=>sharing=x);check(tr22("Скрыть купленные семьёй","Hide games owned by family","Приховати придбані родиною"),exclude,x=>exclude=x);
      const people=el('div','filters18');
      people.append(tr22("Хотят все выбранные","Wanted by all selected","Хочуть усі вибрані"));
      for(const sid of Object.keys(data.lists)){
        const b=button(data.people[sid]?.n||(sid===me?tr22("Ты","You","Ти"):'…'+sid.slice(-4)),()=>{
          if(selected.has(sid))selected.delete(sid);else selected.add(sid);
          b.setAttribute('aria-pressed',String(selected.has(sid)));change();
        });
        b.setAttribute('aria-pressed',String(selected.has(sid)));people.append(b);
      }
      tools.append(stats,people,filters);
      pane.append(tools,status,rows);
      const info=id=>details.get(id)||{};
      function draw(){
        if(rev!==revision)return;
        stats.textContent=tr22("Фильтры · Всего игр: ","Filters · Total games: ","Фільтри · Усього ігор: ")+ids.length+tr22(" · Общих: "," · Shared interests: "," · Спільних: ")+ids.filter(id=>votes(id)>1).length+tr22(" · Со скидкой: "," · On sale: "," · Зі знижкою: ")+ids.filter(id=>info(id).sale>0).length;
        const list=ids.filter(id=>{
          const a=info(id),g=data.games[id];
          return (mode!==4||votes(id)>1)&&[...selected].every(s=>data.wants[id].includes(s))&&(!discount||a.sale>0)&&(!released||a.released)&&(!sharing||(!g?.r&&(g?.o.length||a.share)))&&(!exclude||!g?.o.length)&&(a.name||g?.n||String(id)).toLowerCase().includes(query.trim().toLowerCase());
        });
        const score=id=>sort==='votes'?-votes(id):sort==='sale'?-(info(id).sale||0):(info(id).amount??Infinity)/(sort==='share'?votes(id):1);
        list.sort((a,b)=>score(a)-score(b)||votes(b)-votes(a)||a-b);
        page=Math.min(page,Math.max(0,Math.ceil(list.length/step)-1));
        rows.replaceChildren();
        if(!list.length){rows.textContent=tr22("Нет подходящих игр","No matching games","Немає відповідних ігор");return}
        if(page)rows.append(button(tr22("‹ Назад","‹ Back","‹ Назад"),()=>{page--;draw()}));
        rows.append('  '+(page*step+1)+'–'+Math.min(list.length,(page+1)*step)+tr22(" из "," of "," з ")+list.length+'  ');
        if(list.length>(page+1)*step)rows.append(button(tr22("Далее ›","Next ›","Далі ›"),()=>{page++;draw()}));
        for(const id of list.slice(page*step,page*step+step)){
          const a=el('a'),img=el('img'),d=info(id),title=el('div','',d.name||data.games[id]?.n||'Steam · '+id);
          a.href='/app/'+id+'/';img.alt='';img.loading='lazy';img.onerror=()=>img.remove();img.src=d.image||'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+id+'/header.jpg';
          title.append(badge(id,'sfline'),el('small','',data.wants[id].map(s=>data.people[s]?.n||(s===me?tr22("Ты","You","Ти"):'…'+s.slice(-4))).join(', ')));
          title.className='sfinfo';
          const price=el('strong','',d.price||'');
          if(d.sale)price.prepend(el('span','sfdiscount','−'+d.sale+'%'));
          if(d.price&&d.amount>0&&votes(id)>1&&d.share&&!data.games[id]?.r)price.append(el('div','',money(d.amount/votes(id),d.price)+tr22(" / чел."," / person"," / особу")));
          a.append(img,title,price);
          const result=el('div'),compare=button(tr22("Сравнить предложения","Compare offers","Порівняти пропозиції"),async()=>{
            compare.disabled=true;result.textContent=tr22("Проверяю предложения Steam…","Checking Steam offers…","Перевіряю пропозиції Steam…");
            try{
              const r=await fetch27('/app/'+id+'/',{credentials:'same-origin'},12000);
              if(!r.ok||!new URL(r.url).pathname.startsWith('/app/'+id+'/'))throw Error();
              const html=await r.text();
              const doc=new DOMParser().parseFromString(html.replace(/<(img|iframe|source|video|audio|link|object|embed)\b[^>]*>/gi,''),'text/html');
              const sets=prefs.bundles?offers(doc,id):[],cat=catalog27(doc,id),packs=prefs.editions?cat.editions:[];
              result.textContent=sets.length||packs.length?'':tr22("На странице игры не найдены комплекты с разбивкой цены.","No bundles with itemised prices found.","На сторінці гри немає комплектів з розбивкою ціни.");
              const lic=await personalData();await collect263(data,me,[cat.parent,...packs.flatMap(x=>x.ids),...sets.flatMap(({o})=>o.items.flatMap(x=>x.ids))]);for(const pack of packs)result.append(edition27(cat,pack,data,me,lic));for(const {node,o} of sets)result.append(comparison(personalize(node,o,lic),data,me,id,d.price&&d.amount>0?{n:d.amount,text:d.price}:null));
            }catch{result.textContent=tr22("Не удалось проверить предложения. Открой страницу игры.","Could not check offers. Open the game page.","Не вдалося перевірити пропозиції. Відкрий сторінку гри.")}
            finally{compare.disabled=false}
          });
          const card=el('div','sfcard');compare.className='sfcompare';
          card.append(a);if(prefs.bundles||prefs.editions)card.append(compare);rows.append(card,result);
        }
      }
      async function fill(){
        let failed=0;
        ids.sort((a,b)=>votes(b)-votes(a));
        for(let i=0;i<ids.length&&revision===rev;i+=40){
          const batch=ids.slice(i,i+40).filter(id=>!details.has(id));
          if(!batch.length)continue;
          status.textContent=tr22("Загружаю цены · ","Loading prices · ","Завантажую ціни · ")+i+tr22(" из "," of "," з ")+ids.length;
          try{await lookup(batch)}catch{if(++failed>=2)break}
          if(!i)draw();
          if(i+40<ids.length)await new Promise(r=>setTimeout(r,350));
        }
        const unknown=ids.filter(id=>!info(id).name).length;
        status.textContent=[missing?tr22("Недоступно списков — ","Unavailable wishlists — ","Недоступних списків — ")+missing:'',unknown?tr22("Нет данных магазина для ","Missing store data for ","Немає даних крамниці для ")+unknown+tr22(" игр"," games"," ігор"):'',tr22("Цена на человека — ориентир для одной копии по очереди.","Cost per person assumes taking turns with one copy.","Ціна на людину орієнтовна для гри по черзі з однією копією.")].filter(Boolean).join(' · ');
        draw();
      }
      draw();fill();
    }
    const lib={owners:new Set(),all:false,min:1,q:'',offset:0};
    function library26(){
      const t=tr22,root=el('div','sflib26'),ui=root.attachShadow({mode:'open'});
      pane.append(root);
      ui.append(el('style','',`
        :host{display:block;color:#e0eaf1;font:14px/1.4 "Motiva Sans",Arial,sans-serif;text-align:left;container-type:inline-size}
        *{box-sizing:border-box}
        section,article{background:var(--sf22-surface,#192d40)}
        section{padding:16px;display:grid;gap:12px}
        header,nav,article,footer,.line,button{display:flex;gap:8px;align-items:center}
        nav,footer,.line{flex-wrap:wrap}
        header,footer{justify-content:space-between}
        header strong{font-size:21px;font-weight:500}
        small,footer,.line{font-size:13px;color:#acc3d5}
        button,input,select,.jump{font:inherit;color:#e4eef5;background:var(--sf22-control,#29445b);border:0;padding:0 12px;min-height:34px;border-radius:2px;cursor:pointer}
        input,select{background:var(--sf22-base,#101e2c);min-width:0;max-width:100%}
        input{flex:1 1 180px;cursor:text}input::placeholder{color:#a3bacd}
        button:hover,.jump:hover{filter:brightness(1.25)}
        button[aria-pressed=true]{color:var(--sf22-link,#84d2ff);box-shadow:inset 0 -2px currentColor}
        button img{width:22px;height:22px;border-radius:2px}
        footer{margin:12px 0}article{padding:8px;margin:0 0 5px;gap:14px}
        article:hover{background:var(--sf22-control,#29445b)}
        a{color:inherit;text-decoration:none}a:hover{color:var(--sf22-link,#83ceff)}
        article img{display:block;width:148px;aspect-ratio:460/215;object-fit:cover}
        article div{flex:1;min-width:0;overflow-wrap:anywhere}
        .title{display:block;font-size:17px;margin-bottom:5px}
        .jump{display:grid;align-items:center;font-size:13px}
        article small{margin-inline-end:6px;color:var(--sf22-link,#8bd2ff)}
        @container(max-width:640px){article{flex-wrap:wrap;gap:7px}article div{flex-basis:65%}article img{display:none}.title{font-size:15px}.jump{margin-left:auto}}
      `));
      const members=data.members,valid=new Set(members),nick=s=>data.people[s]?.n||'…'+s.slice(-4);
      for(const s of lib.owners)if(!valid.has(s))lib.owners.delete(s);
      const games=Object.entries(data.games).filter(([,g])=>g.type===1&&!g.r)
        .map(([id,g])=>({id,name:g.n||'App '+id,owners:[...new Set(g.o.filter(s=>valid.has(s)))]}))
        .filter(g=>g.owners.length).sort((a,b)=>a.name.localeCompare(b.name,locale22()));
      const box=el('section'),head=el('header'),people=el('nav'),filters=el('nav'),foot=el('footer'),results=el('main');
      ui.append(box,foot,results);box.append(head,people,filters);
      const reset=button(t('Сбросить','Reset','Скинути'),()=>{lib.owners.clear();lib.q=q.value='';lib.all=false;lib.min=1;draw()});
      head.append(el('strong','',t('Библиотека семьи','Family library','Бібліотека родини')),reset);
      people.append(el('small','',t('Владельцы','Owners','Власники')));
      const chips=new Map();
      for(const s of members){
        const b=button(nick(s)+(s===me?t(' (ты)',' (you)',' (ти)'):''),()=>{if(!lib.owners.delete(s))lib.owners.add(s);draw()});
        const hash=data.people[s]?.a;
        if(/^[a-f0-9]{40}$/.test(hash)){const img=el('img');img.alt='';img.onerror=()=>img.remove();img.src='https://avatars.steamstatic.com/'+hash+'.jpg';b.prepend(img)}
        chips.set(s,b);people.append(b);
      }
      const rule=el('select'),copies=el('select'),q=el('input');
      rule.setAttribute('aria-label',t('Совпадение','Match owners','Збіг'));
      rule.add(new Option(t('Хотя бы у одного','Any selected owner','Хоча б в одного'),'any'));
      rule.add(new Option(t('У каждого выбранного','All selected owners','У кожного вибраного'),'all'));
      copies.setAttribute('aria-label',t('Копии в семье','Family copies','Копії в родині'));
      copies.add(new Option(t('Любое число копий','Any number of copies','Будь-яка кількість копій'),'1'));
      for(let i=2;i<=members.length;i++)copies.add(new Option(i+t('+ копий в семье','+ family copies','+ копій у родині'),String(i)));
      q.type='search';q.placeholder=t('Поиск по названию','Find a game','Пошук за назвою');q.setAttribute('aria-label',q.placeholder);q.value=lib.q;
      filters.append(rule,copies,q);
      rule.onchange=()=>{lib.all=rule.value==='all';draw()};copies.onchange=()=>{lib.min=+copies.value;draw()};q.oninput=()=>{lib.q=q.value;draw()};
      function draw(offset=0){
        chips.forEach((b,s)=>b.setAttribute('aria-pressed',String(lib.owners.has(s))));
        rule.hidden=lib.owners.size<2;rule.value=lib.all?'all':'any';copies.value=String(lib.min);
        const pick=[...lib.owners],needle=lib.q.trim().toLowerCase();
        const rows=games.filter(g=>g.owners.length>=lib.min&&g.name.toLowerCase().includes(needle)&&(!pick.length||pick[lib.all?'every':'some'](s=>g.owners.includes(s))));
        lib.offset=offset<rows.length?offset:0;
        const pager=el('nav'),go=n=>{draw(lib.offset+n);box.scrollIntoView({block:'start'})};
        if(lib.offset)pager.append(button(t('‹ Назад','‹ Back','‹ Назад'),()=>go(-20)));
        if(lib.offset+20<rows.length)pager.append(button(t('Далее ›','Next ›','Далі ›'),()=>go(20)));
        foot.replaceChildren(el('span','',t('Доступно семье','Shareable games','Доступно родині')+' · '+games.length+'　'+t('Найдено','Matches','Знайдено')+' · '+rows.length),pager);
        if(rows.length>20)pager.prepend(el('span','',(lib.offset+1)+'–'+Math.min(rows.length,lib.offset+20)));
        results.replaceChildren();
        if(!rows.length)results.append(el('p','',t('Нет подходящих игр','No matching games','Немає відповідних ігор')));
        for(const g of rows.slice(lib.offset,lib.offset+20)){
          const row=el('article'),cover=el('a'),img=el('img'),info=el('div'),title=el('a','title',g.name),line=el('div','line');
          cover.href=title.href='/app/'+g.id+'/';cover.tabIndex=-1;
          img.alt='';img.loading='lazy';img.onerror=()=>cover.remove();img.src='https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+g.id+'/header.jpg';cover.append(img);
          for(const s of g.owners){const a=el('a','',nick(s));a.href='https://steamcommunity.com/profiles/'+s;a.target=prefs.profilePopup?'_blank':'_self';a.rel='noopener';line.append(a)}
          info.append(title,line);row.append(cover,info,el('small','',t('Копий','Copies','Копій')+' · '+g.owners.length));
          if(client26){const jump=el('a','jump',t('В библиотеку','View in Library','До бібліотеки'));jump.href='steam://open/library/details/'+g.id;row.append(jump)}
          results.append(row);
        }
      }
      draw(lib.offset);
    }
    let native;
    async function display(){
      const rev=++revision;hide();if(dialog)dialog.sfContent.scrollTop=0;
      native?.classList.remove('sf17hidden');
      pane.replaceChildren();pane.hidden=true;bar.replaceChildren(el('b','',tr22("СЕМЬЯ STEAM","STEAM FAMILY","РОДИНА STEAM")));
      const list=data.lists[target()];
      if(list&&!dialog){
        const count=list.filter(shared).length;
        [tr22("Все игры","All games","Усі ігри"),tr22("Скрыть доступные","Hide shared","Приховати доступні"),tr22("Только доступные","Shared only","Лише доступні")].forEach((t,i)=>{
          const b=button(t,()=>{mode=i;page=0;display()});b.setAttribute('aria-pressed',String(mode===i));bar.append(b);
        });
        bar.append(el('small','',tr22("В семье доступно ","Shared games ","У родині доступно ")+count+tr22(" из "," of "," з ")+list.length));
      }
      const reloadBtn=button('',()=>reload(true));reloadBtn.className='sfrefresh';
      reloadBtn.title=tr22('Обновить','Refresh','Оновити');reloadBtn.setAttribute('aria-label',reloadBtn.title);
      reloadBtn.append(glyph('refresh',17));bar.append(reloadBtn,gear22());
      if(!list&&!dialog){const all=button(tr22("Все игры","All games","Усі ігри"),()=>{mode=0;display()});all.setAttribute('aria-pressed',String(mode===0));bar.append(all)}
      for(const [i,t] of [[3,tr22("Желаемое семьи","Family wishlist","Бажане родини")],[4,tr22("Общие интересы","Shared interests","Спільні інтереси")],[7,tr22("Библиотека","Library","Бібліотека")],[5,tr22("Моя семья","My family","Моя родина")],[6,tr22("Во что поиграть","Play together","У що пограти")]]){
        const b=button(t,()=>{mode=i;page=0;display()});b.setAttribute('aria-pressed',String(mode===i));bar.append(b);
      }
      if(!mode||(!list&&mode<3))return;
      native=dialog?null:pane.nextElementSibling;
      if(native&&(native.matches('#wishlist_ctn')||native.parentElement?.querySelector('h2')&&!native.matches('footer,#footer,script,style')))native.classList.add('sf17hidden');
      pane.hidden=false;
      if(mode===6)return together(rev);
      if(mode===7)return library26();
      if(mode===5)return statistics(rev);
      if(mode>=3)return familyView(rev);
      const all=list.filter(id=>shared(id)===(mode===2)),slice=all.slice(page*step,page*step+step);
      if(!all.length){pane.textContent=tr22("Нет подходящих игр","No matching games","Немає відповідних ігор");return}
      if(page)pane.append(button(tr22("‹ Назад","‹ Back","‹ Назад"),()=>{page--;display()}));
      pane.append('  '+(page*step+1)+'–'+(page*step+slice.length)+tr22(" из "," of "," з ")+all.length+'  ');
      if((page+1)*step<all.length)pane.append(button(tr22("Далее ›","Next ›","Далі ›"),()=>{page++;display()}));
      const rows=[];
      for(const id of slice){
        const a=el('a'),img=el('img'),info=el('div'),title=el('div','',data.games[id]?.n||'Steam · '+id),price=el('strong');
        a.href='/app/'+id+'/';img.alt='';img.loading='lazy';img.onerror=()=>img.remove();
        info.append(title);const b=badge(id,'sfline');if(b)info.append(b);
        a.append(img,info,price);pane.append(a);
        rows.push(()=>{const d=details.get(id);if(d?.name)title.textContent=d.name;price.textContent=d?.price||'';img.src=d?.image||'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+id+'/header.jpg'});
      }
      try{await lookup(slice)}catch{if(rev===revision)pane.append(tr22("Steam не вернул часть названий и цен.","Some names and prices are unavailable.","Steam не надав деякі назви й ціни."))}
      if(rev===revision)rows.forEach(fn=>fn());
    }
    async function reload(force){
      if(busy)return;busy=true;
      if(force&&me)forget27(me);
      try{
        if(wish){revision++;place();bar.setAttribute('aria-busy','true');bar.textContent=tr22("Семья Steam · Загружаю библиотеку и списки желаемого…","Steam Family · Loading library and wishlists…","Родина Steam · Завантажую бібліотеку та списки бажаного…")}
        let d;
        if(!force)try{const saved=JSON.parse(sessionStorage.getItem(key));if(saved&&Date.now()-saved.at<(saved.failed.length?120000:600000))d=saved}catch{}
        if(!d){if(force)forget27(me);d=await load(force);try{sessionStorage.setItem(key,JSON.stringify(d))}catch{}}
        data=d;missing=d.failed.length;
        for(const rec of seen.values())rec.b.remove();
        seen.clear();details.clear();page=0;
        if(bundlePage){if(prefs.bundles)mountOffers(d,me);return}
        if(wish){selected.clear();display();}
        scan();
      }catch(e){
        if(wish)bar.replaceChildren(tr22("Семья Steam · ","Steam Family · ","Родина Steam · ")+e.message,button(tr22("Повторить","Retry","Повторити"),()=>reload(true)));
        else console.warn('[Steam Family]',e.message);
      }finally{busy=false;bar.removeAttribute('aria-busy')}
    }
    async function start(){
      document.head.append(el('style','',css+'\n#sf17pane[hidden]{display:none!important}'));
      bar=el('div');bar.id='sf17bar';bar.setAttribute('aria-live','polite');bar.setAttribute('aria-busy','true');pane=el('div');pane.id='sf17pane';pane.hidden=true;
      if(wish){bar.textContent=tr22("Семья Steam · Проверяю вход…","Steam Family · Checking sign-in…","Родина Steam · Перевіряю вхід…");place()}
      if(wish&&!dialog){
        const watch=new MutationObserver(()=>{if(!bar.isConnected||bar.parentNode===document.body)place()});
        watch.observe(document.body,{childList:true,subtree:true});
        setTimeout(()=>watch.disconnect(),12000);
      }
      for(let i=0;i<(wish?2:15);i++){
        const user=identity();me=String(user.steamid||ssr().UserConfig?.steamid||window.g_steamID||'');cc=user.country_code||ssr().Config?.COUNTRY;
        if(/^\d{17}$/.test(me))break;
        await new Promise(r=>setTimeout(r,wish?60:350));
      }
      if(!/^\d{17}$/.test(me)&&wish){
        try{
          const r=await fetch27('/search/',{credentials:'same-origin'},7000);
          const tag=(await r.text()).match(/<div[^>]*id="application_config"[^>]*>/i)?.[0];
          const u=JSON.parse(new DOMParser().parseFromString(tag||'','text/html').querySelector('#application_config')?.getAttribute('data-userinfo')||'{}');
          me=String(u.steamid);cc=u.country_code||cc;
        }catch{}
      }
      if(!/^\d{17}$/.test(me)){
        bar.removeAttribute('aria-busy');if(wish)bar.replaceChildren(tr22("Семья Steam · Проверь вход в магазин.","Steam Family · Sign in to the store.","Родина Steam · Увійди в крамницю."),button(tr22("Обновить страницу","Reload page","Оновити сторінку"),()=>location.reload()));
        return;
      }
      key='sf190.'+me;
      if(dialog){
        dialog.sfSelect=tab=>{mode=tab;page=0;if(data)display()};
        dialog.addEventListener('close',()=>{revision++;hide()});
        await reload(false);return
      }
      let route=location.pathname;
      setInterval(()=>{
        const nextMarker=marker26();
        const changed=route!==location.pathname||!!nextMarker&&nextMarker!==marker;
        marker=nextMarker;
        if(changed){
          route=location.pathname;wish=/^\/wishlist(?:\/|$)/.test(route);
          native?.classList.remove('sf17hidden');native=null;bar.remove();pane.remove();mode=wish&&marker?+prefs.startTab:0;page=0;revision++;
          if(wish){place();if(data)display();else reload(false)}
        }
        if(wish&&(!bar.isConnected||bar.parentNode===document.body||!bar.getClientRects().length))place();
      },1200);
      new MutationObserver(events=>{
        if(events.some(e=>e.type==='attributes'||[...e.addedNodes,...e.removedNodes].some(n=>n.nodeType===1&&(n.matches(selector+',.sf17badge,#sf17bar,h2')||n.querySelector(selector+',h2')))))schedule();
      }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['href','data-appid','data-ds-appid']});
      addEventListener('scroll',hide,true);addEventListener('load',e=>{if(e.target.tagName==='IMG')schedule()},true);addEventListener('resize',schedule);
      await reload(false);
    }
    const boot=()=>start().catch(e=>{if(wish&&bar){bar.removeAttribute('aria-busy');bar.textContent=tr22("Семья Steam · ","Steam Family · ","Родина Steam · ")+e.message;place()}});
    if(wish&&!dialog&&document.readyState==='loading'){
      let began=false;
      const begin=()=>{if(began||!document.body)return;began=true;observer.disconnect();boot()};
      const observer=new MutationObserver(()=>{if(document.querySelector('#StoreTemplate h2,#wishlist_ctn'))begin()});
      observer.observe(document,{subtree:true,childList:true});
      document.addEventListener('DOMContentLoaded',begin,{once:true});
    }else if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
  }
  if(!app){if(bundlePage?prefs.bundles:prefs.badges||/^\/wishlist/.test(location.pathname))lists();return}
  let familyDialog;
  function openFamily(tab=3){
    if(!familyDialog){
      familyDialog=el('dialog');
      frame(familyDialog);document.body.append(familyDialog);
      familyDialog.sfShow();lists(familyDialog,tab);
    }else {
      familyDialog.sfShow();
      familyDialog.sfSelect?.(tab);
    }
  }
  function app22(){
  const box=el('div');box.id='sfo_box';
  const root=box.attachShadow({mode:'open'});
  const style=el('style','',`
    :host{display:block;clear:both;margin:0 0 18px;line-height:normal}
    section{font:14px/1.45 "Motiva Sans",Arial,sans-serif;color:#e6f2ff;border-radius:4px;background:linear-gradient(110deg,var(--sf22-surface,#1a354a),var(--sf22-surface,#152435) 76%);border-left:3px solid var(--sf22-link,#66c0f4);padding:12px 16px;box-shadow:0 2px 5px #0002}
    .row,a,.state{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    section{container-type:inline-size}
    header{display:grid;align-items:center;grid-template-columns:1fr minmax(354px,390px) auto;gap:14px;color:var(--sf22-link,#83d5ff);font-weight:700;letter-spacing:1.1px;font-size:13px;margin-bottom:12px}
    .actions,.tools{display:grid;gap:6px;grid-template-columns:repeat(3,minmax(0,1fr))}
    .tools{grid-template-columns:repeat(2,32px);padding-left:14px;border-left:1px solid #aacde42e}
    button{box-sizing:border-box;display:grid;place-items:center;min-width:0;min-height:32px;padding:4px 5px;background:var(--sf22-control,#25445b);border:0;border-radius:3px;color:#e1f1ff;font:500 13px/16px 'Motiva Sans',Arial,sans-serif;cursor:pointer;overflow-wrap:anywhere}
    .tools button{height:32px;padding:0;background:#ffffff0c;color:var(--sf22-link,#a3dcff)}
    button:hover:not(:disabled),a:hover{background:var(--sf22-control,#356687);color:white;filter:brightness(1.2)}
    button:active:not(:disabled){filter:brightness(.92)}
    button:focus-visible{outline:2px solid var(--sf22-link,#83d5ff);outline-offset:2px}
    button:disabled{opacity:.6;cursor:wait}
    @container(max-width:600px){
      header{grid-template-columns:1fr auto;gap:8px}
      .tools{grid-area:1/2;border:0;padding:0}
      .actions{grid-area:2/1/3/-1}
    }
    @container(max-width:350px){.actions{grid-template-columns:1fr}}
    .state{margin:6px 0 10px;font-weight:600}.state:before{content:"";border-radius:50%;width:8px;height:8px;background:currentColor}
    .ok{color:#a5de75}.off{color:#ffab98}.unknown{color:#f1cc88}
    .row{border-top:1px solid #87bad321;padding:10px 0 1px;margin-top:9px}
    .label{min-width:135px;color:#c3d8e7;font-size:13px}.people{display:flex;flex-wrap:wrap;gap:6px;flex:1 1 190px}
    a{border-radius:3px;background:var(--sf22-control,#25445b);color:#d7efff;text-decoration:none;padding:3px 9px 3px 3px;max-width:100%;box-sizing:border-box;flex-wrap:nowrap}
    img,i{height:26px;width:26px;border-radius:3px;flex:none}i{display:grid;place-items:center;background:var(--sf22-surface,#142937);font-style:normal;color:var(--sf22-link,#93d4ff)}
    span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:175px}
    .note{font-size:13px;color:#aec3d4;margin-top:6px}.count{color:#fff;font-weight:600}
  `);
  const panel=el('section'),head=el('header','',tr22("СЕМЬЯ STEAM","STEAM FAMILY","РОДИНА STEAM")),btn=el('button'),body=el('div');
  btn.type='button';body.setAttribute('aria-live','polite');const familyButton=el('button','',tr22("Желаемое семьи","Family wishlist","Бажане родини"));familyButton.type='button';familyButton.onclick=()=>openFamily(3);const statsBtn=el('button','',tr22("Моя семья","My family","Моя родина"));statsBtn.type='button';statsBtn.onclick=()=>openFamily(5);const playBtn=el('button','',tr22("Во что поиграть","Play together","У що пограти"));playBtn.type='button';playBtn.onclick=()=>openFamily(6); 
  const actions=el('div','actions'),tools=el('div','tools'),gear=gear22();
  gear.removeAttribute('style');
  btn.title=tr22('Обновить','Refresh','Оновити');btn.setAttribute('aria-label',btn.title);
  btn.append(glyph('refresh',17));
  actions.append(familyButton,statsBtn,playBtn);tools.append(btn,gear);
  head.append(actions,tools);panel.append(head,body);root.append(style,panel);
  function show(msg){body.replaceChildren(el('div','note',msg))}
  function mount(){
    const anchor=document.querySelector('#game_area_purchase,.game_area_purchase_game_wrapper,.game_area_purchase_game');
    if(anchor)anchor.before(box);else {box.style.cssText='position:fixed;top:70px;right:15px;max-width:440px;z-index:2147483647';document.body.append(box)}
    head.firstChild.textContent=tr22('СЕМЬЯ STEAM','STEAM FAMILY','РОДИНА STEAM');btn.onclick=refresh;refresh();
  }
  async function refresh(){
    if(btn.disabled)return;
    if(body.childNodes.length){try{sessionStorage.removeItem('sf190.'+identity().steamid)}catch{};forget27(viewer27())}
    btn.disabled=true;
    licenses=undefined;checked261.clear();jobs263.clear();
    try{if(prefs.dlc)prepareDlc()}catch{}
    try{await run()}catch(e){show(tr22("Ошибка Steam · ","Steam error · ","Помилка Steam · ")+e.message)}finally{
      if(dlcRoot&&!dlcData)dlcRoot.lastChild.replaceChildren();
      btn.disabled=false
    }
  }
  async function support(){
    try{
      const saved=recall27('appdetails.'+app);
      if(typeof saved==='boolean')return saved;
      const r=await fetch27('/api/appdetails?appids='+app+'&filters=categories',{cache:'no-store'},6000);
      const cats=(await r.json())[app]?.data?.categories;
      const shared=!!cats?.some(c=>Number(c.id)===62);
      if(Array.isArray(cats))keep27('appdetails.'+app,shared);
      return shared;
    }catch{}
    return false;
  }
  let dlcRoot, dlcData, dlcObserver, dlcKey;
  function prepareDlc(){
    const section=document.querySelector('#gameAreaDLCSection,.game_area_dlc_section');
    const title=section?.querySelector('h2');
    if(!title)return;
    if(!dlcRoot){
      const host=el('div');host.id='sf_dlc21';title.after(host);
      dlcRoot=host.attachShadow({mode:'open'});
      const style=el('style');
      style.textContent=`
        :host{display:block;clear:both;margin:2px 0;min-width:0;font:14px/1.45 "Motiva Sans",Arial,sans-serif;color:#c7d5e0;text-align:left}
        summary,.loading{display:flex;align-items:center;gap:8px;padding:9px 12px;background:var(--sf22-surface,#233c50);flex-wrap:wrap}
        summary{cursor:pointer;list-style:none}summary:hover{background:var(--sf22-control,#315269)}
        summary::-webkit-details-marker{display:none}
        strong{font-weight:500;color:#fff}summary span{font-size:13px;color:#afc5d6}
        summary b{margin-left:auto;color:var(--sf22-link,#8fd5ff);font-weight:400}
        details[open] summary b svg{transform:rotate(180deg)}
        .scroll{overflow:auto;max-height:390px;background:var(--sf22-surface,#172a39)}
        table{border-collapse:separate;border-spacing:0;width:100%;font:inherit;font-size:13px;color:inherit}
        th,td{padding:6px 8px;text-align:center;border-bottom:1px solid var(--sf22-surface,#293e50);font-weight:400}
        th:first-child{text-align:left;padding-left:12px;min-width:145px;width:100%}
        thead th{position:sticky;top:0;background:var(--sf22-surface,#1b3042);color:white}
        th span{display:block;min-width:50px;max-width:90px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:auto}
        small{display:block;color:#a4d564;font:inherit}
        tbody tr:hover{background:var(--sf22-control,#243f55)}a{color:#c7d5e0;text-decoration:none}a:hover{color:white}
        td{color:#8199ac}.yes{color:#beed80}.wish{color:#ffd17c}
        footer{padding:9px 12px;background:var(--sf22-surface,#152534);color:#9fb5c6;font-size:12px}
      `;
      dlcRoot.append(style,el('div'));
      dlcObserver=new MutationObserver(()=>{if(dlcData)drawDlc(section)});
      dlcObserver.observe(section,{childList:true,subtree:true});
    }
    dlcKey=null;dlcData=null;
    dlcRoot.lastChild.replaceChildren(el('div','loading',tr22("Семья Steam · Проверяю дополнения…","Steam Family · Checking DLC…","Родина Steam · Перевіряю доповнення…")));
    personalData();
  }
  function drawDlc(section){
    const rows=new Map();
    for(const row of section.querySelectorAll('a.game_area_dlc_row')){
      const id=Number(row.pathname.match(/^\/app\/(\d+)(?:\/|$)/)?.[1]);
      const name=row.querySelector('.game_area_dlc_name')?.cloneNode(true);
      if(!id||!name)continue;
      name.querySelectorAll('.dlc_highlight_reason_container,.ds_flag').forEach(n=>n.remove());
      rows.set(id,name.textContent.trim().replace(/\s+/g,' '));
    }
    const key=JSON.stringify([...rows]);if(key===dlcKey)return;
    const wrap=dlcRoot.lastChild;
    if(!rows.size){wrap.replaceChildren();dlcKey=key;return}
    const {me,members,names,own,games,wanted,lic,reason}=dlcData;
    const people=[...new Set([me,...own,...members])];
    const reports=new Map(people.map(p=>[p,new Set(reported261(me,p,app))]));
    const noCopy=p=>own.length>0&&!own.includes(p)&&!(p===me&&lic?.apps.has(app));
    const visible=p=>noCopy(p)||(p===me&&!!lic)||dlcData.visible?.has(p);
    const has=(id,p)=>games.get(id)?.includes(p)||(p===me&&lic?.apps.has(id))||checked261.get(key261(me,p,app))?.includes(id);
    const supplied=(id,p)=>!has(id,p)&&reports.get(p).has(id);
    const count=p=>[...rows.keys()].filter(id=>has(id,p)).length;
    const panel=el('details'),summary=el('summary'),scroll=el('div','scroll'),table=el('table');
    panel.open=wrap.querySelector('details')?.open??prefs.dlcOpen;
    const total=[...rows.keys()].filter(id=>people.some(p=>has(id,p))).length;
    // Steam's game page lists at most 200 DLC; its "Browse all (758)" link gives the real count (SF-02).
    const listed=Number(section.querySelector('a[href*="/dlc/'+app+'/"] em')?.textContent.replace(/\D/g,''))||0;
    const shown=listed>rows.size?rows.size+tr22(" показано из "," shown of "," показано з ")+listed:'';
    summary.append(el('strong','',tr22("Семья Steam","Steam Family","Родина Steam")),el('span','',total?tr22("Подтверждено в семье · ","Confirmed in family · ","Підтверджено в родині · ")+total+tr22(" из "," of "," з ")+(shown||rows.size):tr22("Владение DLC не подтверждено","DLC ownership unconfirmed","Володіння DLC не підтверджено")+(shown?' · '+shown:'')),el('b','',tr22("Сравнить DLC","Compare DLC","Порівняти DLC")));
    summary.querySelector('b').append(' ',glyph('down',15));
    const head=table.createTHead().insertRow();
    head.append(el('th','',tr22("Дополнение","Add-on","Доповнення")));
    for(const p of people){
      const nick=p===me?tr22("Ты","You","Ти"):names[p]||'…'+p.slice(-4);
      const h=el('th'),n=count(p);
      h.title=nick+(own.includes(p)?tr22(" · владелец игры"," · game owner"," · власник гри"):'');
      h.append(el('span','',nick),el('small','',n?n+' DLC':noCopy(p)?'–':visible(p)?'0 DLC':'?'));head.append(h);
    }
    const body=table.createTBody();
    const baseRow=body.insertRow();
    baseRow.style.background='#ffffff08';
    baseRow.append(el('th','',tr22('Основная игра','Base game','Основна гра')));
    for(const p of people){
      const mine=own.includes(p)||(p===me&&lic?.apps.has(app));
      const cell=el('td',mine?'yes':'',mine?tr22('Есть','Owned','Є'):visible(p)?'–':'?');
      baseRow.append(cell);
    }
    for(const [id,label] of rows){
      const tr=body.insertRow(),h=el('th'),link=el('a','',label||'DLC '+id);
      link.href='/app/'+id+'/';h.scope='row';h.append(link);tr.append(h);
      for(const p of people){
        if(supplied(id,p)){
          const v=el('td','reported',tr22('Код','Code','Код'));v.style.color='#8ad5ff';
          v.title=tr22('По коду участника. Steam не подтвердил.','Reported by code, unverified by Steam.','За кодом учасника. Steam не підтвердив.');tr.append(v);continue;
        }
        const yes=has(id,p),wish=wanted.get(p)?.has(id);
        const cell=el('td',yes?'yes':wish?'wish':'','');if(!yes&&!wish&&visible(p))cell.textContent='–';else cell.append(glyph(yes?'check':wish?'star':'unknown',15));
        cell.title=yes?tr22("Есть в библиотеке","In library","Є в бібліотеці"):wish?tr22("В желаемом","On wishlist","У бажаному"):tr22("Нет подтверждения владения","Ownership unconfirmed","Володіння не підтверджено");
        if(cell.textContent==='–')cell.title=tr22('Нет в видимом списке этой копии','Not listed for this visible copy','Немає у видимому списку цієї копії');
        cell.setAttribute('aria-label',cell.title);tr.append(cell);
      }
    }
    scroll.append(table);
    const note=el('footer','',tr22("✓ Есть   ·   ★ В желаемом   ·   ? Нет данных. Steam может скрывать часть DLC.","✓ Owned   ·   ★ On wishlist   ·   ? Unknown. Steam may hide some DLC.","✓ Є   ·   ★ У бажаному   ·   ? Немає даних. Steam може приховувати деякі DLC.")+
      (members.some(p=>!wanted.has(p))?tr22(" Часть списков желаемого недоступна."," Some wishlists are unavailable."," Частина списків бажаного недоступна."):'')+
      (reason?tr22(" Семейный доступ к игре ограничен."," Family Sharing is restricted for this game."," Сімейний доступ до гри обмежено."):tr22(" Владение не гарантирует семейный доступ."," Ownership does not guarantee sharing."," Володіння не гарантує сімейного доступу.")));
    const [owned,wantedText,missing]=note.textContent.slice(1).split(/[★?]/);
    note.replaceChildren(glyph('check',13),owned,glyph('star',13),wantedText,glyph('unknown',13),missing);
    const t=tr22,tools=el('details'),label=el('summary','',t('Уточнить DLC','Check DLC','Уточнити DLC'));
    const inner=el('footer'),msg=el('div'),field=el('input'),actions=el('div');
    field.style.cssText='width:100%;box-sizing:border-box;padding:7px;background:#101c28;color:white;border:1px solid #41576b;margin:7px 0';
    field.placeholder=t('Код DLC участника','Member DLC code','Код DLC учасника');
    field.setAttribute('aria-label',field.placeholder);field.maxLength=16000;
    const act=(text,fn)=>{
      const b=el('button','',text);b.type='button';b.onclick=fn;
      b.style.cssText='border:0;background:var(--sf22-control,#274761);color:#c9e8ff;padding:7px 10px;margin:0 6px 5px 0;cursor:pointer';
      actions.append(b);
    };
    act(t('Мой код','My code','Мій код'),()=>{
      const ids=[...rows.keys()].filter(id=>lic?.apps.has(id)||games.get(id)?.includes(me));
      if(!ids.length){msg.textContent=t('Нет подтверждённых DLC для передачи','No confirmed DLC to share','Немає підтверджених DLC');return}
      field.value=['SF1',me,app,...ids].join('-');field.select();
      msg.textContent=t('Скопируй код и передай участнику семьи.','Copy the code and share it with a family member.','Скопіюй код і передай учаснику родини.');
    });
    const redraw=()=>{dlcKey=null;drawDlc(section);refresh261?.();update27?.()};
    act(t('Применить','Apply','Застосувати'),()=>{
      const [tag,s,base,...ids]=field.value.trim().split('-');
      if(tag!=='SF1'||base!==String(app)||!members.includes(s)||s===me||!ids.length||ids.length>rows.size||!ids.every(id=>/^\d+$/.test(id)&&rows.has(+id))){
        msg.textContent=t('Нужен код другого участника для этой игры.','Enter another member’s code for this game.','Потрібен код іншого учасника для цієї гри.');return
      }
      try{localStorage.setItem(key261(me,s,app),JSON.stringify({at:Date.now(),ids:[...new Set(ids.map(Number))]}))}
      catch{msg.textContent=t('Хранилище недоступно','Storage unavailable','Сховище недоступне');return}
      redraw();
    });
    if(people.some(s=>reported261(me,s,app).length))act(t('Удалить коды игры','Clear game codes','Видалити коди гри'),()=>{
      try{for(const s of people)localStorage.removeItem(key261(me,s,app))}catch{msg.textContent=t('Хранилище недоступно','Storage unavailable','Сховище недоступне');return}
      redraw();
    });
    inner.append(t('Код содержит SteamID и номера игры и DLC. Вставь код владельца сюда. Данные хранятся локально и учитываются 30 дней.','Codes contain SteamID, game and DLC IDs. Paste the owner’s code here. Stored locally and used for 30 days.','Код містить SteamID та номери гри й DLC. Встав код власника. Дані локальні, діють 30 днів.'),field,actions,msg);
    tools.append(label,inner);
    const state=dlcData;
    const status=el('footer');
    const report=()=>status.textContent=(state.log||[]).join('  ·  ');
    state.report=report;report();
    async function check(){
      if(state.checked||state!==dlcData)return;
      state.checked=true;
      const log=state.log=[],filter=[...rows.keys()].slice(0,200),targets=own.filter(s=>s!==me&&members.includes(s));
      const pendingText=t('Проверяю…','Checking…','Перевіряю…');
      const na=t('нет ответа','no response','немає відповіді');
      const err=e=>e?.message?.match(/(?:HTTP|EResult) \d+/)?.[0]||na;
      function add(s,ids){
        if(state!==dlcData||!members.includes(s))return;
        const k=key261(me,s,app),set=new Set(checked261.get(k)||[]);
        for(const id of ids)if(filter.includes(id))set.add(id);
        if(!set.size)return;
        checked261.set(k,[...set]);
        try{sessionStorage.setItem('auto.'+k,JSON.stringify({at:Date.now(),ids:[...set]}))}catch{}
      }
      log.push('FamilyGroups · '+[...rows.keys()].filter(id=>games.get(id)?.length).length+' DLC');
      if(!targets.length){state.report();return}
      for(const s of targets)try{sessionStorage.removeItem('auto.'+key261(me,s,app))}catch{}
      if(client26){
        log.push('Steam Client · '+pendingText);state.report();
        const result=await query263(me,app);
        if(state!==dlcData)return;
        let n=0;
        if(Array.isArray(result))for(const [s,ids] of result){
          if(!targets.includes(s)||!Array.isArray(ids))continue;
          (state.visible??=new Set()).add(s);state.changed=true;const matches=ids.map(Number).filter(id=>filter.includes(id));
          n+=matches.length;add(s,matches);
        }
        log.pop();log.push('Steam Client · '+(Array.isArray(result)?t('копии','copies','копії')+' '+result.length+', '+n+' DLC':na));
        state.report();if(state.changed)redraw();
      }
      const missing=()=>filter.filter(id=>targets.some(s=>!has(id,s)));
      if(missing().length){
        await Promise.allSettled(targets.map(async s=>{
          try{
            const response=await get('Player/GetOwnedGames',[8,...uint(s),...[app,...filter].flatMap(id=>[32,...uint(id)]),48,0,72,0]);
            const ids=(response[2]||[]).map(x=>Number(fields(x)[1]?.[0]));
            const found=ids.filter(id=>filter.includes(id));
            add(s,found);
            log.push('OwnedGames · '+(ids.includes(app)?t('игра есть','base found','гра є'):t('игра не видна','base not visible','гру не видно'))+', '+found.length+' DLC');
          }catch(e){log.push('OwnedGames · '+err(e))}
        }));
      }
      if(state!==dlcData)return;
      state.report();
      if(targets.some(s=>checked261.has(key261(me,s,app))))redraw();else refresh261?.();
      // Query only explicit ownership. Never infer ownership from playtime or the wishlist.
      const queue=missing().slice(0,20);
      if(!queue.length)return;
      let hits=0,done=0,failure='';
      const pos=log.length;
      const update=()=>{log[pos]='Friends · '+done+'/'+queue.length+' · '+hits+' DLC'+(failure?' · '+failure:'');state.report()};
      update();
      for(const id of queue){
        if(state!==dlcData)return;
        try{
          const result=await get('Player/GetFriendsGameplayInfo',[8,...uint(id),16,0]);
          if(state!==dlcData)return;
          for(const x of result[5]||[]){
            const s=String(fields(x)[1]?.[0]);
            if(targets.includes(s)&&!has(id,s)){add(s,[id]);hits++}
          }
          done++;update();
        }catch(e){failure=err(e);update();break}
      }
      if(state===dlcData&&hits)redraw();
    }
    queueMicrotask(()=>check().catch(()=>{status.textContent='Steam · '+t('Ошибка проверки','Check failed','Помилка перевірки')}));
    const imported=[...rows.keys()].filter(id=>people.some(p=>supplied(id,p))).length;
    if(imported)summary.querySelector('span').append(tr22(' · По коду ',' · By code ',' · За кодом ')+imported);
    note.prepend(tr22('– Нет в видимом списке · ','– Not listed · ','– Немає у видимому списку · '));panel.append(summary,scroll,note,status,tools);wrap.replaceChildren(panel);dlcKey=key;
  }
  async function finishDlc(games,me,members,names,own,wanted,reason){
    dlcData={games,me,members,names,own,wanted,reason,lic:await personalData()};
    drawDlc(dlcRoot.host.parentElement);
  }
  async function run(){
    show(tr22("Проверяю вход…","Checking sign-in…","Перевіряю вхід…"));
    let me;
    for(let i=0;i<20;i++){
      try {me=JSON.parse(document.getElementById('application_config')?.getAttribute('data-userinfo')||'{}').steamid;} catch{}
      if(/^\d{17}$/.test(me)) break;
      await new Promise(done=>setTimeout(done,300));
    }
    if(!/^\d{17}$/.test(me)) return show(tr22("Не найден SteamID. Проверь вход в магазин Steam.","SteamID missing. Sign in to the Steam store.","SteamID не знайдено. Увійди в крамницю Steam."));
    const read=familyReads(me,true);
    show(tr22("Проверяю семейную группу…","Checking family…","Перевіряю родину…"));
    const g=await read('FamilyGroups/GetFamilyGroupForUser',[8,...uint(me),16,1]);
    const gid=g[1]?.[0];
    if(g[2]?.[0]===1n) return show(tr22("Ты не состоишь в семейной группе Steam.","You are not in a Steam family.","Ти не в родині Steam."));
    if(!gid) return show(tr22("Steam не вернул номер группы.","Steam did not provide a family ID.","Steam не надав номер групи."));
    const members=(fields(g[8]?.[0])[2]||[]).map(x=>String(fields(x)[1][0]));
    show(tr22("Проверяю семейную библиотеку…","Checking family library…","Перевіряю бібліотеку родини…"));
    const names={},avatars={};
    const profiles=async()=>{
      const data=await read('Player/GetPlayerLinkDetails',members.flatMap(id=>[8,...uint(id)]));
      for(const x of data[1]||[]){
        const p=fields(fields(x)[1][0]),id=String(p[1][0]);
        if(p[10]) names[id]=new TextDecoder().decode(p[10][0]);
        const hash=p[9]?.[0];
        if(hash?.length===20&&hash.some(Boolean)) avatars[id]=Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
      }
    };
    const wanted=new Map();
    const wishes=async id=>{
      const d=await read('Wishlist/GetWishlist',[9,...fixed(id)]);
      const ids=new Set((d[1]||[]).map(x=>Number(fields(x)[1]?.[0])));
      wanted.set(id,ids);return ids.has(app);
    };
    const library=read('FamilyGroups/GetSharedLibraryApps',[9,...fixed(gid),16,1,24,1,56,1,65,...fixed(me)]);
    const profileJob=Promise.allSettled([profiles()]);
    const all=Promise.allSettled(members.map(wishes));
    const lib=await library;
    let item;
    for(const x of lib[1]||[]){const a=fields(x);if(Number(a[1]?.[0])===app){item=a;break;}}
    const own=[...new Set(item?owners(item):[])];
    const parent=Number(document.querySelector('.game_area_dlc_bubble a[href*="/app/"]')?.pathname.split('/')[2]);
    const parentJob=parent&&parent!==app&&client26?query263(me,parent):null;
    const reason=Number(item?.[10]?.[0]||0);
    function row(title,ids,empty){
      const r=el('div','row'),list=el('div','people');
      r.append(el('div','label',title),list);
      for(const id of ids){
        const nick=names[id]||(id===me?tr22("Ты","You","Ти"):tr22("Участник …","Member …","Учасник …")+id.slice(-4));
        const link=el('a'),fallback=el('i','',Array.from(nick)[0].toUpperCase());
        link.href='https://steamcommunity.com/profiles/'+id;link.target=prefs.profilePopup?'_blank':'_self';link.rel='noopener noreferrer';link.title=nick;
        if(!prefs.avatars)fallback.hidden=true;else if(avatars[id]){
          const img=el('img');img.alt='';img.onerror=()=>img.replaceWith(fallback);
          img.src='https://avatars.steamstatic.com/'+avatars[id]+'.jpg';link.append(img);
        }else link.append(fallback);
        link.append(el('span','',nick+(id===me&&names[id]?tr22(" (ты)"," (you)"," (ти)"):'')));list.append(link);
      }
      if(!ids.length)list.append(el('div','',empty));
      body.append(r);
    }
    let supported=!!item&&!reason;
    function render(results){
      const state=reason?tr22("Семейный доступ недоступен","Family Sharing unavailable","Сімейний доступ недоступний"):supported?tr22("Семейный доступ поддерживается","Family Sharing supported","Сімейний доступ підтримується"):tr22("Семейный доступ не подтверждён","Family Sharing unconfirmed","Сімейний доступ не підтверджено");
      body.replaceChildren(el('div','state '+(reason?'off':supported?'ok':'unknown'),state));
      if(reason) body.append(el('div','note',reasons()[reason]||tr22("Ограничение Steam · код ","Steam restriction · code ","Обмеження Steam · код ")+reason));
      if(!item&&!own.length)body.append(el('div','note',tr22("Игра не найдена в данных семейной библиотеки.","Game not found in family library data.","Гри немає в даних бібліотеки родини.")));
      else if(!own.length)body.append(el('div','note',tr22("Steam не указал владельцев.","Steam did not list any owners.","Steam не вказав власників.")));
      else row((reason?tr22("Владельцы","Owners","Власники"):tr22("Копии","Copies","Копії"))+' · '+own.length+tr22(" из "," of "," з ")+members.length,own,'');
      if(!results){body.append(el('div','note',tr22("Проверяю списки желаемого…","Checking wishlists…","Перевіряю списки бажаного…")));return}
      const wants=members.filter((id,i)=>results[i].value),missing=results.filter(r=>r.status==='rejected').length;
      row(tr22("В желаемом · ","On wishlist · ","У бажаному · ")+wants.length,wants,missing===members.length?tr22("Нет данных","No data","Немає даних"):tr22("В доступных списках нет","None on visible lists","У доступних списках немає"));
      if(missing)body.append(el('div','note',tr22("Недоступно списков желаемого — ","Unavailable wishlists — ","Недоступних списків бажаного — ")+missing+tr22(" из "," of "," з ")+members.length+'.'));
    }
    render();
    const availability=item?null:support().then(v=>supported=v);
    await profileJob;
    const bundles=prefs.bundles&&document.querySelector('[data-ds-bundle-data]');
    const packages=prefs.editions&&document.querySelector('.game_area_purchase_game .package_contents');
    const games=new Map(),d={members,games:{},people:{}};
    if(dlcRoot||bundles||packages){
      for(const x of lib[1]||[]){
        const a=fields(x),id=Number(a[1]?.[0]),o=owners(a);
        if(dlcRoot)games.set(id,o);
        if(bundles||packages)d.games[id]={o,type:Number(a[14]?.[0]??1),r:Number(a[10]?.[0]||0)};
      }
    }
    if(bundles||packages){
      for(const id of members)d.people[id]={n:names[id],a:avatars[id]};
      if(bundles)mountOffers(d,me);
      if(packages)mount27(d,me).catch(()=>console.warn("[Steam Family] Edition data unavailable"));
    }
    render();
    const results=await all;
    render(results);
    const dlcJob=dlcRoot?finishDlc(games,me,members,names,own,wanted,reason).catch(()=>dlcRoot.lastChild.replaceChildren()):null;
    if(availability){await availability;render(results)}
    if(parentJob){
      const lenders=await parentJob;
      if(Array.isArray(lenders))for(const [s,ids] of lenders){
        if(!members.includes(s)||!Array.isArray(ids)||!ids.map(Number).includes(app))continue;
        if(!own.includes(s))own.push(s);
      }
      if(own.length){supported=!reason;render(results)}
    }
    await dlcJob;
  }
  mount();}
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',app22,{once:true});else app22();
})();
