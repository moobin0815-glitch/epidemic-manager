// 오늘의 신문: 매일 1면 헤드라인과 분야별 기사, 사설, 만평을 만들고 지난 호를 넘겨 볼 수 있게 한다
(function (root) {
  const D = PaperData, $ = id => document.getElementById(id);
  const WEATHER = ['☀ 맑음', '⛅ 구름 조금', '☁ 흐림', '🌧 비', '❄ 쌀쌀함'];
  const pick = (G, a) => a[Math.floor(G.rnd() * a.length)];
  const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] != null ? v[k] : '');

  function testingOn(G) {
    const d = G.model.day;
    return G.running.some(r => r.id === 'test' && r.from <= d && r.to >= d);
  }

  function add(G, r, reactEntry) {
    const m = G.model, c = Model.counts(m), ever = Model.confEver(m);
    G.papers = G.papers || [];
    if (!G.paperName) G.paperName = pick(G, ReactData.PAPERS);
    const prevEver = G.paperPrevEver || 0, newConf = Math.max(0, ever - prevEver);
    G.paperPrevEver = ever;
    const serious = c.I2 + c.H, ratio = serious / m.beds;
    const SCL = Model.P.SCALE || 1;
    const v = { n: Model.fmt(Model.confirmedNow(m)), new: Model.fmt(newConf), serious: Model.fmt(serious), beds: Model.fmt(m.beds), econ: Math.round(G.econ), sat: Math.round(G.sat), dead: Model.fmt(c.D), day: m.day,
      pol: r.id === 'wait' ? '지켜보기' : Policy.BY_ID[r.id].name };

    const confTier = testingOn(G) && newConf > 0 && G.rnd() < 0.6 ? 'test' : newConf === 0 ? 'quiet' : newConf <= 3 * SCL ? 'low' : newConf <= 8 * SCL ? 'mid' : 'surge';
    const medTier = r.denied ? 'full' : ratio >= 0.85 ? 'critical' : ratio >= 0.45 ? 'tense' : 'calm';
    const ecoTier = G.econ >= 70 ? 'good' : G.econ >= 50 ? 'mid' : G.econ >= 40 ? 'weak' : 'crisis';
    const arts = [
      { sec: '확진·검사', ...(() => { const late = (G.adapt || 0) > 0.45, a = pick(G, (late ? D.CONF_LATE : D.CONF)[confTier]); return (!late && (G.adapt || 0) < 0.25 && newConf > 0) ? { ...a, t: '[속보] ' + a.t } : a; })() },
      { sec: '의료 현장', ...pick(G, D.MED[medTier]) },
      { sec: '경제·민생', ...pick(G, D.ECO[ecoTier]) }
    ];
    if (r.agenda) arts.unshift({ sec: '오늘의 결정', t: `「${r.agenda.title}」 ${r.agenda.ok ? '결정 성과' : '결정 논란'}`, b: `방역 책임자는 "${r.agenda.label}"을(를) 택했다. ${r.agenda.msg}` });
    const active = G.running.filter(x => x.from <= m.day && x.to >= m.day && !x.custom).slice(0, 3);
    arts.push({ sec: '정책 점검', t: active.length ? '시행 중인 정책, 현장 반응은' : '시행 중인 정책 없어…"대응 공백" 우려',
      b: active.length ? active.map(x => D.POL[x.id]).join(' ') : '현재 유지되는 방역 정책이 없다. 감염병이 언제 끝날지는 알 수 없는 만큼 전문가들은 대응 전략을 세워야 한다고 말했다.' });

    const est = G.rtEst.v;
    const edKey = (Mood.tone(G) === 'critical' && est > 1.0) || est > 1.15 ? 'urgent' : Mood.tone(G) === 'friendly' && est < 1.0 ? 'hopeful' : G.econ < 50 ? 'livelihood' : G.sat < 50 ? 'trust' : est < 0.9 ? 'hopeful' : 'long';
    const mood = (ratio >= 0.85 || r.denied || G.econ < 40) ? 'bad' : ratio >= 0.45 || est > 1.05 ? 'tense' : 'calm';
    const tone = Mood.tone(G), T = D.TONE[tone], situationGood = est < 0.95 && ratio < 0.6 && !r.denied;
    const toneLine = T.tag.length || T.good ? (situationGood ? T.good : T.bad) : '';
    const key = reactEntry.key, leadT = key === 'agenda' && r.agenda ? `방역 책임자는 「${r.agenda.title}」 안건에서 "${r.agenda.label}"을(를) 선택했다. 결과는 ${r.agenda.ok ? '기대대로 이어졌다' : '기대와 다르게 흘러갔다'}.` : (D.LEAD[key] || D.LEAD._policy);
    // 기사별 삽화: 주제 키로 장면을 정하고, 지표(병상 여유 등)에 따라 장면이 바뀐다
    const SC = Scenes.specFor;
    const sceneKey = { '오늘의 결정': 'agenda', '확진·검사': { test: 'test', surge: 'surge', mid: 'cluster', low: 'trace', quiet: 'wait' }[confTier],
      '의료 현장': { full: 'bedfull', critical: 'bedfull', tense: 'equip', calm: 'beds' }[medTier], '경제·민생': { good: 'subsidy', mid: 'hours', weak: 'ecolow', crisis: 'ecolow' }[ecoTier],
      '정책 점검': active.length ? active[0].id : 'wait' };
    const head = SC(key, G, r), cap = SceneData.CAP[head.bg][head.sev];
    G.papers.push({
      day: m.day, paper: G.paperName, weather: pick(G, WEATHER), tone, head: reactEntry.head + (T.tag.length ? ' ' + pick(G, T.tag) : ''), lead: fill(leadT, v) + (toneLine ? ' ' + toneLine : ''),
      sub: SceneData.SUB[key] || SceneData.SUB.agenda, gov: SceneData.GOV[key] || SceneData.GOV.agenda, scene: head, caption: cap,
      crowd: { text: reactEntry.comments[0].text, nick: reactEntry.comments[0].nick },
      arts: arts.slice(0, 5).map(a => ({ sec: a.sec, t: fill(a.t, v), b: fill(a.b, v), scene: SC(sceneKey[a.sec] || 'wait', G, r) })),
      edit: (e => ({ t: fill(e.t, v), b: fill(e.b, v) }))(pick(G, D.EDIT[edKey])), cartoon: pick(G, D.CARTOON[mood]),
      comments: reactEntry.comments.slice(0, 2).map(x => ({ nick: x.nick, text: x.text }))
    });
    G.paperView = G.papers.length - 1;
  }

  function render(G) {
    const list = G.papers || [], i = G.paperView == null ? list.length - 1 : G.paperView, p = list[i];
    if (!p) { $('paperBox').innerHTML = '<div class="box">첫 정책을 고르면 오늘의 신문이 발행됩니다.</div>'; return; }
    $('paperBox').innerHTML = `<div class="np">
      <div class="np-mast"><b>${p.paper}</b><span>제 ${p.day}호 · ${p.day}일차 · ${p.weather}</span></div>
      <div class="np-nav"><button id="npPrev" ${i ? '' : 'disabled'}>◀ 이전 호</button><span>${p.day}일차 신문 (${i + 1}/${list.length})</span><button id="npNext" ${i < list.length - 1 ? '' : 'disabled'}>다음 호 ▶</button></div>
      <div class="np-head">${p.head}</div><div class="np-sub">${p.sub}</div>
      <div class="np-main"><figure><canvas class="np-img" data-i="h"></canvas><figcaption>${p.caption}</figcaption></figure>
        <div><div class="np-lead">${p.lead}</div><div class="np-gov">정부 입장 <b>${p.gov}</b></div><div class="np-gov cm">시민 반응 <b>“${p.crowd.text}” — ${p.crowd.nick}</b></div></div></div>
      <div class="np-grid">${p.arts.map((a, k) => `<div class="np-art"><canvas class="np-img sm" data-i="${k}"></canvas><div class="np-sec">${a.sec}</div><h4>${a.t}</h4><p>${a.b}</p></div>`).join('')}</div>
      <div class="np-edit"><h4>${p.edit.t}</h4><p>${p.edit.b}</p></div>
      <div class="np-toon">${p.cartoon}</div>
      <div class="np-cm"><b>독자 한마디</b> ${p.comments.map(c => `<span>“${c.text}” — ${c.nick}</span>`).join('')}</div></div>`;
    document.querySelectorAll('#paperBox canvas.np-img').forEach(cv => Scenes.draw(cv, cv.dataset.i === 'h' ? p.scene : p.arts[+cv.dataset.i].scene));
    $('npPrev').onclick = () => { G.paperView = i - 1; render(G); };
    $('npNext').onclick = () => { G.paperView = i + 1; render(G); };
  }

  root.Paper = { add, render };
})(window);
