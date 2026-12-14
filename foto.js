/* LTQ2 Check: GPS, nome da rua (OpenStreetMap, recebe só as coordenadas), carimbo na foto e localização no arquivo (EXIF).
   Tudo funciona sem internet: a foto é carimbada na hora com data/hora + coordenadas; o nome da rua entra depois, quando a internet voltar. */
"use strict";
(function(G){
const pad=n=>String(n).padStart(2,"0");
const fmtC=v=>v==null?"":(+v).toFixed(6);
const fmtDH=iso=>{const d=new Date(iso);return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`};
function tzOff(d){const o=-d.getTimezoneOffset();return (o>=0?"+":"-")+pad(Math.floor(Math.abs(o)/60))+":"+pad(Math.abs(o)%60)}
function distM(a,b){const R=6371000,r=Math.PI/180,dLa=(b.lat-a.lat)*r,dLo=(b.lon-a.lon)*r;
  const h=Math.sin(dLa/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h))}

/* ---------- GPS ---------- */
const GPS={watch:null,best:null,last:null,erro:null,ate:0,onchange:null,
  ligar(ms=180000){this.ate=Date.now()+ms;if(!navigator.geolocation)return;
    if(this.watch==null){this.erro=null;
      this.watch=navigator.geolocation.watchPosition(p=>{this.erro=null;const c=p.coords;
        this.last={lat:c.latitude,lon:c.longitude,acc:c.accuracy,alt:c.altitude,t:p.timestamp};
        const b=this.best;if(!b||c.accuracy<=b.acc||Date.now()-b.t>10000||distM(b,this.last)>b.acc+c.accuracy)this.best=this.last;
        this.onchange&&this.onchange()},e=>{this.erro=e;this.onchange&&this.onchange()},{enableHighAccuracy:true,maximumAge:5000,timeout:30000});
      clearInterval(this._iv);this._iv=setInterval(()=>{if(Date.now()>this.ate)this.desligar()},5000)}
    this.onchange&&this.onchange()},
  desligar(){if(this.watch!=null)navigator.geolocation.clearWatch(this.watch);this.watch=null;clearInterval(this._iv);this.onchange&&this.onchange()},
  fresco(){const b=this.best;return b&&Date.now()-b.t<30000?b:null},
  async esperar(ms=10000){this.ligar();const fim=Date.now()+ms;
    while(Date.now()<fim){const b=this.fresco();if(b&&b.acc<=25)return b;if(this.erro&&this.erro.code===1)return null;await new Promise(r=>setTimeout(r,400))}
    return this.fresco()||this.last},
  estado(){if(!navigator.geolocation)return {c:"bad",t:"Sem GPS"};
    if(this.erro&&this.erro.code===1)return {c:"bad",t:"GPS bloqueado"};
    if(this.watch==null)return {c:"",t:"GPS em espera"};
    const b=this.fresco();if(!b)return {c:"mid",t:"Procurando GPS…"};
    return {c:b.acc<=25?"ok":"mid",t:`GPS ±${Math.round(b.acc)} m`}}
};

/* ---------- Nome da rua ---------- */
const geoCache=new Map();let geoFila=Promise.resolve(),geoUlt=0;
function geocodificar(lat,lon){
  const k=lat.toFixed(4)+","+lon.toFixed(4);if(geoCache.has(k))return Promise.resolve(geoCache.get(k));
  const run=async()=>{const w=geoUlt+1100-Date.now();if(w>0)await new Promise(r=>setTimeout(r,w));geoUlt=Date.now();
    const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),8000);
    try{const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=pt-BR&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}`,{signal:ctl.signal});
      if(!r.ok)throw new Error("HTTP "+r.status);const j=await r.json();if(j.error)throw new Error(j.error);
      const end=montarEnd(j);geoCache.set(k,end);return end}finally{clearTimeout(to)}};
  const p=geoFila.then(run,run);geoFila=p.catch(()=>{});return p}
function montarEnd(j){const a=j.address||{};
  const uf=(a["ISO3166-2-lvl4"]||"").replace(/^BR-/,"")||"";
  const e={rua:a.road||a.pedestrian||a.footway||a.path||a.track||a.residential||a.industrial||"",numero:a.house_number||"",
    bairro:a.suburb||a.neighbourhood||a.quarter||a.city_district||a.hamlet||"",cidade:a.city||a.town||a.village||a.municipality||"",uf,cep:a.postcode||""};
  const l1=[e.rua?(e.rua+(e.numero?", "+e.numero:"")):"",e.bairro].filter(Boolean).join(" - ");
  const l2=[[e.cidade,e.uf].filter(Boolean).join("/"),e.cep?"CEP "+e.cep:""].filter(Boolean).join(" · ");
  e.linha1=l1||(j.name||"Endereço sem nome de rua");e.linha2=l2;e.completo=[l1,l2].filter(Boolean).join(", ")||j.display_name||"";
  return e}

/* ---------- Imagem ---------- */
function carregarImg(blob){return new Promise((res,rej)=>{const u=URL.createObjectURL(blob),i=new Image();i.onload=()=>{res(i);setTimeout(()=>URL.revokeObjectURL(u),1000)};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error("Imagem inválida"))};i.src=u})}
async function reduzir(blob,max=3072){const im=await carregarImg(blob);let w=im.naturalWidth,h=im.naturalHeight;const s=Math.min(1,max/Math.max(w,h));w=Math.round(w*s);h=Math.round(h*s);
  const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);
  return await new Promise(r=>c.toBlob(r,"image/jpeg",.9))}
function quebrar(ctx,txt,maxW){const pal=String(txt).split(" ");const out=[];let l="";for(const p of pal){const t=l?l+" "+p:p;if(ctx.measureText(t).width>maxW&&l){out.push(l);l=p}else l=t}if(l)out.push(l);return out}
/* f: {ts,lat,lon,acc,fonte,end,endStatus,legenda,insp,inspetor} */
function linhasCarimbo(f){const L=[];
  if(f.end){L.push({t:f.end.linha1,b:1});if(f.end.linha2)L.push({t:f.end.linha2})}
  else if(f.lat!=null)L.push({t:"Endereço pendente (sem internet)",b:1});
  else L.push({t:"Sem localização (GPS indisponível)",b:1});
  if(f.lat!=null)L.push({t:`${fmtC(f.lat)}, ${fmtC(f.lon)}  ±${Math.round(f.acc||0)} m${f.fonte==="exif"?"  (GPS da foto)":f.fonte==="envio"?"  (GPS no envio)":""}`});
  L.push({t:`${fmtDH(f.ts)}  ·  ${f.insp}`});
  if(f.legenda)L.push({t:f.legenda,i:1});
  if(f.nota)L.push({t:"Anotação: "+f.nota,b:1});
  if(f.inspetor)L.push({t:"Inspetor: "+f.inspetor});
  return L}
async function carimbar(orig,f){try{await document.fonts.ready}catch(e){}
  const base=await carregarImg(orig);const w=base.naturalWidth,h=base.naturalHeight;
  const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.drawImage(base,0,0);
  const fs=Math.max(14,Math.round(Math.min(w,h)/28)),lh=Math.round(fs*1.32),padX=Math.round(fs*.8),maxW=w-padX*2;
  const fam="'PJ',system-ui,-apple-system,sans-serif";
  const rows=[];for(const l of linhasCarimbo(f)){x.font=`${l.b?800:600} ${l.b?Math.round(fs*1.08):fs}px ${fam}`;for(const q of quebrar(x,l.t,maxW))rows.push({...l,t:q})}
  const bh=rows.length*lh+Math.round(fs*1.1);
  const g=x.createLinearGradient(0,h-bh-fs*2,0,h);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(.25,"rgba(0,0,0,.62)");g.addColorStop(1,"rgba(0,0,0,.8)");
  x.fillStyle=g;x.fillRect(0,h-bh-fs*2,w,bh+fs*2);
  x.fillStyle="#ff8a1c";x.fillRect(padX,h-bh-Math.round(fs*.2),Math.round(fs*2.2),Math.max(3,Math.round(fs*.16)));
  let y=h-bh+Math.round(fs*.55)+fs;x.textBaseline="alphabetic";x.shadowColor="rgba(0,0,0,.6)";x.shadowBlur=Math.round(fs*.25);
  for(const r of rows){x.font=`${r.i?"italic ":""}${r.b?800:600} ${r.b?Math.round(fs*1.08):fs}px ${fam}`;x.fillStyle=r.b?"#ffffff":"#f0ebe6";x.fillText(r.t,padX,y);y+=lh}
  const jpg=await new Promise(r=>c.toBlob(r,"image/jpeg",.86));
  return new Blob([EXIF.inserir(new Uint8Array(await jpg.arrayBuffer()),f)],{type:"image/jpeg"})}

/* ---------- EXIF: lê GPS/data de fotos da galeria e grava GPS/data/descrição na foto salva ---------- */
const EXIF={
  ler(u8){try{if(u8[0]!==0xFF||u8[1]!==0xD8)return null;let p=2;
    while(p<u8.length-4){if(u8[p]!==0xFF)return null;const m=u8[p+1],len=(u8[p+2]<<8)|u8[p+3];
      if(m===0xE1&&String.fromCharCode(...u8.slice(p+4,p+8))==="Exif")return this._tiff(new DataView(u8.buffer,u8.byteOffset+p+10,len-8));
      if(m===0xDA)return null;p+=2+len}}catch(e){}return null},
  _tiff(dv){const le=dv.getUint16(0)===0x4949,u16=o=>dv.getUint16(o,le),u32=o=>dv.getUint32(o,le);
    const ifd=o=>{const n=u16(o),r={};for(let i=0;i<n;i++){const e=o+2+i*12;r[u16(e)]={type:u16(e+2),cnt:u32(e+4),off:e+8}}return r};
    const rat=(e,i)=>{const o=u32(e.off)+i*8;return u32(o)/u32(o+4)};
    const asc=e=>{const o=e.cnt>4?u32(e.off):e.off;let s="";for(let i=0;i<e.cnt-1;i++)s+=String.fromCharCode(dv.getUint8(o+i));return s};
    const i0=ifd(u32(4)),out={};
    if(i0[0x8769]){const ex=ifd(u32(i0[0x8769].off));if(ex[0x9003])out.dt=asc(ex[0x9003])}
    if(i0[0x8825]){const g=ifd(u32(i0[0x8825].off));
      if(g[2]&&g[4]){const dms=e=>rat(e,0)+rat(e,1)/60+rat(e,2)/3600;
        out.lat=dms(g[2])*(g[1]&&asc(g[1])==="S"?-1:1);out.lon=dms(g[4])*(g[3]&&asc(g[3])==="W"?-1:1);
        if(g[0x1F])out.acc=rat(g[0x1F],0)}}
    return out},
  inserir(jpg,f){
    const ascii=s=>String(s).replace(/·/g,"-").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^\x20-\x7e]/g,"?");
    const A=s=>{const b=new TextEncoder().encode(ascii(s)+"\0");return{type:2,cnt:b.length,data:b}};
    const R=arr=>{const d=new DataView(new ArrayBuffer(arr.length*8));arr.forEach(([n,dn],i)=>{d.setUint32(i*8,n,true);d.setUint32(i*8+4,dn,true)});return{type:5,cnt:arr.length,data:new Uint8Array(d.buffer)}};
    const B=arr=>({type:1,cnt:arr.length,data:new Uint8Array(arr)});
    const L=v=>{const d=new DataView(new ArrayBuffer(4));d.setUint32(0,v,true);return{type:4,cnt:1,data:new Uint8Array(d.buffer)}};
    const d=new Date(f.ts),dt=`${d.getFullYear()}:${pad(d.getMonth()+1)}:${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    const dms=v=>{v=Math.abs(v);const g=Math.floor(v),mf=(v-g)*60,m=Math.floor(mf),s=Math.round((mf-m)*60*10000);return R([[g,1],[m,1],[s,10000]])};
    const desc=[f.insp,f.legenda||"",f.nota?"Anotacao: "+f.nota:"",f.end?f.end.completo:"",f.inspetor?"Inspetor: "+f.inspetor:""].filter(Boolean).join(" | ");
    const ifd0=[[0x010E,A(desc||"Checklist")],[0x0131,A("LTQ2 Check")],[0x0132,A(dt)],[0x8769,null],[0x8825,null]];
    const exif=[[0x9003,A(dt)],[0x9011,A(tzOff(d))]];
    let gps=null;
    if(f.lat!=null){gps=[[0x0000,B([2,3,0,0])],[0x0001,A(f.lat<0?"S":"N")],[0x0002,dms(f.lat)],[0x0003,A(f.lon<0?"W":"E")],[0x0004,dms(f.lon)]];
      if(f.alt!=null&&isFinite(f.alt)){gps.push([0x0005,B([f.alt<0?1:0])]);gps.push([0x0006,R([[Math.round(Math.abs(f.alt)*100),100]])])}
      if(f.acc!=null)gps.push([0x001F,R([[Math.round(f.acc*100),100]])])}
    else ifd0.pop();
    const size=es=>2+es.length*12+4+es.reduce((s,[,v])=>s+(v&&v.data.length>4?v.data.length+(v.data.length&1):0),0);
    const o0=8,oE=o0+size(ifd0),oG=oE+size(exif),tot=oG+(gps?size(gps):0);
    ifd0[3][1]=L(oE);if(gps)ifd0[4][1]=L(oG);
    const buf=new Uint8Array(tot),dv=new DataView(buf.buffer);
    buf.set([0x49,0x49,0x2A,0,8,0,0,0]);
    const write=(es,o)=>{dv.setUint16(o,es.length,true);let vo=o+2+es.length*12+4;
      es.forEach(([tag,v],i)=>{const e=o+2+i*12;dv.setUint16(e,tag,true);dv.setUint16(e+2,v.type,true);dv.setUint32(e+4,v.cnt,true);
        if(v.data.length<=4)buf.set(v.data,e+8);else{dv.setUint32(e+8,vo,true);buf.set(v.data,vo);vo+=v.data.length+(v.data.length&1)}});
      dv.setUint32(o+2+es.length*12,0,true)};
    write(ifd0,o0);write(exif,oE);if(gps)write(gps,oG);
    const hdr=new TextEncoder().encode("Exif\0\0"),segLen=2+hdr.length+tot;
    if(segLen>65535)return jpg;
    const out=new Uint8Array(jpg.length+2+segLen);out.set([0xFF,0xD8,0xFF,0xE1,segLen>>8,segLen&255]);out.set(hdr,6);out.set(buf,6+hdr.length);out.set(jpg.subarray(2),4+segLen);
    return out}
};

G.CKFoto={GPS,geocodificar,reduzir,carimbar,EXIF,fmtC,fmtDH,tzOff,pad};
})(window);
