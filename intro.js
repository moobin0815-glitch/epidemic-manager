// 게임 시작 전 핵심 개념 설명 카드 (건너뛰기 가능)
(function (root) {
  const $ = id => document.getElementById(id);
  const C = () => City.COLORS;
  const box = (t, col, dark) => `<span class="ib" style="background:${col};color:${dark ? '#fff' : '#222'}">${t}</span>`;
  const arrow = '<span class="ia">▶</span>';
  const bar = (label, from, to, col, txt) => `<div class="tl"><div class="tlb" style="margin-left:${from}%;width:${to - from}%;background:${col}">${label}</div></div>`;

  const CARDS = [
    { title: '1. 감염병 모형: 사람을 칸(구획)으로 나눕니다',
      body: '감염병이 퍼지는 모습은 사람을 상태별 칸으로 나눠 보면 쉬워집니다. 가장 단순한 <b>SIR</b>은 감수성자(S) → 감염자(I) → 회복자(R)입니다. 여기에 감염 후 전파까지의 시간(E)을 더한 것이 <b>SEIR</b>입니다.',
      art: () => `<div class="flow">${box('S', C().S)}${arrow}${box('E', C().E2)}${arrow}${box('I', C().I1, 1)}${arrow}${box('R', C().R)}</div><div class="cap">S 감수성자 → E 노출자 → I 감염자 → R 회복자</div>` },
    { title: '2. 이 게임의 8개 상태',
      body: 'SEIR만으로는 부족합니다. E 안에도 <b>아직 전파 못 하는 시기(E1)</b>와 <b>증상 없이 전파하는 시기(E2)</b>가 있고, I 안에도 <b>가볍게 앓는 사람(I1)</b>과 <b>입원이 필요한 중증(I2)</b>이 있기 때문입니다. 그래서 이 게임은 S, E1, E2, I1, I2, H(입원), R, D(사망)로 나눕니다.',
      art: () => `<div class="flow">${['S', 'E1', 'E2', 'I1', 'I2', 'H', 'R', 'D'].map(s => box(s, C()[s], ['E2', 'I1', 'I2', 'H', 'D'].includes(s))).join('')}</div><div class="cap">진한 칸 E2, I1, I2는 다른 사람에게 옮길 수 있는 상태입니다</div>` },
    { title: '3. 잠재기와 잠복기는 다릅니다',
      body: '<b>잠재기</b>는 감염 후 전파가 가능해질 때까지(E1)입니다. <b>잠복기</b>는 감염 후 증상이 나타날 때까지(E1+E2)입니다. 잠복기 끝 무렵 E2는 증상이 없어도 이미 전파합니다. 그래서 <b>증상자만 격리해서는 놓치는 전파</b>가 생기고, 모두의 접촉을 줄이는 거리두기가 필요해집니다.',
      art: () => `<div class="tlw">${bar('잠재기 (E1)', 0, 38, '#e9dfc9')}${bar('잠복기 (E1 + E2)', 0, 62, '#9bb5c4')}${bar('감염 가능 기간 (E2 + I)', 38, 100, '#26364d')}<div class="tlx"><span>감염</span><span style="left:38%">전파 시작</span><span style="left:62%">증상 시작</span></div></div>` },
    { title: '4. 감염재생산지수 Rₜ: 유행이 커지는지 줄어드는지',
      body: 'Rₜ는 지금 감염자 한 명이 평균 몇 명에게 옮기는지를 뜻합니다. <b>Rₜ &gt; 1이면 유행이 커지고, Rₜ &lt; 1이면 줄어듭니다.</b> 값은 <b>하루 접촉 수 × 접촉당 전파 확률 × 감염 가능 기간 × 감수성자 비율</b>로 정해집니다. 하나라도 줄이면 Rₜ가 내려갑니다.',
      art: () => `<div class="flow"><div class="rt up">Rₜ &gt; 1<br>점점 늘어남 ▲</div><div class="rt eq">Rₜ = 1<br>그대로 ■</div><div class="rt dn">Rₜ &lt; 1<br>점점 줄어듦 ▼</div></div><div class="cap">Rₜ가 내려가도 1보다 크면 유행은 여전히 커집니다</div>` },
    { title: '5. 유행곡선 평탄화와 의료 용량',
      body: '목표는 감염자를 0으로 만드는 것이 아닙니다. 같은 수의 환자도 <b>한꺼번에 몰리면</b> 병상이 모자라 치료를 못 받고 사망이 늘어납니다. 그래서 방역으로 정점을 낮추고 늦춰 <b>환자 수를 병상(의료 용량) 아래로 유지</b>하는 것이 평탄화입니다.',
      art: () => `<svg viewBox="0 0 300 110" class="svgc"><path d="M5 100 C60 100 80 5 120 5 C160 5 180 100 295 100" fill="none" stroke="#ff5470" stroke-width="3"/><path d="M5 100 C70 100 110 50 160 50 C210 50 240 100 295 100" fill="none" stroke="#ffd35a" stroke-width="3"/><line x1="5" y1="62" x2="295" y2="62" stroke="#5aa2ff" stroke-width="2" stroke-dasharray="6 4"/><text x="8" y="58" fill="#5aa2ff" font-size="11">의료 용량(병상)</text><text x="150" y="14" fill="#ff5470" font-size="11">대응 없음: 용량 초과</text><text x="170" y="82" fill="#ffd35a" font-size="11">평탄화</text></svg>` },
    { title: '6. 정책이 바꾸는 것',
      body: '방역 정책은 위 공식의 서로 다른 요소를 바꿉니다. <b>거리두기</b>는 하루 접촉 수를, <b>마스크·환기</b>는 접촉당 전파 확률을, <b>격리</b>는 감염자의 접촉 기회를, <b>병상 확충</b>은 의료 용량을 바꿉니다. 하지만 강한 정책일수록 <b>경제와 시민 만족도</b>가 무너집니다. 정답이 하나인 선택이 아닙니다.',
      art: () => `<div class="pt"><div>거리두기 → 접촉 수 ↓</div><div>마스크·환기 → 전파 확률 ↓</div><div>격리 → 감염자 접촉 ↓</div><div>병상 확충 → 의료 용량 ↑</div></div>` }
  ];

  function run(onDone) {
    let i = 0;
    const el = $('intro');
    function render() {
      const c = CARDS[i], last = i === CARDS.length - 1;
      el.innerHTML = `<div class="sub" style="margin-top:14px">게임 전에 알아둘 개념 ${i + 1} / ${CARDS.length}</div>
        <div class="box"><h3>${c.title}</h3><div class="art">${c.art()}</div><div style="margin-top:10px">${c.body}</div></div>
        <div style="display:flex;gap:10px;justify-content:center">
          <button class="nav" id="iPrev" ${i ? '' : 'disabled'}>◀ 이전</button>
          <button class="nav" id="iSkip">건너뛰기</button>
          <button class="nav go" id="iNext">${last ? '게임 시작 ▶' : '다음 ▶'}</button></div>`;
      $('iPrev').onclick = () => { i--; render(); };
      $('iSkip').onclick = onDone;
      $('iNext').onclick = () => { if (last) onDone(); else { i++; render(); } };
    }
    Screens.show('intro');
    render();
  }

  root.Intro = { run };
})(window);
