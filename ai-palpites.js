// Placares previstos nos três CSVs recebidos. CFC no CSV do ChatGPT corresponde ao Coritiba (COR).
window.AI_PICKS = [
  {
    id: 'copilot', name: 'Copilot', provider: 'Microsoft',
    sourceFile: 'copilot - palpites da 38ª rodada do Brasileirão 2026.csv',
    description: 'Olho clínico de Copilot', color:'#4f6bed', wash:'#eef0ff',
    logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/Microsoft-copilot-2026-seeklogo.svg',
    scores: {
      'FLA-CHA':[3,0], 'VAS-VIT':[1,1], 'SAN-BOT':[1,1], 'PAL-COR':[2,0], 'RBB-FLU':[1,1],
      'CRU-INT':[1,1], 'GRE-MIR':[1,1], 'CAP-SAO':[1,1], 'BAH-CAM':[1,1], 'REM-CTH':[1,1]
    }
  },
  {
    id: 'chatgpt', name: 'ChatGPT', provider: 'OpenAI',
    sourceFile: 'chatgpt-palpites_brasileirao_2026_38_rodada.csv',
    description: 'A leitura do ChatGPT', color:'#16846a', wash:'#eaf6f0',
    logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/ChatGPT-Logo.svg',
    scores: {
      'FLA-CHA':[2,0], 'VAS-VIT':[1,1], 'SAN-BOT':[1,1], 'PAL-COR':[1,0], 'RBB-FLU':[1,1],
      'CRU-INT':[1,1], 'GRE-MIR':[1,1], 'CAP-SAO':[1,1], 'BAH-CAM':[1,1], 'REM-CTH':[1,1]
    }
  },
  {
    id: 'claude', name: 'Claude', provider: 'Anthropic',
    sourceFile: 'claude-palpites_38a_rodada_brasileirao_2026.csv',
    description: 'O palpite de Claude', color:'#c96842', wash:'#fff0e9',
    logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/Claude_AI_symbol.svg',
    scores: {
      'FLA-CHA':[3,0], 'VAS-VIT':[2,1], 'SAN-BOT':[2,1], 'PAL-COR':[2,0], 'RBB-FLU':[1,0],
      'CRU-INT':[1,0], 'GRE-MIR':[1,0], 'CAP-SAO':[1,0], 'BAH-CAM':[1,0], 'REM-CTH':[0,1]
    }
  }
];
