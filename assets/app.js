'use strict';
const $=id=>document.getElementById(id);
const native=window.BagStore, storageKey='vsevzyala-state-v1';
const base=Object.fromEntries(GROUPS.flatMap(([group,rows])=>rows.map(([id,name,icon,keys])=>[id,{id,name,icon,keys,group}])));
const iconsAll=Object.entries(LUCIDE).flatMap(([group,items])=>items.map(([id,label,art])=>({id:'lucide:'+id,label,art,group})));
const iconsById=new Map(iconsAll.map(i=>[i.id,i]));
const generalIcon='lucide:circle-plus';
let iconGroup='Все', pickedIcon=generalIcon, editingItem=null, ownScroll=0;
const seed={version:1,active:'default',screen:'catalog',lists:[{id:'default',name:'Мой список',items:[],template:-1}],custom:[]};
let state=seed, writable=true, mode=false, dialogKind='', toastTimer, catalogScroll=0, packScroll=0;
try{const read=native?native.read():localStorage.getItem(storageKey);if(read){const parsed=JSON.parse(read);if(parsed.version!==1||!Array.isArray(parsed.lists)||!parsed.lists.some(l=>l.id===parsed.active)||!Array.isArray(parsed.custom))throw new Error('schema');state=parsed;}}
catch{writable=false;toast('Не удалось открыть сохранённые списки. Не перезаписываю их.');}
const themeMedia=matchMedia('(prefers-color-scheme: dark)');
let returnFromSettings='catalog';
const preferences=()=>{
 const pref=state.settings;
 return {theme:['light','system'].includes(pref?.theme)?pref.theme:'dark',motion:pref?.motion!==false,haptics:pref?.haptics!==false};
};
function applyTheme(){
 const {theme}=preferences();
 const isLight=theme==='light'||(theme==='system'&&!(native?.isSystemDark?.()??themeMedia.matches));
 document.documentElement.dataset.theme=isLight?'light':'dark';
 document.querySelector('meta[name=theme-color]').content=isLight?'#f2f8fc':'#0c1822';
 if(native?.applyLightBars)native.applyLightBars(isLight);
}
function renderSettings(){
 const p=preferences();
 for(const input of document.querySelectorAll('input[name=theme]'))input.checked=input.value===p.theme;
 $('packingMotion').checked=p.motion;$('packingHaptics').checked=p.haptics;
 renderReminderForm(state.active);
}
function setPreference(key,value){
 if(!commit({...state,settings:{...preferences(),[key]:value}})){renderSettings();return toast('Не удалось сохранить настройку.');}
 if(key==='theme')applyTheme();
}
themeMedia.addEventListener?.('change',applyTheme);
window.bagRefreshTheme=applyTheme;
applyTheme();
function toast(text){$('toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',2400);}
function commit(next){if(!writable)return false;try{const payload=JSON.stringify(next);if(native){if(!native.write(payload))return false;}else localStorage.setItem(storageKey,payload);state=next;return true;}catch{return false;}}
const list=()=>state.lists.find(l=>l.id===state.active);
const lookup=id=>base[id]||state.custom.find(i=>i.id===id);
const normalize=str=>str.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
const unique=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const word=(n)=>n%100>=11&&n%100<=14?'вещей':n%10===1?'вещь':n%10>=2&&n%10<=4?'вещи':'вещей';
function appendText(parent,tag,value,cls){const node=document.createElement(tag);node.textContent=value;if(cls)node.className=cls;parent.append(node);return node;}
function button(text,cls,onclick,label){const b=document.createElement('button');b.type='button';b.textContent=text;b.className=cls;b.onclick=onclick;if(label)b.setAttribute('aria-label',label);return b;}
const PACK_WINDOW=8*60*60*1000;
let unpackTimer;
const full=items=>items.length>0&&items.every(i=>i.packed);
function packingCycle(l,now){
 if(!full(l.items)){return l.packedAt||l.unpackAt||l.unpackCustom?{...l,packedAt:0,unpackAt:0,unpackCustom:false}:l;}
 const packedAt=Number(l.packedAt)||now, unpackAt=Number(l.unpackAt)||packedAt+PACK_WINDOW;
 if(unpackAt<=now)return {...l,items:l.items.map(i=>({...i,packed:false})),packedAt:0,unpackAt:0,unpackCustom:false};
 return packedAt===l.packedAt&&unpackAt===l.unpackAt?l:{...l,packedAt,unpackAt};
}
function scheduleUnpack(){
 clearTimeout(unpackTimer);
 const deadlines=state.lists.map(l=>l.unpackAt).filter(n=>Number.isFinite(n)&&n>0);
 if(deadlines.length&&writable)unpackTimer=setTimeout(()=>refreshUnpacking(true),Math.min(2147483647,Math.max(30,Math.min(...deadlines)-Date.now())));
}
function refreshUnpacking(render=false){
 const now=Date.now(), lists=state.lists.map(l=>packingCycle(l,now));
 const oldCurrent=list(),current=lists.find(l=>l.id===state.active);
 if(lists.some((l,i)=>l!==state.lists[i])){
  if(!commit({...state,lists})){
   clearTimeout(unpackTimer);
   if(writable)unpackTimer=setTimeout(()=>refreshUnpacking(true),60000);
   return;
  }
  if(render&&current!==oldCurrent){
   const justUnpacked=full(oldCurrent.items)&&!full(current.items);
   if(justUnpacked){mode=false;if($('unpackDialog').open)$('unpackDialog').close();}
   if(state.screen==='pack'){renderPack();if(justUnpacked)toast('Сумка распакована. Список на месте.');}
   else if(state.screen==='catalog')renderCatalog();
  }
 }
 scheduleUnpack();
}
function updateItems(items,extra){
 const current=list(), ok=commit({...state,...extra,lists:state.lists.map(l=>l.id===current.id?packingCycle({...l,items},Date.now()):l)});
 if(ok)scheduleUnpack();return ok;
}
function pic(icon){const box=document.createElement('span'), entry=iconsById.get(icon);
 if(entry)box.innerHTML='<svg class="pic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+entry.art+'</g></svg>';
 else {const [fill,art]=Object.prototype.hasOwnProperty.call(ICONS,icon)?ICONS[icon]:ICONS.item;box.innerHTML='<svg class="pic legacy" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g fill="'+fill+'" stroke="#2d4056" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">'+art+'</g></svg>';}
 return box.firstElementChild;
}
function changeSelection(item){
 const items=list().items;const on=items.some(x=>x.id===item.id);
 if(!updateItems(on?items.filter(x=>x.id!==item.id):[...items,{id:item.id,packed:false,later:false}]))return toast('Не удалось сохранить список.');
 renderCatalog();toast(on?'Убрано из списка':'Добавлено: '+item.name);
}
function setLater(id){if(!updateItems(list().items.map(i=>i.id===id?{...i,later:!i.later}:i)))return toast('Не удалось сохранить метку.');renderCatalog();}
const openGroups=new Set(), closedSearchGroups=new Set();
let lastQuery='';
function renderCatalog(){
 const current=list(), chosen=new Map(current.items.map(i=>[i.id,i]));
 if(!$('listSelect').options.length||$('listSelect').options.length!==state.lists.length){
  $('listSelect').replaceChildren();for(const l of state.lists){const o=appendText($('listSelect'),'option',l.name);o.value=l.id;}}
 $('listSelect').value=current.id;
 $('selectedCount').textContent='Выбрано: '+chosen.size+' '+word(chosen.size);
 $('pickTotal').textContent=chosen.size+' '+word(chosen.size);$('start').disabled=!chosen.size;$('toPack').disabled=!chosen.size;
 const select=$('selected');select.replaceChildren();
 if(!chosen.size)appendText(select,'p','Пока ничего. Добавь вещи ниже или выбери шаблон.','empty');
 for(const item of current.items){const x=lookup(item.id);if(!x)continue;
  const row=appendText(select,'div','','selected-item');appendText(row,'span',x.name);
  const later=button(item.later?'◷ Перед выходом':'Перед выходом','soft',()=>setLater(x.id),'Перед выходом: '+x.name);
  later.setAttribute('aria-pressed',String(item.later));
  row.append(later,button('×','soft remove',()=>changeSelection(x),'Убрать из списка: '+x.name));
 }
 const query=normalize($('find').value), catalog=$('catalog');
 if(query!==lastQuery){closedSearchGroups.clear();lastQuery=query;}
 catalog.replaceChildren();let matches=0;
 const source=[...GROUPS.map(([label,rows])=>[label,rows.map(([id])=>base[id])]),['Свои вещи',state.custom]];
 for(const [label,rows] of source){
  const found=rows.filter(i=>!query||query.split(/\s+/).every(w=>normalize(i.name+' '+i.keys).includes(w)));
  if(!found.length)continue;
  const section=appendText(catalog,'details','','group');
  const summary=appendText(section,'summary','','group-summary');
  appendText(summary,'span',label);
  appendText(summary,'span',String(found.length),'group-count');
  section.open=query?!closedSearchGroups.has(label):openGroups.has(label);
  summary.onclick=e=>{
   e.preventDefault();section.open=!section.open;
   const set=query?closedSearchGroups:openGroups;
   if(query?!section.open:section.open)set.add(label);else set.delete(label);
  };
  const entries=appendText(section,'div','','items');matches+=found.length;
  for(const x of found){const on=chosen.has(x.id),b=button('','entry',()=>changeSelection(x),x.name+(on?', убрать':', добавить'));b.setAttribute('aria-pressed',String(on));
   appendText(b,'span',x.name);const mark=appendText(b,'span',on?'✓':'+','add');mark.setAttribute('aria-hidden','true');entries.append(b);}
 }
 if(!matches)appendText(catalog,'p','Нет совпадений. Можно добавить свою вещь.','empty');
}
function addFlight(icon,rect){
 if(!preferences().motion||matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate)return;
 const target=$('bag').getBoundingClientRect(),node=pic(icon);
 node.classList.add('fly');node.style.left=rect.left+rect.width/2-22+'px';node.style.top=rect.top+rect.height/2-22+'px';
 const dx=target.left+target.width/2-rect.left-rect.width/2;
 const dy=Math.min(innerHeight-24,target.top+23)-rect.top-rect.height/2;
 document.body.append(node);
 const a=node.animate([{transform:'scale(1)',opacity:1},{offset:.37,transform:'translate('+dx*.35+'px,'+(dy*.32-24)+'px) rotate(12deg) scale(1.16)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) rotate(22deg) scale(.43)',opacity:0}],{duration:420,easing:'cubic-bezier(.36,.03,.35,1)'});
 a.finished.then(()=>node.remove(),()=>node.remove());const bag=$('bag');bag.classList.remove('bump');void bag.offsetWidth;bag.classList.add('bump');
}
function setPacked(id,packed,origin){
 const x=lookup(id);if(!x)return;
 const rect=origin?.getBoundingClientRect();const scroll=$('tray').scrollTop;
 if(!updateItems(list().items.map(i=>i.id===id?{...i,packed}:i)))return toast('Не удалось сохранить сбор.');
 if(packed&&native&&preferences().haptics)native.tick();
 renderPack();$('tray').scrollTop=scroll;if(packed&&rect)addFlight(x.icon,rect);
}
function renderPack(){
 const current=list(), remaining=current.items.filter(x=>!x.packed).sort((a,b)=>Number(a.later)-Number(b.later)), packed=current.items.filter(x=>x.packed), total=current.items.length;
 $('packTitle').textContent=current.name;
 $('progressText').textContent=packed.length+' из '+total;$('progress').max=total||1;$('progress').value=packed.length;
 $('bagCount').textContent=packed.length+' '+word(packed.length);
 $('remainingN').textContent='Осталось: '+remaining.length;
 $('only').setAttribute('aria-pressed',String(mode));$('only').textContent=mode?'Показать сумку':'Что осталось?';
 $('restart').disabled=!packed.length;$('restart').hidden=!!total&&!remaining.length;
 $('allSet').hidden=!total||!!remaining.length;
 $('unpackStatus').textContent=current.unpackAt?'Распаковка: '+reminderFormat.format(current.unpackAt):'';
 const tray=$('tray'), bag=$('packed');tray.replaceChildren();bag.replaceChildren();bag.hidden=mode;$('bagHelp').hidden=mode||!!packed.length;
 if(!remaining.length)appendText(tray,'p',total?'Все вещи уже в сумке.':'Сначала выбери вещи в каталоге.','empty');
 for(const item of remaining){const x=lookup(item.id);if(!x)continue;
  const b=button('','tile'+(item.later?' later':''),e=>setPacked(item.id,true,e.currentTarget),'Положить: '+x.name+(item.later?', перед выходом':''));
  if(item.later){const m=appendText(b,'span','◷','later-marker');m.setAttribute('aria-hidden','true');}
  b.append(pic(x.icon));appendText(b,'b',x.name);tray.append(b);}
 for(const item of packed){const x=lookup(item.id);if(!x)continue;const b=button('','packed-item',()=>setPacked(item.id,false),'Достать: '+x.name);
  b.append(pic(x.icon));appendText(b,'span',x.name);bag.append(b);}
}
function show(screen,save=true){
 clearTimeout(toastTimer);$('toast').textContent='';
 if(screen==='pack'&&!list().items.length){toast('Выбери хотя бы одну вещь.');return;}
 const old=state.screen;
 if(save&&old!==screen){
  if(old==='catalog')catalogScroll=scrollY;else if(old==='pack')packScroll=scrollY;else if(old==='own')ownScroll=scrollY;
  if(!commit({...state,screen}))return toast('Не удалось сохранить экран.');
 }
 for(const [s,panel,b] of [['catalog','catalogScreen','toCatalog'],['pack','packScreen','toPack'],['own','ownScreen','toOwn'],['settings','settingsScreen','toSettings']]){
  $(panel).hidden=screen!==s;if(screen===s)$(b).setAttribute('aria-current','page');else $(b).removeAttribute('aria-current');}
 if(screen==='pack'){renderCatalog();renderPack();}else if(screen==='own'){renderCatalog();renderOwn();}else if(screen==='settings')renderSettings();else renderCatalog();
 if(save&&old!==screen)window.scrollTo(0,screen==='catalog'?catalogScroll:screen==='pack'?packScroll:screen==='own'?ownScroll:0);
}
function switchList(id){if(!commit({...state,active:id,screen:'catalog'}))return toast('Не удалось открыть список.');mode=false;packScroll=0;$('find').value='';show('catalog',false);}
for(const [i,[name,ids]] of PRESETS.entries()){
 $('templates').append(button('+ '+name,'',()=>{
  const existing=state.lists.find(l=>l.template===i);
  if(existing){switchList(existing.id);return toast('Открыт сохранённый список');}
  const l={id:unique(),name,template:i,items:ids.map(id=>({id,packed:false,later:false}))};
  if(!commit({...state,lists:[...state.lists,l],active:l.id,screen:'catalog'}))return toast('Не удалось сохранить шаблон.');
  $('selection').open=true;switchList(l.id);toast('Список создан');
 }));
}
function modal(kind){
 dialogKind=kind;const d=$('modal'), reset=kind==='reset';
 $('modalTitle').textContent=reset?'Собрать заново?':'Новый список';
 $('modalDescription').textContent=reset?'Вещи останутся в списке. Отметки сбора сбросятся.':'';
 $('modalInput').hidden=reset;$('modalInput').value='';$('modalInput').placeholder='Например, на дачу';
 $('modalLabel').textContent='Название списка';$('modalError').textContent='';
 $('submitModal').textContent=reset?'Сбросить':'Создать';d.showModal();
 if(!reset)$('modalInput').focus();
}
$('modalForm').onsubmit=e=>{
 e.preventDefault();const name=$('modalInput').value.trim();const err=msg=>$('modalError').textContent=msg;
 if(dialogKind==='reset'){
  if(!updateItems(list().items.map(i=>({...i,packed:false}))))return err('Не удалось сбросить отметки.');
  $('modal').close();mode=false;renderPack();toast('Готово к новому сбору');return;
 }
 if(!name)return err('Введи название.');
 if(state.lists.some(x=>normalize(x.name)===normalize(name)))return err('Список с таким названием уже есть.');
 const l={id:unique(),name,template:-1,items:[]};
 if(!commit({...state,lists:[...state.lists,l],active:l.id,screen:'catalog'}))return err('Не удалось сохранить список.');
 $('modal').close();switchList(l.id);
};
function preview(){
 $('chosenPicture').replaceChildren(pic(pickedIcon));$('previewName').textContent=$('ownName').value.trim()||'Твой предмет';
 $('previewIcon').textContent=iconsById.get(pickedIcon)?.label||(pickedIcon===generalIcon?'Другое':'Прежняя иконка');
 for(const b of $('icons').children)if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.dataset.icon===pickedIcon));
}
function renderIcons(){
 const q=normalize($('findIcon').value), shown=iconsAll.filter(i=>(iconGroup==='Все'||i.group===iconGroup)&&(!q||q.split(/\s+/).every(w=>normalize(i.label+' '+i.id).includes(w))));
 const box=$('icons');box.replaceChildren();box.scrollTop=0;$('iconCount').textContent=(q||iconGroup!=='Все'?shown.length+' / ':'')+iconsAll.length;
 if(!shown.length)appendText(box,'p','Не нашёл иконку. Попробуй другое слово.','empty');
 for(const i of shown){const btn=button('','pick-icon',()=>{pickedIcon=i.id;preview();},'Иконка: '+i.label);btn.dataset.icon=i.id;btn.append(pic(i.id));appendText(btn,'span',i.label);box.append(btn);}
 for(const b of $('iconGroups').children)b.setAttribute('aria-pressed',String(b.textContent===iconGroup));
 preview();
}
function resetOwn(name=''){
 editingItem=null;pickedIcon=generalIcon;iconGroup='Все';$('findIcon').value='';$('ownName').value=name;$('addCurrent').checked=true;$('ownError').textContent='';
}
function renderOwn(){
 $('addCurrentRow').hidden=Boolean(editingItem);$('cancelOwnEdit').hidden=!editingItem;$('saveOwn').textContent=editingItem?'Сохранить изменения':'Сохранить предмет';
 const box=$('myItems');box.replaceChildren();
 if(!state.custom.length)appendText(box,'p','Твои предметы появятся здесь и в каталоге.','empty');
 for(const x of state.custom){const row=appendText(box,'div','','mine-entry');row.append(pic(x.icon));appendText(row,'strong',x.name);
  row.append(button('Изменить','soft',()=>{editingItem=x.id;pickedIcon=x.icon;iconGroup='Все';$('ownName').value=x.name;$('findIcon').value='';$('ownError').textContent='';renderOwn();$('ownForm').scrollIntoView({block:'start'});},'Изменить: '+x.name));
 }
 renderIcons();
}
for(const label of ['Все',...Object.keys(LUCIDE)])$('iconGroups').append(button(label,'',()=>{iconGroup=label;renderIcons();}));
$('ownName').oninput=()=>{$('ownError').textContent='';preview();};$('findIcon').oninput=()=>{iconGroup='Все';renderIcons();};
$('cancelOwnEdit').onclick=()=>{resetOwn();renderOwn();};
$('ownForm').onsubmit=e=>{
 e.preventDefault();const name=$('ownName').value.trim();const err=msg=>$('ownError').textContent=msg;if(!name)return err('Введи название предмета.');
 const duplicate=[...Object.values(base),...state.custom].find(x=>x.id!==editingItem&&normalize(x.name)===normalize(name));
 if(duplicate)return err('Предмет с таким названием уже есть в каталоге.');
 const id=editingItem||'own-'+unique(),wasEdit=Boolean(editingItem),add=!wasEdit&&$('addCurrent').checked;
 const item={id,name,icon:pickedIcon,keys:'',group:'Свои вещи'}, custom=wasEdit?state.custom.map(x=>x.id===id?item:x):[...state.custom,item];
 const ok=add?updateItems([...list().items,{id,packed:false,later:false}],{custom}):commit({...state,custom});
 if(!ok)return err('Не удалось сохранить предмет.');
 document.activeElement?.blur();resetOwn();renderCatalog();renderOwn();toast(wasEdit?'Предмет обновлён':add?'Добавлено в каталог и текущий список':'Добавлено в каталог');window.scrollTo(0,0);
};
$('toCatalog').onclick=()=>show('catalog');$('toPack').onclick=$('start').onclick=()=>{document.activeElement?.blur();show('pack');};
$('toOwn').onclick=()=>show('own');
$('toSettings').onclick=()=>{if(state.screen!=='settings')returnFromSettings=state.screen;show('settings');};
for(const input of document.querySelectorAll('input[name=theme]'))input.onchange=()=>{if(input.checked)setPreference('theme',input.value);};
$('packingMotion').onchange=e=>setPreference('motion',e.target.checked);
$('packingHaptics').onchange=e=>setPreference('haptics',e.target.checked);
$('listSelect').onchange=e=>switchList(e.target.value);$('newList').onclick=()=>modal('list');
$('custom').onclick=()=>{resetOwn($('find').value.trim().slice(0,60));ownScroll=0;show('own');$('ownName').focus();};
$('find').oninput=renderCatalog;$('only').onclick=()=>{mode=!mode;renderPack();};$('restart').onclick=()=>modal('reset');$('closeModal').onclick=$('cancelModal').onclick=()=>$('modal').close();
window.bagBack=()=>{if($('unpackDialog').open){$('unpackDialog').close();return true;}if($('modal').open){$('modal').close();return true;}if(state.screen==='settings'){show(returnFromSettings==='pack'&&!list().items.length?'catalog':returnFromSettings);return true;}if(state.screen!=='catalog'){show('catalog');return true;}return false;};
const reminderFormat=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const getReminder=id=>Number(native?.reminderTime?.(id)||0);
const pad=n=>String(n).padStart(2,'0');
const dateField=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
const clockField=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const weekdays=Array.from($('weekRow').querySelectorAll('input'));
function renderReminderForm(id){
 const selector=$('reminderList');selector.replaceChildren();
 for(const l of state.lists){const o=appendText(selector,'option',l.name);o.value=l.id;}
 selector.value=id;
 loadReminder();
}
function loadReminder(){
 const id=$('reminderList').value, when=getReminder(id);
 const rule=native?.reminderRule?.(id)||'';
 const chosen=new Date(when||Math.ceil((Date.now()+60*60*1000)/60000)*60000);
 const [days,mins]=rule.split(':').map(Number), isWeekly=Boolean(days);
 $('reminderMode').value=isWeekly?'weekly':'once';
 $('reminderDate').min=dateField(new Date());
 $('reminderDate').value=dateField(chosen);
 $('reminderClock').value=isWeekly?pad(Math.floor(mins/60))+':'+pad(mins%60):clockField(chosen);
 for(const d of weekdays)d.checked=isWeekly&&Boolean(days&(1<<Number(d.value)));
 $('reminderSummary').textContent=when?'Ближайшее напоминание: '+reminderFormat.format(when):'';
 $('reminderError').textContent='';
 updateRepeatMode();
 reminderControls();
}
function updateRepeatMode(){
 const weekly=$('reminderMode').value==='weekly';
 $('weekRow').hidden=!weekly;
 $('reminderDateRow').hidden=weekly;$('reminderDate').disabled=weekly;
 $('reminderError').textContent='';
}
function reminderControls(){
 if($('settingsScreen').hidden)return;
 const supported=Boolean(native?.saveReminder), allowed=supported&&native.reminderAllowed();
 const exact=supported&&native.reminderExact();
 $('reminderStatus').textContent=!supported?'Напоминания доступны в Android-приложении.':!allowed?'Сначала разреши уведомления в Android.':exact?'По местному времени телефона.':'Android может доставить уведомление позже. Для точного времени включи разрешение ниже.';
 $('reminderAllow').hidden=!supported||allowed;
 $('reminderExact').hidden=!allowed||exact;
 $('saveReminder').disabled=!allowed;
 $('deleteReminder').hidden=!getReminder($('reminderList').value);
 const when=getReminder($('reminderList').value);
 $('reminderSummary').textContent=when?'Ближайшее напоминание: '+reminderFormat.format(when):'';
}
$('reminderList').onchange=loadReminder;
$('reminderMode').onchange=updateRepeatMode;
$('reminderAllow').onclick=()=>native?.notificationSettings?.();
$('reminderExact').onclick=()=>native?.exactAlarmSettings?.();
$('reminderForm').onsubmit=e=>{
 e.preventDefault();
 const id=$('reminderList').value,time=$('reminderClock').value,wasSet=getReminder(id);
 const err=text=>$('reminderError').textContent=text;
 let saved;
 if($('reminderMode').value==='weekly'){
  const days=weekdays.reduce((mask,d)=>d.checked?mask|(1<<Number(d.value)):mask,0);
  if(!days)return err('Выбери хотя бы один день недели.');
  const [hours,minutes]=time.split(':').map(Number);
  saved=native?.saveWeekly?.(id,days,hours*60+minutes);
 }else{
  const date=$('reminderDate').value,d=new Date(date+'T'+time),when=d.getTime();
  if(!Number.isFinite(when)||when<=Date.now()||when-Date.now()>370*86400000)return err('Выбери дату и время в будущем, не дальше года.');
  if(dateField(d)!==date||clockField(d)!==time)return err('В это время часы переводятся. Выбери другое время.');
  saved=native?.saveReminder?.(id,when);
 }
 if(!saved){reminderControls();return err('Не удалось сохранить напоминание. Проверь разрешения.');}
 loadReminder();toast(wasSet?'Напоминание обновлено':'Напоминание сохранено');
};
$('deleteReminder').onclick=()=>{
 if(!native?.cancelReminder?.($('reminderList').value)){$('reminderError').textContent='Не удалось удалить напоминание.';return;}
 loadReminder();toast('Напоминание удалено');
};
window.bagRefreshReminders=reminderControls;
window.bagNoticeOpened=()=>{
 const id=native?.takeReminderList?.(), target=state.lists.find(l=>l.id===id);
 if(!target)return;
 if($('modal').open)$('modal').close();
 const screen=target.items.length?'pack':'catalog';
 if(!commit({...state,active:id,screen}))return;
 mode=false;$('find').value='';show(screen,false);window.scrollTo(0,0);
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)reminderControls();});
const unpackOptions=Array.from($('unpackForm').querySelectorAll('input[name=unpackMode]'));
function unpackFields(){
 const custom=unpackOptions[1].checked;
 $('unpackFields').hidden=!custom;$('unpackDate').required=custom;$('unpackClock').required=custom;
 $('unpackError').textContent='';
}
$('unpackOpen').onclick=()=>{
 refreshUnpacking(true);
 const current=list();
 if(!full(current.items)||!current.unpackAt)return;
 const chosen=new Date(Math.ceil(current.unpackAt/60000)*60000);
 unpackOptions[0].checked=!current.unpackCustom;unpackOptions[1].checked=!!current.unpackCustom;
 const defaultAt=current.packedAt+PACK_WINDOW;
 $('unpackDefaultTime').textContent=defaultAt<=Date.now()?'Это время уже прошло: распакуется сразу.':reminderFormat.format(defaultAt);
 $('unpackDate').min=dateField(new Date());$('unpackDate').value=dateField(chosen);$('unpackClock').value=clockField(chosen);
 unpackFields();$('unpackDialog').showModal();
};
for(const input of unpackOptions)input.onchange=unpackFields;
$('unpackClose').onclick=()=>$('unpackDialog').close();
function unpackNow(){
 if(!updateItems(list().items.map(i=>({...i,packed:false})))){$('unpackError').textContent='Не удалось сбросить отметки.';return;}
 $('unpackDialog').close();mode=false;renderPack();toast('Сумка распакована. Список на месте.');
}
$('unpackNow').onclick=unpackNow;
$('unpackForm').onsubmit=e=>{
 e.preventDefault();
 const current=list(),custom=unpackOptions[1].checked;
 if(!full(current.items))return $('unpackDialog').close();
 let when=current.packedAt+PACK_WINDOW;
 if(custom){
  const date=$('unpackDate').value,time=$('unpackClock').value,d=new Date(date+'T'+time);
  when=d.getTime();
  if(!Number.isFinite(when)||when<=Date.now()||when-Date.now()>370*86400000){$('unpackError').textContent='Выбери дату и время в будущем, не дальше года.';return;}
  if(dateField(d)!==date||clockField(d)!==time){$('unpackError').textContent='В это время часы переводятся. Выбери другое время.';return;}
 }
 if(!custom&&when<=Date.now())return unpackNow();
 if(!commit({...state,lists:state.lists.map(l=>l.id===current.id?{...l,unpackAt:when,unpackCustom:custom}:l)})){
  $('unpackError').textContent='Не удалось сохранить время.';return;
 }
 scheduleUnpack();$('unpackDialog').close();renderPack();toast('Время распаковки сохранено');
};
window.bagRefreshUnpacking=()=>refreshUnpacking(true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshUnpacking(true);});
refreshUnpacking();
const adSlot=$('adSlot');
let adFrame=0;
function refreshAd(){
 if(adFrame)return;
 adFrame=requestAnimationFrame(()=>{
  adFrame=0;
  const active=native?.adAvailable?.()===true;
  adSlot.hidden=!active;
  if(!active)return;
  const r=adSlot.getBoundingClientRect(), footer=document.querySelector('.catalog-bottom').getBoundingClientRect();
  const shown=!document.hidden&&!$('catalogScreen').hidden&&!document.querySelector('dialog[open]')&&
    r.width>0&&r.top>=0&&r.bottom<=Math.min(footer.top,innerHeight);
  native.placeAd(r.left,r.top,r.width,r.height,innerWidth,shown);
 });
}
window.bagRefreshAd=refreshAd;
window.bagCollapseAd=()=>{adSlot.hidden=true;refreshAd();};
if(native?.adAvailable?.()){
 $('privacyAds').hidden=false;
 addEventListener('scroll',refreshAd,{passive:true});addEventListener('resize',refreshAd);
 document.addEventListener('visibilitychange',refreshAd);
 if(window.ResizeObserver)new ResizeObserver(refreshAd).observe(document.querySelector('main'));
 const adObserver=new MutationObserver(refreshAd);
 for(const d of [$('catalogScreen'),...document.querySelectorAll('dialog')])adObserver.observe(d,{attributes:true,attributeFilter:['hidden','open']});
 refreshAd();
}
function exportBag(){
 if(!native?.saveBackup)return toast('Копирование доступно в приложении Android.');
 if(!writable)return toast('Списки не открылись. Не сохраняю пустую копию.');
 const data={format:'vse-zabyl-backup',version:1,lists:state.lists,custom:state.custom};
 native.saveBackup(JSON.stringify(data));
}
function addBackup(payload){
 const result=JSON.parse(payload);
 const bad=()=>{throw new Error('Invalid backup')};
 if(result?.format!=='vse-zabyl-backup'||result.version!==1||!Array.isArray(result.lists)||!Array.isArray(result.custom)||!result.lists.length||result.lists.length>300||result.custom.length>1200)bad();
 const validName=x=>typeof x==='string'&&x.trim().length>0&&x.length<=60;
 const validId=x=>typeof x==='string'&&/^[a-z0-9-]{1,60}$/.test(x);
 const custom=[...state.custom], newIds=new Map();
 for(const x of result.custom){
  if(!validId(x?.id)||!x.id.startsWith('own-')||!validName(x.name)||newIds.has(x.id))bad();
  const icon=iconsById.has(x.icon)||Object.hasOwnProperty.call(ICONS,x.icon)?x.icon:generalIcon;
  const same=custom.find(y=>y.name===x.name&&y.icon===icon);
  const id=same?same.id:'own-'+unique();newIds.set(x.id,id);
  if(!same)custom.push({id,name:x.name,icon,keys:'',group:'Свои вещи'});
 }
 const lists=[...state.lists], names=new Set(lists.map(l=>normalize(l.name)));
 let first=null;
 for(const x of result.lists){
  if(!validName(x?.name)||!Array.isArray(x.items)||x.items.length>1500)bad();
  const used=new Set();
  const items=x.items.map(k=>{
   if(!validId(k?.id))bad();
   const id=newIds.get(k.id)||(Object.hasOwnProperty.call(base,k.id)?k.id:null);
   if(!id||used.has(id))bad();
   used.add(id);return {id,packed:!!k.packed,later:!!k.later};
  });
  let name=x.name;
  for(let n=2;names.has(normalize(name));n++)name=x.name.slice(0,53)+' ('+n+')';
  names.add(normalize(name));
  const l=packingCycle({id:unique(),name,items,template:-1,packedAt:Number(x.packedAt)||0,unpackAt:Number(x.unpackAt)||0,unpackCustom:!!x.unpackCustom},Date.now());
  first??=l.id;lists.push(l);
 }
 if(!commit({...state,active:first,lists,custom}))throw new Error('Cannot save');
 mode=false;scheduleUnpack();
 renderCatalog();renderSettings();
 toast('Списки из копии добавлены.');
}
$('backupExport').onclick=exportBag;
$('backupImport').onclick=()=>native?.openBackup?native.openBackup():toast('Копирование доступно в приложении Android.');
window.bagBackupResult=(code,payload)=>{
 if(code==='export')return toast('Копия сохранена.');
 if(code!=='import')return toast('Не удалось прочитать или сохранить файл.');
 try{addBackup(payload);}catch{toast('Не удалось добавить списки. Проверь файл копии.');}
};
const initial=state.screen==='settings'?'settings':state.screen==='own'?'own':state.screen==='pack'&&list().items.length?'pack':'catalog';
if(initial==='catalog'&&state.screen!=='catalog')state={...state,screen:'catalog'};
renderCatalog();show(initial,false);window.bagNoticeOpened();
