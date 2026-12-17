'use strict';
const ICONS={
 keys:['#f5cb6a','<circle cx="23" cy="24" r="13"/><circle cx="23" cy="24" r="5" fill="#fff9e9"/><path d="M33 33l20 20 7-7-5-5-4 4-5-5 4-4-10-10"/>'],
 phone:['#9cc9e0','<rect x="17" y="7" width="30" height="50" rx="8"/><rect x="22" y="14" width="20" height="31" rx="2" fill="#eaf7fb"/><path d="M29 51h6"/>'],
 wallet:['#f1a18b','<path d="M13 21l31-11 5 15" fill="#fbe0bb"/><rect x="8" y="20" width="48" height="33" rx="8"/><rect x="39" y="30" width="18" height="14" rx="5" fill="#ffd7bc"/><circle cx="46" cy="37" r="1.5" fill="#294339"/>'],
 charger:['#c6b7ed','<rect x="15" y="23" width="31" height="26" rx="7"/><path d="M24 23V12m12 11V12m-5 37v6q0 5 6 5h11m-20-26 7 0-5 7"/>'],
 cable:['#c6b7ed','<path d="M18 20v17q0 12 12 12t12-12V21" fill="none" stroke-width="4"/><rect x="12" y="9" width="12" height="14" rx="3"/><rect x="36" y="9" width="12" height="14" rx="3"/><path d="M15 5h6v4h-6zM39 5h6v4h-6z" fill="#e9ddff"/>'],
 earbuds:['#ffc2bc','<path d="M14 28a18 18 0 0 1 36 0v15" fill="none" stroke-width="4"/><rect x="10" y="28" width="13" height="23" rx="5"/><rect x="41" y="28" width="13" height="23" rx="5"/><path d="M41 49q-8 9-17 4" fill="none"/>'],
 water:['#a5cfdd','<path d="M26 16h12v8q8 6 8 14v15q0 5-6 5H24q-6 0-6-5V38q0-8 8-14z"/><rect x="24" y="8" width="16" height="10" rx="3" fill="#5c7495"/><path d="M18 40q9-5 14 0t14 0v8H18z" fill="#e7f7ff"/>'],
 food:['#eeb188','<rect x="10" y="26" width="44" height="27" rx="7"/><rect x="8" y="19" width="48" height="12" rx="4" fill="#ffdd7d"/><path d="M26 36h12v6H26z" fill="#fff5dd"/>'],
 passport:['#eb9f9b','<rect x="15" y="8" width="34" height="49" rx="5"/><circle cx="32" cy="33" r="10" fill="#ffdfae"/><path d="M32 23q-9 10 0 20 9-10 0-20m-10 10h20M23 15h18" fill="none"/>'],
 papers:['#a2cde1','<path d="M14 23V13q0-5 5-5h18l12 12v31q0 5-5 5H19q-5 0-5-5z"/><path d="M37 8v12h12M21 31h20m-20 8h20m-20 8h12" fill="none"/>'],
 umbrella:['#ed9c87','<path d="M8 32q2-19 24-19t24 19Q50 25 44 32Q38 25 32 32Q26 25 20 32Q14 25 8 32Z"/><path d="M32 8v5m0 20v19a6 6 0 0 0 12 0" fill="none" stroke-width="3"/>'],
 glasses:['#9acfd9','<path d="M8 28h48M26 34q6-6 12 0" fill="none"/><rect x="8" y="28" width="19" height="15" rx="6"/><rect x="37" y="28" width="19" height="15" rx="6"/><path d="m13 34 8-3m21 3 8-3" stroke="#fcffff"/>'],
 shoe:['#9fb7d2','<path d="M12 32q13 2 17-11l10 4 3 10 13 6q5 3 3 8H11q-5-3-3-10z"/><path d="M8 49h50v6H9z" fill="#fff5dc"/><path d="m29 34 9-4m-6 9 9-4" fill="none"/>'],
 shirt:['#b7c8db','<path d="m22 13-16 9 6 14 9-4v24h22V32l9 4 6-14-16-9q-10 13-20 0Z"/><path d="M22 13q10 6 20 0" fill="none"/>'],
 socks:['#f1bd76','<path d="M17 11h20v24l13 7q8 6 2 13l-6 3q-5 1-9-2L17 43z"/><path d="M17 11h20v9H17zm31 30 5 3q7 8-2 12l-7 1-4-5z" fill="#fff2ab"/>'],
 towel:['#edacc6','<rect x="12" y="12" width="40" height="43" rx="7"/><path d="M16 40h32m-32 6h32" fill="none" stroke="#fff2f8" stroke-width="3"/><path d="M19 54v4m9-4v4m9-4v4m9-4v4"/>'],
 brush:['#a7c3d6','<path d="M26 21h7v33a4 4 0 0 1-8 0z"/><rect x="24" y="7" width="12" height="18" rx="3" fill="#cdebe7"/><path d="M29 11h7m-7 5h7m-7 5h7"/>'],
 medicine:['#e7a5a9','<rect x="11" y="24" width="42" height="29" rx="7"/><path d="M23 24v-6q0-4 4-4h10q4 0 4 4v6" fill="none"/><path d="M29 30h6v6h6v6h-6v6h-6v-6h-6v-6h6z" fill="#fff5ec" stroke="none"/>'],
 cream:['#f5ce83','<path d="M19 12h26l-4 35H23z"/><rect x="23" y="47" width="18" height="9" rx="2" fill="#fff2e0"/><circle cx="32" cy="30" r="5" fill="#fff6de"/><path d="M32 20v2m0 16v2m-10-10h2m16 0h2"/>'],
 laptop:['#a2b3d9','<rect x="12" y="10" width="40" height="33" rx="4"/><rect x="17" y="15" width="30" height="22" rx="2" fill="#e3edff"/><path d="M12 43h40l7 10H5z"/><path d="M26 48h12"/>'],
 book:['#ecaa92','<path d="M32 16Q18 7 7 15v35q14-5 25 2 11-7 25-2V15q-11-8-25 1Z"/><path d="M32 16v36m-20-28q8-2 15 2m10 0q7-4 15-2m-40 8q8-2 15 2m10 0q7-4 15-2" fill="none"/>'],
 pen:['#f5ca79','<path d="m10 47 28-29 10 10-28 29-11 1z"/><path d="m38 18 6-6q3-3 6 0l4 4q3 3 0 6l-6 6z" fill="#eda3bb"/><path d="m10 47 10 10-11 1z" fill="#fff0bd"/>'],
 scissors:['#ecb3da','<circle cx="16" cy="43" r="8"/><circle cx="47" cy="43" r="8"/><path d="m22 38 22-26 6-2-4 12-24 19m19-3L19 12l-6-2 4 12 24 19" fill="#dbe4f3"/>'],
 doll:['#eeb1be','<path d="M19 29q-5-7 0-16 5-8 13-8t13 8q5 9 0 16z" fill="#b68e79"/><circle cx="32" cy="22" r="11" fill="#f8d7b6"/><path d="m26 34-10 16h32L38 34zM28 50v8m8-8v8m-11-23-8 4m22-4 8 4"/><path d="M28 21h.3m7.4 0h.3m-7 5q3 2 6 0" fill="none"/>'],
 box:['#eab581','<path d="m8 22 24-11 24 11v28L32 61 8 50z"/><path d="m8 22 24 11 24-11M32 33v28M21 16l25 11v11l-8 4V31L13 20" fill="#f6dbac"/>'],
 sign:['#f6ce76','<rect x="9" y="12" width="46" height="34" rx="5"/><path d="M32 46v13M19 59h26M18 23h28m-28 7h20m-20 7h25" fill="none"/>'],
 cloth:['#a1b4cb','<path d="M14 15h33l9 39H8z"/><path d="M20 17l-3 34m14-34v34m12-34 4 34" stroke="#f6fff1" stroke-width="3" fill="none"/>'],
 bag:['#f0c876','<path d="M23 24v-6a9 9 0 0 1 18 0v6" fill="none" stroke-width="3"/><path d="M13 22h38l5 32H8z"/><path d="M20 35h24v13H20z" fill="#fff0be"/>'],
 camera:['#b8b2e2','<path d="M11 22h12l4-7h12l4 7h10q5 0 5 5v21q0 5-5 5H11q-5 0-5-5V27q0-5 5-5z"/><circle cx="32" cy="36" r="10" fill="#e6f4f6"/><path d="M46 28h5"/>'],
 gift:['#eea292','<rect x="12" y="29" width="40" height="27" rx="2"/><rect x="9" y="22" width="46" height="10" rx="2" fill="#fac5ad"/><path d="M32 23v32m0-34q-3-17-12-13-7 5 12 13 3-17 12-13 7 5-12 13" fill="none"/>'],
 ticket:['#bdc9dc','<path d="M8 18h48v10a5 5 0 0 0 0 10v9H8v-9a5 5 0 0 0 0-10z"/><path d="M41 20v5m0 6v5m0 6v4m-25-16h16m-16 7h12" fill="none"/>'],
 battery:['#acbccc','<rect x="14" y="15" width="35" height="39" rx="7"/><path d="M23 15v-5h17v5M33 23l-6 12h10l-6 11" fill="none"/>'],
 hanger:['#c2afdc','<path d="M32 23v-3q9-4 7-10-4-8-12-2m5 15-23 14q-7 6 2 9h42q9-3 2-9z"/>'],
 jokeHead:['#efc1a8','<path d="M17 33q-6-21 7-25 13-7 23 5 5 7 3 19l-4 3v10q-5 5-12 5v8H22V46q-5-5-5-13Z"/><path d="M17 28q8 2 13-10 5 7 20 7 1-14-10-19-14-5-23 5-5 6 0 17Z" fill="#9a7d99"/><path d="M29 36h.6m11 0h.6m-10 7q4 3 8 0" fill="none"/>'],
 jokeMeaning:['#d4c6ec','<circle cx="32" cy="32" r="22"/><path d="M24 25q0-7 8-7 8 0 8 7 0 5-6 7-2 2-2 6" fill="none" stroke-width="3"/><circle cx="32" cy="45" r="1.6" fill="#2d4056"/><path d="M55 8v10m-5-5h10M8 47v9m-4-4h8" stroke="#7186a1"/>'],
 jokeTreasure:['#c39376','<path d="M8 29V23Q9 11 22 11h20q12 0 14 12v6"/><path d="M9 33h46v18q0 4-4 4H13q-4 0-4-4Z"/><path d="M8 27h48v10H8zM27 29h10v15H27z" fill="#f3ce77"/><path d="M17 39v14m30-14v14M19 13v13m26-13v13" fill="none"/>'],
 jokeGnome:['#aac4de','<path d="M10 56q1-12 11-16h10q10 3 12 16z"/><path d="M17 31 30 7l13 24q-15 4-26 0z" fill="#aa8dbb"/><path d="M18 32q-1 16 11 20 12-6 12-19z" fill="#f5eee4"/><circle cx="29" cy="35" r="4" fill="#f3bd9e"/><path d="M47 36v-4q0-5 5-5t5 5v4" fill="none"/><path d="m44 39 5-5h7l5 5v15H44z" fill="#fbe39e"/><path d="M44 40h17m-11 0v13m6-13v13" fill="none"/>'],
 jokeAxe:['#b9cfdf','<path d="M15 54 41 16l7 5-26 38z" fill="#b9957d"/><path d="M24 9q13 6 27 2 1 11-3 21-8-7-17-5-9 3-14 3-1-12 7-21z"/><path d="M21 25q9-1 15-6" fill="none"/>'],
 jokeNerves:['#f5c29f','<rect x="14" y="17" width="36" height="37" rx="8"/><path d="M25 17v-6h14v6m-18 17h22m-21 6h12" fill="none"/><path d="M25 28h14v18H25z" fill="#fff1d2"/><path d="m33 30-4 7h6l-4 7" fill="none"/>'],
 jokeOwl:['#cbb9dd','<path d="M17 15l9 5h12l9-5v12q10 24-15 28Q7 51 17 27z"/><circle cx="25" cy="31" r="8" fill="#fff2d6"/><circle cx="40" cy="31" r="8" fill="#fff2d6"/><path d="M25 31h.4m14.6 0h.4m-10 7 2 4 2-4m-13 9q12 11 25-2M9 48h46m-4-6v10" fill="none"/>'],
 item:['#eacda9','<rect x="13" y="13" width="38" height="38" rx="9"/><path d="M23 32h18m-9-9v18" fill="none"/>']
};
const GROUPS=[
 ['Под рукой',[
  ['keys','Ключи','keys','дом машина брелок'],
  ['phone','Телефон','phone','смартфон мобильный'],
  ['wallet','Кошелёк','wallet','деньги наличные карты'],
  ['pass','Паспорт','passport','удостоверение загран документы'],
  ['paper','Документы','papers','бумаги договор'],
  ['card','Проездной','ticket','карта автобус метро билет'],
  ['glasses','Очки','glasses','футляр солнечные'],
  ['umbrella','Зонт','umbrella','дождь зонтик'],
  ['bag','Шопер','bag','пакет сумка'],
  ['med','Лекарства','medicine','аптечка таблетки']
 ]],
 ['Техника',[
  ['charger','Зарядка','charger','провод кабель адаптер зарядное'],
  ['cable','Кабель USB','cable','провод type c usb'],
  ['buds','Наушники','earbuds','гарнитура'],
  ['power','Пауэрбанк','battery','powerbank аккумулятор батарея'],
  ['laptop','Ноутбук','laptop','компьютер планшет'],
  ['camera','Камера','camera','фотоаппарат']
 ]],
 ['Одежда и уход',[
  ['shoes','Кроссовки','shoe','обувь кеды'],
  ['shirt','Футболка','shirt','сменная одежда майка'],
  ['socks','Носки','socks','сменные одежда'],
  ['towel','Полотенце','towel','душ спорт'],
  ['brush','Зубная щётка','brush','гигиена паста щетка'],
  ['cream','Крем SPF','cream','солнцезащитный косметика'],
  ['jacket','Кофта','hanger','теплая свитер куртка']
 ]],
 ['Еда и вода',[
  ['water','Бутылка воды','water','напиток питье термос'],
  ['food','Контейнер с едой','food','ланч перекус обед холодильник'],
  ['snack','Перекус','food','еда бутерброд батончик']
 ]],
 ['Работа и ярмарка',[
  ['notebook','Блокнот','book','тетрадь записи'],
  ['pen','Ручка','pen','карандаш маркер'],
  ['dolls','Куклы','doll','фигурки bjd работы'],
  ['display','Подставки и крючки','hanger','подвес выставка решетка крепление'],
  ['prices','Ценники','sign','табличка бирки карточки'],
  ['wrap','Упаковка','box','коробки пакеты'],
  ['cloth','Скатерть','cloth','ткань декор'],
  ['scissors','Ножницы','scissors','резать'],
  ['gift','Подарок','gift','сувенир']
 ]],
 ['А ещё…',[
  ['joke-head','Голова','jokeHead','взять голову мозг'],
  ['joke-meaning','Смысл жизни','jokeMeaning','ответ 42 философия'],
  ['joke-treasure','Несметные богатства','jokeTreasure','золото сокровища сундук'],
  ['joke-gnome','Гномик с фонарём','jokeGnome','гном фонарь свет'],
  ['joke-axe','Секира','jokeAxe','топор артефакт'],
  ['joke-nerves','Запасные нервы','jokeNerves','терпение спокойствие'],
  ['joke-owl','Сова для натягивания на глобус','jokeOwl','совушка аргумент прогноз верно']
 ]]
];
const PRESETS=[
 ['На каждый день',['keys','phone','wallet','buds','water']],
 ['На тренировку',['shoes','shirt','socks','towel','water','buds']],
 ['На выходные',['pass','keys','wallet','charger','water','brush','shirt','socks']],
 ['На ярмарку',['dolls','display','prices','wrap','cloth','scissors','charger','water']]
];
