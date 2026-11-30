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
| `league-engine.js` | Regras puras de validação, classificação, desempate conhecido e enumeração; usado no navegador e nos testes Node. |
| `app.js` | Estado da interface, cálculo da classificação, enumeração, projeção das IAs, compartilhamento e carregamento de escudos. |
| `tests/league-engine.test.js` | Regressões automatizadas de dados, regras de classificação, entradas e enumeração. |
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

A lista contém 20 clubes. A ordenação guarda o índice inicial de cada clube antes de copiar os dados e o usa como último critério explícito. Esse fallback é técnico e não substitui os critérios oficiais ausentes.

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

A ordem é relevante para a montagem dos códigos internos das combinações, dos cartões, dos campos de placar e das URLs compartilhadas. A validação exige que cada clube dispute exatamente uma partida na rodada; clubes repetidos ou ausentes geram erro na inicialização.

### 3.3 Fontes fornecidas

Os dados foram preparados a partir dos arquivos informados pelo solicitante: classificação após 37 jogos, partidas da rodada 38 e três planilhas de palpites. Os arquivos CSV locais não são necessários em runtime; os valores usados estão incorporados nos arquivos JavaScript. Portanto, atualizar os CSVs por si só não atualiza o site: os dados correspondentes em `data.js` ou `ai-palpites.js` também precisam ser revisados.

## 4. Regras comuns de classificação

As projeções e os cenários atualizam, por jogo, gols pró e contra. Vitória adiciona 3 pontos e 1 vitória ao ganhador; empate adiciona 1 ponto a cada clube; derrota não adiciona pontos nem vitórias. O saldo é recalculado após os dez jogos.

A ordenação implementada é:

1. Pontos, decrescente.
2. Vitórias, decrescente.
3. Saldo de gols, decrescente.
4. Gols pró, decrescente.
5. Ordem original da tabela, armazenada explicitamente antes da cópia dos clubes.

O Z-4 é formado pelas posições 17 a 20, isto é, `table.slice(16)`. Confronto direto, gols fora, cartões e outros critérios oficiais não entram no modelo. O código não consulta serviços externos para desempatar. A posição original é o último desempate técnico e todo empate nos quatro critérios disponíveis exatamente entre 16º e 17º é marcado como provisório. Se esse empate puder alterar uma escolha de queda/salvação, o cenário também aparece como condicional.

## 5. Simulador de cenários de rebaixamento

### 5.1 Estado inicial e seleções

- `wishes.down`: clubes que a pessoa deseja ver entre os quatro últimos. Começa com Remo (`REM`) e Chapecoense (`CHA`).
- `wishes.up`: clubes que a pessoa deseja ver fora do Z-4. Começa vazio.
- `fixedDown`: conjunto contendo `REM` e `CHA`; eles não podem ser removidos de `down` nem escolhidos em `up`.
- `exactScores`: placares exatos preenchidos no fluxo independente de placares parciais, indexados pela chave `MANDANTE-VISITANTE`.

Ao selecionar um clube num dos quadros, ele é removido do quadro oposto. Clicar novamente no mesmo quadro remove a seleção, exceto os dois clubes fixos. O botão “Limpar” do quadro de queda remove seleções livres e restaura os dois clubes fixos. “Limpar” do quadro de escape esvazia somente esse grupo. “Limpar escolhas” restaura somente os desejos do fluxo de queda/salvação (dois rebaixados fixos, nenhum clube salvo); os placares parciais permanecem intactos.

### 5.2 Placares exatos

O painel independente permite informar placares para qualquer jogo. Cada lado aceita inteiro de 0 a 20. Um par totalmente vazio deixa o jogo livre; dois inteiros válidos fixam o placar; um par parcial ou inválido marca a linha, mostra erro e bloqueia a geração até completar ou limpar os campos. O estado dos outros jogos permanece independente.

O botão “Limpar placares” remove todos os placares travados sem alterar os desejos dos quadros. Os jogos livres recebem um dos três placares-base: 1×0 (mandante), 1×1 (empate) ou 0×1 (visitante). Os valores exatos são usados integralmente para pontos, vitórias, saldo e gols pró. A interface exige ao menos um placar completo antes de gerar resultados, evitando listar 59.049 combinações sem uma previsão parcial que inicie o desafio.

### 5.3 Algoritmo de enumeração e filtro

O algoritmo recursivo do fluxo de queda/salvação percorre as dez partidas sem consultar `exactScores`. Cada jogo cria três ramos, com placares-base 1×0, 1×1 e 0×1. Ao chegar ao fim, calcula a tabela completa, identifica os quatro últimos e descarta o cenário se qualquer desejo for violado:

- todos os IDs de `wishes.down` têm de estar no Z-4;
- nenhum ID de `wishes.up` pode estar no Z-4.

Os cenários que passam são retidos em memória em forma compacta (placares, quarteto do Z-4 e métricas de ordenação; tabelas completas são recalculadas quando solicitadas). O máximo antes do filtro é `3^10 = 59.049` folhas. A enumeração não usa probabilidades nem tenta estimar resultados reais. Como cada placar-base tem diferença de gols +1, 0 ou −1, saldo e gols pró/contra são considerados na tabela, mas o usuário não varia manualmente a margem de vitória nesse fluxo.

Se as escolhas falharem somente porque dois clubes empatam entre 16º e 17º em todos os critérios disponíveis, o cenário é mantido como provisório e marcado como dependente de desempate ausente. O cartão apresenta o Z-4 condicionado ao desempate favorável às escolhas; a classificação completa continua usando a ordem inicial como fallback técnico, explicitado junto à tabela. Os demais cenários que não satisfazem os desejos são descartados. O resumo informa quantos cenários são ambíguos.

### 5.4 Laboratório independente de placares parciais

Ao preencher ao menos uma partida completa e sem pares incompletos, “Gerar combinações restantes” percorre os dez jogos: placares completos são mantidos, e cada jogo livre recebe os mesmos três placares-base usados no outro fluxo. A tabela projetada é calculada para cada combinação; o cartão mostra Z-4 e placares e permite expandir a classificação completa. Esta saída não filtra resultados pelas escolhas de queda/salvação. Com uma partida fixa, no máximo são 19.683 combinações; a lista é apresentada em páginas de 30.

Editar um placar esconde a lista anteriormente gerada até um novo cálculo, para não apresentar projeção desatualizada. O botão de limpar placares só atua neste laboratório. O botão “Limpar escolhas” da ferramenta de queda/salvação não apaga esses placares.

### 5.5 Apresentação, ordenação e paginação

Cada cartão mostra os quatro rebaixados, os dez placares e o número de vitórias dos mandantes. A lista apresenta 60 cartões inicialmente; “Carregar mais cenários” acrescenta os próximos 60. A contagem total mostra os cenários válidos após aplicar os desejos.

Há três ordenações:

- **Mais dramáticos:** menor diferença de pontos entre o 16º e o 17º (o código maximiza `-cutoffGap`); empate é ordenado pelo código da combinação.
- **Mais vitórias dos mandantes:** maior quantidade de jogos com vitória da casa.
- **Mais empates:** maior quantidade de empates.

Ao trocar ordenação, a lista e o contador de página são reiniciados, mas o conjunto de cenários calculado não muda.

### 5.6 Destaque de jogos que mexem na zona

Para cada cartão e cada partida, o renderizador substitui aquele resultado pelos outros dois placares-base, recalcula a tabela e compara os quatro IDs rebaixados. A partida recebe destaque se alguma alternativa trocar o conjunto do Z-4. Caso contrário, fica cinza com a indicação de que a troca não muda os quatro últimos **neste modelo**. A comparação usa a ordem inicial como fallback quando há empate no corte, mesmo em cartões que mostram um Z-4 condicionado aos desejos; ela não cobre placares fora da base nem desempates oficiais ausentes.

### 5.7 Cenário ilustrativo Inter e Grêmio

É possível digitar manualmente Grêmio 2×0 Mirassol, Cruzeiro 0×1 Internacional e Santos 0×0 Botafogo no laboratório independente. Com os demais jogos livres, esse fluxo explora as três opções-base de cada um desses sete jogos e mostra as classificações projetadas. Esses placares não filtram nem alteram as combinações geradas pelos desejos de queda/salvação. Não há botão para preencher o exemplo automaticamente.

### 5.8 Estados sem resultado

Quando nenhuma combinação atende a todos os desejos, a interface informa que não há cenário com os placares-base e esclarece que isso não significa impossibilidade com todos os placares reais. O laboratório de placares exatos é independente.

## 6. Projeções de palpites de IA

`AI_PICKS` contém três previsões (Copilot, ChatGPT e Claude). Cada objeto tem ID, nome, provedor, texto, cores, URL de logotipo e um dicionário de placares por chave de partida.

Ao selecionar um cartão, a aplicação parte da tabela após 37 jogos, aplica os dez placares do modelo e ordena a classificação pelos mesmos critérios da seção 4. Exibe a tabela projetada, os clubes nas posições 17–20 e a lista de placares. Essa funcionalidade é independente do estado de desejos, dos placares manuais e da lista de cenários.

Cada conjunto é validado antes de habilitar a projeção e precisa trazer placar inteiro de 0 a 20 para cada uma das dez partidas. Se faltar dado, a projeção de IA inteira é desabilitada e a interface mostra o erro; não há fallback visual 0×0.

Os palpites são placares determinísticos, não probabilidades. O nome do CSV de origem aparece na projeção; os arquivos foram fornecidos pelo usuário e não há chamada aos modelos em tempo real. A anotação de “zebra” no cartão é visual e compara vencedor e pontos atuais dos times; não afeta a classificação. Há ainda possíveis diferenças de sigla nos CSVs: `CFC` foi normalizado para Coritiba (`COR`), enquanto `COR` em outro confronto do CSV representa Corinthians (`CTH`). Mudanças nos arquivos de origem devem preservar esse mapeamento.

## 7. Escudos e logotipos

### 7.1 Escudos dos clubes

No carregamento, `loadCrests()` procura URLs em `localStorage` com a chave `bolaDeCristalCrests2026`. Cache válido por 30 dias é usado diretamente. Sem cache válido, consulta a API `pageimages` da Wikipédia em português para os títulos `wiki` de todos os clubes. O nome do título é normalizado para associar a resposta ao ID. Se a consulta falhar ou não houver imagem, fica a inicial textual como fallback. Escudos exibidos nas imagens carregam sob demanda (`loading="lazy"`). Quando outras seções criam elementos de clube depois do carregamento, as URLs já conhecidas são reaplicadas a esses elementos.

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

Os botões de compartilhar copiam a URL atual pela Clipboard API; se o navegador negar, abre um prompt para copiar manualmente. Como todos os botões compartilham os dois fluxos, um placar incompleto ou inválido impede o compartilhamento e recebe um aviso até ser corrigido ou limpo. Ao abrir uma URL, IDs desconhecidos são ignorados com aviso; placares só são aceitos se o valor bruto tiver a sintaxe completa `golsHome-golsAway`, corresponder a um jogo existente e contiver inteiros de 0 a 20. Valores inválidos e parâmetros repetidos geram um aviso sem aplicar um zero implícito. Se um time aparecer em `cai` e `fica`, prevalece `cai` e a pessoa recebe aviso. O estado da URL restaura campos e escolhas, mas não executa nenhuma simulação automaticamente. A pessoa escolhe qual fluxo calcular.

A URL é atualizada ao calcular qualquer um dos fluxos ou ao clicar em “Compartilhar”. Assim, o compartilhamento captura o estado corrente de ambos os fluxos, mesmo que só um tenha sido calculado. Os botões de limpar não reescrevem a URL até o próximo cálculo ou compartilhamento.

## 9. Publicação e execução

O workflow `pages.yml` roda em `push` para `main` ou por execução manual. Concede `contents: read`, `actions: read`, `pages: write` e `id-token: write`. Faz checkout, valida sintaxe, executa testes de regras e dados, configura Pages, envia a raiz do repositório como artifact `github-pages` e publica o artifact. Um erro na validação ou nos testes interrompe a publicação. O repositório precisa estar configurado em **Settings → Pages → Build and deployment → GitHub Actions**.

A aplicação não precisa de build step. A raiz publicada deve conter `index.html`, os arquivos JavaScript e `styles.css`. Um deploy depende de o job de upload criar corretamente o artifact esperado pelo job de publicação.

## 10. Segurança, compatibilidade e dependências

- O sistema não coleta dados nem envia escolhas ao servidor.
- Os dados e códigos são entregues como arquivos estáticos.
- Clipboard, `history.replaceState`, `URLSearchParams`, `fetch` e `localStorage` dependem do suporte do navegador; clipboard/localStorage têm tratamento de falhas, mas o compartilhamento pode cair no prompt.
- Imagens, fontes do Google e API da Wikipédia dependem de serviços de terceiros. Sem rede, a lógica principal continua disponível, com fontes/escudos substituídos por fallbacks quando aplicável.
- Os nomes interpolados em HTML passam por `esc`; IDs e classes de dados vêm das estruturas embutidas.
- Não há dependências npm ou compilação necessária.
- A classificação e os jogos são estáticos; a interface mostra os nomes dos CSVs fornecidos e avisa que a data de extração não está registrada nem há atualização automática.
- Os palpites das IAs também são estáticos; a interface mostra o arquivo de origem de cada conjunto.

## 11. Revisão do fluxo de experiência do usuário

### Fluxo recomendado

1. **Explorar a rodada:** a pessoa chega ao simulador de queda/salvação, entende que Remo e Chapecoense já estão fixos e marca os clubes que deseja ver no Z-4 ou fora dele.
2. **Revelar cenários:** clica em “Revelar os cenários”; os dez jogos são combinados e filtrados pelos desejos. A contagem 3¹⁰ deixa explícito o universo de resultados-base.
3. **Entender cartões:** vê os quatro rebaixados em cada cenário, os placares e a distinção visual de partidas consideradas próximas ao Z-4. A lista permite ordenar e carregar mais resultados.
4. **Testar palpites próprios:** em seção separada, informa placares exatos para partidas conhecidas e pede as combinações restantes. Cada cartão mostra o Z-4 projetado e os placares; a classificação completa fica disponível sob demanda, sem aplicar os desejos do fluxo anterior.
5. **Comparar IAs:** escolhe Copilot, ChatGPT ou Claude em uma terceira experiência independente e vê a projeção determinística daquele conjunto de dez placares.
6. **Compartilhar:** copia um link que preserva escolhas de queda/salvação e placares parciais para outra pessoa abrir e calcular cada fluxo.

### Heurísticas e melhorias de usabilidade

- Manter títulos, textos de ajuda e botões de ação próprios para “cenários de queda/salvação” e “placares parciais”; os dois estados já não devem compartilhar o mesmo botão de cálculo ou botão de limpar.
- Explicar perto do contador que os jogos não fixados usam apenas 1×0, 1×1 e 0×1. É uma enumeração didática e finita; a pessoa não escolhe todas as margens de placar possíveis.
- Desabilitar a geração do laboratório enquanto nenhum placar completo estiver informado e explicar o motivo junto à ação. Um placar incompleto agora bloqueia o cálculo, destaca a linha e permite completar ou limpar o par.
- Esconder projeções antigas quando os campos mudarem e exigir recálculo evita a impressão de que a lista acompanha entradas ao vivo; esse comportamento está implementado nos dois fluxos.
- Rotular nos cartões quais jogos vieram dos palpites digitados e quais foram gerados como resultados-base.
- Testar a leitura da contagem e paginação em celular; 30 cenários por página e 10 placares por cartão são densos, então medir rolagem e legibilidade.
- O destaque dos jogos agora compara as alternativas do placar-base e troca a legenda para expressar mudança do conjunto do Z-4 dentro do modelo. A conclusão não cobre placares reais fora do universo enumerado.
- Fornecer estados visíveis após calcular zero cenários, antes de carregar e após editar um placar. O estado vazio é válido, não falha técnica.
- Dar nomes explícitos aos botões limpar: “Limpar escolhas” e “Limpar placares”, mantendo cada um restrito à própria seção.

## 12. Pontos que ainda exigem decisão ou validação externa

Os defeitos de interface e parsing registrados na avaliação foram corrigidos nesta versão; estes itens permanecem como questões de domínio/ambiente:

1. **Fidelidade dos dados:** confirmar valores após 37 rodadas, IDs, siglas normalizadas, partidas e placares dos três CSVs; mudanças da temporada não são buscadas automaticamente.
2. **Critérios oficiais:** validar se os critérios de desempate devem incluir confronto direto, saldo entre equipes empatadas, gols fora ou outros critérios. A base atual não os contém.
3. **Desempate oficial:** obter o regulamento e os dados necessários para critérios além de pontos, vitórias, saldo e gols pró; até lá, tratar posições empatadas como provisórias.
4. **Dados da temporada:** conferir classificação, partidas, data/horário e condição matemática de Remo e Chapecoense em fontes oficiais antes de cada atualização. O código apenas identifica os CSVs fornecidos e informa que a data de extração não está registrada.
5. **Universo de placares:** placares livres usam três opções-base. Não abrangem todas as margens reais; qualquer expansão exige definir limite e avaliar volume de combinações.
6. **Regra visual de impacto:** o cálculo compara alternativas entre os três placares-base e a alteração dos quatro IDs rebaixados; não modela placares fora desse universo nem desempates oficiais.
7. **Compartilhamento:** o link preserva ambos os grupos de entrada, mas a pessoa que o recebe precisa pedir o cálculo; a IA escolhida não é preservada.
8. **Enumeração e aparelhos:** testes de regras cobrem contagem e um placar fixo; ainda é preciso medir memória e responsividade em celulares mais lentos com listas grandes.
9. **Acessibilidade e navegadores:** estilos de foco, avisos dinâmicos, foco após cálculo e movimento reduzido foram adicionados, mas teclado/leitor de tela, contraste em dispositivos e transbordamento ainda precisam de validação manual em ambientes reais.
10. **Recursos externos:** testar escudos/logos sem rede, cache expirado/corrompido, bloqueio de `localStorage`, fontes remotas e funcionamento offline.
11. **Deploy:** o workflow agora executa sintaxe e regressões antes de publicar; confirmar a conclusão de um deploy real após a mudança.

## 13. Glossário curto

- **Z-4:** quatro posições finais de rebaixamento, posições 17 a 20.
- **Placar-base:** representação simples de um desfecho livre (1×0, 1×1 ou 0×1); não representa um palpite probabilístico.
- **Placar fixo/exato:** placar digitado pelo usuário que restringe um jogo a um único resultado e atualiza as estatísticas com os gols digitados.
- **Cenário compatível:** combinação que satisfaz as escolhas no fallback conhecido ou fica condicional a um empate no corte indicado pela interface.
- **Projeção de IA:** tabela resultante da aplicação de um conjunto fixo de dez placares de um CSV.
