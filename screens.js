// 시작 화면과 결과 화면
(function (root) {
  const $ = id => document.getElementById(id);
  function show(id) { ['start', 'intro', 'game', 'result'].forEach(s => $(s).classList.toggle('hidden', s !== id)); window.scrollTo(0, 0); }

  function showStart(onStart) {
    const legend = Model.STATES.map(s => `<span style="margin-right:12px"><i style="display:inline-block;width:11px;height:11px;background:${City.COLORS[s]};border:1px solid #000"></i> ${s} ${City.NAMES[s]}</span>`).join('');
    $('start').innerHTML = `
      <div class="title">방역 책임자</div>
      <div class="sub">당신은 인구 30만 명 도시의 방역 책임자입니다. 아직 확진자는 한 명도 없지만, 새로운 감염병이 언제 어디서 들어올지 아무도 모릅니다. 첫 감염이 나타나기 전부터 예방을 준비하세요.</div>
      <div class="box"><h3>목표: 감염자를 0으로 만드는 게 아닙니다</h3>
        감염 확산 속도를 조절해서 <b>유행곡선을 평탄화</b>하고, 중증 환자가 병상을 넘치지 않게 해 <b>의료체계 붕괴를 막는 것</b>이 목표입니다.
        너무 강하게 막으면 경제와 시민 만족도가 무너집니다.</div>
      <div class="cols">
        <div class="box"><h3>이렇게 플레이하세요</h3>
          1. 매일 <b>오늘의 안건</b>(필수)에 답하고, <b>상시 대책</b> 카드는 예산 한도 안에서 <b>여러 장</b> 고를 수 있습니다. 효과의 크기는 카드에 나오지 않고 결과로만 알 수 있습니다.<br>
          2. 정책은 효과가 나오기까지 며칠 걸리고 일정 기간 유지됩니다. 여러 정책을 겹칠 수 있습니다.<br>
          3. 도시에서는 <b>확진된 사람만</b> 색이 보입니다. 숨은 감염자는 건강한 사람처럼 보이니 조심하세요.<br>
          4. 오른쪽 그래프의 중증 환자 수와 아래 <b>병상 가동률</b> 막대를 지켜보세요. 중증 수요가 병상을 넘으면 의료체계가 무너집니다.<br>
          5. <b>감염병이 언제 끝날지는 아무도 모릅니다.</b> 유행이 끝나거나 정해진 기간이 지나면 결과 화면에서 엔딩이 나옵니다.</div>
        <div class="box"><h3>성공 조건 (5가지)</h3>
          ① 끝날 때까지 중증 환자가 병상을 넘지 않기<br>
          ② 마지막 날 감염재생산지수 Rₜ 1 미만<br>
          ③ 사망률 5% 이하<br>
          ④ 경제지수 40점 이상<br>
          ⑤ 시민 만족도 40점 이상<br>
          <span style="color:var(--dim)">Rₜ가 1보다 크면 감염이 늘고, 작으면 줄어듭니다.</span></div>
      </div>
      <div class="box"><h3>시민 상태 색깔</h3><div style="line-height:2">${legend}</div></div>
      <div class="box"><h3>난이도와 시나리오</h3><div class="opts">
        <label>난이도 <select id="optLevel">${Object.keys(Levels.LEVELS).map(k => `<option value="${k}" ${k === 'normal' ? 'selected' : ''}>${Levels.LEVELS[k].name}</option>`).join('')}</select></label>
        <label>시나리오 <select id="optScn">${Object.keys(Levels.SCENARIOS).map(k => `<option value="${k}">${Levels.SCENARIOS[k].name}</option>`).join('')}</select></label>
        <label><input type="checkbox" id="optTut"> 튜토리얼 건너뛰기(숙련자)</label></div><div id="optDesc" class="rp-note"></div></div>
      <p class="sub">※ 이 게임의 감염병 수치는 실제 질병의 역학적 예측값이 아니라 교육용 시뮬레이션 값입니다.</p>
      <button class="big" id="startBtn">게임 시작</button>`;
    const desc = () => { const L = Levels.LEVELS[$('optLevel').value] || Levels.LEVELS.normal, S = Levels.SCENARIOS[$('optScn').value] || Levels.SCENARIOS.basic; $('optDesc').innerHTML = `<b>${L.name}</b>: ${L.desc}<br><b>${S.name}</b>: ${S.brief}`; };
    $('optLevel').onchange = $('optScn').onchange = desc; desc();
    $('startBtn').onclick = () => { window.__opts = { level: $('optLevel').value || 'normal', scenario: $('optScn').value || 'basic', skipTut: !!$('optTut').checked }; onStart(); };
    show('start');
  }

  const ENDINGS = {
    perfect: { name: '완벽한 방역 성공', color: '#6bd36b', text: '성공 조건 5가지를 모두 지켰습니다. 병상이 넘치지 않았고, 경제와 시민의 신뢰도 지켜냈습니다. 유행을 막는 것과 사회를 유지하는 것 사이의 균형을 찾았습니다.' },
    success: { name: '방역 성공', color: '#9be36b', text: '의료체계는 지켰고 대부분의 목표를 달성했습니다. 하나만 아쉬웠지만 큰 피해 없이 유행을 넘겼습니다.' },
    partial: { name: '불완전한 방역', color: '#f2c14e', text: '병상은 지켰지만 방역과 사회 유지 중 여러 곳에서 대가를 치렀습니다. 정책의 강도와 시기를 더 세밀하게 조절할 필요가 있습니다.' },
    collapse: { name: '의료체계 붕괴', color: '#ff6b5e', text: '중증 환자가 병상 수를 넘으면서 치료받지 못한 환자가 생겼습니다. 같은 수의 환자라도 한꺼번에 몰리면 사망이 크게 늘어납니다. 유행곡선을 평탄화하지 못했습니다.' },
    fired: { name: '방역 책임자 해임', color: '#ff4040', text: '정치적 부담이 한계를 넘어 방역 책임자가 해임되었습니다. 방역의 옳고 그름과 별개로, 정치적 신뢰와 여론을 잃으면 정책을 이어 갈 수 없다는 현실을 보여 줍니다. 성과가 좋아도 경제 피해와 규제 피로가 쌓이면 압박이 커질 수 있습니다.' },
    resigned: { name: '자진 사퇴', color: '#f2c14e', text: '방역 책임자가 스스로 물러났습니다. 사퇴가 책임을 지는 선택이었는지, 방역을 포기한 것인지는 평가가 갈립니다.' },
    fail: { name: '방역 실패', color: '#ff4040', text: '병상은 넘치지 않았지만 감염 확산 속도, 사망, 경제, 만족도 중 대부분의 목표를 놓쳤습니다. 방역과 사회 유지 어느 쪽도 지키지 못했습니다.' }
  };

  function showResult(G, onRetry) {
    const ev = Policy.evaluate(G), E = ENDINGS[ev.ending] || ENDINGS.fail, U = G.used;
    const rows = Object.values(ev.checks).map(c => `<div class="${c.ok ? 'ok' : 'no'}">${c.ok ? '✔' : '✘'} ${c.label} <span style="color:var(--dim)">(${c.value})</span></div>`).join('');
    const used = Object.keys(U).sort((a, b) => U[b] - U[a]).map(id => `${Policy.BY_ID[id].name} ${U[id]}회`).join(' · ') || '없음';
    $('result').innerHTML = `
      <div class="title" style="color:${E.color}">${E.name}</div>
      <div class="sub">${G.model.day}일 만에 ${{ extinct: '감염병이 완전히 사라졌습니다', fired: '방역 책임자가 해임되었습니다', resigned: '방역 책임자가 사퇴했습니다' }[Policy.isOver(G)] || '방역 대응이 마무리되었습니다'}.</div>
      <div class="box">${E.text}</div>
      <div class="cols">
        <div class="box"><h3>성공 조건 점검</h3>${rows}</div>
        <div class="box"><h3>${G.model.day}일간의 기록</h3>
          사망자 ${Model.fmt(ev.deaths)}명 (감염자 ${Model.fmt(ev.everInfected)}명 중 실제 ${(ev.actualRate * 100).toFixed(1)}% · 예상 ${(ev.deathRate * 100).toFixed(1)}%)<br>
          최대 동시 감염자 ${Model.fmt(ev.maxI)}명<br>
          병상 ${Model.fmt(G.model.beds)}개 · 병상 부족 ${G.model.overflowDays}일<br>
          경제지수 ${Math.round(G.econ)} · 시민 만족도 ${Math.round(G.sat)}<br>
          <span style="color:var(--dim)">선택한 정책: ${used}</span></div>
      </div>
      <div id="report"></div>
      <button class="big" id="retryBtn">같은 설정으로 다시 도전</button>
      <button class="big alt" id="menuBtn">난이도·시나리오 바꾸기</button>`;
    $('retryBtn').onclick = onRetry; $('menuBtn').onclick = () => window.__menu();
    show('result');
    Report.mount(G);
  }

  root.Screens = { show, showStart, showResult };
})(window);
