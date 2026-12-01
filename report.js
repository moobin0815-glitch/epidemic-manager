// 결과 보고서 화면: 정책 시행·미시행 비교, 의료체계, 경제·사회, 타임라인, 판단, 학습, 전략 (섹션별로 이 파일에 모은다)
(function (root) {
  const $ = id => document.getElementById(id);
  const f = n => Math.round(n).toLocaleString('ko-KR');
  const pct = n => Math.round(n * 100) + '%';
  const card = (k, v, s, cls) => `<div class="rc ${cls || ''}"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s || ''}</div></div>`;
  const sec = (no, title, body) => `<section class="rp-sec"><h3><span>${no}</span>${title}</h3>${body}</section>`;
  const DISC = '※ 이 게임의 수치는 감염병의 실제 역학 예측값이 아니라 교육용 시뮬레이션 값입니다.';

  // 1. 최종 방역 성과 및 종합 평가: 6개 영역 등급과 근거, 평가 기준
  function secOverall(G, ev, gr) {
    const cls = g => (g.score >= 70 ? 'good' : g.score >= 55 ? 'warn' : 'bad');
    const cards = gr.list.map(g => `<div class="gc ${cls(g)}"><div class="gh"><b>${g.name}</b><span class="gl">${g.grade}</span></div><div class="gs">${g.score}점</div>
      <div class="gw">${g.why}</div><details><summary>평가 기준</summary><div class="gr">${g.rule}</div></details></div>`).join('');
    const chk = Object.values(ev.checks).map(k => `<span class="ck ${k.ok ? 'ok' : 'no'}">${k.ok ? '✔' : '✘'} ${k.label} <i>(${k.value})</i></span>`).join('');
    const w = Object.keys(gr.weights).map(k => gr.list.find(g => g.key === k).name + ' ' + gr.weights[k] + '%').join(' · ');
    return sec(1, '최종 방역 성과 및 종합 평가', `
      <div class="ov"><div class="ovg ${cls({ score: gr.overall })}">${gr.grade}</div><div><div class="ovt">종합 ${gr.overall}점</div><div class="rp-note">난이도 ${Levels.LEVELS[G.opts.level].name} · 시나리오 「${Levels.SCENARIOS[G.opts.scenario].name}」 · 가중치: ${w}</div></div></div>
      <div class="gcards">${cards}</div>
      <div class="cks">${chk}</div>
      <p class="rp-note">사망률은 두 가지로 봅니다. <b>실제 사망률</b> ${(ev.actualRate * 100).toFixed(1)}%(지금까지 사망자 ÷ 감염자), <b>예상 사망률</b> ${(ev.deathRate * 100).toFixed(1)}%(치료 중인 중증 환자의 예상 사망 포함, 성공 조건에 사용).</p>`);
  }

  // 2. 정책 시행·미시행 유행곡선 비교
  function secCompare(G, c) {
    const me = c.me, no = c.no, a = c.avert;
    const cls = a.everPct >= 0.5 ? 'good' : a.everPct >= 0.2 ? 'warn' : 'bad';
    return sec(2, '정책 시행 vs 미시행 유행곡선', `
      <p class="rp-note">같은 시드, 같은 첫 감염, 같은 변이·집단감염 일정으로 <b>정책을 하나도 쓰지 않았을 때</b>를 같은 시뮬레이션 알고리즘으로 계산했습니다. 확률적 요소는 달라질 수 있는 <b>1회 시뮬레이션</b>이라 정확한 예측이 아닌 비교 자료입니다.</p>
      <canvas id="rpA" class="chart big"></canvas>
      <div class="rp-grid">
        ${card('누적 감염자', `${f(me.everEnd)}명`, `미시행 ${f(no.everEnd)}명`, cls)}
        ${card('감염 억제', pct(Math.max(0, a.everPct)), `${f(Math.max(0, a.ever))}명 감소(미시행 대비)`, cls)}
        ${card('최대 동시 감염자', `${f(me.peakCur.v)}명`, `${me.peakCur.d}일차 · 미시행 ${f(no.peakCur.v)}명(${no.peakCur.d}일차)`)}
        ${card('정점 낮춤', pct(Math.max(0, a.peakPct)), '유행곡선 평탄화 정도')}
        ${card('누적 사망자', `${f(me.deadEnd)}명`, `미시행 ${f(no.deadEnd)}명`, me.deadEnd <= no.deadEnd ? 'good' : 'bad')}
      </div>
      <p class="rp-note">그래프의 "현재 감염자"는 숨은 감염을 포함한 <b>실제</b> 감염 인원입니다(게임 중 화면의 "확진 감염자"와 다릅니다). 세로선은 정책 효과가 시작된 날입니다.</p>`);
  }

  // 3. 의료체계 유지 성과: 중증 환자의 병상 수요와 병상(감염자 전체 수와는 직접 비교하지 않는다)
  function secMedical(G, c) {
    const me = c.me, no = c.no;
    const ovCls = me.overflowDays === 0 ? 'good' : me.overflowDays < 3 ? 'warn' : 'bad';
    return sec(3, '의료체계 유지 성과', `
      <p class="rp-note">전체 감염자가 아니라 <b>치료가 필요한 중증 환자(중증 대기 + 입원)</b>만 병상과 비교합니다.</p>
      <canvas id="rpB" class="chart big"></canvas>
      <div class="rp-grid">
        ${card('병상 초과 일수', `${me.overflowDays}일`, `미시행 ${no.overflowDays}일`, ovCls)}
        ${card('입원하지 못한 중증 환자', `${f(me.denied)}명`, `미시행 ${f(no.denied)}명`, me.denied === 0 ? 'good' : 'bad')}
        ${card('중증 수요율 최고', pct(me.peakDemand), `(중증+입원) ÷ 병상 · 미시행 ${pct(no.peakDemand)}`, me.peakDemand <= 0.85 ? 'good' : me.peakDemand <= 1 ? 'warn' : 'bad')}
        ${card('병상 가동률 최고', pct(me.peakUse), `입원 ÷ 병상 · 미시행 ${pct(no.peakUse)}`)}
        ${card('최대 중증 환자', `${f(me.peakSev.v)}명`, `${me.peakSev.d}일차 · 병상 ${f(me.bedsEnd)}개`)}
      </div>
      <p class="rp-note">병상 가동률은 실제로 입원한 사람의 비율이고, 중증 수요율은 입원 대기 환자까지 포함하므로 100%를 넘을 수 있습니다(100% 초과 = 병상 부족).</p>`);
  }

  // 4. 경제적·사회적 성과
  function secEcon(G, M) {
    return sec(4, '경제적·사회적 성과', `
      <canvas id="rpC" class="chart big"></canvas>
      <div class="rp-grid">
        ${card('경제지수', `${Math.round(M.econFinal)}`, `최저 ${Math.round(M.econMin)} · 평균 ${Math.round(M.econAvg)}`, M.econFinal >= 40 ? 'good' : 'bad')}
        ${card('시민 만족도', `${Math.round(M.satFinal)}`, `최저 ${Math.round(M.satMin)}`, M.satFinal >= 40 ? 'good' : 'bad')}
        ${card('시민 신뢰도', `${Math.round(M.trustFinal)}`, '최종')}
        ${card('강한 규제 시행일', `${M.strongDays}일`, '거리두기·휴교·이동제한·시설격리')}
        ${card('예산', `${f(M.spent)} 사용`, `남은 예산 ${f(M.left)}`)}
      </div>`);
  }

  // 5. 주요 정책 의사결정 타임라인
  function secTimeline(G, c, M) {
    const items = Analysis.timeline(G, c, M);
    return sec(5, '주요 정책 의사결정 타임라인', `<div class="tl2">${items.map(t => `<div class="tli ${t.kind}"><div class="tld">${t.day}일차</div><div class="tlt"><span>${t.icon}</span>${t.text}</div></div>`).join('')}</div>
      <p class="rp-note">🛡 정책 선택 · 🔍📈📉 상황 변화 · 📢🏛 사건 · 🚨 위기. 정책은 "선택한 날"과 "효과가 시작된 날"이 다를 수 있습니다. 위 그래프의 세로선은 효과 시작일입니다.</p>`);
  }

  // 6. 적절했던 판단 / 개선이 필요한 판단
  function secJudge(fb) {
    const li = (a, ic) => a.map(t => `<li>${ic} ${t}</li>`).join('');
    return sec(6, '적절했던 판단과 개선이 필요한 판단', `<div class="two"><div><h4 class="okh">적절했던 판단</h4><ul class="fl">${li(fb.good, '✔')}</ul></div><div><h4 class="noh">개선이 필요한 판단</h4><ul class="fl">${li(fb.bad, '⚠')}</ul></div></div>
      <p class="rp-note">이 피드백은 실제 기록에서 조건이 맞을 때만 만들어지며, 정책과 결과가 함께 나타난 것을 보여 줄 뿐 원인을 단정하지 않습니다.</p>`);
  }

  // 7. 핵심 학습 내용 정리
  function secLearn(G, c, M) {
    const L = Analysis.learning(G, c, M);
    return sec(7, '핵심 학습 내용 정리', `<div class="lrn">${L.map(x => `<div class="lc"><h4>${x.t}</h4><p class="le">${x.e}</p><p class="lm"><b>이번 플레이:</b> ${x.m}</p></div>`).join('')}</div>`);
  }

  // 8. 다음 플레이를 위한 전략 제안
  function secNext(fb) { return sec(8, '다음 플레이를 위한 전략 제안', `<ol class="fl">${fb.next.map(t => `<li>${t}</li>`).join('')}</ol>`); }

  function drawCharts(G, c) {
    const x1 = Math.max(10, c.days), ceil = Chart2.niceCeil;
    const curMax = Math.max(...c.me.cur, ...c.no.cur), sevMax = Math.max(...c.me.sev, ...c.no.sev, ...c.me.beds);
    const marks = c.marks;
    Chart2.draw($('rpA'), { title: '현재 감염자 수 (숨은 감염 포함)', xmin: 0, xmax: x1, ymax: ceil(curMax * 1.1), marks,
      series: [{ label: '정책 미시행', color: '#8a90b8', data: c.no.cur }, { label: '실제 플레이', color: '#ff8a5c', data: c.me.cur }] });
    { const h = G.hist; Chart2.draw($('rpC'), { title: '경제지수·시민 만족도·신뢰도', xmin: 0, xmax: x1, ymax: 100, marks,
      series: [{ label: '경제지수', color: '#ffd35a', data: h.map(x => x.econ) }, { label: '만족도', color: '#7be0a0', data: h.map(x => x.sat) }, { label: '신뢰도', color: '#5aa2ff', data: h.map(x => x.trust === undefined ? 60 : x.trust), noFill: true }], line: { value: 40, label: '기준 40', color: '#ff6b5e' } }); }
    Chart2.draw($('rpB'), { title: '중증 환자의 병상 수요 vs 병상', xmin: 0, xmax: x1, ymax: ceil(sevMax * 1.1), marks,
      series: [{ label: '병상(실제 플레이)', color: '#5aa2ff', data: c.me.beds, noFill: true }, { label: '미시행 중증', color: '#8a90b8', data: c.no.sev }, { label: '실제 중증', color: '#ff5470', data: c.me.sev }] });
  }

  function mount(G) {
    const c = Analysis.compare(G), M = Analysis.metrics(G, c), gr = Analysis.grades(G, c, M), fb = Analysis.feedback(G, c, M, gr), ev = Policy.evaluate(G);
    $('report').innerHTML = `<div class="rp">${secOverall(G, ev, gr)}${secCompare(G, c)}${secMedical(G, c)}${secEcon(G, M)}${secTimeline(G, c, M)}${secJudge(fb)}${secLearn(G, c, M)}${secNext(fb)}<p class="rp-disc">${DISC}</p></div>`;
    drawCharts(G, c);
    window.addEventListener('resize', () => drawCharts(G, c));
  }

  root.Report = { mount, DISC };
})(window);
