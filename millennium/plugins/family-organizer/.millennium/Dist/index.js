;(()=>{
'use strict'
const family='shared-familygroup'
function install(ui,store,friends){
 const cache=new Map(),undo=[]
 function hook(obj,key,fn){
  const orig=obj[key],before=Object.getOwnPropertyDescriptor(obj,key)
  if(typeof orig!=='function')throw Error(key)
  const replacement=function(...args){return fn(orig.apply(this,args),args)}
  Object.defineProperty(obj,key,{value:replacement,writable:true,configurable:true})
  undo.push(()=>{if(obj[key]===replacement){if(before)Object.defineProperty(obj,key,before);else delete obj[key]}})
 }
 function split(source){
  const buckets=new Map()
  for(const app of source.allApps){
   const id=Number(app.owner_account_id)
   const owner=Number.isInteger(id)&&id>0&&id<4294967295?id:0
   if(!buckets.has(owner))buckets.set(owner,[])
   buckets.get(owner).push(app.appid)
  }
  const result=[]
  for(const [owner,ids] of buckets){
   let person
   try{if(owner)person=friends()?.GetFriendState(owner)}catch{}
   const label=owner?'Игры · '+(person?.display_name||person?.persona?.m_strPlayerName||'аккаунт '+owner):'Семья · Владелец неизвестен'
   const id='shared-'+owner
   let item=cache.get(id)
   if(!item||item.displayName!==label||item.apps.size!==ids.length||ids.some(x=>!item.apps.has(x))){
    item=new source.constructor(id,label)
    item.SetApps(ids)
    if(item.id!==id||item.apps.size!==ids.length)throw Error('Несовместимый формат коллекции')
   }
   result.push(item)
  }
  cache.clear()
  for(const item of result)cache.set(item.id,item)
  return result.sort((a,b)=>a.displayName.localeCompare(b.displayName,'ru'))
 }
 const stop=()=>{while(undo.length)undo.pop()();cache.clear()}
 try{
  hook(store,'GetCollection',(value,[id])=>{
   if(value||!/^shared-\d+$/.test(id))return value
   try{
    const source=store.sharedLibrariesCollections.find(c=>c.id===family)
    if(!source)return value
    if(!cache.has(id))split(source)
    return cache.get(id)??value
   }catch{return value}
  })
  hook(ui,'GetCollectionList',list=>{
   if(!Array.isArray(list)||!ui.bIsGameListGroupedBySharedLibraries||ui.bIsGameListSortedByRecent)return list
   const index=list.findIndex(c=>c.id===family)
   if(index<0)return list
   try{
    const parts=split(list[index])
    if(!parts.length)return list
    const ids=new Set(parts.map(c=>c.id))
    if(list.some(c=>ids.has(c.id)&&c.apps.size))return list
    return list.flatMap(c=>c.id===family?parts:ids.has(c.id)?[]:[c])
   }catch(e){console.warn('[Family Organizer] Сохранена исходная группа',e);return list}
  })
 }catch(e){stop();throw e}
 return stop
}

function native(store){
 const key='BIncludeInFamilyGroupCollection',old=store[key]
 if(typeof old!=='function'||typeof store.BIncludeInSharedLibraryCollection!=='function')throw Error('Нет метода группировки')
 const before=Object.getOwnPropertyDescriptor(store,key)
 function grouped(app){
  if(!old.call(this,app))return false
  return !this.BIncludeInSharedLibraryCollection(app)
 }
 Object.defineProperty(store,key,{value:grouped,writable:true,configurable:true})
 return ()=>{if(store[key]===grouped){if(before)Object.defineProperty(store,key,before);else delete store[key]}}
}
function library25(d,user){
 const w=d.defaultView,apps=window.appStore,sc=window.SteamClient||w.SteamClient
 const aid=x=>{try{return Number(BigInt(String(x))&4294967295n)}catch{return 0}}
 const me=aid(user.strSteamID)||window.friendStore?.currentUserSteamID?.GetAccountID?.()
 const members=new Set([me,...(user.rgFamilyGroupMembers||[]).map(m=>aid(m.accountid))].filter(Boolean))
 const key='sf.lib25.'+me
 let opts={badges:true,counts:true,play:true,lang:'auto'}
 try{Object.assign(opts,JSON.parse(w.localStorage.getItem(key)||'{}'))}catch{}
 let language=d.documentElement.lang||'english'
 const tr=(ru,en,uk)=>{const l=opts.lang==='auto'?language:opts.lang;return /^ru/i.test(l)?ru:/^(uk|ua)/i.test(l)?uk:en}
 const node=(tag,cls='',s='')=>{const n=d.createElement(tag);n.className=cls;n.textContent=s;return n}
 function button(label,fn){const b=node('button','',label);b.type='button';b.onclick=fn;return b}
 function person(id){
  let f;try{f=window.friendStore?.GetFriendState(id)}catch{}
  const name=f?.display_name||f?.persona?.m_strPlayerName||(id===me?tr('Ты','You','Ти'):tr('Игрок ','Member ','Гравець ')+String(id).slice(-4))
  return {name,src:f?.persona?.avatar_url_medium||f?.persona?.avatar_url||f?.persona?.avatar_url_small}
 }
 function avatar(id){
  const {name,src}=person(id),a=node('i','av',Array.from(name)[0].toUpperCase());a.title=name;a.style.backgroundColor=['#41587c','#51607c','#336463','#73506a','#455779'][id%5]
  if(src){const img=node('img');img.alt=name;img.onerror=()=>img.remove();img.src=src;a.append(img)}
  return a
 }
 function profile(id,withName=false){
  const name=person(id).name,link=node('a','sf25profile')
  const url='https://steamcommunity.com/profiles/'+(76561197960265728n+BigInt(id)).toString()
  link.href=url;link.draggable=false;link.title=tr('Открыть профиль','Open profile','Відкрити профіль')+' · '+name
  link.setAttribute('aria-label',link.title)
  link.append(avatar(id));if(withName)link.append(node('span','',name))
  for(const ev of ['pointerdown','mousedown','mouseup','pointerup','dblclick','keydown','keyup','auxclick'])link.addEventListener(ev,e=>e.stopPropagation())
  link.onclick=e=>{
   e.stopPropagation()
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   e.preventDefault()
   if(dialog?.open)dialog.close()
   const fallback=()=>w.location.href='steam://openurl/'+url
   try{if(sc?.URL?.ExecuteSteamURL)Promise.resolve(sc.URL.ExecuteSteamURL('steam://openurl/'+url)).catch(fallback);else fallback()}catch{fallback()}
  }
  return link
 }
 const records=new Map(),pending=[],marks=new Map()
 let stopped=false,active=0,paintTimer,observer,anchor,launcher,dialog,refreshTimer,version=0
 const isGame=a=>a&&a.appid>0&&a.visible_in_game_list!==false&&(!a.app_type||a.app_type===1)&&!a.third_party_mod&&!a.BIsModOrShortcut?.()
 function info(a){
  if(!isGame(a))return
  const foreign=aid(a.owner_account_id)
  if(foreign&&!members.has(foreign))return
  const own=!foreign&&(a.subscribed_to||a.BIsOwned?.())
  if(!foreign&&!own)return
  const id=Number(a.appid),count=Math.max(1,Number(a.number_of_copies)||1),first=foreign||me
  const old=records.get(id)
  if(old?.count===count&&old.first===first&&Date.now()-old.time<300000)return old
  const rec={id,time:Date.now(),count,first,owners:[first],name:a.display_name||'App '+id}
  records.set(id,rec)
  if(count>1&&sc?.FamilySharing?.GetAvailableLenders){pending.push(rec);pump()}
  return rec
 }
 function pump(){
  while(!stopped&&active<4&&pending.length){
   const r=pending.shift();if(records.get(r.id)!==r)continue
   active++
   Promise.resolve().then(()=>sc.FamilySharing.GetAvailableLenders(r.id)).then(rows=>{
    if(stopped||records.get(r.id)!==r||!Array.isArray(rows))return
    const ids=new Set([r.first])
    for(const row of rows){const id=aid(row.steamid);if(id&&members.has(id))ids.add(id)}
    r.owners=[...ids]
   }).catch(()=>{}).finally(()=>{active--;if(!stopped){pump();schedule()}})
  }
 }
 const css=node('style','','')
 css.textContent=[
 '.sf25pin{position:relative!important}',
 '.sf25tag,.sf25play,.sf25launcher{box-sizing:border-box!important;font:500 13px/1.3 "Motiva Sans",Arial,sans-serif!important;color:#e1f2ff!important;display:inline-flex!important;align-items:center;gap:5px}',
 '.sf25tag{position:absolute!important;left:6px;top:6px;z-index:5;pointer-events:none;max-width:calc(100% - 12px);padding:3px 5px;border-radius:4px;background:#0c1928ee;box-shadow:0 1px 4px #0006}',
 '.sf25tag .av,.sf25play .av{display:inline-grid;place-items:center;flex:none;width:21px;height:21px;border-radius:3px;overflow:hidden;position:relative;background:#365570;color:white;font:600 12px Arial}',
 '.sf25tag .av+.av,.sf25play .av+.av{margin-left:-7px;box-shadow:0 0 0 1px #14202d}',
 '.sf25tag img,.sf25play img{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:cover;opacity:1!important}',
 '.sf25play,.sf25launcher{cursor:pointer;border:none!important;border-radius:3px;padding:5px 8px!important;background:var(--sf25bg,#28435c)!important;flex:none;align-self:center;white-space:nowrap;height:32px;margin:0 5px;max-width:180px}',
 '.sf25play:hover,.sf25launcher:hover{filter:brightness(1.3)}.sf25play span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
 '.sf25play .av{width:22px;height:22px}.sf25tag b{font:600 12px Arial;color:#acf0ff}',
 '.sf25launcher{height:26px;font-size:12px!important;padding:4px 7px!important}',
 '.sf25dialog::backdrop{background:#050d18a8}'
 ].join('\n')
 css.textContent+='.sf25play{cursor:default!important;gap:4px!important;max-width:none!important;padding:5px!important}.sf25play:hover{filter:none}.sf25tag{gap:3px}.sf25profile{position:relative;pointer-events:auto!important;display:inline-flex!important;align-items:center;gap:6px;color:inherit!important;text-decoration:none!important;cursor:pointer!important;border-radius:3px;line-height:1}.sf25profile img{pointer-events:none}.sf25profile:hover,.sf25profile:focus-visible{outline:2px solid #87d4ff;outline-offset:1px;z-index:1}.sf25play .sf25profile span{max-width:105px}.sf25play:has(.sf25profile:nth-child(4)) .av{width:18px;height:18px}'
 d.head.append(css)
 const accent=w.getComputedStyle(d.documentElement).getPropertyValue('--SystemAccentColor').trim()
 if(accent&&w.CSS.supports('color',accent))css.textContent+='\n.sf25play,.sf25launcher,.sf25dialog{--sf25accent:color-mix(in srgb,var(--SystemAccentColor) 55%,white);--sf25bg:color-mix(in srgb,var(--SystemAccentColor) 32%,#14283e)}'
 function idFrom(n,play){
  for(let el=n,level=0;el&&level<4;el=el.parentElement,level++){
   const v=Number(el.dataset?.appid||el.dataset?.appId);if(v)return v
   const k=Object.keys(el).find(k=>k.startsWith('__reactFiber$'))
   for(let f=el[k],i=0;f&&i<14;f=f.return,i++){
    const p=f.memoizedProps,id=p?.overview?.appid||p?.app?.appid||p?.appOverview?.appid||p?.appid||p?.details?.unAppID
    if(Number(id)>0)return Number(id)
   }
  }
  if(!play){
   const img=n.querySelector('img[src*="/apps/"],img[src*="librarycache"],img[src*="cachedasset"]')
   return Number(img?.src.match(/(?:apps|librarycache|cachedasset)\/(\d+)[/_]/)?.[1])
  }
  return Number(w.location.pathname.match(/\/(?:app|details)\/(\d+)/)?.[1])
 }
 const cards='.E6FHi-jyiIw-,[class*="appportrait_Portrait_"],[class*="appportrait_PortraitContainer"],[class*="libraryassetimage_Container"][data-appid]'
 const playRows='.Aq5NYlWgszU- .NSmu54j2n44-,[class*="appdetailsplaysection_PlayButtonContainer"],[class*="appdetailsplaysection_GameStatSection"]'
 const homes='.OMX-rn-oGME-,[class*="gamelisthome_Container"],[class*="gamelisthomeandsearch_TopRow"]'
 function unmark(n){
  const mark=marks.get(n);if(mark){mark.el.remove();if(mark.pin)n.classList.remove('sf25pin');marks.delete(n)}
 }
 function decorate(n,play,seen){
  if(seen.has(n)||!n.isConnected||n.closest('.sf25dialog'))return
  const id=idFrom(n,play),a=id&&apps.GetAppOverviewByAppID(id),r=info(a)
  if(!r)return
  const nativeCount=!play&&n.querySelector('.A3ZlQse4O50-,[class*="NumberOfCopies"],[class*="CopyCount"]')
  const count=opts.counts&&!(nativeCount&&nativeCount.getClientRects().length)
  const limit=play?6:n.clientWidth<110?1:n.clientWidth<160?2:3
  const ids=play||opts.badges?r.owners.slice(0,limit):[]
  if(!play&&!ids.length&&!count)return
  seen.add(n)
  const names=r.owners.map(id=>person(id).name)
  const sig=[id,count,r.count,...ids,...names,...ids.map(id=>person(id).src),language,opts.lang,play].join('|')
  const prev=marks.get(n);if(prev?.sig===sig&&prev.el.parentElement===n)return
  unmark(n)
  const tag=node('div',play?'sf25play':'sf25tag')
  for(const o of ids)tag.append(profile(o,play&&r.count===1))
  const copy=tr('Копий','Copies','Копій')+' · '+r.count
  if(play&&r.count!==1)tag.append(node('span','',ids.length>3?'×'+r.count:copy))
  else if(!play&&count)tag.append(node('b','','×'+r.count))
  tag.title=names.join(', ')+' · '+copy
  tag.setAttribute('aria-label',tag.title)
  const pin=!play&&w.getComputedStyle(n).position==='static'
  if(pin)n.classList.add('sf25pin')
  if(play&&n.firstElementChild)n.firstElementChild.after(tag);else n.append(tag)
  marks.set(n,{el:tag,pin,sig})
 }
 function scan(){
  if(stopped)return
  const seen=new Set()
  const home=d.querySelector(homes)||d.querySelector('a[href$="/library/home"]')?.parentElement?.parentElement
  if(home&&(!launcher?.isConnected||home!==anchor)){
   launcher?.remove();anchor=home;launcher=button('',()=>open());launcher.className='sf25launcher';home.append(launcher)
  }
  if(launcher){
   const name=tr('Семья','Family','Родина')
   if(launcher.textContent!==name)launcher.textContent=name
   launcher.title=name+' · Alt + Shift + L · '+tr('ПКМ — настройки','Right-click for settings','ПКМ — налаштування')
   launcher.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();settings()}
  }
  if(opts.badges||opts.counts){
   for(const n of d.querySelectorAll(cards))if(!n.parentElement.closest(cards))decorate(n,false,seen)
   for(const n of d.querySelectorAll('[aria-labelledby][role="link"],[aria-labelledby][role="button"]')){
    if(!n.closest(cards)&&n.getAttribute('aria-labelledby').trim().split(/\s+/).length>=3&&n.querySelector('img')&&n.parentElement.querySelector(':scope > div[id][style*="none"]'))decorate(n.parentElement,false,seen)
   }
  }
  if(opts.play){
   for(const n of d.querySelectorAll(playRows))if(!n.parentElement.closest(playRows))decorate(n,true,seen)
   if(!d.querySelector(playRows)&&!d.querySelector(cards)){
    for(const b of d.querySelectorAll('[role=button],button')){
     const key=Object.keys(b).find(k=>k.startsWith('__reactFiber$'))
     let child=b
     for(let f=b[key],i=0;f&&i<12;i++,f=f.return){
      const p=f.memoizedProps
      if(p?.overview?.appid&&p.bShowingPlayBar===false&&p.strGameActionDetailsOverride!==undefined){
       if(child.parentElement)decorate(child.parentElement,true,seen)
       break
      }
      if(f.stateNode?.nodeType===1)child=f.stateNode
     }
    }
   }
  }
  for(const n of marks.keys())if(!seen.has(n))unmark(n)
 }
 function schedule(){
  if(stopped||paintTimer)return
  paintTimer=setTimeout(()=>{paintTimer=null;try{scan()}catch(e){console.warn('[SF 2.5]',e.message)}},110)
 }
 function open(){
  dialog?.close()
  const path=me?'profiles/'+(76561197960265728n+BigInt(me)).toString()+'/':''
  const url='steam://openurl/https://store.steampowered.com/wishlist/'+path+'?sf_family='+Date.now()+'#sf-family'
  const fallback=()=>w.location.href=url
  try{if(sc?.URL?.ExecuteSteamURL)Promise.resolve(sc.URL.ExecuteSteamURL(url)).catch(fallback);else fallback()}catch{fallback()}
 }
 function settings(){
  dialog?.close();dialog?.remove()
  const box=dialog=node('dialog','sf25dialog'),toggles=node('div')
  box.style.cssText='margin:auto;background:var(--sf25bg,#1b3146);color:#e6f3ff;padding:20px;border:1px solid #43617c;border-radius:5px;font:15px Arial;min-width:245px'
  toggles.style.cssText='display:grid;gap:14px;margin:18px 0'
  box.append(node('strong','',tr('Библиотека семьи','Family library','Бібліотека родини')),toggles)
  for(const [k,label] of [['badges',tr('Аватары на обложках','Cover avatars','Аватари на обкладинках')],['counts',tr('Число копий','Copy count','Кількість копій')],['play',tr('Возле «Играть»','Near Play','Біля «Грати»')]]){
   const l=node('label'),c=node('input');c.type='checkbox';c.checked=opts[k];c.onchange=()=>{opts[k]=c.checked;save();schedule()};l.append(c,' '+label);toggles.append(l)
  }
  const lang=node('select')
  for(const [v,n] of [['auto',tr('Как в Steam','Match Steam','Як у Steam')],['ru','Русский'],['en','English'],['uk','Українська']]){const o=node('option','',n);o.value=v;lang.append(o)}
  lang.value=opts.lang;lang.onchange=()=>{opts.lang=lang.value;save();schedule();settings()};const languageLabel=node('label','language',tr('Язык','Language','Мова'));languageLabel.append(lang);toggles.append(languageLabel)
  function save(){try{w.localStorage.setItem(key,JSON.stringify(opts))}catch{}}

  lang.style.marginLeft='12px'
  const close=button(tr('Готово','Done','Готово'),()=>box.close())
  close.className='sf25launcher';box.append(close)
  box.onclose=()=>{box.remove();if(dialog===box)dialog=null}
  d.body.append(box);box.showModal()
 }
 // Only reply to the active Steam store page, for its own app and library games in comparisons.
 let bridgeStatus='waiting'
 const bound=new WeakSet(),answers=new Map()
 function connectStore(){
  const manager=window.MainWindowBrowserManager,view=manager?.m_browser
  if(!view?.on||!view.PostMessage||bound.has(view))return
  function current(id,page){
   if(stopped||window.MainWindowBrowserManager?.m_browser!==view||manager.m_bLoading)return false
   try{
    const u=new URL(manager.m_URL)
    const [kind,value]=u.pathname.split('/').slice(1,3)
    if(u.origin!=='https://store.steampowered.com'||!['app','bundle','wishlist'].includes(kind)||page!==u.pathname.split('/').slice(1,3).join('/'))return false
    if(kind==='app'&&value===String(id))return true
    const game=apps?.GetAppOverviewByAppID?.(id)||apps?.allApps?.find?.(a=>a.appid===id)
    return !!(game&&game.appid===id&&(!game.app_type||game.app_type===1)&&game.visible_in_game_list!==false)
   }catch{return false}
  }
  view.on('message',async(type,payload)=>{
   if(stopped||type!=='SF263DLC'||typeof payload!=='string'||payload.length>180)return
   try{
    const {id,nonce,account,page}=JSON.parse(payload)
    if(!Number.isSafeInteger(id)||id<=0||id>4294967295||!current(id,page)||account!==String(user.strSteamID)||typeof nonce!=='string'||nonce.length>60)return
    let job=answers.get(id)
    if(!job||Date.now()-job.started>4000){
     job={started:Date.now(),result:Promise.resolve().then(()=>sc.FamilySharing.GetAvailableLenders(id)).then(rows=>{
      if(!Array.isArray(rows))return null
      return rows.filter(r=>members.has(aid(r.steamid))).map(r=>[String(r.steamid),Array.isArray(r.vecDLC)?r.vecDLC.map(x=>Number(x.unAppID)).filter(Number.isSafeInteger):null])
     }).catch(()=>null)}
     if(answers.size>=64)answers.delete(answers.keys().next().value);answers.set(id,job)
    }
    const rows=await job.result
    if(!current(id,page))return
    bridgeStatus=rows?'lenders '+rows.length:'unavailable'
    view.PostMessage('SF263Result',JSON.stringify({id,nonce,account,rows}))
   }catch{bridgeStatus='failed'}
  })
  bound.add(view);bridgeStatus='ready'
 }
 function hot(e){if(e.altKey&&e.shiftKey&&e.code==='KeyL'&&!e.repeat){e.preventDefault();open()}}
 d.addEventListener('keydown',hot);w.addEventListener('resize',schedule)
 observer=new w.MutationObserver(events=>{if(events.some(ev=>!ev.target.closest?.('.sf25tag,.sf25play,.sf25launcher')&&(ev.type==='attributes'||[...ev.addedNodes,...ev.removedNodes].some(n=>n.nodeType===1&&!n.matches('.sf25tag,.sf25play,.sf25launcher')))))schedule()})
 observer.observe(d.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-appid','src','aria-labelledby']})
 try{Promise.resolve(sc?.Settings?.GetCurrentLanguage?.()).then(l=>{if(typeof l==='string'){language=l;schedule()}}).catch(()=>{})}catch{}
 schedule()
 try{connectStore()}catch{}
 return {tick(){connectStore();if(!launcher?.isConnected||[...marks.keys()].some(n=>!n.isConnected))schedule()},stats(){return 'Library 2.6.3 · '+marks.size+' tags · '+records.size+' games · '+members.size+' members · DLC '+bridgeStatus},stop(){
  stopped=true;observer.disconnect();clearTimeout(paintTimer);clearTimeout(refreshTimer);d.removeEventListener('keydown',hot);w.removeEventListener('resize',schedule);dialog?.close();dialog?.remove();launcher?.remove();for(const n of marks.keys())unmark(n);styleRemove()
 }}
 function styleRemove(){css.remove()}
}

if(typeof window==='undefined'){module.exports=install;module.exports.native=native;return}
window.__familyOrganizerStop?.()
let lib,signature='',libdoc,libstore
let store,restore,legacy,doc,timer,notice,fail='',fallback=''
function diagnostic(e){
 if(!e.altKey||!e.shiftKey||e.code!=='KeyF'||e.repeat)return
 notice?.remove()
 const box=doc.createElement('div')
 box.style.cssText='position:fixed;left:12px;bottom:56px;z-index:2147483647;background:#14283e;color:white;padding:16px;border:1px solid #56bafa;white-space:pre-line;font:14px/1.6 Arial;max-width:380px'
 let lines=['Steam Family · Library 2.6.3',restore||legacy?'Группировка активна':'Ожидание библиотеки '+fail]
 try{
  const ui=window.uiStore,cols=store.sharedLibrariesCollections
  const summary=arr=>arr.filter(c=>c.id.startsWith('shared-')).map(c=>(c.id===family?'Семья':'Владелец')+' ('+c.apps.size+')').join(', ')||'нет групп'
  lines.push('Steam: '+summary(cols),'Список: '+summary(ui.GetCollectionList()),'Группировка по библиотекам: '+(ui.bIsGameListGroupedBySharedLibraries?'да':'нет'))
  if(ui.bIsGameListSortedByRecent)lines.push('Отключи сортировку по недавней активности.')
  if(fallback)lines.push(fallback)
 }catch(err){lines.push(String(err))}
 lines.push(lib?.stats()||'Library 2.6.3 · '+(signature||'waiting'), 'Alt + Shift + L')
 box.textContent=lines.join('\n')+'\nНажми, чтобы закрыть'
 box.onclick=()=>box.remove()
 doc.body.append(box);notice=box
}
function tick(){
 if(window.collectionStore&&window.collectionStore!==store){
  legacy?.();restore?.();legacy=restore=null;fallback=''
  store=window.collectionStore
  try{restore=native(store)}catch(err){fail=String(err)}
 }
 if(store&&window.uiStore&&!legacy&&!fallback){
  try{
   if(store.sharedLibrariesCollections.some(c=>c.id===family&&c.apps.size)){
    legacy=install(window.uiStore,store,()=>window.friendStore)
    fallback='Включена группировка сохранённого списка'
   }
  }catch(err){fallback='Список: '+String(err)}
 }
 for(const p of window.g_PopupManager?.GetPopups?.()||[]){
  const name=p.GetName?.()||''
  if(name!=='SP Desktop'&&!name.startsWith('SP Desktop_uid'))continue
  const d=p.window?.document
  if(d&&doc!==d){doc?.removeEventListener('keydown',diagnostic);doc=d;doc.addEventListener('keydown',diagnostic)}
 }
}
function update(){
 try{tick()}catch{}
 try{
 const desktop=window.SteamUIStore?.WindowStore?.MainWindowInstance?.BrowserWindow?.document
 if(desktop?.body&&desktop!==doc){doc?.removeEventListener('keydown',diagnostic);doc=desktop;doc.addEventListener('keydown',diagnostic)}
 const user=window.App?.GetCurrentUser?.()||window.App?.m_CurrentUser
 const id=user?.strFamilyGroupID||window.App?.GetFamilyGroupID?.()
 const sig=String(user?.strSteamID)+'/'+id+'/'+(user?.rgFamilyGroupMembers||[]).map(m=>m.accountid).join()
 if(sig!==signature||doc!==libdoc||window.appStore!==libstore||doc?.defaultView?.closed){
  lib?.stop();lib=null;signature=sig;libdoc=doc;libstore=window.appStore
 }
 if(!lib&&doc?.body&&window.appStore&&user&&Number(id)>0)lib=library25(doc,user)
 else lib?.tick()
 }catch(e){fail=String(e)}
}
timer=setInterval(update,1500)
window.__familyOrganizerStop=()=>{clearInterval(timer);lib?.stop();legacy?.();restore?.();notice?.remove();doc?.removeEventListener('keydown',diagnostic)}
update()
})()
