# Plano de melhoria — Bola de Cristal

**Base da análise:** `AVALIACAO_ARQUITETURA_PRODUTO.md` (30/11/2026) e leitura do código local disponível nesta revisão.  
**Objetivo:** reduzir resultados enganosos, tornar os dados e limites compreensíveis e criar uma base sustentável para evoluir o simulador.

## 1. Parecer sobre a avaliação

A avaliação é um bom diagnóstico de produto: separa bugs de implementação, limites de domínio e questões de UX; apresenta passos para reproduzir os problemas mais importantes; e explicita o que não foi verificado. A priorização de confiança no resultado antes de melhorias cosméticas é adequada.

Na versão observada pela avaliação, os principais achados estavam presentes. O estado após as correções desta rodada está registrado abaixo.

| Achado | Situação na versão local | Parecer |
| --- | --- | --- |
| B1 — lista antiga após novo cálculo | Confirmado: `simulate()` zera `shown`, mas não esvazia `#scenarioList` antes de `render()` acrescentar cartões. Também ocorre ao calcular zero resultados depois de uma lista anterior. | Corrigir primeiro. |
| B2 — placar incompleto tratado como jogo livre | Confirmado: se qualquer lado está vazio/inválido, a chave do jogo sai de `exactScores`; a ação continua habilitada se outro placar completo existir. Não há aviso junto ao par incompleto. | Corrigir antes de divulgar o fluxo de placares. |
| B3 — valor vazio de URL convertido em zero | Confirmado: `Number('')` produz `0`; o parser atual aceita `1-` e `-1` como placares. | Corrigir junto à validação de links. |
| B4 — escudos em componentes de IA criados depois | Confirmado por fluxo de código: a seleção cria novos elementos de escudo, mas não reaplica `crestUrls` neles. | Corrigir com um helper de hidratação de escudos reutilizável. |
| B5 — destaque afirma influência sem calculá-la | A heurística `teams.slice(11)` permanece. O caso Palmeiras × Coritiba citado no relatório depende da enumeração reportada e ainda deve ser reproduzido antes da decisão final. | Tratar como problema de linguagem visual e validar o cálculo apresentado. |
| R1 — desempate não oficial | Confirmado como limite da base/código: são usados pontos, vitórias, saldo e gols pró; o fallback não representa confronto direto. Os 8.748 casos citados vêm da avaliação e não foram recontados nesta revisão. | Comunicar a incerteza; não afirmar classificação oficial nos casos empatados. |
| R4 — resumo de zero cenários amplo demais | Confirmado: o resumo ainda diz que os desejos não podem ocorrer “com a tabela atual”, embora a busca use apenas três placares-base por jogo. | Ajustar a mensagem para delimitar o modelo. |
| Documentação de placares | A avaliação aponta corretamente o risco de afirmar que a tabela completa aparece em cada cartão de placares. A interface mostra jogos e Z-4; o cálculo interno constrói uma tabela completa. | Distinguir “tabela calculada” de “tabela exibida” nos documentos. |

As constatações sobre contagens, tempo de execução, layout estreito, rede e escudos são evidência da execução da avaliação, não garantia para todo navegador ou dispositivo. O relatório registra essa limitação, o que é adequado.

## 2. Estado após as correções

| Item | Estado | Mudança/limite |
| --- | --- | --- |
| P0.1 / B1 | Implementado | A lista de cenários é esvaziada antes de cada cálculo; escolhas alteradas escondem a lista antiga. O novo cálculo atualiza a contagem e o estado vazio. |
| P0.2 / R4 | Implementado | Resumo e mensagem vazia dizem que zero cenários vale para os placares-base, não para todo placar real. |
| P0.3 / R1 | Implementado parcialmente | Ordem inicial virou critério explícito; empate completo no corte é marcado; cenários que atendem escolhas somente dependendo desse desempate aparecem como provisórios. Critérios oficiais seguem indisponíveis. |
| P1.1 / B2 | Implementado | Par completo/livre/inválido é classificado; entrada incompleta ou fora dos limites destaca a linha, mostra aviso e bloqueia cálculo. |
| P1.2 / B3 | Implementado | Parser exige formato numérico completo e faixa 0–20; parâmetros inválidos/repetidos ou escolhas contraditórias recebem aviso. |
| P1.3 / R2–R3 | Parcial | Arquivos de origem aparecem na interface e a falta de atualização/data é explícita; há validação de 20 clubes, 10 jogos e cobertura dos palpites. Os CSVs e as fontes oficiais não foram conferidos nesta execução. |
| P1.4 / B4 | Implementado | URLs de escudos já carregadas são reaplicadas aos componentes de IA renderizados depois. |
| P2.1 / B5 | Implementado | O destaque agora compara as três alternativas do placar-base e só chama de potencialmente relevante se o quarteto do Z-4 mudar. Não cobre placares fora do modelo. |
| P2.2 | Implementado | Tabela completa pode ser aberta sob demanda nos cartões; ordenação “Mais dramáticos” explica a regra. |
| P2.3 | Parcial | Adicionados estados acessíveis, foco após cálculo, foco visível, contraste dos cartões esmaecidos, avisos e suporte a movimento reduzido. Auditoria com leitor de tela e dispositivos reais continua pendente. |
| P3.1 | Implementado | `league-engine.js` centraliza classificação, pontuação, desempate técnico, validação e enumeração compartilhados. |
| P3.2 | Implementado inicialmente | Sete regressões Node cobrem dados, placares, regras de corte e contagem; o workflow executa validação e testes antes do Pages. Regressões DOM/fluxo completo ainda podem ampliar cobertura. |
| P3.3 | Parcial | Os cenários armazenam dados compactos e tabelas completas são recalculadas sob demanda. Benchmark em celulares e decisão sobre Web Worker ainda pendentes. |
| P3.4 | Implementado e publicado | O workflow executou validação/testes e concluiu com sucesso; deploy registrado em [GitHub Actions](https://github.com/pcesarvianna/simuladorBrasileirao/actions/runs/46480455687). |

As mudanças de dados são transparentes, mas não equivalem a certificação: a aplicação informa os nomes dos CSVs e que a data de extração não está registrada. A premissa de Remo e Chapecoense fixos precisa ser revalidada ao atualizar os arquivos. O deploy do commit de implementação foi concluído com sucesso.

## 3. Diretrizes para as mudanças

1. Não mostrar uma combinação antiga como se ela pertencesse às escolhas atuais.
2. Não descartar silenciosamente um número que permanece visível no formulário.
3. Informar quando o desempate não pode ser determinado com os dados disponíveis.
4. Preservar a independência entre o simulador de desejos e o laboratório de placares.
5. Fazer a interface dizer exatamente o que o modelo calcula, o que exibe e o que não sabe.
6. Evitar aumentar o universo de placares livres sem definir um limite e avaliar o custo de enumeração.

## 4. Plano priorizado

### P0 — Confiança nos cenários de queda/salvação

**P0.1 — Substituir os resultados ao simular**

- No início de cada simulação, limpar o conteúdo da lista de cenários e zerar a paginação antes de renderizar o primeiro lote.
- Garantir que o estado de zero cenários deixe a lista vazia e mantenha visível apenas a mensagem correspondente.
- Quando uma seleção mudar, continuar invalidando/ocultando os resultados anteriores até uma nova simulação; já existe esse comportamento para os botões de clube e de limpeza.

**Aceite:** repetir a simulação, mudar a seleção, simular zero resultados, voltar a uma combinação válida, trocar ordenação e carregar mais não deixa cartões duplicados, antigos ou fora da contagem.

**P0.2 — Delimitar o significado de “possível”**

- Trocar o resumo de zero resultados por texto como: “Nenhum cenário com estes desejos usando os placares-base (1×0, 1×1 e 0×1).”
- Repetir a delimitação na legenda/metodologia e no compartilhamento, sem sugerir impossibilidade no campeonato real.
- Manter explícito que as 3¹⁰ combinações são desfechos didáticos, não probabilidades nem todos os placares reais.

**Aceite:** em todos os estados vazios e resumos, a pessoa consegue perceber que o limite vem do modelo de placares usado.

**P0.3 — Sinalizar empates no corte**

- Criar uma comparação final explícita pela ordem inicial (índice original por ID), removendo o `teams.indexOf(clone)` que retorna `-1` para todos os clones.
- Identificar quando 16º e 17º estão empatados em todos os critérios que a aplicação conhece.
- Mostrar aviso no cartão e nas projeções: “Desempate não calculado: faltam critérios/dados oficiais.” Não chamar a posição escolhida pelo fallback de classificação definitiva.
- Antes de implementar critérios oficiais, confirmar regulamento aplicável e dados necessários. O conjunto de critérios não deve ser inferido por conveniência técnica.

**Aceite:** um cenário empatado no corte fica marcado como indeterminado; casos sem empate continuam ordenados por critérios documentados; exemplos oficiais conhecidos validam a implementação quando as fontes estiverem disponíveis.

### P1 — Entrada e compartilhamento confiáveis

**P1.1 — Validar pares de placar**

- Tratar cada partida como um par: vazio/vazio significa “livre”; dois inteiros válidos significam “fixo”; um lado preenchido ou um valor inválido significa “incompleto/inválido”.
- Se existir par incompleto, bloquear “Gerar combinações restantes” e apontar qual placar precisa ser completado ou limpo.
- Mostrar o intervalo permitido (0 a 20) ao lado do campo ou no erro, sem depender apenas da validação nativa.
- Não considerar decimal, negativo, acima de 20 ou string parcial um placar pronto.
- Alterar ou limpar entradas continua ocultando a projeção antiga.

**Aceite:** qualquer número visível que não esteja sendo aplicado tem um aviso inequívoco; zero-zero é aceito como placar completo; a geração reabilita após correção.

**P1.2 — Validar URLs com sintaxe completa**

- Validar o formato bruto antes de converter números: exatamente dois inteiros decimais e um hífen, além de partida existente e faixa válida.
- Ignorar placares inválidos sem convertê-los em zero e comunicar que parte do link não foi carregada.
- Validar duplicatas de partidas e IDs desconhecidos; decidir se em conflito `cai`/`fica` prevalece um lado ou se a URL é rejeitada com aviso.
- Preservar os dois estados independentes no link. Confirmar se cada botão de compartilhamento deve copiar ambos os estados ou somente o fluxo correspondente.

**Aceite:** `1-`, `-1`, `1-x`, `21-0` e jogos desconhecidos não produzem placar fixo; URL válida restaura os campos certos; link abre tanto em `index.html` quanto no caminho de projeto do Pages.

**P1.3 — Dados com origem e integridade verificáveis**

- Registrar na interface ou numa seção “Sobre os dados” a fonte, data de referência e responsável pela atualização da classificação, confrontos e horário.
- Manter um procedimento de atualização para temporada/rodada; confirmar a condição matemática de `REM` e `CHA` ao trocar dados.
- Validar no carregamento 20 clubes únicos, 10 partidas válidas, IDs referenciados existentes, estatísticas coerentes e placares de IA completos.
- Corrigir projeção de IA quando faltar dado: mostrar erro de conjunto incompleto, em vez de calcular sem a partida e exibir 0×0.

**Aceite:** publicação com dado inconsistente é bloqueada ou sinalizada; cada conjunto de IA contém um placar válido para cada jogo; premissas atuais são rastreáveis.

**P1.4 — Escudos após cada renderização**

- Extrair uma função `hydrateCrests(root)` que aplique as URLs já conhecidas a elementos novos.
- Chamá-la após renderização da IA, da tabela, dos placares e das listas de cenários; manter iniciais como fallback.

**Aceite:** selecionar ou alternar IAs após o cache/rede carregar mostra os escudos correspondentes; erro externo ainda deixa o fallback legível.

### P2 — Clareza, acessibilidade e experiência

**P2.1 — Corrigir a linguagem do destaque de partidas**

- Até existir uma definição causal validada, trocar “Jogo que pode mexer no Z-4” e “não impacta Z-4” por uma descrição honesta do recorte heurístico, por exemplo “Time na faixa de atenção” e “Fora do recorte visual”.
- Se o produto quiser manter afirmações sobre impacto, definir a métrica: para cada cenário, variar somente aquele jogo e comparar os quatro IDs rebaixados (e decidir se mudança de posição, saldo ou classificação conta como impacto).
- Cobrir o exemplo Palmeiras × Coritiba reportado, incluindo combinações em que a classificação do Z-4 não muda.

**Aceite:** texto e cor refletem uma regra entendível e reproduzível; nenhuma partida é chamada de irrelevante sem prova conforme a definição aprovada.

**P2.2 — Tornar a projeção de placares mais explorável**

- Decidir se os cartões devem exibir tabela completa, expandir detalhes sob demanda ou continuar mostrando somente Z-4 e partidas. Ajustar documentação e texto da interface à opção escolhida.
- Para muitos resultados, considerar agrupamento por quarteto do Z-4 e contagem de caminhos por grupo; preservar acesso aos placares individuais.
- Explicar “Mais dramáticos” como menor distância de pontos entre 16º e 17º e considerar empate técnico no corte.

**Aceite:** a pessoa consegue localizar rapidamente quem caiu e entender a ordenação; detalhes continuam disponíveis sem criar uma lista impossível de percorrer.

**P2.3 — Tornar estados e ações acessíveis**

- Anunciar contagens/resultado atualizado a tecnologias assistivas (`aria-live` apropriado), dar foco previsível após cálculo e após mensagem de erro, e manter operação integral por teclado.
- Verificar contraste dos cartões esmaecidos, foco visível, zoom, movimento reduzido e largura a partir de 300 CSS px.
- Exibir estado claro para dados inválidos, zero resultados, cálculo concluído e link copiado.
- Avaliar botões de compartilhamento acessíveis em ambos os fluxos, inclusive antes de simular.

**Aceite:** jornada principal e laboratório podem ser operados e compreendidos por teclado e leitor de tela; não há corte nem sobreposição em larguras e zoom acordados.

### P3 — Manutenção, desempenho e publicação

**P3.1 — Centralizar regras de classificação**

- Manter uma única função de domínio para aplicar placares e ordenar tabela, usada por cenários, placares parciais e IA.
- Separar validação de dados, aplicação de estatísticas, desempate disponível e formatação da interface.
- Preservar como suites independentes os fluxos de desejos, placares e IAs.

**Aceite:** uma regra corrigida vale para as três projeções; não existe cálculo duplicado com comportamento divergente.

**P3.2 — Criar regressão automatizada e CI**

- Adicionar testes de regras de pontos/saldo, empates, filtro de desejos, placares parciais, parsing de URL, dados de IA e paginação sem DOM antigo.
- Criar casos de regressão para B1–B5 e R1–R4, incluindo independência entre os dois simuladores.
- Rodar verificações de esquema e testes no GitHub Actions antes de publicar no Pages.

**Aceite:** falhas de cálculo ou integridade impedem deploy; os casos mínimos do relatório são automatizados e executados em cada mudança.

**P3.3 — Medir enumeração em aparelhos-alvo**

- Medir tempo, memória e bloqueio visual em desktop e celular de baixo desempenho com 59.049 cenários e o máximo de 19.683 combinações permitido no laboratório atual.
- Só então escolher compactação, lotes assíncronos, Web Worker ou redução da informação retida em memória.

**Aceite:** metas de resposta e memória são definidas com produto e atendidas nos aparelhos acordados; a UI permanece responsiva enquanto calcula.

**P3.4 — Confirmar publicação e operação**

- Executar um deploy real e verificar artifact, permissões, URL do Pages, recursos de terceiros e fallback offline.
- Documentar navegadores suportados, rotina de atualização dos dados, testes, licenças dos logotipos/escudos e política para dependências externas.

**Aceite:** pipeline valida os arquivos esperados e publica uma versão que foi conferida no endereço Pages após o deploy.

## 5. Sequência de entrega sugerida

| Marco | Conteúdo | Dependência/saída |
| --- | --- | --- |
| M0 — Confiança mínima | P0.1 lista atual; P0.2 mensagem limitada; P0.3 aviso de desempate e fallback explícito. | Pode começar imediatamente; desbloqueia divulgação cuidadosa. |
| M1 — Entradas confiáveis | P1.1 placar parcial; P1.2 URL; validação de dados de IA de P1.3. | Definir comportamento de conflitos no link. |
| M2 — Transparência de dados | Fontes e rotina de atualização de P1.3; decisões oficiais de desempate. | Requer CSVs/fontes e regulamento aplicável. |
| M3 — UX e acessibilidade | P2.1–P2.3, testes com usuários e dispositivos. | Definir linguagem e metas com produto. |
| M4 — Sustentação | P3.1–P3.4, CI e medição de desempenho. | Usar regras estabilizadas dos marcos anteriores. |

## 6. Fora de escopo até decisão explícita

- Gerar todos os placares reais possíveis. O espaço é ilimitado sem um teto de gols; qualquer limite (por exemplo, placares até 5 gols por time) muda o número e o significado dos cenários e precisa de decisão de produto e estudo de desempenho.
- Usar os resultados como probabilidade, previsão oficial ou orientação de aposta.
- Misturar automaticamente placares parciais com desejos de queda/salvação. A independência atual deve ser mantida até que exista uma opção claramente nomeada e solicitada.
- Atualizar palpites por chamada a IA em tempo real sem fonte, metodologia, custo e política de privacidade definidos.

## 7. Como acompanhar o plano

Para cada item, abrir uma tarefa com: prioridade, responsável, evidência de reprodução, mudança proposta, critério de aceite, teste associado e link para commit/deploy. Fechar o item só depois de reproduzir o caso corrigido e verificar a versão publicada quando a mudança afetar o Pages.
