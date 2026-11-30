# Documentação técnica e funcional — Bola de Cristal

**Finalidade:** apoiar avaliação técnica e investigação de defeitos. Este documento descreve o comportamento implementado; não certifica que os dados ou regras reproduzem todos os critérios oficiais da competição.

**Regra de separação:** existem dois fluxos independentes. A escolha de clubes calcula as combinações de resultados-base compatíveis com queda/salvação. A entrada de placares parciais fixa os placares informados e gera todas as combinações possíveis para os demais jogos; a tabela completa é calculada, mas a interface apresenta o Z-4 e os placares em cada cartão. Alterar ou limpar um fluxo não altera o outro.

## 1. Visão geral

Aplicação estática para brincar com a última rodada do Brasileirão 2026. A pessoa escolhe clubes que deseja ver no Z-4 e clubes que quer salvar; o simulador enumera combinações de resultados que satisfazem os desejos. Uma área separada projeta a tabela a partir de palpites de três IAs.

O projeto usa HTML, CSS e JavaScript sem bibliotecas ou servidor. A interface e os cálculos rodam no navegador. Não há conta de usuário, banco de dados ou gravação de palpites no servidor. O repositório é publicado pelo GitHub Pages usando GitHub Actions.

## 2. Arquivos e responsabilidades

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Estrutura semântica, textos, controles, áreas dos resultados e ordem de carregamento dos scripts. |
| `styles.css` | Identidade visual, layout responsivo, estados selecionados, cartões, tabela e destaques. |
| `data.js` | Tabela após 37 partidas e confrontos da rodada 38; expõe `window.LEAGUE_DATA`. |
| `ai-palpites.js` | Três conjuntos de placares exatos e metadados/logotipos; expõe `window.AI_PICKS`. |
| `app.js` | Estado da interface, cálculo da classificação, enumeração, projeção das IAs, compartilhamento e carregamento de escudos. |
| `.github/workflows/pages.yml` | Publicação automática dos arquivos estáticos pelo GitHub Pages. |

Os scripts são carregados na sequência `data.js`, `ai-palpites.js`, `app.js`. O último depende dos globais definidos pelos dois primeiros. Se `data.js` não carregar ou falhar antes de definir `window.LEAGUE_DATA`, o acesso a `teams` e `matches` falha durante a inicialização.

## 3. Modelo e dados de entrada

### 3.1 Clubes

Cada clube em `LEAGUE_DATA.teams` contém:

| Campo | Significado |
| --- | --- |
| `id` | Identificador curto, usado em partidas, filtros e URLs. |
| `name` | Nome completo. |
| `short` | Nome mostrado em componentes compactos. |
| `wiki` | Título de artigo usado para localizar imagem do escudo via API da Wikipédia. |
| `pts` | Pontos antes da última rodada. |
| `w` | Vitórias antes da última rodada. |
| `gf`, `ga` | Gols pró e gols contra antes da última rodada. |
| `gd` | Saldo de gols inicial; durante os cálculos é recalculado como `gf - ga`. |

A lista contém 20 clubes. `teams` também serve como ordem de desempate final por estabilidade da ordenação, pois a expressão `teams.indexOf(clone)` aplicada às cópias das equipes devolve `-1` para todas elas. Como o sort moderno do JavaScript é estável, a ordem prévia tende a ser mantida quando todos os demais critérios empatam; isso merece validação explícita.

### 3.2 Partidas

Cada item de `LEAGUE_DATA.matches` é um par `[mandanteId, visitanteId]`. A ordem atual é:

1. Santos × Botafogo
2. Vasco × Vitória
3. Athletico-PR × São Paulo
4. Cruzeiro × Internacional
5. Flamengo × Chapecoense
6. Bragantino × Fluminense
7. Palmeiras × Coritiba
8. Grêmio × Mirassol
9. Bahia × Atlético-MG
10. Remo × Corinthians

A ordem é relevante para a montagem dos códigos internos das combinações, dos cartões, dos campos de placar e das URLs compartilhadas.

### 3.3 Fontes fornecidas

Os dados foram preparados a partir dos arquivos informados pelo solicitante: classificação após 37 jogos, partidas da rodada 38 e três planilhas de palpites. Os arquivos CSV locais não são necessários em runtime; os valores usados estão incorporados nos arquivos JavaScript. Portanto, atualizar os CSVs por si só não atualiza o site: os dados correspondentes em `data.js` ou `ai-palpites.js` também precisam ser revisados.

## 4. Regras comuns de classificação

As projeções e os cenários atualizam, por jogo, gols pró e contra. Vitória adiciona 3 pontos e 1 vitória ao ganhador; empate adiciona 1 ponto a cada clube; derrota não adiciona pontos nem vitórias. O saldo é recalculado após os dez jogos.

A ordenação implementada é:

1. Pontos, decrescente.
2. Vitórias, decrescente.
3. Saldo de gols, decrescente.
4. Gols pró, decrescente.
5. Ordem original da tabela, na prática mantida pelo sort estável em empate completo.

O Z-4 é formado pelas posições 17 a 20, isto é, `table.slice(16)`. Confronto direto, gols fora, cartões e outros critérios oficiais não entram no modelo. O código não consulta serviços externos para desempatar. Um empate em todos os campos disponíveis é resolvido pela posição original (com o detalhe de implementação descrito acima), e não por confronto direto.

## 5. Simulador de cenários de rebaixamento

### 5.1 Estado inicial e seleções

- `wishes.down`: clubes que a pessoa deseja ver entre os quatro últimos. Começa com Remo (`REM`) e Chapecoense (`CHA`).
- `wishes.up`: clubes que a pessoa deseja ver fora do Z-4. Começa vazio.
- `fixedDown`: conjunto contendo `REM` e `CHA`; eles não podem ser removidos de `down` nem escolhidos em `up`.
- `exactScores`: placares exatos preenchidos no fluxo independente de placares parciais, indexados pela chave `MANDANTE-VISITANTE`.

Ao selecionar um clube num dos quadros, ele é removido do quadro oposto. Clicar novamente no mesmo quadro remove a seleção, exceto os dois clubes fixos. O botão “Limpar” do quadro de queda remove seleções livres e restaura os dois clubes fixos. “Limpar” do quadro de escape esvazia somente esse grupo. “Limpar escolhas” restaura somente os desejos do fluxo de queda/salvação (dois rebaixados fixos, nenhum clube salvo); os placares parciais permanecem intactos.

### 5.2 Placares exatos

O painel independente permite informar placares para qualquer jogo. Cada lado aceita inteiro de 0 a 20. Um placar só é fixado quando os dois campos estão preenchidos e passam pela validação nativa do navegador. Campo vazio ou inválido remove aquela partida de `exactScores`; enquanto incompleto, ela volta a ser considerada livre neste fluxo.

O botão “Limpar placares” remove todos os placares travados sem alterar os desejos dos quadros. Os jogos livres recebem um dos três placares-base: 1×0 (mandante), 1×1 (empate) ou 0×1 (visitante). Os valores exatos são usados integralmente para pontos, vitórias, saldo e gols pró. A interface exige ao menos um placar completo antes de gerar resultados, evitando listar 59.049 combinações sem uma previsão parcial que inicie o desafio.

### 5.3 Algoritmo de enumeração e filtro

O algoritmo recursivo do fluxo de queda/salvação percorre as dez partidas sem consultar `exactScores`. Cada jogo cria três ramos, com placares-base 1×0, 1×1 e 0×1. Ao chegar ao fim, calcula a tabela completa, identifica os quatro últimos e descarta o cenário se qualquer desejo for violado:

- todos os IDs de `wishes.down` têm de estar no Z-4;
- nenhum ID de `wishes.up` pode estar no Z-4.

Os cenários que passam são retidos em memória. O máximo antes do filtro é `3^10 = 59.049` folhas. A enumeração não usa probabilidades nem tenta estimar resultados reais. Como cada placar-base tem diferença de gols +1, 0 ou −1, saldo e gols pró/contra são considerados na tabela, mas o usuário não varia manualmente a margem de vitória nesse fluxo.

### 5.4 Laboratório independente de placares parciais

Ao preencher ao menos uma partida, “Gerar combinações restantes” percorre os dez jogos: placares completos são mantidos, e cada jogo sem placar fixo recebe os mesmos três placares-base usados no outro fluxo. A tabela projetada é calculada para cada combinação e o Z-4 é exibido no cartão. Esta saída não filtra resultados pelas escolhas de queda/salvação. Com uma ou mais partidas fixas, no máximo são 19.683 combinações (se apenas uma partida estiver fixa); a lista é apresentada em páginas de 30.

Editar um placar esconde a lista anteriormente gerada até um novo cálculo, para não apresentar projeção desatualizada. O botão de limpar placares só atua neste laboratório. O botão “Limpar escolhas” da ferramenta de queda/salvação não apaga esses placares.

### 5.5 Apresentação, ordenação e paginação

Cada cartão mostra os quatro rebaixados, os dez placares e o número de vitórias dos mandantes. A lista apresenta 60 cartões inicialmente; “Carregar mais cenários” acrescenta os próximos 60. A contagem total mostra os cenários válidos após aplicar os desejos.

Há três ordenações:

- **Mais dramáticos:** menor diferença de pontos entre o 16º e o 17º (o código maximiza `-cutoffGap`); empate é ordenado pelo código da combinação.
- **Mais vitórias dos mandantes:** maior quantidade de jogos com vitória da casa.
- **Mais empates:** maior quantidade de empates.

Ao trocar ordenação, a lista e o contador de página são reiniciados, mas o conjunto de cenários calculado não muda.

### 5.6 Destaque de jogos que mexem na zona

Um jogo é colorido como relevante quando pelo menos um dos clubes está em `relegationContenders`, montado com `teams.slice(11)`: posição inicial 12 em diante, que atualmente inclui Coritiba e todos abaixo dele. Os outros jogos ficam esmaecidos e recebem “não impacta Z-4”.

Esta regra é uma heurística visual baseada na classificação inicial; não é uma análise causal de cada jogo contra cada cenário. Na prática, partidas envolvendo um time fora da lista podem influenciar critérios de desempate por saldo/gols ou deslocamentos de tabela, e a classificação inicial pode não capturar todas as combinações. O rótulo deve ser tratado como explicação simplificada, um ponto importante para avaliação de bugs/UX.

### 5.7 Cenário ilustrativo Inter e Grêmio

É possível digitar manualmente Grêmio 2×0 Mirassol, Cruzeiro 0×1 Internacional e Santos 0×0 Botafogo no laboratório independente. Com os demais jogos livres, esse fluxo explora as três opções-base de cada um desses sete jogos e mostra as classificações projetadas. Esses placares não filtram nem alteram as combinações geradas pelos desejos de queda/salvação. Não há botão para preencher o exemplo automaticamente.

### 5.8 Estados sem resultado

Quando nenhuma combinação atende a todos os desejos, a interface informa que as escolhas não podem ocorrer juntas com os placares-base e deixa claro que o laboratório de placares exatos é independente. Para explorar um palpite detalhado, a pessoa pode usar a seção separada de placares parciais.

## 6. Projeções de palpites de IA

`AI_PICKS` contém três previsões (Copilot, ChatGPT e Claude). Cada objeto tem ID, nome, provedor, texto, cores, URL de logotipo e um dicionário de placares por chave de partida.

Ao selecionar um cartão, a aplicação parte da tabela após 37 jogos, aplica os dez placares do modelo e ordena a classificação pelos mesmos critérios da seção 4. Exibe a tabela projetada, os clubes nas posições 17–20 e a lista de placares. Essa funcionalidade é independente do estado de desejos, dos placares manuais e da lista de cenários.

O código espera uma chave de placar para cada partida. Se alguma estiver ausente, a tabela não recebe dados para aquela partida; na lista visual o fallback é 0×0. Essa diferença entre fallback de cálculo (nenhum jogo aplicado) e visualização (0×0) pode mascarar dado faltante. Os dados atuais têm os dez jogos para os três modelos.

Os palpites são placares determinísticos, não probabilidades. A anotação de “zebra” no cartão é visual e compara vencedor e pontos atuais dos times; não afeta a classificação. Há ainda possíveis diferenças de sigla nos CSVs: `CFC` foi normalizado para Coritiba (`COR`), enquanto `COR` em outro confronto do CSV representa Corinthians (`CTH`). Mudanças nos arquivos de origem devem preservar esse mapeamento.

## 7. Escudos e logotipos

### 7.1 Escudos dos clubes

No carregamento, `loadCrests()` procura URLs em `localStorage` com a chave `bolaDeCristalCrests2026`. Cache válido por 30 dias é usado diretamente. Sem cache válido, consulta a API `pageimages` da Wikipédia em português para os títulos `wiki` de todos os clubes. O nome do título é normalizado para associar a resposta ao ID. Se a consulta falhar ou não houver imagem, fica a inicial textual como fallback. Escudos exibidos nas imagens carregam sob demanda (`loading="lazy"`).

Falhas de rede, CORS, quota, renomeação de artigo, falta de miniatura ou bloqueio de `localStorage` não impedem os cálculos, mas podem deixar somente iniciais. O cache e as imagens são específicos do navegador; não são artefatos versionados do repositório.

### 7.2 Logos das IAs

Os logos são URLs externas Wikimedia Commons. Se a imagem falha, uma classe ativa um fallback com a inicial do nome. Essa dependência é visual e não deve afetar as contas.

## 8. Compartilhamento por URL

Depois de simular, a URL é atualizada com `history.replaceState` e os parâmetros:

| Parâmetro | Conteúdo |
| --- | --- |
| `cai` | IDs separados por vírgula para `wishes.down`. |
| `fica` | IDs separados por vírgula para `wishes.up`. |
| `placares` | Pares separados por vírgula no formato `HOME-AWAY:golsHome-golsAway`. |

O botão de compartilhar copia a URL atual pela Clipboard API; se o navegador negar, abre um prompt para copiar manualmente. Ao abrir uma URL, IDs desconhecidos são ignorados; placares só são aceitos para jogos existentes e dois inteiros entre 0 e 20. Se um time aparecer em `cai` e `fica`, prevalece `cai`, pois as seleções de `up` conflitantes são removidas na inicialização. O estado da URL restaura campos e escolhas, mas não executa nenhuma simulação automaticamente. A pessoa escolhe qual fluxo calcular.

A URL é atualizada ao calcular qualquer um dos fluxos ou ao clicar em “Compartilhar”. Assim, o compartilhamento captura o estado corrente de ambos os fluxos, mesmo que só um tenha sido calculado. Os botões de limpar não reescrevem a URL até o próximo cálculo ou compartilhamento.

## 9. Publicação e execução

O workflow `pages.yml` roda em `push` para `main` ou por execução manual. Concede `contents: read`, `actions: read`, `pages: write` e `id-token: write`. Faz checkout, configura Pages, envia a raiz do repositório como artifact `github-pages` e publica o artifact. O repositório precisa estar configurado em **Settings → Pages → Build and deployment → GitHub Actions**.

A aplicação não precisa de build step. A raiz publicada deve conter `index.html`, os arquivos JavaScript e `styles.css`. Um deploy depende de o job de upload criar corretamente o artifact esperado pelo job de publicação.

## 10. Segurança, compatibilidade e dependências

- O sistema não coleta dados nem envia escolhas ao servidor.
- Os dados e códigos são entregues como arquivos estáticos.
- Clipboard, `history.replaceState`, `URLSearchParams`, `fetch` e `localStorage` dependem do suporte do navegador; clipboard/localStorage têm tratamento de falhas, mas o compartilhamento pode cair no prompt.
- Imagens, fontes do Google e API da Wikipédia dependem de serviços de terceiros. Sem rede, a lógica principal continua disponível, com fontes/escudos substituídos por fallbacks quando aplicável.
- Os nomes interpolados em HTML passam por `esc`; IDs e classes de dados vêm das estruturas embutidas.
- Não há dependências npm ou compilação necessária.

## 11. Revisão do fluxo de experiência do usuário

### Fluxo recomendado

1. **Explorar a rodada:** a pessoa chega ao simulador de queda/salvação, entende que Remo e Chapecoense já estão fixos e marca os clubes que deseja ver no Z-4 ou fora dele.
2. **Revelar cenários:** clica em “Revelar os cenários”; os dez jogos são combinados e filtrados pelos desejos. A contagem 3¹⁰ deixa explícito o universo de resultados-base.
3. **Entender cartões:** vê os quatro rebaixados em cada cenário, os placares e a distinção visual de partidas consideradas próximas ao Z-4. A lista permite ordenar e carregar mais resultados.
4. **Testar palpites próprios:** em seção separada, informa placares exatos para partidas conhecidas e pede as combinações restantes. Cada cartão mostra o Z-4 projetado e os placares, sem aplicar os desejos do fluxo anterior.
5. **Comparar IAs:** escolhe Copilot, ChatGPT ou Claude em uma terceira experiência independente e vê a projeção determinística daquele conjunto de dez placares.
6. **Compartilhar:** copia um link que preserva escolhas de queda/salvação e placares parciais para outra pessoa abrir e calcular cada fluxo.

### Heurísticas e melhorias de usabilidade

- Manter títulos, textos de ajuda e botões de ação próprios para “cenários de queda/salvação” e “placares parciais”; os dois estados já não devem compartilhar o mesmo botão de cálculo ou botão de limpar.
- Explicar perto do contador que os jogos não fixados usam apenas 1×0, 1×1 e 0×1. É uma enumeração didática e finita; a pessoa não escolhe todas as margens de placar possíveis.
- Desabilitar a geração do laboratório enquanto nenhum placar completo estiver informado e explicar o motivo junto à ação. Um placar incompleto não restringe uma partida.
- Esconder projeções antigas quando os campos mudarem e exigir recálculo evita a impressão de que a lista acompanha entradas ao vivo.
- Rotular nos cartões quais jogos vieram dos palpites digitados e quais foram gerados como resultados-base.
- Testar a leitura da contagem e paginação em celular; 30 cenários por página e 10 placares por cartão são densos, então medir rolagem e legibilidade.
- O rótulo cinza “não impacta Z-4” é uma aproximação pela posição inicial. Para evitar promessa absoluta, preferir texto como “fora do recorte visual do Z-4” ou confirmar matematicamente a irrelevância daquele jogo no cenário.
- Fornecer estados visíveis após calcular zero cenários, antes de carregar, e após editar um placar. O primeiro é estado válido, não falha técnica.
- Dar nomes explícitos aos botões limpar: “Limpar escolhas” e “Limpar placares”, mantendo cada um restrito à própria seção.

## 12. Pontos de atenção para avaliação de bugs

Use esta lista como trilha de revisão, não como declaração de defeitos confirmados:

1. **Fidelidade dos dados:** confirmar valores após 37 rodadas, IDs, siglas normalizadas, partidas e placares dos três CSVs; mudanças da temporada não são buscadas automaticamente.
2. **Critérios oficiais:** validar se os critérios de desempate devem incluir confronto direto, saldo entre equipes empatadas, gols fora ou outros critérios. A base atual não os contém.
3. **Desempate final:** inspecionar `teams.indexOf(a)` sobre objetos clonados; o valor é `-1` para todas as equipes. Verificar explicitamente se a ordem de origem é o fallback desejado.
4. **Classificação com placares exatos:** comparar gols, vitórias e saldo para placares acima de 1; confirmar limites de 0–20 e cenários de empate no corte.
5. **Entradas parciais/inválidas:** avaliar se apagar um dos campos deve remover a fixação imediatamente (comportamento atual), e acessibilidade/feedback de validação dos campos numéricos.
6. **Separação dos fluxos:** confirmar que desejos alterados não afetam a saída de placares parciais e que placares alterados não mudam cenários de queda/salvação; limpar cada grupo separadamente.
7. **Enumeração:** confirmar quantidade máxima, filtro de desejos, ausência de duplicatas e responsividade com 59.049 cenários e com até 19.683 combinações no laboratório que exige ao menos um jogo fixo.
8. **Regra visual de impacto:** validar se `teams.slice(11)` é a definição correta de “jogo que pode mexer no Z-4”; o rótulo atual não recalcula impacto por cenário.
9. **Estado e URL:** testar parâmetros repetidos, malformados, conflito `cai`/`fica`, `REM`/`CHA` em `fica`, link aberto em caminho de Pages de projeto e restauração independente dos dois fluxos.
10. **Ordenação/paginação:** conferir que as três ordenações produzem ordem estável e que a carga incremental não duplica/omite cartões após nova simulação ou troca de ordenação.
11. **Palpites de IA:** conferir que cada modelo tem exatamente uma chave por jogo e placar inteiro não negativo; validar siglas do CSV e garantir que fallback 0×0 não esconda ausência de dados.
12. **Recursos externos:** testar escudos e logos sem rede, respostas sem miniaturas, cache expirado/corrompido, falha de `localStorage` e nomes de páginas alterados.
13. **Inicialização e deploy:** validar que a ordem dos scripts é mantida, todos os arquivos estão no artifact, o Pages está habilitado para GitHub Actions e o workflow falha claramente se um arquivo essencial faltar.
14. **Acessibilidade e mobile:** testar teclado, foco, leitores de tela, contraste dos resultados esmaecidos, telas estreitas e rolagem automática após simular/selecionar IA.

## 13. Glossário curto

- **Z-4:** quatro posições finais de rebaixamento, posições 17 a 20.
- **Placar-base:** representação simples de um desfecho livre (1×0, 1×1 ou 0×1); não representa um palpite probabilístico.
- **Placar fixo/exato:** placar digitado pelo usuário que restringe um jogo a um único resultado e atualiza as estatísticas com os gols digitados.
- **Cenário válido:** combinação que satisfaz todos os clubes marcados em “Quero ver cair” e “Quero ver escapar”.
- **Projeção de IA:** tabela resultante da aplicação de um conjunto fixo de dez placares de um CSV.
