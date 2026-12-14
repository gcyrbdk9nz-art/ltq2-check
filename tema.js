/* Cor do app: Brasa (padrão), Aurora ou Rosé. Salva só neste aparelho (localStorage "ltq2:tema"). Carregado no <head> para não piscar. */
(function(){
  const K="ltq2:tema",COR={brasa:"#0c0b0a",aurora:"#0a0d12",rose:"#0d0a0e"},NOME={brasa:"Brasa",aurora:"Aurora",rose:"Rosé"};
  const ler=()=>{try{const t=localStorage.getItem(K);return COR[t]?t:"brasa"}catch(e){return "brasa"}};
  function aplicar(t){const r=document.documentElement;if(t==="brasa")delete r.dataset.theme;else r.dataset.theme=t;
    const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=COR[t];
    document.querySelectorAll("[data-theme-opt]").forEach(b=>b.setAttribute("aria-checked",String(b.dataset.themeOpt===t)))}
  aplicar(ler());
  document.addEventListener("DOMContentLoaded",()=>{
    const btn=document.getElementById("themeBtn"),menu=document.getElementById("themeMenu");if(!btn||!menu)return;
    const abrir=v=>{menu.hidden=!v;btn.setAttribute("aria-expanded",String(v))};
    aplicar(ler());
    btn.addEventListener("click",e=>{e.stopPropagation();abrir(menu.hidden)});
    menu.querySelectorAll("[data-theme-opt]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();const t=b.dataset.themeOpt;try{localStorage.setItem(K,t)}catch(x){}aplicar(t);abrir(false);
      if(typeof toast==="function")toast("Cor "+NOME[t]+" ativada")}));
    document.addEventListener("click",e=>{if(!menu.hidden&&!e.target.closest("#themeMenu"))abrir(false)});
  });
})();
