/* DalaNuqta — hammaga ko'rinadigan tayyor qatlam: Farg'ona kuzgi ekinlari (bug'doy), 2026-yil dekabr.
   Uzoqdan bitta umumiy rasm, 12-zumdan boshlab konturlar kataklab yuklanadi. Ko'rilgan kataklarni sw.js saqlaydi, internetsiz ham chiqadi. */
window.Qatlam=(map,busy)=>{'use strict';
 const D='qatlam/fargona-2026/',Z=12,cv=L.canvas({padding:.3,tolerance:4}),G=L.layerGroup(),R=new Map();
 let I=null,ov=null,on=false,osm=false;
 const js=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();});
 const st=()=>osm?{color:'#8a5200',weight:2,fillColor:'#e0a100',fillOpacity:.22}:{color:'#ffe840',weight:2,fillColor:'#ffe840',fillOpacity:.1};
 const dec=f=>{const o=[];let x=0,y=0;for(let i=0;i<f.length;i+=2){x+=f[i];y+=f[i+1];o.push([x/1e5,y/1e5]);}return o;};
 const son=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:n<10?1:0});
 async function cell(k){R.set(k,null);try{const v=await js(D+k+'.json');if(!R.has(k))return;const g=L.layerGroup();
   v.forEach(([ga,e,pl])=>L.polygon(pl.map(p=>p.map(dec)),{renderer:cv,...st()}).on('click',ev=>{if(busy())return;L.DomEvent.stop(ev);
    L.popup({maxWidth:250}).setLatLng(ev.latlng).setContent(`<b>Kuzgi ekin, ehtimol bug'doy</b><br>${son(ga)} ga, model ishonchi ${e}%<br><small>2026-yil dekabr surati. Dalada tekshirilmagan.</small>`).openOn(map);}).addTo(g));
   R.set(k,g);if(on&&map.getZoom()>=Z)g.addTo(G);}catch(x){R.delete(k);}}
 function upd(){if(!on||!I)return;const near=map.getZoom()>=Z;
  if(near){if(map.hasLayer(ov))map.removeLayer(ov);if(!map.hasLayer(G))G.addTo(map);}else{if(map.hasLayer(G))map.removeLayer(G);if(!map.hasLayer(ov))ov.addTo(map);return;}
  const b=map.getBounds().pad(.15);for(const k in I.k){const q=I.k[k],see=b.intersects([[q[0],q[1]],[q[2],q[3]]]),g=R.get(k);
   if(see){if(g===undefined)cell(k);else if(g&&!G.hasLayer(g))G.addLayer(g);}else if(g&&G.hasLayer(g))G.removeLayer(g);}}
 map.on('moveend',upd);
 return{base(k){osm=k==='osm';R.forEach(g=>g&&g.eachLayer(p=>p.setStyle(st())));},
  async set(v){on=v;if(!v){map.removeLayer(G);if(ov)map.removeLayer(ov);return;}
   if(!I){I=await js(D+'index.json');ov=L.imageOverlay(D+'umumiy.png',I.png,{interactive:false,opacity:.9,attribution:'Kuzgi ekin: model, 2026-yil dekabr (Sentinel-2, Landsat)'});}
   upd();},
  go(){if(I)map.fitBounds(I.png);},near(){return !!I&&map.getBounds().intersects(I.png);}};
};
