(() => {
  const {teams,matches}=window.LEAGUE_DATA;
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
  const relegationContenders=new Set(teams.slice(11).map(t=>t.id));
  function crest(id,scale=''){return `<span class="crest ${scale}" data-crest="${id}" aria-hidden="true"><span class="crest-letter">${id.slice(0,1)}</span></span>`}
  function teamButton(team,kind){const fixed=fixedDown.has(team.id);return `<button class="team-chip${fixed&&kind==='up'?' fixed-team':''}" data-team="${team.id}" data-kind="${kind}" aria-pressed="false"${fixed?' title="Rebaixado matematicamente — fixo no Z-4"':''}${fixed&&kind==='down'?' aria-disabled="true"':''}${fixed&&kind==='up'?' disabled':''}>${crest(team.id,'pick-crest')}<span>${esc(team.short)}</span>${fixed&&kind==='up'?'<span class="fixed-tag">CAIU</span>':''}<span class="pick-mark"></span></button>`}
  $('#downTeams').innerHTML=teams.map(t=>teamButton(t,'down')).join('');
  $('#upTeams').innerHTML=teams.map(t=>teamButton(t,'up')).join('');
  $('#fixtures').innerHTML=matches.map(([h,a])=>`<div class="fixture"><span class="fixture-team">${crest(h,'fixture-crest')}<span>${esc(short[h])}</span></span><b>×</b><span class="fixture-team">${crest(a,'fixture-crest')}<span>${esc(short[a])}</span></span></div>`).join('');
  function renderScoreInputs(){
    $('#scoreInputs').innerHTML=matches.map(([h,a])=>{const pair=exactScores[`${h}-${a}`]||['',''];return `<div class="score-fix-row"><span class="score-fix-team">${crest(h,'score-fix-crest')}${esc(short[h])}</span><label class="score-fix-input"><span class="sr-only">Gols do ${esc(short[h])}</span><input type="number" min="0" max="20" step="1" inputmode="numeric" placeholder="–" data-fixture="${h}-${a}" data-side="0" value="${pair[0]}" aria-label="Gols do ${esc(short[h])}"></label><b>×</b><label class="score-fix-input"><span class="sr-only">Gols do ${esc(short[a])}</span><input type="number" min="0" max="20" step="1" inputmode="numeric" placeholder="–" data-fixture="${h}-${a}" data-side="1" value="${pair[1]}" aria-label="Gols do ${esc(short[a])}"></label><span class="score-fix-team away">${esc(short[a])}${crest(a,'score-fix-crest')}</span></div>`}).join('');
    updateFreeMatchCount();
  }
  function updateFreeMatchCount(){const count=matches.filter(([h,a])=>!exactScores[`${h}-${a}`]).length;$('#scoreFreeMatchCount').textContent=count;$('#simulateScores').disabled=count===matches.length;}
  $('#scoreInputs').addEventListener('input',e=>{const input=e.target.closest('input[data-fixture]');if(!input)return;const key=input.dataset.fixture,fields=[...$('#scoreInputs').querySelectorAll(`input[data-fixture="${key}"]`)];if(fields.every(field=>field.value!==''&&field.checkValidity()))exactScores[key]=fields.map(field=>Number(field.value));else delete exactScores[key];updateFreeMatchCount();$('#scoreResults').hidden=true});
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
  const aiPicks=window.AI_PICKS||[];
  function aiLogo(pick,small=false){return `<span class="ai-logo-wrap${small?' ai-logo-small':''}" style="--ai-accent:${pick.color};--ai-wash:${pick.wash}"><img src="${pick.logo}" alt="" loading="lazy"><span class="ai-logo-fallback">${pick.name.slice(0,1)}</span></span>`}
  $('#aiPicker').innerHTML=aiPicks.map(pick=>`<button class="ai-choice" type="button" data-ai="${pick.id}" aria-pressed="false" style="--ai-accent:${pick.color};--ai-wash:${pick.wash}">${aiLogo(pick)}<span class="ai-choice-copy"><strong>${esc(pick.name)}</strong><small>${esc(pick.provider)} · 10 palpites</small></span><span class="ai-choice-cta">VER PROJEÇÃO →</span></button>`).join('');
  function setAiLogoFallback(scope){scope.querySelectorAll('.ai-logo-wrap img').forEach(img=>img.onerror=()=>img.closest('.ai-logo-wrap').classList.add('logo-fallback'))}
  setAiLogoFallback($('#aiPicker'));
  function projectedTable(pick){
    const table=teams.map(t=>({...t})),ix=Object.fromEntries(table.map((t,i)=>[t.id,i]));
    matches.forEach(([h,a])=>{const score=pick.scores[`${h}-${a}`];if(!score)return;const [gh,ga]=score,home=table[ix[h]],away=table[ix[a]];home.gf+=gh;home.ga+=ga;away.gf+=ga;away.ga+=gh;if(gh>ga){home.pts+=3;home.w+=1}else if(gh<ga){away.pts+=3;away.w+=1}else{home.pts+=1;away.pts+=1}home.gd=home.gf-home.ga;away.gd=away.gf-away.ga});
    return table.sort((a,b)=>b.pts-a.pts||b.w-a.w||b.gd-a.gd||b.gf-a.gf||teams.indexOf(a)-teams.indexOf(b));
  }
  function selectAi(id){
    const pick=aiPicks.find(item=>item.id===id);if(!pick)return;
    $('#aiPicker').querySelectorAll('.ai-choice').forEach(button=>{const active=button.dataset.ai===id;button.setAttribute('aria-pressed',active?'true':'false')});
    const table=projectedTable(pick),relegated=table.slice(16);$('#aiBoard').hidden=false;
    $('#aiSelectedModel').innerHTML=`<div class="ai-selected">${aiLogo(pick)}<div><strong>${esc(pick.name)} · tabela projetada</strong><small>${esc(pick.description)} — placares previstos para os 10 jogos.</small></div></div>`;setAiLogoFallback($('#aiSelectedModel'));
    $('#aiRelegatedCount').textContent=relegated.length;
    $('#aiZ4').innerHTML=relegated.map(team=>`<div class="ai-z4-team">${crest(team.id,'ai-z4-crest')}<span>${esc(short[team.id])}</span><b>CAIU</b></div>`).join('');
    $('#aiStandings').innerHTML=table.map((team,index)=>`<tr class="${index>=16?'relegated-row':''}"${index>=16?' title="Rebaixado nesta projeção"':''}><td class="rank-cell">${String(index+1).padStart(2,'0')}</td><td class="team-cell"><span class="club-cell">${crest(team.id,'table-crest')}${esc(short[team.id])}</span></td><td class="pts-cell">${team.pts}</td><td>${team.w}</td><td>${team.gd>0?'+':''}${team.gd}</td><td>${team.gf}</td></tr>`).join('');
    $('#aiScores').innerHTML=matches.map(([h,a])=>{const [gh,ga]=pick.scores[`${h}-${a}`]||[0,0];return `<div class="ai-score-row ${gh!==ga&&((gh>ga&&byId[a].pts>byId[h].pts)||(ga>gh&&byId[h].pts>byId[a].pts))?'upset':''}"><span class="ai-score-team">${crest(h,'ai-score-crest')}<span>${esc(short[h])}</span></span><b class="ai-score-result">${gh} × ${ga}</b><span class="ai-score-team">${crest(a,'ai-score-crest')}<span>${esc(short[a])}</span></span></div>`}).join('');
    $('#aiBoard').scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  $('#aiPicker').addEventListener('click',e=>{const button=e.target.closest('.ai-choice');if(button)selectAi(button.dataset.ai)});
  document.addEventListener('click',e=>{const b=e.target.closest('.team-chip');if(!b)return;const {team,kind}=b.dataset;if(fixedDown.has(team))return;const other=kind==='down'?'up':'down';if(wishes[kind].has(team))wishes[kind].delete(team);else{wishes[kind].add(team);wishes[other].delete(team)}syncPicks();$('#results').hidden=true});
  function syncPicks(){document.querySelectorAll('.team-chip').forEach(b=>{const on=wishes[b.dataset.kind].has(b.dataset.team);b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on?'true':'false')});$('#downCount').textContent=wishes.down.size;$('#upCount').textContent=wishes.up.size}
  $('#clear').onclick=()=>{wishes.down.clear();fixedDown.forEach(id=>wishes.down.add(id));wishes.up.clear();syncPicks();$('#results').hidden=true};
  $('#clearDown').onclick=()=>{wishes.down.clear();fixedDown.forEach(id=>wishes.down.add(id));syncPicks();$('#results').hidden=true};
  $('#clearUp').onclick=()=>{wishes.up.clear();syncPicks();$('#results').hidden=true};
  function projectedStandings(matchScores){
    const table=teams.map(t=>({...t}));const ix=Object.fromEntries(table.map((t,i)=>[t.id,i]));
    matches.forEach(([h,a],i)=>{const [goalsH,goalsA]=matchScores[i],home=table[ix[h]],away=table[ix[a]];home.gf+=goalsH;home.ga+=goalsA;away.gf+=goalsA;away.ga+=goalsH;if(goalsH>goalsA){home.pts+=3;home.w++}else if(goalsH<goalsA){away.pts+=3;away.w++}else{home.pts++;away.pts++}home.gd=home.gf-home.ga;away.gd=away.gf-away.ga});
    table.sort((a,b)=>b.pts-a.pts||b.w-a.w||b.gd-a.gd||b.gf-a.gf||teams.indexOf(a)-teams.indexOf(b));
    return table;
  }
  function compute(code,matchScores){
    const table=projectedStandings(matchScores);
    const relegated=new Set(table.slice(16).map(t=>t.id));
    if([...wishes.down].some(id=>!relegated.has(id))||[...wishes.up].some(id=>relegated.has(id)))return null;
    const results=code.split('').map(Number);let homes=0,draws=0;results.forEach(n=>n===0?homes++:n===1?draws++:null);
    const cutoffGap=table[15].pts-table[16].pts;
    return {code,matchScores,relegated:table.slice(16).map(t=>t.id),results,homes,draws,interesting:-cutoffGap,table};
  }
  function simulate(){
    scenarios=[];const buf=[];function visit(index,code,matchScores){if(index===matches.length){const s=compute(code,matchScores);if(s)buf.push(s);return}for(let n=0;n<3;n++){const o=outcomes[n];visit(index+1,code+n,[...matchScores,[o.home,o.away]])}}visit(0,'',[]);scenarios=buf;
    $('#results').hidden=false;$('#resultCount').textContent=scenarios.length.toLocaleString('pt-BR');
    const down=[...wishes.down].map(id=>short[id]),up=[...wishes.up].map(id=>short[id]);
    $('#resultSummary').textContent=scenarios.length?`${down.length?`Você quer ver ${down.join(', ')} no Z-4`: 'Sem rebaixamento escolhido'}${up.length?` e salvar ${up.join(', ')}`:''}. Veja os roteiros que realizam esse final.`:'Essas escolhas não podem acontecer juntas com a tabela atual.';
    $('#noResults').hidden=scenarios.length>0;shown=0;render();$('#results').scrollIntoView({behavior:'smooth',block:'start'});
    writeStateToUrl();
  }
  function writeStateToUrl(){const params=new URLSearchParams();if(wishes.down.size)params.set('cai',[...wishes.down].join(','));if(wishes.up.size)params.set('fica',[...wishes.up].join(','));const fixed=Object.entries(exactScores).map(([match,score])=>`${match}:${score.join('-')}`);if(fixed.length)params.set('placares',fixed.join(','));history.replaceState(null,'',location.pathname+(params.size?'?'+params:''))}
  function simulateScores(){
    if(!Object.keys(exactScores).length)return;
    const buf=[];
    function visit(index,code,scores){if(index===matches.length){const table=projectedStandings(scores);buf.push({code,scores,table,relegated:table.slice(16).map(t=>t.id)});return}const [h,a]=matches[index],pinned=exactScores[`${h}-${a}`];if(pinned){const outcome=pinned[0]>pinned[1]?0:pinned[0]<pinned[1]?2:1;visit(index+1,code+outcome,[...scores,pinned]);return}for(let n=0;n<3;n++){const outcome=outcomes[n];visit(index+1,code+n,[...scores,[outcome.home,outcome.away]])}}
    visit(0,'',[]);scoreScenarios=buf;scoreShown=0;$('#scoreResults').hidden=false;$('#scoreResultCount').textContent=scoreScenarios.length.toLocaleString('pt-BR');$('#scoreScenarioList').innerHTML='';renderScoreScenarios();writeStateToUrl();$('#scoreResults').scrollIntoView({behavior:'smooth',block:'start'});
  }
  function renderScoreScenarios(){const end=Math.min(scoreShown+scoreLimit,scoreScenarios.length);const batch=scoreScenarios.slice(scoreShown,end);$('#scoreScenarioList').insertAdjacentHTML('beforeend',batch.map((s,i)=>`<article class="score-scenario-card"><b class="score-scenario-number">#${(scoreShown+i+1).toString().padStart(2,'0')}</b><div class="score-scenario-content"><div class="scenario-label">Z-4 PROJETADO <span>${s.relegated.map(id=>`${crest(id,'label-crest')}${esc(short[id])}`).join(' · ')}</span></div><div class="score-scenario-matches">${s.scores.map(([gh,ga],j)=>{const [h,a]=matches[j],fixed=Boolean(exactScores[`${h}-${a}`]);return `<span class="score-scenario-match${fixed?' fixed-result':''}" title="${fixed?'Placar informado':'Resultado-base gerado'}">${esc(short[h])} <b>${gh}×${ga}</b> ${esc(short[a])}${fixed?'<small>FIXO</small>':''}</span>`}).join('')}</div></div></article>`).join(''));Object.entries(crestUrls).forEach(([id,url])=>showCrest(id,url));scoreShown=end;$('#scoreShowingCount').textContent=`Exibindo ${end.toLocaleString('pt-BR')} de ${scoreScenarios.length.toLocaleString('pt-BR')}`;$('#scoreShowMore').hidden=end>=scoreScenarios.length;}
  function render(){const mode=$('#sortResults').value;const list=[...scenarios];if(mode==='wins')list.sort((a,b)=>b.homes-a.homes);else if(mode==='draws')list.sort((a,b)=>b.draws-a.draws);else list.sort((a,b)=>b.interesting-a.interesting||a.code.localeCompare(b.code));const end=Math.min(shown+limit,list.length);const batch=list.slice(shown,end);$('#scenarioList').insertAdjacentHTML('beforeend',batch.map((s,i)=>`<article class="scenario-card"><div class="scenario-number">#${(shown+i+1).toString().padStart(2,'0')}</div><div class="scenario-main"><div class="scenario-label">NA DEGOLA <span>${s.relegated.map(id=>`${crest(id,'label-crest')}${esc(short[id])}`).join(' · ')}</span></div><div class="scenario-matches">${s.results.map((n,j)=>{const [h,a]=matches[j],[gh,ga]=s.matchScores[j],matters=relegationContenders.has(h)||relegationContenders.has(a);return `<span class="match-pill ${n===1?'draw':n===0?'home':'away'} ${matters?'relegation-match':'nonimpact-match'}" title="${esc(short[h])} ${gh} × ${ga} ${esc(short[a])}${matters?' — jogo na disputa do Z-4':' — este jogo não impacta o rebaixamento'}">${crest(h,'match-crest')}<b>${esc(short[h])}</b> ${gh}×${ga} <b>${esc(short[a])}</b>${crest(a,'match-crest')}${matters?'':'<small class="nonimpact-note">não impacta Z-4</small>'}</span>`}).join('')}</div></div><div class="scenario-stat"><b>${s.homes}</b><span>vitórias da casa</span></div></article>`).join(''));Object.entries(crestUrls).forEach(([id,url])=>showCrest(id,url));shown=end;$('#showingCount').textContent=`Exibindo ${end.toLocaleString('pt-BR')} de ${scenarios.length.toLocaleString('pt-BR')}`;$('#showMore').hidden=end>=list.length;$('#showMore').textContent=`Carregar mais cenários ↓`}
  $('#simulate').onclick=simulate;$('#showMore').onclick=render;$('#sortResults').onchange=()=>{shown=0;$('#scenarioList').innerHTML='';render()};
  $('#simulateScores').onclick=simulateScores;$('#scoreShowMore').onclick=renderScoreScenarios;
  async function shareState(button,label){writeStateToUrl();const url=location.href;try{await navigator.clipboard.writeText(url);button.textContent='✓ Link copiado!';setTimeout(()=>button.textContent=label,1800)}catch{prompt('Copie seu link de palpites:',url)}}
  $('#share').onclick=()=>shareState($('#share'),'↗ Compartilhar palpites');
  $('#shareScores').onclick=()=>shareState($('#shareScores'),'↗ Compartilhar placares');
  const params=new URLSearchParams(location.search);for(const id of (params.get('cai')||'').split(',').filter(Boolean))if(byId[id])wishes.down.add(id);for(const id of (params.get('fica')||'').split(',').filter(Boolean))if(byId[id])wishes.up.add(id);for(const item of (params.get('placares')||'').split(',').filter(Boolean)){const [key,value]=item.split(':'),score=value?.split('-').map(Number);if(matches.some(([h,a])=>`${h}-${a}`===key)&&score?.length===2&&score.every(n=>Number.isInteger(n)&&n>=0&&n<=20))exactScores[key]=score}for(const id of wishes.down)wishes.up.delete(id);renderScoreInputs();if(Object.keys(exactScores).length){$('#scorePanel').hidden=false;$('#toggleScorePanel').setAttribute('aria-expanded','true');$('#toggleScorePanel').classList.add('open')}syncPicks();
})();
