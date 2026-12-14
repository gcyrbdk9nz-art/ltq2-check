/* LTQ2 Check: planilha .xlsx (pronta para painel/dashboard) e .zip com as fotos. Gerado no aparelho, sem internet e sem bibliotecas.
   Abas de DADOS começam na linha 1 com o cabeçalho (uma tabela limpa por aba). O layout está descrito na aba LEIA-ME. */
"use strict";
(function(G){
const I=G.CK_ITENS,enc=new TextEncoder();
const pad=(n,k=2)=>String(n).padStart(k,"0");

/* ---------- ZIP (sem compressão; JPEG já é comprimido) ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zip(files){
  const d=new Date(),time=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),date=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
  const parts=[],central=[];let off=0;
  for(const f of files){const nm=enc.encode(f.name),data=typeof f.data==="string"?enc.encode(f.data):f.data,crc=crc32(data),sz=data.length;
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(10,time,true);h.setUint16(12,date,true);
    h.setUint32(14,crc,true);h.setUint32(18,sz,true);h.setUint32(22,sz,true);h.setUint16(26,nm.length,true);parts.push(new Uint8Array(h.buffer),nm,data);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(12,time,true);c.setUint16(14,date,true);
    c.setUint32(16,crc,true);c.setUint32(20,sz,true);c.setUint32(24,sz,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);central.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+sz}
  const cd=central.reduce((s,x)=>s+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cd,true);e.setUint32(16,off,true);
  const all=[...parts,...central,new Uint8Array(e.buffer)],out=new Uint8Array(all.reduce((s,x)=>s+x.length,0));let p=0;for(const x of all){out.set(x,p);p+=x.length}return out}

/* ---------- Utilidades ---------- */
const xesc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,"");
const col=i=>{let s="";i++;while(i){const r=(i-1)%26;s=String.fromCharCode(65+r)+s;i=Math.floor((i-1)/26)}return s};
const serialTs=ts=>{const d=new Date(ts);return (Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds())-Date.UTC(1899,11,30))/86400000};
const serialIso=iso=>{const m=String(iso||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?(Date.UTC(+m[1],+m[2]-1,+m[3])-Date.UTC(1899,11,30))/86400000:null};
const dia=ts=>Math.floor(serialTs(ts));
const hora=ts=>{const s=serialTs(ts);return s-Math.floor(s)};
const isoBr=iso=>{const m=String(iso||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?`${m[3]}/${m[2]}/${m[1]}`:""};
const dhBr=ts=>{if(!ts)return "";const d=new Date(ts);return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`};
const mapa=(la,lo)=>`https://www.google.com/maps/search/?api=1&query=${(+la).toFixed(6)},${(+lo).toFixed(6)}`;

/* ---------- Regras (iguais às do app) ---------- */
const RTXT={CONFORME:"Conforme",NAO_CONFORME:"Não conforme",SIM:"Sim",NAO:"Não",NA:"Não se aplica"};
function visivel(it,r){return !it.se||it.se(r||{})}
function statusItem(it,v){
  if(!v)return "";
  if(it.t==="ce")return v==="NAO_CONFORME"?"NAO_CONFORME":"CONFORME";
  if((it.t==="sn"||it.t==="sna")&&it.nc){if(v==="NA")return "NAO_APLICAVEL";return v===it.nc?"NAO_CONFORME":"CONFORME"}
  return "INFORMATIVO"}
function avaliaveis(i){const out=[];const r=i.r||{};
  if(i.tipo!=="CX")for(const it of I.EXT)if(visivel(it,r)&&(it.t==="ce"||((it.t==="sn"||it.t==="sna")&&it.nc)))out.push(["EXT",it]);
  if(i.tipo!=="EXT")for(const it of I.CX)if(visivel(it,r)&&(it.t==="ce"||((it.t==="sn"||it.t==="sna")&&it.nc)))out.push(["CX",it]);
  return out}
function contagem(i){const s={aval:0,C:0,NC:0,NA:0,total:0};for(const [,it] of avaliaveis(i)){s.total++;const st=statusItem(it,(i.r||{})[it.k]);if(st){s.aval++;if(st==="CONFORME")s.C++;else if(st==="NAO_CONFORME")s.NC++;else s.NA++}}
  s.pct=(s.C+s.NC)?s.C/(s.C+s.NC):null;s.res=s.NC?"NAO_CONFORME":"CONFORME";return s}
/* Situação de um vencimento em relação à data da inspeção (só informação; não muda a conformidade) */
function situacaoVenc(iso,ts){const v=serialIso(iso);if(v==null)return "";const d=dia(ts);if(v<d)return "VENCIDO";if(v-d<=30)return "VENCE_EM_30_DIAS";return "EM_DIA"}
const SITV={VENCIDO:"Vencido",VENCE_EM_30_DIAS:"Vence em até 30 dias",EM_DIA:"Em dia"};

/* Nomes padronizados das fotos (os mesmos no app, na planilha e no .zip) */
function nomearFotos(fotos){const cont={},m=new Map();
  for(const f of [...fotos].sort((a,b)=>a.ts-b.ts)){const k=f.insp+"|"+f.item;cont[k]=(cont[k]||0)+1;
    const nome=`${f.insp}_${f.item}_${pad(cont[k])}.jpg`;m.set(f.id,{nome,caminho:`FOTOS/${f.insp}/${nome}`})}
  return m}

/* ---------- Estilos ---------- */
const S={txt:0,data:1,hora:2,head:3,titulo:4,sub:5,nota:6,bold:7,pct:8,int:9,C:10,NC:11,dh:12,coord:13,link:14,rot:15,dec:16};
const STYLES=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="5"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="hh:mm:ss"/><numFmt numFmtId="166" formatCode="0.0%"/><numFmt numFmtId="167" formatCode="dd/mm/yyyy hh:mm"/><numFmt numFmtId="168" formatCode="0.000000"/></numFmts>
<fonts count="8"><font><sz val="10"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="10"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="16"/><color rgb="FFB4410C"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="12"/><color rgb="FFB4410C"/><name val="Arial"/><family val="2"/></font><font><i/><sz val="9"/><color rgb="FF666666"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="10"/><color rgb="FF1E7B45"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="10"/><color rgb="FFC00000"/><name val="Arial"/><family val="2"/></font></fonts>
<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF3B2A20"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE6F5EC"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFDE4E1"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF1E3"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFDCD3CC"/></left><right style="thin"><color rgb="FFDCD3CC"/></right><top style="thin"><color rgb="FFDCD3CC"/></top><bottom style="thin"><color rgb="FFDCD3CC"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="17">
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="1" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="0" fontId="6" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="0" fontId="7" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="167" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="168" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="0" fontId="2" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="2" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="0"/><tableStyles count="0"/></styleSheet>`;

/* Célula: valor simples ou {v,s,t:"d"(serial data)|"n"} */
class Aba{
  constructor(nome,larg){this.nome=nome;this.larg=larg;this.rows=[];this.merges=[];this.freeze=0;this.filtro=null}
  linha(cells,alt){this.rows.push({cells,alt});return this.rows.length}
  vazia(){this.rows.push({cells:[]})}
  tabela(cab,linhas){this.linha(cab.map(h=>({v:h,s:S.head})),30);this.freeze=1;for(const l of linhas)this.linha(l);
    this.filtro=`A1:${col(cab.length-1)}${Math.max(2,linhas.length+1)}`}
  xml(){let sd="";
    this.rows.forEach((r,k)=>{const n=k+1;let cs="";
      r.cells.forEach((c,i)=>{if(c==null||c==="")return;if(typeof c!=="object")c={v:c};const ref=col(i)+n;
        if(c.v===""||c.v==null)return;
        if(typeof c.v==="number"&&isFinite(c.v)){cs+=`<c r="${ref}" s="${c.s??S.int}"><v>${c.v}</v></c>`;return}
        cs+=`<c r="${ref}" t="inlineStr" s="${c.s??S.txt}"><is><t xml:space="preserve">${xesc(c.v)}</t></is></c>`});
      sd+=`<row r="${n}"${r.alt?` ht="${r.alt}" customHeight="1"`:""}>${cs}</row>`});
    const cols=this.larg.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("");
    const pane=this.freeze?`<pane ySplit="${this.freeze}" topLeftCell="A${this.freeze+1}" activePane="bottomLeft" state="frozen"/>`:"";
    const af=this.filtro?`<autoFilter ref="${this.filtro}"/>`:"";
    const merges=this.merges.length?`<mergeCells count="${this.merges.length}">${this.merges.map(m=>`<mergeCell ref="${m}"/>`).join("")}</mergeCells>`:"";
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="14"/><cols>${cols}</cols><sheetData>${sd}</sheetData>${af}${merges}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/></worksheet>`}
}
function pacote(abas,titulo,autor){
  const NS='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const R='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const defs=abas.map((a,ix)=>a.filtro?`<definedName name="_xlnm._FilterDatabase" localSheetId="${ix}" hidden="1">'${xesc(a.nome)}'!$${a.filtro.replace(/(\d+)/g,"$$$1").replace(":",":$")}</definedName>`:"").join("");
  return zip([
    ["[Content_Types].xml",R+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${abas.map((a,ix)=>`<Override PartName="/xl/worksheets/sheet${ix+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ["_rels/.rels",R+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ["docProps/core.xml",R+`<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xesc(titulo)}</dc:title><dc:creator>${xesc(autor||"LTQ2 Check")}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/,"Z")}</dcterms:created></cp:coreProperties>`],
    ["xl/workbook.xml",R+`<workbook ${NS}><bookViews><workbookView activeTab="0"/></bookViews><sheets>${abas.map((a,ix)=>`<sheet name="${xesc(a.nome)}" sheetId="${ix+1}" r:id="rId${ix+1}"/>`).join("")}</sheets>${defs?`<definedNames>${defs}</definedNames>`:""}</workbook>`],
    ["xl/_rels/workbook.xml.rels",R+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${abas.map((a,ix)=>`<Relationship Id="rId${ix+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${ix+1}.xml"/>`).join("")}<Relationship Id="rId${abas.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml",STYLES],
    ...abas.map((a,ix)=>[`xl/worksheets/sheet${ix+1}.xml`,a.xml()])
  ].map(([name,data])=>({name,data})))}

/* ---------- Montagem ---------- */
const D=ts=>({v:dia(ts),s:S.data}),H=ts=>({v:hora(ts),s:S.hora}),DI=iso=>{const v=serialIso(iso);return v==null?"":{v,s:S.data}};
const N=v=>v===""||v==null||!isFinite(+v)?"":{v:+v,s:S.int};
const CO=v=>v==null?"":{v:+(+v).toFixed(6),s:S.coord};
const RV=(it,v)=>{const st=statusItem(it,v);return {v,s:st==="NAO_CONFORME"?S.NC:st==="CONFORME"?S.C:S.txt}};
const ST=st=>st==="CONFORME"?{v:st,s:S.C}:st==="NAO_CONFORME"?{v:st,s:S.NC}:st;

/* insps: inspeções finalizadas; fotos: metadados [{id,insp,item,ts,lat,lon,acc,fonte,end,endStatus,legenda,tipo}] */
function montar(insps,fotos,meta){
  meta=meta||{};const nomes=nomearFotos(fotos);
  const fotosDe=(id,item)=>fotos.filter(f=>f.insp===id&&(!item||f.item===item)).sort((a,b)=>a.ts-b.ts);
  const listaFotos=(id,item)=>fotosDe(id,item).map(f=>nomes.get(f.id).nome).join(" | ");
  const notasFotos=(id,item)=>fotosDe(id,item).filter(f=>f.nota).map(f=>nomes.get(f.id).nome.replace(/\.jpg$/,"")+": "+f.nota).join(" | ");
  const ordem=[...insps].sort((a,b)=>a.inicio-b.inicio);
  const base=i=>[i.id,D(i.inicio),H(i.inicio),i.inspetor.nome||"",i.inspetor.mat||"",i.diretoria||"",i.gerencia||"",i.turno||""];
  const BASE_CAB=["ID_Inspecao","Data","Hora","Inspetor_Nome","Inspetor_Matricula","Diretoria","Gerencia","Turno"];
  const gpsDe=i=>{const f=fotosDe(i.id).find(x=>x.lat!=null);return f?{lat:f.lat,lon:f.lon,acc:f.acc,end:f.end}:(i.gps||null)};

  /* 1. Inspecoes */
  const a1=new Aba("Inspecoes",[22,11,9,9,24,14,8,30,6,15,12,12,15,9,9,8,10,8,11,11,9,9,40,16,11,16,10]);
  a1.tabela(["ID_Inspecao","Data","Hora_Inicio","Hora_Fim","Inspetor_Nome","Inspetor_Matricula","Diretoria","Gerencia","Turno","Tipo_Material","Num_Extintor","Num_Caixa_Abrigo","Resultado","Itens_Avaliados","Itens_Conformes","Itens_NC","Pct_Conformidade","Qtd_Fotos","Duracao_min","Latitude","Longitude","Precisao_m","Endereco","Link_Mapa","Status","Enviado_Em","Versao_App"],
    ordem.map(i=>{const s=contagem(i),g=gpsDe(i);return [i.id,D(i.inicio),H(i.inicio),i.fim?H(i.fim):"",i.inspetor.nome||"",i.inspetor.mat||"",i.diretoria||"",i.gerencia||"",i.turno||"",I.TIPO_MAT[i.tipo]||"",
      i.tipo!=="CX"?i.numExt||"":"",i.tipo!=="EXT"?i.numCx||"":"",ST(s.res),N(s.aval),N(s.C),N(s.NC),s.pct==null?"":{v:s.pct,s:S.pct},N(fotosDe(i.id).length),
      i.fim?{v:Math.round((i.fim-i.inicio)/600)/100,s:S.dec}:"",g?CO(g.lat):"",g?CO(g.lon):"",g&&g.acc!=null?N(Math.round(g.acc)):"",g&&g.end?g.end.completo:"",g?{v:mapa(g.lat,g.lon),s:S.link}:"",
      "Finalizada",i.enviadoEm?{v:serialTs(i.enviadoEm),s:S.dh}:"",meta.versao||""]}));

  /* 2. Respostas: uma linha por item respondido */
  const linhasR=[],linhasNC=[];
  for(const i of ordem){const r=i.r||{},com=i.com||{},g=gpsDe(i);
    const secs=[];if(i.tipo!=="CX")secs.push(["Extintor",I.EXT,i.numExt,r.EXT_LOCAL,r.EXT_COLUNA]);if(i.tipo!=="EXT")secs.push(["Caixa de abrigo",I.CX,i.numCx,r.CX_LOCAL,r.CX_COLUNA]);
    for(const [eq,lista,num,local,coluna] of secs)for(const it of lista){if(!visivel(it,r))continue;
      const push=(cod,codSis,perg,resp,st,coment,fts)=>{const row=[...base(i),eq,num||"",local||"",coluna||"",cod,codSis,it.g,perg,resp,ST(st),coment||"",fts||"",N(fts?fts.split(" | ").length:0),g?CO(g.lat):"",g?CO(g.lon):""];
        linhasR.push(row);if(st==="NAO_CONFORME")linhasNC.push([i.id,D(i.inicio),H(i.inicio),i.diretoria||"",i.gerencia||"",i.turno||"",eq,num||"",local||"",coluna||"",cod,it.g,perg,resp,coment||"",fts||"",i.inspetor.nome||"",i.inspetor.mat||"",g?CO(g.lat):"",g?CO(g.lon):"",g&&g.end?g.end.completo:"",notasFotos(i.id,cod)])};
      const v=r[it.k];
      if(it.t==="foto"){const fs=listaFotos(i.id,it.k);push(it.k,it.c,it.q,fs?`${fs.split(" | ").length} foto(s)`:"Sem foto","INFORMATIVO","",fs);continue}
      if(it.t==="obs"){if(v==="SIM"||com[it.k])push(it.k,it.c,it.q,"Sim","INFORMATIVO",com[it.k]||"","");continue}
      if(it.t==="mang"){const m=i.mang||{};for(const t of I.MANG){const x=m[t.k];if(!x||!x.on)continue;
          const vs=(x.venc||[]).filter(Boolean),venc=vs.map(isoBr).join(" | "),nv=vs.filter(d=>situacaoVenc(d,i.inicio)==="VENCIDO").length;
          push(it.k+"_"+t.k,t.k==="OUTRA"?"CK_OUTRA":"CK_ITEM_2_"+t.k,`Mangueiras: ${t.outra?(x.desc||"Outra"):t.q}`,String(x.q||0),"INFORMATIVO",(venc?"Vencimentos: "+venc:"")+(nv?` (${nv} vencida(s))`:""),"")}continue}
      if(v===undefined||v==="")continue;
      let resp=v;if(it.t==="ce"||it.t==="sn"||it.t==="sna")resp=RTXT[v]||v;else if(it.t==="data")resp=isoBr(v);
      let coment=com[it.k]||"";if(it.venc&&v){const sv=situacaoVenc(v,i.inicio);if(sv)coment=[SITV[sv],coment].filter(Boolean).join(" · ")}
      push(it.k,it.c,it.q,resp,statusItem(it,v),coment,listaFotos(i.id,it.k))}}
  const a2=new Aba("Respostas",[22,11,9,22,14,8,28,6,15,11,18,14,18,20,16,50,16,16,36,40,8,11,11]);
  a2.tabela([...BASE_CAB,"Equipamento","Num_Material","Local","ID_Coluna","Cod_Item","Cod_Sistema_Atual","Grupo","Pergunta","Resposta","Status_Item","Comentario","Fotos","Qtd_Fotos","Latitude","Longitude"],linhasR);

  /* 3. Extintores: uma linha por extintor */
  const extCols=I.EXT.filter(it=>!["foto","obs"].includes(it.t));
  const a3=new Aba("Extintores",[22,11,9,22,14,8,28,6,12,...extCols.map(it=>it.t==="ce"||it.t==="sn"||it.t==="sna"?14:16),16,16,13,9,36,40,11,11]);
  a3.tabela([...BASE_CAB,"Num_Extintor",...extCols.map(it=>it.k.replace(/^EXT_/,"")),"Situacao_NII","Situacao_Pesagem","Resultado","Qtd_NC","Comentario","Fotos","Latitude","Longitude"],
    ordem.filter(i=>i.tipo!=="CX").map(i=>{const r=i.r||{},s=contagemSec(i,"EXT"),g=gpsDe(i);
      return [...base(i),i.numExt||"",...extCols.map(it=>{if(!visivel(it,r))return "";const v=r[it.k];if(v==null||v==="")return "";
          if(it.t==="data")return DI(v);if(it.t==="ce"||it.t==="sn"||it.t==="sna")return RV(it,v);return v}),
        SITV[situacaoVenc(r.EXT_NII,i.inicio)]||"",visivel(I.EXT.find(x=>x.k==="EXT_PESAGEM"),r)?SITV[situacaoVenc(r.EXT_PESAGEM,i.inicio)]||"":"",
        ST(s.NC?"NAO_CONFORME":"CONFORME"),N(s.NC),(i.com||{}).EXT_OBS||"",listaFotos(i.id).split(" | ").filter(n=>n.includes("_EXT_")).join(" | "),g?CO(g.lat):"",g?CO(g.lon):""]}));

  /* 4. Caixas_Abrigo */
  const cxCols=I.CX.filter(it=>!["foto","obs","mang"].includes(it.t));
  const a4=new Aba("Caixas_Abrigo",[22,11,9,22,14,8,28,6,...cxCols.map(it=>it.t==="ce"||it.t==="sn"?14:14),12,12,13,9,36,40,11,11]);
  a4.tabela([...BASE_CAB,...cxCols.map(it=>it.k.replace(/^CX_/,"")),"Qtd_Mangueiras","Mangueiras_Vencidas","Resultado","Qtd_NC","Comentario","Fotos","Latitude","Longitude"],
    ordem.filter(i=>i.tipo!=="EXT").map(i=>{const r=i.r||{},s=contagemSec(i,"CX"),g=gpsDe(i),m=i.mang||{};
      let qm=0,venc=0;for(const t of I.MANG){const x=m[t.k];if(x&&x.on){qm+=+x.q||0;venc+=(x.venc||[]).filter(d=>d&&situacaoVenc(d,i.inicio)==="VENCIDO").length}}
      return [...base(i),...cxCols.map(it=>{const v=r[it.k];if(v==null||v==="")return "";if(it.t==="num")return N(v);
          if(it.t==="ce"||it.t==="sn")return RV(it,v);return v}),
        N(qm),N(venc),ST(s.NC?"NAO_CONFORME":"CONFORME"),N(s.NC),(i.com||{}).CX_OBS||"",listaFotos(i.id).split(" | ").filter(n=>n.includes("_CX_")).join(" | "),g?CO(g.lat):"",g?CO(g.lon):""]}));

  /* 5. Mangueiras: uma linha por mangueira */
  const linhasM=[];
  for(const i of ordem.filter(x=>x.tipo!=="EXT")){const m=i.mang||{};for(const t of I.MANG){const x=m[t.k];if(!x||!x.on)continue;const q=+x.q||0;
      for(let n=0;n<Math.max(q,1);n++){const v=(x.venc||[])[n]||"";
        linhasM.push([i.id,D(i.inicio),i.gerencia||"",i.turno||"",i.numCx||"",(i.r||{}).CX_LOCAL||"",t.k==="OUTRA"?"OUTRA":t.k,t.outra?(x.desc||"Outra"):t.q,t.m?N(t.m):"",t.pol||"",N(q),N(n+1),DI(v),v?SITV[situacaoVenc(v,i.inicio)]:"Sem data"])}}}
  const a5=new Aba("Mangueiras",[22,11,28,6,14,18,9,28,11,11,10,8,13,20]);
  a5.tabela(["ID_Inspecao","Data","Gerencia","Turno","Num_Caixa_Abrigo","Local","Cod_Tipo","Tipo_Mangueira","Comprimento_m","Diametro_pol","Qtd_do_Tipo","Seq_Mangueira","Vencimento","Situacao_Vencimento"],linhasM);

  /* 6. Nao_Conformidades */
  const a6=new Aba("Nao_Conformidades",[22,11,9,8,28,6,15,12,18,14,18,16,50,16,36,40,22,14,11,11,36]);
  a6.tabela(["ID_Inspecao","Data","Hora","Diretoria","Gerencia","Turno","Equipamento","Num_Material","Local","ID_Coluna","Cod_Item","Grupo","Pergunta","Resposta","Comentario","Fotos","Inspetor_Nome","Inspetor_Matricula","Latitude","Longitude","Endereco","Anotacoes_Fotos"],linhasNC);

  /* 7. Fotos */
  const TIPOF=it=>it==="EXT_FOTO"||it==="CX_FOTO"?"Equipamento":"Nao conformidade";
  const a7=new Aba("Fotos",[40,58,22,15,18,16,11,9,11,11,9,40,14,36,40]);
  a7.tabela(["Arquivo","Caminho_no_ZIP","ID_Inspecao","Equipamento","Cod_Item","Tipo_Foto","Data","Hora","Latitude","Longitude","Precisao_m","Endereco","Origem_GPS","Legenda","Anotacao"],
    [...fotos].sort((a,b)=>a.ts-b.ts).map(f=>{const n=nomes.get(f.id);return [n.nome,n.caminho,f.insp,f.item.startsWith("EXT")?"Extintor":"Caixa de abrigo",f.item,TIPOF(f.item),D(f.ts),H(f.ts),
      f.lat!=null?CO(f.lat):"",f.lon!=null?CO(f.lon):"",f.acc!=null?N(Math.round(f.acc)):"",f.end?f.end.completo:(f.endStatus==="pendente"?"(pendente: sem internet)":""),
      {gps:"GPS na hora",exif:"GPS da foto",envio:"GPS no envio",sem:"Sem GPS"}[f.fonte]||"",f.legenda||"",f.nota||""]}));

  /* 8. Resumo (números do lote enviado) */
  const a8=new Aba("Resumo",[40,14,14,14,14]);
  a8.linha([{v:"LTQ2 Check · Resumo do envio",s:S.titulo}],26);
  a8.linha([{v:`Gerado em ${dhBr(Date.now())}${meta.por?" por "+meta.por:""}. Os números abaixo são deste arquivo.`,s:S.nota}]);a8.vazia();
  const tot={i:ordem.length,ext:ordem.filter(i=>i.tipo!=="CX").length,cx:ordem.filter(i=>i.tipo!=="EXT").length,C:0,NC:0,insNC:0};
  for(const i of ordem){const s=contagem(i);tot.C+=s.C;tot.NC+=s.NC;if(s.NC)tot.insNC++}
  const kv=(k,v,s)=>a8.linha([{v:k,s:S.rot},v===""?"":{v,s:s??S.int}]);
  kv("Inspeções",tot.i);kv("Extintores inspecionados",tot.ext);kv("Caixas de abrigo inspecionadas",tot.cx);kv("Inspeções com não conformidade",tot.insNC);
  kv("Itens conformes",tot.C);kv("Itens não conformes",tot.NC);kv("% de conformidade (itens)",(tot.C+tot.NC)?tot.C/(tot.C+tot.NC):"",S.pct);
  kv("Mangueiras vencidas",linhasM.filter(l=>l[13]==="Vencido").length);
  kv("Extintores com manutenção NII vencida",ordem.filter(i=>i.tipo!=="CX"&&situacaoVenc((i.r||{}).EXT_NII,i.inicio)==="VENCIDO").length);
  a8.vazia();a8.linha([{v:"Não conformidades por item",s:S.sub}]);
  a8.linha(["Pergunta","Equipamento","Qtd NC"].map(v=>({v,s:S.head})),24);
  const porItem=new Map();for(const l of linhasNC){const k=l[6]+"|"+l[12];porItem.set(k,(porItem.get(k)||0)+1)}
  [...porItem.entries()].sort((a,b)=>b[1]-a[1]).forEach(([k,n])=>{const [eq,p]=k.split("|");a8.linha([p,eq,N(n)])});
  if(!porItem.size)a8.linha([{v:"Nenhuma não conformidade.",s:S.nota}]);
  a8.vazia();a8.linha([{v:"Por gerência e turno",s:S.sub}]);
  a8.linha(["Gerência","Turno","Inspeções","Itens NC","% conformidade"].map(v=>({v,s:S.head})),24);
  const porG=new Map();for(const i of ordem){const k=(i.gerencia||"(sem gerência)")+"|"+(i.turno||"");const s=contagem(i);const x=porG.get(k)||{n:0,C:0,NC:0};x.n++;x.C+=s.C;x.NC+=s.NC;porG.set(k,x)}
  for(const [k,x] of porG){const [g,t]=k.split("|");a8.linha([g,t,N(x.n),N(x.NC),(x.C+x.NC)?{v:x.C/(x.C+x.NC),s:S.pct}:""])}

  /* 9. Formato_NGCL: mesmas colunas do relatório do sistema atual (para comparar/migrar) */
  const NG=["FORMULÁRIO","CHAVE LISTA","ID","DATA INÍCIO","DATA FIM","DURAÇÃO","CHAVE","RESPONSÁVEL","RESULTADO","RETORNO","TX_ITEM_1_A","TX_ITEM_1_B","TX_POSTO_EXTINTOR","TX_N_CLIENTE","CB_ITEM_1_C","TX_ITEM_1_D","FT_ITEM_1","CD_ITEM_1_E","CD_ITEM_1_J","CD_ITEM_1_L","CD_ITEM_1_F","CD_ITEM_1_G","CD_ITEM_1_H","TX_ITEM_2_A","NR_ITEM_2_B","TX_ITEM_2_B","CD_ITEM_2_C","CD_ITEM_2_D","CD_ITEM_2_E","CD_ITEM_2_F","CD_ITEM_2_G","CD_ITEM_2_M","CK_ITEM_2_N1","NR_ITEM_2_N1","DT_VENC_MANG_ITEM_N1A","CD_ITEM_1_I","DT_MANUTENCAO_NII","NR_MANUTENCAO_NIII","DT_VENC_PESAG_ITEM_1","CD_CONFIRM_OBS_ITEM_1","DT_VENC_MANG_ITEM_N1B","DT_VENC_MANG_ITEM_N1C","DT_VENC_MANG_ITEM_N1D","CK_ITEM_2_N2","NR_ITEM_2_N2","DT_VENC_MANG_ITEM_N2A","DT_VENC_MANG_ITEM_N2B","DT_VENC_MANG_ITEM_N2C","DT_VENC_MANG_ITEM_N2D","CK_ITEM_2_N3","NR_ITEM_2_N3","TA_OBS_ITEM_1","DT_VENC_MANG_ITEM_N3A","DT_VENC_MANG_ITEM_N3B","DT_VENC_MANG_ITEM_N3C","DT_VENC_MANG_ITEM_N3D","CK_ITEM_2_N4","NR_ITEM_2_N4","DT_VENC_MANG_ITEM_N4A","DT_VENC_MANG_ITEM_N4B","DT_VENC_MANG_ITEM_N4C","DT_VENC_MANG_ITEM_N4D","CK_OUTRA","TX_OUTRA","NR_QUANT_OUTRA","DT_VENC_OUTRA_A","DT_VENC_OUTRA_B","DT_VENC_OUTRA_C","DT_VENC_OUTRA_D","OB_ITEM_2_N","NR_ITEM_2_I","NR_ITEM_2_J","NR_ITEM_2_L","CD_ITEM_2_P","CD_CONFIRM_OBS_ITEM_2","TA_OBS_ITEM_2"];
  const a9=new Aba("Formato_NGCL",NG.map(h=>Math.max(10,Math.min(30,h.length+2))));
  a9.tabela(NG,ordem.map(i=>{const r=i.r||{},com=i.com||{},s=contagem(i),m=i.mang||{},o={};const ext=i.tipo!=="CX",cx=i.tipo!=="EXT";
    const dur=i.fim?Math.round((i.fim-i.inicio)/1000):0;
    o["FORMULÁRIO"]=I.FORM;o["CHAVE LISTA"]=[`Diretoria: ${i.diretoria||""}`,`Gerência: ${i.gerencia||""}`,`Turno: ${i.turno||""}`,`Tipo Material: ${I.TIPO_MAT[i.tipo]||""}`,ext?`Número Material (extintor): ${i.numExt||""}`:"",cx?`Número Material (caixa de abrigo): ${i.numCx||""}`:""].filter(Boolean).join(" - ");
    o.ID=i.id;o["DATA INÍCIO"]=dhBr(i.inicio);o["DATA FIM"]=dhBr(i.fim);o["DURAÇÃO"]=`${pad(Math.floor(dur/60))}:${pad(dur%60)}`;o.CHAVE=i.inspetor.mat||"";o["RESPONSÁVEL"]=i.inspetor.nome||"";o.RESULTADO="Concluído";o.RETORNO=s.res;
    const all=[...(ext?I.EXT:[]),...(cx?I.CX:[])];
    for(const it of all){if(!it.c||it.t==="mang"||!visivel(it,r))continue;const v=r[it.k];
      if(it.t==="obs"){if(it.c2)o[it.c2]=v==="SIM"?"Sim":v==="NAO"?"Não":"";o[it.c]=com[it.k]||"";continue}
      if(it.t==="foto"){o[it.c]=listaFotos(i.id,it.k);continue}
      if(v==null||v==="")continue;
      if(it.t==="sna")o[it.c]=RTXT[v];else if(it.t==="data")o[it.c]=isoBr(v);else o[it.c]=v}
    if(cx){for(const t of I.MANG){const x=m[t.k];if(!x||!x.on)continue;const L=["A","B","C","D"];
      if(t.k==="OUTRA"){o.CK_OUTRA="Sim";o.TX_OUTRA=x.desc||"";o.NR_QUANT_OUTRA=String(x.q||"");L.forEach((l,n)=>o["DT_VENC_OUTRA_"+l]=isoBr((x.venc||[])[n]))}
      else{o["CK_ITEM_2_"+t.k]="Sim";o["NR_ITEM_2_"+t.k]=String(x.q||"");L.forEach((l,n)=>o[`DT_VENC_MANG_ITEM_${t.k}${l}`]=isoBr((x.venc||[])[n]))}}}
    return NG.map(h=>o[h]==null?"":String(o[h]))}));

  /* 10. LEIA-ME */
  const a10=new Aba("LEIA-ME",[26,110]);
  a10.linha([{v:"LTQ2 Check · Como ler esta planilha",s:S.titulo}],26);
  a10.linha([{v:"Checklist da Brigada de Incêndio (extintores e caixas de abrigo). Feita para alimentar um painel/dashboard: cada aba de dados é uma tabela limpa, com o cabeçalho na linha 1 e uma linha por registro.",s:S.nota}],30);
  a10.vazia();
  const L=(k,v)=>a10.linha([{v:k,s:S.rot},v]);
  for(const [k,v] of LEIAME)L(k,v);
  return pacote([a1,a2,a3,a4,a5,a6,a7,a8,a9,a10],"LTQ2 Check - Checklist da Brigada",meta.por);
}
function contagemSec(i,sec){const s={NC:0,C:0};const r=i.r||{};for(const it of (sec==="EXT"?I.EXT:I.CX)){if(!visivel(it,r))continue;const st=statusItem(it,r[it.k]);if(st==="NAO_CONFORME")s.NC++;else if(st==="CONFORME")s.C++}return s}

const LEIAME=[
  ["Chave de ligação","ID_Inspecao liga todas as abas e as fotos. Formato BRG-XXXX-00001 (XXXX = código do aparelho; 00001 = sequência do aparelho). Não se repete entre aparelhos."],
  ["Inspecoes","1 linha por checklist finalizado: data, horas, inspetor (nome/matrícula), diretoria, gerência, turno, tipo de material, nº do extintor/caixa, Resultado (CONFORME/NAO_CONFORME), contagens, % de conformidade, GPS, endereço e link do mapa."],
  ["Respostas","1 linha por item respondido (formato longo, ideal para gráficos e filtros). Status_Item: CONFORME, NAO_CONFORME, NAO_APLICAVEL ou INFORMATIVO (campos de identificação, quantidades e datas). Cod_Item é o código fixo do app; Cod_Sistema_Atual é a coluna equivalente do relatório atual (NGCL)."],
  ["Extintores","1 linha por extintor (formato largo): todos os campos do extintor em colunas, situação da manutenção NII e da pesagem (Vencido / Vence em até 30 dias / Em dia, em relação à data da inspeção)."],
  ["Caixas_Abrigo","1 linha por caixa de abrigo: campos, quantidades de esguichos/chaves storz/reduções, total de mangueiras e quantas estão vencidas."],
  ["Mangueiras","1 linha por mangueira: tipo (comprimento e diâmetro), vencimento e situação. Base para o painel de vencimentos."],
  ["Nao_Conformidades","Só os itens NÃO CONFORMES, com comentário, fotos e localização. Base para o painel de tratativas."],
  ["Fotos","1 linha por foto: nome do arquivo, caminho dentro do .zip (FOTOS/ID_Inspecao/arquivo.jpg), item, data/hora, GPS, endereço e a Anotacao que o inspetor escreveu na foto. Toda foto também traz o carimbo visível e o GPS gravado no arquivo (EXIF)."],
  ["Resumo","Números do lote enviado (para conferência rápida; o painel deve recalcular a partir das abas de dados)."],
  ["Formato_NGCL","As mesmas colunas do relatório que o sistema atual exporta (TX_ITEM_1_A, CD_ITEM_1_E…), uma linha por inspeção. Valores no mesmo padrão (CONFORME / NAO_CONFORME / SIM / NAO). OB_ITEM_2_N fica vazio (significado não identificado)."],
  ["Regra de conformidade","Itens Conforme/Não conforme: NC quando marcado Não conforme. Perguntas Sim/Não: NC quando a resposta indica problema (suporte inexistente, suporte danificado, extintor não pressurizado, lacre dos bombeiros não intacto, sinais de invasão/violação/furto). 'Caixa no subsolo' é informativo. Vencimentos não mudam a conformidade; aparecem como situação."],
  ["Nomes das fotos","ID_Inspecao_CodItem_NN.jpg. Ex.: BRG-K7Q2-00001_EXT_FOTO_01.jpg (foto do extintor), BRG-K7Q2-00001_EXT_LACRE_01.jpg (evidência da NC do lacre)."],
  ["Datas e números","Datas e horas são datas reais do Excel (formato dd/mm/aaaa e hh:mm:ss). Latitude/Longitude em graus decimais (WGS84). % em fração (0,85 = 85%)."],
  ["Para o painel HTML","Leia as abas por nome (Inspecoes, Respostas, Extintores, Caixas_Abrigo, Mangueiras, Nao_Conformidades, Fotos) e junte por ID_Inspecao. Para várias planilhas de vários inspetores, empilhe as linhas: o ID não repete. Fotos: descompacte o .zip ao lado do HTML e use Caminho_no_ZIP como src da imagem."]
];

G.CKPlan={montar,zip,nomearFotos,contagem,statusItem,situacaoVenc,visivel,RTXT,SITV,isoBr,dhBr,LEIAME};
})(window);
