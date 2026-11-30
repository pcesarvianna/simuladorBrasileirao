const test=require('node:test');
const assert=require('node:assert/strict');
global.window=globalThis;
require('../data.js');
require('../ai-palpites.js');
const engine=require('../league-engine.js');
const {teams,matches}=global.LEAGUE_DATA;
const outcomes=[{home:1,away:0},{home:1,away:1},{home:0,away:1}];

test('dados embutidos e palpites cobrem os clubes, jogos e placares requeridos',()=>{
  assert.deepEqual(engine.validateLeagueData(global.LEAGUE_DATA),[]);
  assert.deepEqual(engine.validateAiPicks(matches,global.AI_PICKS),[]);
});

test('parser aceita somente dois inteiros completos no intervalo de 0 a 20',()=>{
  assert.deepEqual(engine.parseExactScore('0-0'),[0,0]);
  assert.deepEqual(engine.parseExactScore('20-3'),[20,3]);
  for(const value of ['1-','-1','1-x','21-0','01-2','1.5-0',' 1-0'])assert.equal(engine.parseExactScore(value),null,value);
});

test('par de placares distingue jogo livre, fixo e incompleto/inválido',()=>{
  assert.deepEqual(engine.classifyScorePair(['','']),{state:'free',score:null});
  assert.deepEqual(engine.classifyScorePair(['02','0']),{state:'fixed',score:[2,0]});
  for(const pair of [['2',''],['','1'],['-1','0'],['21','0'],['1.5','0']])assert.equal(engine.classifyScorePair(pair).state,'invalid',pair.join(','));
});

test('placares exatos atualizam pontos, gols e saldo na classificação',()=>{
  const zeros=matches.map(()=>[0,0]);
  const fixtureIndex=matches.findIndex(([h,a])=>h==='GRE'&&a==='MIR');
  zeros[fixtureIndex]=[2,0];
  const table=engine.projectStandings(teams,matches,zeros);
  const gremio=table.find(team=>team.id==='GRE');
  const mirassol=table.find(team=>team.id==='MIR');
  assert.equal(gremio.pts,44);
  assert.equal(gremio.gf,43);
  assert.equal(gremio.gd,-7);
  assert.equal(mirassol.pts,44);
  assert.equal(mirassol.ga,51);
});

test('fallback por ordem inicial é explícito quando os critérios conhecidos empatam',()=>{
  const tied=teams.map(team=>({...team,pts:0,w:0,gf:0,ga:0,gd:0}));
  const table=engine.projectStandings(tied,[],[]);
  assert.deepEqual(table.map(team=>team.id),tied.map(team=>team.id));
  assert.equal(engine.cutoffTie(table),true);
  const boundary=engine.evaluateWishes(table,[tied[15].id],[]);
  assert.equal(boundary.accepted,true);
  assert.equal(boundary.uncertain,true);
  const outside=engine.evaluateWishes(table,[tied[14].id],[]);
  assert.equal(outside.accepted,false);
});

test('desempate provisório apresenta o Z-4 que satisfaz os desejos sem alterar o fallback',()=>{
  const scores='0002000000'.split('').map(code=>[outcomes[code].home,outcomes[code].away]);
  const table=engine.projectStandings(teams,matches,scores);
  const match=engine.evaluateWishes(table,['REM','CHA','MIR'],['GRE']);
  assert.equal(match.uncertain,true);
  assert.deepEqual(match.relegated,['GRE','BOT','REM','CHA']);
  assert.deepEqual(match.matchingRelegated,['MIR','BOT','REM','CHA']);
  const fallback=engine.evaluateWishes(table,['REM','CHA','GRE'],['MIR']);
  assert.equal(fallback.uncertain,false);
  assert.deepEqual(fallback.matchingRelegated,fallback.relegated);
});

test('enumeração produz 3^10 folhas e respeita um placar fixo',()=>{
  let count=engine.enumerateMatchScores(matches,outcomes,{},()=>{});
  assert.equal(count,59049);
  const pinned={'GRE-MIR':[2,0]};let first;
  count=engine.enumerateMatchScores(matches,outcomes,pinned,(code,scores)=>{first??={code,scores}});
  assert.equal(count,19683);
  assert.deepEqual(first.scores[matches.findIndex(([h,a])=>h==='GRE'&&a==='MIR')],[2,0]);
});

test('validação detecta clube duplicado e palpite de IA incompleto',()=>{
  const invalid={...global.LEAGUE_DATA,teams:[...teams,{...teams[0]}]};
  assert.ok(engine.validateLeagueData(invalid).some(error=>error.includes('duplicado')));
  const incomplete=global.AI_PICKS.map((pick,index)=>index?pick:{...pick,scores:{...pick.scores,'SAN-BOT':undefined}});
  assert.ok(engine.validateAiPicks(matches,incomplete).some(error=>error.includes('SAN-BOT')));
});

test('validação exige exatamente um jogo por clube na rodada',()=>{
  const repeated=matches.map(match=>[...match]);
  repeated[1][0]='SAN';
  const errors=engine.validateLeagueData({...global.LEAGUE_DATA,matches:repeated});
  assert.ok(errors.some(error=>error.includes('mais de um jogo')&&error.includes('SAN')));
  assert.ok(errors.some(error=>error.includes('sem jogo')&&error.includes('VAS')));
});
