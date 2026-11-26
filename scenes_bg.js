// 기사 삽화 배경 10종 (160x90 논리 해상도). s: {sev 0~3, mood, crowd 0~3, time, mask 0~1, props[]}
// F: scenes.js가 넘겨 주는 도구 {R, hash, actor, sky}
(function (root) {
  const BG = {};

  function ppl(F, list) { list.sort((a, b) => a.y - b.y).forEach(o => F.actor(o.x, o.y, o.role, o.id, o.o || {})); }
  function spread(F, n, x0, x1, y0, y1, seed) { // 격자 흔들기로 겹침을 줄인 위치
    const out = [], cols = Math.max(1, Math.ceil(Math.sqrt(n * (x1 - x0) / Math.max(1, y1 - y0))));
    const rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      out.push({ x: x0 + (c + 0.2 + 0.6 * F.hash(seed + i, 1)) * (x1 - x0) / cols, y: y0 + (r + 0.3 + 0.6 * F.hash(seed + i, 2)) * (y1 - y0) / rows });
    }
    return out;
  }

  BG.hospital_hall = (g, s, F) => {
    const R = F.R;
    R(g, '#dfe9ee', 0, 0, 160, 54); R(g, '#c4d0d8', 0, 50, 160, 4); R(g, '#cbd5db', 0, 54, 160, 36);
    for (let i = 0; i < 4; i++) R(g, '#b9c5cd', 0, 58 + i * 9, 160, 1);
    for (let x = 0; x < 160; x += 20) R(g, '#b9c5cd', x, 54, 1, 36);
    [10, 52, 94, 136].forEach(x => R(g, '#fff', x, 2, 24, 3));
    R(g, '#8a96a3', 5, 9, 48, 32); R(g, F.sky(s), 7, 11, 44, 28); R(g, '#6a7480', 29, 11, 2, 28);
    const amb = [0, 1, 2, 3][s.sev];
    for (let i = 0; i < amb; i++) { const x = 9 + i * 14, y = 30; R(g, '#f4f4f4', x, y, 13, 7); R(g, '#d9363e', x, y + 3, 13, 2); R(g, '#8fc8e8', x + 8, y + 1, 4, 3); R(g, '#222', x + 2, y + 7, 3, 2); R(g, '#222', x + 9, y + 7, 3, 2); R(g, '#ff4040', x + 5, y - 1, 3, 1); }
    R(g, '#9fb4c4', 122, 14, 28, 40); R(g, '#e8eef2', 124, 16, 24, 36); R(g, '#d9363e', 134, 4, 4, 11); R(g, '#d9363e', 130, 8, 12, 4);
    const n = 2 + s.crowd * 2, ps = [];
    for (let i = 0; i < n; i++) { const x = 8 + i * 17; R(g, '#5a738e', x, 52, 12, 9); ps.push({ x: x + 6, y: 68, role: i % 5 === 4 ? 'elder' : 'citizen', id: 40 + i, o: { emo: s.sev >= 2 ? 'sad' : 'worry', mark: s.sev >= 1 ? { c: '#e2563a', cross: true } : null, mask: 1 } }); }
    const staff = Math.min(3, 1 + s.sev);
    for (let i = 0; i < staff; i++) ps.push({ x: 30 + i * 44, y: 86, role: 'ppe', id: 70 + i, o: { emo: 'worry' } });
    ppl(F, ps);
    for (let i = 0; i < n; i++) R(g, '#6f8aa8', 8 + i * 17, 61, 12, 4);
    if (s.sev >= 3) { R(g, 'rgba(255,50,50,.2)', 0, 0, 160, 12); R(g, '#ff4040', 78, 0, 4, 3); }
  };

  BG.ward = (g, s, F) => {
    const R = F.R;
    R(g, '#e6eef2', 0, 0, 160, 50); R(g, '#d3dde3', 0, 46, 160, 4); R(g, '#cfd9df', 0, 50, 160, 40);
    for (let x = 0; x < 160; x += 16) R(g, '#c0ccd4', x, 50, 1, 40);
    R(g, '#8a96a3', 60, 8, 40, 24); R(g, F.sky(s), 62, 10, 36, 20); R(g, '#8a96a3', 79, 10, 2, 20);
    const occ = Math.min(8, 1 + s.sev * 2 + s.crowd), ps = [];
    for (let i = 0; i < 8; i++) {
      const c = i % 4, r = Math.floor(i / 4), x = 12 + c * 36, y = 40 + r * 26;
      R(g, '#7e8a97', x, y + 2, 28, 10); R(g, '#fafafa', x + 1, y, 26, 9); R(g, '#cfe0ee', x + 1, y + 1, 7, 7);
      R(g, '#e8f0f6', x + 12, y + 14, 3, 4);
      if (i < occ) { R(g, '#f0c9a6', x + 3, y + 2, 5, 5); R(g, '#3a2a20', x + 3, y + 1, 5, 2); R(g, '#3f8ee0', x + 10, y + 1, 17, 7); R(g, 'rgba(255,255,255,.35)', x + 10, y + 1, 17, 1); }
    }
    ps.push({ x: 140, y: 84, role: 'ppe', id: 81, o: { emo: s.mood === 'hopeful' ? 'smile' : 'worry' } });
    ps.push({ x: 24, y: 88, role: 'nurse', id: 82, o: { emo: s.mood === 'hopeful' ? 'smile' : null } });
    ppl(F, ps);
  };

  BG.subway = (g, s, F) => {
    const R = F.R;
    R(g, '#c9ced6', 0, 0, 160, 60); R(g, '#5a6070', 0, 60, 160, 30);
    R(g, '#e6e9ee', 0, 6, 160, 3);
    for (let i = 0; i < 4; i++) { R(g, '#2b3b4e', 8 + i * 40, 14, 30, 24); R(g, F.sky(s, true), 10 + i * 40, 16, 26, 20); }
    for (let i = 0; i < 4; i++) { R(g, '#d9363e', 14 + i * 40, 42, 18, 3); R(g, '#fff', 17 + i * 40, 43, 12, 1); }
    R(g, '#8a8f9a', 0, 52, 160, 8); for (let i = 0; i < 5; i++) R(g, '#3a78c9', 4 + i * 32, 54, 26, 6);
    R(g, '#cfd3da', 0, 12, 160, 1); for (let x = 12; x < 160; x += 22) { R(g, '#cfd3da', x, 13, 1, 6); R(g, '#cfd3da', x - 2, 19, 5, 2); }
    [40, 120].forEach(x => R(g, '#c8ccd2', x, 12, 2, 66));
    const n = 2 + s.crowd * 3, pts = spread(F, n, 8, 152, 66, 88, 100);
    ppl(F, pts.map((p, i) => ({ x: p.x, y: p.y, role: i % 6 === 5 ? 'elder' : i % 4 === 3 ? 'worker' : 'citizen', id: 100 + i,
      o: { mask: F.hash(i + 9, 5) < s.mask ? 1 : 0, emo: s.mood === 'angry' ? 'angry' : s.mood === 'tense' ? 'worry' : null } })));
  };

  BG.market_street = (g, s, F) => {
    const R = F.R;
    R(g, F.sky(s), 0, 0, 160, 34); R(g, '#9a8f7c', 0, 56, 160, 34); R(g, '#b0a590', 0, 56, 160, 3);
    const col = ['#d9534f', '#e0b33a', '#5a8f5a', '#4a78c0', '#c07a4a'];
    for (let i = 0; i < 5; i++) {
      const x = i * 32; R(g, i % 2 ? '#e8dcc0' : '#d8cdb0', x, 22, 32, 36);
      R(g, col[i], x, 18, 32, 8); for (let j = 0; j < 4; j++) R(g, '#fff', x + j * 8, 18, 4, 8);
      R(g, '#5a4a38', x + 11, 36, 10, 22); R(g, F.dark(s) ? '#ffe9a0' : '#8fc8e8', x + 3, 30, 6, 8); R(g, F.dark(s) ? '#ffe9a0' : '#8fc8e8', x + 23, 30, 6, 8);
    }
    if (s.props.includes('resurge')) { R(g, '#fff', 56, 40, 30, 18); R(g, '#d9363e', 56, 40, 30, 4); R(g, '#d9363e', 60, 48, 22, 2); }
    const n = [1, 4, 8, 12][s.crowd], pts = spread(F, n, 6, 154, 62, 88, 200);
    ppl(F, pts.map((p, i) => ({ x: p.x, y: p.y, role: i % 6 === 5 ? 'elder' : i % 5 === 4 ? 'kid' : 'citizen', id: 200 + i,
      o: { mask: F.hash(i + 3, 5) < s.mask ? 1 : 0, emo: ['smile', 'worry', 'sad', 'angry'].includes(s.emo) ? s.emo : null } })));
  };

  BG.school_front = (g, s, F) => {
    const R = F.R;
    R(g, F.sky(s), 0, 0, 160, 30); R(g, '#8ed07a', 0, 58, 160, 32); R(g, '#d8cdb0', 0, 62, 160, 10);
    R(g, '#b95f40', 20, 14, 120, 44); R(g, '#7a3b2e', 16, 8, 128, 8);
    for (let c = 0; c < 8; c++) for (let r = 0; r < 2; r++) { R(g, '#f3ead0', 26 + c * 14, 22 + r * 16, 10, 10); R(g, F.dark(s) ? '#ffe9a0' : '#86c3e6', 27 + c * 14, 23 + r * 16, 8, 8); }
    R(g, '#5a3a22', 70, 40, 20, 18);
    R(g, '#7f8a95', 56, 58, 48, 2); for (let x = 56; x <= 102; x += 6) R(g, '#7f8a95', x, 48, 2, 12);
    if (s.props.includes('closed')) { R(g, '#d9363e', 52, 54, 56, 3); R(g, '#e8c84a', 66, 44, 28, 8); R(g, '#222', 68, 46, 24, 1); R(g, '#222', 68, 49, 24, 1); }
    if (s.props.includes('tape')) { R(g, '#e8c84a', 52, 52, 56, 2); R(g, '#222', 56, 52, 4, 2); R(g, '#222', 68, 52, 4, 2); R(g, '#222', 80, 52, 4, 2); R(g, '#222', 92, 52, 4, 2); }
    const kids = s.props.includes('closed') ? 1 : [2, 4, 6, 8][s.crowd], pts = spread(F, kids + 2, 6, 154, 66, 88, 300);
    ppl(F, pts.map((p, i) => ({ x: p.x, y: p.y, role: i < kids ? 'kid' : 'citizen', id: 300 + i,
      o: { mask: 1, emo: s.mood === 'angry' ? 'angry' : s.mood === 'sad' || s.mood === 'tense' ? 'worry' : null } })));
  };

  BG.building_taped = (g, s, F) => {
    const R = F.R;
    R(g, F.sky(s), 0, 0, 160, 36); R(g, '#8a8f99', 0, 60, 160, 30);
    R(g, '#6f7f95', 30, 8, 100, 54); R(g, '#8095ae', 30, 8, 100, 4);
    for (let c = 0; c < 7; c++) for (let r = 0; r < 3; r++) R(g, F.hash(c * 3 + r, 7) < 0.3 ? '#ffe48a' : '#a8c8e8', 38 + c * 13, 16 + r * 13, 9, 8);
    R(g, '#4a5a70', 66, 40, 28, 22); R(g, '#8fc8e8', 68, 42, 11, 20); R(g, '#8fc8e8', 81, 42, 11, 20);
    for (let i = 0; i < 7; i++) { R(g, '#e8c84a', 62 + i * 5, 44 + (i % 2) * 5, 6, 3); R(g, '#222', 64 + i * 5, 45 + (i % 2) * 5, 2, 1); }
    R(g, '#e8c84a', 40, 66, 80, 2); R(g, '#222', 48, 66, 4, 2); R(g, '#222', 64, 66, 4, 2); R(g, '#222', 80, 66, 4, 2); R(g, '#222', 96, 66, 4, 2);
    const n = Math.min(4, 1 + s.sev + (s.crowd > 1 ? 1 : 0)), ps = [];
    for (let i = 0; i < n; i++) ps.push({ x: 30 + i * 32 + (i % 2) * 8, y: 82 + (i % 2) * 4, role: 'ppe', id: 400 + i, o: { emo: 'worry' } });
    ps.push({ x: 138, y: 80, role: 'worker', id: 420, o: { emo: 'worry', mask: 1 } });
    ppl(F, ps);
    for (let i = 0; i < Math.min(2, n); i++) { R(g, 'rgba(255,255,255,.55)', 40 + i * 32, 74, 14, 2); R(g, 'rgba(255,255,255,.35)', 44 + i * 32, 72, 14, 2); }
  };

  BG.vax_center = (g, s, F) => {
    const R = F.R;
    R(g, '#e8eef2', 0, 0, 160, 56); R(g, '#c9d3d9', 0, 56, 160, 34);
    R(g, '#3a78c9', 0, 6, 160, 10); for (let i = 0; i < 8; i++) R(g, '#fff', 8 + i * 20, 9, 8, 4);
    R(g, '#e9d9b8', 8, 36, 56, 10); R(g, '#8a6a48', 10, 46, 3, 8); R(g, '#8a6a48', 59, 46, 3, 8);
    R(g, '#4aa0e0', 14, 28, 14, 10); R(g, '#fff', 17, 30, 8, 2); R(g, '#d9363e', 40, 32, 6, 4); R(g, '#fff', 42, 33, 2, 2);
    R(g, '#e9d9b8', 100, 36, 50, 10); R(g, '#8a6a48', 102, 46, 3, 8); R(g, '#8a6a48', 145, 46, 3, 8);
    const ps = [{ x: 36, y: 40, role: 'nurse', id: 500, o: { mask: 1, emo: 'smile' } }, { x: 124, y: 40, role: 'nurse', id: 501, o: { mask: 1, emo: 'smile' } }];
    const q = [2, 4, 6, 8][s.crowd];
    for (let i = 0; i < q; i++) ps.push({ x: 30 + i * 16, y: 66 + (i % 2) * 8 + (i > 5 ? 6 : 0), role: i % 3 === 0 ? 'elder' : 'citizen', id: 510 + i,
      o: { mask: 1, emo: s.mood === 'hopeful' ? 'smile' : s.mood === 'sad' ? 'sad' : 'worry' } });
    if (s.props.includes('test')) R(g, '#d9363e', 70, 24, 22, 6);
    ppl(F, ps);
    R(g, '#e8c84a', 20, 82, 120, 1);
  };

  BG.shop_closed = (g, s, F) => {
    const R = F.R;
    R(g, F.sky(s), 0, 0, 160, 30); R(g, '#8f8a80', 0, 62, 160, 28);
    for (let i = 0; i < 4; i++) {
      const x = 2 + i * 40; R(g, '#d8cdb0', x, 20, 38, 44); R(g, '#7a8088', x + 4, 36, 30, 28);
      for (let k = 0; k < 7; k++) R(g, '#6a7078', x + 4, 38 + k * 4, 30, 1);
      R(g, ['#d9534f', '#e0b33a', '#4a78c0', '#5a8f5a'][i], x, 14, 38, 7);
      if (s.sev >= 1 || i < 2) { R(g, '#fff', x + 10, 26, 18, 8); R(g, '#d9363e', x + 10, 26, 18, 2); }
    }
    const n = 2 + s.crowd * 2, ps = spread(F, n, 8, 152, 68, 88, 600);
    ppl(F, ps.map((p, i) => ({ x: p.x, y: p.y, role: i % 4 === 0 ? 'worker' : 'citizen', id: 600 + i, o: { mask: 1, emo: s.mood === 'angry' ? 'angry' : 'sad' } })));
    if (s.props.includes('protest')) ps.slice(0, 4).forEach((p, i) => { R(g, '#fff', p.x - 5, p.y - 36, 16, 9); R(g, '#d9363e', p.x - 3, p.y - 33, 12, 2); R(g, '#d9363e', p.x - 3, p.y - 30, 8, 2); R(g, '#7a5232', p.x + 2, p.y - 27, 1, 14); });
  };

  BG.gym_center = (g, s, F) => {
    const R = F.R;
    R(g, '#d8d4c8', 0, 0, 160, 40); R(g, '#c4925a', 0, 40, 160, 50);
    for (let y = 44; y < 90; y += 8) R(g, '#b5834c', 0, y, 160, 1);
    R(g, '#8a96a3', 20, 6, 120, 14); for (let i = 0; i < 6; i++) R(g, '#cfe6f6', 24 + i * 19, 8, 14, 10);
    const occ = [1, 3, 5, 8][s.sev], ps = [];
    for (let i = 0; i < 8; i++) {
      const c = i % 4, r = Math.floor(i / 4), x = 10 + c * 38, y = 46 + r * 22;
      R(g, '#aebbc8', x, y, 30, 1); R(g, '#aebbc8', x, y, 1, 14); R(g, '#aebbc8', x + 29, y, 1, 14);
      R(g, '#f4f4f4', x + 3, y + 4, 24, 8); R(g, '#cfe0ee', x + 3, y + 4, 6, 8);
      if (i < occ) { R(g, '#f0c9a6', x + 4, y + 6, 4, 4); R(g, '#3a2a20', x + 4, y + 5, 4, 2); R(g, '#9ec5ea', x + 10, y + 5, 16, 6); }
    }
    ps.push({ x: 80, y: 86, role: 'ppe', id: 700, o: { emo: s.mood === 'hopeful' ? 'smile' : 'worry' } });
    ppl(F, ps);
  };

  BG.city_hall = (g, s, F) => {
    const R = F.R;
    R(g, F.sky(s), 0, 0, 160, 34); R(g, '#8a8f99', 0, 64, 160, 26);
    R(g, '#e3dccb', 20, 18, 120, 48); R(g, '#c8c0aa', 20, 18, 120, 5);
    for (let i = 0; i < 6; i++) R(g, '#f3eedc', 28 + i * 18, 24, 6, 40);
    R(g, '#e3dccb', 14, 14, 132, 6); R(g, '#8a7a5a', 10, 12, 140, 3);
    R(g, '#3a5a8a', 72, 4, 16, 8); R(g, '#fff', 77, 6, 6, 4);
    R(g, '#5a4a38', 70, 44, 20, 22); for (let i = 0; i < 5; i++) R(g, '#cfc7b0', 40 + i * 16, 64 + (i % 2), 14, 3);
    if (s.props.includes('closed')) { R(g, '#e8c84a', 66, 48, 28, 12); R(g, '#222', 68, 51, 24, 1); R(g, '#222', 68, 55, 24, 1); }
    const n = 2 + s.crowd * 2, ps = spread(F, n, 10, 150, 70, 88, 800);
    ppl(F, ps.map((p, i) => ({ x: p.x, y: p.y, role: i % 3 === 0 ? 'worker' : 'citizen', id: 800 + i,
      o: { mask: 1, emo: s.mood === 'angry' ? 'angry' : s.mood === 'hopeful' ? 'smile' : 'worry' } })));
    if (s.props.includes('protest')) ps.slice(0, 3).forEach(p => { R(g, '#fff', p.x - 5, p.y - 36, 16, 9); R(g, '#d9363e', p.x - 3, p.y - 33, 12, 2); R(g, '#7a5232', p.x + 2, p.y - 27, 1, 14); });
  };

  root.SceneBG = BG;
})(window);
