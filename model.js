// 감염병 구획 모형 (S, E1, E2, I1, I2, H, R, D) - 시민 한 명씩 추적하는 하루 단위 모형
// 확진(conf)된 사람만 화면에 보이고, 확진되지 않은 감염자는 숨어 있다.
(function (root) {
  const STATES = ['S', 'E1', 'E2', 'I1', 'I2', 'H', 'R', 'D'];

  // 게임용 수치(실제 질병 값이 아니라 학습용으로 조정한 값)
  const P = {
    N: 30000, SCALE: 150, UNIT: 10, // N: 시민(대표) 수, SCALE: 처음 기준(200명) 대비 배율, UNIT: 대표 1명이 나타내는 실제 시민 수
    contacts: 6, prob: 0.105,
    e1Days: [1, 3], e2Days: [1, 3], i1Days: [4, 6], i2Days: [1, 2], hDays: [5, 8],
    severe: 0.25, deathH: 0.09, deathI2: 0.55, beds: 4, seed: 5,
    baseTest: { E1: 0, E2: 0, I1: 0.2 } // 아무 정책이 없을 때 하루 확진 확률(증상이 있어 스스로 검사)
  };

  function makeRng(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 정책이 바꾸는 값: 직군별 접촉 배수, 전파 확률 배수, 확진자 격리 비율, 검사·추적 수준
  function newPolicy() {
    return { mult: { school: 1, work: 1, home: 1 }, probMul: 1, isolate: 0, test: Object.assign({}, P.baseTest), trace: 0 };
  }

  function ri(m, [a, b]) { return a + Math.floor(m.rng() * (b - a + 1)); }

  function createModel(rngSeed, opts) {
    opts = opts || {};
    const rng = makeRng(rngSeed || 1);
    const m = { rng, day: 0, beds: opts.beds || P.beds * P.SCALE, policy: newPolicy(), people: [], log: [], maxI: 0, overflowDays: 0, denied: 0,
      variant: 1, deathH: P.deathH, deathI2: P.deathI2, severeMul: 1, jobShare: { school: 0, work: 0, home: 0 } };
    for (let i = 0; i < P.N; i++) {
      const r = rng(); // 학생 25%, 직장인 45%, 나머지는 주로 집에 있는 사람
      const job = r < 0.25 ? 'school' : r < 0.7 ? 'work' : 'home';
      m.jobShare[job] += 1 / P.N;
      m.people.push({ id: i, st: 'S', t: 0, job, severeFlag: false, conf: false, vacc: false });
    }
    const n = opts.seed != null ? opts.seed : P.seed;
    const idx = m.people.map((_, i) => i).sort(() => rng() - 0.5).slice(0, n);
    idx.forEach((i, k) => { const x = m.people[i]; x.st = 'E2'; x.t = ri(m, P.e2Days); x.conf = k < (opts.known != null ? opts.known : 2); });
    record(m);
    return m;
  }

  function counts(m) {
    const c = {};
    STATES.forEach(s => (c[s] = 0));
    c.V = 0; // 백신 접종자(상태는 R이지만 감염된 적 없음)
    m.people.forEach(p => { c[p.st]++; if (p.vacc) c.V++; });
    return c;
  }
  function infectedNow(c) { return c.E1 + c.E2 + c.I1 + c.I2 + c.H; }
  function confirmedNow(m) { return m.people.filter(p => p.conf && p.st !== 'S' && p.st !== 'R' && p.st !== 'D').length; }
  function confEver(m) { return m.people.filter(p => p.conf).length; }

  // 전파력: E2 1, I1 1, I2 0.5, 입원자는 병원 안에서 차단. 확진자는 격리 비율만큼 접촉이 줄어든다
  function weight(m, x) {
    const w = x.st === 'E2' ? 1 : x.st === 'I1' ? 1 : x.st === 'I2' ? 0.5 : 0;
    return x.conf ? w * (1 - m.policy.isolate) : w;
  }

  // Rt = 접촉 수 x 전파 확률 x 감염 가능 기간 x 감수성자 비율 (직군별 접촉 배수와 확진자 격리를 반영)
  function calcRt(m) {
    const c = counts(m), pol = m.policy;
    const frac = st => { const a = m.people.filter(x => x.st === st); return a.length ? a.filter(x => x.conf).length / a.length : 0; };
    const M = ['school', 'work', 'home'].reduce((s, g) => s + m.jobShare[g] * pol.mult[g], 0);
    const avgE2 = (P.e2Days[0] + P.e2Days[1]) / 2, avgI1 = (P.i1Days[0] + P.i1Days[1]) / 2;
    const period = avgE2 * (1 - pol.isolate * frac('E2')) + avgI1 * (1 - pol.isolate * frac('I1'));
    return P.contacts * P.prob * m.variant * pol.probMul * period * M * (c.S / P.N);
  }

  function record(m) {
    const c = counts(m);
    m._cc = c; // 하루가 끝날 때마다 집계를 저장해 두고 화면은 이것을 쓴다
    m.maxI = Math.max(m.maxI, infectedNow(c));
    // beds: 그날의 병상, ov: 누적 병상 초과 일수, ever: 감염된 적 있는 사람 수(접종자 제외), conf: 누적 확진
    m.log.push({ day: m.day, c, cur: infectedNow(c), confCur: confirmedNow(m), rt: calcRt(m), beds: m.beds, ov: m.overflowDays, ever: P.N - c.S - c.V });
  }

  // 하루를 진행한다. 반환값: 그날 새로 감염된 사람 수
  function step(m) {
    const pol = m.policy, k = P.contacts, p = P.prob * m.variant * pol.probMul;
    let W = 0, Wm = 0;
    m.people.forEach(x => { const w = weight(m, x); if (w > 0) { W += w; Wm += w * pol.mult[x.job]; } });
    let newInf = 0;
    const waitBed = [], newConf = [];
    m.people.forEach(x => {
      if (x.st === 'S') {
        const h = Math.min(0.95, p * k * (pol.mult[x.job] * W + Wm) / (2 * P.N)); // 하루 감염 확률
        if (m.rng() < h) { x.st = 'E1'; x.t = ri(m, P.e1Days); newInf++; }
        return;
      }
      if (x.st === 'R' || x.st === 'D') return;
      if (!x.conf) {
        const d = pol.test[x.st] || 0;
        if (d > 0 && m.rng() < d) { x.conf = true; newConf.push(x); }
      }
      x.t--;
      if (x.t > 0) return;
      if (x.st === 'E1') { x.st = 'E2'; x.t = ri(m, P.e2Days); }
      else if (x.st === 'E2') { x.st = 'I1'; x.severeFlag = m.rng() < P.severe * m.severeMul; x.t = x.severeFlag ? ri(m, [2, 3]) : ri(m, P.i1Days); } // 중증은 더 빨리 악화한다
      else if (x.st === 'I1') { if (x.severeFlag) { x.st = 'I2'; x.t = ri(m, P.i2Days); x.conf = true; } else x.st = 'R'; }
      else if (x.st === 'I2') waitBed.push(x);
      else if (x.st === 'H') x.st = m.rng() < m.deathH ? 'D' : 'R';
    });
    // 접촉자 추적: 새 확진자 한 명당 주변의 숨은 감염자를 최대 2명 찾아낸다
    if (pol.trace > 0) {
      const hidden = m.people.filter(x => !x.conf && (x.st === 'E1' || x.st === 'E2' || x.st === 'I1'));
      newConf.forEach(() => {
        for (let i = 0; i < 2 && hidden.length; i++) {
          if (m.rng() < pol.trace) hidden.splice(Math.floor(m.rng() * hidden.length), 1)[0].conf = true;
        }
      });
    }
    // 병상 배정. 못 들어간 중증은 치료를 못 받아 높은 확률로 사망
    let used = m.people.filter(x => x.st === 'H').length, denied = 0;
    waitBed.forEach(x => {
      if (used < m.beds) { x.st = 'H'; x.t = ri(m, P.hDays); used++; }
      else { denied++; x.st = m.rng() < m.deathI2 ? 'D' : 'R'; }
    });
    m.denied += denied;
    if (denied > 0) m.overflowDays++;
    m.day++;
    record(m);
    return newInf;
  }

  // 대표 시민 수를 실제 인원으로 바꿔 보기 좋게(예: 30 -> '3,000')
  const fmt = n => Math.round(n * P.UNIT).toLocaleString('ko-KR');
  const cached = m => m._cc || (m._cc = counts(m));
  const invalidate = m => { m._cc = null; m._visKey = null; }; // 하루 중간에 상태를 바꾼 경우(사건·안건) 집계를 새로 계산하게 한다
  const api = { invalidate, cached, fmt, STATES, P, createModel, step, counts, infectedNow, confirmedNow, confEver, calcRt, newPolicy, makeRng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Model = api;
})(typeof window !== 'undefined' ? window : globalThis);
