# Documentação técnica e funcional — Bola de Cristal

**Finalidade:** apoiar avaliação técnica e investigação de defeitos. Este documento descreve o comportamento implementado; não certifica que os dados ou regras reproduzem todos os critérios oficiais da competição.

**Requisito de produto a observar:** a ferramenta “Já tem placares exatos na cabeça?” deve ser independente dos desejos “Quero ver cair” e “Quero ver escapar”. No código descrito abaixo, os placares exatos atualmente restringem a enumeração dos cenários desses desejos. Essa ligação é uma divergência conhecida em relação ao requisito informado pelo solicitante e deve ser considerada um defeito funcional a corrigir. O resultado que a ferramenta de placares deve apresentar de forma independente ainda precisa ser definido.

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
- `exactScores`: placares exatos preenchidos manualmente, indexados pela chave `MANDANTE-VISITANTE`.

Ao selecionar um clube num dos quadros, ele é removido do quadro oposto. Clicar novamente no mesmo quadro remove a seleção, exceto os dois clubes fixos. O botão “Limpar” do quadro de queda remove seleções livres e restaura os dois clubes fixos. “Limpar” do quadro de escape esvazia somente esse grupo. “Limpar escolhas” restaura o estado inicial (dois rebaixados fixos, nenhum clube salvo e nenhum placar travado).

### 5.2 Placares exatos

O painel permite informar placares para qualquer jogo. Cada lado aceita inteiro de 0 a 20. Um placar só é fixado quando os dois campos estão preenchidos e passam pela validação nativa do navegador. Campo vazio ou inválido remove aquela partida de `exactScores`; enquanto incompleto, ela volta a ser tratada como livre na enumeração.

O botão “Limpar placares fixos” remove todos os placares travados sem alterar os desejos dos quadros. Os jogos livres recebem um dos três placares-base: 1×0 (mandante), 1×1 (empate) ou 0×1 (visitante). Os valores exatos são usados integralmente para pontos, vitórias, saldo e gols pró.

### 5.3 Algoritmo de enumeração e filtro

O algoritmo recursivo percorre as dez partidas. Para cada jogo fixado, segue um único ramo; para cada jogo livre, cria três ramos. Ao chegar ao fim, calcula a tabela completa, identifica os quatro últimos e descarta o cenário se qualquer desejo for violado:

- todos os IDs de `wishes.down` têm de estar no Z-4;
- nenhum ID de `wishes.up` pode estar no Z-4.

Os cenários que passam são retidos em memória. Com `m` partidas fixas, o máximo teórico antes do filtro é `3^(10-m)`. Sem placares fixos, são 59.049 folhas. A enumeração não usa probabilidades nem tenta estimar resultados reais.

### 5.4 Apresentação, ordenação e paginação

Cada cartão mostra os quatro rebaixados, os dez placares e o número de vitórias dos mandantes. A lista apresenta 60 cartões inicialmente; “Carregar mais cenários” acrescenta os próximos 60. A contagem total mostra os cenários válidos após aplicar os desejos.

Há três ordenações:

- **Mais dramáticos:** menor diferença de pontos entre o 16º e o 17º (o código maximiza `-cutoffGap`); empate é ordenado pelo código da combinação.
- **Mais vitórias dos mandantes:** maior quantidade de jogos com vitória da casa.
- **Mais empates:** maior quantidade de empates.

Ao trocar ordenação, a lista e o contador de página são reiniciados, mas o conjunto de cenários calculado não muda.

### 5.5 Destaque de jogos que mexem na zona

Um jogo é colorido como relevante quando pelo menos um dos clubes está em `relegationContenders`, montado com `teams.slice(11)`: posição inicial 12 em diante, que atualmente inclui Coritiba e todos abaixo dele. Os outros jogos ficam esmaecidos e recebem “não impacta Z-4”.

Esta regra é uma heurística visual baseada na classificação inicial; não é uma análise causal de cada jogo contra cada cenário. Na prática, partidas envolvendo um time fora da lista podem influenciar critérios de desempate por saldo/gols ou deslocamentos de tabela, e a classificação inicial pode não capturar todas as combinações. O rótulo deve ser tratado como explicação simplificada, um ponto importante para avaliação de bugs/UX.

### 5.6 Cenário ilustrativo Inter e Grêmio

É possível digitar manualmente Grêmio 2×0 Mirassol, Cruzeiro 0×1 Internacional e Santos 0×0 Botafogo. Com os demais jogos livres, o algoritmo explora as três opções-base de cada um desses sete jogos. O cenário ilustra como placares exatos podem alterar saldo/gols pró e permitir que Inter e Grêmio escapem. Não há mais botão para preencher esse exemplo automaticamente.

### 5.7 Estados sem resultado

Quando nenhuma combinação atende a todos os desejos, a interface informa que as escolhas não podem ocorrer juntas com a tabela atual e mostra a mensagem de que não há cenário com os placares-base. Ela sugere fixar placares exatos, pois placares-base simplificados podem não reproduzir vantagens de saldo. A sugestão não prova que a combinação desejada passe a ser possível: deve-se preencher resultados plausíveis e recalcular.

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

O botão de compartilhar copia a URL atual pela Clipboard API; se o navegador negar, abre um prompt para copiar manualmente. Ao abrir uma URL, IDs desconhecidos são ignorados; placares só são aceitos para jogos existentes e dois inteiros entre 0 e 20. Se um time aparecer em `cai` e `fica`, prevalece `cai`, pois as seleções de `up` conflitantes são removidas na inicialização. O estado da URL restaura os campos e escolhas, mas não executa a simulação automaticamente. O usuário precisa clicar em “Revelar os cenários”.

A URL é atualizada na simulação, não a cada interação. Portanto, clicar em “Compartilhar” antes de simular pode copiar estado anterior ou a URL inicial; isso é um ponto a revisar. Limpar escolhas também não atualiza imediatamente a URL.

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

## 11. Pontos de atenção para avaliação de bugs

Use esta lista como trilha de revisão, não como declaração de defeitos confirmados:

1. **Fidelidade dos dados:** confirmar valores após 37 rodadas, IDs, siglas normalizadas, partidas e placares dos três CSVs; mudanças da temporada não são buscadas automaticamente.
2. **Critérios oficiais:** validar se os critérios de desempate devem incluir confronto direto, saldo entre equipes empatadas, gols fora ou outros critérios. A base atual não os contém.
3. **Desempate final:** inspecionar `teams.indexOf(a)` sobre objetos clonados; o valor é `-1` para todas as equipes. Verificar explicitamente se a ordem de origem é o fallback desejado.
4. **Classificação com placares exatos:** comparar gols, vitórias e saldo para placares acima de 1; confirmar limites de 0–20 e cenários de empate no corte.
5. **Entradas parciais/inválidas:** avaliar se apagar um dos campos deve remover a fixação imediatamente (comportamento atual), e acessibilidade/feedback de validação dos campos numéricos.
6. **Separação de funcionalidades (divergência confirmada):** placares exatos hoje alteram as combinações que atendem aos desejos de queda/salvação e são compartilhados nos mesmos parâmetros. O requisito é que os dois fluxos sejam independentes. Definir e implementar uma saída própria para placares exatos; validar que alterar esses campos não mude a lista de cenários de queda/salvação, e vice-versa.
7. **Enumeração:** confirmar quantidade máxima, filtro de desejos, ausência de duplicatas e responsividade com 59.049 combinações e listas grandes. Todas as folhas válidas são mantidas em memória.
8. **Regra visual de impacto:** validar se `teams.slice(11)` é a definição correta de “jogo que pode mexer no Z-4”; o rótulo atual não recalcula impacto por cenário.
9. **Estado e URL:** testar parâmetros repetidos, malformados, conflito `cai`/`fica`, `REM`/`CHA` em `fica`, link aberto em caminho de Pages de projeto, atualização ao limpar e compartilhar antes de simular. O parâmetro `placares` está atualmente acoplado aos desejos e precisará ser revisado ao separar os fluxos.
10. **Ordenação/paginação:** conferir que as três ordenações produzem ordem estável e que a carga incremental não duplica/omite cartões após nova simulação ou troca de ordenação.
11. **Palpites de IA:** conferir que cada modelo tem exatamente uma chave por jogo e placar inteiro não negativo; validar siglas do CSV e garantir que fallback 0×0 não esconda ausência de dados.
12. **Recursos externos:** testar escudos e logos sem rede, respostas sem miniaturas, cache expirado/corrompido, falha de `localStorage` e nomes de páginas alterados.
13. **Inicialização e deploy:** validar que a ordem dos scripts é mantida, todos os arquivos estão no artifact, o Pages está habilitado para GitHub Actions e o workflow falha claramente se um arquivo essencial faltar.
14. **Acessibilidade e mobile:** testar teclado, foco, leitores de tela, contraste dos resultados esmaecidos, telas estreitas e rolagem automática após simular/selecionar IA.

## 12. Glossário curto

- **Z-4:** quatro posições finais de rebaixamento, posições 17 a 20.
- **Placar-base:** representação simples de um desfecho livre (1×0, 1×1 ou 0×1); não representa um palpite probabilístico.
- **Placar fixo/exato:** placar digitado pelo usuário que restringe um jogo a um único resultado e atualiza as estatísticas com os gols digitados.
- **Cenário válido:** combinação que satisfaz todos os clubes marcados em “Quero ver cair” e “Quero ver escapar”.
- **Projeção de IA:** tabela resultante da aplicação de um conjunto fixo de dez placares de um CSV.
