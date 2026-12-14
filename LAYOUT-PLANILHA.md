# LTQ2 Check · Layout da planilha (para o painel HTML)

Arquivo: `Checklist-Brigada-LTQ2-AAAA-MM-DD-HHMM.xlsx` (também dentro do .zip, junto com `FOTOS/<ID_Inspecao>/*.jpg`).
Cada aba de dados tem o cabeçalho na linha 1 e uma linha por registro.

## Chave de ligação
ID_Inspecao liga todas as abas e as fotos. Formato BRG-XXXX-00001 (XXXX = código do aparelho; 00001 = sequência do aparelho). Não se repete entre aparelhos.

## Inspecoes
1 linha por checklist finalizado: data, horas, inspetor (nome/matrícula), diretoria, gerência, turno, tipo de material, nº do extintor/caixa, Resultado (CONFORME/NAO_CONFORME), contagens, % de conformidade, GPS, endereço e link do mapa.

## Respostas
1 linha por item respondido (formato longo, ideal para gráficos e filtros). Status_Item: CONFORME, NAO_CONFORME, NAO_APLICAVEL ou INFORMATIVO (campos de identificação, quantidades e datas). Cod_Item é o código fixo do app; Cod_Sistema_Atual é a coluna equivalente do relatório atual (NGCL).

## Extintores
1 linha por extintor (formato largo): todos os campos do extintor em colunas, situação da manutenção NII e da pesagem (Vencido / Vence em até 30 dias / Em dia, em relação à data da inspeção).

## Caixas_Abrigo
1 linha por caixa de abrigo: campos, quantidades de esguichos/chaves storz/reduções, total de mangueiras e quantas estão vencidas.

## Mangueiras
1 linha por mangueira: tipo (comprimento e diâmetro), vencimento e situação. Base para o painel de vencimentos.

## Nao_Conformidades
Só os itens NÃO CONFORMES, com comentário, fotos e localização. Base para o painel de tratativas.

## Fotos
1 linha por foto: nome do arquivo, caminho dentro do .zip (FOTOS/ID_Inspecao/arquivo.jpg), item, data/hora, GPS, endereço e a Anotacao que o inspetor escreveu na foto. Toda foto também traz o carimbo visível e o GPS gravado no arquivo (EXIF).

## Resumo
Números do lote enviado (para conferência rápida; o painel deve recalcular a partir das abas de dados).

## Formato_NGCL
As mesmas colunas do relatório que o sistema atual exporta (TX_ITEM_1_A, CD_ITEM_1_E…), uma linha por inspeção. Valores no mesmo padrão (CONFORME / NAO_CONFORME / SIM / NAO). OB_ITEM_2_N fica vazio (significado não identificado).

## Regra de conformidade
Itens Conforme/Não conforme: NC quando marcado Não conforme. Perguntas Sim/Não: NC quando a resposta indica problema (suporte inexistente, suporte danificado, extintor não pressurizado, lacre dos bombeiros não intacto, sinais de invasão/violação/furto). 'Caixa no subsolo' é informativo. Vencimentos não mudam a conformidade; aparecem como situação.

## Nomes das fotos
ID_Inspecao_CodItem_NN.jpg. Ex.: BRG-K7Q2-00001_EXT_FOTO_01.jpg (foto do extintor), BRG-K7Q2-00001_EXT_LACRE_01.jpg (evidência da NC do lacre).

## Datas e números
Datas e horas são datas reais do Excel (formato dd/mm/aaaa e hh:mm:ss). Latitude/Longitude em graus decimais (WGS84). % em fração (0,85 = 85%).

## Para o painel HTML
Leia as abas por nome (Inspecoes, Respostas, Extintores, Caixas_Abrigo, Mangueiras, Nao_Conformidades, Fotos) e junte por ID_Inspecao. Para várias planilhas de vários inspetores, empilhe as linhas: o ID não repete. Fotos: descompacte o .zip ao lado do HTML e use Caminho_no_ZIP como src da imagem.

## Colunas de cada aba

- **Inspecoes**: ID_Inspecao, Data, Hora_Inicio, Hora_Fim, Inspetor_Nome, Inspetor_Matricula, Diretoria, Gerencia, Turno, Tipo_Material, Num_Extintor, Num_Caixa_Abrigo, Resultado, Itens_Avaliados, Itens_Conformes, Itens_NC, Pct_Conformidade, Qtd_Fotos, Duracao_min, Latitude, Longitude, Precisao_m, Endereco, Link_Mapa, Status, Enviado_Em, Versao_App
- **Respostas**: ID_Inspecao, Data, Hora, Inspetor_Nome, Inspetor_Matricula, Diretoria, Gerencia, Turno, Equipamento, Num_Material, Local, ID_Coluna, Cod_Item, Cod_Sistema_Atual, Grupo, Pergunta, Resposta, Status_Item, Comentario, Fotos, Qtd_Fotos, Latitude, Longitude
- **Extintores**: ID_Inspecao, Data, Hora, Inspetor_Nome, Inspetor_Matricula, Diretoria, Gerencia, Turno, Num_Extintor, LOCAL, COLUNA, POSTO, CLIENTE, INMETRO, TIPO, PESO, SINAL, ALCA, CORROSAO, SUPORTE, SUP_DANIF, LACRE, PRESS, NII, NIII, PESAGEM, Situacao_NII, Situacao_Pesagem, Resultado, Qtd_NC, Comentario, Fotos, Latitude, Longitude
- **Caixas_Abrigo**: ID_Inspecao, Data, Hora, Inspetor_Nome, Inspetor_Matricula, Diretoria, Gerencia, Turno, LOCAL, NUMERO, COLUNA, SUBSOLO, LACRE, VIOLACAO, SINAL, CONDICAO, ETIQUETA, QTD_ESGUICHO, QTD_STORZ, QTD_REDUCAO, ACESSORIOS, Qtd_Mangueiras, Mangueiras_Vencidas, Resultado, Qtd_NC, Comentario, Fotos, Latitude, Longitude
- **Mangueiras**: ID_Inspecao, Data, Gerencia, Turno, Num_Caixa_Abrigo, Local, Cod_Tipo, Tipo_Mangueira, Comprimento_m, Diametro_pol, Qtd_do_Tipo, Seq_Mangueira, Vencimento, Situacao_Vencimento
- **Nao_Conformidades**: ID_Inspecao, Data, Hora, Diretoria, Gerencia, Turno, Equipamento, Num_Material, Local, ID_Coluna, Cod_Item, Grupo, Pergunta, Resposta, Comentario, Fotos, Inspetor_Nome, Inspetor_Matricula, Latitude, Longitude, Endereco, Anotacoes_Fotos
- **Fotos**: Arquivo, Caminho_no_ZIP, ID_Inspecao, Equipamento, Cod_Item, Tipo_Foto, Data, Hora, Latitude, Longitude, Precisao_m, Endereco, Origem_GPS, Legenda, Anotacao

## Itens e correspondência com o sistema atual (NGCL)

| Cod_Item | Coluna NGCL | Pergunta | Tipo |
|---|---|---|---|
| EXT_LOCAL | TX_ITEM_1_A | Local | txt |
| EXT_COLUNA | TX_ITEM_1_B | ID da coluna (eixo e número) | txt |
| EXT_POSTO | TX_POSTO_EXTINTOR | Nº do posto do extintor | txt |
| EXT_CLIENTE | TX_N_CLIENTE | Nº do cliente | txt |
| EXT_INMETRO | (novo) | Nº do selo Inmetro | txt |
| EXT_TIPO | CB_ITEM_1_C | Tipo de extintor | sel |
| EXT_PESO | TX_ITEM_1_D | Peso do extintor | txt |
| EXT_FOTO | FT_ITEM_1 | Foto do extintor | foto |
| EXT_SINAL | CD_ITEM_1_E | Condição da sinalização (sinalização do piso, placa de sinalização e local desobstruído) | ce |
| EXT_ALCA | CD_ITEM_1_J | Condição da alça, gatilho, mangueira de descarga e difusor | ce |
| EXT_CORROSAO | CD_ITEM_1_L | Extintor não apresenta sinais de corrosão | ce |
| EXT_SUPORTE | CD_ITEM_1_F | Existe suporte de parede ou piso para o extintor? | sn |
| EXT_SUP_DANIF | CD_ITEM_1_G | Suporte de parede ou de piso danificado? | sn |
| EXT_LACRE | CD_ITEM_1_H | Condição do lacre | ce |
| EXT_PRESS | CD_ITEM_1_I | Extintor pressurizado? | sna |
| EXT_NII | DT_MANUTENCAO_NII | Próx. manutenção nível II | data |
| EXT_NIII | NR_MANUTENCAO_NIII | Próx. manutenção nível III | txt |
| EXT_PESAGEM | DT_VENC_PESAG_ITEM_1 | Vencimento da pesagem | data |
| EXT_OBS | TA_OBS_ITEM_1 | Há algum comentário adicional? | obs |
| CX_LOCAL | TX_ITEM_2_A | Local | txt |
| CX_NUMERO | NR_ITEM_2_B | Número da caixa de abrigo | txt |
| CX_COLUNA | TX_ITEM_2_B | ID da coluna (eixo e número) | txt |
| CX_FOTO | (novo) | Foto da caixa de abrigo | foto |
| CX_SUBSOLO | CD_ITEM_2_C | A caixa de abrigo está localizada no subsolo? | sn |
| CX_LACRE | CD_ITEM_2_D | Há lacre dos bombeiros intacto? | sn |
| CX_VIOLACAO | CD_ITEM_2_E | Há sinais de invasão, violação ou furto da caixa de abrigo? | sn |
| CX_SINAL | CD_ITEM_2_F | Condição da sinalização (placa de sinalização e sinalização de solo) | ce |
| CX_CONDICAO | CD_ITEM_2_G | Condição da caixa de abrigo (portas em boas condições, dobradiças em bom estado e sem indícios de corrosão) | ce |
| CX_ETIQUETA | CD_ITEM_2_M | Visibilidade da etiqueta da mangueira | ce |
| CX_MANGUEIRAS | CK_ITEM_2_N1..N4 / CK_OUTRA | Quantidade de mangueiras e metros de cada uma | mang |
| CX_QTD_ESGUICHO | NR_ITEM_2_I | Quantidade de esguichos | num |
| CX_QTD_STORZ | NR_ITEM_2_J | Quantidade de chaves storz | num |
| CX_QTD_REDUCAO | NR_ITEM_2_L | Quantidade de reduções | num |
| CX_ACESSORIOS | CD_ITEM_2_P | Condição do esguicho, chave storz e/ou reduções | ce |
| CX_OBS | TA_OBS_ITEM_2 | Há algum comentário adicional? | obs |
