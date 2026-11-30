(() => {
  const engine=window.LEAGUE_ENGINE;
  const leagueData=window.LEAGUE_DATA;
  if(!engine||!leagueData){const alert=document.querySelector('#fatalError');if(alert){alert.hidden=false;alert.textContent='Não foi possível carregar os dados necessários para iniciar o simulador.'}return}
  const dataErrors=engine.validateLeagueData(leagueData);
  if(dataErrors.length){const alert=document.querySelector('#fatalError');if(alert){alert.hidden=false;alert.textContent=`Dados da competição inválidos: ${dataErrors.join(' ')}`}return}
  const {teams,matches}=leagueData;
  if(leagueData.source){const src=leagueData.source;document.querySelector('#dataProvenance').textContent=`Base estática: ${src.classification} e ${src.fixtures}. ${src.reference}`}
  const byId=Object.fromEntries(teams.map(t=>[t.id,t]));
  const fixedDown=new Set(['REM','CHA']);
  const wishes={down:new Set(fixedDown),up:new Set()};
  const exactScores={};
  const outcomes=[{label:'CASA',home:1,away:0,ptsH:3,ptsA:0,wH:1,wA:0},{label:'EMPATE',home:1,away:1,ptsH:1,ptsA:1,wH:0,wA:0},{label:'FORA',home:0,away:1,ptsH:0,ptsA:3,wH:0,wA:1}];
  let scenarios=[],shown=0,limit=60,scoreScenarios=[],scoreShown=0,scoreLimit=30;
  const crestUrls={};
  const $=s=>document.querySelector(s);
  const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const short=Object.fromEntries(teams.map(t=>[t.id,t.short]));
  function crest(id,scale=''){return `<span class="crest ${scale}" data-crest="${id}" aria-hidden="true"><span class="crest-letter">${id.slice(0,1)}</span></span>`}
  function teamButton(team,kind){const fixed=fixedDown.has(team.id);return `<button class="team-chip${fixed&&kind==='up'?' fixed-team':''}" data-team="${team.id}" data-kind="${kind}" aria-pressed="false"${fixed?' title="Rebaixado matematicamente — fixo no Z-4"':''}${fixed&&kind==='down'?' aria-disabled="true"':''}${fixed&&kind==='up'?' disabled':''}>${crest(team.id,'pick-crest')}<span>${esc(team.short)}</span>${fixed&&kind==='up'?'<span class="fixed-tag">CAIU</span>':''}<span class="pick-mark"></span></button>`}
  $('#downTeams').innerHTML=teams.map(t=>teamButton(t,'down')).join('');
  $('#upTeams').innerHTML=teams.map(t=>teamButton(t,'up')).join('');
  $('#fixtures').innerHTML=matches.map(([h,a])=>`<div class="fixture"><span class="fixture-team">${crest(h,'fixture-crest')}<span>${esc(short[h])}</span></span><b>×</b><span class="fixture-team">${crest(a,'fixture-crest')}<span>${esc(short[a])}</span></span></div>`).join('');
  function renderScoreInputs(){
    $('#scoreInputs').innerHTML=matches.map(([h,a])=>{const pair=exactScores[`${h}-${a}`]||['',''];return `<div class="score-fix-row"><span class="score-fix-team">${crest(h,'score-fix-crest')}${esc(short[h])}</span><label class="score-fix-input"><span class="sr-only">Gols do ${esc(short[h])}</span><input type="number" min="0" max="20" step="1" inputmode="numeric" placeholder="–" data-fixture="${h}-${a}" data-side="0" value="${pair[0]}" aria-label="Gols do ${esc(short[h])}"></label><b>×</b><label class="score-fix-input"><span class="sr-only">Gols do ${esc(short[a])}</span><input type="number" min="0" max="20" step="1" inputmode="numeric" placeholder="–" data-fixture="${h}-${a}" data-side="1" value="${pair[1]}" aria-label="Gols do ${esc(short[a])}"></label><span class="score-fix-team away">${esc(short[a])}${crest(a,'score-fix-crest')}</span><small class="score-row-error" hidden>Complete os dois gols ou limpe este par. Use inteiros de 0 a 20.</small></div>`}).join('');
    updateFreeMatchCount();
  }
  function updateFreeMatchCount(){
    const count=matches.filter(([h,a])=>!exactScores[`${h}-${a}`]).length;
    let invalidPair=false;
    matches.forEach(([h,a])=>{const key=`${h}-${a}`,fields=[...$('#scoreInputs').querySelectorAll(`input[data-fixture="${key}"]`)],pair=engine.classifyScorePair(fields.map(field=>field.value)),invalid=pair.state==='invalid'||!fields.every(field=>field.checkValidity());invalidPair||=invalid;const row=fields[0].closest('.score-fix-row');row.classList.toggle('invalid-pair',invalid);row.querySelector('.score-row-error').hidden=!invalid;fields.forEach(field=>field.setAttribute('aria-invalid',invalid?'true':'false'))});
    $('#scoreFreeMatchCount').textContent=count;$('#simulateScores').disabled=count===matches.length||invalidPair;
    $('#scoreInputNotice').hidden=!invalidPair;$('#scoreInputNotice').textContent=invalidPair?'Há placar incompleto ou inválido. Complete os dois campos ou limpe o número digitado antes de gerar.':'';
  }
  $('#scoreInputs').addEventListener('input',e=>{const input=e.target.closest('input[data-fixture]');if(!input)return;const key=input.dataset.fixture,fields=[...$('#scoreInputs').querySelectorAll(`input[data-fixture="${key}"]`)],pair=engine.classifyScorePair(fields.map(field=>field.value));if(pair.state==='fixed'&&fields.every(field=>field.checkValidity()))exactScores[key]=pair.score;else delete exactScores[key];updateFreeMatchCount();$('#scoreResults').hidden=true});
  $('#toggleScorePanel').onclick=()=>{const open=$('#scorePanel').hidden;$('#scorePanel').hidden=!open;$('#toggleScorePanel').setAttribute('aria-expanded',open?'true':'false');$('#toggleScorePanel').classList.toggle('open',open)};
  $('#clearFixedScores').onclick=()=>{Object.keys(exactScores).forEach(key=>delete exactScores[key]);renderScoreInputs();$('#scoreResults').hidden=true};
  renderScoreInputs();
  function showCrest(id,url){crestUrls[id]=url;document.querySelectorAll(`.crest[data-crest="${id}"]`).forEach(holder=>{if(holder.querySelector('img'))return;const img=document.createElement('img');img.src=url;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onload=()=>holder.classList.add('has-image');img.onerror=()=>img.remove();holder.append(img)})}
  function normalizeTitle(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[ _-]/g,'').toLowerCase()}
  async function loadCrests(){
    const cacheKey='bolaDeCristalCrests2026';
    try{const cached=JSON.parse(localStorage.getItem(cacheKey)||'{}');if(Date.now()-cached.savedAt<30*86400000){Object.entries(cached.urls||{}).forEach(([id,url])=>showCrest(id,url));return}}catch{}
    try{const titles=teams.map(t=>t.wiki.replace(/ /g,'_')).join('|');const url=`https://pt.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&pithumbsize=128&titles=${encodeURIComponent(titles)}&origin=*`;const response=await fetch(url);if(!response.ok)throw new Error('Wikimedia indisponível');const data=await response.json();const titleToId=Object.fromEntries(teams.map(t=>[normalizeTitle(t.wiki),t.id]));const urls={};Object.values(data.query?.pages||{}).forEach(page=>{const id=titleToId[normalizeTitle(page.title)];if(id&&page.thumbnail?.source){urls[id]=page.thumbnail.source;showCrest(id,page.thumbnail.source)}});localStorage.setItem(cacheKey,JSON.stringify({savedAt:Date.now(),urls}))}catch{}
  }
  loadCrests();
  const rawAiPicks=window.AI_PICKS||[];
  const aiErrors=engine.validateAiPicks(matches,rawAiPicks);
  const aiPicks=aiErrors.length?[]:rawAiPicks;
  if(aiErrors.length){$('#aiPicker').hidden=true;$('#aiDataWarning').hidden=false;$('#aiDataWarning').textContent=`Palpites de IA indisponíveis: ${aiErrors.join(' ')}`}
  function aiLogo(pick,small=false){return `<span class="ai-logo-wrap${small?' ai-logo-small':''}" style="--ai-accent:${pick.color};--ai-wash:${pick.wash}"><img src="${pick.logo}" alt="" loading="lazy"><span class="ai-logo-fallback">${pick.name.slice(0,1)}</span></span>`}
  $('#aiPicker').innerHTML=aiPicks.map(pick=>`<button class="ai-choice" type="button" data-ai="${pick.id}" aria-pressed="false" style="--ai-accent:${pick.color};--ai-wash:${pick.wash}">${aiLogo(pick)}<span class="ai-choice-copy"><strong>${esc(pick.name)}</strong><small>${esc(pick.provider)} · 10 palpites</small></span><span class="ai-choice-cta">VER PROJEÇÃO →</span></button>`).join('');
  function setAiLogoFallback(scope){scope.querySelectorAll('.ai-logo-wrap img').forEach(img=>img.onerror=()=>img.closest('.ai-logo-wrap').classList.add('logo-fallback'))}
  setAiLogoFallback($('#aiPicker'));
  function projectedTable(pick){
    const scores=matches.map(([h,a])=>pick.scores[`${h}-${a}`]);
    return engine.projectStandings(teams,matches,scores);
  }
  function selectAi(id){
    const pick=aiPicks.find(item=>item.id===id);if(!pick)return;
    $('#aiPicker').querySelectorAll('.ai-choice').forEach(button=>{const active=button.dataset.ai===id;button.setAttribute('aria-pressed',active?'true':'false')});
    const table=projectedTable(pick),relegated=table.slice(16);$('#aiBoard').hidden=false;
    $('#aiSelectedModel').innerHTML=`<div class="ai-selected">${aiLogo(pick)}<div><strong>${esc(pick.name)} · tabela projetada</strong><small>${esc(pick.description)} — placares estáticos de ${esc(pick.sourceFile)}.</small></div></div>`;setAiLogoFallback($('#aiSelectedModel'));
    $('#aiRelegatedCount').textContent=relegated.length;
    $('#aiZ4').innerHTML=relegated.map(team=>`<div class="ai-z4-team">${crest(team.id,'ai-z4-crest')}<span>${esc(short[team.id])}</span><b>CAIU</b></div>`).join('');
    $('#aiStandings').innerHTML=table.map((team,index)=>`<tr class="${index>=16?'relegated-row':''}"${index>=16?' title="Rebaixado nesta projeção"':''}><td class="rank-cell">${String(index+1).padStart(2,'0')}</td><td class="team-cell"><span class="club-cell">${crest(team.id,'table-crest')}${esc(short[team.id])}</span></td><td class="pts-cell">${team.pts}</td><td>${team.w}</td><td>${team.gd>0?'+':''}${team.gd}</td><td>${team.gf}</td></tr>`).join('');
    $('#aiScores').innerHTML=matches.map(([h,a])=>{const [gh,ga]=pick.scores[`${h}-${a}`];return `<div class="ai-score-row ${gh!==ga&&((gh>ga&&byId[a].pts>byId[h].pts)||(ga>gh&&byId[h].pts>byId[a].pts))?'upset':''}"><span class="ai-score-team">${crest(h,'ai-score-crest')}<span>${esc(short[h])}</span></span><b class="ai-score-result">${gh} × ${ga}</b><span class="ai-score-team">${crest(a,'ai-score-crest')}<span>${esc(short[a])}</span></span></div>`}).join('');
    const aiCutoffTie=engine.cutoffTie(table);$('#aiTieWarning').hidden=!aiCutoffTie;$('#aiZ4Label').textContent=aiCutoffTie?'Z-4 PROVISÓRIO':'NA DEGOLA';
    Object.entries(crestUrls).forEach(([teamId,url])=>showCrest(teamId,url));
    $('#aiBoard').scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  $('#aiPicker').addEventListener('click',e=>{const button=e.target.closest('.ai-choice');if(button)selectAi(button.dataset.ai)});
  document.addEventListener('click',e=>{const b=e.target.closest('.team-chip');if(!b)return;const {team,kind}=b.dataset;if(fixedDown.has(team))return;const other=kind==='down'?'up':'down';if(wishes[kind].has(team))wishes[kind].delete(team);else{wishes[kind].add(team);wishes[other].delete(team)}syncPicks();$('#results').hidden=true});
  function syncPicks(){document.querySelectorAll('.team-chip').forEach(b=>{const on=wishes[b.dataset.kind].has(b.dataset.team);b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on?'true':'false')});$('#downCount').textContent=wishes.down.size;$('#upCount').textContent=wishes.up.size;const messages=[];if(wishes.down.size>4)messages.push('Há quatro vagas no Z-4; você marcou mais de quatro clubes para cair.');if(wishes.up.size>16)messages.push('Com quatro vagas no Z-4, não é possível salvar mais de 16 clubes.');$('#wishSelectionNotice').hidden=!messages.length;$('#wishSelectionNotice').textContent=messages.join(' ')}
  $('#clear').onclick=()=>{wishes.down.clear();fixedDown.forEach(id=>wishes.down.add(id));wishes.up.clear();syncPicks();$('#results').hidden=true};
  $('#clearDown').onclick=()=>{wishes.down.clear();fixedDown.forEach(id=>wishes.down.add(id));syncPicks();$('#results').hidden=true};
  $('#clearUp').onclick=()=>{wishes.up.clear();syncPicks();$('#results').hidden=true};
  function projectedStandings(matchScores){
    return engine.projectStandings(teams,matches,matchScores);
  }
  function compute(code,matchScores){
    const table=projectedStandings(matchScores);
    const match=engine.evaluateWishes(table,[...wishes.down],[...wishes.up]);
    if(!match.accepted)return null;
    const results=code.split('').map(Number);let homes=0,draws=0;results.forEach(n=>n===0?homes++:n===1?draws++:null);
    const cutoffGap=table[15].pts-table[16].pts;
    return {code,matchScores,relegated:match.relegated,matchingRelegated:match.matchingRelegated,results,homes,draws,interesting:-cutoffGap,cutoffTie:match.tied,uncertain:match.uncertain};
  }
  function simulate(){
    scenarios=[];$('#scenarioList').replaceChildren();$('#showMore').hidden=true;const buf=[];if(wishes.down.size<=4&&wishes.up.size<=16)engine.enumerateMatchScores(matches,outcomes,{},(code,matchScores)=>{const s=compute(code,matchScores);if(s)buf.push(s)});scenarios=buf;
    $('#results').hidden=false;$('#resultCount').textContent=scenarios.length.toLocaleString('pt-BR');
    const down=[...wishes.down].map(id=>short[id]),up=[...wishes.up].map(id=>short[id]);
    const uncertain=scenarios.filter(s=>s.cutoffTie).length,possibleWithTie=scenarios.filter(s=>s.uncertain).length;
    $('#resultSummary').textContent=scenarios.length?`${down.length?`Você quer ver ${down.join(', ')} no Z-4`: 'Sem rebaixamento escolhido'}${up.length?` e salvar ${up.join(', ')}`:''}. Veja os roteiros que realizam esse final.${uncertain?` ${uncertain} cenário(s) têm empate no corte e dependem de critérios não disponíveis${possibleWithTie?`; ${possibleWithTie} só atende às escolhas se o desempate favorecer essa combinação`:''}.`:''}`:'Nenhum cenário com estes desejos usando os placares-base (1×0, 1×1 e 0×1); isso não significa impossibilidade com todos os placares reais. Empates em critérios ausentes também podem mudar o corte.';
    $('#noResults').hidden=scenarios.length>0;shown=0;render();$('#results').scrollIntoView({behavior:'smooth',block:'start'});$('#resultTitle').focus({preventScroll:true});
    writeStateToUrl();
  }
  function writeStateToUrl(){const params=new URLSearchParams();if(wishes.down.size)params.set('cai',[...wishes.down].join(','));if(wishes.up.size)params.set('fica',[...wishes.up].join(','));const fixed=Object.entries(exactScores).map(([match,score])=>`${match}:${score.join('-')}`);if(fixed.length)params.set('placares',fixed.join(','));history.replaceState(null,'',location.pathname+(params.size?'?'+params:''))}
  function simulateScores(){
    if(!Object.keys(exactScores).length)return;
    const buf=[];
    engine.enumerateMatchScores(matches,outcomes,exactScores,(code,scores)=>{const table=projectedStandings(scores);buf.push({code,scores,relegated:engine.relegatedIds(table),cutoffTie:engine.cutoffTie(table)})});scoreScenarios=buf;scoreShown=0;$('#scoreResults').hidden=false;$('#scoreResultCount').textContent=scoreScenarios.length.toLocaleString('pt-BR');$('#scoreScenarioList').replaceChildren();renderScoreScenarios();writeStateToUrl();$('#scoreResults').scrollIntoView({behavior:'smooth',block:'start'});$('#scoreResultTitle').focus({preventScroll:true});
  }
  function projectedStandings(matchScores){return engine.projectStandings(teams,matches,matchScores)}
  function fullTableMarkup(table){return `${engine.cutoffTie(table)?'<p class="tie-warning">Nesta tabela, o empate no corte usa a ordem inicial como critério técnico, não o desempate oficial.</p>':''}<div class="table-scroll scenario-full-table"><table class="standings-table"><thead><tr><th>#</th><th>CLUBE</th><th>PTS</th><th>V</th><th>SG</th><th>GP</th></tr></thead><tbody>${table.map((t,i)=>`<tr class="${i>=16?'relegated-row':''}"><td>${i+1}</td><td>${esc(short[t.id])}</td><td>${t.pts}</td><td>${t.w}</td><td>${t.gd>0?'+':''}${t.gd}</td><td>${t.gf}</td></tr>`).join('')}</tbody></table></div>`}
  function bindLazyTables(root,selector,getItem){root.querySelectorAll(`${selector}:not([data-bound])`).forEach(details=>{details.dataset.bound='true';details.addEventListener('toggle',()=>{if(!details.open||details.dataset.ready)return;const item=getItem(details);if(!item)return;details.querySelector('.lazy-table-content').innerHTML=fullTableMarkup(item.table);details.dataset.ready='true'})})}
  function renderScoreScenarios(){
    const end=Math.min(scoreShown+scoreLimit,scoreScenarios.length),batch=scoreScenarios.slice(scoreShown,end);
    $('#scoreScenarioList').insertAdjacentHTML('beforeend',batch.map((s,i)=>`<article class="score-scenario-card"><b class="score-scenario-number">#${(scoreShown+i+1).toString().padStart(2,'0')}</b><div class="score-scenario-content"><div class="scenario-label">${s.cutoffTie?'Z-4 PROVISÓRIO':'Z-4 PROJETADO'} <span>${s.relegated.map(id=>`${crest(id,'label-crest')}${esc(short[id])}`).join(' · ')}</span></div>${s.cutoffTie?'<p class="tie-warning">Empate na linha do Z-4; faltam critérios para confirmar a posição.</p>':''}<div class="score-scenario-matches">${s.scores.map(([gh,ga],j)=>{const [h,a]=matches[j],fixed=Boolean(exactScores[`${h}-${a}`]);return `<span class="score-scenario-match${fixed?' fixed-result':''}" title="${fixed?'Placar informado':'Resultado-base gerado'}">${esc(short[h])} <b>${gh}×${ga}</b> ${esc(short[a])}${fixed?'<small>FIXO</small>':''}</span>`}).join('')}</div><details class="scenario-table-details" data-score-index="${scoreShown+i}"><summary>Ver classificação completa</summary><div class="lazy-table-content"></div></details></div></article>`).join(''));
    bindLazyTables($('#scoreScenarioList'),'.scenario-table-details',d=>{const s=scoreScenarios[Number(d.dataset.scoreIndex)];return s?{table:projectedStandings(s.scores)}:null});Object.entries(crestUrls).forEach(([id,url])=>showCrest(id,url));scoreShown=end;$('#scoreShowingCount').textContent=`Exibindo ${end.toLocaleString('pt-BR')} de ${scoreScenarios.length.toLocaleString('pt-BR')}`;$('#scoreShowMore').hidden=end>=scoreScenarios.length;
  }
  function fixtureChangesZ4(scenario,index){
    const baseline=[...scenario.relegated].sort().join(',');
    return outcomes.some(outcome=>{const next=[...scenario.matchScores];const score=[outcome.home,outcome.away];if(next[index][0]===score[0]&&next[index][1]===score[1])return false;next[index]=score;return engine.relegatedIds(projectedStandings(next)).sort().join(',')!==baseline});
  }
  function render(){
    const mode=$('#sortResults').value,list=[...scenarios];
    if(mode==='wins')list.sort((a,b)=>b.homes-a.homes||a.code.localeCompare(b.code));else if(mode==='draws')list.sort((a,b)=>b.draws-a.draws||a.code.localeCompare(b.code));else list.sort((a,b)=>b.interesting-a.interesting||a.code.localeCompare(b.code));
    const end=Math.min(shown+limit,list.length),batch=list.slice(shown,end);
    $('#scenarioList').insertAdjacentHTML('beforeend',batch.map((s,i)=>`<article class="scenario-card"><div class="scenario-number">#${(shown+i+1).toString().padStart(2,'0')}</div><div class="scenario-main"><div class="scenario-label">${s.uncertain?'Z-4 SE O DESEMPATE FAVORECER SUAS ESCOLHAS':s.cutoffTie?'Z-4 PROVISÓRIO':'NA DEGOLA'} <span>${s.matchingRelegated.map(id=>`${crest(id,'label-crest')}${esc(short[id])}`).join(' · ')}</span></div>${s.cutoffTie?`<p class="tie-warning">${s.uncertain?'Este roteiro só atende às escolhas se o desempate favorecer essa combinação.':'Empate no corte: o Z-4 depende de critérios de desempate ausentes.'}</p>`:''}<div class="scenario-matches">${s.results.map((n,j)=>{const [h,a]=matches[j],[gh,ga]=s.matchScores[j],matters=fixtureChangesZ4(s,j);return `<span class="match-pill ${n===1?'draw':n===0?'home':'away'} ${matters?'relegation-match':'nonimpact-match'}" title="${esc(short[h])} ${gh} × ${ga} ${esc(short[a])}${matters?' — variar este jogo pode mudar o Z-4 neste modelo':' — variar este jogo não troca os quatro últimos neste modelo'}">${crest(h,'match-crest')}<b>${esc(short[h])}</b> ${gh}×${ga} <b>${esc(short[a])}</b>${crest(a,'match-crest')}${matters?'':'<small class="nonimpact-note">Z-4 não muda neste jogo</small>'}</span>`}).join('')}</div><details class="scenario-table-details" data-scenario-code="${s.code}"><summary>Ver classificação completa</summary><div class="lazy-table-content"></div></details></div><div class="scenario-stat"><b>${s.homes}</b><span>vitórias da casa</span></div></article>`).join(''));
    bindLazyTables($('#scenarioList'),'.scenario-table-details',d=>{const s=scenarios.find(item=>item.code===d.dataset.scenarioCode);return s?{table:projectedStandings(s.matchScores)}:null});Object.entries(crestUrls).forEach(([id,url])=>showCrest(id,url));shown=end;$('#showingCount').textContent=`Exibindo ${end.toLocaleString('pt-BR')} de ${scenarios.length.toLocaleString('pt-BR')}`;$('#showMore').hidden=end>=list.length;$('#showMore').textContent='Carregar mais cenários ↓';
  }
  $('#simulate').onclick=simulate;$('#showMore').onclick=render;$('#sortResults').onchange=()=>{shown=0;$('#scenarioList').replaceChildren();$('#sortHelp').textContent=$('#sortResults').value==='interesting'?'Menor diferença de pontos entre 16º e 17º.':$('#sortResults').value==='wins'?'Prioriza cenários com mais vitórias dos mandantes.':'Prioriza cenários com mais empates.';render()};
  $('#simulateScores').onclick=simulateScores;$('#scoreShowMore').onclick=renderScoreScenarios;
  async function shareState(button,label){const invalidRow=$('#scoreInputs .invalid-pair');if(invalidRow){$('#scorePanel').hidden=false;$('#toggleScorePanel').setAttribute('aria-expanded','true');$('#toggleScorePanel').classList.add('open');$('#scoreInputNotice').hidden=false;$('#scoreInputNotice').textContent='Há placar incompleto ou inválido. Complete os dois campos ou limpe o número digitado antes de compartilhar.';const fields=[...invalidRow.querySelectorAll('input')];(fields.find(field=>!field.value||!field.checkValidity())||fields[0]).focus();return}writeStateToUrl();const url=location.href;try{await navigator.clipboard.writeText(url);button.textContent='✓ Link copiado!';setTimeout(()=>button.textContent=label,1800)}catch{prompt('Copie seu link de palpites:',url)}}
  $('#share').onclick=()=>shareState($('#share'),'↗ Compartilhar palpites');
  $('#shareScores').onclick=()=>shareState($('#shareScores'),'↗ Compartilhar placares');
  $('#shareChoices').onclick=()=>shareState($('#shareChoices'),'↗ Compartilhar escolhas');
  const params=new URLSearchParams(location.search),urlWarnings=[];
  if(params.getAll('cai').length>1||params.getAll('fica').length>1||params.getAll('placares').length>1)urlWarnings.push('Parâmetro repetido no link.');
  const parseTeamParam=(name,target)=>{for(const id of (params.get(name)||'').split(',').filter(Boolean)){if(!Object.hasOwn(byId,id)){urlWarnings.push(`Clube desconhecido ignorado: ${id}.`);continue}if(target==='up'&&fixedDown.has(id)){urlWarnings.push(`${short[id]} permanece fixo no Z-4 e não pode ser salvo.`);continue}wishes[target].add(id)}};
  parseTeamParam('cai','down');parseTeamParam('fica','up');
  const fixtureKeys=new Set(matches.map(([h,a])=>`${h}-${a}`));
  for(const item of (params.get('placares')||'').split(',').filter(Boolean)){
    const colon=item.indexOf(':'),key=colon<0?'':item.slice(0,colon),value=colon<0?'':item.slice(colon+1),score=engine.parseExactScore(value);
    if(colon<0||item.indexOf(':',colon+1)>=0||!fixtureKeys.has(key)||!score){urlWarnings.push(`Placar inválido ignorado: ${item}.`);continue}
    if(exactScores[key])urlWarnings.push(`Placar duplicado para ${key}; foi mantido o último valor.`);
    exactScores[key]=score;
  }
  for(const id of wishes.down)if(wishes.up.delete(id))urlWarnings.push(`${short[id]} aparecia em “cai” e “fica”; prevaleceu “cai”.`);
  if(urlWarnings.length){$('#urlNotice').hidden=false;$('#urlNotice').textContent=`Algumas informações do link foram corrigidas ou ignoradas: ${urlWarnings.join(' ')}`}
  renderScoreInputs();
  if(Object.keys(exactScores).length){$('#scorePanel').hidden=false;$('#toggleScorePanel').setAttribute('aria-expanded','true');$('#toggleScorePanel').classList.add('open')}
  syncPicks();
})();
