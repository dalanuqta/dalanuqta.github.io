/* DalaNuqta bazasi (Firebase). Bu yerda faqat tarmoq amallari; nima va qachon yuborilishini app.js hal qiladi.
   Quyidagi kalit ochiq bo'lishi normal: kirish huquqini firestore.rules belgilaydi. */
window.Bulut=(()=>{'use strict';
const CFG={apiKey:'AIzaSyA4qu2a6bkSGlk03Sb3DdfsCD_RmGCs3Bc',authDomain:'dalanuqta.firebaseapp.com',projectId:'dalanuqta',storageBucket:'dalanuqta.firebasestorage.app',messagingSenderId:'631167819564',appId:'1:631167819564:web:db0a29808d41fab131d689'};
let F,A,D,LD=null,user=null;
const T=(p,ms=45000)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Object.assign(new Error('Internet sekin'),{code:'sekin'})),ms))]);
const load=onUser=>LD||(LD=new Promise((ok,no)=>{const s=document.createElement('script');s.src='libs/firebase.js';s.onerror=()=>{LD=null;s.remove();no(new Error('Baza kutubxonasi ochilmadi'));};
 s.onload=()=>{try{F=window.FB;const a=F.initializeApp(CFG);A=F.initializeAuth(a,{persistence:[F.indexedDBLocalPersistence,F.browserLocalPersistence],popupRedirectResolver:F.browserPopupRedirectResolver});D=F.getFirestore(a);
  F.onAuthStateChanged(A,u=>{user=u?{uid:u.uid,n:(u.displayName||u.email||'').slice(0,100),e:u.email||''}:null;onUser(user);ok();});}catch(e){no(e);}};document.head.append(s);}));
const P=(id,...r)=>F.doc(D,'loyihalar',id,...r),C=(id,k)=>F.collection(D,'loyihalar',id,k),MY=id=>F.doc(D,'users',user.uid,'loyihalar',id);
const set=(r,d)=>T(F.setDoc(r,d)),del=r=>T(F.deleteDoc(r)),no403=e=>{if(e.code==='permission-denied')return null;throw e;};
const head=j=>({n:j.n.slice(0,60),F:j.F.map(f=>f.o?{id:f.id,n:f.n,t:f.t,o:f.o}:{id:f.id,n:f.n,t:f.t}),t:j.t,u:j.u||j.t,own:user.uid,ownN:user.n});
const me=k=>({n:user.n,e:user.e,k,t:Date.now()});
return{load,get user(){return user;},
 login(){const g=new F.GoogleAuthProvider();g.setCustomParameters({prompt:'select_account'});return F.signInWithPopup(A,g);},logout:()=>F.signOut(A),
 mine:async()=>(await T(F.getDocs(F.collection(D,'users',user.uid,'loyihalar')))).docs.map(d=>d.id),
 project:async id=>{try{const s=await T(F.getDoc(P(id)));return s.exists()?s.data():null;}catch(e){return no403(e);}},
 /* tartib muhim: qoidalar avval loyiha, keyin kalit borligini tekshiradi. Yarmida uzilsa, qayta chaqirish xavfsiz */
 async create(j){await set(P(j.id),head(j));await set(P(j.id,'maxfiy','kalit'),{k:j.k});await set(P(j.id,'azolar',user.uid),me(j.k));await set(MY(j.id),{t:Date.now()});},
 save:j=>set(P(j.id),head(j)),
 async join(id,k){const m=await T(F.getDoc(P(id,'azolar',user.uid)));if(!m.exists())await set(P(id,'azolar',user.uid),me(k));await set(MY(id),{t:Date.now()});},
 async leave(id){await del(P(id,'azolar',user.uid)).catch(no403);await del(MY(id));},
 key:async id=>{const s=await T(F.getDoc(P(id,'maxfiy','kalit')));return s.exists()?s.data().k:'';},rekey:(id,k)=>set(P(id,'maxfiy','kalit'),{k}),
 members:async id=>(await T(F.getDocs(C(id,'azolar')))).docs.map(d=>({uid:d.id,n:d.data().n,e:d.data().e})),
 kick:(id,u)=>del(P(id,'azolar',u)),
 /* cu — oxirgi olingan yozuvning server vaqti; 3 soniya orqadan olinadi, parallel yozuv tushib qolmasin */
 async pull(id,cu){const out=[];let c=cu?new F.Timestamp(Math.max(0,cu.s-3),0):new F.Timestamp(0,0),last=cu;for(;;){const q=await T(F.getDocs(F.query(C(id,'nuqtalar'),F.where('su','>',c),F.orderBy('su'),F.limit(300))));q.docs.forEach(d=>{const{su,...r}=d.data();out.push({id:d.id,...r});c=su;last={s:su.seconds,n:su.nanoseconds};});if(q.docs.length<300)break;}return{out,cu:last};},
 point:(id,p)=>set(P(id,'nuqtalar',p.id),{n:p.n,lat:p.lat,lng:p.lng,acc:p.acc??null,alt:p.alt??null,src:p.src||'',t:p.t,u:p.u||p.t,a:p.a,ph:p.x?[]:p.ph,by:p.by,byN:p.byN||'',x:!!p.x,su:F.serverTimestamp()}),
 photo:async(id,x)=>T(F.setDoc(P(id,'rasmlar',x.id),{pid:x.pid,by:user.uid,t:x.t,b:F.Bytes.fromUint8Array(new Uint8Array(await x.blob.arrayBuffer()))}),120000),
 async getPhoto(id,i){const s=await T(F.getDoc(P(id,'rasmlar',i)),120000);if(!s.exists())return null;const d=s.data();return{id:i,pid:d.pid,t:d.t,blob:new Blob([d.b.toUint8Array()],{type:'image/jpeg'})};},
 delPhoto:(id,i)=>del(P(id,'rasmlar',i)).catch(no403),
 async drop(id,say){const pts=(await T(F.getDocs(C(id,'nuqtalar')))).docs;let n=0;for(const d of pts){for(const i of d.data().ph||[])await del(P(id,'rasmlar',i)).catch(no403);await del(P(id,'nuqtalar',d.id));say(++n,pts.length);}
  for(const m of(await T(F.getDocs(C(id,'azolar')))).docs)if(m.id!==user.uid)await del(P(id,'azolar',m.id));await del(P(id,'maxfiy','kalit'));await del(P(id,'azolar',user.uid));await del(P(id));await del(MY(id));}
};})();
