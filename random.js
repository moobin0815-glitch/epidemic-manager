// 무작위 사건: 변이, 집단감염, 장비 고장, 가짜뉴스, 기부, 자원봉사, 시민 협조 변화
// 판마다 일정이 달라진다. roll()은 그날 일어난 사건 목록 [{text, cls}]을 돌려준다.
(function (root) {
  const SC = () => Model.P.SCALE || 1;
  const GROUP_NAME = { school: '학교', work: '회사', home: '주거지' };

  // 일정: 감염병은 0명에서 시작해 무작위 시점에 해외 유입 또는 지역사회 첫 감염으로 들어온다.
  // 변이와 집단감염은 첫 감염 이후에 일어나고, 소규모 재유입이 이따금 이어진다.
  function schedule(G, seed) {
    const rnd = Model.makeRng((seed || 1) + 777);
    const r = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const days = {};
    const put = (d, type) => { while (days[d]) d++; days[d] = type; };
    const intro = r(2, 6);
    G.introDay = intro; G.introType = rnd() < 0.5 ? 'import' : 'community';
    put(intro, G.introType);
    put(intro + r(8, 15), 'variant');
    if (rnd() < 0.7) put(intro + r(18, 28), rnd() < 0.5 ? 'lethal' : 'variant');
    put(intro + r(6, 14), 'cluster'); put(intro + r(16, 28), 'cluster');
    if (rnd() < 0.5) put(intro + r(10, 30), 'cluster');
    if (G.opts && G.opts.scenario === 'chain') { [6, 13, 20, 27].forEach((o, i) => put(intro + o + r(0, 2), i === 2 && rnd() < 0.5 ? 'lethal' : 'variant')); }
    const more = r(2, 4);
    for (let i = 0; i < more; i++) put(intro + r(10, 36), 'import');
    G.sched = days; G.rnd = rnd;
    G.evRnd = Model.makeRng((seed || 1) + 4242); // 사건(첫 감염·집단감염)에서 누가 감염되는지 정하는 전용 난수
  }

  // 첫 감염: 해외 유입(소수, 일부는 공항에서 확진)·지역사회 첫 감염(소수가 숨어서 퍼진 상태)
  function introCase(G, kind, first) {
    const m = G.model, cand = m.people.filter(p => p.st === 'S');
    const n = kind === 'community' ? (first ? 15 + Math.floor(G.evRnd() * 26) : 6 + Math.floor(G.evRnd() * 8)) : (first ? 4 + Math.floor(G.evRnd() * 7) : 3 + Math.floor(G.evRnd() * 5));
    for (let i = 0; i < n && cand.length; i++) {
      const x = cand.splice(Math.floor(G.evRnd() * cand.length), 1)[0];
      x.st = kind === 'community' && G.evRnd() < 0.5 ? 'E1' : 'E2'; x.t = 1 + Math.floor(G.evRnd() * 3);
      if (kind === 'import' && G.evRnd() < 0.5) x.conf = true; // 입국 검사에서 발견
    }
    const text = kind === 'community'
      ? (first ? '지역사회에서 원인을 알 수 없는 감염이 시작된 정황이 확인됩니다. 아직 확진되지 않은 감염자가 이미 퍼져 있을 수 있습니다.' : '지역사회 내 새로운 감염 사례가 확인되었습니다.')
      : (first ? '해외에서 들어온 입국자 중 감염자가 확인되었습니다. 감염병이 지역사회에 퍼지기 시작할 수 있습니다.' : '해외 유입 감염 사례가 추가로 확인되었습니다.');
    Model.invalidate(m);
    return { type: kind, text, cls: 'w', first };
  }

  const MINOR = [
    { w: 3, run: G => { G.bedMod.push({ amt: -3 * SC(), until: G.model.day + 6 }); return { type: 'equip', text: '병원 장비 고장! 일부 병상을 며칠 동안 쓸 수 없게 되었습니다.', cls: 'w' }; } },
    { w: 2, run: G => { G.baseBeds += 2 * SC(); return { type: 'volunteer', text: '자원봉사 의료진이 도착해 병상 2개를 더 운영할 수 있게 되었습니다.', cls: 'g' }; } },
    { w: 3, run: G => { G.tempComply.push({ amt: -0.18, until: G.model.day + 5 }); G.sat = Math.max(0, G.sat - 3); return { type: 'fake', text: '"백신에 칩이 들어있다" 가짜뉴스가 퍼져 방역 수칙을 따르지 않는 시민이 늘었습니다.', cls: 'w' }; } },
    { w: 2, run: G => { G.budget += 10; return { type: 'donation', text: '지역 기업이 방역 성금 10을 기부했습니다.', cls: 'g' }; } },
    { w: 2, run: G => { G.tempComply.push({ amt: 0.12, until: G.model.day + 4 }); return { type: 'goodcomply', text: '시민들이 자발적으로 모임을 줄이는 캠페인을 시작했습니다.', cls: 'g' }; } },
    { w: 2, run: G => { G.econ = Math.max(0, G.econ - 6); return { type: 'protest', text: '지역 소상공인 단체가 집단 시위를 열었습니다. 경제지수가 하락했습니다.', cls: 'w' }; } },
    { w: 1, run: G => { G.sat = Math.min(100, G.sat + 5); return { type: 'doctors', text: '지역 의사회가 방역을 응원하는 성명을 냈습니다. 시민 만족도가 올랐습니다.', cls: 'g' }; } }
  ];

  function cluster(G) {
    const m = G.model, group = G.evRnd() < 0.5 ? 'school' : 'work';
    const cand = m.people.filter(p => p.st === 'S' && p.job === group);
    let n = 0;
    const e = Model.infectedNow(Model.counts(m)), size = Math.max(3, Math.round(8 * e / 25));
    for (let i = 0; i < size && cand.length; i++) {
      const x = cand.splice(Math.floor(G.evRnd() * cand.length), 1)[0];
      x.st = G.evRnd() < 0.5 ? 'E1' : 'E2'; x.t = 1 + Math.floor(G.evRnd() * 2); n++;
    }
    Model.invalidate(m);
    return { type: 'cluster', group, text: `${GROUP_NAME[group]}에서 집단감염이 발생했습니다! 아직 확진되지 않은 감염자가 퍼져 있을 수 있습니다.`, cls: 'w' };
  }

  function roll(G) {
    const day = G.model.day + 1, out = [];
    const s = G.sched[day];
    G.introDone = G.introDone || false;
    if (s === 'import' || s === 'community') { out.push(introCase(G, s, !G.introDone)); G.introDone = true; }
    else if (s === 'lethal') { G.model.variant *= 1.1; G.model.severeMul *= 1.35; G.model.deathH *= 1.25; out.push({ type: 'lethal', text: '치명률이 높은 변이가 확인되었습니다. 중증으로 진행하는 환자가 늘어날 수 있습니다.', cls: 'w' }); }
    else if (s === 'variant') { G.model.variant *= (G.variantMul || 1.3); G.variantCount = (G.variantCount || 0) + 1; out.push({ type: 'variant', text: '새로운 변이가 확인되었습니다. 전파력이 이전보다 강해졌습니다.', cls: 'w' }); }
    else if (s === 'cluster') out.push(cluster(G));
    else if (!G.shadow && day > 2 && G.rnd() < 0.2 && G.introDone) {
      let t = MINOR.reduce((a, e) => a + e.w, 0) * G.rnd();
      for (const e of MINOR) { t -= e.w; if (t <= 0) { out.push(e.run(G)); break; } }
    }
    return out;
  }

  root.RandomEv = { schedule, roll };
})(window);
