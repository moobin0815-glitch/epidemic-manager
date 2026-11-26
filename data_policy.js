// 정책 목록(실제 방역에서 쓰인 선택지를 단순화한 것). 효과 수치는 화면에 보이지 않고 결과로만 알 수 있다.
// cost: 선택할 때 예산 / delay: 효과가 시작되기까지 일수 / dur: 효과가 유지되는 일수
// econ, sat: 효과가 유지되는 날마다 경제지수·만족도에 주는 영향 / eco, sat 등급(1~3)은 카드에 점으로만 표시
(function (root) {
  const CATS = { contact: '접촉 줄이기', prob: '전파 확률 줄이기', isolate: '발견·격리', capacity: '의료 용량', social: '사회·장기 대책' };

  const POLICIES = [
    { strong: true, id: 'hours', cat: 'contact', name: '영업시간 제한', desc: '식당·카페 등 영업시간을 줄여 저녁 모임을 막는다. 회사와 학교 주변 접촉이 줄지만 자영업자가 힘들어한다.',
      cost: 0, delay: 0, dur: 3, econ: -2.5, sat: -1.2, eco: 3, sa: 2, fx: { mult: { work: 0.7, school: 0.9, home: 1 } } },
    { strong: true, id: 'school', cat: 'contact', name: '휴교', desc: '학교를 닫는다. 학생 사이 접촉은 크게 줄지만 돌봄 부담이 생기고 집 안 접촉은 늘 수 있다.',
      cost: 0, delay: 1, dur: 4, econ: -1.2, sat: -1.5, eco: 2, sa: 2, fx: { mult: { school: 0.25, work: 1, home: 1.1 } } },
    { id: 'remote', cat: 'contact', name: '재택근무 권고', desc: '회사에 재택근무를 권고한다. 강제가 아니라서 얼마나 따를지는 시민 협조에 달렸다.',
      cost: 2, delay: 0, dur: 3, econ: -1.5, sat: -0.5, eco: 2, sa: 1, fx: { mult: { work: 0.5, school: 1, home: 1 } } },
    { strong: true, id: 'lockdown', cat: 'contact', name: '지역 이동 제한', desc: '도시 전체의 이동과 모임을 강하게 막는다. 가장 확실하게 접촉을 줄이지만 경제와 시민 불만이 크다.',
      cost: 0, delay: 0, dur: 3, econ: -5, sat: -2.5, eco: 3, sa: 3, fx: { mult: { work: 0.45, school: 0.45, home: 0.6 } } },

    { id: 'mask', cat: 'prob', name: '마스크 의무화', desc: '실내외 마스크 착용을 의무로 한다. 접촉당 전파 확률이 낮아지고, 시민이 잘 따를수록 효과가 크다.',
      cost: 5, delay: 0, dur: 4, econ: -0.4, sat: -0.5, eco: 1, sa: 1, fx: { mask: 0.30 } },
    { id: 'vent', cat: 'prob', name: '환기·실내 인원 제한', desc: '실내 환기를 의무화하고 인원을 제한한다. 효과는 작지만 마스크와 함께 쓰면 도움이 된다.',
      cost: 4, delay: 0, dur: 4, econ: -1.5, sat: -0.5, eco: 2, sa: 1, fx: { mask: 0.15 } },

    { id: 'test', cat: 'isolate', name: '검사 확대', desc: '무료 검사소를 늘려 증상 없는 사람도 찾아낸다. 숨은 감염이 드러나 확진자가 갑자기 늘어 보일 수 있다.',
      cost: 9, delay: 1, dur: 4, econ: -0.3, sat: 0.3, eco: 1, sa: 1, fx: { test: { E1: 0.04, E2: 0.12, I1: 0.6 } } },
    { id: 'trace', cat: 'isolate', name: '역학조사·접촉자 추적', desc: '확진자의 동선을 조사해 접촉자를 찾는다. 검사와 함께 쓸 때 효과가 크고 사생활 침해 논란이 있다.',
      cost: 8, delay: 1, dur: 4, econ: 0, sat: -0.8, eco: 1, sa: 2, fx: { trace: 0.5 } },
    { id: 'homeiso', cat: 'isolate', name: '자가격리 강화', desc: '확진자와 접촉자가 집에서 격리하게 한다. 확진되지 않은 감염자에게는 효과가 없다.',
      cost: 4, delay: 0, dur: 4, econ: -0.5, sat: -1.3, eco: 1, sa: 2, fx: { isolate: 0.55 } },
    { strong: true, id: 'facility', cat: 'isolate', name: '시설격리', desc: '확진자를 지정 시설에 격리한다. 차단 효과가 가장 높지만 시민의 거부감이 크다.',
      cost: 9, delay: 1, dur: 4, econ: -0.8, sat: -2.5, eco: 1, sa: 3, fx: { isolate: 0.85 } },

    { id: 'beds', cat: 'capacity', name: '병상 확충', desc: '병상을 영구적으로 늘린다. 준비하는 데 며칠이 걸리고 예산을 많이 쓴다.',
      cost: 20, delay: 3, dur: 1, econ: 0, sat: 0, eco: 1, sa: 1, fx: {}, onStart: 'beds' },
    { id: 'center', cat: 'capacity', name: '임시 생활치료센터', desc: '경증 확진자를 센터에 분리하고 병상 여력을 만든다. 운영하는 동안만 효과가 있다.',
      cost: 14, delay: 2, dur: 6, econ: 0, sat: 0, eco: 1, sa: 1, fx: { isolate: 0.5, bedsTemp: 3 } },
    { id: 'staff', cat: 'capacity', name: '의료진 파견', desc: '다른 지역에서 의료진을 불러 병상을 더 운영한다. 일정 기간만 유지된다.',
      cost: 11, delay: 1, dur: 5, econ: 0, sat: 0.5, eco: 1, sa: 1, fx: { bedsTemp: 3 } },

    { id: 'vaccine', cat: 'social', name: '백신 확보·접종', desc: '백신을 확보해 접종한다. 효과가 나오기까지 오래 걸리고 한 번만 쓸 수 있다.',
      cost: 32, delay: 9, dur: 12, econ: 0, sat: 0, eco: 1, sa: 1, once: true, fx: { vaccRate: 0.035 } },
    { id: 'therapy', cat: 'social', name: '치료제 확보', desc: '치료제를 확보한다. 감염 예방이 아니라 중증과 사망을 줄이고, 한 번만 쓸 수 있다.',
      cost: 24, delay: 6, dur: 1, econ: 0, sat: 0, eco: 1, sa: 1, once: true, fx: {}, onStart: 'therapy' },
    { id: 'subsidy', cat: 'social', name: '재난지원금', desc: '시민과 소상공인에게 지원금을 준다. 감염에는 영향이 없지만 경제와 시민 만족도를 회복시킨다.',
      cost: 20, delay: 0, dur: 1, econ: 0, sat: 0, eco: 1, sa: 1, fx: {}, onStart: 'subsidy' },
    { id: 'campaign', cat: 'social', name: '방역 홍보', desc: '방역 수칙 홍보 캠페인을 한다. 정책을 따르는 시민이 늘어나 다른 정책의 효과가 커진다.',
      cost: 5, delay: 0, dur: 4, econ: 0, sat: 0.3, eco: 1, sa: 1, fx: { comply: 0.1 } },
    { id: 'open', cat: 'social', name: '정보 투명 공개', desc: '확진 현황과 방역 근거를 모두 공개한다. 불안은 있지만 정부를 신뢰하는 시민이 늘어난다.',
      cost: 3, delay: 0, dur: 1, econ: 0, sat: 0, eco: 1, sa: 1, fx: {}, onStart: 'open' }
  ];

  const BY_ID = {};
  POLICIES.forEach(p => (BY_ID[p.id] = p));
  root.PolicyData = { CATS, POLICIES, BY_ID };
})(window);
