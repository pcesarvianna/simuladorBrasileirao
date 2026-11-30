(() => {
  const isScore = score => Array.isArray(score) && score.length === 2 && score.every(n => Number.isInteger(n) && n >= 0 && n <= 20);

  function parseExactScore(value) {
    if (typeof value !== 'string' || !/^(0|[1-9]\d?)-(0|[1-9]\d?)$/.test(value)) return null;
    const score = value.split('-').map(Number);
    return isScore(score) ? score : null;
  }

  function classifyScorePair(values) {
    if(!Array.isArray(values)||values.length!==2)return {state:'invalid',score:null};
    const raw=values.map(value=>String(value));
    if(raw.every(value=>value===''))return {state:'free',score:null};
    if(raw.some(value=>value==='')||raw.some(value=>!/^\d+$/.test(value)))return {state:'invalid',score:null};
    const score=raw.map(Number);
    return isScore(score)?{state:'fixed',score}:{state:'invalid',score:null};
  }

  function validateLeagueData(data) {
    const errors = [];
    if (!data || !Array.isArray(data.teams) || !Array.isArray(data.matches)) return ['Dados da competição ausentes ou malformados.'];
    const {teams,matches}=data;
    if (teams.length !== 20) errors.push(`Esperados 20 clubes; recebidos ${teams.length}.`);
    if (matches.length !== 10) errors.push(`Esperados 10 jogos; recebidos ${matches.length}.`);
    const ids = new Set();
    teams.forEach((team,i) => {
      if(!team||typeof team!=='object'){errors.push(`Clube inválido na posição ${i+1}.`);return}
      if (!team.id || ids.has(team.id)) errors.push(`ID de clube ausente ou duplicado na posição ${i+1}.`);
      ids.add(team.id);
      if(!team.name||!team.short||!team.wiki)errors.push(`${team.id||`Clube ${i+1}`}: faltam nome, nome curto ou título de escudo.`);
      for (const field of ['pts','w','gf','ga']) if (!Number.isInteger(team[field])||team[field]<0) errors.push(`${team.id}: campo ${field} precisa ser inteiro não negativo.`);
      if(!Number.isInteger(team.gd))errors.push(`${team.id}: campo gd precisa ser inteiro.`);
      if ([team.gf,team.ga,team.gd].every(Number.isInteger) && team.gd !== team.gf-team.ga) errors.push(`${team.id}: saldo incompatível com gols pró/contra.`);
    });
    for(const fixedId of ['REM','CHA'])if(!ids.has(fixedId))errors.push(`Clube rebaixado fixo ausente: ${fixedId}.`);
    const fixtureIds = new Set(), scheduledIds = new Set();
    matches.forEach((match,i) => {
      if (!Array.isArray(match) || match.length !== 2 || !ids.has(match[0]) || !ids.has(match[1]) || match[0] === match[1]) {
        errors.push(`Partida ${i+1} contém clube inválido.`); return;
      }
      const key = `${match[0]}-${match[1]}`;
      if (fixtureIds.has(key)) errors.push(`Partida duplicada: ${key}.`);
      fixtureIds.add(key);
      match.forEach(id=>{
        if(scheduledIds.has(id))errors.push(`Clube com mais de um jogo na rodada: ${id}.`);
        scheduledIds.add(id);
      });
    });
    for(const id of ids)if(!scheduledIds.has(id))errors.push(`Clube sem jogo na rodada: ${id}.`);
    return errors;
  }

  function validateAiPicks(matches,picks) {
    const errors=[];
    if (!Array.isArray(picks) || !picks.length) return ['Nenhum conjunto de palpites de IA disponível.'];
    const ids=new Set();
    picks.forEach(pick=>{
      if(!pick||typeof pick!=='object'){errors.push('Conjunto de palpite de IA malformado.');return}
      if (!pick.id || ids.has(pick.id)) errors.push('ID de palpite de IA ausente ou duplicado.');
      ids.add(pick.id);
      if(!pick.name||!pick.provider||!pick.sourceFile)errors.push(`${pick.id||'Palpite'}: nome, provedor e arquivo de origem são obrigatórios.`);
      matches.forEach(([home,away])=>{
        const key=`${home}-${away}`;
        if (!isScore(pick.scores?.[key])) errors.push(`${pick.name||pick.id}: placar ausente ou inválido para ${key}.`);
      });
    });
    return errors;
  }

  function projectStandings(teams,matches,matchScores) {
    if (!Array.isArray(matchScores) || matchScores.length !== matches.length || matchScores.some(score=>!isScore(score))) throw new Error('A projeção exige um placar inteiro válido para cada partida.');
    const table=teams.map((team,index)=>({...team,_initialOrder:index}));
    const ix=Object.fromEntries(table.map((team,index)=>[team.id,index]));
    matches.forEach(([homeId,awayId],index)=>{
      const [goalsHome,goalsAway]=matchScores[index],home=table[ix[homeId]],away=table[ix[awayId]];
      home.gf+=goalsHome;home.ga+=goalsAway;away.gf+=goalsAway;away.ga+=goalsHome;
      if(goalsHome>goalsAway){home.pts+=3;home.w++}else if(goalsHome<goalsAway){away.pts+=3;away.w++}else{home.pts++;away.pts++}
      home.gd=home.gf-home.ga;away.gd=away.gf-away.ga;
    });
    table.sort((a,b)=>b.pts-a.pts||b.w-a.w||b.gd-a.gd||b.gf-a.gf||a._initialOrder-b._initialOrder);
    table.forEach(team=>delete team._initialOrder);
    return table;
  }

  function relegatedIds(table) { return table.slice(16).map(team=>team.id); }

  function cutoffTie(table) {
    if (table.length < 17) return false;
    const a=table[15],b=table[16];
    return ['pts','w','gd','gf'].every(field=>a[field]===b[field]);
  }

  function evaluateWishes(table,downIds,upIds) {
    const relegated=new Set(relegatedIds(table));
    const wrongDown=downIds.filter(id=>!relegated.has(id)),wrongUp=upIds.filter(id=>relegated.has(id));
    const tied=cutoffTie(table);
    const uncertain=Boolean(tied&&wrongDown.every(id=>id===table[15].id)&&wrongUp.every(id=>id===table[16].id)&&(wrongDown.length||wrongUp.length));
    const matchingRelegated=uncertain?[table[15].id,...table.slice(17).map(team=>team.id)]:[...relegated];
    return {accepted:(!wrongDown.length&&!wrongUp.length)||uncertain,uncertain,tied,wrongDown,wrongUp,relegated:[...relegated],matchingRelegated};
  }

  function enumerateMatchScores(matches,outcomes,fixedScores,visit) {
    let count=0;
    function walk(index,code,scores) {
      if(index===matches.length){count++;visit(code,scores);return}
      const [home,away]=matches[index],key=`${home}-${away}`,fixed=fixedScores[key];
      if(fixed){const outcome=fixed[0]>fixed[1]?0:fixed[0]<fixed[1]?2:1;walk(index+1,code+outcome,[...scores,fixed]);return}
      outcomes.forEach((outcome,n)=>walk(index+1,code+n,[...scores,[outcome.home,outcome.away]]));
    }
    walk(0,'',[]);
    return count;
  }

  const api={isScore,parseExactScore,classifyScorePair,validateLeagueData,validateAiPicks,projectStandings,relegatedIds,cutoffTie,evaluateWishes,enumerateMatchScores};
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
  if(typeof window!=='undefined') window.LEAGUE_ENGINE=api;
})();
