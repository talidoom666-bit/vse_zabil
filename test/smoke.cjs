const {chromium,devices}=require('playwright');
const {strict:assert}=require('node:assert');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--no-sandbox']});
 try{
 const context=await browser.newContext({...devices['Pixel 5'],offline:true});
 await context.addInitScript(()=>{
  window.allowReminder=false;window.exactReminder=false;window.showAd=false;
  window.BagStore={
   read:()=>localStorage.getItem('mock-android-bag')||'',
   write:x=>{localStorage.setItem('mock-android-bag',x);return true;},
   tick:()=>window.haptics=(window.haptics||0)+1,
   applyLightBars:v=>window.bars=v,
   reminderTime:id=>Number(localStorage.getItem('reminder:'+id)||0),
   reminderAllowed:()=>window.allowReminder,reminderExact:()=>window.exactReminder,
   notificationSettings:()=>{window.allowReminder=true;window.bagRefreshReminders();},
   exactAlarmSettings:()=>{window.exactReminder=true;window.bagRefreshReminders();},
   reminderRule:id=>localStorage.getItem('rule:'+id)||'',
   adAvailable:()=>window.showAd,
   placeAd:(...args)=>{window.adArgs=args;},
   saveBackup:payload=>window.copyPayload=payload,
   openBackup:()=>{window.backupPicker=true;},
   saveReminder:(id,when)=>{if(!window.allowReminder)return false;localStorage.setItem('reminder:'+id,String(when));localStorage.removeItem('rule:'+id);return true;},
   saveWeekly:(id,days,minutes)=>{if(!window.allowReminder||!days)return false;localStorage.setItem('reminder:'+id,String(Date.now()+3600000));localStorage.setItem('rule:'+id,days+':'+minutes);return true;},
   cancelReminder:id=>{localStorage.removeItem('reminder:'+id);localStorage.removeItem('rule:'+id);return true;},
   takeReminderList:()=>{const id=sessionStorage.getItem('open-reminder');sessionStorage.removeItem('open-reminder');return id||'';}
  };
 });
 const p=await context.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(pathToFileURL(path.resolve('assets/index.html')).href);
 assert.ok(await p.locator('#start').isDisabled());
 assert.equal(await p.locator('#catalog .pic').count(),0);
 assert.ok(await p.locator('#catalog details').count()>2);
 assert.equal(await p.locator('#catalog details[open]').count(),0);
 const category=p.locator('#catalog details').filter({hasText:'Кошелёк'});
 await category.locator('summary').tap();assert.equal(await category.getAttribute('open'),'');
 await category.locator('summary').tap();assert.equal(await category.getAttribute('open'),null);
 await p.locator('#toSettings').tap();assert.ok(await p.locator('#themeDark').isChecked());
 await p.getByText('Светлая',{exact:true}).tap();
 assert.equal(await p.locator('html').getAttribute('data-theme'),'light');assert.equal(await p.evaluate(()=>window.bars),true);
 await p.locator('#packingMotion').uncheck();await p.locator('#packingHaptics').uncheck();
 await p.screenshot({path:'build/settings-light.png',animations:'disabled'});
 await p.reload();
 assert.ok(await p.locator('#settingsScreen').isVisible());assert.ok(await p.locator('#themeLight').isChecked());
 assert.equal(await p.locator('#packingMotion').isChecked(),false);assert.equal(await p.locator('#packingHaptics').isChecked(),false);
 await p.emulateMedia({colorScheme:'dark'});await p.getByText('Как в телефоне',{exact:true}).tap();await p.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
 await p.emulateMedia({colorScheme:'light'});await p.waitForFunction(()=>document.documentElement.dataset.theme==='light');
 await p.getByText('Тёмная',{exact:true}).tap();assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
 await p.getByText('Светлая',{exact:true}).tap();
 await p.locator('#toCatalog').tap();assert.equal(await p.locator('#catalog details[open]').count(),0);
 await p.screenshot({path:'build/catalog-light.png',animations:'disabled'});
 await p.locator('#find').fill('кошелек');await p.getByRole('button',{name:'Кошелёк, добавить'}).tap();
 await p.locator('#find').fill('зарядка');await p.getByRole('button',{name:'Зарядка, добавить'}).tap();
 await p.locator('#find').fill('Клей для кукол');await p.locator('#custom').tap();
 assert.ok(await p.locator('#ownScreen').isVisible());
 assert.equal(await p.locator('#ownName').inputValue(),'Клей для кукол');
 assert.equal(await p.locator('#icons button').count(),124);
 await p.locator('#findIcon').fill('коробка');
 await p.getByRole('button',{name:'Иконка: Коробка',exact:true}).tap();
 assert.equal(await p.locator('#previewIcon').innerText(),'Коробка');
 await p.screenshot({path:'build/own-preview.png',animations:'disabled'});
 await p.locator('#saveOwn').tap();
 assert.match(await p.locator('#myItems').innerText(),/Клей для кукол/);
 await p.locator('#toCatalog').tap();
 assert.equal(await p.locator('#pickTotal').innerText(),'3 вещи');
 await p.locator('#selection').evaluate(e=>e.open=true);
 assert.ok(await p.locator('#catalogScreen img.day-sketch').isVisible());
 assert.ok(await p.locator('#catalogScreen img.day-sketch').evaluate(e=>e.complete&&e.naturalWidth>0));
 assert.equal(await p.locator('#catalogScreen img:not(.day-sketch)').isVisible(),false);
 const later=p.getByRole('button',{name:'Перед выходом: Зарядка'});await later.tap();
 assert.equal(await later.getAttribute('aria-pressed'),'true');
 await p.screenshot({path:'build/catalog-preview.png',animations:'disabled'});
 await p.locator('#start').tap();
 assert.equal(await p.locator('#tray .tile').count(),3);
 assert.equal(await p.locator('#tray .pic').count(),3);
 assert.match(await p.locator('#tray .tile').last().innerText(),/Зарядка/);
 assert.equal(await p.locator('#tray .later').count(),1);
 assert.ok(await p.locator('#bag').isVisible());
 await p.getByRole('button',{name:'Положить: Кошелёк'}).tap();
 assert.equal(await p.locator('#progressText').innerText(),'1 из 3');
 assert.equal(await p.locator('.fly').count(),0);
 assert.equal(await p.evaluate(()=>window.haptics||0),0);
 await p.locator('#toSettings').tap();await p.locator('#packingHaptics').check();await p.locator('#packingMotion').check();
 assert.equal(await p.evaluate(()=>window.bagBack()),true);
 assert.ok(await p.locator('#packScreen').isVisible());
 assert.equal(await p.locator('#packed .pic').count(),1);
 await p.locator('#only').tap();
 assert.equal(await p.locator('#packed').isVisible(),false);
 assert.equal(await p.locator('#tray .tile').count(),2);
 await p.locator('#only').tap();
 await p.screenshot({path:'build/packing-preview.png',animations:'disabled'});
 await p.reload();
 assert.ok(await p.locator('#packScreen').isVisible());
 assert.equal(await p.locator('#progressText').innerText(),'1 из 3');
 await p.getByRole('button',{name:'Достать: Кошелёк'}).tap();
 assert.equal(await p.locator('#progressText').innerText(),'0 из 3');
 for(const name of ['Кошелёк','Клей для кукол','Зарядка'])await p.getByRole('button',{name:new RegExp('^Положить: '+name)}).tap();
 assert.equal(await p.evaluate(()=>window.haptics),3);
 assert.ok(await p.locator('#allSet').isVisible());assert.equal(await p.locator('#progressText').innerText(),'3 из 3');
 assert.match(await p.locator('#unpackStatus').innerText(),/Распаковка:/);
 const fullCycle=await p.evaluate(()=>{const s=JSON.parse(window.BagStore.read());return s.lists.find(l=>l.id===s.active);});
 assert.equal(fullCycle.unpackAt-fullCycle.packedAt,8*3600000);
 await p.locator('#unpackOpen').tap();await p.locator('#unpackNow').tap();
 assert.equal(await p.locator('#progressText').innerText(),'0 из 3');
 assert.equal(await p.locator('#tray .later').count(),1);
 await p.locator('#toCatalog').tap();
 await p.getByRole('button',{name:'+ На тренировку',exact:true}).tap();assert.equal(await p.locator('#pickTotal').innerText(),'6 вещей');
 await p.getByRole('button',{name:'+ На тренировку',exact:true}).tap();assert.equal(await p.locator('#listSelect option').count(),2);
 await p.locator('#newList').tap();await p.locator('#modalInput').fill('На дачу');await p.locator('#submitModal').tap();
 assert.equal(await p.locator('#pickTotal').innerText(),'0 вещей');
 await p.locator('#listSelect').selectOption({label:'Мой список'});assert.equal(await p.locator('#pickTotal').innerText(),'3 вещи');
 await p.locator('#find').fill('несуществующее');assert.match(await p.locator('#catalog').innerText(),/Нет совпадений/);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
 await p.locator('#toOwn').tap();
 assert.equal(await p.locator('#icons button').count(),124);
 await p.getByRole('button',{name:'Еда и напитки',exact:true}).tap();
 assert.ok(await p.locator('#icons button').count()<124);
 await p.locator('#ownName').fill('Своё печенье');
 await p.locator('#findIcon').fill('печенье');
 await p.getByRole('button',{name:'Иконка: Печенье',exact:true}).tap();
 await p.locator('#addCurrent').uncheck();
 await p.locator('#saveOwn').tap();
 await p.locator('#toCatalog').tap();
 assert.equal(await p.locator('#pickTotal').innerText(),'3 вещи');
 await p.locator('#toOwn').tap();
 await p.getByRole('button',{name:'Изменить: Своё печенье',exact:true}).tap();
 await p.locator('#ownName').fill('Печенье для друзей');
 await p.locator('#saveOwn').tap();
 await p.reload();
 assert.ok(await p.locator('#ownScreen').isVisible());
 assert.match(await p.locator('#myItems').innerText(),/Печенье для друзей/);
 await p.locator('#toCatalog').tap();
 assert.equal(await p.locator('#catalogReminder, #packReminder').count(),0);
 await p.locator('#toSettings').tap();
 assert.ok(await p.locator('#saveReminder').isDisabled());
 assert.match(await p.locator('#reminderStatus').innerText(),/разреши уведомления/);
 await p.locator('#reminderAllow').tap();
 assert.match(await p.locator('#reminderStatus').innerText(),/может доставить уведомление позже/);
 await p.locator('#reminderExact').tap();assert.equal(await p.locator('#reminderExact').isVisible(),false);
 await p.locator('#saveReminder').tap();
 assert.match(await p.locator('#reminderSummary').innerText(),/Ближайшее напоминание:/);
 const firstReminder=await p.evaluate(()=>window.BagStore.reminderTime('default'));
 assert.ok(firstReminder>Date.now());
 await p.locator('#reminderList').selectOption({label:'На дачу'});
 assert.equal(await p.locator('#reminderSummary').innerText(),'');
 await p.locator('#reminderMode').selectOption('weekly');
 assert.equal(await p.locator('#reminderDate').isVisible(),false);
 await p.locator('#reminderClock').fill('18:45');
 await p.locator('#saveReminder').tap();assert.match(await p.locator('#reminderError').innerText(),/хотя бы один день/);
 await p.getByRole('checkbox',{name:'Вторник'}).check();
 await p.getByRole('checkbox',{name:'Четверг'}).check();
 await p.locator('#saveReminder').tap();
 const other=await p.locator('#reminderList').inputValue();
 assert.equal(await p.evaluate(id=>window.BagStore.reminderRule(id),other),'10:1125');
 assert.equal(await p.evaluate(()=>window.BagStore.reminderTime('default')),firstReminder);
 await p.locator('#weekRow').scrollIntoViewIfNeeded();
 await p.screenshot({path:'build/weekly-light.png',animations:'disabled'});
 await p.reload();
 await p.locator('#reminderList').selectOption({label:'На дачу'});
 assert.equal(await p.locator('#reminderMode').inputValue(),'weekly');
 assert.equal(await p.locator('#reminderClock').inputValue(),'18:45');
 assert.ok(await p.getByRole('checkbox',{name:'Вторник'}).isChecked());
 assert.ok(await p.getByRole('checkbox',{name:'Четверг'}).isChecked());
 assert.equal(await p.getByRole('checkbox',{name:'Суббота'}).isChecked(),false);
 await p.locator('#deleteReminder').tap();
 assert.equal(await p.evaluate(id=>window.BagStore.reminderRule(id),other),'');
 assert.equal(await p.evaluate(id=>window.BagStore.reminderTime(id),other),0);
 await p.evaluate(()=>sessionStorage.setItem('open-reminder','default'));await p.reload();
 assert.ok(await p.locator('#packScreen').isVisible());
 assert.equal(await p.locator('#packTitle').innerText(),'Мой список');
 await p.locator('#toSettings').tap();
 assert.equal(await p.locator('#reminderMode').inputValue(),'once');
 assert.equal(await p.evaluate(()=>window.BagStore.reminderTime('default')),firstReminder);
 assert.equal(await p.locator('#adSlot').isVisible(),false);
 await p.locator('#backupExport').tap();
 const exported=await p.evaluate(()=>window.copyPayload);
 assert.equal(JSON.parse(exported).format,'vse-zabyl-backup');
 await p.locator('#backupImport').tap();assert.equal(await p.evaluate(()=>window.backupPicker),true);
 await p.evaluate(()=>window.bagBackupResult('import','{"format":"unrelated"}'));
 assert.match(await p.locator('#toast').innerText(),/Проверь файл/);
 await p.evaluate(v=>window.bagBackupResult('import',v),exported);
 assert.match(await p.locator('#toast').innerText(),/добавлены/);
 await p.locator('#toCatalog').tap();
 assert.equal(await p.locator('#listSelect option').count(),6);
 assert.ok(await p.locator('#listSelect option').filter({hasText:'Мой список (2)'}).count());
 // Native advertising hook: layout and no-fill hiding, without requesting an ad.
 await p.evaluate(()=>{window.showAd=true;window.bagRefreshAd();});
 await p.waitForFunction(()=>window.adArgs?.[5]===true);
 const slot=p.locator('#adSlot');
 assert.equal((await slot.boundingBox()).height,60);
 assert.ok(await slot.evaluate(el=>el.nextElementSibling.classList.contains('catalog-title')));
 await p.evaluate(()=>{window.showAd=false;window.bagCollapseAd();});
 assert.equal(await slot.isVisible(),false);
 assert.deepEqual(errs,[]);
 const old=await browser.newContext({...devices['Pixel 5'],offline:true});
 await old.addInitScript(()=>{const data={version:1,active:'default',screen:'pack',lists:[{id:'default',name:'Старый список',items:[{id:'keys',packed:true,later:false},{id:'own-old',packed:false,later:true}],template:-1}],custom:[{id:'own-old',name:'Моя коробка',icon:'box',keys:'',group:'Свои вещи'}]}; window.BagStore={read:()=>JSON.stringify(data),write:()=>true,tick:()=>{}};});
 const q=await old.newPage();await q.goto(pathToFileURL(path.resolve('assets/index.html')).href);
 assert.equal(await q.locator('html').getAttribute('data-theme'),'dark');
 assert.equal(await q.locator('#progressText').innerText(),'1 из 2');
 assert.equal(await q.locator('#packTitle').innerText(),'Старый список');
 assert.equal(await q.locator('#tray .later .pic').count(),1);
 const lifecycle=await browser.newContext({...devices['Pixel 5'],offline:true});
 await lifecycle.addInitScript(()=>{
  const real=Date;
  const next=()=>real.now()+Number(sessionStorage.getItem('clockShift')||0);
  window.Date=class extends real{constructor(...a){super(...(a.length?a:[next()]));}static now(){return next();}};
  const data={version:1,active:'default',screen:'catalog',lists:[
   {id:'default',name:'В лес',items:[{id:'keys',packed:false,later:true}],template:-1},
   {id:'other',name:'На охоту за смыслом',items:[{id:'phone',packed:true,later:false}],template:-1}
  ],custom:[]};
  window.BagStore={read:()=>localStorage.getItem('s')||JSON.stringify(data),write:v=>{localStorage.setItem('s',v);return true;},tick:()=>{}};
 });
 const x=await lifecycle.newPage();await x.goto(pathToFileURL(path.resolve('assets/index.html')).href);
 const far=x.locator('#catalog details').filter({has:x.getByText('А ещё…',{exact:true})});
 assert.equal(await far.getAttribute('open'),null);
 await far.locator('summary').tap();
 for(const n of ['Голова','Смысл жизни','Несметные богатства','Гномик с фонарём','Секира','Запасные нервы','Сова для натягивания на глобус']){
  assert.ok(await far.getByRole('button',{name:n+', добавить',exact:true}).isVisible());
 }
 await x.locator('#find').fill('фонарем');await x.getByRole('button',{name:'Гномик с фонарём, добавить'}).tap();
 await x.locator('#start').tap();
 assert.equal(await x.locator('#tray .pic').count(),2);
 await x.getByRole('button',{name:'Положить: Гномик с фонарём'}).tap();
 await x.getByRole('button',{name:/^Положить: Ключи/}).tap();
 const beforeCustom=await x.evaluate(()=>JSON.parse(window.BagStore.read()).lists[0]);
 assert.equal(beforeCustom.unpackAt-beforeCustom.packedAt,8*3600000);
 await x.locator('#unpackOpen').tap();
 await x.getByRole('radio',{name:'Выбрать время'}).check();
 const future=await x.evaluate(()=>{const d=new Date(Math.ceil((Date.now()+11*3600000)/60000)*60000);return [dateField(d),clockField(d),d.getTime()];});
 await x.locator('#unpackDate').fill(future[0]);await x.locator('#unpackClock').fill(future[1]);await x.locator('#unpackSave').tap();
 assert.equal(await x.evaluate(()=>JSON.parse(window.BagStore.read()).lists[0].unpackAt),future[2]);
 await x.locator('#unpackOpen').tap();assert.ok(await x.getByRole('radio',{name:'Выбрать время'}).isChecked());
 await x.screenshot({path:'build/unpack-preview.png',animations:'disabled'});
 await x.locator('#unpackClose').tap();
 // Default time has passed; the custom cycle remains packed. The other list resets independently.
 await x.evaluate(()=>{sessionStorage.setItem('clockShift',String(9*3600000));window.bagRefreshUnpacking();});
 assert.equal(await x.locator('#progressText').innerText(),'2 из 2');
 assert.equal(await x.evaluate(()=>JSON.parse(window.BagStore.read()).lists[1].items[0].packed),false);
 // Relaunch after custom deadline, preserving selections and last-minute marks.
 await x.evaluate(()=>sessionStorage.setItem('clockShift',String(12*3600000)));await x.reload();
 assert.equal(await x.locator('#progressText').innerText(),'0 из 2');
 assert.equal(await x.locator('#tray .later').count(),1);
 assert.equal(await x.locator('#unpackOpen').isVisible(),false);
 await x.getByRole('button',{name:/^Положить: Ключи/}).tap();
 await x.getByRole('button',{name:'Положить: Гномик с фонарём'}).tap();
 await x.evaluate(()=>{sessionStorage.setItem('clockShift',String(20*3600000+1000));window.bagRefreshUnpacking();});
 assert.equal(await x.locator('#progressText').innerText(),'0 из 2');

 assert.match(await q.locator('#tray').innerText(),/Моя коробка/);

 console.log('PASS: 60dp-equivalent ad slot/collapse; file backup/mock-picker round trip, 8-hour unpack, custom time, per-list expiry on resume/relaunch, joke catalog; reminders moved to Settings; mocked permissions, weekly/day validation, per-list persistence, one-time preservation, cancel and notification routing; persisted themes, system theme changes, collapsed catalog groups, motion and haptics, offline 393px Android-sized viewport, text search and ё, custom illustrated item, last-minute mark, separate screens, pack/unpack, focus on remaining, persisted progress, completion, restart, reusable lists, 124 categorized icons, own item edits, old data migration.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
