# Avaliação de arquitetura, produto e experiência — Bola de Cristal

**Data:** 30/11/2026  
**Escopo:** arquivos da aplicação, documentação e workflow presentes no diretório; jornadas de escolhas, placares exatos, projeções de IA e compartilhamento.  
**Natureza:** diagnóstico de uma versão local em desenvolvimento, não certificação de dados oficiais, acessibilidade, segurança ou produção.

## 1. Resumo executivo

O produto tem uma proposta clara de entretenimento, identidade visual consistente e implantação simples. A separação entre desejos de rebaixamento e placares exatos é explicitada na interface. A aplicação calcula combinações localmente e não exige conta ou backend próprio.

O principal risco é de **confiança no resultado**: uma nova simulação pode mostrar cartões de uma simulação anterior, inclusive quando a contagem atual é zero. Além disso, empates no limite do Z-4 são resolvidos por uma aproximação que pode não corresponder aos critérios oficiais; a base disponível não permite resolver esses casos. A experiência de placares também permite que um campo parcialmente preenchido seja tratado como jogo livre sem aviso específico.

**Recomendação:** antes de divulgar amplamente, corrigir os resultados antigos, explicitar a incerteza dos desempates e validar a origem e a atualização dos dados. Em seguida, melhorar validação, testes automatizados, desempenho e acessibilidade.

### Prioridades

| Prioridade | Significado |
| --- | --- |
| P0 | Pode induzir diretamente a uma conclusão errada na jornada principal; tratar antes de divulgação. |
| P1 | Compromete confiança, uso de uma funcionalidade importante ou manutenção; tratar em seguida. |
| P2 | Melhoria relevante de clareza, inclusão ou eficiência; planejar e validar. |

As prioridades refletem impacto de produto, não medição de incidentes ou frequência de uso.

## 2. Escopo e método

- Leitura integral de [README](README.md), [documentação técnica](DOCUMENTACAO_TECNICA.md), [HTML](index.html), [cálculos e interface](app.js), [dados](data.js), [palpites](ai-palpites.js), [estilos](styles.css) e [workflow de publicação](.github/workflows/pages.yml).
- Verificação sintática dos três arquivos JavaScript com `node --check`.
- Exercícios locais no navegador: duas simulações sucessivas, transição para zero cenários, placar incompleto, URL malformada, seleção de IA e verificação pontual de layout estreito e escudos.
- Enumeração independente dos 59.049 resultados-base para verificar empates nos quatro critérios disponíveis entre 16º e 17º e o efeito de variar Palmeiras × Coritiba.
- Não foram feitos testes com usuários, leitores de tela, dispositivos reais, navegadores diversos, deploy real, carga em aparelhos lentos ou auditoria completa de segurança. Os CSVs originais, fontes oficiais e histórico dos palpites de IA não estavam disponíveis no diretório; seus valores não foram certificados.

**Limite temporal:** houve alterações nos arquivos da aplicação durante a avaliação. Os achados abaixo correspondem à versão observada e devem ser reproduzidos antes de sua correção; a evolução paralela pode alterar resultados.

## 3. Mapa do produto e arquitetura atual

| Jornada | Funcionamento e valor | Observação |
| --- | --- | --- |
| Escolher quem cai ou fica | Filtra combinações dos dez jogos; Remo e Chapecoense começam fixos no Z-4. | Usa três placares-base por partida, não todos os placares possíveis. |
| Informar placares | Fixa resultados completos e combina os jogos restantes. | Fluxo independente dos desejos; apresenta Z-4 e jogos, não a tabela completa por cenário. |
| Comparar IAs | Aplica três conjuntos estáticos de palpites e mostra tabela e jogos. | Não há chamada a modelo de IA em tempo real nem proveniência auditável dos palpites no diretório. |
| Compartilhar | Serializa escolhas e placares na URL; a pessoa que recebe deve calcular novamente. | Não compartilha uma captura da tabela final nem o modelo de IA escolhido. |

Arquitetura: página estática → dados JavaScript embutidos → lógica e renderização no navegador → GitHub Pages. Escudos, logotipos e fontes dependem de terceiros; há fallback visual para imagens. O estado vive na memória, na URL e em cache de escudos no navegador. Não há servidor de aplicação ou banco próprio.

**Pontos positivos:** baixo custo operacional; experiência sem cadastro; cálculo local; regras-base descritas; HTML com idioma, rótulos de campos, botões e `aria-pressed`; separação dos fluxos; documentação técnica já registra limitações e pontos para investigação.

## 4. Defeitos confirmados

### B1 — Resultados anteriores permanecem após novo cálculo — P0

- **Evidência:** [app.js](app.js#L77) reinicia o contador `shown`, mas não limpa `#scenarioList` antes de `render()`, que acrescenta cartões.
- **Reprodução:** abrir a página; clicar duas vezes em **Revelar os cenários**. No teste, havia 60 cartões após o primeiro cálculo e 120 após o segundo, mas o indicador continuava “Exibindo 60 de 59.049”. Depois, marcar Flamengo para cair e calcular: a página mostrava “0” e a mensagem de nenhum cenário, mas os 120 cartões anteriores permaneciam visíveis.
- **Impacto:** resultados incompatíveis com as escolhas atuais parecem válidos; a contagem e a lista se contradizem.
- **Recomendação:** substituir a lista ao iniciar cada cálculo; testar novo cálculo com resultados diferentes e com zero resultados, inclusive após paginação e mudança de ordenação.
- **Aceite:** apenas cartões do cálculo atual são exibidos; a quantidade exibida coincide com o indicador; zero resultados implica lista vazia.

### B2 — Placar incompleto é ignorado sem alerta específico — P1

- **Evidência:** [app.js](app.js#L24) remove uma partida do conjunto fixo se um dos lados estiver vazio ou inválido; [app.js](app.js#L87) combina jogos não fixados.
- **Reprodução:** preencher os nove outros jogos com 0×0; digitar apenas “2” para Santos, deixando o campo do Botafogo vazio; gerar combinações. O teste exibiu três resultados para esse jogo, incluindo Santos 1×0 Botafogo, apesar do “2” visível no formulário.
- **Impacto:** a pessoa pode acreditar que seu número foi considerado, sobretudo quando outros jogos completos habilitam o botão.
- **Recomendação:** sinalizar o par incompleto ou inválido junto aos campos e impedir a geração até corrigi-lo ou apagá-lo explicitamente. Comunicar os limites de 0 a 20.
- **Aceite:** nenhum valor visível é ignorado sem aviso; entradas completas válidas continuam funcionando e limpar o par o torna livre.

### B3 — URL incompleta pode virar placar válido diferente do informado — P1

- **Evidência:** [app.js](app.js#L99) converte componentes de placar com `Number`, para o qual uma string vazia vira zero.
- **Reprodução:** abrir `?placares=SAN-BOT%3A1-`. No teste, Santos × Botafogo foi restaurado como 1×0 e contado como jogo fixo.
- **Impacto:** links truncados ou malformados podem produzir projeção incorreta sem comunicação à pessoa.
- **Recomendação:** validar a sintaxe completa antes da conversão, rejeitar valores vazios e informar que parâmetros inválidos não foram aplicados.
- **Aceite:** `1-` e `-1` não são interpretados como placares válidos; links gerados pela aplicação continuam restaurando corretamente.

### B4 — Escudos não aparecem em elementos de IA criados após o carregamento — P2

- **Evidência:** [app.js](app.js#L28) aplica escudos aos elementos existentes; [app.js](app.js#L46) cria a tabela e os jogos de IA posteriormente sem reaplicar as URLs já carregadas.
- **Reprodução:** com uma URL de escudo de Flamengo válida no cache, carregar a página e selecionar Claude. O escudo no seletor inicial continha uma imagem; o escudo do Flamengo na tabela recém-criada não continha.
- **Impacto:** se os escudos carregarem antes da seleção, a área de IA usa iniciais mesmo com imagens disponíveis; se a resposta da rede chegar depois, o defeito pode não aparecer.
- **Recomendação:** aplicar o cache aos novos elementos após cada renderização, mantendo o fallback para falha de imagem.
- **Aceite:** as áreas criadas antes e depois do carregamento exibem os escudos disponíveis, inclusive após trocar de IA.

### B5 — Recorte visual marca jogo sem influência no Z-4 como relevante — P2

- **Evidência:** [app.js](app.js#L13) usa `teams.slice(11)` como aproximação fixa; a legenda em [index.html](index.html#L37) diz “Jogo que pode mexer no Z-4”.
- **Verificação:** para os dados atuais e os placares-base, foram comparados os três resultados de Palmeiras × Coritiba mantendo os outros nove jogos iguais, em todas as 19.683 combinações restantes. Nenhuma comparação alterou o conjunto dos quatro rebaixados. Mesmo assim, o jogo é destacado como relevante por incluir Coritiba.
- **Impacto:** o destaque sugere uma relação causal inexistente neste universo de resultados.
- **Recomendação:** calcular influência efetiva com definição clara, ou mudar a legenda para indicar que se trata apenas de um recorte heurístico, sem afirmar impacto.
- **Aceite:** o texto não promete causalidade que a regra não verifica; se houver cálculo de influência, cobrir casos positivos e negativos.

## 5. Riscos de domínio e confiança

### R1 — Desempate indisponível afeta o corte — P0 para comunicação

As regras implementadas usam pontos, vitórias, saldo e gols pró; em empate completo preservam, na prática, a ordem inicial. Confronto direto e demais dados necessários não estão na base. O comparador usa `teams.indexOf` em cópias, retornando `-1`; a manutenção da ordem ocorre pela estabilidade da ordenação, não por uma comparação explícita ([app.js](app.js#L64), [documentação](DOCUMENTACAO_TECNICA.md#4-regras-comuns-de-classificação)).

Na enumeração independente dos **59.049** cenários-base atuais, **8.748** apresentaram empate nesses quatro critérios exatamente entre 16º e 17º. Isso não prova que todos teriam um Z-4 diferente com os critérios oficiais: prova que, nesses cenários, a base disponível não determina o desempate oficial. Os números não são probabilidades.

**Ação:** sinalizar a incerteza no próprio cartão e na contagem; para afirmar um resultado oficial, obter dados e regras aplicáveis, implementar os critérios necessários e validar contra exemplos conhecidos. Tornar explícito o fallback se o produto optar por mantê-lo como aproximação.

### R2 — Dados estáticos, origem e validade — P1

[data.js](data.js) incorpora classificação e confrontos, e [index.html](index.html#L57) fixa data e horário. Não há atualização automática nem indicação de data de referência ou fonte verificável na interface. Remo e Chapecoense são fixados em código ([app.js](app.js#L4)); se os dados mudarem, essa premissa precisa ser revalidada. As afirmações sobre a temporada e os horários **não foram confrontadas com fontes oficiais** nesta avaliação.

**Ação:** registrar fonte, data/hora e responsável pela atualização; validar IDs, confrontos, saldos, cobertura dos 20 clubes e premissas de rebaixamento em cada atualização. Sinalizar claramente quando a base é fictícia, histórica ou não atualizada.

### R3 — Projeções de IA sem rastreabilidade — P1

Os três conjuntos estão embutidos em [ai-palpites.js](ai-palpites.js); não há nos arquivos disponíveis data de geração, versão do modelo, prompt, fontes e CSVs originais. A apresentação pode sugerir uma consulta atual ou uma comparação científica que não foi comprovada. Se faltar um placar futuro, [app.js](app.js#L43) deixa de aplicar o jogo à tabela, enquanto [app.js](app.js#L53) exibe 0×0: risco latente, não observado nos três conjuntos atuais.

**Ação:** identificar palpites como estáticos, registrar proveniência e validar exatamente um placar inteiro válido por jogo antes de publicar; mostrar erro em vez de uma projeção contraditória.

### R4 — “Resultados possíveis” não significam todos os placares — P1

Os jogos livres usam somente 1×0, 1×1 e 0×1. Margens e gols reais diferentes podem mudar saldo e gols pró; por isso, “0 cenários” significa zero **nesse modelo**, não impossibilidade matemática no campeonato real. O texto explicativo existe, mas a mensagem de resumo em [app.js](app.js#L81) diz que as escolhas não podem acontecer “com a tabela atual”, o que é mais amplo.

**Ação:** usar “nenhum cenário com os placares-base” em resumo, estado vazio e compartilhamento; evitar interpretar contagens como probabilidades.

## 6. Experiência do usuário e acessibilidade

| Etapa | Avaliação e melhoria proposta |
| --- | --- |
| Entrada | A proposta e a chamada principal são claras. Acrescentar origem/data dos dados e explicar logo no início que é uma simulação com premissas. |
| Escolha | Há 40 botões de clubes, inclusive escolhas matematicamente impossíveis no modelo atual, e é possível selecionar mais de quatro para cair. Mostrar contexto de elegibilidade ou aviso imediato sem impedir exploração, conforme decisão de produto. |
| Resultado | A contagem e ordenações ajudam; porém há alta densidade de 10 jogos por cartão, navegação longa e ausência de tabela completa nos cenários. Oferecer resumo por Z-4, jogos decisivos e expansão sob demanda; explicar “mais dramáticos” como menor diferença de pontos entre 16º e 17º. |
| Placares | Explicar que é uma ferramenta independente é positivo. Acrescentar validação contextual, estado após edição e acesso opcional à classificação projetada; decidir se filtro por desejos é uma funcionalidade futura, sem misturar os fluxos silenciosamente. |
| Compartilhamento | A URL restaura entradas, mas não executa cálculos nem preserva IA selecionada. Explicitar o que será compartilhado e o próximo passo; considerar retorno visual de cópia acessível e teste de fallback. |
| Mobile | Existem breakpoints e rolagem da tabela. Em uma inspeção estreita, o navegador reportou largura interna de 300 CSS px e largura de rolagem do documento de 414 px, com elementos decorativos ultrapassando a área; verificar transbordamento e controles em dispositivos reais, zoom e diferentes larguras antes de concluir compatibilidade. |
| Inclusão | Há rótulos e estados de seleção, mas não foi feita auditoria de teclado, foco após rolagem, anúncios de atualização, contraste ou leitor de tela. Validar também movimento reduzido e clareza dos dois botões “Limpar” para tecnologias assistivas. |

## 7. Arquitetura, operação e documentação

### Manutenibilidade e desempenho

- [app.js](app.js) concentra estado, cálculos, acesso a serviços, URL e montagem de HTML. Existem duas implementações semelhantes de projeção de tabela; separá-las em uma função de domínio comum, com entradas validadas, reduz o risco de divergência. Preservar a independência dos fluxos.
- A enumeração é síncrona no thread principal, armazena tabelas completas para cada cenário e reordena cópias ao paginar. A execução observada no navegador local levou cerca de 630 ms para a primeira simulação; **não representa** celulares nem é benchmark formal. Medir tempo, memória e responsividade em dispositivos-alvo antes de escolher entre compactar dados, pré-calcular, processar em lotes ou usar Web Worker.
- A base e os palpites são globais sem validação de esquema na inicialização. Validar integridade de times, jogos, estatísticas e placares e apresentar falhas claramente.
- Não foram encontrados testes automatizados, manifesto de testes ou verificação de qualidade no workflow. A sintaxe JavaScript passou na verificação local; isso não comprova correção funcional.

### Operação e privacidade

- O [workflow](.github/workflows/pages.yml) publica a raiz, mas não foi executado nesta avaliação. Confirmar versões das actions, permissões e artifact em um deploy real e acrescentar validação antes da publicação.
- A página consulta fontes do Google, API da Wikipédia e imagens externas. Embora não haja backend próprio para receber palpites, essas requisições envolvem terceiros e podem expor dados de rede. Documentar dependências e comportamento offline; considerar servir recursos localmente após verificar licenças.
- O cache de escudos e alguns erros de rede são tratados silenciosamente; melhorar diagnóstico sem impedir a simulação. Testar rede indisponível, cache inválido e bloqueio de armazenamento.

### Documentação

- O [README](README.md) descreve apenas o fluxo principal; incluir placares exatos, IA estática, conteúdo do link, fontes e limitações no desempate.
- A [documentação técnica](DOCUMENTACAO_TECNICA.md) afirma que a classificação projetada aparece em cada combinação de placares; o cartão implementado mostra o Z-4 e os jogos, não uma tabela completa. Corrigir a descrição ou implementar a funcionalidade conforme decisão de produto.
- A documentação já destaca a heurística de impacto, o fallback de desempate e riscos de dados de IA; converter esses itens em critérios verificáveis e registrar evidências das correções.
- Incluir procedimento de atualização anual, validação de dados, execução de testes, compatibilidade suportada e política de recursos externos.

## 8. Plano recomendado

| Ordem | Entrega | Verificação de aceite |
| --- | --- | --- |
| 1 | Corrigir B1 e deixar claro o alcance do modelo e a incerteza no desempate. | Recalcular, zerar e paginar sem cartões antigos; empates no corte são identificados; nenhuma mensagem afirma impossibilidade geral com base somente em placares-base. |
| 2 | Validar B2 e B3 e revisar origem/atualização da base. | Entradas parciais e links inválidos não geram interpretações silenciosas; dados publicados têm fonte, referência temporal e verificações de integridade. |
| 3 | Corrigir B4 e B5; registrar proveniência das IAs. | Escudos aparecem também após renderizações tardias; legenda corresponde ao critério; cada conjunto de IA cobre todos os jogos e explica sua origem. |
| 4 | Consolidar cálculo de domínio e adicionar testes automatizados e CI. | Uma implementação comum cobre pontos, vitórias, saldo, gols, desempate e projeção das IAs; testes de regressão cobrem jornadas e estado da URL. |
| 5 | Testar usabilidade, acessibilidade e desempenho em dispositivos-alvo. | Definir metas com produto, medir tempo de interação e memória, validar teclado/leitor de tela, zoom e tela pequena e corrigir problemas comprovados. |

### Casos mínimos de regressão

1. Primeira simulação com as escolhas padrão: 59.049 combinações-base; repetição e cenário impossível sem duplicatas ou cartões antigos.
2. Independência entre desejos e placares; limpeza isolada; ordenação e paginação após recálculo.
3. Um placar completo, todos completos, incompleto, fora de 0–20 e valores decimais; sinalização e contagem esperada dos jogos livres.
4. Links válidos, truncados, parâmetros desconhecidos e desejos conflitantes; reabertura e fallback de compartilhamento.
5. Resultado conhecido de cada IA; cobertura de dez jogos; falha explícita para dado ausente.
6. Empate no corte em todos os critérios disponíveis, indicação da incerteza e exemplo validado contra os critérios e dados oficiais quando disponíveis.
7. Escudos com cache e sem rede; desktop e mobile; teclado, foco, contraste e anúncio dos resultados.

## 9. Decisões de produto pendentes

1. O simulador se apresenta como brincadeira aproximada ou pretende reproduzir a classificação oficial? Isso define a necessidade de fontes oficiais, critérios adicionais e comunicação de incerteza.
2. Dados e previsões serão atualizados durante a rodada ou serão uma fotografia estática? Definir responsável e frequência.
3. O laboratório deve continuar independente ou permitir, opcionalmente, filtrar pelos desejos? A mudança requer decisão explícita e comunicação na interface.
4. O link deve restaurar apenas entradas ou também executar a simulação e preservar a IA selecionada? Definir expectativa e privacidade antes de alterar o contrato.
5. Quais dispositivos, navegadores e metas de tempo de resposta serão suportados? Medir antes de estabelecer compromissos.
