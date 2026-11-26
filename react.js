// 반응 페이지: 그날의 상황에 맞는 기사 한 건과 시민 댓글을 만든다
(function (root) {
  const D = ReactData, $ = id => document.getElementById(id);
  const SENT = ['pro', 'con', 'joke', 'worry'];

  const pick = (G, a) => a[Math.floor(G.rnd() * a.length)];
  const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] != null ? v[k] : '');
  const likeText = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + '천' : String(n);

  // 오늘의 주제: 사건 > 의료 위기 > 정책 시행 > 상황 변화 > 선택한 정책
  function topicOf(G, r) {
    const m = G.model, st = G.model.log, last = st[st.length - 1], prevC = st.length > 1 ? st[st.length - 2].confCur : 0;
    if (r.events.length) return r.events[0].type;
    if (r.agenda && G.rnd() < 0.8) { D.TOPICS.agenda = { head: [r.agenda.msg || r.agenda.title], pro: [], con: [], joke: [], worry: [] }; return 'agenda'; }
    if (r.denied) return 'bedfull';
    if (r.newDead) return 'death';
    if (r.starts.length && G.rnd() < 0.7) return r.starts[0].id;
    const late = (G.adapt || 0) > 0.45; // 시민이 적응한 후기에는 확진자 수 급증보다 중증·의료·경제가 주제가 된다
    if (!late && last.confCur >= 6 * (Model.P.SCALE || 1) && last.confCur > prevC * 1.5) return 'surge';
    if (late && (G.fatigue || 0) >= 50 && G.rnd() < 0.35) return 'tired';
    const roll = G.rnd();
    if (G.econ < 45 && roll < 0.5) return 'ecolow';
    if (G.sat < 45 && roll < 0.5) return 'satlow';
    if (m.day > 8 && G.rtEst.v < 0.9 && roll < 0.4) return 'decline';
    return r.id;
  }

  function badge(G) { return pick(G, D.BADGES); }

  function makeComment(G, topic, sentiment, minutes) {
    const src = G.rnd() < 0.6 ? 'naver' : 'dc';
    const list = (topic[sentiment] || []).filter(Boolean);
    const pool = (src === 'dc' ? D.DC_GENERIC : D.GENERIC)[sentiment];
    // 주제 문구 70%, 공통 문구 30%
    let text = list.length && G.rnd() < 0.7 ? pick(G, list) : pick(G, pool);
    if (src === 'dc' && G.rnd() < 0.35) text += pick(G, [' ㅋㅋ', ' ㅇㅇ', '...', ' ㄹㅇ']);
    if (src === 'naver' && G.rnd() < 0.25) text += pick(G, [' 화이팅입니다', ' ㅠㅠ', '.', '!!']);
    const likes = src === 'dc' ? 3 + Math.floor(G.rnd() * 140) : Math.floor(Math.pow(10, 1 + G.rnd() * 2.7));
    const c = { src, nick: pick(G, src === 'dc' ? D.DC_NICK : D.NAVER_NICK), badge: src === 'naver' ? badge(G) : null, text, likes, minutes, sentiment };
    if (G.rnd() < 0.4) c.reply = { nick: pick(G, src === 'dc' ? D.DC_NICK : D.NAVER_NICK), text: pick(G, D.REPLY[src]), likes: Math.floor(likes * G.rnd() * 0.4) + 1, src };
    return c;
  }

  function chooseSentiment(G, topicKey) {
    const seen = G.model.log[G.model.log.length - 1].confCur / Model.P.N;
    const w = { pro: 0.25 + G.sat / 100, con: 0.25 + (100 - G.sat) / 100, joke: 0.45, worry: 0.25 + seen * 4 };
    if (topicKey === 'death') w.joke = 0;
    let t = SENT.reduce((a, k) => a + w[k], 0) * G.rnd();
    for (const k of SENT) { t -= w[k]; if (t <= 0) return k; }
    return 'worry';
  }

  function add(G, r) {
    const key = topicOf(G, r), topic = D.TOPICS[key] || D.TOPICS.wait;
    const vars = { n: Model.fmt(Model.confirmedNow(G.model)), dead: Model.fmt(Model.counts(G.model).D), beds: Model.fmt(G.model.beds), place: (r.events[0] && r.events[0].group === 'school') ? '학교' : '회사' };
    const n = 4 + Math.floor(G.rnd() * 2);
    let min = 1 + Math.floor(G.rnd() * 3);
    const comments = [];
    for (let i = 0; i < n; i++) {
      const c = makeComment(G, topic, chooseSentiment(G, key), min);
      c.text = fill(c.text, vars);
      comments.push(c);
      min += 2 + Math.floor(G.rnd() * 20 * (i + 1));
    }
    const entry = { day: G.model.day, key, paper: pick(G, D.PAPERS), head: fill(pick(G, topic.head), vars), comments };
    G.feed = G.feed || [];
    G.feed.unshift(entry);
    if (G.feed.length > 14) G.feed.pop();
    G.reactUnseen = true;
    return entry;
  }

  const timeLabel = m => m < 60 ? m + '분 전' : Math.floor(m / 60) + '시간 전';
  const color = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360; return `hsl(${h},45%,32%)`; };

  function commentHtml(c) {
    const srcLabel = c.src === 'dc' ? '커뮤니티 갤러리 댓글' : '포털 뉴스 댓글';
    const b = c.badge ? `<span class="rx-badge" style="color:${c.badge.c};background:${c.badge.b}">${c.badge.t}</span>` : '';
    const reply = c.reply ? `<div class="rx-reply"><div class="rx-av sm" style="background:${color(c.reply.nick)}">${c.reply.nick[0]}</div>
      <div class="rx-body"><div class="rx-nick">${c.reply.nick}</div><div class="rx-text">${c.reply.text}</div>
      <div class="rx-meta"><span>${timeLabel(c.minutes + 3)}</span><span class="rx-like">♡ ${c.reply.likes}</span></div></div></div>` : '';
    return `<div class="rx-c"><div class="rx-av" style="background:${color(c.nick)}">${c.nick[0]}</div>
      <div class="rx-body"><div class="rx-nick">${c.nick} ${b}</div><div class="rx-text">${c.text}</div>
      <div class="rx-meta"><span>${srcLabel} · ${timeLabel(c.minutes)}</span><span class="rx-like">♡ ${likeText(c.likes)}</span></div>${reply}</div></div>`;
  }

  function render(G) {
    const feed = G.feed || [];
    $('pane-react').innerHTML = `<div class="rx-title"><b>언론·시민 반응</b><span>${G.model.day}일차</span></div>` +
      (feed.length ? feed.map(e => `<div class="rx-art"><div class="rx-tag"><i>${e.paper[0]}</i> ${e.paper} · 기사 <span class="rx-day">${e.day}일차</span></div>
        <div class="rx-head">${e.head}</div></div>${e.comments.map(commentHtml).join('')}`).join('') : '<div class="box">첫 정책을 고르면 뉴스와 시민 반응이 올라옵니다.</div>');
    G.reactUnseen = false;
  }

  root.React = { add, render };
})(window);
