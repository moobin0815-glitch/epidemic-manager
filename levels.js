// 난이도(초급·중급·고급)와 특수 시나리오(고치명률·변이 연쇄·의료시설 부족·경제 위기). 중급·기본이 기존 게임의 균형이다.
// 시나리오는 수치만 어렵게 하는 것이 아니라 감염병의 특성이 달라져 다른 전략이 필요하도록 설계했다.
(function (root) {
  const LEVELS = {
    easy: { name: '초급', desc: '충분한 예산, 낮은 전파력, 상황에 맞는 정책 추천(💡)', variant: 0.8, budget: 70, incomeMul: 1.35, polMul: 0.7, fatMul: 0.8, econMul: 0.8, bedsMul: 1.4, severeMul: 1.0, guide: true },
    normal: { name: '중급', desc: '기존 게임의 균형 (기준 난이도)', variant: 1, budget: 40, incomeMul: 1, polMul: 1, fatMul: 1, econMul: 1, bedsMul: 1, severeMul: 1, guide: false },
    hard: { name: '고급', desc: '높은 전파력, 제한된 예산, 의료·사회적 부담 증가', variant: 1.08, budget: 28, incomeMul: 0.8, polMul: 1.25, fatMul: 1.3, econMul: 1.25, bedsMul: 0.85, severeMul: 1.1, guide: false }
  };
  const SCENARIOS = {
    basic: { name: '일반 유행', brief: '특별한 조건이 없는 일반적인 유행입니다.', hint: '' },
    lethal: { name: '고치명률 감염병', brief: '중증으로 진행하는 환자가 많고 사망 위험이 큰 감염병입니다.', hint: '감염자 수보다 중증·사망 위험이 핵심입니다. 병상과 의료 인력, 치료제·백신, 고위험군 보호를 일찍 준비하는 전략이 유리합니다.' },
    chain: { name: '변이 연쇄', brief: '변이가 잇달아 나타나 전파력이 계속 올라가고, 백신 효과는 점점 줄어듭니다.', hint: '한 가지 정책에 의존하면 무너집니다. 검사·추적으로 변화를 빨리 포착하고, 상황에 따라 정책을 바꾸는 적응형 전략이 유리합니다.' },
    beds: { name: '의료시설 부족', brief: '시작 병상이 적고 병상 확충 비용이 비쌉니다.', hint: '병상을 늘리기 어렵습니다. 유행곡선을 평탄화해서 환자가 한꺼번에 몰리지 않게 하고, 병상 확충은 일찍 시작하세요.' },
    econ: { name: '경제 위기', brief: '경제와 시민 만족이 낮은 상태에서 시작하고, 규제의 경제 피해가 더 큽니다.', hint: '강한 규제를 오래 쓸 수 없습니다. 마스크·검사·추적 같은 저비용·표적 정책과 지원금을 조합하는 전략이 유리합니다.' }
  };

  // 새 게임(G)에 난이도·시나리오를 적용한다. 그림자(정책 미시행) 게임에도 같은 값을 적용해 비교가 공정하다.
  function apply(G, opts) {
    const L = LEVELS[(opts && opts.level) || 'normal'] || LEVELS.normal, S = (opts && opts.scenario) || 'basic', m = G.model;
    G.opts = { level: (opts && opts.level) || 'normal', scenario: S };
    G.incomeMul = L.incomeMul; G.polMul = L.polMul; G.fatMul = L.fatMul; G.econMul = L.econMul; G.hint = L.guide;
    G.budget = L.budget; m.variant *= L.variant; m.severeMul *= L.severeMul; m.beds = Math.round(m.beds * L.bedsMul); G.baseBeds = m.beds;
    if (S === 'lethal') { m.severeMul *= 1.6; m.deathH *= 1.6; m.deathI2 = 0.75; G.fear = 14; }
    if (S === 'chain') { G.variantMul = 1.06; G.vaccDecay = 0.85; }
    if (S === 'beds') { m.beds = Math.round(m.beds * 0.7); G.baseBeds = m.beds; G.bedCostMul = 1.3; }
    if (S === 'econ') { G.econ = 65; G.sat = 62; G.politic = 10; G.budget = Math.round(G.budget * 0.95); G.incomeMul *= 0.85; G.econMul *= 1.1; G.polMul *= 0.85; }
    G.hist[0].econ = G.econ; G.hist[0].sat = G.sat; G.hist[0].budget = G.budget;
  }

  // 초급 안내: 지금 상황에 맞는 정책(원리만 설명하고 수치는 숨긴다)
  function suggest(G) {
    const m = G.model, c = Model.cached(m), cur = Model.infectedNow(c), ratio = (c.I2 + c.H) / Math.max(1, m.beds), est = G.rtEst ? G.rtEst.v : 0;
    const out = {};
    const add = (id, why) => { if (!out[id]) out[id] = why; };
    if (!G.firsts.conf) { add('mask', '감염이 들어오기 전 예방'); add('test', '숨은 감염을 일찍 찾기 위한 준비'); add('beds', '병상은 효과가 늦게 나므로 미리'); return out; }
    if (cur > 0 && est > 1.1) { add('test', '숨은 감염 발견'); add('trace', '접촉자 추적'); add('mask', '전파 확률 낮추기'); }
    if (cur > 0 && est > 1.4) add('remote', '접촉 줄이기');
    if (ratio >= 0.5) { add('beds', '중증 수요가 병상에 가까워짐'); add('center', '경증 환자 분리'); }
    if (G.econ < 50) add('subsidy', '경제 회복');
    if (cur > 0 && est < 0.9 && ratio < 0.4) add('open', '안정기에는 신뢰 관리');
    return out;
  }

  root.Levels = { LEVELS, SCENARIOS, apply, suggest };
})(window);
