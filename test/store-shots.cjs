const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
 const context=await browser.newContext({viewport:{width:360,height:640},deviceScaleFactor:3,isMobile:true,hasTouch:true,locale:'ru-RU',timezoneId:'Europe/Moscow',offline:true});
 await context.addInitScript(()=>{
  let data=JSON.stringify({version:1,active:'default',screen:'catalog',
   lists:[{id:'default',name:'На выходные',template:-1,items:[{id:'pass',packed:false,later:false},{id:'charger',packed:false,later:true},{id:'earbuds',packed:true,later:false},{id:'socks',packed:true,later:false}].map(x=>x.id==='earbuds'?{...x,id:'buds'}:x)}],
   custom:[],settings:{theme:'light'}});
  window.BagStore={read:()=>data,write:v=>(data=v,true),tick(){},reminderTime:()=>0,reminderAllowed:()=>true,reminderExact:()=>true,saveReminder:()=>true};
 });
 const p=await context.newPage();
 const art=await browser.newPage({viewport:{width:512,height:512}});await art.goto(pathToFileURL(path.resolve('store/icon.svg')).href);await art.screenshot({path:'store/icon-512.png'});await art.close();
 await p.goto(pathToFileURL(path.resolve('assets/index.html')).href);
 const shot=async n=>{await p.evaluate(()=>document.activeElement?.blur());await p.waitForTimeout(140);await p.screenshot({path:'store/screens/'+n+'.png',animations:'disabled'});};
 await p.locator('#find').fill('зарядка');await p.evaluate(()=>scrollTo(0,83));await shot('01-catalog');
 await p.locator('#toPack').tap();await shot('02-packing');
 await p.locator('#toOwn').tap();await p.locator('#ownName').fill('Клей для кукол');await p.locator('#findIcon').fill('коробка');
 await p.getByRole('button',{name:'Иконка: Коробка',exact:true}).tap();
 await p.locator('#ownForm').evaluate(el=>el.scrollIntoView({block:'start'}));await shot('03-custom-item');
 await p.locator('#toSettings').tap();await p.locator('#reminderMode').selectOption('weekly');
 await p.getByRole('checkbox',{name:'Вторник'}).check();await p.getByRole('checkbox',{name:'Четверг'}).check();await p.locator('#reminderClock').fill('18:45');
 await p.locator('.reminder-card').evaluate(el=>el.scrollIntoView({block:'start'}));await shot('04-reminders');
 console.log('Captured four actual interface views, 1080 × 1920.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
