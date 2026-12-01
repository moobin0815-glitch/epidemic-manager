// 민심·언론·정치 규칙 + 시민 심리(공포·적응·방역 피로). 서로 영향을 주고, 정책 승인·예산·실효율·이벤트에 실제로 반영된다
// ★ 공포도(G.fear)는 '시민의 위험 인식'이다. 감염병의 실제 위험(감염 모형)과는 별개이며, 시민이 익숙해져도 실제 위험은 줄지 않는다.
//   시민 심리는 (1) 자발적 행동 변화(외출·마스크)를 통해서만 실제 전파에 영향을 준다.
// - 언론 우호도(media): 신문 논조, 기자회견 질문 강도, 신뢰도·협조도·공포도에 영향
// - 정치적 부담(politic): 정책 승인 지연, 추가 예산, 시행 제한, 완화 압박, 청문회·사퇴 요구·해임
(function (root) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const L = x => Math.log10(1 + Math.max(0, x));
  // 사건 종류별 충격(공포, 정치적 부담, 언론). 좋은 소식은 음수
  const FEAR = { firstConf: 20, firstSevere: 14, firstDeath: 22, lethal: 22, deathSurge: 10, hoard: 0, import: 8, community: 12, variant: 15, cluster: 12, equip: 6, fake: 8, protest: 2, volunteer: -4, donation: -2, goodcomply: -5, doctors: -4 };
  const POL = { lethal: 6, deathSurge: 4, hoard: 3, firstDeath: 4, import: 3, community: 5, protest: 10, variant: 4, cluster: 4, fake: 3, equip: 3, donation: -3, goodcomply: -3, doctors: -4, volunteer: -2 };
  const MED = { firstConf: 2, firstSevere: 1, firstDeath: -2, lethal: -2, deathSurge: -3, hoard: -3, import: -1, community: -3, fake: -6, cluster: -3, equip: -4, volunteer: 4, donation: 3, doctors: 4, goodcomply: 3, protest: -3, variant: -1 };
  const NO_HABITUATION = ['lethal', 'deathSurge']; // 새로운 위협은 적응해도 공포를 다시 키운다
  const BLOCKED = ['lockdown', 'facility']; // 정치적 부담이 매우 높으면 국회가 제동을 거는 정책

  const tone = G => (G.media >= 60 ? 'friendly' : G.media >= 38 ? 'neutral' : 'critical');
  // 시민 협조도에 따른 방역 정책의 실효율: 같은 정책도 협조가 낮으면 감염 억제 효과가 줄어든다
  const effMul = G => clamp(0.35 + 0.75 * G.comply, 0.4, 1.1);
  const delayP = G => (G.politic >= 45 ? clamp((G.politic - 40) / 70, 0, 0.85) : 0);
  const blocked = (G, id) => G.politic >= 70 && BLOCKED.includes(id);
  const extraCost = (G, id) => (PolicyData.BY_ID[id].strong && G.politic >= 55 ? Math.floor((G.politic - 50) / 10) : 0);
  const incomeMul = G => clamp(1 + (45 - G.politic) / 150, 0.7, 1.2);
  const costOf = (G, id) => (id === 'wait' ? 0 : Math.ceil(PolicyData.BY_ID[id].cost * (['beds', 'center', 'staff'].includes(id) ? (G.bedCostMul || 1) : 1)) + extraCost(G, id));

  // 최초 발생 충격: 최초 확진자·중증 환자·사망자는 한 번만 일어나는 큰 사건이다
  function firsts(G, c) {
    const out = [], f = G.firsts;
    if (!f.conf && c.ever > 0) { f.conf = true; G.firstDay = G.model.day; out.push({ type: 'firstConf', text: '지역 첫 확진자가 나왔습니다. 시민들의 불안이 퍼지기 시작합니다.', cls: 'w' }); }
    if (!f.severe && c.sev > 0) { f.severe = true; out.push({ type: 'firstSevere', text: '첫 중증 환자가 발생했습니다. 이 병이 위험하다는 인식이 빠르게 퍼지고 있습니다.', cls: 'w' }); }
    if (!f.death && c.dead > 0) { f.death = true; out.push({ type: 'firstDeath', text: '첫 사망자가 발생했습니다. 시민 불안이 크게 번지고 있습니다.', cls: 'w' }); }
    return out;
  }

  // 공포도가 시민의 자발적 행동을 바꾼다: 높으면 외출 감소·마스크, 낮으면 외부 활동 증가(이것만 실제 전파에 영향)
  function behavior(G) {
    const f = G.fear;
    let contact = 1;
    if (f >= 50) contact = 1 - 0.30 * clamp((f - 50) / 50, 0, 1);
    else if (f < 25) contact = 1 + 0.18 * clamp((25 - f) / 25, 0, 1);
    const mask = f >= 40 ? 1 - 0.12 * clamp((f - 40) / 50, 0, 1) : 1;
    return { contact, mask };
  }

  // 실제 위험도(당국이 볼 수 있는 자료로 평가): 시민의 공포와 별개. 병상 부담·전파 추세·치명도 수준
  function realRisk(G) {
    const m = G.model, c = Model.cached(m), per = 100000 / (Model.P.N * Model.P.UNIT);
    const strain = (c.I2 + c.H) / Math.max(1, m.beds), sev = (c.I2 + c.H) * Model.P.UNIT * per;
    const leth = Math.sqrt((m.severeMul || 1) * (m.deathH / 0.09));
    const presence = Math.min(1, Model.infectedNow(c) / (0.002 * Model.P.N)); // 감염자가 거의 없으면 Rt 항은 작다
    const x = (0.9 * strain + 0.45 * Math.max(0, (G.rtEst ? G.rtEst.v : 0) - 0.8) * presence + 0.12 * L(sev)) * leth;
    return clamp(100 * (1 - Math.exp(-x * 1.3)), 0, 100);
  }

  // 하루가 끝날 때 공포·적응·피로·신뢰·정치적 부담·언론을 서로 영향 주며 갱신한다
  // c: {newDead(기준 200명당), denied, seenFrac, ratio(중증/병상), estRt, strong, events, starts, agenda,
  //     newConfP, sevP, newDeadP(명), vaccCov, restrict}
  function update(G, c) {
    const goodDay = c.estRt < 1 && c.ratio < 0.6 && c.denied === 0;
    const badDay = c.ratio >= 0.85 || c.denied > 0 || c.estRt > 1.25;
    const ad = G.adapt, per = 100000 / (Model.P.N * Model.P.UNIT);
    let fs = 0, ps = 0, ms = 0, ts = 0, threat = false;
    c.events.forEach(e => {
      const habit = NO_HABITUATION.includes(e.type) ? 1 : 1 - 0.5 * ad;
      fs += (FEAR[e.type] || 0) * habit; ps += POL[e.type] || 0; ms += MED[e.type] || 0;
      if (e.type === 'cluster' && !G.firsts.cluster) { G.firsts.cluster = true; fs += 16 * habit; } // 최초 집단감염 충격
      if (NO_HABITUATION.includes(e.type)) threat = true;
    });
    if (c.denied > 0) { fs += 6; threat = true; } // 병상 부족: 후반부라도 공포가 다시 오른다
    c.starts.forEach(s => {
      if (s.id === 'vaccine') fs -= 8; if (s.id === 'therapy') fs -= 6; if (s.id === 'campaign') ms += 2;
      if (s.id === 'open') { ms += 5; ts += 1; fs += 4; } if (s.id === 'subsidy') ps -= 6; if (s.id === 'lockdown') { fs += 6; ps += 4; }
    });
    if (c.agenda) { ps += c.agenda.ok ? -3 : 8; ts += c.agenda.ok ? 1 : -2; ms += c.agenda.ok ? 1 : -2; }

    // 사회적 적응: 첫 확진 이후 시간이 지날수록 같은 숫자에 덜 놀란다. 새로운 위협은 적응을 일부 되돌린다(민감화)
    if (G.firsts.conf) { const t = clamp(1 - Math.exp(-(G.model.day - G.firstDay) / 30), 0, 0.85); if (t > G.adapt) G.adapt += (t - G.adapt) * 0.25; }
    if (threat) G.adapt *= 0.8;

    // 심리적 둔감화: 확진자 수와 공포는 비례하지 않고 로그 관계(Kim et al., 2024). 중증·사망은 둔감화가 약하다
    const cases = 20 * L(c.newConfP * per) * (1 - 0.6 * ad);
    const sevT = (12 * L(c.sevP * per) + 18 * L(c.newDeadP * per * 10)) * (1 - 0.3 * ad);
    const strainT = c.ratio >= 0.85 ? 14 : c.ratio >= 0.6 ? 6 : 0;
    const trustDamp = 1 - 0.25 * clamp((G.trust - 50) / 50, -1, 1); // 정부를 믿을수록 같은 상황에서 덜 불안하다는 모형 가정
    const sevRate = c.sevP / Math.max(1, c.confP || 1);
    G.peakSevRate = Math.max(G.peakSevRate || 0, sevRate);
    // 위험 인식 변화: 백신·치료제·중증화율 감소·의료 안정은 공포를 낮춘다
    const relief = 22 * c.vaccCov + (G.therapyOn ? 12 : 0) + (G.peakSevRate > 0.05 && sevRate < 0.6 * G.peakSevRate ? 8 : 0) + (c.ratio < 0.45 && ad > 0.3 ? 6 : 0);
    // 언론: 비판 보도는 위험이 클 때 경각심을 높이고, 호의적 보도는 평온할 때 방심을 키운다
    let media = 0;
    if (G.media < 40 && badDay) media += 10;
    if (G.media > 60 && !badDay) media -= 6;
    const raw = (8 + cases + sevT + strainT) * trustDamp; // 포화 곡선: 아무리 커도 공포가 100에 붙어 있지는 않는다
    const target = clamp(100 * (1 - Math.exp(-raw / 65)) - relief + media, 0, 100);
    G.fear = clamp(G.fear + (target - G.fear) * 0.2 + fs, 0, 100);

    // 방역 피로: 규제가 길어질수록 쌓이고, 규제를 풀면 서서히 풀린다
    G.fatigue = clamp(G.fatigue + 1.4 * c.restrict * (G.fatMul || 1) - 0.8, 0, 100);

    G.trust = clamp(G.trust + (G.sat - 50) * 0.02 + (G.media - 50) * 0.025 - c.newDead - c.denied * 1.5 + ts + (goodDay ? 0.4 : 0) - (badDay ? 0.6 : 0), 0, 100);
    G.econFear = clamp(G.econFear + ((100 - G.econ) * 0.8 - G.econFear) * 0.2, 0, 100);
    // 정치적 부담: 효과적인 정책도 경제 피해·규제 피로로 쌓일 수 있고, 성과가 좋으면 줄어든다
    const polTarget = Math.max(0, 55 - G.sat) * 0.9 + Math.max(0, 40 - G.trust) * 0.7 + Math.max(0, 60 - G.econ) * 0.7 + c.strong * 7 + c.newDead * 3 + G.fatigue * 0.25
      - (goodDay ? 6 : 0) - Math.max(0, G.media - 55) * 0.25 + Math.max(0, 45 - G.media) * 0.25;
    G.politic = clamp(G.politic + ((polTarget - G.politic) * 0.2 + ps) * (G.polMul || 1), 0, 100);
    const mt = 50 + (G.trust - 50) * 0.35 - (G.politic - 45) * 0.2 - G.fatigue * 0.08 + (goodDay ? 6 : 0) - (badDay ? 9 : 0);
    G.media = clamp(G.media + (mt - G.media) * 0.2 + ms, 0, 100);
  }

  // 극단적 정치적 부담: 청문회(75↑) → 사퇴 요구(90↑) → 해임(92↑가 사흘 지속)
  function checkForced(G) {
    const d = G.model.day;
    G.highDays = G.politic >= 92 ? (G.highDays || 0) + 1 : 0;
    if (G.resignShown && G.highDays >= 3 && !G.fired) G.fired = 'fired';
    if (G.forced || G.fired) return;
    if (G.politic >= 90 && !G.resignShown && d >= 8) { G.forced = 'resign'; G.resignShown = true; }
    else if (G.politic >= 75 && d >= 6 && d - (G.lastHearing == null ? -99 : G.lastHearing) >= 8) { G.forced = 'hearing'; G.lastHearing = d; }
  }

  // 국회가 예산을 풀어 주는 날(정치적 부담이 낮고 신뢰가 높을 때 가끔)
  function bonus(G) {
    if (G.politic <= 30 && G.trust >= 55 && G.model.day >= 6 && G.model.day - (G.lastBonus || -99) >= 7 && G.rnd() < 0.15) {
      G.lastBonus = G.model.day; const n = 10 + Math.floor(G.rnd() * 6); G.budget += n;
      return { text: `국회가 방역 추경 예산 ${n}을 통과시켰습니다. 정치적 여유가 정책의 폭을 넓혀 줍니다.`, cls: 'g' };
    }
    return null;
  }

  // 화면에 보여 줄 "지금 어떤 영향이 작용 중인지" 요약
  function status(G) {
    const t = tone(G), out = [];
    out.push(t === 'friendly' ? { c: 'good', t: '📰 언론 호의적: 신뢰·협조 소폭↑, 단 안심 보도로 경각심↓(방심 주의)' }
      : t === 'critical' ? { c: 'warn', t: '📰 언론 비판적: 신뢰·협조에 부담. 다만 위험이 실제로 클 땐 경각심을 높이는 효과도' }
        : { c: '', t: '📰 언론 중립적: 사실 위주 보도' });
    const p = G.politic;
    out.push(p >= 70 ? { c: 'bad', t: `🏛 정치적 위기: 이동 제한·시설격리 국회 제동 · 강한 정책 지연 ${Math.round(delayP(G) * 100)}% · 예산 수입 ${Math.round((incomeMul(G) - 1) * 100)}%` }
      : p >= 45 ? { c: 'warn', t: `🏛 정치적 압박: 강한 정책 승인 지연 ${Math.round(delayP(G) * 100)}% · 예산 수입 ${Math.round((incomeMul(G) - 1) * 100)}%${p >= 55 ? ' · 강한 정책에 정치 비용' : ''}` }
        : p <= 30 ? { c: 'good', t: '🏛 정치적 여유: 추경 예산을 확보할 가능성, 정책을 비교적 자유롭게 시행' } : { c: '', t: '🏛 정치적 부담 보통' });
    out.push({ c: effMul(G) < 0.7 ? 'warn' : '', t: `🤝 시민 협조 ${Math.round(G.comply * 100)}% → 정책 실효율 ${Math.round(effMul(G) * 100)}% (같은 정책도 협조가 낮으면 감염 억제 효과가 줄어듭니다)` });
    const b = behavior(G), real = realRisk(G);
    if (b.contact < 0.97) out.push({ c: 'good', t: `😨 공포 높음: 시민 자발적 외출 −${Math.round((1 - b.contact) * 100)}%, 마스크 자발 착용↑ · 과하면 사재기·소비 위축` });
    else if (b.contact > 1.03) out.push({ c: 'warn', t: `😌 경계심 낮음: 외출·접촉 +${Math.round((b.contact - 1) * 100)}% (감염 위험은 그대로인데 시민이 방심하고 있습니다)` });
    if (G.adapt >= 0.3) out.push({ c: G.adapt > 0.5 && real >= 60 ? 'bad' : '', t: `🧠 사회적 적응 ${Math.round(G.adapt * 100)}%: 같은 확진자 수에도 시민의 공포 반응이 줄었습니다${real >= 60 ? ` — 하지만 실제 위험도는 ${Math.round(real)}로 여전히 높습니다` : ''}` });
    if (G.fatigue >= 25) out.push({ c: G.fatigue >= 55 ? 'bad' : 'warn', t: `😮‍💨 방역 피로 ${Math.round(G.fatigue)}: 협조도 −${Math.round(G.fatigue * 0.25)}%p · 정치적 부담 +${Math.round(G.fatigue * 0.25)} (규제를 풀면 서서히 회복)` });
    return out;
  }

  // 기자회견 질문 구성에 사용: 언론이 비판적일수록 공격·정책 비판형이 늘고, 초기에는 확진자 수 중심, 후기에는 중증·사망·의료·경제 중심으로 바뀐다
  function stance(G) {
    const hostile = clamp((50 - G.media) / 50, -1, 1), ad = G.adapt;
    return { tone: tone(G), intensity: clamp(0.5 + hostile * 0.5, 0, 1),
      weights: { attack: 1 + hostile * 1.2, info: 1, emotion: 1, critic: 1 + hostile * 0.8, hope: 1 - hostile * 0.6 },
      focus: { cases: 1 - ad, severe: 0.5 + 0.5 * ad, economy: 0.3 + 0.7 * ad } };
  }

  root.Mood = { tone, effMul, delayP, blocked, extraCost, incomeMul, costOf, firsts, behavior, realRisk, update, checkForced, bonus, status, stance, BLOCKED };
})(window);
