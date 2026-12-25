/* LTQ2 Check: câmera dentro do app. Câmera traseira na maior resolução que o aparelho der, toque para focar,
   lanterna e zoom quando o aparelho permite, grade, várias fotos seguidas. Se não der para abrir, usa a câmera do celular.
   CKCam.abrir({titulo}) -> Promise<Blob[]> (vazio se cancelou). */
"use strict";
(function(G){
const css=`.cam{position:fixed;inset:0;z-index:80;background:#000;display:flex;flex-direction:column;color:#fff;font-family:"PJ",system-ui,sans-serif}
.cam video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.cam .grade{position:absolute;inset:0;pointer-events:none;background:
 linear-gradient(to right,transparent 33.2%,rgba(255,255,255,.28) 33.3%,transparent 33.5%,transparent 66.5%,rgba(255,255,255,.28) 66.6%,transparent 66.8%),
 linear-gradient(to bottom,transparent 33.2%,rgba(255,255,255,.28) 33.3%,transparent 33.5%,transparent 66.5%,rgba(255,255,255,.28) 66.6%,transparent 66.8%)}
.cam .topo{position:relative;z-index:2;display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top) + 10px) 12px 10px;background:linear-gradient(rgba(0,0,0,.65),transparent)}
.cam .topo b{flex:1;font-size:14px;font-weight:700;text-shadow:0 1px 3px #000;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cam .cb{min-width:46px;height:46px;border-radius:23px;border:0;background:rgba(0,0,0,.45);color:#fff;font:700 15px "PJ",system-ui;padding:0 12px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.cam .cb.on{background:#ffb23a;color:#1c0d00}
.cam .base{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:12px 16px calc(env(safe-area-inset-bottom) + 18px);background:linear-gradient(transparent,rgba(0,0,0,.75))}
.cam .linha{display:grid;grid-template-columns:1fr auto 1fr;align-items:center}
.cam .disp{width:84px;height:84px;border-radius:50%;border:5px solid #fff;background:radial-gradient(circle,#fff 0 58%,transparent 60%);box-shadow:0 0 0 3px rgba(0,0,0,.35)}
.cam .disp:active{transform:scale(.92)}
.cam .ult{justify-self:start;width:58px;height:58px;border-radius:12px;border:2px solid #fff;background:#222 center/cover;position:relative}
.cam .ult span{position:absolute;right:-8px;top:-8px;min-width:24px;height:24px;border-radius:12px;background:#ff6a13;color:#fff;font-size:13px;font-weight:800;display:grid;place-items:center;padding:0 6px}
.cam .ok{justify-self:end;height:52px;padding:0 18px;border-radius:26px;border:0;background:linear-gradient(135deg,#ffc43d,#ff6a13);color:#1c0d00;font:800 16px "PJ",system-ui}
.cam .ok:disabled{opacity:.4}
.cam .zoom{display:flex;justify-content:center;gap:8px;margin-bottom:12px}
.cam .zoom button{width:44px;height:44px;border-radius:22px;border:0;background:rgba(0,0,0,.5);color:#fff;font:800 13px "PJ",system-ui}
.cam .zoom button.on{background:#fff;color:#000}
.cam .foco{position:absolute;z-index:3;width:76px;height:76px;margin:-38px 0 0 -38px;border:2px solid #ffd35a;border-radius:10px;pointer-events:none;transition:transform .25s,opacity .6s}
.cam .flash{position:absolute;inset:0;z-index:4;background:#fff;opacity:0;pointer-events:none;transition:opacity .25s}
.cam .msg{position:absolute;left:16px;right:16px;top:45%;z-index:3;text-align:center;font-weight:700;text-shadow:0 1px 4px #000}
.cam .qav{position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 70px);z-index:5;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(20,10,0,.85);border:1px solid #ffb23a;font-weight:700;font-size:14px}
.cam .qav span{flex:1}.cam .qav button{border:0;border-radius:10px;padding:9px 10px;background:#ffb23a;color:#1c0d00;font:800 13px "PJ",system-ui}
.cam .dica{text-align:center;font-size:12px;opacity:.85;margin-bottom:10px;text-shadow:0 1px 3px #000}`;
let st=null;
function estilo(){if(document.getElementById("camCss"))return;const s=document.createElement("style");s.id="camCss";s.textContent=css;document.head.append(s)}
async function iniciar(){
  const tentativas=[
    {video:{facingMode:{ideal:"environment"},width:{ideal:4096},height:{ideal:3072}},audio:false},
    {video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}},audio:false},
    {video:{facingMode:"environment"},audio:false}];
  let e0=null;for(const c of tentativas){try{return await navigator.mediaDevices.getUserMedia(c)}catch(e){e0=e;if(e&&e.name==="NotAllowedError")throw e}}throw e0}
function abrir(o){o=o||{};estilo();
  return new Promise(async res=>{
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){res(null);return}
    const el=document.createElement("div");el.className="cam";
    el.innerHTML=`<video playsinline autoplay muted></video><div class="grade"></div><div class="flash"></div>
      <div class="topo"><button class="cb" data-c="x" aria-label="Fechar">✕</button><b>${(o.titulo||"").replace(/[<>&]/g,"")}</b><button class="cb" data-c="luz" hidden>🔦</button><button class="cb on" data-c="grade">#</button></div>
      <div class="msg">Abrindo a câmera…</div>
      <div class="base"><div class="zoom" hidden></div><div class="dica">Toque na imagem para focar · pode tirar várias fotos</div>
      <div class="linha"><button class="ult" data-c="fim" aria-label="Fotos tiradas"></button><button class="disp" data-c="foto" aria-label="Tirar foto"></button><button class="ok" data-c="fim" disabled>Concluir</button></div></div>`;
    document.body.append(el);document.body.style.overflow="hidden";
    const v=el.querySelector("video"),msg=el.querySelector(".msg"),fotos=[];let stream=null,track=null,ic=null,luz=false;
    const fechar=r=>{try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}el.remove();document.body.style.overflow="";st=null;res(r)};
    st={fechar};
    try{stream=await iniciar()}catch(e){fechar(e&&e.name==="NotAllowedError"?"negado":null);return}
    track=stream.getVideoTracks()[0];v.srcObject=stream;try{await v.play()}catch(e){}
    msg.remove();
    try{if("ImageCapture" in window)ic=new ImageCapture(track)}catch(e){ic=null}
    const cap=track.getCapabilities?track.getCapabilities():{};
    /* foco contínuo quando existir */
    try{if(cap.focusMode&&cap.focusMode.includes("continuous"))await track.applyConstraints({advanced:[{focusMode:"continuous"}]})}catch(e){}
    if(cap.torch){el.querySelector('[data-c=luz]').hidden=false}
    if(cap.zoom&&cap.zoom.max>1){const z=el.querySelector(".zoom");z.hidden=false;const niv=[1,2,cap.zoom.max>=4?4:null].filter(Boolean).filter(n=>n<=cap.zoom.max&&n>=cap.zoom.min);
      z.innerHTML=niv.map((n,i)=>`<button data-z="${n}" class="${i?"":"on"}">${n}×</button>`).join("");
      z.onclick=async ev=>{const b=ev.target.closest("[data-z]");if(!b)return;try{await track.applyConstraints({advanced:[{zoom:+b.dataset.z}]});z.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b))}catch(e){}}}
    const atual=()=>{const u=el.querySelector(".ult");if(!fotos.length){u.style.backgroundImage="";u.innerHTML=""}if(fotos.length){u.style.backgroundImage=`url(${URL.createObjectURL(fotos[fotos.length-1])})`;u.innerHTML=`<span>${fotos.length}</span>`}
      const ok=el.querySelector(".ok");ok.disabled=!fotos.length;ok.textContent=fotos.length?`Concluir (${fotos.length})`:"Concluir"};
    async function tirar(){const fl=el.querySelector(".flash");fl.style.opacity=".7";setTimeout(()=>fl.style.opacity="0",120);
      if(navigator.vibrate)navigator.vibrate(30);
      let b=null;
      if(ic&&ic.takePhoto){try{b=await ic.takePhoto()}catch(e){b=null}}
      if(!b){const w=v.videoWidth,h=v.videoHeight;if(!w)return;const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(v,0,0,w,h);
        b=await new Promise(r=>c.toBlob(r,"image/jpeg",.93))}
      if(b){fotos.push(b);atual();conferir(b)}}
    /* aviso de foto tremida/escura (não bloqueia): oferece apagar a última */
    function conferir(b){if(!G.QualFoto)return;QualFoto.avaliar(b).then(q=>{if(!(q.tremida||q.escura)||!el.isConnected||fotos.indexOf(b)<0)return;
      const old=el.querySelector(".qav");if(old)old.remove();
      const d=document.createElement("div");d.className="qav";d.innerHTML=`<span>⚠️ ${q.escura&&!q.tremida?"Foto escura":"Foto tremida ou fora de foco"}</span><button>Apagar e tirar de novo</button>`;
      d.querySelector("button").onclick=ev=>{ev.stopPropagation();const i=fotos.indexOf(b);if(i>=0)fotos.splice(i,1);d.remove();atual()};
      el.append(d);setTimeout(()=>d.remove(),7000)}).catch(()=>{})}
    el.addEventListener("click",async ev=>{const b=ev.target.closest("[data-c]");
      if(!b){if(ev.target===v||ev.target.classList.contains("grade")){/* toque para focar */
          const f=document.createElement("div");f.className="foco";f.style.left=ev.clientX+"px";f.style.top=ev.clientY+"px";f.style.transform="scale(1.3)";el.append(f);
          requestAnimationFrame(()=>f.style.transform="scale(1)");setTimeout(()=>{f.style.opacity="0";setTimeout(()=>f.remove(),600)},700);
          try{const r=v.getBoundingClientRect(),pt={x:(ev.clientX-r.left)/r.width,y:(ev.clientY-r.top)/r.height};
            const adv={};if(cap.pointsOfInterest!==undefined||"pointsOfInterest" in (track.getSettings?track.getSettings():{}))adv.pointsOfInterest=[pt];
            if(cap.focusMode&&cap.focusMode.includes("single-shot"))adv.focusMode="single-shot";else if(cap.focusMode&&cap.focusMode.includes("continuous"))adv.focusMode="continuous";
            if(Object.keys(adv).length)await track.applyConstraints({advanced:[adv]})}catch(e){}}
        return}
      const c=b.dataset.c;
      if(c==="x"){if(fotos.length&&!confirm(`Descartar ${fotos.length} foto(s) tiradas?`))return;fechar([])}
      else if(c==="foto")tirar();
      else if(c==="fim"){if(fotos.length)fechar(fotos)}
      else if(c==="grade"){b.classList.toggle("on");el.querySelector(".grade").hidden=!b.classList.contains("on")}
      else if(c==="luz"){luz=!luz;try{await track.applyConstraints({advanced:[{torch:luz}]});b.classList.toggle("on",luz)}catch(e){luz=!luz}}});
  })}
G.CKCam={abrir,aberta:()=>!!st};
})(window);
