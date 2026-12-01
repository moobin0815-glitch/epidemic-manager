// 게임 진행: 시작 화면 -> 정책 선택(끝나는 날 비공개) -> 결과 화면
let G = null, city = null, locked = false, loopOn = false;
let sel = { a: null, p: [] }; // 오늘 고른 안건 선택지와 상시 대책(여러 개)

function startGame() {
  const opts = window.__opts || {};
  G = Policy.newGame(null, opts);
  G.noTut = !!opts.skipTut; G.tutTab = false;
  locked = false; sel = { a: null, p: [] };
  UI.$('news').innerHTML = '';
  { const L = Levels.LEVELS[G.opts.level], S = Levels.SCENARIOS[G.opts.scenario]; if (G.opts.level !== 'normal' || G.opts.scenario !== 'basic') UI.news(`🎮 난이도 ${L.name} · 시나리오 「${S.name}」: ${S.brief}${S.hint ? ' 💡 ' + S.hint : ''}`); }
  UI.news('인구 ' + Model.fmt(Model.P.N) + '명 도시의 방역을 맡았습니다. 아직 확진자는 한 명도 없습니다. 감염병이 언제, 어디서 들어올지는 아무도 모릅니다. 지금부터 예방 정책을 준비하세요.');
  Screens.show('game');
  showTab('home');
  if (!city) { city = City.createCity(UI.$('city')); UI.buildStatic(); }
  if (!loopOn) { loopOn = true; (function loop() { if (G && tab === 'home') { city.draw(G.model, UI.state.view, G.flags || {}); const hz = UI.$('zl-hospital'); if (hz) hz.textContent = '병원 ' + Model.fmt(Model.counts(G.model).H) + '/' + Model.fmt(G.model.beds); } requestAnimationFrame(loop); })(); }
  refresh();
}

let tab = 'home';

function showTab(name) {
  tab = name; if (name !== 'home') G.tutTab = true;
  ['home', 'react', 'stats', 'record'].forEach(t => {
    UI.$('pane-' + t).classList.toggle('hidden', t !== name);
  });
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  renderTab();
}

function renderTab() {
  if (tab === 'home') UI.updateCharts(G);
  else if (tab === 'react') React.render(G);
  else if (tab === 'stats') UI.renderStats(G);
  else UI.renderRecord(G);
  UI.$('dot').classList.toggle('hidden', !G.reactUnseen);
}

function refresh() {
  Tutorial.render(G, sel);
  UI.updateFac(G);
  UI.updateHud(G);
  UI.updateMood(G);
  UI.updateAgenda(G, locked, sel);
  UI.updatePolicies(G, pick, locked, sel);
  renderTab();
}

function pick(id) {
  if (locked || Policy.isOver(G)) return;
  if (id === 'reroll') { Policy.reroll(G); sel.p = sel.p.filter(id => G.offer.includes(id)); refresh(); return; }
  if (id === 'advice') {
    const t = Policy.advise(G);
    if (t) UI.news('🧑‍⚕️ 전문가 자문: ' + t + ' <span style="color:var(--dim)">(틀릴 수도 있습니다)</span>');
    refresh(); return;
  }
  if (id === 'wait') { sel.p = []; refresh(); return; }
  if (id === 'go3') { advance3(); return; }
  if (id.startsWith('ag:')) { sel.a = +id.slice(3); refresh(); return; }
  if (id !== 'go') { sel.p = sel.p.includes(id) ? sel.p.filter(x => x !== id) : sel.p.concat(id); refresh(); return; }
  if (sel.a == null) return;
  locked = true;
  const r = Policy.playDay(G, sel.p, sel.a);
  if (!r) { locked = false; UI.news('예산이 부족해 이 조합은 실행할 수 없습니다.', 'w'); refresh(); return; }
  sel = { a: null, p: [] };
  UI.dayReport(G, r);
  const rx = React.add(G, r);
  Paper.add(G, r, rx);
  G.timeline.push({ day: G.model.day, id: r.id, ids: r.ids, events: r.events.map(e => e.text), evt: r.events.map(e => e.type), starts: r.starts.map(x => x.id), denied: r.denied, dead: r.newDead, agenda: r.agenda });
  refresh();
  if (Policy.isOver(G)) { setTimeout(() => Screens.showResult(G, startGame), 1800); return; }
  setTimeout(() => { locked = false; refresh(); }, 600); // 시민이 움직이는 모습을 잠깐 보여 준다
}
// 안정기 3일 진행: 현재 정책을 유지하며 지켜본다. 긴급 상황이 생기면 즉시 멈춘다
function advance3() {
  if (locked || Policy.isOver(G) || !Policy.stable(G).ok) return;
  const ALERT = ['variant', 'lethal', 'cluster', 'import', 'community', 'deathSurge', 'firstConf', 'firstSevere', 'firstDeath'];
  UI.news('⏩ 안정기라 현재 정책을 유지하며 3일을 진행합니다(안건은 보류).');
  let stop = '';
  for (let i = 0; i < 3 && !Policy.isOver(G); i++) {
    if (i > 0) { const st = Policy.stable(G); if (!st.ok) { stop = st.why[0]; break; } }
    const r = Policy.playDay(G, [], null); if (!r) break;
    UI.dayReport(G, r); const rx = React.add(G, r); Paper.add(G, r, rx);
    G.timeline.push({ day: G.model.day, id: r.id, ids: r.ids, events: r.events.map(e => e.text), evt: r.events.map(e => e.type), starts: r.starts.map(x => x.id), denied: r.denied, dead: r.newDead, agenda: null });
    if (r.events.some(e => ALERT.includes(e.type)) || r.denied) { stop = '긴급 상황 발생'; break; }
  }
  if (stop) UI.news('⛔ 자동 진행을 중단했습니다: ' + stop, 'w');
  sel = { a: null, p: [] }; refresh();
  if (Policy.isOver(G)) setTimeout(() => Screens.showResult(G, startGame), 1800);
}
window.__menu = () => Screens.showStart(startGame);
window.__pick = pick;
window.__refresh = () => G && refresh();

document.querySelectorAll('#tabs button').forEach(b => (b.onclick = () => G && showTab(b.dataset.tab)));
window.addEventListener('resize', () => G && renderTab());
Screens.showStart(() => Intro.run(startGame));
