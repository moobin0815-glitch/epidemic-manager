// 기사 삽화 조립기: 배경(scenes_bg.js) + 인물(sprites.js) + 분위기 색감을 합쳐 160x90 장면을 그린다
(function (root) {
  const W = 160, H = 90;
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const hash = Sprites.hash;

  const dark = s => s.time === 'night';
  // 창밖·하늘 색: 시간대와 분위기에 따라 달라진다
  function sky(s, inside) {
    if (s.time === 'night') return '#243048';
    if (s.time === 'evening') return s.mood === 'angry' ? '#e07a50' : '#f0a878';
    if (s.mood === 'tense' || s.mood === 'sad' || s.mood === 'uneasy') return '#9aa8b8';
    return inside ? '#a8d4f0' : '#9ad0f0';
  }

  const TINT = { tense: 'rgba(40,60,110,.16)', sad: 'rgba(60,80,120,.18)', uneasy: 'rgba(90,80,110,.12)', angry: 'rgba(210,70,40,.14)', hopeful: 'rgba(255,215,120,.15)', calm: 'rgba(0,0,0,0)' };

  // 인물 한 명. role: citizen elder kid worker nurse ppe
  function actor(g, x, y, role, id, o) {
    const p = { id, job: role === 'kid' ? 'school' : role === 'worker' || role === 'nurse' || role === 'ppe' ? 'work' : 'home',
      age: role === 'kid' ? 'child' : role === 'elder' ? 'elder' : 'adult' };
    Sprites.draw(g, x, y, p, { mask: o.mask || role === 'ppe', mark: o.mark || null, emo: o.emo || null, walk: false });
    if (role === 'nurse') { R(g, '#f2f6f8', x - 4, y - 10, 8, 7); R(g, '#3fa7a0', x - 1, y - 8, 2, 4); }
    if (role === 'ppe') { // 보호복: 흰 전신복, 후드, 투명 얼굴 가리개
      R(g, '#f2f6f8', x - 5, y - 11, 10, 11); R(g, '#d3dce2', x + 3, y - 11, 2, 11); R(g, '#f2f6f8', x - 6, y - 23, 12, 5);
      R(g, '#f2f6f8', x - 6, y - 18, 1, 5); R(g, '#f2f6f8', x + 5, y - 18, 1, 5); R(g, 'rgba(150,205,240,.42)', x - 5, y - 19, 10, 8);
      R(g, '#3a78c9', x - 6, y - 5, 2, 3); R(g, '#3a78c9', x + 4, y - 5, 2, 3);
    }
  }

  function draw(canvas, spec) {
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    const s = Object.assign({ bg: 'market_street', sev: 1, mood: 'calm', crowd: 1, time: 'day', mask: 0.7, props: [] }, spec);
    s.props = s.props || [];
    const fn = SceneBG[s.bg] || SceneBG.market_street;
    fn(g, s, { R, hash, actor: (x, y, role, id, o) => actor(g, x, y, role, id, o), sky, dark });
    R(g, TINT[s.mood] || TINT.calm, 0, 0, W, H);
    if (s.time === 'night') R(g, 'rgba(10,15,45,.3)', 0, 0, W, H);
    else if (s.time === 'evening') R(g, 'rgba(255,140,70,.1)', 0, 0, W, H);
    R(g, 'rgba(0,0,0,.4)', 0, 0, W, 1); R(g, 'rgba(0,0,0,.4)', 0, H - 1, W, 1);
  }

  const tier = (v, a, b, c) => v < a ? 0 : v < b ? 1 : v < c ? 2 : 3;

  // 기사 주제(key)와 그날 상황으로 삽화 명세를 만든다
  function specFor(key, G, r) {
    const m = G.model, c = Model.counts(m), ratio = (c.I2 + c.H) / Math.max(1, m.beds);
    if (key === 'agenda' && r && r.agenda) key = SceneData.AG[r.agenda.id] || 'agenda';
    const base = SceneData.OF[key] || SceneData.OF.wait;
    const spec = Object.assign({ props: [] }, base);
    spec.props = (base.props || []).slice();
    spec.sev = r && r.denied ? 3 : (base.sevFrom === 'ratio' ? tier(ratio, 0.35, 0.6, 0.85) : base.sev != null ? base.sev : tier(ratio, 0.35, 0.6, 0.85));
    if (base.crowdFrom === 'new') spec.crowd = Math.min(3, Math.floor(((r && r.newInf) || 0) / 3));
    spec.mask = G.comply; spec.emo = base.emo || null;
    if (key === 'cluster' && r && r.events[0] && r.events[0].group === 'school') spec.bg = 'school_front', spec.props.push('tape');
    return spec;
  }

  root.Scenes = { draw, specFor };
})(window);
