# Bola de Cristal — Brasileirão 2026

Simulador leve, estático e em português para brincar com a rodada final do Brasileirão 2026. Feito com HTML, CSS e JavaScript puro para funcionar no GitHub Pages, sem servidor, instalação ou dependências.

## Como usar

1. Abra `index.html` no navegador ou publique o repositório no GitHub Pages.
2. Marque os times que você quer ver rebaixados e os que quer salvar.
3. Clique em **Revelar os cenários**. Os resultados podem ser ordenados e compartilhados por link.

## Publicar

O workflow `.github/workflows/pages.yml` publica automaticamente a raiz do projeto quando há um push para `main`. No GitHub, habilite **Settings → Pages → Build and deployment → GitHub Actions**.

## Dados e regras

Os dados fornecidos representam a classificação após 37 jogos e os 10 confrontos da 38ª rodada. Cada jogo livre varia entre os placares-base 1×0, 1×1 e 0×1; placares exatos informados no laboratório são mantidos e os outros jogos variam nesses mesmos três resultados. O cálculo atualiza pontos, vitórias, saldo de gols e gols pró; as equipes nas posições 17 a 20 formam o Z-4 projetado. Confronto direto e outros critérios oficiais não estão na base. Empates no corte são marcados como provisórios; a ordem inicial é apenas o fallback técnico. Os dados são estáticos, vieram de CSVs fornecidos pelo usuário e não têm atualização automática.

O simulador de queda/salvação enumera até 3¹⁰ = 59.049 combinações. O laboratório de placares parciais é independente; requer pelo menos um placar completo e gera os resultados-base dos outros jogos. Essas combinações são um modelo de brincadeira, não todos os placares possíveis nem previsões probabilísticas.

## Avaliação técnica

Consulte [DOCUMENTACAO_TECNICA.md](DOCUMENTACAO_TECNICA.md) para a descrição dos fluxos, regras, dados e dependências. O [PLANO_MELHORIA.md](PLANO_MELHORIA.md) registra a avaliação, as correções feitas e os pontos pendentes. Para rodar as regressões localmente, use `node tests/league-engine.test.js`.
