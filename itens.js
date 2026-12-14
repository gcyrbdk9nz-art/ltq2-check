/* LTQ2 Check AI: itens do checklist da Brigada de Incêndio.
   Fonte: formulário atual "LQ - Checklist da Brigada de Incêndio - V1" (prints + exportação NGCL) e checklists antigos (Nº Inmetro).
   c = código da coluna no relatório do sistema atual (NGCL), para manter a correspondência.
   Tipos: txt, num, data (dd/mm/aaaa), sel, foto, ce (Conforme/Não conforme), sn (Sim/Não), sna (Sim/Não/Não se aplica), obs, mang.
   nc = resposta que torna o item NÃO CONFORME (para sn/sna). Itens "ce" ficam NC quando a resposta é Não conforme. */
"use strict";
window.CK_ITENS=(function(){
const TIPOS_EXT=["Água (Classe A)","Espuma mecânica (Classes A e B)","CO2 (Classes B e C)","Pó químico BC (Classes B e C)","Pó químico ABC (Classes A, B e C)","Classe D","Classe K","Outro"];
const EXT=[
  {k:"EXT_LOCAL",c:"TX_ITEM_1_A",g:"Identificação",t:"txt",q:"Local",req:1},
  {k:"EXT_COLUNA",c:"TX_ITEM_1_B",g:"Identificação",t:"txt",q:"ID da coluna (eixo e número)"},
  {k:"EXT_POSTO",c:"TX_POSTO_EXTINTOR",g:"Identificação",t:"txt",q:"Nº do posto do extintor"},
  {k:"EXT_CLIENTE",c:"TX_N_CLIENTE",g:"Identificação",t:"txt",q:"Nº do cliente"},
  {k:"EXT_INMETRO",c:"",g:"Identificação",t:"txt",q:"Nº do selo Inmetro",ori:"checklist antigo"},
  {k:"EXT_TIPO",c:"CB_ITEM_1_C",g:"Identificação",t:"sel",q:"Tipo de extintor",ops:TIPOS_EXT,req:1},
  {k:"EXT_PESO",c:"TX_ITEM_1_D",g:"Identificação",t:"txt",q:"Peso do extintor",ph:"ex.: 6 kg"},
  {k:"EXT_FOTO",c:"FT_ITEM_1",g:"Foto",t:"foto",q:"Foto do extintor",req:1,dica:"Mostre o extintor inteiro, com a etiqueta visível."},
  {k:"EXT_SINAL",c:"CD_ITEM_1_E",g:"Inspeção visual",t:"ce",q:"Condição da sinalização (sinalização do piso, placa de sinalização e local desobstruído)"},
  {k:"EXT_ALCA",c:"CD_ITEM_1_J",g:"Inspeção visual",t:"ce",q:"Condição da alça, gatilho, mangueira de descarga e difusor"},
  {k:"EXT_CORROSAO",c:"CD_ITEM_1_L",g:"Inspeção visual",t:"ce",q:"Extintor não apresenta sinais de corrosão"},
  {k:"EXT_SUPORTE",c:"CD_ITEM_1_F",g:"Inspeção visual",t:"sn",q:"Existe suporte de parede ou piso para o extintor?",nc:"NAO"},
  {k:"EXT_SUP_DANIF",c:"CD_ITEM_1_G",g:"Inspeção visual",t:"sn",q:"Suporte de parede ou de piso danificado?",nc:"SIM",se:r=>r.EXT_SUPORTE!=="NAO"},
  {k:"EXT_LACRE",c:"CD_ITEM_1_H",g:"Inspeção visual",t:"ce",q:"Condição do lacre"},
  {k:"EXT_PRESS",c:"CD_ITEM_1_I",g:"Inspeção visual",t:"sna",q:"Extintor pressurizado?",nc:"NAO"},
  {k:"EXT_NII",c:"DT_MANUTENCAO_NII",g:"Manutenção",t:"data",q:"Próx. manutenção nível II",venc:1},
  {k:"EXT_NIII",c:"NR_MANUTENCAO_NIII",g:"Manutenção",t:"txt",q:"Próx. manutenção nível III",ph:"como está na etiqueta (ex.: 2030)"},
  {k:"EXT_PESAGEM",c:"DT_VENC_PESAG_ITEM_1",g:"Manutenção",t:"data",q:"Vencimento da pesagem",venc:1,se:r=>/CO2/.test(r.EXT_TIPO||"")},
  {k:"EXT_OBS",c:"TA_OBS_ITEM_1",c2:"CD_CONFIRM_OBS_ITEM_1",g:"Comentário",t:"obs",q:"Há algum comentário adicional?"}
];
/* Mangueiras: tipos do formulário atual (N1..N4 + Outra). Para cada tipo marcado: quantidade e vencimento de cada mangueira. */
const MANG=[
  {k:"N1",q:"15 m com 2,5 polegadas",m:15,pol:"2,5"},
  {k:"N2",q:"30 m com 2,5 polegadas",m:30,pol:"2,5"},
  {k:"N3",q:"15 m com 1,5 polegadas",m:15,pol:"1,5"},
  {k:"N4",q:"30 m com 1,5 polegadas",m:30,pol:"1,5"},
  {k:"OUTRA",q:"Outra (informe metros e polegadas)",outra:1}
];
const CX=[
  {k:"CX_LOCAL",c:"TX_ITEM_2_A",g:"Identificação",t:"txt",q:"Local",req:1},
  {k:"CX_NUMERO",c:"NR_ITEM_2_B",g:"Identificação",t:"txt",q:"Número da caixa de abrigo",req:1},
  {k:"CX_COLUNA",c:"TX_ITEM_2_B",g:"Identificação",t:"txt",q:"ID da coluna (eixo e número)"},
  {k:"CX_FOTO",c:"",g:"Foto",t:"foto",q:"Foto da caixa de abrigo",req:1,dica:"Caixa aberta, mostrando mangueiras e acessórios."},
  {k:"CX_SUBSOLO",c:"CD_ITEM_2_C",g:"Inspeção visual",t:"sn",q:"A caixa de abrigo está localizada no subsolo?"},
  {k:"CX_LACRE",c:"CD_ITEM_2_D",g:"Inspeção visual",t:"sn",q:"Há lacre dos bombeiros intacto?",nc:"NAO"},
  {k:"CX_VIOLACAO",c:"CD_ITEM_2_E",g:"Inspeção visual",t:"sn",q:"Há sinais de invasão, violação ou furto da caixa de abrigo?",nc:"SIM"},
  {k:"CX_SINAL",c:"CD_ITEM_2_F",g:"Inspeção visual",t:"ce",q:"Condição da sinalização (placa de sinalização e sinalização de solo)"},
  {k:"CX_CONDICAO",c:"CD_ITEM_2_G",g:"Inspeção visual",t:"ce",q:"Condição da caixa de abrigo (portas em boas condições, dobradiças em bom estado e sem indícios de corrosão)"},
  {k:"CX_ETIQUETA",c:"CD_ITEM_2_M",g:"Inspeção visual",t:"ce",q:"Visibilidade da etiqueta da mangueira"},
  {k:"CX_MANGUEIRAS",c:"CK_ITEM_2_N1..N4 / CK_OUTRA",g:"Mangueiras",t:"mang",q:"Quantidade de mangueiras e metros de cada uma"},
  {k:"CX_QTD_ESGUICHO",c:"NR_ITEM_2_I",g:"Acessórios",t:"num",q:"Quantidade de esguichos",req:1},
  {k:"CX_QTD_STORZ",c:"NR_ITEM_2_J",g:"Acessórios",t:"num",q:"Quantidade de chaves storz",req:1},
  {k:"CX_QTD_REDUCAO",c:"NR_ITEM_2_L",g:"Acessórios",t:"num",q:"Quantidade de reduções",req:1},
  {k:"CX_ACESSORIOS",c:"CD_ITEM_2_P",g:"Acessórios",t:"ce",q:"Condição do esguicho, chave storz e/ou reduções"},
  {k:"CX_OBS",c:"TA_OBS_ITEM_2",c2:"CD_CONFIRM_OBS_ITEM_2",g:"Comentário",t:"obs",q:"Há algum comentário adicional?"}
];
const TURNOS=["A","B","C","ADM"];
const TIPO_MAT={EXT:"Extintor",CX:"Caixa de abrigo",AMB:"Ambos"};
return {EXT,CX,MANG,TIPOS_EXT,TURNOS,TIPO_MAT,FORM:"LQ - Checklist da Brigada de Incêndio - V1"};
})();
