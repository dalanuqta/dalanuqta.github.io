/* DalaNuqta — dalada nuqta, atribut va rasm yig'ish. Avval hamma narsa shu qurilmada (IndexedDB) saqlanadi, Google bilan kirilgan bo'lsa bazaga o'zi yuboriladi (sync). */
(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tT;const toast=(m,t=2600)=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>e.classList.remove('on'),t);};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const p2=n=>String(n).padStart(2,'0'),dD=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());},dT=t=>{const d=new Date(t);return p2(d.getHours())+':'+p2(d.getMinutes());};

/* ---------- baza ---------- */
const DB=new Promise((ok,no)=>{const r=indexedDB.open('dalanuqta',2);r.onupgradeneeded=e=>{const d=r.result;if(e.oldVersion<1){d.createObjectStore('points',{keyPath:'id'});d.createObjectStore('photos',{keyPath:'id'});d.createObjectStore('kv');}if(e.oldVersion<2)d.createObjectStore('projects',{keyPath:'id'});};r.onblocked=()=>toast('Ilova boshqa oynada ham ochiq. Uni yoping.',9000);r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result);};r.onerror=()=>no(r.error);});
const tx=async(st,m,f)=>{const d=await DB;return new Promise((ok,no)=>{const t=d.transaction(st,m),q=f(t);t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||new Error('Xotira to\'ldi'));});};
const put=(s,v,k)=>tx([s],'readwrite',t=>k===undefined?t.objectStore(s).put(v):t.objectStore(s).put(v,k)),get=(s,k)=>tx([s],'readonly',t=>t.objectStore(s).get(k)),all=s=>tx([s],'readonly',t=>t.objectStore(s).getAll()),del=(s,k)=>tx([s],'readwrite',t=>t.objectStore(s).delete(k));

/* bitta yozuvni o'qib-o'zgartirib yozish bitta tranzaksiyada: yuborish paytida tahrir yo'qolmaydi */
const upd=async(s,k,f)=>{const d=await DB;return new Promise((ok,no)=>{const t=d.transaction([s],'readwrite'),o=t.objectStore(s),q=o.get(k);let r;q.onsuccess=()=>{r=q.result?f(q.result):undefined;if(r===null)o.delete(k);else if(r)o.put(r);};t.oncomplete=()=>ok(r);t.onerror=t.onabort=()=>no(t.error);});};

/* ---------- holat ---------- */
const PAL=['#f5c518','#ffffff','#2fbf5b','#ff7ab8','#2ec4d6','#4b8bff','#ff8a1f','#b98555','#b070ff','#ff5043','#a7e04a','#8f9bb3'];
let P=[],F=null,Js=[],J=null,S={cur:'',base:'esri',view:null}; /* Js — loyihalar, J — ochiq loyiha: n nomi, F ustunlari, seq oxirgi raqam, exp oxirgi ZIP vaqti; P — faqat ochiq loyiha nuqtalari */
const DEF=[{id:'tur',n:'Ekin turi',t:'list',o:["Bug'doy",'Paxta',"Bog'",'Sabzavot','Sholi','Beda',"Makkajo'xori","Yalang'och yer",'Boshqa']},{id:'hol',n:'Holati',t:'list',o:['Yaxshi',"O'rtacha",'Yomon']},{id:'izoh',n:'Izoh',t:'text'}];
const cf=()=>F.find(f=>f.t==='list'),live=()=>P.filter(p=>!p.dr&&!p.x).sort((a,b)=>a.n-b.n);
const col=p=>{const f=cf(),i=f?f.o.indexOf(p.a[f.id]):-1;return i<0?'#c9ced9':PAL[i%PAL.length];};
const saveS=()=>put('kv',S,'s').catch(e=>toast('Saqlanmadi: '+e.message)),saveJ=()=>J?put('projects',J).catch(e=>toast('Saqlanmadi: '+e.message)):null,mineJ=()=>!!J&&(!J.cl||J.own===J.me),can=p=>!J.cl||!p.by||p.by===J.me||J.own===J.me,
 /* bazaga hali ketmagan: matni yoki kamida bitta rasmi */
 pend=p=>p.sy!==(p.u||p.t)||p.ph.some(i=>!(p.up||[]).includes(i)),
 touchJ=()=>{J.u=Date.now();saveJ();kick();},fresh=()=>J?live().filter(p=>(p.u||p.t)>J.exp):[];

/* ---------- xarita ---------- */
const map=L.map('map',{zoomControl:false,attributionControl:true,maxZoom:20}).setView([40.6,71.3],8);map.attributionControl.setPrefix('');
const BASE={esri:L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:18,maxZoom:20,crossOrigin:true,attribution:'Esri, Maxar, Earthstar Geographics'}),osm:L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxNativeZoom:19,maxZoom:20,crossOrigin:true,attribution:'© OpenStreetMap contributors'})};
if(matchMedia('(min-width:900px)').matches)L.control.zoom({position:'topleft'}).addTo(map);
const LG=L.layerGroup().addTo(map);let meM,meC;
const setBase=k=>{S.base=k;Object.values(BASE).forEach(l=>map.removeLayer(l));BASE[k].addTo(map);QT.base(k);};
/* tayyor qatlam: hammaga ko'rinadi, tugma bilan yoqib-o'chiriladi (qatlam.js) */
const QT=Qatlam(map,()=>!$('#cross').hidden),qtOn=async v=>{$('#qt').setAttribute('aria-pressed',v);try{await QT.set(v);return true;}catch(e){$('#qt').setAttribute('aria-pressed',false);return false;}};
$('#qt').onclick=async()=>{S.qt=$('#qt').getAttribute('aria-pressed')!=='true';saveS();const ok=await qtOn(S.qt);if(!S.qt)return toast('Bug\'doy qatlami o\'chirildi');if(!ok)return toast('Qatlam yuklanmadi. Internetni tekshiring.',4000);if(!QT.near())QT.go();toast(map.getZoom()<12?'Konturlarni ko\'rish uchun yaqinlashtiring':'Konturni bosing: gektari chiqadi',3500);};
$('#lay').onclick=()=>{setBase(S.base==='esri'?'osm':'esri');saveS();toast(S.base==='esri'?'Sun\'iy yo\'ldosh surati':'Oddiy xarita');};
map.on('moveend',()=>{const c=map.getCenter();S.view=[+c.lat.toFixed(6),+c.lng.toFixed(6),map.getZoom()];saveS();});
function draw(){LG.clearLayers();live().forEach(p=>{const s=28;L.marker([p.lat,p.lng],{icon:L.divIcon({className:'',iconSize:[s,s],html:`<div class="pt" style="width:${s}px;height:${s}px;background:${col(p)}">${p.n}</div>`}),keyboard:true,title:'Nuqta '+p.n}).on('click',()=>open(p)).addTo(LG);});
 const n=live().length;$('#cnt').textContent=n||'';const fr=fresh();$('#dot').hidden=!fr.length;
 const wt=J&&J.cl?live().filter(pend):null;if(wt)$('#dot').hidden=!wt.length;const old=wt?wt.length&&Math.min(...wt.map(p=>p.u||p.t))<Date.now()-8*36e5:fr.length&&Math.min(...fr.map(p=>p.u||p.t))<Date.now()-8*36e5;$('#warn').hidden=!old;if(old)$('#warn').textContent=wt?`${wt.length} ta nuqta bazaga yuborilmagan. Internet bor joyda ilovani ochib turing.`:`${fr.length} ta nuqta hali yuklab olinmagan. «Loyiha» bo'limidan ZIP qilib oling.`;
 $('#hint').hidden=!J||n>0||!$('#cross').hidden;title();}
/* sarlavha: loyiha nomi va bir qarashda ko'rinadigan holat */
const title=()=>{$('#ttl').textContent=J?J.n:'DalaNuqta';const L0=live(),n=L0.length,w=J&&J.cl?L0.filter(pend).length:0;$('#tts').textContent=!J?'Loyiha ochilmagan':`${n} ta nuqta${!n?'':J.cl?(w?`, ${w} tasi kutmoqda`:', bazada'):', telefonda'}`;};

/* ---------- GPS ---------- */
let fix=null,wid=null,gErr='';
function chip(){const e=$('#gps'),s=e.querySelector('span');e.className='';if(wid===null){s.textContent=gErr||'GPS';if(gErr)e.className='lo';return;}
 if(!fix||Date.now()-fix.t>20000){s.textContent='GPS…';return;}const a=Math.round(fix.acc);s.textContent=`±${a} m`;e.className=a<=10?'ok':a<=25?'mid':'lo';}
const onFix=p=>{const c=p.coords;fix={lat:c.latitude,lng:c.longitude,acc:c.accuracy,alt:c.altitude,t:Date.now()};const ll=[fix.lat,fix.lng];
   if(!meM){meC=L.circle(ll,{radius:fix.acc,color:'#1f6feb',weight:1.5,fillOpacity:.12,interactive:false}).addTo(map);meM=L.marker(ll,{interactive:false,icon:L.divIcon({className:'',iconSize:[20,20],html:'<div class="me"></div>'})}).addTo(map);}else{meM.setLatLng(ll);meC.setLatLng(ll).setRadius(fix.acc);}chip();};
function gpsOn(){if(wid!==null)return;if(!navigator.geolocation){gErr='GPS yo\'q';return chip();}gErr='';
 wid=navigator.geolocation.watchPosition(onFix,
  e=>{if(e.code===1){gErr='GPS ruxsati yo\'q';gpsOff();toast('Joylashuvga ruxsat bering: brauzer yoki telefon sozlamalarida.',5000);}chip();},{enableHighAccuracy:true,maximumAge:2000,timeout:30000});chip();}
function gpsOff(){if(wid!==null)navigator.geolocation.clearWatch(wid);wid=null;chip();}
let wasOn=false;document.addEventListener('visibilitychange',()=>{if(document.hidden){wasOn=wid!==null;gpsOff();}else if(wasOn)gpsOn();});setInterval(chip,5000);
/* yangi va aniq o'lchovni kutadi: 12 m dan yaxshi bo'lsa darrov, bo'lmasa 12 soniyadagi eng yaxshisi */
function waitFix(){gpsOn();return new Promise((ok,no)=>{const t0=Date.now();let best=null,q=0;/* qimirlamay turilsa kuzatuv jim qoladi, shuning uchun o'lchov har 3 soniyada alohida so'raladi */const k=()=>{if(wid!==null&&Date.now()-q>3000){q=Date.now();navigator.geolocation.getCurrentPosition(onFix,()=>{},{enableHighAccuracy:true,maximumAge:0,timeout:10000});}if(wid===null)return no(new Error(gErr||'GPS ishlamadi'));if(fix&&Date.now()-fix.t<6000){if(!best||fix.acc<=best.acc)best={...fix};if(best.acc<=12)return ok(best);}
  const dt=Date.now()-t0;if(dt>12000&&best)return ok(best);if(dt>40000)return no(new Error('GPS signal topilmadi. Ochiq joyga chiqing yoki «Xaritadan» ni bosing.'));setTimeout(k,300);};k();});}
const goMe=async()=>{try{const f=await waitFix();map.setView([f.lat,f.lng],Math.max(17,map.getZoom()));}catch(e){toast(e.message,4500);}};$('#loc').onclick=goMe;$('#gps').onclick=()=>{view('map');goMe();};

/* ---------- nuqta qo'shish ---------- */
let busy=false;
async function add(o){const p={id:uid(),pj:J.id,n:++J.seq,lat:+o.lat.toFixed(7),lng:+o.lng.toFixed(7),acc:o.acc==null?null:+o.acc.toFixed(1),alt:o.alt==null?null:+o.alt.toFixed(1),src:o.src,t:Date.now(),a:{},ph:[],dr:1};if(J.cl){p.by=J.me;p.byN=J.meN||'';}P.push(p);await put('points',p);await saveJ();if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});open(p);}
const need=()=>{if(J)return true;view('prj');toast('Avval loyiha oching');return false;};
$('#addG').onclick=async()=>{if(busy||!need())return;busy=true;const b=$('#addG'),l=b.querySelector('span');b.disabled=true;b.classList.add('wait');l.textContent='GPS…';try{const f=await waitFix();map.setView([f.lat,f.lng],Math.max(17,map.getZoom()));await add({...f,src:'GPS'});}catch(e){toast(e.message,5000);}finally{busy=false;b.disabled=false;b.classList.remove('wait');l.textContent='Nuqta';}};
const cross=on=>{$('#cross').hidden=!on;$('#actM').hidden=!on;$('#addG').disabled=on;$('#side').hidden=on;if(on)$('#hint').hidden=true;};$('#addM').onclick=()=>{if(!need())return;cross(true);guard();if(map.getZoom()<15)toast('Aniqroq qo\'yish uchun xaritani yaqinlashtiring');};$('#mNo').onclick=()=>{cross(false);draw();};
$('#mOk').onclick=async()=>{const c=map.getCenter().wrap();cross(false);try{await add({lat:c.lat,lng:c.lng,src:'xarita'});}catch(e){toast('Saqlanmadi: '+e.message,5000);}};

/* ---------- nuqta oynasi ---------- */
let cur=null,orig=null,urls=[],back=null;const freeU=()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[];};
function pos(){const p=cur;$('#reG')?.remove();$('#shP').innerHTML=`<span><b>${p.src==='GPS'?`GPS ±${Math.round(p.acc)} m`:'Xaritadan qo\'yilgan'}</b> ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</span>`;
 if(p.dr&&p.src==='GPS'){const b=document.createElement('button');b.type='button';b.textContent='Qayta o\'lchash';b.onclick=async()=>{b.disabled=true;b.textContent='O\'lchanmoqda…';const me=cur;fix=null;try{const f=await waitFix();if(cur!==me)return;Object.assign(cur,{lat:+f.lat.toFixed(7),lng:+f.lng.toFixed(7),acc:+f.acc.toFixed(1),alt:f.alt==null?null:+f.alt.toFixed(1)});keep();}catch(e){toast(e.message,4500);}if(cur===me)pos();};b.id='reG';$('#tools').append(b);}}
const keep=()=>put('points',cur).catch(e=>toast('Saqlanmadi: '+e.message,5000));
function form(){const h1=$('#shF'),h2=$('#shF2');h1.innerHTML=h2.innerHTML='';F.forEach(f=>{const v=cur.a[f.id]??'';
  if(f.t==='list'){const l=document.createElement('label');l.id='l'+f.id;l.textContent=f.n;const d=document.createElement('div');d.className='ch'+(f===cf()&&f.o.length>4?' g3':f.o.length<=4&&f.o.every(o=>o.length<=11)?' seg':'');d.setAttribute('role','group');d.setAttribute('aria-labelledby',l.id);const first=f===cf();
   f.o.forEach((o,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',o===v);b.innerHTML=(first?`<i class="d" style="background:${PAL[i%PAL.length]}"></i>`:'')+esc(o);b.onclick=()=>{const off=cur.a[f.id]===o;if(off)delete cur.a[f.id];else cur.a[f.id]=o;d.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b&&!off));if(cur.dr)keep();};d.append(b);});h1.append(l,d);}
  else{const l=document.createElement('label'),i=document.createElement(f.t==='num'?'input':'textarea');i.id='i'+f.id;l.htmlFor=i.id;l.textContent=f.n;if(f.t==='num'){i.type='text';i.inputMode='decimal';}i.value=v;if(f.t!=='num')i.rows=1;i.oninput=()=>{const x=i.value.trim();if(x)cur.a[f.id]=f.t==='num'?x.replace(',','.'):i.value;else delete cur.a[f.id];};i.onchange=()=>{if(f.t==='num'&&i.value.trim()&&isNaN(+i.value.replace(',','.'))){toast('Bu ustunga faqat son yoziladi');i.value='';delete cur.a[f.id];}if(cur.dr)keep();};h2.append(l,i);}});}
async function photos(){const me=cur,h=$('#phs'),L0=[];let no=0;for(const id of cur.ph){let x=await get('photos',id);if(!x&&J.cl){x=await cloudPh(id).catch(()=>null);if(!x)no++;}if(x)L0.push(x);}if(cur!==me)return;h.innerHTML='';$('#phN').textContent=no?`${no} ta rasm hali kelmagan: internet yo'q yoki yig'gan odam telefonidan yuborilmagan.`:'';L0.forEach((x,k)=>{const u=URL.createObjectURL(x.blob);urls.push(u);const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',`${k+1}-rasmni ochish`);b.innerHTML=`<img src="${u}" alt="">`;b.onclick=()=>{$('#big img').src=u;$('#big').hidden=false;guard();$('#bigD').hidden=!can(me);$('#bigD').onclick=async()=>{cur.ph=cur.ph.filter(i=>i!==x.id);if((cur.up||[]).includes(x.id)){cur.pd=[...(cur.pd||[]),x.id];if(orig)orig.pd=cur.pd;}if(!cur.dr&&orig){orig.ph=orig.ph.filter(i=>i!==x.id);cur.u=Date.now();await put('points',{...orig,u:cur.u});P=P.map(q=>q.id===cur.id?{...q,ph:[...orig.ph],pd:orig.pd,u:cur.u}:q);kick();}else await keep();await del('photos',x.id);$('#big').hidden=true;photos();};};h.append(b);});}
$('#bigX').onclick=()=>$('#big').hidden=true;
function open(p){back=document.activeElement;orig=p.dr?null:JSON.parse(JSON.stringify(p));cur=p.dr?p:JSON.parse(JSON.stringify(p));$('#shT').textContent=(p.dr?'Yangi nuqta ':'Nuqta ')+p.n;pos();form();photos();
 $('#same').hidden=!p.dr||!live().length;const w=can(p);$('#edB').hidden=!!p.dr;$('#shF').inert=$('#shF2').inert=!w;$$('#phR .btn').forEach(b=>b.hidden=!w);$('#shD').hidden=!w;$('#shS').hidden=!w;$('#shBy').textContent=p.dr||!p.byN?'':w&&p.by===J.me?'':`Yig'gan: ${p.byN}${w?'':'. Uni faqat yig\'gan odam yoki loyiha egasi o\'zgartiradi.'}`;const D=$('#shD');D.textContent='Nuqtani o\'chirish';D.dataset.y='';$('#shB').hidden=false;guard();$('.shC').scrollTop=0;$('#sh').focus();}
const shut=()=>{$('#shB').hidden=true;cur=orig=null;freeU();$('#phs').innerHTML='';draw();list();if(back&&back.isConnected)back.focus();};
async function rm(p){if(J&&J.cl&&!p.dr){const q={...p,x:1,u:Date.now(),pd:[...(p.pd||[]),...p.ph],ph:[]};await tx(['points','photos'],'readwrite',t=>{t.objectStore('points').put(q);p.ph.forEach(i=>t.objectStore('photos').delete(i));});P=P.filter(x=>x.id!==p.id);kick();return;}await tx(['points','photos'],'readwrite',t=>{t.objectStore('points').delete(p.id);p.ph.forEach(i=>t.objectStore('photos').delete(i));});P=P.filter(x=>x.id!==p.id);}
async function cancel(){if(!cur)return;if(cur.dr){const has=cur.ph.length||Object.keys(cur.a).length,X=$('#shX');if(has&&!X.dataset.y){X.dataset.y=1;toast('Nuqta saqlanmadi. Tashlab yuborish uchun ✕ ni yana bosing.',3500);setTimeout(()=>X.dataset.y='',3500);return;}X.dataset.y='';if(cur.n===J.seq){J.seq--;saveJ();}await rm(cur);}shut();}
$('#shX').onclick=cancel;
$('#shS').onclick=async()=>{const p=cur;if(!p)return;try{const q={...p,u:Date.now()};delete q.dr;await put('points',q);P=P.map(x=>x.id===q.id?q:x);toast(`Nuqta ${q.n} saqlandi`);shut();kick();}catch(e){toast('Saqlanmadi: '+e.message,6000);}};
$('#same').onclick=()=>{const l=live().sort((a,b)=>b.t-a.t)[0];if(!l)return;F.filter(f=>f.t==='list').forEach(f=>{if(l.a[f.id]!=null)cur.a[f.id]=l.a[f.id];});keep();form();};
$('#shD').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.y){b.dataset.y=1;b.textContent='Rostdan o\'chirilsinmi? Yana bosing';return;}const p=cur;await rm(p);shut();toast(`Nuqta ${p.n} o'chirildi`);};
$('#shGo').onclick=()=>{const p=cur;shut();view('map');map.setView([p.lat,p.lng],18);};

/* ---------- rasm ---------- */
async function shrink(f,M=1600){let src,w,h,u;try{src=await createImageBitmap(f,{imageOrientation:'from-image'});w=src.width;h=src.height;}catch(e){u=URL.createObjectURL(f);src=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('bu rasm turi ochilmadi'));i.src=u;});w=src.naturalWidth;h=src.naturalHeight;}
 const k=Math.min(1,M/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(src,0,0,c.width,c.height);if(src.close)src.close();if(u)URL.revokeObjectURL(u);
 let b;for(const q of[.8,.65,.5,.35]){b=await new Promise(r=>c.toBlob(r,'image/jpeg',q));if(!b)throw new Error('rasm kichraytirilmadi');if(b.size<=4e5)break;}if(b.size>58e4&&!f.kichik){b.kichik=1;return shrink(b,1100);}return b;}
async function take(e){const fs=[...e.target.files];e.target.value='';const me=cur;if(!me||!fs.length)return;toast('Rasm saqlanmoqda…',20000);let n=0;
 for(const f of fs){try{const blob=await shrink(f),x={id:uid(),pid:me.id,t:Date.now(),blob};await put('photos',x);me.ph.push(x.id);n++;if(me.dr)await put('points',me);else{orig.ph.push(x.id);await put('points',{...orig,u:Date.now()});P=P.map(q=>q.id===me.id?{...q,ph:[...orig.ph],u:Date.now()}:q);kick();}}catch(x){toast('Rasm saqlanmadi: '+x.message,6000);return photos();}}
 toast(n>1?`${n} ta rasm qo'shildi`:'Rasm qo\'shildi');if(cur===me)photos();}
$('#cam').onchange=take;$('#gal').onchange=take;

/* ---------- ro'yxat ---------- */
let lu=[];async function list(){const f=cf(),L0=live(),by=new Map();L0.forEach(p=>{const k=(f&&p.a[f.id])||'';by.set(k,(by.get(k)||0)+1);});
 $('#sum').innerHTML=L0.length?[...by].sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<span><i class="d" style="background:${k&&f?col({a:{[f.id]:k}}):'#c9ced9'}"></i>${esc(k||'Yozilmagan')} <b>${n}</b></span>`).join(''):'<p class="nt">Hali nuqta yo\'q. Pastdagi sariq «Nuqta» tugmasini bosing.</p>';
 const u0=lu;lu=[];const h=[];let day='';for(const p of L0.sort((a,b)=>b.t-a.t)){if(dD(p.t)!==day){day=dD(p.t);h.push(`<li class="day">${day===dD(Date.now())?'Bugun':day}</li>`);}let im='';if(p.ph[0]){const x=await get('photos',p.ph[0]).catch(()=>null);if(x){const u=URL.createObjectURL(x.blob);lu.push(u);im=`<img src="${u}" alt="">`;}}
  const rest=F.filter(q=>q!==f&&p.a[q.id]).map(q=>p.a[q.id]).join(', ');h.push(`<li><button type="button" data-id="${p.id}"><i class="no" style="background:${col(p)}">${p.n}</i><div><b>${esc((f&&p.a[f.id])||'Yozilmagan')}</b><small>${dT(p.t)}${J.cl&&p.by!==J.me&&p.byN?', '+esc(p.byN):''}${rest?', '+esc(rest):''}</small>${J.cl&&pend(p)?'<small class="wt">Yuborishni kutmoqda</small>':''}</div>${im}</button></li>`);}
 $('#lst').innerHTML=h.join('');u0.forEach(u=>URL.revokeObjectURL(u));info();}
$('#lst').onclick=e=>{const b=e.target.closest('button[data-id]');if(b)open(P.find(p=>p.id===b.dataset.id));};

/* ---------- yuklash ---------- */
const slug=s=>String(s||'').replace(/['‘’ʻʼ`´]/g,'').replace(/[^\p{L}\p{N}-]+/gu,'_').replace(/^_+|_+$/g,'').slice(0,32);
const base=()=>`${slug(J.n)||'dalanuqta'}_${dD(Date.now())}`;
async function info(){const n=live(),ph=n.reduce((a,p)=>a+p.ph.length,0),fr=fresh().length;let m='';try{const e=await navigator.storage.estimate();m=`, xotira ${(e.usage/1048576).toFixed(0)} MB`;}catch(e){}
 $('#outI').innerHTML=`<b>${n.length}</b> ta nuqta, <b>${ph}</b> ta rasm${n.length?`<small>${fr?`${fr} tasi hali ZIP qilib olinmagan`:'Hammasi ZIP qilib olingan'}${m}</small>`:''}`;$('#pj').hidden=$('#del').hidden=!J;['#oZip','#oKmz','#oShr'].forEach(i=>$(i).disabled=!n.length);$('#wipe').disabled=!J;$('#prj').disabled=!mineJ();const lv=J&&J.cl&&!mineJ();$('#wipe').textContent=lv?'Loyihadan chiqish':'Loyihani o\'chirish';$('#wpT').textContent=lv?'Loyiha shu telefondan o\'chadi. Siz yig\'gan nuqtalar bazada qoladi.':J&&J.cl?'Loyiha telefondan ham, bazadan ham butunlay o\'chadi.':'Shu loyihaning hamma nuqta va rasmi telefondan o\'chadi. Boshqa loyihalarga tegmaydi.';$('#outN').textContent=J&&J.cl?'Internet bor joyda nuqta va rasmlar bazaga o\'zi ketadi. «Kutmoqda» yozuvi yo\'qolmaguncha ilovani o\'chirmang.':'Nuqta va rasmlar faqat shu telefonda turadi, serverga ketmaydi. Har kuni ish oxirida ZIP\'ni yuklab oling: brauzer xotirasi tozalansa, ma\'lumot tiklanmaydi.';}
/* jadval: doimiy ustunlar + foydalanuvchi ustunlari. d — SHP uchun 10 belgili nom */
function cols(){const used=new Set(),dn=(s,k)=>{let b=s.toUpperCase().replace(/['‘’ʻʼ`´]/g,'').replace(/[^A-Z0-9]+/g,'_').replace(/^_+|_+$/g,'').replace(/^(\d)/,'U$1').slice(0,10)||('USTUN'+k);let q=b,i=1;while(used.has(q)){const x='_'+i++;q=b.slice(0,10-x.length)+x;}used.add(q);return q;};
 const f=cf(),C=[{n:'ID',v:p=>p.no,t:'N',l:8}];if(f)C.push({n:'KOD',v:p=>f.o.indexOf(p.a[f.id])+1,t:'N',l:4});C.forEach(c=>c.d=dn(c.n));
 F.forEach((q,k)=>C.push({n:q.n,d:dn(q.n,k+1),v:p=>q.t==='num'?(p.a[q.id]==null?null:+p.a[q.id]):p.a[q.id]||'',t:q.t==='num'?'N':'C',l:18,c:q.t==='num'?4:0}));
 [{n:'SANA',v:p=>dD(p.t),t:'C'},{n:'VAQT',v:p=>dT(p.t),t:'C'},{n:'LAT',v:p=>p.lat,t:'N',l:12,c:7},{n:'LON',v:p=>p.lng,t:'N',l:12,c:7},{n:'ANIQLIK_M',v:p=>p.acc,t:'N',l:9,c:1},{n:'BALAND_M',v:p=>p.alt,t:'N',l:9,c:1},{n:'MANBA',v:p=>p.src,t:'C'},{n:'RASM_SONI',v:p=>p.fn.length,t:'N',l:4},{n:'RASM',v:p=>p.fn.join('; '),t:'C'},...(multi()?[{n:'YIGGAN',v:p=>p.byN||'',t:'C'},{n:'RAQAMI',v:p=>p.n,t:'N',l:8},{n:'KALIT',v:p=>p.id,t:'C'}]:[])].forEach(c=>{c.d=dn(c.n);C.push(c);});return C;}
/* bir necha kishi yig'sa, telefonlardagi raqamlar takrorlanadi: ID vaqt bo'yicha qayta beriladi, asl raqam RAQAMI ustunida qoladi */
const multi=()=>new Set(live().map(p=>p.by)).size>1;let miss=0;
async function rows(say=()=>{}){const f=cf(),R=[],m=multi(),L0=m?live().sort((a,b)=>a.t-b.t):live();miss=0;let k0=0;for(const p of L0){k0++;p.no=m?k0:p.n;const fn=[],bl=[];for(const id of p.ph){let x=await get('photos',id);if(!x&&J.cl){say(`Rasmlar bazadan olinmoqda: ${k0}/${L0.length}`);x=await cloudPh(id).catch(()=>null);}if(!x){miss++;continue;}const k=slug((f&&p.a[f.id])||'');fn.push(`namuna_${String(p.no).padStart(3,'0')}${k?'_'+k.toLowerCase():''}_${fn.length+1}.jpg`);bl.push(x.blob);}R.push({...p,fn,bl});}return R;}
const enc=new TextEncoder();
function dbf(C,R){const cut=(s,m)=>{let b=enc.encode(s);if(b.length<=m)return b;let i=m;while(i>0&&(b[i]&0xC0)===0x80)i--;return b.subarray(0,i);};
 const V=C.map(c=>R.map(p=>{const v=c.v(p);if(c.t==='C')return cut(String(v??'').replace(/\s*\n\s*/g,' '),254);return enc.encode(v==null||isNaN(v)?'':(+v).toFixed(c.c||0));})),len=C.map((c,i)=>Math.max(c.t==='N'?c.l:1,...V[i].map(b=>b.length))),rl=1+len.reduce((a,b)=>a+b,0),hl=33+32*C.length,o=new Uint8Array(hl+rl*R.length+1),d=new DataView(o.buffer),now=new Date();
 o[0]=3;o[1]=now.getFullYear()-1900;o[2]=now.getMonth()+1;o[3]=now.getDate();d.setUint32(4,R.length,true);d.setUint16(8,hl,true);d.setUint16(10,rl,true);C.forEach((c,i)=>{const q=32+i*32;o.set(enc.encode(c.d),q);o[q+11]=c.t.charCodeAt(0);o[q+16]=len[i];o[q+17]=c.c||0;});o[hl-1]=13;
 R.forEach((_,r)=>{let q=hl+r*rl;o.fill(32,q,q+rl);q++;C.forEach((c,i)=>{const b=V[i][r];o.set(b,c.t==='N'?q+len[i]-b.length:q);q+=len[i];});});o[o.length-1]=26;return o;}
function shp(R){const n=R.length,xs=R.map(p=>p.lng),ys=R.map(p=>p.lat),mk=(sz)=>{const b=new Uint8Array(100+sz),d=new DataView(b.buffer);d.setInt32(0,9994);d.setInt32(24,(100+sz)/2);d.setInt32(28,1000,true);d.setInt32(32,1,true);[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)].forEach((v,i)=>d.setFloat64(36+i*8,v,true));return[b,d];};
 const[a,A]=mk(28*n),[x,X]=mk(8*n);R.forEach((p,i)=>{const q=100+28*i;A.setInt32(q,i+1);A.setInt32(q+4,10);A.setInt32(q+8,1,true);A.setFloat64(q+12,p.lng,true);A.setFloat64(q+20,p.lat,true);X.setInt32(100+8*i,q/2);X.setInt32(104+8*i,10);});return{shp:a,shx:x};}
const PRJ='GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]';
/* formula sifatida o'qilib ketmasligi uchun = + - @ bilan boshlangan matn oldiga ' qo'yiladi */
const csv=(C,R)=>'\ufeff'+[C.map(c=>c.n),...R.map(p=>C.map(c=>{const v=c.v(p);return c.t==='C'&&/^[=+\-@\t]/.test(v)?"'"+v:v??'';}))].map(r=>r.map(v=>/[",\n;]/.test(v)?'"'+String(v).replace(/"/g,'""')+'"':v).join(',')).join('\r\n');
const gj=(C,R)=>JSON.stringify({type:'FeatureCollection',features:R.map(p=>({type:'Feature',properties:Object.fromEntries([['name',`${p.no}. ${(cf()&&p.a[cf().id])||''}`.trim()],...C.map(c=>[c.n,c.v(p)])]),geometry:{type:'Point',coordinates:[p.lng,p.lat]}}))});
async function zipB(say){const R=await rows(say),C=cols(),z=new JSZip(),b=base(),f=cf(),s=shp(R),D=z.folder(b);D.file(b+'.shp',s.shp);D.file(b+'.shx',s.shx);D.file(b+'.dbf',dbf(C,R));D.file(b+'.prj',PRJ);D.file(b+'.cpg','UTF-8');D.file(b+'.csv',csv(C,R));D.file(b+'.geojson',gj(C,R));R.forEach(p=>p.bl.forEach((x,i)=>D.file('rasmlar/'+p.fn[i],x)));
 D.file('INFO.txt',[`DalaNuqta`,`Loyiha: ${J.n}`,`Nuqtalar: ${R.length}, rasmlar: ${R.reduce((a,p)=>a+p.fn.length,0)}`,'Koordinata tizimi: WGS 84 (EPSG:4326)','',"SHP'da ustun nomi 10 belgidan oshmaydi:",...C.map(c=>`  ${c.d} = ${c.n}`),...(f?['',`KOD — «${f.n}» raqami (0 = yozilmagan):`,...f.o.map((o,i)=>`  ${i+1} = ${o}`)]:[]),'',"ANIQLIK_M — telefon GPS'i bergan taxminiy xato, metr. Xaritadan qo'yilgan nuqtada bo'sh.",...(multi()?['YIGGAN — nuqtani yig\'gan odam. RAQAMI — uning telefonidagi raqam. KALIT — nuqtaning o\'zgarmas belgisi: keyingi yuklashda ID surilishi mumkin, KALIT surilmaydi.']:[]),...(miss?[`DIQQAT: ${miss} ta rasm hali bazaga kelmagan.`]:[]),`Yaratilgan: ${dD(Date.now())} ${dT(Date.now())}`].join('\r\n'));
 return{name:b+'.zip',blob:await z.generateAsync({type:'blob',compression:'STORE'},m=>say(`Yig'ilmoqda… ${Math.round(m.percent)}%`))};}
async function kmzB(say){const R=await rows(say),C=cols().filter(c=>!['ID','KOD','RASM','RASM_SONI'].includes(c.n)),z=new JSZip(),hx=h=>'ff'+h.slice(5,7)+h.slice(3,5)+h.slice(1,3);
 z.file('doc.kml','<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>'+esc(J.n)+'</name>'+R.map(p=>`<Placemark><name>${esc(p.no+'. '+((cf()&&p.a[cf().id])||''))}</name><Style><IconStyle><color>${hx(col(p))}</color><scale>1.1</scale><Icon><href>http://maps.google.com/mapfiles/kml/paddle/wht-blank.png</href></Icon></IconStyle></Style><description><![CDATA[${('<table>'+C.map(c=>{const v=c.v(p);return v===''||v==null?'':`<tr><td><b>${esc(c.n)}</b></td><td>${esc(v)}</td></tr>`;}).join('')+'</table>'+p.fn.map(f=>`<img src="rasmlar/${f}" width="400"><br>`).join('')).replace(/\]\]>/g,']] >')}]]></description><Point><coordinates>${p.lng},${p.lat}</coordinates></Point></Placemark>`).join('')+'</Document></kml>');
 R.forEach(p=>p.bl.forEach((x,i)=>z.file('rasmlar/'+p.fn[i],x)));return{name:base()+'.kmz',blob:await z.generateAsync({type:'blob',compression:'STORE',mimeType:'application/vnd.google-earth.kmz'},m=>say(`Yig'ilmoqda… ${Math.round(m.percent)}%`))};}
async function run(b,fn,after){const st=$('#outS'),B=['#oZip','#oKmz','#oShr'];B.forEach(i=>$(i).disabled=true);const t0=Date.now();try{const r=await fn(t=>st.textContent=t);await after(r);st.textContent=`Tayyor: ${r.name}, ${r.blob.size<104858?'0,1 MB dan kichik':(r.blob.size/1048576).toFixed(1)+' MB'}${miss?`. ${miss} ta rasm hali bazaga kelmagan, ular faylda yo'q`:''}`;if(b){J.exp=t0;await saveJ();}}catch(e){st.textContent=e.name==='AbortError'?'':'Bo\'lmadi: '+e.message;}finally{draw();info();}}
const dl=r=>{const a=document.createElement('a'),u=URL.createObjectURL(r.blob);a.href=u;a.download=r.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),120000);};
$('#oZip').onclick=()=>run(true,zipB,dl);$('#oKmz').onclick=()=>run(false,kmzB,dl);
try{if(navigator.canShare&&navigator.canShare({files:[new File([new Uint8Array(4)],'a.zip',{type:'application/zip'})]})){$('#oShr').hidden=false;$('#oShr').onclick=()=>run(true,zipB,r=>navigator.share({files:[new File([r.blob],r.name,{type:'application/zip'})],title:r.name}));}}catch(e){}
$('#prj').onchange=e=>{const v=e.target.value.trim();if(!J||!v){e.target.value=J?J.n:'';return;}J.n=v;touchJ();title();};
$('#wipe').onclick=async e=>{const b=e.currentTarget,lv=J.cl&&!mineJ(),fr=J.cl?(lv?live().filter(p=>p.by===J.me&&pend(p)).length:0):fresh().length,T=lv?'Loyihadan chiqish':'Loyihani o\'chirish';if(J.cl&&!J.lost&&!on())return toast('Buning uchun internet va Google bilan kirish kerak',4000);if(!b.dataset.y){b.dataset.y=1;b.textContent=fr?(lv?`${fr} ta nuqtangiz bazaga ketmagan! Baribir chiqasizmi?`:`${fr} ta nuqta yuklab olinmagan! Baribir o'chirilsinmi?`):lv?'Rostdan chiqasizmi? Yana bosing':J.cl?'Hamma a\'zolar uchun o\'chadi! Yana bosing':'Loyiha va nuqtalari o\'chirilsinmi? Yana bosing';setTimeout(()=>{b.dataset.y='';b.textContent=T;},6000);return;}
 b.dataset.y='';b.textContent=T;const id=J.id,nm=J.n;if(J.cl&&on()){b.disabled=true;try{if(lv||J.lost)await Bulut.leave(id);else await Bulut.drop(id,(a,c)=>{b.textContent=`O'chirilmoqda: ${a}/${c}`;});}catch(x){b.disabled=false;b.textContent=T;return toast('O\'chmadi: '+x.message+'. Qayta urinib ko\'ring.',5000);}b.disabled=false;b.textContent=T;}
 await tx(['points','photos','projects'],'readwrite',t=>{P.forEach(p=>{t.objectStore('points').delete(p.id);p.ph.forEach(i=>t.objectStore('photos').delete(i));});t.objectStore('projects').delete(id);});Js=Js.filter(x=>x.id!==id);await go(Js[0]||null);view('prj');toast(lv?`«${nm}» loyihasidan chiqdingiz`:`«${nm}» o'chirildi`);};

/* ---------- loyihalar ---------- */
const mkJ=(n,o={})=>({id:uid(),n,t:Date.now(),seq:0,exp:0,F:JSON.parse(JSON.stringify(F||DEF)),...o});
async function go(j){J=j;F=j?j.F:JSON.parse(JSON.stringify(F||DEF));S.cur=j?j.id:'';P=j?(await all('points')).filter(p=>p.pj===j.id):[];await saveS();cross(false);lastP=0;kick();$('#prj').value=j?j.n:'';$('#outS').textContent='';flds();draw();list();}
const fit=()=>{const l=live();if(l.length)map.fitBounds(L.latLngBounds(l.map(p=>[p.lat,p.lng])),{padding:[50,50],maxZoom:17});};
async function plist(){const A=(await all('points')).filter(p=>!p.dr&&!p.x);acc();$('#pls').innerHTML=[...Js].sort((a,b)=>b.t-a.t).map(j=>{const q=A.filter(p=>p.pj===j.id),f=q.filter(p=>(p.u||p.t)>j.exp).length;return`<li><button type="button" data-id="${j.id}"${j===J?' aria-current="true"':''}><div><b>${esc(j.n)}</b><small>${q.length} ta nuqta, ${dD(j.t)}${j.lost?', siz a\'zo emassiz':j.cl?(q.some(pend)?`, ${q.filter(pend).length} tasi kutmoqda`:', bazada')+(j.own!==j.me&&j.ownN?', egasi '+esc(j.ownN):''):f?`, ${f} tasi yuklab olinmagan`:''}</small></div>${j===J?'<em>Ochiq</em>':''}</button></li>`;}).join('');$('#pN').hidden=!!Js.length;$('#plB').hidden=!Js.length;if(!Js.length)$('#nwD').open=true;}
$('#pls').onclick=async e=>{const b=e.target.closest('button[data-id]');if(!b)return;if(busy)return toast('GPS aniqlanmoqda, biroz kuting');const j=Js.find(x=>x.id===b.dataset.id);if(j!==J)await go(j);view('map');fit();};
$('#pNew').onsubmit=async e=>{e.preventDefault();if(busy)return toast('GPS aniqlanmoqda, biroz kuting');const i=$('#pNm'),n=i.value.trim();if(!n){i.focus();return toast('Loyiha nomini yozing');}if(Js.some(j=>j.n.toLowerCase()===n.toLowerCase()))return toast('Bunday nomli loyiha bor');const j=mkJ(n);try{await put('projects',j);}catch(x){return toast('Saqlanmadi: '+x.message,5000);}Js.push(j);i.value='';i.blur();$('#nwD').open=false;await go(j);kick();view('map');toast(`«${n}» ochildi. Nuqtalar shu loyihaga yig'iladi.`,3500);};
$('#ttB').onclick=()=>view('prj');

/* ---------- baza va jamoa ---------- */
const on=()=>navigator.onLine&&!!Bulut.user;let syT=0,syR=false,syA=false,lastA=0,lastP=0,syE='',ferr=0;const noC=new Set();
const kick=(ms=1200)=>{clearTimeout(syT);syT=setTimeout(sync,ms);};
const cloudPh=async id=>{if(!on())return null;const x=await Bulut.getPhoto(J.id,id);if(x)await put('photos',x);return x;};
const rnd=()=>[...crypto.getRandomValues(new Uint8Array(18))].map(b=>b.toString(36).padStart(2,'0')).join('').slice(0,28);
async function onUser(u){if(u){S.me=u;ferr=0;lastA=0;}else if(S.me)S.me=null;await saveS();acc();if(u){if(S.inv)await joinK(S.inv);kick(0);}}
async function acc(){const m=S.me,o=navigator.onLine;$('#aIn').hidden=!!m;$('#aOk').hidden=!m;$('#aS').hidden=!m;title();if(m){$('#aN').textContent=m.n;$('#aS').textContent=!o?'Internet yo\'q. Nuqtalar telefonda saqlanmoqda, internet kelganda o\'zi yuboriladi.':syR?'Yuborilmoqda…':syE||(J&&noC.has(J.id)?'Ochiq loyiha faqat telefonda: bu hisob bazada loyiha ocholmaydi. Taklif havolasi bilan jamoaga qo\'shilsa bo\'ladi.':J&&J.cl&&J.me!==m.uid?'Ochiq loyiha boshqa Google hisobiga bog\'langan, shu hisob bilan kiring.':J&&(!J.cl||live().some(pend))?'Yuborish kutilmoqda':'Hammasi yuborilgan');}
 const t=!!(m&&J&&J.cl&&!J.lost);$('#team').hidden=!t;if(t){$('#tmH').textContent=`Jamoa: ${J.n}`;$('#tmA').hidden=!mineJ();$('#mem').hidden=!mineJ();$('#tmN').textContent=mineJ()?'Havolani olgan odam Google bilan kirib, shu loyihaga nuqta yig\'adi. Bir kishini chiqarsangiz, eski havola ham ishlamay qoladi.':`Loyiha egasi: ${J.ownN||''}`;}}
async function mems(){const h=$('#mem');h.innerHTML='';if(!on()||!J||!J.cl||!mineJ())return;const j=J;try{const M=await Bulut.members(j.id);if(j!==J)return;h.innerHTML=M.map(m=>`<li><div><b>${esc(m.n)}</b><small>${esc(m.e||'')}</small></div>${m.uid===j.me?'<em>Egasi</em>':`<button type="button" class="bad" data-u="${esc(m.uid)}">Chiqarish</button>`}</li>`).join('');}catch(e){}}
$('#mem').onclick=async e=>{const b=e.target.closest('button[data-u]');if(!b)return;if(!b.dataset.y){b.dataset.y=1;b.textContent='Yana bosing';return;}b.disabled=true;try{await Bulut.kick(J.id,b.dataset.u);const k=rnd();await Bulut.rekey(J.id,k);J.k=k;await saveJ();toast('A\'zo chiqarildi. U yig\'gan nuqtalar qoladi.',3500);}catch(x){toast('Bo\'lmadi: '+x.message,4000);}mems();};
$('#aGo').onclick=async()=>{const b=$('#aGo');if(!navigator.onLine)return toast('Kirish uchun internet kerak');b.disabled=true;try{await Bulut.load(onUser);await Bulut.login();}catch(e){const c=e.code||'';if(!/cancelled|closed/.test(c))toast(c==='auth/popup-blocked'?'Oyna ochilmadi. Tugmani yana bir marta bosing.':'Kirib bo\'lmadi: '+(c||e.message),5000);}finally{b.disabled=false;}};
$('#aOut').onclick=async e=>{const b=e.currentTarget,n=(await all('points')).filter(p=>!p.dr&&Js.some(j=>j.id===p.pj&&j.cl)&&pend(p)).length;if(!b.dataset.y){b.dataset.y=1;b.textContent=n?`${n} ta nuqta ketmagan. Baribir chiqish`:'Yana bosing';setTimeout(()=>{b.dataset.y='';b.textContent='Chiqish';},5000);return;}b.dataset.y='';b.textContent='Chiqish';try{await Bulut.load(onUser);await Bulut.logout();}catch(x){toast('Chiqib bo\'lmadi: '+x.message);}};
$('#inv').onclick=async()=>{const b=$('#inv');if(!on())return toast('Buning uchun internet kerak');b.disabled=true;try{J.k=await Bulut.key(J.id)||J.k;const u=`${location.origin}${location.pathname}#q=${J.id}.${J.k}`,t=`DalaNuqta: «${J.n}» loyihasiga qo'shiling. Havolani ochib, Google bilan kiring.`;if(navigator.share&&matchMedia('(pointer:coarse)').matches)await navigator.share({title:'DalaNuqta',text:t,url:u});else{await navigator.clipboard.writeText(u);toast('Havola nusxalandi. Uni jamoadoshingizga yuboring.',4000);}}catch(e){if(e.name!=='AbortError')toast('Bo\'lmadi: '+e.message,4000);}finally{b.disabled=false;}};
$('#jn').onsubmit=e=>{e.preventDefault();const m=/([a-z0-9]{8,24})\.([a-z0-9]{20,40})\s*$/i.exec($('#jnI').value.trim());if(!m)return toast('Havola to\'liq emas. Uni butunlay nusxalab qo\'ying.',4000);$('#jnI').value='';joinK(m[1]+'.'+m[2]);};
async function joinK(q){const[id,k]=q.split('.');S.inv=q;await saveS();if(!on()){view('prj');acc();return toast(S.me?'Loyihaga qo\'shilish uchun internet kerak':'Loyihaga qo\'shilish uchun Google bilan kiring',5000);}
 try{toast('Loyihaga qo\'shilmoqda…',15000);await Bulut.join(id,k);const pr=await Bulut.project(id);S.inv='';await saveS();if(!pr)throw new Error('loyiha topilmadi');let j=Js.find(x=>x.id===id);if(!j){j=mkJ(pr.n,{id});Js.push(j);}head(j,pr);j.lost=0;await put('projects',j);await go(j);view('map');toast(`«${j.n}» loyihasiga qo'shildingiz`,3500);}
 catch(e){if(e.code==='permission-denied'||/topilmadi/.test(e.message)){S.inv='';await saveS();toast('Havola eskirgan yoki noto\'g\'ri. Loyiha egasidan yangisini so\'rang.',6000);}else toast('Qo\'shilib bo\'lmadi: '+e.message,5000);}}
const head=(j,pr)=>{Object.assign(j,{n:pr.n,F:pr.F,t:pr.t,u:pr.u,sy:pr.u,own:pr.own,ownN:pr.ownN,cl:1,me:Bulut.user.uid,meN:Bulut.user.n});};
async function shot(j){ /* bitta loyihani yuborish va olish */
 const me=Bulut.user;if(!j.cl){if(noC.has(j.id))return;j.k=j.k||rnd();await put('projects',j);const u=j.u||j.t;try{await Bulut.create(j);}catch(e){if(e.code==='permission-denied'){noC.add(j.id);return;}throw e;}Object.assign(j,{cl:1,me:me.uid,meN:me.n,own:me.uid,ownN:me.n,sy:u,u:j.u||j.t});await put('projects',j);}
 else{const pr=await Bulut.project(j.id);if(!Js.includes(j))return;if(!pr){j.lost=1;await put('projects',j);return;}j.lost=0;
  if(j.own===me.uid&&(j.u||0)!==j.sy&&(j.u||0)>=pr.u){const u=j.u;await Bulut.save(j);j.sy=u;}else if(pr.u!==j.sy||j.n!==pr.n){head(j,pr);if(j===J){F=j.F;$('#prj').value=j.n;title();flds();}}await put('projects',j);}
 const mark=async(id,f)=>{const q=await upd('points',id,f);if(q&&j===J)P=P.map(x=>x.id===id&&!x.dr?q:x);return q;};
 const mineP=async()=>(await all('points')).filter(p=>p.pj===j.id&&!p.dr&&pend(p)).sort((a,b)=>a.t-b.t);
 /* avval hamma nuqta matni (yengil), keyin rasmlar */
 for(let p of await mineP()){if(p.sy===(p.u||p.t))continue;if(!p.by)p=await mark(p.id,q=>({...q,by:me.uid,byN:me.n}));if(!p)continue;const u=p.u||p.t;await Bulut.point(j.id,p);for(const i of p.pd||[])await Bulut.delPhoto(j.id,i);
  await mark(p.id,q=>(q.u||q.t)!==u?q:q.x?null:{...q,u,sy:u,pd:[],up:(q.up||[]).filter(i=>q.ph.includes(i))});}
 for(const p of await mineP()){for(const i of p.ph){if((p.up||[]).includes(i))continue;const x=await get('photos',i);if(x){if(x.blob.size>58e4)x.blob=await shrink(x.blob,1100);await Bulut.photo(j.id,{...x,pid:p.id});}await mark(p.id,q=>({...q,up:[...new Set([...(q.up||[]),i])]}));}}
 const{out,cu}=await Bulut.pull(j.id,j.cu);let ch=0;for(const d of out){const l=await get('points',d.id);if(l&&(l.dr||(l.sy===d.u&&!l.x)))continue;if(l&&l.sy!==(l.u||l.t)&&(l.u||l.t)>=d.u)continue;ch=1;const{x,...v}=d;
  if(x){if(l){await tx(['points','photos'],'readwrite',t=>{t.objectStore('points').delete(d.id);l.ph.forEach(i=>t.objectStore('photos').delete(i));});if(cur&&cur.id===d.id)shut();}continue;}
  for(const i of(l?l.ph:[]))if(!d.ph.includes(i))await del('photos',i);
  await put('points',{...v,pj:j.id,sy:d.u,up:d.ph.filter(i=>!(l&&l.ph.includes(i)&&!(l.up||[]).includes(i)))});if(d.by===me.uid)j.seq=Math.max(j.seq,d.n);}
 j.cu=cu;if(!Js.includes(j))return;await put('projects',j);if(ch&&j===J){const dr=P.filter(p=>p.dr);P=[...(await all('points')).filter(p=>p.pj===j.id&&!p.x&&!p.dr),...dr];}}
async function sync(){if(syR){syA=true;return;}if(!S.me||!navigator.onLine){acc();return;}syR=true;syA=false;syE='';acc();
 try{await Bulut.load(onUser);const me=Bulut.user;if(!me)return;const full=Date.now()-lastA>6e5;
  if(full)for(const id of await Bulut.mine()){if(Js.some(j=>j.id===id))continue;const pr=await Bulut.project(id);if(!pr)continue;const j=mkJ(pr.n,{id});head(j,pr);await put('projects',j);Js.push(j);if(!J)await go(j);}
  const A=await all('points');for(const j of[...Js]){if(j.cl&&j.me!==me.uid)continue;const w=A.some(p=>p.pj===j.id&&!p.dr&&pend(p))||(j.cl&&j.own===me.uid&&(j.u||0)!==j.sy);if(!full&&!w&&j.cl&&!(j===J&&Date.now()-lastP>1e5))continue;await shot(j);if(j===J)lastP=Date.now();}
  if(full)lastA=Date.now();ferr=0;}
 catch(e){console.warn('sync',e.code||e.message);ferr++;syE=e.code==='resource-exhausted'?'Bazaning bepul kunlik chegarasi tugadi. Nuqtalar telefonda, ertaga o\'zi yuboriladi.':e.code==='permission-denied'?'Baza ruxsat bermadi. Loyiha egasiga ayting.':'Internet sekin yoki uzildi. O\'zi qayta urinadi.';kick(Math.min(3e5,8e3*2**Math.min(ferr,5)));}
 finally{syR=false;if(!cur){draw();list();}else info();if($('#v-prj').classList.contains('on')&&document.activeElement.tagName!=='BUTTON')plist();else acc();if(syA)kick();}}
addEventListener('online',()=>{ferr=0;kick(500);});addEventListener('offline',acc);document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick(500);});setInterval(()=>{if(!document.hidden&&S.me)kick(0);},12e4);


/* ---------- ustunlar ---------- */
const saveF=()=>touchJ();
function flds(){const h=$('#flds'),ro=!!J&&!mineJ();h.inert=ro;$('#fAdd').hidden=ro;$('#fRo').hidden=!ro;h.innerHTML='';F.forEach((f,k)=>{const d=document.createElement('div');d.className='fd';d.innerHTML=`<label for="n${f.id}">Nomi</label><input id="n${f.id}" type="text" maxlength="30"><label for="t${f.id}">Turi</label><select id="t${f.id}"><option value="list">Ro'yxatdan tanlash</option><option value="text">Matn</option><option value="num">Son</option></select><div class="o"><label for="o${f.id}">Variantlar (har biri yangi qatorda)</label><textarea id="o${f.id}" rows="5"></textarea></div><button type="button" class="wide bad">Ustunni o'chirish</button>`;
  const[n,t,o,x]=[d.querySelector('input'),d.querySelector('select'),d.querySelector('textarea'),d.querySelector('button')],od=d.querySelector('.o');n.value=f.n;t.value=f.t;o.value=(f.o||[]).join('\n');od.hidden=f.t!=='list';
  n.onchange=()=>{const v=n.value.trim();if(!v){n.value=f.n;return;}f.n=v;saveF();};t.onchange=()=>{f.t=t.value;if(f.t==='list'&&!f.o)f.o=[];od.hidden=f.t!=='list';saveF();draw();list();};
  o.onchange=()=>{f.o=[...new Set(o.value.split('\n').map(s=>s.trim()).filter(Boolean))];o.value=f.o.join('\n');saveF();draw();list();};
  x.onclick=()=>{const c=P.filter(p=>p.a[f.id]!=null).length;if(!x.dataset.y){x.dataset.y=1;x.textContent=c?`${c} ta nuqtada yozilgan. Rostdan o'chirilsinmi?`:'Yana bosing: o\'chiriladi';return;}F.splice(k,1);saveF();flds();draw();list();};h.append(d);});}
$('#fAdd').onclick=()=>{if(!need()||!mineJ())return;F.push({id:'u'+uid(),n:'Yangi ustun',t:'text'});saveF();flds();const i=$('#flds .fd:last-child input');i.focus();i.select();};

/* ---------- bo'limlar, o'rnatish, ishga tushirish ---------- */
function view(v){$$('main>section').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));$$('#nav [data-v]').forEach(b=>{const on=b.dataset.v===v;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});if(v==='map')setTimeout(()=>map.invalidateSize(),0);if(v==='prj'){info();plist();mems();}if(v!=='map')guard();}
/* telefonning «orqaga» tugmasi: rasm, oyna, bo'lim navbat bilan yopiladi, ilova birdan yopilib ketmaydi */
let gd=false;const guard=()=>{if(!gd){gd=true;history.pushState({dn:1},'');}};
addEventListener('popstate',async()=>{gd=false;if(!$('#big').hidden)$('#big').hidden=true;else if(cur)await cancel();else if(!$('#cross').hidden){cross(false);draw();}else if(!$('#v-map').classList.contains('on'))view('map');else return history.back();if(cur||!$('#v-map').classList.contains('on'))guard();});
$$('#nav [data-v]').forEach(b=>b.onclick=()=>view(b.dataset.v));
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('#big').hidden)$('#big').hidden=true;else if(cur)cancel();});
let ip=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ip=e;$('#ins').hidden=false;$('#insT').hidden=true;});$('#ins').onclick=async()=>{if(!ip)return;ip.prompt();await ip.userChoice;ip=null;$('#ins').hidden=true;$('#insT').hidden=false;};
if(matchMedia('(display-mode:standalone)').matches||navigator.standalone)$('#insB').hidden=true;
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e));
(async()=>{try{const o=(await get('kv','s'))||{};S={cur:o.cur||'',base:o.base||'esri',view:o.view||null,me:o.me||null,inv:o.inv||'',qt:o.qt};Js=await all('projects');const A=await all('points'),old=A.filter(p=>!p.pj);
  /* 1-versiyadan o'tish: loyihasiz nuqtalar bitta loyihaga yig'iladi */
  if(old.length||(!Js.length&&o.prj)){const j=mkJ(o.prj||'Birinchi loyiha',{F:(await get('kv','f'))||DEF,seq:Math.max(o.seq||0,...old.map(p=>p.n)),exp:o.exp||0});await tx(['points','projects'],'readwrite',t=>{t.objectStore('projects').put(j);old.forEach(p=>t.objectStore('points').put({...p,pj:j.id}));});Js.push(j);S.cur=j.id;}
  const d=(await all('points')).find(p=>p.dr);if(d)S.cur=d.pj;F=DEF;await go(Js.find(j=>j.id===S.cur)||Js[0]||null);}catch(e){F=F||DEF;toast('Brauzer xotirasi ochilmadi. Maxfiy (inkognito) oynada bo\'lsangiz, oddiy oynada oching.',9000);}
 setBase(BASE[S.base]?S.base:'esri');if(S.view)map.setView([S.view[0],S.view[1]],S.view[2]);qtOn(S.qt!==false);chip();if(!J)view('prj');
 try{const g=await navigator.permissions.query({name:'geolocation'});if(g.state==='granted')gpsOn();}catch(e){}
 const h=/^#q=([a-z0-9]+\.[a-z0-9]+)$/i.exec(location.hash);if(h){S.inv=h[1];history.replaceState(null,'',location.pathname);await saveS();}
 if(navigator.onLine||S.me)Bulut.load(onUser).then(()=>{if(S.inv&&!S.me)joinK(S.inv);}).catch(()=>{});if(S.inv)view('prj');
 const d=P.find(p=>p.dr);if(d){open(d);toast('Tugallanmagan nuqta ochildi',3500);}})();
})();
