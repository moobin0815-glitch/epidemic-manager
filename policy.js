// 정책 엔진: 선택 카드 뽑기, 여러 정책 동시 시행, 지연·유지 기간, 시민 협조와 정치·언론 영향, 하루 진행, 결과 판정
(function (root) {
  const { POLICIES, BY_ID, CATS } = PolicyData;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const SC = () => Model.P.SCALE || 1; // 시민 수에 맞춘 인원·병상 배율
  const MAX_BEDS = () => 40 * SC();
  const REROLL_COST = 2, ADVICE_COST = 4, OFFER_SIZE = 8;

  function newGame(seed, opts) {
    opts = opts || {};
    seed = seed || (Date.now() % 100000);
    const model = Model.createModel(seed, { seed: 0, known: 0 }); // 감염병은 0명에서 시작한다
    const G = { seed, model, budget: 40, econ: 80, sat: 70, trust: 60, fear: 8, adapt: 0, fatigue: 0, firsts: {}, therapyOn: false, prevEver: 0, deathHist: [], econFear: 20, media: 50, politic: 10, baseBeds: model.beds, bedMod: [], tempComply: [], complyMod: 0, comply: 0.8,
      running: [], flags: {}, usedOnce: {}, used: {}, offer: [], hist: [{ day: 0, econ: 80, sat: 70, budget: 40, choice: null }], rtEst: null, advised: 0, forced: null, fired: null, spent: 0, spentTools: 0, plog: [], shadow: null };
    G.opts = { level: opts.level || 'normal', scenario: opts.scenario || 'basic' };
    if (opts.shadow) G.shadow = true; // 정책을 쓰지 않았을 때를 비교하기 위한 같은 조건의 시뮬레이션
    RandomEv.schedule(G, seed);
    if (typeof Levels !== 'undefined') Levels.apply(G, opts);
    G.endDay = 42 + Math.floor(G.rnd() * 17); // 끝나는 날은 42~58일 중 하나(플레이어에게 비공개)
    G.zeroDays = 0; G.timeline = [];
    if (opts.shadow) { G.offer = []; G.agenda = null; G.rtEst = estimateRt(G); return G; }
    G.offer = genOffer(G);
    G.agenda = Agenda.gen(G);
    G.rtEst = estimateRt(G);
    G.shadowGame = newGame(seed, { shadow: true, level: opts.level, scenario: opts.scenario }); // 같은 시드·같은 첫 감염·같은 변이/집단감염 일정
    return G;
  }

  // 효과가 이어지는 동안(또는 시행을 기다리는 동안)은 같은 정책을 다시 고를 수 없다
  const running = (G, id) => G.running.find(r => r.id === id && r.to >= G.model.day + 1);
  const available = G => POLICIES.filter(p => !running(G, p.id) && !(p.once && G.usedOnce[p.id]) && !(p.id === 'beds' && G.baseBeds >= MAX_BEDS()));

  // 매일 분야마다 하나씩 + 무작위로 채워 8장을 보여 준다
  function genOffer(G) {
    const pool = available(G), pick = [];
    Object.keys(CATS).forEach(c => {
      const list = pool.filter(p => p.cat === c);
      if (list.length) pick.push(list[Math.floor(G.rnd() * list.length)].id);
    });
    let rest = pool.filter(p => !pick.includes(p.id));
    while (pick.length < OFFER_SIZE && rest.length) pick.push(rest.splice(Math.floor(G.rnd() * rest.length), 1)[0].id);
    const order = POLICIES.map(p => p.id);
    return pick.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  }

  // 선택 불가 사유(없으면 선택 가능)
  function why(G, id, budgetLeft) {
    if (id === 'wait') return '';
    const P = BY_ID[id], r = running(G, id);
    if (r) return r.from > G.model.day + 1 ? `시행 대기 중 (${r.from - G.model.day - 1}일 뒤)` : `시행 중 (${r.to - G.model.day}일 남음)`;
    if (P.once && G.usedOnce[id]) return '1회 한정, 이미 사용';
    if (id === 'beds' && G.baseBeds >= MAX_BEDS()) return '병상 한도';
    if (Mood.blocked(G, id)) return '국회 제동';
    if (Mood.costOf(G, id) > (budgetLeft == null ? G.budget : budgetLeft)) return '예산 부족';
    return '';
  }
  const canUse = (G, id) => !why(G, id);

  function reroll(G) {
    if (G.budget < REROLL_COST) return false;
    G.budget -= REROLL_COST; G.spentTools += REROLL_COST;
    G.offer = genOffer(G);
    return true;
  }

  // 정책 시작 때 한 번만 일어나는 효과. 알림 문장을 돌려준다
  const ON_START = {
    beds: G => { G.baseBeds = Math.min(MAX_BEDS(), G.baseBeds + 4 * SC()); return '새 병상이 개설되었습니다.'; },
    therapy: G => { G.therapyOn = true; G.model.deathH *= 0.5; G.model.severeMul *= 0.7; return '치료제가 도입되어 중증 진행과 사망 위험이 줄어듭니다.'; },
    subsidy: G => { G.econ = clamp(G.econ + 10, 0, 100); G.sat = clamp(G.sat + 6, 0, 100); return '재난지원금이 지급되어 경제와 시민 만족도가 회복되었습니다.'; },
    open: G => { G.sat = clamp(G.sat + 2, 0, 100); G.complyMod = Math.min(0.2, G.complyMod + 0.05); return '정보를 투명하게 공개해 정부를 믿는 시민이 늘었습니다.'; }
  };

  // 오늘 유지 중인 정책들을 합친 효과. 시민 협조도가 낮으면 같은 정책도 실효율이 떨어진다
  function aggregate(G, day, starts) {
    const pol = Model.newPolicy(), out = { policy: pol, bedsTemp: 0, comply: 0, vacc: 0, econ: 0, sat: 0, strong: 0, count: 0, restrict: 0 };
    let maskKeep = 1;
    const em = Mood.effMul(G);
    G.running.forEach(r => {
      if (r.from > day || r.to < day) return;
      const P = r.custom ? { fx: r.fx, econ: 0, sat: 0 } : BY_ID[r.id], fx = P.fx;
      if (!r.started) { r.started = true; starts.push({ id: r.id, text: ON_START[P.onStart] ? ON_START[P.onStart](G) : null }); }
      if (P.strong) out.strong++;
      if (!r.custom && P.dur > 1) { out.count++; out.restrict += P.strong ? 1 : fx.mask ? 0.4 : fx.isolate ? 0.6 : (fx.test || fx.trace) ? 0.25 : 0; } // 방역 피로 가중치
      out.econ += P.econ; out.sat += P.sat;
      if (fx.mult) ['school', 'work', 'home'].forEach(g => { pol.mult[g] *= 1 - (1 - fx.mult[g]) * r.f * em; });
      if (fx.mask) maskKeep *= 1 - fx.mask * r.f * G.comply;
      if (fx.isolate) pol.isolate = Math.max(pol.isolate, clamp(fx.isolate * r.f * em, 0, 0.95));
      if (fx.test) ['E1', 'E2', 'I1'].forEach(s => { pol.test[s] = Math.max(pol.test[s], Math.min(0.95, fx.test[s] * em)); });
      if (fx.trace) pol.trace = Math.max(pol.trace, fx.trace * em);
      out.bedsTemp += (fx.bedsTemp || 0) * SC(); out.comply += fx.comply || 0; out.vacc += (fx.vaccRate || 0) * em * Math.pow(G.vaccDecay || 1, G.variantCount || 0);
    });
    pol.probMul = maskKeep;
    return out;
  }

  // 화면에 보이는 Rₜ는 확진자 비율이 낮을수록 부정확한 '추정값'
  function estimateRt(G) {
    const m = G.model, c = Model.counts(m), cur = Model.infectedNow(c);
    const known = cur ? clamp(Model.confirmedNow(m) / cur, 0.1, 1) : 1;
    const sd = 0.08 + 0.5 * (1 - known), u = G.rnd() * 2 - 1;
    return { v: Math.max(0, Model.calcRt(m) + u * sd), sd };
  }

  function vaccinate(m, rate) {
    let n = 0;
    m.people.forEach(x => { if (x.st === 'S' && !x.vacc && m.rng() < rate) { x.st = 'R'; x.vacc = true; n++; } });
    Model.invalidate(m);
    return n;
  }

  // 하루 진행: ids는 오늘 시행할 상시 대책 목록(여러 개 가능), agIdx는 오늘의 안건 선택지
  function playDay(G, ids, agIdx) {
    ids = Array.from(new Set((ids || []).filter(id => id !== 'wait')));
    const m = G.model, d = m.day + 1, notes = [];
    let total = agIdx != null ? G.agenda.choices[agIdx].cost : 0;
    for (const id of ids) { if (why(G, id, Infinity)) return null; total += Mood.costOf(G, id); }
    if (total > 0 && total > G.budget) return null; // 비용이 없는 하루 진행은 예산이 부족해도 항상 가능하다
    const agenda = agIdx != null ? Agenda.resolve(G, agIdx) : null;
    G.spent += total;
    ids.forEach(id => {
      const P = BY_ID[id], dp = Mood.delayP(G);
      G.budget -= Mood.costOf(G, id); G.used[id] = (G.used[id] || 0) + 1;
      if (P.once) G.usedOnce[id] = true;
      let delay = P.delay;
      if (P.strong && dp > 0 && G.rnd() < dp) { delay += 1; notes.push({ text: `정치적 부담으로 국회 협의가 길어져 「${P.name}」 시행이 하루 늦춰졌습니다.`, cls: 'w' }); }
      G.running.push({ id, from: d + delay, to: d + delay + P.dur - 1, f: 0.7 + G.rnd() * 0.45, started: false });
      G.plog.push({ id, picked: d, from: d + delay, to: d + delay + P.dur - 1, delayed: delay > P.delay }); // 선택한 날과 효과가 시작되는 날을 구분해 기록
    });
    const events = RandomEv.roll(G);
    const bonus = G.shadow ? null : Mood.bonus(G); if (bonus) notes.push(bonus);
    G.tempComply = G.tempComply.filter(t => t.until >= d);
    G.bedMod = G.bedMod.filter(t => t.until >= d);
    const starts = [], agg = aggregate(G, d, starts);
    const on = id => G.running.some(r => !r.custom && r.id === id && r.from <= d && r.to >= d);
    G.flags = { school: on('school') || agg.policy.mult.school < 0.6, hours: on('hours'), remote: on('remote') || agg.policy.mult.work < 0.65, lockdown: on('lockdown'), center: on('center') };
    const tc = G.tempComply.reduce((s, t) => s + t.amt, 0);
    // 시민 협조도 = 바탕 + 만족도 + 신뢰도 + (적당한 공포일 때 최고) + 언론 분위기 + 보정
    const bell = clamp(1 - Math.abs(G.fear - 45) / 55, 0, 1);
    G.comply = clamp(0.40 + 0.25 * G.sat / 100 + 0.25 * G.trust / 100 + 0.1 * bell + (G.media - 50) * 0.0015 - G.fatigue * 0.003 + G.complyMod + tc + agg.comply, 0.2, 1);
    m.policy = agg.policy;
    const beh = Mood.behavior(G); // 시민의 자발적 행동 변화(공포가 높으면 외출 감소·마스크, 낮으면 접촉 증가)
    ['school', 'work'].forEach(g => { m.policy.mult[g] *= beh.contact; });
    m.policy.mult.home *= 1 + (beh.contact - 1) * 0.4; m.policy.probMul *= beh.mask;
    m.beds = Math.max(2 * SC(), G.baseBeds + agg.bedsTemp + G.bedMod.reduce((s, t) => s + t.amt, 0));
    const vacc = agg.vacc ? vaccinate(m, agg.vacc) : 0;
    const deadBefore = Model.counts(m).D, deniedBefore = m.denied;
    const newInf = Model.step(m);
    const c = Model.counts(m);
    const newDead = c.D - deadBefore, denied = m.denied - deniedBefore;
    const curFrac = Model.infectedNow(c) / Model.P.N, seenFrac = Model.confirmedNow(m) / Model.P.N;
    const panic = Math.max(0, G.fear - 60), worry = Math.max(0, G.econFear - 50); // 지나친 공포·경제 불안은 경제와 만족도를 깎는다
    const stack = Math.max(0, agg.count - 2); // 여러 정책을 한꺼번에 오래 쓰면 규제 피로가 쌓인다
    G.econ = clamp(G.econ + 2.2 - curFrac * 6 * (G.econMul || 1) + agg.econ * (agg.econ < 0 ? (G.econMul || 1) : 1) - panic * 0.025 - stack * 0.5 + clamp((35 - G.fear) * 0.012, -0.5, 0.5), 0, 100);
    G.sat = clamp(G.sat + 1.7 - seenFrac * 3 - newDead * 3 / SC() - denied * 4 / SC() + agg.sat - panic * 0.02 - worry * 0.02 - stack * 0.9 - G.fatigue * 0.008, 0, 100);
    G.rtEst = estimateRt(G);
    // 시민 심리: 최초 발생 충격, 사망 급증, 사재기. 공포는 위험 인식일 뿐 감염 모형의 위험은 바꾸지 않는다
    const U = Model.P.UNIT, ever = Model.confEver(m), newDeadP = newDead * U;
    Mood.firsts(G, { ever, sev: c.I2 + c.H, dead: c.D }).forEach(e => events.unshift(e));
    const prevAvg = G.deathHist.slice(-5).reduce((s, v) => s + v, 0) / Math.max(1, G.deathHist.slice(-5).length);
    if (newDeadP >= 30 && newDeadP > 2 * prevAvg) events.push({ type: 'deathSurge', text: '사망자가 급증했습니다. 시민들의 불안이 다시 커지고 있습니다.', cls: 'w' });
    G.deathHist.push(newDeadP);
    Mood.update(G, { newDead: newDead / SC(), denied: denied / SC(), seenFrac, ratio: (c.I2 + c.H) / Math.max(1, m.beds), estRt: G.rtEst.v, strong: agg.strong, events, starts, agenda,
      newConfP: (ever - G.prevEver) * U, sevP: (c.I2 + c.H) * U, newDeadP, confP: Model.confirmedNow(m) * U, vaccCov: m.people.filter(x => x.vacc).length / Model.P.N, restrict: agg.restrict });
    G.prevEver = ever;
    if (G.fear > 70 && m.day - (G.lastHoard == null ? -9 : G.lastHoard) >= 4 && G.rnd() < (G.fear - 65) / 90) { // 공포가 매우 높으면 사재기
      G.lastHoard = m.day; G.econ = clamp(G.econ - 1.5, 0, 100); G.sat = clamp(G.sat - 1, 0, 100);
      events.push({ type: 'hoard', text: '불안한 시민들이 마트에 몰려 생필품 사재기가 벌어졌습니다.', cls: 'w' });
    }
    G.budget += Math.round((2 + G.econ / 30) * Mood.incomeMul(G) * (G.incomeMul || 1));
    G.zeroDays = Model.infectedNow(c) === 0 ? G.zeroDays + 1 : 0;
    G.running = G.running.filter(r => r.to >= d);
    G.hist.push({ day: m.day, econ: G.econ, sat: G.sat, budget: G.budget, choice: ids.join(',') || 'wait', trust: G.trust, fear: G.fear, politic: G.politic, media: G.media, comply: G.comply, fatigue: G.fatigue, rt: G.rtEst.v, spent: G.spent });
    if (G.shadow) return { ids, events, newDead };
    if (G.shadowGame) playDay(G.shadowGame, [], null); // 같은 날짜만큼 '정책 없음' 시뮬레이션도 함께 진행
    Mood.checkForced(G);
    G.offer = genOffer(G);
    G.agenda = Agenda.gen(G);
    return { id: ids[0] || 'wait', ids, newInf, newDead, denied, events, notes, starts, vacc, agenda, newConf: Model.confEver(m) };
  }

  // 전문가 자문: 방향 힌트를 준다. 가끔 틀린 말을 한다
  function advise(G) {
    if (G.budget < ADVICE_COST) return null;
    G.budget -= ADVICE_COST; G.advised++; G.spentTools += ADVICE_COST;
    const m = G.model, c = Model.counts(m), cur = Model.infectedNow(c), seen = Model.confirmedNow(m), rt = Model.calcRt(m);
    const serious = c.I2 + c.H + c.I1 * 0.2;
    const tips = {
      hidden: '확진자 수보다 실제 감염자가 훨씬 많아 보입니다. 숨은 감염을 찾아내는 방법이 필요합니다.',
      beds: '곧 병상이 모자랄 수 있습니다. 환자가 한꺼번에 몰리는 것을 막거나 의료 용량을 늘려야 합니다.',
      econ: '경제 지표가 위험합니다. 부담이 큰 정책을 오래 끌면 사회가 버티기 어렵습니다.',
      sat: '시민 불만이 커지고 있습니다. 불만이 쌓이면 방역 수칙을 따르지 않는 시민이 늘어납니다.',
      fast: '전파 속도가 빠릅니다. 접촉을 줄이거나 접촉당 전파 확률을 낮추는 방법이 필요합니다.',
      slow: '유행이 가라앉고 있습니다. 비용이 큰 정책을 줄여도 되는지 고민할 때입니다.',
      calm: '지금은 뚜렷한 위험 신호가 보이지 않습니다.'
    };
    let k = cur >= 6 * SC() && seen / cur < 0.5 ? 'hidden' : serious >= m.beds * 0.7 ? 'beds' : G.econ < 50 ? 'econ' : G.sat < 50 ? 'sat' : rt > 1.2 ? 'fast' : rt < 0.8 ? 'slow' : 'calm';
    if (G.rnd() < 0.25) { const keys = Object.keys(tips); k = keys[Math.floor(G.rnd() * keys.length)]; }
    return tips[k];
  }

  // 안정기 판정: 3일 단위 진행이 가능한지(긴급·중요 상황이면 불가)와 그 이유
  function stable(G) {
    const m = G.model, c = Model.cached(m), cur = Model.infectedNow(c), ratio = (c.I2 + c.H) / Math.max(1, m.beds), est = G.rtEst ? G.rtEst.v : 0, why = [];
    if (G.forced || (G.agenda && (G.agenda.id === 'hearing' || G.agenda.id === 'resign'))) why.push('정치적으로 중요한 안건이 대기 중');
    if (!G.noTut && m.day < 3) why.push('튜토리얼 중');
    const quiet = !G.firsts.conf && cur === 0; // 아직 아무 감염도 없는 평온한 준비 시기
    if (!G.firsts.conf && cur > 0) why.push('숨은 감염이 시작된 정황');
    else if (!quiet) {
      // 안정기 = 감염이 작게 억제되어 있거나(전체의 0.3% 이하), 정점에서 충분히 줄어든 상태. 추정 Rₜ가 1보다 작아야 한다
      const controlled = cur <= 0.003 * Model.P.N, declining = cur <= 0.6 * m.maxI;
      if (!controlled && !declining) why.push('확산이 충분히 줄지 않음');
      if (cur > 0 && est >= (controlled ? 1.05 : 1)) why.push('추정 Rₜ가 높음');
    }
    const lg = m.log; if (lg.length > 1 && lg[lg.length - 1].ov > lg[lg.length - 2].ov) why.push('병상이 모자란 상태');
    if (ratio >= 0.5) why.push('중증 수요율이 높음');
    if (G.fear >= 65) why.push('시민 공포가 높음');
    if (G.politic >= 65) why.push('정치적 부담이 높음');
    if (G.budget < 5) why.push('예산 부족');
    const d = m.day + 1, expiring = G.running.filter(r => !r.custom && r.from <= d && r.to <= d + 2 && r.to >= d).map(r => BY_ID[r.id].name);
    return { ok: why.length === 0, why, expiring };
  }

  // 끝나는 날(비공개)에 도달했거나, 감염자가 사라진 채 3일이 지났거나, 방역 책임자가 물러난 경우
  function isOver(G) {
    const m = G.model;
    if (G.fired) return G.fired;
    if (m.day >= G.endDay) return 'time';
    if (G.introDone && m.day >= G.introDay + 14 && G.zeroDays >= 3) return 'extinct';
    return null;
  }

  // 마지막 날 기준 성공 조건 5개 평가
  function evaluate(G) {
    const m = G.model, c = Model.counts(m);
    const everInfected = Model.P.N - c.S - m.people.filter(p => p.vacc).length;
    // 사망률에는 지금 치료 중인 중증 환자 중 앞으로 사망할 것으로 예상되는 인원도 포함한다(끝나는 날 직전에 쏟아진 환자를 숨길 수 없도록)
    const projected = c.D + (c.H + c.I2) * m.deathH;
    const deathRate = everInfected > 0 ? projected / everInfected : 0; // 성공 조건(예상 사망률)
    const actualRate = everInfected > 0 ? c.D / everInfected : 0; // 지금까지 실제 사망률
    const rt = Model.calcRt(m);
    const checks = {
      beds: { ok: m.overflowDays === 0, label: '병상 초과 없음', value: m.overflowDays === 0 ? '초과 없음' : `초과 ${m.overflowDays}일` },
      rt: { ok: rt < 1, label: '마지막 날 Rₜ 1 미만', value: rt.toFixed(2) },
      death: { ok: deathRate <= 0.05, label: '예상 사망률 5% 이하', value: (deathRate * 100).toFixed(1) + '%' },
      econ: { ok: G.econ >= 40, label: '경제지수 40 이상', value: Math.round(G.econ) },
      sat: { ok: G.sat >= 40, label: '시민 만족도 40 이상', value: Math.round(G.sat) }
    };
    // 병상 초과가 사흘 이상이면 의료체계 붕괴. 그 밖에는 5가지 조건 중 몇 개를 지켰는지로 나눈다. 해임·사퇴는 그 자체가 결말
    const passed = Object.values(checks).filter(c => c.ok).length;
    let ending;
    if (G.fired) ending = G.fired;
    else if (m.overflowDays >= 3) ending = 'collapse';
    else if (passed === 5) ending = 'perfect';
    else if (passed === 4) ending = 'success';
    else if (passed === 3) ending = 'partial';
    else ending = 'fail';
    return { checks, ending, deathRate, actualRate, projected, rt, everInfected, deaths: c.D, maxI: m.maxI };
  }

  root.Policy = { POLICIES, BY_ID, CATS, REROLL_COST, ADVICE_COST, newGame, canUse, why, reroll, advise, playDay, evaluate, isOver, stable };
})(window);
