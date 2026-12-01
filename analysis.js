// 결과 분석: 실제 플레이와 같은 조건의 '정책 미시행' 시뮬레이션(G.shadowGame)을 비교한다. 모든 수치는 시뮬레이션 기록에서 가져온다.
(function (root) {
  const U = () => Model.P.UNIT;
  const SHORT = { mask: '마스크', vent: '환기', test: '검사', trace: '추적', homeiso: '자가격리', facility: '시설격리', hours: '거리두기', school: '휴교', remote: '재택', lockdown: '이동제한',
    beds: '병상 확충', center: '치료센터', staff: '의료진', vaccine: '백신', therapy: '치료제', subsidy: '지원금', campaign: '홍보', open: '정보공개' };
  const GROUP = { hours: 'dist', school: 'dist', remote: 'dist', lockdown: 'dist' }; // 거리두기 계열은 한 표시로 묶는다

  // 피크(값, 날)
  function peak(arr) { let v = 0, d = 0; arr.forEach((x, i) => { if (x > v) { v = x; d = i; } }); return { v, d }; }

  function scenario(m) {
    const log = m.log, u = U();
    const cur = log.map(l => l.cur * u), sev = log.map(l => (l.c.I2 + l.c.H) * u), hosp = log.map(l => l.c.H * u);
    const last = log[log.length - 1];
    return { cur, sev, hosp, beds: log.map(l => l.beds * u), ever: log.map(l => l.ever * u), dead: log.map(l => l.c.D * u),
      peakCur: peak(cur), peakSev: peak(sev), everEnd: last.ever * u, deadEnd: last.c.D * u, overflowDays: m.overflowDays, denied: m.denied * u, bedsEnd: last.beds * u,
      // 병상 가동률(입원/병상)과 중증 수요율(중증+입원/병상)은 다른 값이다
      peakUse: Math.max(...log.map(l => l.c.H / Math.max(1, l.beds))), peakDemand: Math.max(...log.map(l => (l.c.I2 + l.c.H) / Math.max(1, l.beds))) };
  }

  // 정책 시행 표시: 효과가 시작되는 날 기준, 같은 종류는 처음 한 번만, 최대 6개
  function marks(G) {
    const out = [], seen = new Set();
    G.plog.slice().sort((a, b) => a.from - b.from).forEach(p => {
      const key = GROUP[p.id] || p.id;
      if (seen.has(key) || out.length >= 6 || !SHORT[p.id]) return;
      seen.add(key); out.push({ day: p.from, label: GROUP[p.id] ? '거리두기' : SHORT[p.id], id: p.id });
    });
    return out;
  }

  function compare(G) {
    const me = scenario(G.model), no = scenario(G.shadowGame.model);
    return { days: G.model.day, me, no, marks: marks(G),
      avert: { ever: no.everEnd - me.everEnd, everPct: no.everEnd > 0 ? 1 - me.everEnd / no.everEnd : 0, dead: no.deadEnd - me.deadEnd, peakPct: no.peakCur.v > 0 ? 1 - me.peakCur.v / no.peakCur.v : 0 } };
  }

  // ---- 플레이 기록에서 뽑은 지표 ----
  const SUPPRESS = ['mask', 'vent', 'test', 'trace', 'homeiso', 'facility', 'hours', 'school', 'remote', 'lockdown'];
  const STRONG = ['hours', 'school', 'lockdown', 'facility'];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function metrics(G, c) {
    const log = G.model.log, plog = G.plog, days = G.model.day, N = Model.P.N, u = U();
    const firstConf = log.findIndex(l => l.confCur > 0);
    const acts = plog.filter(p => SUPPRESS.includes(p.id)), firstAct = acts.length ? Math.min(...acts.map(p => p.picked)) : null;
    const surge = log.findIndex((l, i) => i > Math.max(0, firstConf) && l.rt > 1.3 && l.cur * u >= 100);
    const sevRatio = log.findIndex(l => (l.c.I2 + l.c.H) / Math.max(1, l.beds) >= 0.5);
    const firstOv = log.findIndex(l => l.ov > 0);
    const bedActs = plog.filter(p => ['beds', 'center', 'staff'].includes(p.id)), firstBed = bedActs.length ? Math.min(...bedActs.map(p => p.picked)) : null;
    const pk = c.me.peakCur, decline = (() => { for (let i = pk.d + 1; i < log.length; i++) if (log[i].cur * u < 0.6 * pk.v) return i; return null; })();
    const strongOn = day => plog.some(p => STRONG.includes(p.id) && p.from <= day && p.to >= day);
    let hold = 0, release = null;
    if (decline != null) { for (let d = decline; d <= days; d++) { if (strongOn(d)) hold++; else if (release == null) release = d; } }
    const strongDays = (() => { let n = 0; for (let d = 1; d <= days; d++) if (strongOn(d)) n++; return n; })();
    const h = G.hist, econs = h.map(x => x.econ), sats = h.map(x => x.sat);
    return { firstConf, firstAct, surge, sevRatio, firstOv, firstBed, decline, hold, release, strongDays, days, N, u,
      testBefore: plog.some(p => (p.id === 'test' || p.id === 'trace') && (surge < 0 || p.picked <= surge)),
      econFinal: G.econ, econMin: Math.min(...econs), econAvg: econs.reduce((s, x) => s + x, 0) / econs.length,
      satFinal: G.sat, satMin: Math.min(...sats), trustFinal: G.trust, spent: G.spent + G.spentTools, left: G.budget,
      hearing: G.lastHearing != null, resign: !!G.resignShown, fired: G.fired, rtMax: Math.max(...log.map(l => l.rt)), usedIds: [...new Set(plog.map(p => p.id))] };
  }

  // ---- 6개 영역 등급: 점수(0~100)와 근거, 기준표 ----
  const letter = s => (s >= 85 ? 'A' : s >= 70 ? 'B' : s >= 55 ? 'C' : s >= 40 ? 'D' : 'F');
  const fm = n => Math.round(n).toLocaleString('ko-KR');
  const pc = n => Math.round(n * 100) + '%';

  function grades(G, c, M) {
    const me = c.me, no = c.no, av = c.avert, out = [];
    // 1 감염 확산 억제
    const small = no.everEnd < 0.02 * M.N;
    const s1 = small ? clamp(100 - 100 * me.everEnd / (0.3 * M.N), 0, 100) : clamp(av.everPct / 0.8 * 100, 0, 100);
    out.push({ key: 'spread', name: '감염 확산 억제', score: s1,
      why: small ? `정책 없이도 크게 번지지 않는 조건이었습니다. 누적 감염은 ${fm(me.everEnd)}명입니다.` : `정책 미시행 시 누적 감염 ${fm(no.everEnd)}명 → 실제 ${fm(me.everEnd)}명(${pc(Math.max(0, av.everPct))} 감소), 최대 동시 감염 ${pc(Math.max(0, av.peakPct))} 감소.`,
      rule: '누적 감염자를 정책 미시행 시뮬레이션과 비교해 감소율 80% 이상이면 100점, 그 아래는 비례(0%면 0점).' });
    // 2 의료체계 유지
    const s2 = clamp(100 - Math.min(60, me.overflowDays * 6) - clamp((me.peakDemand - 0.85) * 60, 0, 30), 0, 100);
    out.push({ key: 'medical', name: '의료체계 유지', score: s2,
      why: `병상이 모자란 날 ${me.overflowDays}일, 입원하지 못한 중증 환자 ${fm(me.denied)}명, 중증 수요율 최고 ${pc(me.peakDemand)}(미시행 ${pc(no.peakDemand)}, 병상 초과 ${no.overflowDays}일).`,
      rule: '100점에서 병상 부족 하루당 6점(최대 60점), 중증 수요율이 85%를 넘으면 초과분에 비례해 최대 30점을 뺍니다.' });
    // 3 경제적 피해 최소화
    const s3 = 0.5 * M.econFinal + 0.3 * M.econMin + 0.2 * M.econAvg;
    out.push({ key: 'econ', name: '경제적 피해 최소화', score: s3,
      why: `경제지수 최종 ${Math.round(M.econFinal)}, 최저 ${Math.round(M.econMin)}, 평균 ${Math.round(M.econAvg)}. 강한 규제를 쓴 날은 ${M.strongDays}일입니다.`,
      rule: '경제지수 점수 = 최종 50% + 최저 30% + 평균 20%.' });
    // 4 시민 신뢰·만족도
    const s4 = 0.4 * M.satFinal + 0.3 * M.trustFinal + 0.3 * M.satMin;
    out.push({ key: 'trust', name: '시민 신뢰·만족도', score: s4,
      why: `만족도 최종 ${Math.round(M.satFinal)}(최저 ${Math.round(M.satMin)}), 신뢰도 최종 ${Math.round(M.trustFinal)}${M.hearing ? ', 국회 청문회를 겪음' : ''}${M.fired ? ', 도중에 직을 잃음' : ''}.`,
      rule: '점수 = 만족도 최종 40% + 신뢰도 최종 30% + 만족도 최저 30%.' });
    // 5 예산 운용 효율
    const E = Math.max(0, av.ever) / Math.max(1, M.spent), leftFrac = M.left / Math.max(1, M.spent + M.left);
    let s5 = av.ever <= 0 ? 15 : clamp(100 * Math.log10(1 + E) / Math.log10(1 + 1000), 0, 100);
    if (leftFrac > 0.6) s5 = Math.max(0, s5 - 10);
    out.push({ key: 'budget', name: '예산 운용 효율', score: s5,
      why: `예산 ${fm(M.spent)} 사용으로 미시행 대비 감염 ${fm(Math.max(0, av.ever))}명 감소(예산 1당 ${fm(E)}명). 남은 예산 ${fm(M.left)}${leftFrac > 0.6 ? '(대부분 쓰지 않음)' : ''}.`,
      rule: '효율 = (미시행 대비 감염 감소 인원) ÷ (사용한 예산). 예산 1당 1,000명 감소를 100점으로 로그 척도로 환산하고, 예산의 60% 넘게 남기면 10점 감점.' });
    // 6 정책 시행 시기
    const delay = M.firstConf < 0 ? 0 : M.firstAct == null ? 99 : Math.max(0, M.firstAct - M.firstConf);
    const sA = delay >= 99 ? 0 : clamp(100 - 10 * Math.max(0, delay - 1), 0, 100), sB = clamp(100 - 6 * M.hold, 0, 100);
    out.push({ key: 'timing', name: '정책 시행 시기', score: 0.6 * sA + 0.4 * sB,
      why: `${M.firstConf >= 0 ? `첫 확진 ${M.firstConf}일차, ` : ''}첫 방역 정책 ${M.firstAct == null ? '시행 없음' : M.firstAct + '일차'}${delay < 99 && M.firstConf >= 0 ? `(${delay <= 0 ? '확진 전 또는 같은 날' : delay + '일 뒤'})` : ''}. ${M.decline != null ? `확산이 줄어든 ${M.decline}일차 이후 강한 규제를 ${M.hold}일 더 유지.` : '확산 감소 시점은 뚜렷하지 않음.'}`,
      rule: '점수 = 대응 속도 60% + 완화 시기 40%. 대응 속도는 첫 확진 후 첫 정책까지 1일 지연까지 만점, 하루 늦을 때마다 10점 감점. 완화 시기는 확산이 줄어든 뒤 강한 규제를 유지한 날 1일당 6점 감점.' });
    const w = { spread: 25, medical: 25, econ: 15, trust: 15, budget: 10, timing: 10 };
    const overall = out.reduce((s, g) => s + g.score * w[g.key], 0) / 100;
    out.forEach(g => { g.grade = letter(g.score); g.score = Math.round(g.score); });
    return { list: out, overall: Math.round(overall), grade: letter(overall), weights: w };
  }

  // ---- 맞춤형 피드백: 실제 기록 조건에서만 문장이 만들어지고, 원인을 단정하지 않는다 ----
  function feedback(G, c, M, gr) {
    const me = c.me, no = c.no, av = c.avert, good = [], bad = [], next = [];
    const D = n => `${n}일차`;
    if (M.firstConf >= 0 && M.firstAct != null) {
      const d = M.firstAct - M.firstConf;
      if (d <= 2) good.push(`첫 확진(${D(M.firstConf)}) ${d <= 0 ? '전후로' : d + '일 안에'} 방역 정책을 시작했습니다(${D(M.firstAct)}). 감염이 작을 때 시작한 것이 정점이 낮아진 결과(미시행 대비 ${pc(Math.max(0, av.peakPct))})와 함께 나타났습니다.`);
      else if (d >= 5) bad.push(`첫 확진(${D(M.firstConf)}) 이후 첫 방역 정책은 ${D(M.firstAct)}에 시행되어 ${d}일이 걸렸습니다. 그 사이 감염이 커지는 시기와 겹쳤을 수 있습니다.`);
    } else if (M.firstConf >= 0 && M.firstAct == null) bad.push('감염이 시작된 뒤에도 거리두기·검사·마스크 같은 방역 정책을 한 번도 선택하지 않았습니다.');
    if (M.firstBed != null) {
      const early = (M.firstOv < 0 || M.firstBed < M.firstOv);
      if (early && me.overflowDays <= 2) good.push(`${D(M.firstBed)}에 병상 관련 대책(확충·치료센터·의료진)을 마련해 병상 초과를 ${me.overflowDays}일로 줄였습니다(미시행 ${no.overflowDays}일).`);
      else if (M.sevRatio >= 0 && M.firstBed > M.sevRatio + 3) bad.push(`중증 수요가 병상의 절반에 이른 ${D(M.sevRatio)}보다 ${M.firstBed - M.sevRatio}일 늦은 ${D(M.firstBed)}에 병상 대책을 시작했습니다.`);
    } else if (me.overflowDays > 0) bad.push(`병상 확충·치료센터·의료진 파견을 한 번도 쓰지 않았고 병상이 모자란 날이 ${me.overflowDays}일 있었습니다.`);
    if (M.surge >= 0) {
      const resp = G.plog.filter(p => SUPPRESS.includes(p.id) && p.picked >= M.surge - 2 && p.picked <= M.surge + 3);
      if (resp.length) good.push(`감염재생산지수가 1.3을 넘은 ${D(M.surge)} 무렵에 ${[...new Set(resp.map(p => Analysis.SHORT[p.id]))].join('·')} 정책을 선택했습니다.`);
      else bad.push(`감염재생산지수가 1.3을 넘은 ${D(M.surge)} 전후 며칠 동안 새로운 억제 정책이 없었습니다(실제 값 기준 분석).`);
      if (!M.testBefore) bad.push('검사·추적 없이 지내서 숨은 감염을 찾을 기회가 적었습니다. 화면의 확진자 수와 실제 감염자는 달랐습니다.');
    }
    if (M.decline != null) {
      if (M.hold >= 6) bad.push(`확산이 줄어든 ${D(M.decline)} 이후에도 강한 규제를 ${M.hold}일 유지했고, 같은 기간 경제지수 최저는 ${Math.round(M.econMin)}였습니다.`);
      else if (M.strongDays > 0 && M.release != null) good.push(M.release > M.decline ? `확산이 줄어든 ${D(M.decline)} 이후 ${D(M.release)}에 강한 규제를 풀었습니다. 완화가 비교적 빨랐습니다.` : `확산이 줄어든 ${D(M.decline)} 무렵에는 이미 강한 규제를 푼 상태였습니다.`);
    }
    if (me.overflowDays === 0 && M.firstOv < 0) good.push('게임 내내 병상이 모자라지 않았습니다.');
    if (M.econMin < 40) bad.push(`경제지수가 ${Math.round(M.econMin)}까지 내려갔습니다. 강한 규제(${M.strongDays}일)나 장기 정책의 누적 비용과 겹쳤습니다.`);
    if (M.hearing || M.fired) bad.push(`정치적 부담이 커져 ${M.fired ? '직을 잃었습니다' : '청문회를 겪었습니다'}. 효과가 있는 정책이어도 경제 피해와 규제 피로가 쌓이면 정치적 압박이 커질 수 있습니다.`);
    if (M.left / Math.max(1, M.spent + M.left) > 0.6) bad.push(`예산의 ${pc(M.left / Math.max(1, M.spent + M.left))}를 쓰지 못했습니다. 위기 때 쓸 수 있는 예산이 남아 있었을 수 있습니다.`);
    if (!good.length) good.push('뚜렷하게 효과를 확인할 수 있는 판단은 이번 기록에서 많지 않았습니다. 아래 전략을 참고해 다시 도전해 보세요.');
    if (!bad.length) bad.push('기록상 눈에 띄는 개선점은 없었습니다. 난이도를 높이거나 다른 시드로 도전해 보세요.');
    // 다음 플레이 전략: 가장 낮은 영역 3개에 대한 제안(수치는 이번 기록에서 가져옴)
    const NEXT = {
      spread: `확산 억제가 약했습니다(미시행 대비 ${pc(Math.max(0, av.everPct))} 감소). 감염이 작을 때 검사·추적과 마스크로 시작하고, 감염재생산지수가 오르면 접촉을 줄이는 정책을 겹쳐 보세요.`,
      medical: `중증 수요율이 최고 ${pc(me.peakDemand)}였습니다. 환자 곡선이 오르기 전에 병상을 늘리고, 정점을 낮추는 정책을 병상 확충과 함께 쓰세요.`,
      econ: `경제지수가 최저 ${Math.round(M.econMin)}였습니다. 강한 규제는 필요한 시기에만 쓰고, 마스크·검사·추적 같은 저비용 정책으로 대체하거나 지원금을 활용해 보세요.`,
      trust: `만족도·신뢰도가 낮았습니다(최저 ${Math.round(M.satMin)}). 정보 공개·홍보로 신뢰를 쌓고, 규제 피로가 커지기 전에 완화 시점을 정하세요.`,
      budget: `예산 효율이 낮았습니다. 효과가 큰 정책에 예산을 집중하고, 남는 예산은 위기가 오기 전에 병상·검사에 투자하세요.`,
      timing: `정책 시행 시기가 아쉬웠습니다. 첫 확진 직후 바로 대응하고, 확산이 줄어들면 강한 규제를 서둘러 풀어 보세요.`
    };
    gr.list.slice().sort((a, b) => a.score - b.score).slice(0, 3).filter(g => g.score < 85).forEach(g => next.push(NEXT[g.key]));
    if (!next.length) next.push('모든 영역이 안정적이었습니다. 고급 난이도나 특수 시나리오에 도전해 보세요.');
    return { good, bad, next };
  }

  // ---- 주요 정책 의사결정 타임라인(시간순): 정책 선택·효과 시작, 상황 변화, 사건 ----
  const EV = { variant: '새 변이 확인', lethal: '치명률 높은 변이 확인', cluster: '집단감염 발생', import: '해외 유입 감염 추가', community: '지역사회 감염 확인', firstSevere: '첫 중증 환자 발생',
    firstDeath: '첫 사망자 발생', deathSurge: '사망자 급증', fake: '가짜뉴스 확산', protest: '소상공인 시위', equip: '병원 장비 고장' };
  function timeline(G, c, M) {
    const out = [], u = U(), N = Model.P.N, seen = new Set();
    const add = (day, kind, icon, text) => out.push({ day, kind, icon, text });
    if (M.firstConf >= 0) add(M.firstConf, 'sit', '🔍', '첫 확진자 확인');
    G.plog.slice().sort((a, b) => a.picked - b.picked).forEach(p => {
      const first = !seen.has(p.id); seen.add(p.id);
      if (!first && !STRONG.includes(p.id)) return; // 같은 정책의 재시행은 강한 규제만 표시
      const nm = BY_NAME(p.id), lag = p.from > p.picked ? ` (효과는 ${p.from}일차부터${p.delayed ? ', 정치적 부담으로 지연' : ''})` : '';
      add(p.picked, 'pol', '🛡', `${nm} ${first ? '시행' : '재시행'}${lag}`);
    });
    G.timeline.forEach(t => {
      (t.evt || []).forEach(ty => { if (EV[ty] && !(ty === 'import' && t.day === G.introDay)) add(t.day, 'ev', '📢', EV[ty]); });
      if (t.agenda && (t.agenda.id === 'hearing' || t.agenda.id === 'resign')) add(t.day, 'ev', '🏛', t.agenda.id === 'hearing' ? '국회 청문회' : '사퇴 요구');
    });
    if (M.surge >= 0) add(M.surge, 'sit', '📈', `감염재생산지수 1.3 초과(실제 값)`);
    add(c.me.peakCur.d, 'sit', '⛰', `최대 동시 감염자 ${Math.round(c.me.peakCur.v).toLocaleString('ko-KR')}명`);
    if (c.me.peakSev.v > 0) add(c.me.peakSev.d, 'sit', '🏥', `중증 환자 최대 ${Math.round(c.me.peakSev.v).toLocaleString('ko-KR')}명`);
    if (M.firstOv >= 0) add(M.firstOv, 'bad', '🚨', '병상 부족 시작(입원 못 한 중증 환자 발생)');
    if (M.decline != null) add(M.decline, 'sit', '📉', '확산세 감소(최고치의 60% 미만)');
    if (M.decline != null && M.release != null && M.strongDays > 0 && M.release > M.decline) add(M.release, 'pol', '🔓', '강한 규제 모두 해제');
    add(M.days, 'sit', '🏁', G.fired ? (G.fired === 'fired' ? '방역 책임자 해임' : '방역 책임자 사퇴') : '대응 종료');
    const order = { sit: 0, ev: 1, pol: 2, bad: 3 };
    out.sort((a, b) => a.day - b.day || order[a.kind] - order[b.kind]);
    return out;
  }
  const BY_NAME = id => (PolicyData.BY_ID[id] || { name: id }).name;

  // ---- 학습 내용 정리: 이번 플레이에서 겪은 상황을 개념과 연결 ----
  function learning(G, c, M) {
    const P = Model.P, log = G.model.log, me = c.me, no = c.no, av = c.avert, mid = r => (r[0] + r[1]) / 2;
    const pkL = log[me.peakCur.d] || log[log.length - 1], u = U();
    const hidden = pkL.cur > 0 ? Math.max(0, (pkL.cur - pkL.confCur) / pkL.cur) : 0;
    const rtLast = log[log.length - 1].rt, rtBelow = log.filter((l, i) => i > Math.max(0, M.firstConf) && l.cur * u >= 100 && l.rt < 1).length;
    const delays = G.plog.filter(p => p.from > p.picked).map(p => `${BY_NAME(p.id)} ${p.from - p.picked}일`).slice(0, 3);
    const f = n => Math.round(n).toLocaleString('ko-KR');
    return [
      { t: '감염재생산지수 (Rₜ)', e: '감염자 한 명이 평균 몇 명에게 옮기는지입니다. 접촉 수 × 접촉당 전파 확률 × 감염 가능 기간 × 감수성자 비율로 정해지고, 1보다 크면 유행이 커지고 작으면 줄어듭니다.',
        m: `이번 플레이에서 실제 Rₜ의 최대값은 ${M.rtMax.toFixed(1)}였고, 감염이 퍼진 동안 Rₜ가 1 미만이던 날은 ${rtBelow}일이었습니다. 마지막 날 Rₜ는 ${rtLast.toFixed(2)}입니다(감수성자가 줄어도 Rₜ가 내려가므로, 정책 효과와 구분해서 봐야 합니다).` },
      { t: 'SEIR와 확장 구획 모형', e: '감수성자(S) → 노출자(E) → 감염자(I) → 회복자(R)가 기본입니다. 이 게임은 E를 전파 불가(E1)와 전파 가능(E2)으로, I를 경증(I1)과 중증(I2)으로 나누고 입원(H)과 사망(D)을 더했습니다.',
        m: `최대 동시 감염 시점(${me.peakCur.d}일차)에 E1 ${f(pkL.c.E1 * u)}명, E2 ${f(pkL.c.E2 * u)}명, 경증 ${f(pkL.c.I1 * u)}명, 중증 ${f(pkL.c.I2 * u)}명, 입원 ${f(pkL.c.H * u)}명이 있었습니다.` },
      { t: '잠재기와 잠복기의 차이', e: '잠재기는 감염 후 전파가 가능해질 때까지(E1), 잠복기는 감염 후 증상이 나타날 때까지(E1+E2)입니다. 그 사이(E2)에는 증상이 없어도 전파할 수 있어 증상자만 찾아서는 놓치는 전파가 생깁니다.',
        m: `이 시뮬레이션의 잠재기는 평균 ${mid(P.e1Days)}일, 잠복기는 평균 ${mid(P.e1Days) + mid(P.e2Days)}일입니다. 최대 동시 감염 시점에 확진되지 않은 감염자가 전체의 ${pc(hidden)}였습니다. 검사·추적을 쓰면 이 숨은 비율을 줄일 수 있습니다.` },
      { t: '유행곡선 평탄화', e: '정점을 낮추고 늦춰서 같은 시점에 치료가 필요한 환자 수를 줄이는 전략입니다. 총 감염자 수가 같아도 병상이 감당할 수 있느냐가 달라집니다.',
        m: `정책을 쓰지 않았을 때의 최대 동시 감염은 ${f(no.peakCur.v)}명(${no.peakCur.d}일차)이었고 실제는 ${f(me.peakCur.v)}명(${me.peakCur.d}일차)으로, 정점이 ${pc(Math.max(0, av.peakPct))} 낮아졌고 ${me.peakCur.d - no.peakCur.d >= 0 ? (me.peakCur.d - no.peakCur.d) + '일 늦춰졌습니다' : (no.peakCur.d - me.peakCur.d) + '일 앞당겨졌습니다'}.` },
      { t: '의료체계 수용 능력', e: '병상은 한정되어 있고, 중증 환자가 한꺼번에 몰리면 치료를 받지 못한 환자의 사망 위험이 커집니다. 의료 수요는 "그 시점의 중증 환자 수"가 결정합니다.',
        m: `중증 수요율은 최고 ${pc(me.peakDemand)}(미시행 ${pc(no.peakDemand)})였고 병상이 모자란 날은 ${me.overflowDays}일(미시행 ${no.overflowDays}일)이었습니다. 병상은 ${f(log[0].beds * u)}개에서 ${f(me.bedsEnd)}개가 되었습니다.` },
      { t: '감염병 대응의 선제성', e: '감염자가 적을 때 시작한 대응이 효과가 큽니다. 정책마다 효과가 나타나기까지 시간이 걸려서, 상황이 나빠진 뒤에 시작하면 이미 늦을 수 있습니다.',
        m: `${M.firstConf >= 0 ? `첫 확진(${M.firstConf}일차) 후 첫 억제 정책까지 ${M.firstAct == null ? '시행하지 않음' : Math.max(0, M.firstAct - M.firstConf) + '일'}` : '첫 확진 기록이 없음'}. ${delays.length ? '효과가 늦게 시작된 정책: ' + delays.join(', ') + '.' : ''}` },
      { t: '방역 정책의 경제적·사회적 상충관계', e: '강한 규제는 접촉을 크게 줄이지만 경제와 시민 만족, 협조도에 비용을 치르게 합니다. 규제가 길어질수록 방역 피로가 쌓여 협조도가 떨어질 수 있습니다.',
        m: `강한 규제를 ${M.strongDays}일 썼고 경제지수 최저는 ${Math.round(M.econMin)}, 만족도 최저는 ${Math.round(M.satMin)}이었습니다. 같은 기간 감염은 미시행 대비 ${pc(Math.max(0, av.everPct))} 줄었습니다. 효과와 비용의 균형이 이 게임의 핵심 질문입니다.` }
    ];
  }

  root.Analysis = { learning, timeline, metrics, grades, feedback, letter, compare, scenario, marks, peak, SHORT };
})(window);
