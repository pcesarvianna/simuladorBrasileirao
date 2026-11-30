# Bola de Cristal — Brasileirão 2026

Simulador leve, estático e em português para brincar com a rodada final do Brasileirão 2026. Feito com HTML, CSS e JavaScript puro para funcionar no GitHub Pages, sem servidor, instalação ou dependências.

## Como usar

1. Abra `index.html` no navegador ou publique o repositório no GitHub Pages.
2. Marque os times que você quer ver rebaixados e os que quer salvar.
3. Clique em **Revelar os cenários**. Os resultados podem ser ordenados e compartilhados por link.

## Publicar

O workflow `.github/workflows/pages.yml` publica automaticamente a raiz do projeto quando há um push para `main`. No GitHub, habilite **Settings → Pages → Build and deployment → GitHub Actions**.

## Dados e regras

Os dados fornecidos representam a classificação após 37 jogos e os 10 confrontos da 38ª rodada. Cada partida tem três desfechos (casa, empate ou visitante), em placares-base 1×0, 1×1 e 0×1. O cálculo atualiza pontos, vitórias, saldo de gols e gols pró; as equipes nas posições 17 a 20 são rebaixadas. Confronto direto e cartões não constam nos arquivos de origem e não entram na simulação. Em caso de igualdade em todos os critérios disponíveis, preservamos a ordem da classificação inicial.

O simulador enumera as 3¹⁰ = 59.049 combinações. Os placares são apenas uma representação dos resultados, não previsões de placares reais.

## Avaliação técnica

Consulte [DOCUMENTACAO_TECNICA.md](DOCUMENTACAO_TECNICA.md) para a descrição dos fluxos, regras, dados e dependências. O [PLANO_MELHORIA.md](PLANO_MELHORIA.md) avalia a arquitetura atual, prioriza os riscos e define entregas e critérios de aceite.
