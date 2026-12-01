// 안건 엔진: 상황에 맞는 안건 뽑기, 선택 결과(확률), 효과 적용
(function (root) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const SC = () => Model.P.SCALE || 1;

  function tagsOf(G) {
    const m = G.model, c = Model.counts(m), log = m.log, last = log[log.length - 1], prev = log.length > 1 ? log[log.length - 2] : last;
    const t = new Set(['any']);
    if (m.day < 10) t.add('early');
    if (m.day >= 18) t.add('late');
    if ((c.I2 + c.H) >= 0.6 * m.beds) t.add('crisis');
    if (G.econ < 55) t.add('eco');
    if (G.sat < 55) t.add('sat');
    if (last.confCur >= 6 * SC() && last.confCur > prev.confCur * 1.4) t.add('surge');
    if (last.confCur < 5 * SC() && m.day > 8) t.add('quiet');
    if (G.politic >= 50) t.add('political');
    if (G.media < 38) t.add('mediaLow');
    if (G.media >= 62) t.add('mediaHigh');
    return t;
  }

  // 확률이 상황에 따라 달라지는 선택지(pf)를 계산해 오늘 쓸 사본을 만든다
  function bake(G, a) {
    return Object.assign({}, a, { choices: a.choices.map(c => Object.assign({}, c, { p: c.pf ? Math.round(c.pf(G)) : c.p })) });
  }

  // 오늘의 안건: 극단적 정치 상황이면 청문회·사퇴 요구가 강제로 열리고, 아니면 상황에 맞는 것을 가중치로 뽑는다
  function gen(G) {
    if (G.forced) { const a = AgendaData.LIST.find(x => x.id === G.forced); G.forced = null; if (a) return bake(G, a); }
    const tags = tagsOf(G);
    G.seenAg = G.seenAg || [];
    let pool = AgendaData.LIST.filter(a => tags.has(a.when) && !G.seenAg.includes(a.id));
    if (!pool.length) { G.seenAg = []; pool = AgendaData.LIST.filter(a => tags.has(a.when)); }
    const w = a => (a.when === 'any' ? 1 : 3);
    let t = pool.reduce((s, a) => s + w(a), 0) * G.rnd(), pick = pool[0];
    for (const a of pool) { t -= w(a); if (t <= 0) { pick = a; break; } }
    G.seenAg.push(pick.id);
    if (G.seenAg.length > 14) G.seenAg.shift();
    return bake(G, pick);
  }

  // 화면에 보여 줄 효과 요약(눈에 보이는 수치만)
  function fmt(fx) {
    const out = [], sg = n => (n > 0 ? '+' : '') + n;
    if (fx.econ) out.push('경제 ' + sg(fx.econ));
    if (fx.sat) out.push('만족도 ' + sg(fx.sat));
    if (fx.budget) out.push('예산 ' + sg(fx.budget));
    if (fx.beds) out.push('병상 ' + sg(fx.beds));
    if (fx.tempBeds) out.push('임시 병상 ' + sg(fx.tempBeds.n));
    if (fx.comply) out.push('시민 협조 ' + (fx.comply.amt > 0 ? '↑' : '↓'));
    if (fx.trust) out.push('신뢰 ' + sg(fx.trust));
    if (fx.media) out.push('언론 ' + sg(fx.media));
    if (fx.politic) out.push('정치적 부담 ' + sg(fx.politic));
    if (fx.fear) out.push('공포 ' + sg(fx.fear));
    if (fx.fire) out.push('사퇴');
    return out.length ? out.join(' · ') : '변화 없음';
  }

  function randomOf(G, list, n) {
    const a = list.slice(), out = [];
    while (n-- > 0 && a.length) out.push(a.splice(Math.floor(G.rnd() * a.length), 1)[0]);
    return out;
  }

  // 감염·발견 효과의 크기는 지금 유행의 규모에 비례한다(감염이 없으면 새 감염도 생기지 않는다)
  const epiSize = G => Model.infectedNow(Model.counts(G.model));
  const byEpi = (G, n, avail) => { const e = epiSize(G); return e === 0 ? 0 : Math.min(avail, Math.max(1, Math.round(n * e / 25))); };

  function applyFx(G, fx) {
    const m = G.model, d = m.day + 1;
    if (fx.econ) G.econ = clamp(G.econ + fx.econ, 0, 100);
    if (fx.sat) G.sat = clamp(G.sat + fx.sat, 0, 100);
    if (fx.budget) G.budget = Math.max(0, G.budget + fx.budget); // 예산은 마이너스가 되지 않는다
    if (fx.trust) G.trust = clamp(G.trust + fx.trust, 0, 100);
    if (fx.media) G.media = clamp(G.media + fx.media, 0, 100);
    if (fx.politic) G.politic = clamp(G.politic + fx.politic, 0, 100);
    if (fx.fear) G.fear = clamp(G.fear + fx.fear, 0, 100);
    if (fx.fire) G.fired = fx.fire;
    if (fx.beds) G.baseBeds = Math.min(40 * SC(), G.baseBeds + fx.beds * SC());
    if (fx.tempBeds) G.bedMod.push({ amt: fx.tempBeds.n * SC(), until: d + fx.tempBeds.days - 1 });
    if (fx.comply) G.tempComply.push({ amt: fx.comply.amt, until: d + fx.comply.days - 1 });
    const hasPolicy = fx.mult || fx.mask || fx.isolate || fx.test;
    if (hasPolicy) {
      const days = (fx.mult && fx.mult.days) || (fx.mask && fx.mask.days) || (fx.isolate && fx.isolate.days) || (fx.test && fx.test.days) || 3;
      const cf = { };
      if (fx.mult) cf.mult = { school: fx.mult.school != null ? fx.mult.school : 1, work: fx.mult.work != null ? fx.mult.work : 1, home: fx.mult.home != null ? fx.mult.home : 1 };
      if (fx.mask) cf.mask = fx.mask.eff;
      if (fx.isolate) cf.isolate = fx.isolate.eff;
      if (fx.test) cf.test = { E1: 0.04, E2: 0.12, I1: 0.6 };
      G.running.push({ id: '_ag', name: '안건 효과', custom: true, from: d, to: d + days - 1, f: 1, started: true, fx: cf });
    }
    if (fx.infect) {
      const g = fx.infect.group;
      const cand = m.people.filter(p => p.st === 'S' && !p.vacc && (g === 'any' || p.job === g));
      randomOf(G, cand, byEpi(G, fx.infect.n, cand.length)).forEach(x => { x.st = 'E1'; x.t = 1 + Math.floor(G.rnd() * 2); });
      Model.invalidate(m);
    }
    if (fx.find) {
      const cand = m.people.filter(p => !p.conf && (p.st === 'E1' || p.st === 'E2' || p.st === 'I1'));
      randomOf(G, cand, Math.min(cand.length, Math.max(cand.length ? 1 : 0, Math.round(fx.find.n * cand.length / 25)))).forEach(x => { x.conf = true; });
      Model.invalidate(m);
    }
    if (fx.vacc) {
      const cand = m.people.filter(p => p.st === 'S' && !p.vacc);
      randomOf(G, cand, (fx.vacc.n != null ? fx.vacc.n : fx.vacc) * SC()).forEach(x => { x.st = 'R'; x.vacc = true; });
      Model.invalidate(m);
    }
  }

  // 선택지 결과를 확률로 정한다. 비용은 선택하면 바로 든다
  function resolve(G, idx) {
    const ag = G.agenda, ch = ag.choices[idx];
    G.budget -= ch.cost;
    const ok = G.rnd() * 100 < ch.p, fx = ok ? ch.ok : ch.fail;
    applyFx(G, fx);
    return { id: ag.id, title: ag.title, label: ch.label, ok, msg: fx.msg || '' };
  }

  root.Agenda = { gen, resolve, fmt };
})(window);
