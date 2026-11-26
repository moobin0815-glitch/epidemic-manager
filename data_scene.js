// 삽화·기사 문구 데이터: 주제별 삽화 설정(OF), 안건 → 주제 연결(AG), 삽화 캡션(CAP), 서브헤드(SUB), 정부 입장(GOV)
(function (root) {
  const o = (bg, mood, crowd, extra) => Object.assign({ bg, mood, crowd, time: 'day' }, extra || {});
  const OF = {
    // 사건
    firstConf: o('vax_center', 'tense', 1, { sev: 1, props: ['test'], time: 'evening' }), firstSevere: o('ward', 'tense', 1, { sev: 1, time: 'night' }), firstDeath: o('ward', 'sad', 1, { sev: 2, time: 'night' }),
    lethal: o('city_hall', 'tense', 2, { sev: 2, time: 'night' }), hoard: o('market_street', 'tense', 3, { sev: 2, time: 'evening', emo: 'worry' }), deathSurge: o('hospital_hall', 'sad', 3, { sev: 3, time: 'night' }), tired: o('market_street', 'sad', 1, { sev: 0, emo: 'sad' }),
    import: o('vax_center', 'tense', 1, { sev: 1, props: ['test'] }), community: o('building_taped', 'uneasy', 1, { sev: 1, time: 'evening' }),
    variant: o('city_hall', 'tense', 1, { time: 'night' }), cluster: o('building_taped', 'tense', 2, { sev: 2, time: 'evening' }),
    equip: o('hospital_hall', 'tense', 2, { sevFrom: 'ratio' }), volunteer: o('ward', 'hopeful', 1, { sev: 1 }),
    fake: o('subway', 'uneasy', 2, { sev: 1 }), donation: o('city_hall', 'hopeful', 1, { sev: 0 }),
    goodcomply: o('market_street', 'hopeful', 1, { sev: 0 }), protest: o('shop_closed', 'angry', 2, { sev: 2, time: 'evening', props: ['protest'] }),
    doctors: o('ward', 'hopeful', 1, { sev: 1 }),
    // 상태
    bedfull: o('hospital_hall', 'tense', 3, { sev: 3, time: 'night' }), death: o('ward', 'sad', 1, { sev: 2, time: 'night' }),
    surge: o('vax_center', 'tense', 3, { sev: 2, props: ['test'], time: 'evening' }), ecolow: o('shop_closed', 'sad', 1, { sev: 2, time: 'evening' }),
    satlow: o('city_hall', 'angry', 2, { sev: 1, props: ['protest'], time: 'evening' }), decline: o('market_street', 'hopeful', 2, { sev: 0, emo: 'smile' }),
    agenda: o('city_hall', 'tense', 1), wait: o('market_street', 'calm', 1, { sev: 0 }),
    // 정책
    hours: o('market_street', 'uneasy', 1, { sev: 1, time: 'evening', emo: 'worry' }), school: o('school_front', 'sad', 0, { sev: 1, props: ['closed'] }),
    remote: o('market_street', 'calm', 0, { sev: 0 }), lockdown: o('market_street', 'sad', 0, { sev: 1, time: 'evening' }),
    mask: o('subway', 'calm', 2, { sev: 1 }), vent: o('subway', 'calm', 1, { sev: 1 }),
    test: o('vax_center', 'tense', 2, { sev: 1, props: ['test'] }), trace: o('building_taped', 'calm', 1, { sev: 1 }),
    homeiso: o('gym_center', 'calm', 1, { sev: 1 }), facility: o('gym_center', 'tense', 2, { sev: 2 }),
    beds: o('ward', 'hopeful', 1, { sev: 1 }), center: o('gym_center', 'calm', 1, { sev: 1 }), staff: o('ward', 'hopeful', 1, { sev: 1 }),
    vaccine: o('vax_center', 'hopeful', 3, { sev: 0, emo: 'smile' }), therapy: o('ward', 'hopeful', 1, { sev: 1 }),
    subsidy: o('market_street', 'hopeful', 2, { sev: 0, emo: 'smile' }), campaign: o('subway', 'hopeful', 2, { sev: 0 }),
    open: o('city_hall', 'calm', 2, { sev: 0 })
  };
  // 안건 id → 주제
  const AG = { school_case: 'school', festival: 'goodcomply', vaccine_priority: 'vaccine', doctors_resign: 'bedfull', merchants: 'ecolow', fake_news: 'fake',
    work_cluster: 'cluster', visitors: 'fake', hospital_partner: 'beds', masks_short: 'mask', transit: 'mask', nightlife: 'hours', survey: 'satlow', test_kits: 'test',
    religion: 'cluster', exam: 'school', volunteers: 'volunteer', politics: 'satlow', elder_care: 'beds', delivery: 'trace', cold_wave: 'facility', tracing_app: 'trace' };

  // 삽화 캡션: 배경별 심각도(0~3)에 맞는 한 줄
  const CAP = {
    hospital_hall: ['복도는 한산하고 의료진이 여유롭게 오간다', '복도 의자에 환자가 늘기 시작했다', '대기 환자가 복도를 채웠고 구급차가 줄지어 섰다', '복도까지 환자가 이어졌고 구급차 3대가 대기 중이다'],
    ward: ['병동에는 빈 침대가 넉넉하다', '병상 절반이 찼지만 아직 여유가 있다', '병상 대부분이 찼고 의료진이 분주하다', '남은 병상이 거의 없다'],
    subway: ['출근길 지하철, 대부분이 마스크를 썼다', '객차 안 승객들이 거리를 두려 애쓴다', '붐비는 지하철, 마스크 쓰지 않은 승객도 보인다', '출퇴근 시간 지하철이 빈틈없이 찼다'],
    market_street: ['한산한 시장 골목', '평소처럼 오가는 시민들', '붐비는 시장 골목에 인파가 몰렸다', '인파로 가득 찬 골목, 거리두기는 찾기 어렵다'],
    school_front: ['아이들이 등교하는 학교 앞', '교문 앞에서 학부모가 아이들을 배웅한다', '학교 앞이 어수선하다', '교문이 닫힌 학교 앞'],
    building_taped: ['방역 요원이 건물을 점검한다', '방역 테이프가 둘러진 건물 앞', '방역복 요원들이 건물 안팎을 소독 중이다', '건물 전체가 폐쇄되고 요원들이 긴급 투입됐다'],
    vax_center: ['접종센터는 한산하고 차분하다', '접종센터 앞에 대기줄이 생겼다', '접종·검사 대기줄이 길게 이어졌다', '센터 앞이 시민으로 가득 찼다'],
    shop_closed: ['상점들이 문을 열고 있다', '일부 가게가 셔터를 내렸다', '셔터가 내려진 가게가 늘었다', '골목 대부분의 가게가 문을 닫았다'],
    gym_center: ['센터는 비어 있고 정돈돼 있다', '체육관 간이침대에 환자가 입소했다', '간이침대가 거의 찼다', '센터가 가득 차 추가 시설이 필요하다'],
    city_hall: ['시청 앞은 평온하다', '시청 앞에 시민들이 모여 있다', '시청 앞 분위기가 무겁다', '시청 앞이 항의로 어수선하다']
  };

  const SUB = {
    firstConf: '시민 불안 확산, 방역 당국 접촉자 추적 착수', firstSevere: '이 병은 가볍지 않다는 인식 확산', firstDeath: '시민 불안 급속 확산, 의료 대응 점검', lethal: '중증·사망 위험 커질 수 있어', hoard: '불안 심리에 생필품 사재기', deathSurge: '의료 대응과 병상 점검 시급', tired: '규제 장기화에 협조 흔들',
    import: '입국자 접촉자 추적 중, 지역사회 전파 여부가 관건', community: '확진되지 않은 감염자가 이미 퍼져 있을 수도',
    variant: '기존 정책 효과 줄어들 수도…대책 재점검', cluster: '확진되지 않은 감염자 더 있을 수도', equip: '일부 병상 며칠간 사용 불가', volunteer: '병상 운영 숨통 트이나',
    fake: '근거 없는 소문에 수칙 지키지 않는 시민 늘어', donation: '방역 예산에 보탬, 투명한 사용이 관건', goodcomply: '시민 협조가 정책 효과를 키운다', protest: '"방역도 좋지만 생계가 먼저"',
    doctors: '현장 의료진 지지 성명', bedfull: '중환자 병상 가동률 한계, 입원 못 한 환자 발생', death: '의료 용량과 치료 시기가 사망 위험을 가른다',
    surge: '숨은 감염이 드러난 결과인지, 실제 확산인지는 아직 알 수 없어', ecolow: '장기 규제에 민생 한계', satlow: '불만이 쌓이면 방역 수칙 준수가 떨어진다', decline: '낙관은 이르다, 숨은 감염 남아 있을 수도',
    wait: '새 대책 없이 상황 지켜보기', hours: '저녁 모임은 줄었지만 자영업자 한숨', school: '학교 안 접촉은 줄었으나 돌봄 공백', remote: '권고라 효과는 회사마다 달라',
    lockdown: '거리는 조용해졌지만 시민 피로감 커져', mask: '착용률이 높을수록 효과 커', vent: '작은 수칙이지만 매장 부담', test: '숨은 감염 드러나며 확진자 늘어 보일 수도',
    trace: '접촉자 찾기 속도, 사생활 논란도', homeiso: '확진자 대상으로만 효과, 격리자 지원이 숙제', facility: '차단 효과 확실, 시민 거부감 높아', beds: '병상 확충 착수, 현장 반응은',
    center: '경증 환자 분리로 병원 부담 줄어', staff: '파견 의료진 합류, 병상 운영 안정', vaccine: '접종자가 늘수록 유행은 약해진다', therapy: '중증으로 가는 환자 줄 것으로 기대',
    subsidy: '소비 일시적으로 살아나', campaign: '수칙 따르는 시민 늘었다', open: '신뢰는 늘고 불안도 함께 커져', agenda: '방역 책임자의 결정에 엇갈린 반응'
  };
  const GOV = {
    firstConf: '"차분히 대응하겠습니다. 접촉자를 모두 추적하겠습니다."', firstSevere: '"중환자 치료에 가용한 자원을 총동원하겠습니다."', firstDeath: '"깊은 애도를 표하며 재발 방지에 총력을 다하겠습니다."', lethal: '"변이의 위험도를 분석해 방역 수준을 재점검하겠습니다."', hoard: '"생필품 공급은 충분합니다. 사재기는 자제해 주십시오."', deathSurge: '"병상과 의료 인력을 긴급히 보강하겠습니다."', tired: '"규제의 필요성과 해제 시점을 투명하게 설명하겠습니다."',
    import: '"입국자 접촉자를 모두 추적하고 검사하겠습니다."', community: '"역학조사에 속도를 내고 필요한 조치를 즉시 취하겠습니다."',
    variant: '"변이의 영향을 분석해 필요하면 정책을 조정하겠습니다."', cluster: '"참석자와 접촉자는 가까운 검사소에서 검사를 받아 주십시오."', equip: '"고장 난 장비는 빠르게 교체하고 병상을 지키겠습니다."',
    volunteer: '"자원봉사에 깊이 감사드리며 현장에 바로 배치하겠습니다."', fake: '"공식 채널에서 확인된 정보만 믿어 주십시오."', donation: '"성금은 투명하게 방역에 쓰겠습니다."',
    goodcomply: '"시민 여러분의 참여가 가장 큰 방역입니다."', protest: '"생계 지원책을 함께 마련하겠습니다."', doctors: '"현장의 의견을 정책에 반영하겠습니다."',
    bedfull: '"경증 환자를 분리하고 병상을 늘려 입원 대기를 줄이겠습니다."', death: '"고인의 명복을 빌며 치료 과정을 철저히 점검하겠습니다."', surge: '"검사 결과를 분석해 필요한 조치를 즉시 취하겠습니다."',
    ecolow: '"방역과 민생의 균형을 위해 지원책을 마련하겠습니다."', satlow: '"정책의 근거를 더 자세히 설명하고 의견을 듣겠습니다."', decline: '"긴장을 늦추지 않고 지표를 계속 살피겠습니다."',
    wait: '"상황을 면밀히 지켜보며 필요할 때 신속히 대응하겠습니다."', hours: '"영업시간 제한은 최소 기간만 유지하겠습니다."', school: '"긴급 돌봄을 지원하겠습니다."', remote: '"기업의 협조를 요청드립니다."',
    lockdown: '"이동 제한은 유행을 꺾을 때까지만 유지하겠습니다."', mask: '"마스크는 가장 쉽고 효과적인 방역 수단입니다."', vent: '"환기 수칙을 지켜 주십시오."', test: '"증상이 없어도 걱정되면 검사를 받으십시오."',
    trace: '"접촉자 정보는 방역 목적으로만 사용하겠습니다."', homeiso: '"격리 중인 분들의 생활을 지원하겠습니다."', facility: '"시설 환경을 개선해 불편을 줄이겠습니다."', beds: '"병상을 계속 확충하겠습니다."',
    center: '"경증 환자는 센터에서 안전하게 치료받을 수 있습니다."', staff: '"지원 의료진과 함께 현장을 지키겠습니다."', vaccine: '"안전성을 확인하며 단계적으로 접종을 늘려 가겠습니다."', therapy: '"중증 환자가 줄도록 치료제를 신속히 공급하겠습니다."',
    subsidy: '"지원금이 필요한 곳에 빠르게 닿도록 하겠습니다."', campaign: '"작은 수칙 실천이 모두를 지킵니다."', open: '"모든 정보를 투명하게 공개하겠습니다."', agenda: '"오늘의 결정에 대한 책임은 방역 책임자에게 있습니다."'
  };
  root.SceneData = { OF, AG, CAP, SUB, GOV };
})(window);
