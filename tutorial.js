// 체험형 튜토리얼: 게임 시작 후 3일 동안 핵심 지표 → 안건·정책 → 그래프·소식 순으로 안내한다. 숙련자는 건너뛸 수 있다.
(function (root) {
  const $ = id => document.getElementById(id);
  const STEPS = [
    { hl: ['hud'], title: '① 핵심 지표를 확인하세요', text: '위쪽 ★ 표시 카드가 핵심 지표입니다: 확진 감염자, 중증 수요/병상, 사망자, 추정 Rₜ. 지금은 확진자가 없지만 감염병은 곧 들어옵니다. 마스크·검사·병상 같은 예방 정책을 미리 준비할 수 있습니다. 카드에 마우스를 올리면 개념 설명이 나옵니다.',
      task: '해 보기: 오늘의 안건에서 선택지를 하나 눌러 보세요.', done: (G, sel) => sel.a != null },
    { hl: ['agenda', 'policies'], title: '② 안건과 상시 대책', text: '매일 "오늘의 안건"(필수)에 답하고, "상시 대책" 카드는 예산 안에서 여러 장 고를 수 있습니다. 정책은 효과가 나오기까지 시간이 걸리고, 카드의 "작동 원리"는 어떤 요소를 바꾸는지 알려 줍니다(효과 크기는 비공개).',
      task: '해 보기: 상시 대책 카드를 하나 이상 눌러 보세요(선택 사항).', done: (G, sel) => sel.p.length > 0 },
    { hl: ['right'], title: '③ 그래프와 소식으로 결과 확인', text: '오른쪽 그래프에서 확진자·중증 환자 추이와 병상 가동률을 보세요. 아래쪽 탭의 "반응"과 "신문"에서는 그날의 뉴스와 시민 반응을 읽을 수 있습니다. 4일 차부터는 스스로 판단합니다.',
      task: '해 보기: 아래 탭에서 "신문"이나 "반응"을 열어 보세요.', done: (G) => !!G.tutTab }
  ];

  function clear() { const p = $('tutorial'); if (p) p.innerHTML = ''; document.querySelectorAll('.hl').forEach(e => e.classList.remove('hl')); }

  function render(G, sel) {
    if (G.noTut || G.model.day >= STEPS.length) { clear(); if (!G.noTut && G.model.day >= STEPS.length && !G.tutDone) { G.tutDone = true; UI.news('🎓 튜토리얼이 끝났습니다. 이제부터는 스스로 판단하세요!', 'g'); } return; }
    const s = STEPS[G.model.day], ok = s.done(G, sel);
    document.querySelectorAll('.hl').forEach(e => e.classList.remove('hl'));
    s.hl.forEach(id => { const e = $(id); if (e) e.classList.add('hl'); });
    $('tutorial').innerHTML = `<div class="tut"><div class="tt"><b>🎓 튜토리얼 ${G.model.day + 1}/3 — ${s.title}</b><button id="tutSkip">튜토리얼 건너뛰기</button></div>
      <div class="tx">${s.text}</div><div class="tk ${ok ? 'ok' : ''}">${ok ? '✔ 완료! ' : '☐ '}${s.task}</div></div>`;
    $('tutSkip').onclick = () => { G.noTut = true; clear(); };
  }

  root.Tutorial = { render, clear };
})(window);
