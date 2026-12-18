/* LTQ2 Check: checklist da Brigada de Incêndio (extintores e caixas de abrigo).
   Funciona sem internet. Dados e fotos ficam só neste aparelho (IndexedDB) até a pessoa enviar. */
"use strict";
const VERSAO="1.0";
const I=window.CK_ITENS,F=window.CKFoto,P=window.CKPlan,GPS=F.GPS;
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=(n,k=2)=>String(n).padStart(k,"0");
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const isoBr=P.isoBr;
const brIso=t=>{const m=String(t||"").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);if(!m)return "";const d=new Date(+m[3],+m[2]-1,+m[1]);return d.getDate()==+m[1]&&d.getMonth()==+m[2]-1?`${m[3]}-${m[2]}-${m[1]}`:""};
const dh=ts=>ts?new Date(ts).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):"";
const ITEM=new Map([...I.EXT,...I.CX].map(it=>[it.k,it]));

/* ---------- Armazenamento ---------- */
const LS={get(k,d){try{const v=localStorage.getItem("ltq2:"+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem("ltq2:"+k,JSON.stringify(v))}catch(e){}}};
let dbP=null;
function db(){return dbP||(dbP=new Promise((ok,err)=>{const r=indexedDB.open("ltq2-check",1);
  r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore("insp",{keyPath:"id"});const f=d.createObjectStore("fotos",{keyPath:"id"});f.createIndex("insp","insp");d.createObjectStore("blobs")};
  r.onsuccess=()=>ok(r.result);r.onerror=()=>err(r.error)}))}
async function tx(st,mode,fn){const d=await db();return new Promise((ok,err)=>{const t=d.transaction(st,mode);let out;const q=fn(t.objectStore(st));if(q)q.onsuccess=()=>out=q.result;t.oncomplete=()=>ok(out);t.onerror=()=>err(t.error);t.onabort=()=>err(t.error)})}
const DB={
  insps:()=>tx("insp","readonly",s=>s.getAll()),get:id=>tx("insp","readonly",s=>s.get(id)),put:i=>tx("insp","readwrite",s=>s.put(i)),del:id=>tx("insp","readwrite",s=>s.delete(id)),
  fotos:()=>tx("fotos","readonly",s=>s.getAll()),fotosDe:id=>tx("fotos","readonly",s=>s.index("insp").getAll(id)),putF:f=>tx("fotos","readwrite",s=>s.put(f)),delF:id=>tx("fotos","readwrite",s=>s.delete(id)),
  blob:k=>tx("blobs","readonly",s=>s.get(k)),putB:(k,b)=>tx("blobs","readwrite",s=>s.put(b,k)),delB:k=>tx("blobs","readwrite",s=>s.delete(k))};
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
/* Código do aparelho (entra no ID para não repetir entre inspetores) */
function dev(){let d=LS.get("dev");if(!d){const a="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";d="";const r=crypto.getRandomValues(new Uint8Array(4));for(const x of r)d+=a[x%a.length];LS.set("dev",d)}return d}
function novoId(){const n=(LS.get("seq",0)||0)+1;LS.set("seq",n);return `BRG-${dev()}-${pad(n,5)}`}

/* ---------- Interface básica ---------- */
function toast(t,ms){const el=$("#toast");el.textContent=t;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>el.hidden=true,ms||2600)}
function modal(html){const m=$("#modal"),s=m.querySelector(".sheet");s.innerHTML=html;m.hidden=false;
  return new Promise(res=>{const fim=v=>{m.hidden=true;s.innerHTML="";m.onclick=null;res(v)};
    m.onclick=e=>{if(e.target===m)return fim(null);const b=e.target.closest("[data-v]");if(b)fim(b.dataset.v)}})}
const confirmar=(t,txt,sim,perigo)=>modal(`<h3>${esc(t)}</h3><p class="muted">${txt}</p><div class="acts"><button class="btn ${perigo?"danger":"pri"}" data-v="sim">${esc(sim||"Confirmar")}</button><button class="btn" data-v="nao">Cancelar</button></div>`).then(v=>v==="sim");
function bottom(html){const b=$("#bottom");if(!html){b.hidden=true;$("#bottomIn").innerHTML="";return}$("#bottomIn").innerHTML=html;b.hidden=false}
/* some a barra de baixo quando o teclado abre (iPhone) */
const toque=matchMedia("(pointer:coarse)").matches;
document.addEventListener("focusin",e=>{if(toque&&e.target.matches("input:not([type=checkbox]):not([type=radio]),textarea,select"))document.body.classList.add("kb")});
document.addEventListener("focusout",()=>setTimeout(()=>{if(!document.activeElement||!document.activeElement.matches("input,textarea,select"))document.body.classList.remove("kb")},80));
function nomeApp(){return LS.get("nomeApp","")||"LTQ2 Check"}
function aplicarNome(){$("#appNome").textContent=nomeApp();document.title=nomeApp()}

/* ---------- Inspetor (regra fixa: sem nome ou matrícula, não começa) ---------- */
const inspetor=()=>LS.get("inspetor",null);
const inspOk=x=>!!x&&((x.nome||"").trim().length>=3||(x.mat||"").trim().length>=3);
const inspTxt=x=>x?[x.nome,x.mat?"Mat. "+x.mat:""].filter(Boolean).join(" · "):"";
function telaGate(volta){bottom("");const x=inspetor()||{};
  $("#app").innerHTML=`<div class="gate"><img class="logo" src="icons/logo-l2.png" alt=""><h1>${esc(nomeApp())}</h1>
  <p class="muted">Checklist da Brigada de Incêndio</p>
  <div class="card"><h2 style="margin-top:0">Quem vai fazer o checklist?</h2>
  <p class="muted small">Obrigatório: informe seu <b>nome</b> ou sua <b>matrícula</b>. Sem isso o checklist não começa. Fica gravado em cada inspeção e no carimbo das fotos.</p>
  <label class="fld"><span>Nome</span><input type="text" id="gNome" autocomplete="name" value="${esc(x.nome||"")}" placeholder="Seu nome"></label>
  <label class="fld"><span>Matrícula</span><input type="text" id="gMat" autocapitalize="off" value="${esc(x.mat||"")}" placeholder="ex.: cc65386"></label>
  <div id="gErr" class="alert err" hidden>Preencha o nome (3 letras ou mais) ou a matrícula para continuar.</div>
  <button class="btn pri big" id="gOk">Entrar</button></div></div>`;
  $("#gOk").onclick=()=>{const v={nome:$("#gNome").value.trim().replace(/\s+/g," "),mat:$("#gMat").value.trim()};
    if(!inspOk(v)){$("#gErr").hidden=false;return}LS.set("inspetor",v);toast("Olá, "+(v.nome?v.nome.split(" ")[0]:v.mat)+"!");volta?volta():go("#")}}

/* ---------- Rotas ---------- */
let cur=null,fotos=[],urls=new Map(),fotoAlvo=null;
const go=h=>{if(location.hash===h||(h==="#"&&!location.hash))rota();else location.hash=h};
window.addEventListener("hashchange",rota);
async function rota(){aplicarNome();
  if(!inspOk(inspetor())){telaGate();return}
  const h=location.hash.replace(/^#/,"");
  if(h==="nova")return telaChave(null);
  if(h==="enviar")return telaEnviar();
  if(h.startsWith("c/")){const i=await DB.get(decodeURIComponent(h.slice(2)));if(!i){go("#");return}await abrir(i);return i.status==="finalizada"?telaFim():telaChecklist()}
  if(h.startsWith("k/")){const i=await DB.get(decodeURIComponent(h.slice(2)));if(!i){go("#");return}return telaChave(i)}
  return telaInicio()}
async function abrir(i){if(!cur||cur.id!==i.id){limparUrls();cur=i;fotos=(await DB.fotosDe(i.id)).sort((a,b)=>a.ts-b.ts)}else cur=i}
function limparUrls(){for(const u of urls.values())URL.revokeObjectURL(u);urls.clear()}
async function url(f){if(urls.has(f.id))return urls.get(f.id);const b=await DB.blob(f.id);const u=b?URL.createObjectURL(b):"";urls.set(f.id,u);return u}
$("#goHome").onclick=()=>go("#");

/* ---------- Início ---------- */
let filtroIni="todos";
async function telaInicio(){cur=null;limparUrls();
  const todas=(await DB.insps()).sort((a,b)=>b.inicio-a.inicio),x=inspetor();
  const st=i=>i.status!=="finalizada"?"R":i.enviadoEm?"E":"F";
  const n={R:0,F:0,E:0};todas.forEach(i=>n[st(i)]++);
  const lista=todas.filter(i=>filtroIni==="todos"||st(i)===filtroIni);const rasc=todas.find(i=>i.status!=="finalizada");
  $("#app").innerHTML=`
  <div class="card who"><div style="display:flex;gap:10px;align-items:center"><div class="av">${esc((x.nome||x.mat||"?").trim()[0].toUpperCase())}</div><div><small>Inspetor</small><b>${esc(inspTxt(x))}</b></div></div><button class="linkbtn" id="troca">Trocar</button></div>
  <button class="btn pri big camhero" id="bFoto">📷 Tirar foto<small>${rasc?"no checklist "+esc(rasc.id):"começa um checklist novo"}</small></button>
  <div class="hero" style="margin:14px 0 2px">Brigada de Incêndio</div><p class="muted" style="margin:0 0 6px">Extintores e caixas de abrigo · fotos com GPS e carimbo</p>
  <div class="kpis"><div class="kpi"><b>${n.R}</b><span>Em andamento</span></div><div class="kpi ${n.F?"nc":""}"><b>${n.F}</b><span>A enviar</span></div><div class="kpi ok"><b>${n.E}</b><span>Enviados</span></div></div>
  <div class="chips" style="margin-top:12px">${[["todos","Todos"],["R","Em andamento"],["F","A enviar"],["E","Enviados"]].map(([k,t])=>`<button class="chip ${filtroIni===k?"on":""}" data-f="${k}">${t}</button>`).join("")}</div>
  ${lista.length?lista.map(i=>{const s=P.contagem(i),e=st(i);return `<button class="card insp" data-id="${esc(i.id)}"><div class="l1"><span class="num">${esc(i.id)}</span>${e==="R"?'<span class="res R">Em andamento</span>':e==="E"?'<span class="res E">Enviado</span>':s.NC?`<span class="res NC">${s.NC} NC</span>`:'<span class="res C">Conforme</span>'}</div>
    <div class="nm">${esc(rotuloEq(i))}</div><div class="muted small">${esc([dh(i.inicio),i.gerencia,i.turno?"Turno "+i.turno:""].filter(Boolean).join(" · "))}</div>
    ${e==="R"?`<div class="bar"><i style="width:${s.total?Math.round(s.aval/s.total*100):0}%"></i></div>`:""}</button>`}).join(""):`<div class="empty">${todas.length?"Nada neste filtro.":"Nenhum checklist ainda.<br>Toque em <b>+ Novo checklist</b> para começar."}</div>`}`;
  $("#troca").onclick=()=>telaGate(()=>go("#"));
  $("#bFoto").onclick=async()=>{GPS.ligar();if(!rasc){LS.set("fotoApos",1);go("#nova");return}
    await abrir(rasc);location.hash="#c/"+encodeURIComponent(rasc.id);setTimeout(()=>{const falta=secoes().map(x=>x[0]+"_FOTO").find(k=>!fotosItem(k).length);falta?cameraPara(falta):fotoRapida()},250)};
  $("#app").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{filtroIni=b.dataset.f;telaInicio()});
  $("#app").querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>go("#c/"+encodeURIComponent(b.dataset.id)));
  bottom(`<div class="navb" style="width:100%"><button class="btn" id="bLista">📋<small>Lista</small></button><button class="btn pri" id="bNovo">＋ Novo checklist</button><button class="btn" id="bEnv">✉︎<small>Enviar${n.F?" ("+n.F+")":""}</small></button></div>`);
  $("#bLista").onclick=()=>{filtroIni="todos";telaInicio();scrollTo(0,0)};$("#bNovo").onclick=()=>go("#nova");$("#bEnv").onclick=()=>go("#enviar")}
function rotuloEq(i){const a=[];if(i.tipo!=="CX")a.push("Extintor "+(i.numExt||"s/nº"));if(i.tipo!=="EXT")a.push("Caixa de abrigo "+(i.numCx||"s/nº"));
  const loc=(i.r||{})[i.tipo==="CX"?"CX_LOCAL":"EXT_LOCAL"];return a.join(" + ")+(loc?" · "+loc:"")}

/* ---------- Seção chave ---------- */
function telaChave(i){const x=inspetor(),u=LS.get("ult",{}),hist=LS.get("hist",{dir:["LQ"],ger:[]});const e=i||{diretoria:u.diretoria||"",gerencia:u.gerencia||"",turno:u.turno||"",tipo:"",numExt:"",numCx:""};
  $("#app").innerHTML=`<h1>${i?"Editar seção chave":"Novo checklist"}</h1>
  <div class="card who"><div><small class="muted">Inspetor</small><br><b>${esc(inspTxt(x))}</b></div><button class="linkbtn" id="troca">Trocar</button></div>
  <div class="card"><div class="gtit" style="margin-top:0">Seção chave</div>
  <label class="fld"><span>Diretoria <em>*</em></span><input type="text" id="kDir" list="lDir" value="${esc(e.diretoria)}" placeholder="ex.: LQ"></label>
  <label class="fld"><span>Gerência <em>*</em></span><input type="text" id="kGer" list="lGer" value="${esc(e.gerencia)}" placeholder="Digite ou escolha"></label>
  <datalist id="lDir">${hist.dir.map(v=>`<option value="${esc(v)}">`).join("")}</datalist><datalist id="lGer">${hist.ger.map(v=>`<option value="${esc(v)}">`).join("")}</datalist>
  <div class="fld"><span>Turno <em>*</em></span><div class="radios" id="kTurno">${I.TURNOS.map(t=>`<button type="button" data-t="${t}" class="${e.turno===t?"on":""}">${t}</button>`).join("")}</div></div>
  <div class="fld"><span>Tipo de material <em>*</em></span><div class="radios" id="kTipo">${Object.entries(I.TIPO_MAT).map(([k,t])=>`<button type="button" data-t="${k}" class="${e.tipo===k?"on":""}">${t}</button>`).join("")}</div></div>
  <label class="fld" id="fExt"><span>Número do material (extintor) <em>*</em></span><input type="text" id="kExt" inputmode="text" value="${esc(e.numExt)}"></label>
  <label class="fld" id="fCx"><span>Número do material (caixa de abrigo) <em>*</em></span><input type="text" id="kCx" value="${esc(e.numCx)}"></label>
  <div id="kErr" class="alert err" hidden></div></div>`;
  let turno=e.turno,tipo=e.tipo;
  const vis=()=>{$("#fExt").hidden=!(tipo==="EXT"||tipo==="AMB");$("#fCx").hidden=!(tipo==="CX"||tipo==="AMB")};vis();
  $("#kTurno").onclick=ev=>{const b=ev.target.closest("[data-t]");if(!b)return;turno=b.dataset.t;$("#kTurno").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b))};
  $("#kTipo").onclick=ev=>{const b=ev.target.closest("[data-t]");if(!b)return;tipo=b.dataset.t;$("#kTipo").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));vis()};
  $("#troca").onclick=()=>telaGate(()=>telaChave(i));
  bottom(`<button class="btn" id="kVolta">Voltar</button><button class="btn pri" id="kOk">${i?"Salvar":"Iniciar checklist"}</button>`);
  $("#kVolta").onclick=()=>i?go("#c/"+encodeURIComponent(i.id)):go("#");
  $("#kOk").onclick=async()=>{const v={diretoria:$("#kDir").value.trim(),gerencia:$("#kGer").value.trim(),turno,tipo,numExt:$("#kExt").value.trim(),numCx:$("#kCx").value.trim()};
    const f=[];if(!inspOk(inspetor()))f.push("inspetor (nome ou matrícula)");if(!v.diretoria)f.push("diretoria");if(!v.gerencia)f.push("gerência");if(!v.turno)f.push("turno");if(!v.tipo)f.push("tipo de material");
    if(v.tipo!=="CX"&&v.tipo&&!v.numExt)f.push("número do extintor");if(v.tipo!=="EXT"&&v.tipo&&!v.numCx)f.push("número da caixa de abrigo");
    if(f.length){$("#kErr").textContent="Falta: "+f.join(", ")+".";$("#kErr").hidden=false;return}
    if(v.tipo==="EXT")v.numCx="";if(v.tipo==="CX")v.numExt="";
    LS.set("ult",{diretoria:v.diretoria,gerencia:v.gerencia,turno:v.turno});
    const add=(a,x)=>[x,...a.filter(y=>y!==x)].slice(0,30);LS.set("hist",{dir:add(hist.dir,v.diretoria),ger:add(hist.ger,v.gerencia)});
    let n;if(i){n=Object.assign(i,v)}else{n=Object.assign({id:novoId(),inicio:Date.now(),status:"rascunho",inspetor:inspetor(),r:{},com:{},mang:{},versao:VERSAO,hist:[]},v);n.hist.push({em:Date.now(),ev:"Criado"})}
    if(n.numCx&&!n.r.CX_NUMERO)n.r.CX_NUMERO=n.numCx;
    await DB.put(n);cur=null;GPS.ligar();go("#c/"+encodeURIComponent(n.id));
    if(!i&&LS.get("fotoApos",0)){LS.set("fotoApos",0);setTimeout(()=>{if(cur&&cur.id===n.id)cameraPara(n.tipo==="CX"?"CX_FOTO":"EXT_FOTO")},400)}}}

/* ---------- Checklist ---------- */
let saveT=null;
function salvar(){if(!cur)return;$("#saveSt").textContent="Salvando…";clearTimeout(saveT);saveT=setTimeout(async()=>{try{await DB.put(cur);$("#saveSt").textContent="Salvo ✓";setTimeout(()=>$("#saveSt").textContent="",1500)}catch(e){$("#saveSt").textContent="Erro ao salvar"}},250)}
const secoes=()=>[...(cur.tipo!=="CX"?[["EXT","Extintor",I.EXT,cur.numExt]]:[]),...(cur.tipo!=="EXT"?[["CX","Caixa de abrigo",I.CX,cur.numCx]]:[])];
const fotosItem=k=>fotos.filter(f=>f.item===k);
const ehNC=it=>P.statusItem(it,cur.r[it.k])==="NAO_CONFORME";
function telaChecklist(){GPS.ligar();
  $("#app").innerHTML=`<div class="sticky"><div class="prog"><span id="pTxt"></span><span class="gps" id="gpsSt"></span></div><div class="bar"><i id="pBar" style="width:0"></i></div></div>
  <div class="card"><div class="l1" style="display:flex;justify-content:space-between;gap:8px"><b>${esc(cur.id)}</b><button class="linkbtn" id="edChave">Editar</button></div>
  <div class="muted small">${esc([cur.diretoria,cur.gerencia,"Turno "+cur.turno].join(" · "))}</div><div class="small">Inspetor: <b>${esc(inspTxt(cur.inspetor))}</b></div></div>
  ${secoes().map(([s,t,lista,num])=>`<section class="sec"><h2>${s==="EXT"?"🧯":"🚒"} ${t} ${esc(num||"")}<span class="n" id="n-${s}"></span></h2>${grupos(lista)}</section>`).join("")}
  <div class="card small muted">Fotos: carimbo com data/hora, coordenadas e rua. Sem internet, a foto é carimbada com as coordenadas e o nome da rua entra sozinho quando a internet voltar.</div>`;
  $("#edChave").onclick=()=>go("#k/"+encodeURIComponent(cur.id));
  bottom(`<div class="navb" style="width:100%"><button class="btn" id="cVolta">Início</button><button class="btn pri" id="cFoto">📷 Tirar foto</button><button class="btn" id="cFim">Finalizar</button></div>`);
  $("#cVolta").onclick=()=>go("#");$("#cFim").onclick=finalizar;$("#cFoto").onclick=fotoRapida;
  ligarItens();atualizarProg();renderThumbs()}
function grupos(lista){let g="",h="";for(const it of lista){if(it.g!==g){g=it.g;h+=`<div class="gtit">${esc(g)}</div>`}h+=htmlItem(it)}return h}
function htmlItem(it){const r=cur.r,v=r[it.k],vis=!it.se||it.se(r);if(!vis)return `<div id="it-${it.k}" hidden></div>`;
  const req=it.req||["ce","sn","sna","obs"].includes(it.t)?" <em>*</em>":"";
  const nc=ehNC(it);let cls="item",corpo="";
  const btns=(ops,tres)=>`<div class="opts ${tres?"tres":""}">${ops.map(([val,t,ruim])=>`<button type="button" class="opt ${ruim?"bad":(it.t==="ce"||it.nc)&&val!=="NA"?"good":"neu"} ${v===val?"on":""}" data-a="r" data-k="${it.k}" data-v="${val}">${t}</button>`).join("")}</div>`;
  switch(it.t){
    case "txt":case "num":return `<label class="fld" id="it-${it.k}"><span>${esc(it.q)}${req}</span><input type="text" ${it.t==="num"?'inputmode="numeric" pattern="[0-9]*"':""} data-k="${it.k}" value="${esc(v||"")}" placeholder="${esc(it.ph||"")}"></label>`;
    case "data":{const sv=v?P.situacaoVenc(v,cur.inicio):"";return `<label class="fld" id="it-${it.k}"><span>${esc(it.q)}${req} ${sv==="VENCIDO"?'<span class="tagv vencido">Vencido</span>':sv==="VENCE_EM_30_DIAS"?'<span class="tagv vence">Vence em até 30 dias</span>':""}</span><input type="text" inputmode="numeric" data-k="${it.k}" data-dt="1" maxlength="10" value="${esc(isoBr(v))}" placeholder="dd/mm/aaaa"></label>`}
    case "sel":return `<label class="fld" id="it-${it.k}"><span>${esc(it.q)}${req}</span><select data-k="${it.k}"><option value="">Selecione…</option>${it.ops.map(o=>`<option ${v===o?"selected":""}>${esc(o)}</option>`).join("")}</select></label>`;
    case "foto":corpo=`<div class="fotos" data-th="${it.k}"></div>${botoesFoto(it.k,"📷 Tirar foto")}${it.dica?`<div class="when">${esc(it.dica)}</div>`:""}`;
      if(fotosItem(it.k).length)cls+=" r-C";break;
    case "ce":corpo=btns([["CONFORME","Conforme"],["NAO_CONFORME","Não conforme",1]]);break;
    case "sn":corpo=btns([["SIM","Sim",it.nc==="SIM"],["NAO","Não",it.nc==="NAO"]]);break;
    case "sna":corpo=btns([["SIM","Sim",it.nc==="SIM"],["NAO","Não",it.nc==="NAO"],["NA","Não se aplica"]],1);break;
    case "obs":corpo=btns([["SIM","Sim"],["NAO","Não"]])+(v==="SIM"?`<label class="fld"><span>Descreva <em>*</em></span><textarea data-c="${it.k}" placeholder="Comentário">${esc(cur.com[it.k]||"")}</textarea></label>`:"");break;
    case "mang":corpo=htmlMang();break}
  if(it.t==="ce"||it.t==="sn"||it.t==="sna"){if(v)cls+=nc?" r-NC":" r-C"}
  if(it.t==="obs"&&v)cls+=" r-C";
  const ncb=nc?`<div class="ncbox"><div class="lbl">Não conformidade: foto obrigatória</div><div class="fotos" data-th="${it.k}"></div>${botoesFoto(it.k,"📷 Fotos da NC")}
    <label class="fld"><span>Comentário (o que foi encontrado)</span><textarea data-c="${it.k}" placeholder="Descreva a não conformidade">${esc(cur.com[it.k]||"")}</textarea></label></div>`:"";
  return `<div class="${cls}" id="it-${it.k}"><div class="tx">${esc(it.q)}${req}</div>${corpo}${ncb}</div>`}
function botoesFoto(k,t){return `<button type="button" class="fotobtn big" data-a="cam" data-k="${k}">${t}</button><div class="camrow2"><button type="button" class="linkbtn" data-a="nat" data-k="${k}">📱 Câmera do celular</button><button type="button" class="linkbtn" data-a="gal" data-k="${k}">🖼️ Galeria</button></div>`}
function htmlMang(){const m=cur.mang||(cur.mang={});
  return `<div class="mang">${I.MANG.map(t=>{const x=m[t.k]||{};const q=Math.min(+x.q||0,10);
    return `<div class="mrow ${x.on?"on":""}"><label class="ck"><input type="checkbox" data-m="${t.k}" data-f="on" ${x.on?"checked":""}> ${esc(t.q)}</label>
    ${x.on?`<div class="det">${t.outra?`<input type="text" data-m="${t.k}" data-f="desc" value="${esc(x.desc||"")}" placeholder="Metros e polegadas (ex.: 20 m com 1,5 pol.)">`:""}
    <input type="text" inputmode="numeric" pattern="[0-9]*" data-m="${t.k}" data-f="q" value="${esc(x.q||"")}" placeholder="Quantidade">
    ${q?`<div class="lim">Vencimento de cada mangueira</div><div class="vencs">${Array.from({length:q},(_,n)=>{const d=(x.venc||[])[n]||"",sv=d?P.situacaoVenc(d,cur.inicio):"";return `<input type="text" inputmode="numeric" maxlength="10" data-m="${t.k}" data-f="venc" data-n="${n}" data-dt="1" value="${esc(isoBr(d))}" placeholder="${n+1}ª dd/mm/aaaa" style="${sv==="VENCIDO"?"border-color:var(--nc)":""}">`}).join("")}</div>`:""}</div>`:""}</div>`}).join("")}</div>`}
function refazer(k){const it=ITEM.get(k),el=document.getElementById("it-"+k);if(it&&el){el.outerHTML=htmlItem(it);renderThumbs()}}
function ligarItens(){const app=$("#app");
  app.onclick=e=>{const b=e.target.closest("[data-a]");if(!b)return;const k=b.dataset.k;
    if(b.dataset.a==="r"){const it=ITEM.get(k),antes=cur.r[k];cur.r[k]=antes===b.dataset.v?"":b.dataset.v;
      refazer(k);for(const o of ITEM.values())if(o.se)refazer(o.k);salvar();atualizarProg();
      if(ehNC(it)&&!fotosItem(k).length)setTimeout(()=>{const el=document.getElementById("it-"+k);el&&el.querySelector(".ncbox")&&el.querySelector(".ncbox").scrollIntoView({block:"center",behavior:"smooth"})},60)}
    else if(b.dataset.a==="cam")cameraPara(k);
    else if(b.dataset.a==="nat"){fotoAlvo=k;GPS.ligar();$("#inCam").value="";$("#inCam").click()}
    else if(b.dataset.a==="gal"){fotoAlvo=k;GPS.ligar();$("#inGal").value="";$("#inGal").click()}
    else if(b.dataset.a==="foto")verFoto(b.dataset.id)};
  app.oninput=e=>{const t=e.target;
    if(t.dataset.dt){let d=t.value.replace(/\D/g,"").slice(0,8);if(d.length>4)d=d.slice(0,2)+"/"+d.slice(2,4)+"/"+d.slice(4);else if(d.length>2)d=d.slice(0,2)+"/"+d.slice(2);if(t.value!==d)t.value=d}
    if(t.dataset.k){const it=ITEM.get(t.dataset.k);if(it.t==="data"){const iso=brIso(t.value);if(iso||!t.value){cur.r[it.k]=iso;if(iso||!t.value)salvar()}}else{cur.r[it.k]=it.t==="num"?t.value.replace(/\D/g,""):t.value;salvar()}
      if(it.t==="sel"){for(const o of ITEM.values())if(o.se)refazer(o.k)}atualizarProg()}
    else if(t.dataset.c){cur.com[t.dataset.c]=t.value;salvar();atualizarProg()}
    else if(t.dataset.m){const x=cur.mang[t.dataset.m]||(cur.mang[t.dataset.m]={});const f=t.dataset.f;
      if(f==="on"){x.on=t.checked;refazer("CX_MANGUEIRAS")}else if(f==="q"){x.q=t.value.replace(/\D/g,"").slice(0,2)}else if(f==="desc")x.desc=t.value;
      else if(f==="venc"){const iso=brIso(t.value);(x.venc||(x.venc=[]))[+t.dataset.n]=iso||(t.value?((x.venc||[])[+t.dataset.n]||""):"")}
      salvar();atualizarProg()}};
  app.onchange=e=>{const t=e.target;
    if(t.dataset.m&&t.dataset.f==="q"){refazer("CX_MANGUEIRAS")}
    if(t.dataset.k&&ITEM.get(t.dataset.k).t==="data"){if(t.value&&!brIso(t.value))toast("Data inválida: use dd/mm/aaaa");refazer(t.dataset.k)}
    if(t.dataset.m&&t.dataset.f==="venc"){if(t.value&&!brIso(t.value))toast("Data inválida: use dd/mm/aaaa");else refazer("CX_MANGUEIRAS")}}}
async function renderThumbs(){for(const el of document.querySelectorAll("[data-th]")){const k=el.dataset.th,fs=fotosItem(k);
    el.innerHTML=(await Promise.all(fs.map(async(f,n)=>`<button type="button" class="th" data-a="foto" data-id="${f.id}"><img src="${await url(f)}" alt=""><span>${n+1}${f.nota?" · ✎":""}${f.endStatus==="pendente"?" · rua pend.":""}</span></button>`))).join("")}}
function atualizarProg(){if(!cur||!$("#pTxt"))return;const p=pendencias(),s=P.contagem(cur);
  const tot=s.total+obrigatorios().length,feitos=tot-p.length;
  $("#pTxt").innerHTML=`${Math.max(0,feitos)}/${tot} · <span class="${s.NC?"bad":""}">${s.NC} NC</span> · ${fotos.length} 📷`;$("#pBar").style.width=Math.round(Math.max(0,feitos)/tot*100)+"%";
  for(const [sec] of secoes()){const n=p.filter(x=>x.sec===sec).length,el=document.getElementById("n-"+sec);if(el)el.textContent=n?n+" pendente(s)":"✓ completo"}
  gpsUI()}
function gpsUI(){const el=$("#gpsSt");if(!el)return;const s=GPS.estado();el.className="gps "+s.c;el.textContent=s.t}
GPS.onchange=gpsUI;
function obrigatorios(){const out=[];for(const [sec,,lista] of secoes())for(const it of lista){if(it.se&&!it.se(cur.r))continue;if(it.req&&!["ce","sn","sna","obs"].includes(it.t))out.push([sec,it])}return out}
function pendencias(){const out=[];const r=cur.r;
  for(const [sec,,lista] of secoes())for(const it of lista){if(it.se&&!it.se(r))continue;const v=r[it.k];const P_=t=>out.push({sec,k:it.k,t});
    if(it.t==="foto"){if(it.req&&!fotosItem(it.k).length)P_(it.q+": falta a foto");continue}
    if(it.t==="mang"){for(const t of I.MANG){const x=(cur.mang||{})[t.k];if(x&&x.on){if(!(+x.q))P_(`Mangueiras ${t.q}: falta a quantidade`);if(t.outra&&!(x.desc||"").trim())P_("Mangueira 'Outra': informe metros e polegadas")}}continue}
    if(["ce","sn","sna","obs"].includes(it.t)){if(!v)P_(it.q+": sem resposta");else if(it.t==="obs"&&v==="SIM"&&!(cur.com[it.k]||"").trim())P_("Comentário adicional: descreva");
      else if(ehNC(it)&&!fotosItem(it.k).length)P_(it.q+": NC sem foto");continue}
    if(it.req&&(v==null||v===""))P_(it.q+": em branco")}
  return out}
async function finalizar(){const p=pendencias();
  if(p.length){const v=await modal(`<h3>Faltam ${p.length} ${p.length===1?"item":"itens"}</h3><p class="muted small">Para finalizar, complete:</p>${p.map(x=>`<div class="chk"><span class="ico">⚠️</span><button class="linkbtn" data-v="${x.k}">${esc(x.t)}</button></div>`).join("")}<div class="acts"><button class="btn" data-v="">Continuar preenchendo</button></div>`);
    if(v){const el=document.getElementById("it-"+v);if(el){el.scrollIntoView({block:"center",behavior:"smooth"});el.classList.add("pend");setTimeout(()=>el.classList.remove("pend"),2500)}}return}
  const s=P.contagem(cur);
  if(!await confirmar("Finalizar checklist?",`${s.aval} itens avaliados · <b class="${s.NC?"bad":"good"}">${s.NC} não conforme(s)</b> · ${fotos.length} foto(s). Depois de finalizado, ele vai para a lista <b>A enviar</b>.`,"Finalizar"))return;
  cur.status="finalizada";cur.fim=Date.now();cur.inspetor=inspetor();(cur.hist=cur.hist||[]).push({em:cur.fim,ev:"Finalizado"});
  clearTimeout(saveT);await DB.put(cur);telaFim(true)}

/* ---------- Finalizado ---------- */
function telaFim(recem){const s=P.contagem(cur);
  $("#app").innerHTML=`<div class="card" style="text-align:center;padding:22px"><div style="font-size:44px">${s.NC?"⚠️":"✅"}</div><h1>${recem?"Checklist finalizado":"Checklist "+esc(cur.id)}</h1>
  <p class="muted">${esc(rotuloEq(cur))}<br>${esc([cur.gerencia,"Turno "+cur.turno,dh(cur.fim)].join(" · "))}</p>
  <div class="kpis"><div class="kpi ok"><b>${s.C}</b><span>Conformes</span></div><div class="kpi ${s.NC?"nc":""}"><b>${s.NC}</b><span>Não conformes</span></div><div class="kpi"><b>${fotos.length}</b><span>Fotos</span></div></div>
  <p class="small muted">${cur.enviadoEm?"Enviado em "+dh(cur.enviadoEm):"Ainda não enviado."} · ID <b>${esc(cur.id)}</b></p></div>
  <div class="share"><button class="btn pri" id="fNovo">＋ Novo checklist (mesma área)</button><button class="btn" id="fEnv">✉︎ Enviar por e-mail</button><button class="btn" id="fVer">Ver / corrigir respostas</button><button class="btn danger" id="fDel">Apagar este checklist</button></div>`;
  bottom("");
  $("#fNovo").onclick=()=>go("#nova");$("#fEnv").onclick=()=>go("#enviar");
  $("#fVer").onclick=async()=>{if(!await confirmar("Reabrir para corrigir?","O checklist volta para <b>Em andamento</b>. Finalize de novo depois de corrigir.","Reabrir"))return;cur.status="rascunho";cur.enviadoEm=null;cur.hist.push({em:Date.now(),ev:"Reaberto"});await DB.put(cur);telaChecklist()};
  $("#fDel").onclick=async()=>{if(!await confirmar("Apagar checklist?",`O checklist ${esc(cur.id)} e as fotos dele serão apagados deste aparelho.`,"Apagar",1))return;await apagarInsp(cur.id);cur=null;go("#")}}
async function apagarInsp(id){for(const f of await DB.fotosDe(id)){await DB.delF(f.id);await DB.delB(f.id);await DB.delB(f.id+"o")}await DB.del(id)}

/* ---------- Fotos ---------- */
$("#inCam").onchange=async e=>{const fs=[...e.target.files];if(!fs[0])return;
  if(window.QualFoto&&!(await QualFoto.checar(fs[0],{refazer:()=>{$("#inCam").value="";$("#inCam").click()}})))return;
  receber(fs.slice(0,1),false)};
$("#inGal").onchange=e=>{const fs=[...e.target.files];if(fs.length)receber(fs,true)};
async function receber(files,daGaleria,semNota){const k=fotoAlvo;if(!cur||!k)return [];const novas=[];
  for(const file of files){toast("Preparando a foto…",20000);
    try{const ts=new Date();let pos=null,fonte="gps";
      if(daGaleria){const ex=F.EXIF.ler(new Uint8Array(await file.slice(0,262144).arrayBuffer()));
        if(ex&&ex.lat!=null&&isFinite(ex.lat)){pos={lat:ex.lat,lon:ex.lon,acc:ex.acc??null,alt:null};fonte="exif"}
        if(ex&&ex.dt){const m=ex.dt.match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/);if(m)ts.setTime(new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5],+m[6]).getTime())}}
      if(!pos){toast("Pegando a localização…",20000);pos=await GPS.esperar(daGaleria?5000:9000);if(daGaleria&&pos)fonte="envio"}
      const orig=await F.reduzir(file);const it=ITEM.get(k);
      const eq=k.startsWith("EXT")?"Extintor "+(cur.numExt||""):"Caixa de abrigo "+(cur.numCx||"");
      const f={id:uid(),insp:cur.id,item:k,ts:ts.getTime(),lat:pos?pos.lat:null,lon:pos?pos.lon:null,acc:pos?pos.acc:null,alt:pos?pos.alt:null,fonte:pos?fonte:"sem",
        end:null,endStatus:pos?"pendente":"sem-gps",legenda:`${eq.trim()} · ${it.t==="foto"?it.q:"NC: "+it.q}`.slice(0,140),inspetor:inspTxt(cur.inspetor)};
      if(pos&&navigator.onLine!==false){toast("Buscando o nome da rua…",20000);try{f.end=await F.geocodificar(f.lat,f.lon);f.endStatus="ok"}catch(e){}}
      const fin=await F.carimbar(orig,{...f,ts:f.ts,insp:cur.id});
      await DB.putB(f.id+"o",orig);await DB.putB(f.id,fin);await DB.putF(f);fotos.push(f);novas.push(f);
      if(!cur.gps&&f.lat!=null){cur.gps={lat:f.lat,lon:f.lon,acc:f.acc};cur.end=f.end;salvar()}
      toast(f.endStatus==="ok"?"Foto salva com rua e GPS":f.lat!=null?"Foto salva com GPS. A rua entra quando tiver internet":"Foto salva sem GPS (localização indisponível)")}
    catch(e){console.error(e);toast("Não consegui salvar a foto")}}
  refazer(k);atualizarProg();if(novas.length&&!semNota)await anotar(novas);return novas}
/* Câmera do app (várias fotos seguidas). Se não abrir, avisa e oferece a câmera do celular. */
async function cameraPara(k){if(!cur)return;fotoAlvo=k;GPS.ligar();const it=ITEM.get(k);
  const r=await CKCam.abrir({titulo:(k.startsWith("EXT")?"Extintor ":"Caixa ")+(k.startsWith("EXT")?cur.numExt:cur.numCx)+" · "+(it.t==="foto"?it.q:"NC: "+it.q)});
  if(Array.isArray(r)){if(r.length){fotoAlvo=k;await receber(r.map((b,n)=>new File([b],`cam-${Date.now()}-${n}.jpg`,{type:b.type||"image/jpeg"})),false)}return}
  const v=await modal(`<h3>${r==="negado"?"Câmera bloqueada":"Não consegui abrir a câmera do app"}</h3><p class="muted">${r==="negado"?"Permita o acesso à câmera para este app (no iPhone: Ajustes › Safari › Câmera › Permitir). ":""}Você pode usar a câmera do celular agora.</p><div class="acts"><button class="btn pri" data-v="nat">📱 Usar a câmera do celular</button><button class="btn" data-v="">Cancelar</button></div>`);
  if(v==="nat"){fotoAlvo=k;$("#inCam").value="";$("#inCam").click()}}
/* Anotação de cada foto (vai no carimbo e na planilha) */
async function anotar(lista){
  const html=await Promise.all(lista.map(async(f,n)=>`<div class="anot"><img src="${await url(f)}" alt=""><label class="fld"><span>Anotação da foto ${n+1}${lista.length>1?" de "+lista.length:""}</span><textarea data-nota="${f.id}" placeholder="O que esta foto mostra? (opcional)">${esc(f.nota||"")}</textarea></label></div>`));
  const m=$("#modal");const p=modal(`<h3>${lista.length>1?lista.length+" fotos salvas":"Foto salva"}</h3><p class="muted small">Escreva uma anotação para cada foto, se quiser. Ela entra no carimbo da foto e na planilha.</p>${html.join("")}<div class="acts"><button class="btn pri" data-v="ok">Salvar anotações</button><button class="btn" data-v="">Pular</button></div>`);
  const notas={};m.querySelectorAll("[data-nota]").forEach(t=>t.addEventListener("input",()=>notas[t.dataset.nota]=t.value.trim()));
  const v=await p;if(v!=="ok")return;
  for(const f of lista){const t=notas[f.id];if(t===undefined||t===(f.nota||""))continue;await salvarNota(f,t)}
  renderThumbs();toast("Anotações gravadas nas fotos")}
async function salvarNota(f,t){f.nota=t;const o=await DB.blob(f.id+"o");if(o){const fin=await F.carimbar(o,f);await DB.putB(f.id,fin)}await DB.putF(f);
  if(urls.has(f.id)){URL.revokeObjectURL(urls.get(f.id));urls.delete(f.id)}}
/* Botão rápido de foto: escolhe para onde vai a foto */
async function fotoRapida(){if(!cur)return;const alvos=[];
  for(const [sec,,lista] of secoes())for(const it of lista){if(it.se&&!it.se(cur.r))continue;if(it.t==="foto"||ehNC(it))alvos.push(it)}
  const v=await modal(`<h3>📷 Foto para…</h3>${alvos.map(it=>{const n=fotosItem(it.k).length;return `<button class="crit-opt" data-v="${it.k}"><b>${it.t==="foto"?esc(it.q):"NC: "+esc(it.q)}</b><small>${it.k.startsWith("EXT")?"Extintor":"Caixa de abrigo"} · ${n?n+" foto(s)":"sem foto"}</small></button>`}).join("")}<p class="muted small">Para foto de não conformidade, marque o item como “Não conforme” no checklist.</p><div class="acts"><button class="btn" data-v="">Cancelar</button></div>`);
  if(v)cameraPara(v)}
async function verFoto(id){const f=fotos.find(x=>x.id===id);if(!f)return;let nota=null;
  const ouvir=e=>{if(e.target.id==="vNota")nota=e.target.value.trim()};document.addEventListener("input",ouvir);
  const v=await modal(`<div class="viewer"><img src="${await url(f)}" alt=""></div><p class="small muted">${esc(f.legenda)}<br>${esc(dh(f.ts))}${f.lat!=null?` · ${F.fmtC(f.lat)}, ${F.fmtC(f.lon)}`:" · sem GPS"}${f.end?"<br>"+esc(f.end.completo):f.endStatus==="pendente"?"<br>Rua pendente (sem internet)":""}</p>
    ${cur.status!=="finalizada"?`<label class="fld"><span>Anotação</span><textarea id="vNota" placeholder="O que esta foto mostra?">${esc(f.nota||"")}</textarea></label>`:(f.nota?`<p><b>Anotação:</b> ${esc(f.nota)}</p>`:"")}
    <div class="acts">${cur.status!=="finalizada"?'<button class="btn pri" data-v="nota">Salvar anotação</button><button class="btn danger" data-v="del">Apagar foto</button>':""}<button class="btn" data-v="">Fechar</button></div>`);
  document.removeEventListener("input",ouvir);
  if(v==="nota"&&nota!==null&&nota!==(f.nota||"")){await salvarNota(f,nota);renderThumbs();toast("Anotação gravada na foto")}
  if(v==="del"){await DB.delF(id);await DB.delB(id);await DB.delB(id+"o");fotos=fotos.filter(x=>x.id!==id);refazer(f.item);atualizarProg()}}
/* Ruas pendentes: completa e recarimba quando a internet voltar */
let resolvendo=false;
async function resolverPendentes(){if(resolvendo||navigator.onLine===false)return;resolvendo=true;let n=0;
  try{for(const f of await DB.fotos()){if(f.endStatus!=="pendente"||f.lat==null)continue;
      try{f.end=await F.geocodificar(f.lat,f.lon);f.endStatus="ok";const o=await DB.blob(f.id+"o");if(o){const fin=await F.carimbar(o,f);await DB.putB(f.id,fin)}await DB.putF(f);n++;
        if(cur&&f.insp===cur.id){const x=fotos.find(y=>y.id===f.id);if(x){Object.assign(x,f);if(urls.has(f.id)){URL.revokeObjectURL(urls.get(f.id));urls.delete(f.id)}}}}
      catch(e){break}}}
  finally{resolvendo=false;if(n){toast(`${n} foto(s) atualizada(s) com o nome da rua`);if(cur&&$("[data-th]"))renderThumbs()}}}
window.addEventListener("online",resolverPendentes);setTimeout(resolverPendentes,3000);

/* ---------- Enviar ---------- */
const MIME={xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",zip:"application/zip"};
const EMAIL_RE=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
function copiarTexto(txt){try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).catch(()=>{});return true}}catch(e){}return false}
function baixar(file){const u=URL.createObjectURL(file),a=document.createElement("a");a.href=u;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
const mobile=()=>/iphone|ipad|ipod|android/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
async function telaEnviar(){cur=null;limparUrls();
  const fins=(await DB.insps()).filter(i=>i.status==="finalizada").sort((a,b)=>b.fim-a.fim);const cfg=LS.get("envio",{});
  const sel=new Set(fins.filter(i=>!i.enviadoEm).map(i=>i.id));
  $("#app").innerHTML=`<h1>Enviar por e-mail</h1><p class="muted small">Vai a planilha (.xlsx) e um .zip com a planilha + todas as fotos carimbadas, organizadas por ID.</p>
  <div class="card"><label class="fld"><span>Seu nome (assina o e-mail)</span><input type="text" id="eNome" value="${esc(cfg.nome||inspetor().nome||"")}"></label>
  <label class="fld"><span>E-mail de destino</span><input type="email" id="eMail" value="${esc(cfg.email||"")}" placeholder="nome@empresa.com.br" autocapitalize="off"></label></div>
  <h2>Checklists finalizados</h2>
  ${fins.length?`<div class="chips"><button class="chip" id="eTodos">Marcar todos</button><button class="chip" id="eNenhum">Desmarcar</button></div>`+fins.map(i=>{const s=P.contagem(i);return `<label class="card selbox"><input type="checkbox" data-sel="${esc(i.id)}" ${sel.has(i.id)?"checked":""}><div style="flex:1"><div class="l1" style="display:flex;justify-content:space-between;gap:6px"><b class="small">${esc(i.id)}</b>${i.enviadoEm?'<span class="res E">Enviado</span>':s.NC?`<span class="res NC">${s.NC} NC</span>`:'<span class="res C">Conforme</span>'}</div><div>${esc(rotuloEq(i))}</div><div class="muted small">${esc(dh(i.fim))}</div></div></label>`}).join(""):`<div class="empty">Nenhum checklist finalizado ainda.</div>`}
  <div id="eMsg"></div>`;
  const salvaCfg=()=>LS.set("envio",{nome:$("#eNome").value.trim(),email:$("#eMail").value.trim()});
  ["#eNome","#eMail"].forEach(s=>{$(s).addEventListener("input",salvaCfg);$(s).addEventListener("blur",salvaCfg)});
  $("#app").querySelectorAll("[data-sel]").forEach(c=>c.onchange=()=>{c.checked?sel.add(c.dataset.sel):sel.delete(c.dataset.sel)});
  if(fins.length){$("#eTodos").onclick=()=>{$("#app").querySelectorAll("[data-sel]").forEach(c=>{c.checked=true;sel.add(c.dataset.sel)})};$("#eNenhum").onclick=()=>{$("#app").querySelectorAll("[data-sel]").forEach(c=>{c.checked=false});sel.clear()}}
  bottom(`<button class="btn" id="eZip">⬇︎ Baixar .zip</button><button class="btn pri" id="eGo">✉︎ Enviar</button>`);
  const preparar=async()=>{const l=fins.filter(i=>sel.has(i.id));if(!l.length){toast("Marque pelo menos um checklist");return null}
    const msg=$("#eMsg");msg.innerHTML=`<div class="alert">Gerando planilha e juntando fotos…</div>`;
    const fs=[];for(const i of l)fs.push(...await DB.fotosDe(i.id));
    const d=new Date(),dia=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`,hm=`${pad(d.getHours())}${pad(d.getMinutes())}`;
    const xlsx=P.montar(l,fs,{versao:VERSAO,por:$("#eNome").value.trim()||inspTxt(inspetor())});
    const nomeX=`Checklist-Brigada-LTQ2-${dia}-${hm}.xlsx`,nomes=P.nomearFotos(fs);
    const zf=[{name:nomeX,data:xlsx}];let falhou=0;
    for(const f of fs){try{const b=await DB.blob(f.id);if(!b)throw 0;zf.push({name:nomes.get(f.id).caminho,data:new Uint8Array(await b.arrayBuffer())})}catch(e){falhou++}}
    const zipF=new File([P.zip(zf)],`Checklist-Brigada-LTQ2-${dia}-${hm}.zip`,{type:MIME.zip}),xF=new File([xlsx],nomeX,{type:MIME.xlsx});
    msg.innerHTML=falhou?`<div class="alert err">${falhou} foto(s) não puderam ser incluídas.</div>`:"";
    const nc=l.reduce((s,i)=>s+P.contagem(i).NC,0),nome=$("#eNome").value.trim();
    const datas=l.map(i=>i.inicio).sort((a,b)=>a-b),dd=t=>dh(t).slice(0,10),per=dd(datas[0])===dd(datas[datas.length-1])?dd(datas[0]):`${dd(datas[0])} a ${dd(datas[datas.length-1])}`;
    const assunto=`Checklist Brigada LTQ2 - ${per} - ${l.length} inspeç${l.length===1?"ão":"ões"}${nome?" - "+nome:""}`;
    const texto=`Olá,\n\nSegue o checklist da Brigada de Incêndio de ${per}: ${l.length} inspeç${l.length===1?"ão":"ões"} (${l.map(i=>i.id).join(", ")}), ${nc} não conformidade(s) e ${fs.length} foto(s).\nAnexos: planilha (.xlsx) e .zip com a planilha e as fotos carimbadas (data/hora, GPS e rua).\n\n${nome}`.trim();
    return {l,xF,zipF,assunto,texto,para:$("#eMail").value.split(/[,;\s]+/).filter(e=>EMAIL_RE.test(e))}};
  const marcar=async l=>{if(!await confirmar("Marcar como enviados?",`${l.length} checklist(s) vão para <b>Enviados</b>. Eles continuam no aparelho.`,"Marcar como enviados"))return;
    const t=Date.now();for(const i of l){i.enviadoEm=t;(i.hist=i.hist||[]).push({em:t,ev:"Enviado"});await DB.put(i)}toast("Marcados como enviados");telaEnviar()};
  $("#eZip").onclick=async()=>{const e=await preparar();if(!e)return;baixar(e.zipF);toast("Arquivo .zip gerado")};
  $("#eGo").onclick=async()=>{salvaCfg();if(EMAIL_RE.test($("#eMail").value.split(/[,;\s]+/)[0]||""))copiarTexto($("#eMail").value.trim());
    const e=await preparar();if(!e)return;const files=[e.xF,e.zipF];
    if(mobile()&&navigator.canShare&&navigator.canShare({files})){
      const v=await modal(`<h3>Pronto para enviar</h3><p class="muted">Planilha + .zip com ${e.zipF.size>1048576?(e.zipF.size/1048576).toFixed(1).replace(".",",")+" MB":Math.round(e.zipF.size/1024)+" KB"}.${e.para.length?` O e-mail <b>${esc(e.para.join(", "))}</b> foi copiado: no campo <b>Para</b>, toque e escolha <b>Colar</b>.`:""}</p><div class="acts">${e.para.length?'<button class="btn" data-v="copiar">1. Copiar e-mail</button>':""}<button class="btn pri" data-v="abrir">${e.para.length?"2. ":""}Abrir o e-mail</button><button class="btn" data-v="">Cancelar</button></div>`);
      if(v==="copiar"){copiarTexto(e.para.join(", "));toast("E-mail copiado");const v2=await modal(`<h3>E-mail copiado</h3><div class="acts"><button class="btn pri" data-v="abrir">Abrir o e-mail</button><button class="btn" data-v="">Cancelar</button></div>`);if(v2!=="abrir")return}
      else if(v!=="abrir")return;
      try{await navigator.share({files,title:e.assunto,text:e.assunto+"\n\n"+e.texto});await marcar(e.l)}catch(err){if(!err||err.name!=="AbortError")$("#eMsg").innerHTML=`<div class="alert err">Não consegui abrir o compartilhamento. Use “Baixar .zip”.</div>`}
      return}
    baixar(e.zipF);location.href=`mailto:${encodeURIComponent(e.para.join(","))}?subject=${encodeURIComponent(e.assunto)}&body=${encodeURIComponent(e.texto+"\n\n(Anexe o arquivo .zip baixado.)")}`;setTimeout(()=>marcar(e.l),1200)}}

/* ---------- Configurações ---------- */
$("#btnCfg").onclick=async()=>{const x=inspetor();
  const v=await modal(`<h3>Configurações</h3>
  <label class="fld"><span>Nome do app (aparece no topo)</span><input type="text" id="cNome" value="${esc(LS.get("nomeApp","")||"LTQ2 Check")}"></label>
  <div class="kv small"><dt>Inspetor</dt><dd>${esc(inspTxt(x)||"—")}</dd><dt>Aparelho</dt><dd>${esc(dev())}</dd><dt>Versão</dt><dd>${VERSAO}</dd></div>
  <div class="acts"><button class="btn pri" data-v="salvar">Salvar</button><button class="btn" data-v="insp">Trocar inspetor</button><button class="btn" data-v="hist">Limpar sugestões de diretoria/gerência</button><button class="btn danger" data-v="limpar">Apagar checklists já enviados</button><button class="btn" data-v="">Fechar</button></div>`);
  if(v==="salvar"){/* lido antes de fechar */}
  if(v==="insp")return telaGate(()=>go("#"));
  if(v==="hist"){LS.set("hist",{dir:["LQ"],ger:[]});toast("Sugestões apagadas")}
  if(v==="limpar"){const env=(await DB.insps()).filter(i=>i.enviadoEm);if(!env.length){toast("Nenhum checklist enviado");return}
    if(await confirmar("Apagar enviados?",`${env.length} checklist(s) enviados e as fotos deles serão apagados deste aparelho.`,"Apagar",1)){for(const i of env)await apagarInsp(i.id);toast("Apagados");go("#")}}};
document.addEventListener("input",e=>{if(e.target.id==="cNome"){LS.set("nomeApp",e.target.value.trim());aplicarNome()}});

/* ---------- Início do app ---------- */
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
rota();
