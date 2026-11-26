// 도시 구역(6개)과 시설 배치, 시민이 어느 시설에 있는지(정책 반영), 시설 정보
(function (root) {
  const hash = Sprites.hash;
  const DIST = {
    downtown: { name: '중심가', items: ['city_hall', 'bank', 'cinema', 'cafe_street'] },
    residential: { name: '주거', items: ['apt', 'houses', 'park', 'mart'] },
    edu: { name: '교육·문화', items: ['school', 'university', 'library', 'academy'] },
    medical: { name: '의료·복지', items: ['hospital', 'pharmacy', 'nursing_home', 'covid_center'] },
    industry: { name: '산업·교통', items: ['office', 'factory', 'subway', 'bus_terminal'] },
    outskirts: { name: '외곽', items: ['grave', 'church', 'stadium', 'lake'] }
  };
  const ORDER = Object.keys(DIST);
  const FAC_DIST = {};
  ORDER.forEach(d => DIST[d].items.forEach((f, i) => (FAC_DIST[f] = { d, i })));
  const cell = i => ({ x: (i % 2) * 240, y: Math.floor(i / 2) * 150 });

  // 필수 시설(이동 제한 중에도 열려 있는 곳)
  const ESSENTIAL = ['mart', 'pharmacy', 'hospital', 'nursing_home', 'covid_center', 'subway', 'bus_terminal', 'factory', 'city_hall', 'bank'];

  function homeFac(p) { return hash(p.id, 33) < 0.62 ? 'apt' : 'houses'; }
  function workFac(p) {
    const r = hash(p.id, 31);
    return r < 0.3 ? 'office' : r < 0.42 ? 'factory' : r < 0.52 ? 'mart' : r < 0.6 ? 'cafe_street' : r < 0.66 ? 'cinema' : r < 0.72 ? 'bank' : r < 0.78 ? 'city_hall' : r < 0.83 ? 'subway' : r < 0.87 ? 'bus_terminal' : r < 0.91 ? 'pharmacy' : r < 0.96 ? 'nursing_home' : 'covid_center';
  }
  function schoolFac(p) { const r = hash(p.id, 32); return r < 0.74 ? 'school' : r < 0.86 ? 'academy' : r < 0.94 ? 'library' : 'university'; }
  function leisureFac(p, day) {
    const r = hash(p.id * 7 + day, 34);
    return r < 0.38 ? homeFac(p) : r < 0.54 ? 'park' : r < 0.68 ? 'mart' : r < 0.76 ? 'church' : r < 0.84 ? 'lake' : r < 0.9 ? 'stadium' : r < 0.95 ? 'library' : 'cafe_street';
  }

  // flags: {school, hours, remote, lockdown}. 시설이 닫힌 곳은 closedSet에 들어 있다
  function closedSet(flags) {
    const s = new Set();
    if (flags.school || flags.lockdown) ['school', 'academy', 'university', 'library'].forEach(f => s.add(f));
    if (flags.hours || flags.lockdown) ['cafe_street', 'cinema'].forEach(f => s.add(f));
    if (flags.remote || flags.lockdown) s.add('office');
    if (flags.lockdown) ['stadium', 'church', 'park', 'lake'].forEach(f => s.add(f));
    return s;
  }

  // 시민이 지금 있는 시설
  function locate(p, model, flags, closed) {
    if (p.st === 'D') return 'grave';
    if (p.st === 'H') return 'hospital';
    if (p.st === 'I2') return homeFac(p);
    if (p.conf && model.policy.isolate > 0.3 && (p.st === 'E1' || p.st === 'E2' || p.st === 'I1')) return homeFac(p);
    let f = p.job === 'school' ? schoolFac(p) : p.job === 'work' ? workFac(p) : leisureFac(p, model.day);
    if (closed.has(f)) f = homeFac(p);
    if (flags.lockdown && !ESSENTIAL.includes(f)) f = homeFac(p);
    return f;
  }

  // 시설별 이용 인원(대표 시민 수), 확진 수
  function stats(model, flags) {
    const closed = closedSet(flags), st = {};
    Object.keys(FAC_DIST).forEach(f => (st[f] = { n: 0, conf: 0, closed: closed.has(f) }));
    model.people.forEach(p => { const f = locate(p, model, flags, closed), s = st[f]; s.n++; if (p.conf && p.st !== 'R' && p.st !== 'S' && p.st !== 'D') s.conf++; });
    return st;
  }

  const FAC_NOTE = {
    school: '휴교나 이동 제한이면 문이 닫히고 학생은 집에 머뭅니다.', academy: '학교가 닫히면 함께 문을 닫습니다.', university: '휴교 시 수업이 중단됩니다.', library: '휴교·이동 제한 시 폐쇄됩니다.',
    office: '재택근무 권고 시 직원이 집으로 돌아갑니다.', cafe_street: '영업시간 제한·이동 제한 시 셔터가 내려갑니다.', cinema: '영업시간 제한·이동 제한 시 영업을 멈춥니다.',
    hospital: '중증 환자가 병상에 입원합니다. 병상은 한정돼 있습니다.', covid_center: '생활치료센터를 열면 경증 환자를 분리합니다.', church: '이동 제한 시 모임이 중단됩니다.',
    stadium: '이동 제한 시 폐쇄됩니다.', park: '이동 제한 시 폐쇄됩니다.', lake: '이동 제한 시 폐쇄됩니다.', grave: '사망자가 안치됩니다.', mart: '필수 시설이라 이동 제한 중에도 열려 있습니다.',
    pharmacy: '필수 시설입니다.', nursing_home: '고령자가 많아 감염 시 중증 위험이 큽니다.', subway: '출퇴근 시간 혼잡한 시설입니다.', bus_terminal: '이동이 많은 시설입니다.', factory: '필수 시설로 분류돼 이동 제한 중에도 가동됩니다.',
    city_hall: '행정 기능 유지가 중요합니다.', bank: '필수 시설입니다.', apt: '주거 공간. 격리 중인 환자가 머뭅니다.', houses: '주거 공간. 격리 중인 환자가 머뭅니다.'
  };

  root.Districts = { DIST, ORDER, FAC_DIST, cell, locate, closedSet, stats, FAC_NOTE, homeFac };
})(window);
