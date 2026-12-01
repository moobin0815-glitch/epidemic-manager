// 게임 화면 UI: 상단 지표, 구역 이름표, 정책 카드, 그래프, 소식창
(function (root) {
  const $ = id => document.getElementById(id);
  const ZONE_TEXT = { school: '학교', work: '회사', home: '주거지', hospital: '병원', grave: '묘지' };
  const dots = n => '●'.repeat(n) + '○'.repeat(3 - n);

  const state = { view: 'downtown', fac: null };

  function buildStatic() {
    $('legend').innerHTML = Model.STATES.map(s => `<span><i style="background:${City.COLORS[s]}"></i>${s} ${City.NAMES[s]}</span>`).join('') +
      '<span class="hid">※ 발밑 색 = 확진된 사람의 상태. 확진되지 않은 감염자는 건강한 사람처럼 보입니다</span>';
    $('distTabs').innerHTML = Districts.ORDER.map(d => `<button data-d="${d}">${Districts.DIST[d].name}</button>`).join('');
    document.querySelectorAll('#distTabs button').forEach(b => (b.onclick = () => { setView(b.dataset.d); window.__refresh && window.__refresh(); }));
    setView(state.view);
  }

  // 구역을 바꾸면 시설 이름표와 눌러 볼 수 있는 영역을 다시 만든다
  function setView(view) {
    state.view = view; state.fac = null;
    const items = Districts.DIST[view].items;
    $('labels').innerHTML = items.map((f, i) => {
      const c = Districts.cell(i), x = c.x / City.W * 100, y = c.y / City.H * 100;
      return `<div class="zl" id="zl-${f}" style="left:${x + 0.6}%;top:${y + 0.8}%">${Fac.NAMES[f]}</div>` +
        `<button class="fh" data-fac="${f}" style="left:${x}%;top:${y}%;width:${240 / City.W * 100}%;height:${100 / City.H * 100}%"></button>`;
    }).join('');
    document.querySelectorAll('.fh').forEach(b => (b.onclick = () => { state.fac = b.dataset.fac; window.__refresh && window.__refresh(); }));
    document.querySelectorAll('#distTabs button').forEach(b => b.classList.toggle('on', b.dataset.d === view));
  }

  // 구역 탭의 인원과 선택한 시설의 정보를 갱신
  function updateFac(G) {
    const key = G.model.day + ':' + JSON.stringify(G.flags || {});
    if (!G._st || G._stKey !== key) { G._st = Districts.stats(G.model, G.flags || {}); G._stKey = key; }
    const st = G._st;
    document.querySelectorAll('#distTabs button').forEach(b => {
      const d = b.dataset.d, n = Districts.DIST[d].items.reduce((s, f) => s + st[f].n, 0);
      b.textContent = `${Districts.DIST[d].name} (${Model.fmt(n)}명)`;
    });
    const f = state.fac;
    if (!f) { $('facInfo').innerHTML = '<div class="fi dim">시설을 눌러 이용 인원과 확진 현황을 확인해 보세요.</div>'; return; }
    const s = st[f], m = G.model, c = Model.counts(m), dd = Districts.DIST[Districts.FAC_DIST[f].d].name;
    const pct = s.n ? Math.round(s.conf / s.n * 100) : 0;
    const extra = f === 'hospital' ? `<br>중증 환자 ${Model.fmt(c.I2 + c.H)}명 / 병상 ${Model.fmt(m.beds)}개 (입원 ${Model.fmt(c.H)}명)` : f === 'grave' ? `<br>누적 사망 ${Model.fmt(c.D)}명` : '';
    $('facInfo').innerHTML = `<div class="fi"><b>${Fac.NAMES[f]}</b> <span class="dim">${dd}</span> · ${s.closed ? '<span class="no">운영 중단</span>' : '<span class="ok">운영 중</span>'}<br>
      지금 이곳 이용 인원 ${Model.fmt(s.n)}명 · 확진 감염자 ${Model.fmt(s.conf)}명${s.n ? ` (${pct}%)` : ''}${extra}<br><span class="dim">${Districts.FAC_NOTE[f] || ''}</span></div>`;
  }

  // kind: core(핵심 지표) / aux(보조 지표). tip: 마우스를 올리면 나오는 개념 설명. alert: 긴급하게 확인할 지표
  function card(k, v, s, cls, kind, tip, alert) { return `<div class="card ${kind || 'aux'} ${cls || ''} ${alert ? 'alert' : ''}" title="${tip || ''}"><div class="k">${kind === 'core' ? '★ ' : ''}${k}</div><div class="v">${v}</div><div class="s">${s || ''}</div></div>`; }

  function updateHud(G) {
    const m = G.model, c = Model.counts(m), seen = Model.confirmedNow(m), serious = c.I2 + c.H, est = G.rtEst, infected = Model.infectedNow(c) > 0;
    const dem = serious / Math.max(1, m.beds), use = c.H / Math.max(1, m.beds);
    const rtBad = infected && est.v > 1.3, bedBad = dem >= 0.85, budBad = G.budget < 5, ecoBad = G.econ < 45, satBad = G.sat < 45;
    $('hud').innerHTML =
      card('날짜', `${m.day + 1}일차`, Policy.isOver(G) ? '종료' : '종료일 미정', '', 'aux', '게임이 며칠째인지 보여 줍니다. 감염병이 언제 끝날지는 알 수 없습니다.') +
      card('확진 감염자', Model.fmt(seen) + '명', `누적 확진 ${Model.fmt(Model.confEver(m))}명 · 숨은 감염 있음`, '', 'core', '검사로 확진된 현재 감염자 수입니다. 확진되지 않은 숨은 감염자는 포함되지 않아 실제 감염자는 더 많을 수 있습니다.') +
      card('중증 수요 / 병상', `${Model.fmt(serious)} / ${Model.fmt(m.beds)}`, `수요율 ${Math.round(dem * 100)}% · 가동률 ${Math.round(use * 100)}%`, serious > m.beds ? 'bad' : serious >= m.beds * 0.8 ? 'warn' : '', 'core', '치료가 필요한 중증 환자(입원 대기 포함)와 병상 수입니다. 수요율 = (중증+입원) ÷ 병상, 가동률 = 입원 ÷ 병상. 수요가 병상을 넘으면 치료를 못 받는 환자가 생기고 사망 위험이 커집니다.', bedBad) +
      card('사망자', Model.fmt(c.D) + '명', `인구 ${Model.fmt(Model.P.N)}명`, c.D ? 'bad' : '', 'core', '지금까지 사망한 시민 수입니다.') +
      (infected ? card('추정 Rₜ', est.v.toFixed(1), `오차 ±${est.sd.toFixed(1)} · ${est.v >= 1 ? '증가 추세' : '감소 추세'}`, est.v >= 1.05 ? 'bad' : est.v < 0.95 ? 'good' : 'warn', 'core', '감염재생산지수: 감염자 한 명이 평균 몇 명에게 옮기는지(추정값, 오차 있음). 1보다 크면 유행이 커지고 작으면 줄어듭니다.', rtBad)
        : card('추정 Rₜ', '—', '감염자 없음', '', 'core', '감염재생산지수: 감염자 한 명이 평균 몇 명에게 옮기는지. 감염자가 생기면 표시됩니다.')) +
      card('예산', Math.round(G.budget), '매일 수입 +' + Math.round((2 + G.econ / 30) * Mood.incomeMul(G) * (G.incomeMul || 1)), budBad ? 'warn' : '', 'aux', '정책에 쓰는 돈입니다. 위기 때 쓸 예산이 없으면 필요한 정책을 못 쓸 수 있습니다. 매일 경제 상태에 따라 수입이 생깁니다.', budBad) +
      card('경제지수', Math.round(G.econ), '40 이상 유지', G.econ < 40 ? 'bad' : G.econ < 55 ? 'warn' : '', 'aux', '도시 경제의 건강도입니다. 강한 규제와 큰 유행은 경제를 떨어뜨립니다. 성공 조건: 마지막에 40 이상.', ecoBad) +
      card('시민 만족도', Math.round(G.sat), `협조도 ${Math.round(G.comply * 100)}%`, G.sat < 40 ? 'bad' : G.sat < 55 ? 'warn' : '', 'aux', '시민이 방역 정책에 만족하는 정도입니다. 낮아지면 협조도가 떨어져 같은 정책의 효과가 줄어듭니다. 성공 조건: 마지막에 40 이상.', satBad);
    // 긴급 상황: 먼저 확인할 지표와 이유
    const al = [];
    if (bedBad) al.push(`🚨 중증 수요율 ${Math.round(dem * 100)}%: 병상이 곧 모자랍니다. 병상 확충·생활치료센터·의료진 파견, 환자 증가를 늦추는 정책을 확인하세요.`);
    if (rtBad) al.push(`🚨 추정 Rₜ ${est.v.toFixed(1)}: 유행이 빠르게 커지고 있습니다. 접촉이나 전파 확률을 줄이고 검사·추적으로 숨은 감염을 찾는 정책을 확인하세요.`);
    if (budBad) al.push('⚠ 예산이 거의 없습니다. 위기 때 쓸 정책 비용을 확보해야 합니다.');
    if (ecoBad || satBad) al.push(`⚠ ${ecoBad ? '경제지수' : '시민 만족도'}가 기준(40) 가까이 내려갔습니다. 규제의 강도와 기간을 점검하세요.`);
    $('alertBar').innerHTML = al.map(t => `<div class="al">${t}</div>`).join('');
  }

  // 민심 지표 줄: 신뢰도·공포도·경제 불안·언론 우호도·정치적 부담
  function meter(name, v, good, hint) {
    const cls = good === 'high' ? (v >= 55 ? 'good' : v >= 35 ? 'warn' : 'bad') : good === 'low' ? (v <= 30 ? 'good' : v <= 55 ? 'warn' : 'bad') : (v >= 25 && v <= 60 ? 'good' : v <= 75 ? 'warn' : 'bad');
    return `<div class="mt ${cls}" title="${hint}"><span>${name}</span><div class="mtb"><i style="width:${Math.round(v)}%"></i></div><b>${Math.round(v)}</b></div>`;
  }
  function updateMood(G) {
    $('effects').innerHTML = Mood.status(G).map(s => `<div class="ef ${s.c}">${s.t}</div>`).join('');
    $('hud2').innerHTML = meter('신뢰도', G.trust, 'high', '시민이 정부를 믿는 정도. 협조도의 바탕입니다') + meter('공포도(위험 인식)', G.fear, 'mid', '시민이 느끼는 위험. 적당하면 협조가 높지만 너무 낮으면 방심, 너무 높으면 패닉입니다. 실제 위험과 다릅니다') +
      meter('경제 불안', G.econFear, 'low', '생계에 대한 불안. 높으면 만족도가 깎입니다') + meter('언론 우호도', G.media, 'high', '언론이 방역을 보는 시선') + meter('정치적 부담', G.politic, 'low', '높을수록 완화 압박 같은 정치적 사건이 늘어납니다') +
      meter('방역 피로', G.fatigue, 'low', '규제가 길어질수록 쌓입니다. 높으면 협조도가 떨어지고 정치적 부담이 커집니다') + meter('실제 위험도', Mood.realRisk(G), 'low', '병상 부담·전파 추세·치명도로 본 감염병의 실제 위험. 시민의 공포(위험 인식)와 별개입니다');
  }

  // 정책이 감염 모형의 어떤 요소를 바꾸는지(효과 크기는 공개하지 않는다)
  function mechOf(P) {
    const fx = P.fx || {}, out = [];
    if (fx.mult) { const t = ['school', 'work', 'home'].filter(g => fx.mult[g] < 1).map(g => ({ school: '학교', work: '직장', home: '주거' }[g])); out.push(`접촉 횟수 ↓ (${t.join('·')})`); }
    if (fx.mask) out.push('접촉당 전파 확률 ↓');
    if (fx.isolate) out.push('확진자의 전파 기회 ↓');
    if (fx.test) out.push('숨은 감염자 발견 ↑');
    if (fx.trace) out.push('접촉자 추적으로 발견 ↑');
    if (fx.bedsTemp || P.onStart === 'beds') out.push('의료 수용 능력 ↑');
    if (fx.vaccRate) out.push('감수성 인구 ↓ (면역 형성)');
    if (P.onStart === 'therapy') out.push('중증·사망 위험 ↓');
    if (P.onStart === 'subsidy') out.push('경제·만족도 회복');
    if (fx.comply) out.push('시민 협조도 ↑');
    if (P.onStart === 'open') out.push('신뢰·협조 ↑');
    return out.join(' · ');
  }

  function policyCard(G, id, locked, sel, left) {
    const P = Policy.BY_ID[id], picked = sel.p.includes(id), reason = Policy.why(G, id, picked ? left + Mood.costOf(G, id) : left);
    const ok = !reason && !locked, cost = Mood.costOf(G, id), extra = Mood.extraCost(G, id), dp = P.strong ? Mood.delayP(G) : 0;
    const timing = (P.delay ? `효과까지 ${P.delay}일` : '즉시') + (P.dur > 1 ? ` · ${P.dur}일 유지` : '');
    const warn = reason === '국회 제동' ? '<div class="w">🏛 정치적 부담으로 국회가 제동을 걸었습니다</div>' : (dp > 0 ? `<div class="w">⚠ 정치적 부담: 시행 지연 ${Math.round(dp * 100)}%${extra ? ` · 정치 비용 +${extra}` : ''}</div>` : '');
    return `<button class="pol ${picked ? 'sel' : ''}" data-id="${id}" ${ok || picked ? '' : 'disabled'}>
      <div class="cat">${Policy.CATS[P.cat]}${P.strong ? ' · 강한 규제' : ''}</div><div class="n">${P.name}${reason ? ` <i>(${reason})</i>` : ''}</div>${G.hint && Levels.suggest(G)[id] ? `<div class="tip">💡 추천: ${Levels.suggest(G)[id]}</div>` : ''}<div class="d">${P.desc}</div><div class="mech">작동 원리: ${mechOf(P)}</div>
      <div class="m">경제 부담 ${dots(P.eco)}<br>시민 불만 ${dots(P.sa)}</div>${warn}
      <div class="c">예산 ${cost}${extra ? ` (+${extra})` : ''} · ${timing}</div></button>`;
  }

  function updatePolicies(G, onPick, locked, sel) {
    const agCost = sel.a != null ? G.agenda.choices[sel.a].cost : 0;
    const spent = agCost + sel.p.reduce((s, id) => s + Mood.costOf(G, id), 0), left = G.budget - spent;
    $('prompt').textContent = Policy.isOver(G) ? '유행이 끝났습니다.' : `상시 대책 (여러 개 선택 가능) — 오늘 선택 비용 ${spent} / 예산 ${Math.round(G.budget)}`;
    $('policies').innerHTML = G.offer.map(id => policyCard(G, id, locked, sel, left)).join('');
    $('tools').innerHTML =
      `<button class="tool" data-id="wait" ${locked ? 'disabled' : ''}>상시 대책 모두 취소</button>` +
      `<button class="tool" data-id="reroll" ${locked || G.budget < Policy.REROLL_COST ? 'disabled' : ''}>다른 선택지 보기 (예산 ${Policy.REROLL_COST})</button>` +
      `<button class="tool" data-id="advice" ${locked || G.budget < Policy.ADVICE_COST ? 'disabled' : ''}>전문가 자문 (예산 ${Policy.ADVICE_COST})</button>`;
    document.querySelectorAll('.pol, .tool, .agc').forEach(b => (b.onclick = () => onPick(b.dataset.id)));
    const act = G.running.filter(r => r.to >= G.model.day + 1);
    $('activeBar').innerHTML = act.length ? '진행 중: ' + act.map(r => {
      const P = r.custom ? {} : Policy.BY_ID[r.id], d = G.model.day + 1;
      return `<span class="chip ${r.from > d ? 'wait' : r.to - d + 1 <= 1 ? 'exp' : ''}">${r.name || P.name} ${r.from > d ? `(${r.from - d}일 뒤 시작)` : r.to - d + 1 <= 1 ? '(오늘 끝남)' : `(${r.to - d + 1}일 남음)`}</span>`;
    }).join('') : '진행 중인 정책 없음 (아무 대응도 없는 상태)';
  }

  // 오늘의 안건: 선택지마다 성공 확률과 눈에 보이는 결과를 보여 준다
  const agCostTotal = (G, sel) => (sel.a != null ? G.agenda.choices[sel.a].cost : 0) + sel.p.reduce((s, id) => s + Mood.costOf(G, id), 0);
  function updateAgenda(G, locked, sel) {
    const ag = G.agenda;
    if (Policy.isOver(G) || !ag) { $('agenda').innerHTML = ''; $('goRow').innerHTML = ''; return; }
    $('agenda').innerHTML = `<div class="ag"><div class="ag-h">📋 오늘의 안건 <span>${G.model.day + 1}일차</span></div>
      <div class="ag-t">${ag.title}</div><div class="ag-d">${ag.text}</div>
      ${ag.choices.map((c, i) => {
        const can = c.cost + sel.p.reduce((s, id) => s + Mood.costOf(G, id), 0) <= G.budget && !locked;
        return `<button class="agc ${sel.a === i ? 'sel' : ''}" data-id="ag:${i}" ${can ? '' : 'disabled'}>
          <div class="agc-n">${c.label}${c.cost ? ` <i>(예산 ${c.cost})</i>` : ''}</div>${c.desc ? `<div class="agc-d">${c.desc}</div>` : ''}
          <div class="agc-r">성공 ${c.p}%: ${Agenda.fmt(c.ok)}${c.p < 100 ? ` / 실패: ${Agenda.fmt(c.fail)}` : ''}</div></button>`;
      }).join('')}</div>`;
    const polName = sel.p.length ? sel.p.map(id => Policy.BY_ID[id].name).join(', ') : '없음';
    const ready = sel.a != null && !locked && (agCostTotal(G, sel) <= G.budget);
    const st = Policy.stable(G), d = G.model.day + 1, keep = G.running.filter(r => !r.custom && r.from <= d && r.to >= d);
    const tip = st.ok ? `안정기입니다. 현재 정책을 유지하며 최대 3일을 한꺼번에 진행합니다(안건은 보류, 긴급 상황이 생기면 자동 중단).${st.expiring.length ? ' 곧 끝나는 정책: ' + st.expiring.join(', ') : ''}` : `3일 진행은 안정기에만 가능합니다: ${st.why[0]}`;
    $('goRow').innerHTML = `<button class="go" data-id="go" ${ready ? '' : 'disabled'}>${sel.a == null ? '먼저 오늘의 안건을 선택하세요' : '하루 진행 ▶'}</button>
      <button class="go3" data-id="go3" ${st.ok && !locked ? '' : 'disabled'} title="${tip}">⏩ 3일 진행(안정기)</button>
      <div class="go-s">안건: ${sel.a != null ? ag.choices[sel.a].label : '미선택'} · 새로 고른 상시 대책: ${polName}<br>유지 중인 정책 ${keep.length}개${st.expiring.length ? ` (곧 끝남: ${st.expiring.join(', ')})` : ''} · ${st.ok ? '⏩ 3일 진행 가능' : '3일 진행 불가: ' + st.why[0]}</div>`;
    document.querySelectorAll('.agc, .go, .go3').forEach(b => (b.onclick = () => window.__pick(b.dataset.id)));
  }

  // ---- 그래프: 기간 선택과 자동 축 ----
  const NICE_LIST = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000];
  const lowerNice = v => { const i = NICE_LIST.indexOf(v); return i > 0 ? NICE_LIST[i - 1] : v; };
  state.chart = { range: 'all', zoom: 1 };

  // 축 최대값: 데이터가 넘치면 다음 눈금으로 늘리고, 한참 작아졌을 때만 한 단계씩 천천히 줄인다
  function autoMax(G, key, dataMax, min) {
    G.axis = G.axis || {};
    let cur = G.axis[key] || min;
    const need = dataMax * 1.15;
    if (need > cur) cur = Chart2.niceCeil(need);
    else if (need < cur * 0.35 && cur > min) cur = Math.max(min, lowerNice(cur), Chart2.niceCeil(Math.max(need * 1.6, min)));
    G.axis[key] = cur;
    return cur;
  }

  function xRange(G) {
    const day = G.model.day, r = state.chart.range;
    if (r === 'all') return [0, Math.max(14, day + 2)];
    return [Math.max(0, day - r), Math.max(day + 1, r)];
  }

  function chartControls() {
    const c = state.chart, on = (cond) => (cond ? 'on' : '');
    $('chartCtl').innerHTML = `<span>기간</span>` +
      [['all', '전체'], [14, '최근 14일'], [7, '최근 7일']].map(([v, t]) => `<button class="${on(c.range === v)}" data-r="${v}">${t}</button>`).join('') +
      `<span>세로축</span><button class="${on(c.zoom === 1)}" data-z="1">자동</button><button data-z="in">확대 ＋</button><button data-z="out">축소 －</button>`;
    document.querySelectorAll('#chartCtl button').forEach(b => (b.onclick = () => {
      if (b.dataset.r) c.range = b.dataset.r === 'all' ? 'all' : +b.dataset.r;
      if (b.dataset.z === '1') c.zoom = 1; else if (b.dataset.z === 'in') c.zoom = Math.min(8, c.zoom * 2); else if (b.dataset.z === 'out') c.zoom = Math.max(0.25, c.zoom / 2);
      window.__refresh && window.__refresh();
    }));
  }

  function updateCharts(G) {
    const log = G.model.log, U = Model.P.UNIT, [x0, x1] = xRange(G), day = G.model.day, zoom = state.chart.zoom;
    const win = arr => arr.filter((_, i) => i >= Math.floor(x0) && i <= x1);
    const conf = log.map(l => l.confCur * U), sev = log.map(l => (l.c.I2 + l.c.H) * U);
    const first = log.findIndex(l => l.confCur > 0);
    const marks = first >= 0 ? [{ day: first, label: '첫 확진' }] : [];
    Chart2.draw($('chartA'), { title: '확진 감염자 수 (숨은 감염은 보이지 않음)', xmin: x0, xmax: x1, ymax: autoMax(G, 'A', Math.max(0, ...win(conf)), 10) / zoom, marks,
      series: [{ label: '확진 감염자(명)', color: '#ff8a5c', data: conf }] });
    // 중증 환자 그래프는 병상 수가 축을 정하지 않는다. 병상은 가동률 막대로 따로 보여 준다
    const beds = G.model.beds * U;
    Chart2.draw($('chartB'), { title: '중증 환자 수 (I2 + 입원)', xmin: x0, xmax: x1, ymax: autoMax(G, 'B', Math.max(0, ...win(sev)), 10) / zoom, marks,
      series: [{ label: '중증 환자(명)', color: '#ff5470', data: sev }], line: { value: beds, label: '병상 ' + Model.fmt(G.model.beds), color: '#5aa2ff' } });
    const c = Model.counts(G.model), pct = Math.round((c.I2 + c.H) / Math.max(1, G.model.beds) * 100);
    const cls = pct >= 85 ? 'bad' : pct >= 50 ? 'warn' : 'good';
    $('bedGauge').innerHTML = `<div class="bg ${cls}"><div class="bgt">중증 수요율 <b>${pct}%</b> <span>병상 가동률 ${Math.round(c.H / Math.max(1, G.model.beds) * 100)}% (입원 ${Model.fmt(c.H)}명 ÷ 병상 ${Model.fmt(G.model.beds)}개) · 중증+대기 ${Model.fmt(c.I2 + c.H)}명</span></div><div class="bgb"><i style="width:${Math.min(100, pct)}%"></i></div></div>`;
    chartControls();
  }

  function news(text, cls) { $('news').insertAdjacentHTML('afterbegin', `<p class="${cls || ''}">${text}</p>`); }

  function dayReport(G, r) {
    const day = G.model.day;
    const pn = r.ids && r.ids.length ? r.ids.map(id => Policy.BY_ID[id].name).join(' + ') : '새 대책 없음';
    news(`<b>${day}일차</b> · ${pn} · 새 확진 ${Model.fmt(r.newConf - (G.lastConf || 0))}명`);
    G.lastConf = r.newConf;
    if (r.agenda) news(`📋 안건 「${r.agenda.title}」 → ${r.agenda.label}: ${r.agenda.ok ? '성공' : '실패'}. ${r.agenda.msg}`, r.agenda.ok ? 'g' : 'w');
    r.starts.forEach(s => news(`▶ ${Policy.BY_ID[s.id].name} 시행 시작.${s.text ? ' ' + s.text : ''}`, 'g'));
    r.events.forEach(e => news('📢 ' + e.text, e.cls));
    (r.notes || []).forEach(e => news('🏛 ' + e.text, e.cls));
    if (r.vacc) news(`백신 접종으로 ${Model.fmt(r.vacc)}명이 면역을 얻었습니다.`, 'g');
    if (r.denied) news(`⚠ 병상이 부족해 중증 환자 ${Model.fmt(r.denied)}명이 입원하지 못했습니다!`, 'w');
    if (r.newDead) news(`사망자 ${Model.fmt(r.newDead)}명이 발생했습니다.`, 'w');
    // 여러 정책이 함께 시행 중일 때는 개별 효과를 단정하지 않고 복합적 변화로 설명한다
    if (day >= 6 && day % 3 === 0 && Model.infectedNow(Model.cached(G.model)) > 0) {
      const act = G.running.filter(x => !x.custom && x.from <= day && x.to >= day), a = G.hist[day - 3], b = G.hist[day];
      if (act.length >= 2 && a && b && a.rt != null && b.rt != null)
        news(`📊 최근 3일 추정 Rₜ ${a.rt.toFixed(1)} → ${b.rt.toFixed(1)}. 시행 중인 정책 ${act.length}개(${act.map(x => Policy.BY_ID[x.id].name).join(', ')})와 시민의 자발적 행동, 면역자·감염자 변화가 함께 작용한 결과이며, 정책별 효과를 따로 떼어 말하기는 어렵습니다.`);
    }
  }

  // 통계 탭: 경제지수·시민 만족도 추이와 요약
  function renderStats(G) {
    Paper.render(G);
    const h = G.hist, [x0, x1] = [0, Math.max(14, G.model.day + 2)];
    Chart2.draw($('chartC'), { title: '경제지수와 시민 만족도 추이', xmin: x0, xmax: x1, ymax: 100,
      series: [{ label: '경제지수', color: '#ffd35a', data: h.map(x => x.econ) }, { label: '시민 만족도', color: '#7be0a0', data: h.map(x => x.sat) }],
      line: { value: 40, label: '기준선 40', color: '#ff6b5e' } });
    const m = G.model, c = Model.counts(m);
    $('statsBox').innerHTML = `<div class="box"><h3>현재 현황</h3>
      확진 감염자 ${Model.fmt(Model.confirmedNow(m))}명 · 누적 확진 ${Model.fmt(Model.confEver(m))}명 · 사망 ${Model.fmt(c.D)}명 · 병상 ${Model.fmt(m.beds)}개<br>
      병상 초과 ${m.overflowDays}일 · 최대 확진 동시 ${Model.fmt(Math.max(...m.log.map(l => l.confCur)))}명 · 예산 ${Math.round(G.budget)}</div>`;
  }

  // 기록 탭: 날짜별로 고른 정책과 있었던 일
  function renderRecord(G) {
    const rows = (G.timeline || []).slice().reverse().map(t => {
      const P = t.id === 'wait' ? '지켜보기' : Policy.BY_ID[t.id].name;
      const extra = [].concat(t.agenda ? ['안건 「' + t.agenda.title + '」 → ' + t.agenda.label + ' (' + (t.agenda.ok ? '성공' : '실패') + ')'] : [], t.events, t.starts.map(id => Policy.BY_ID[id].name + ' 시행 시작'), t.denied ? ['병상 부족으로 입원 못 한 환자 ' + t.denied + '명'] : [], t.dead ? ['사망 ' + t.dead + '명'] : []);
      return `<div class="rec-row"><b>${t.day}일차</b><div>선택: ${P}${extra.length ? '<br><span style="color:var(--dim)">' + extra.join(' / ') + '</span>' : ''}</div></div>`;
    }).join('');
    $('pane-record').innerHTML = `<div class="box"><h3>나의 선택과 있었던 일</h3>${rows || '아직 기록이 없습니다.'}</div>`;
  }

  root.UI = { setView, updateFac, state, updateMood, updateAgenda, renderStats, renderRecord, buildStatic, updateHud, updatePolicies, updateCharts, news, dayReport, $ };
})(window);
