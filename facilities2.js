// 시설 그림 2: 의료·복지, 산업·교통, 외곽 시설 (한 칸 240x150)
(function (root) {
  const { R, win, roofTri, tree, ground, shutter, sign } = Fac.kit;
  const def = (id, name, fn) => { Fac.DRAW[id] = fn; Fac.NAMES[id] = name; };

  // 병상 줄: 아이콘 하나가 병상 묶음. st.beds = {icons, used}
  function bedStrip(g, x, y, st) {
    const b = st.beds || { icons: 10, used: 0 }, cols = 12;
    for (let i = 0; i < b.icons; i++) {
      const bx = x + 8 + (i % cols) * 19, by = y + 94 + Math.floor(i / cols) * 11;
      R(g, '#7e8a97', bx, by + 1, 17, 8); R(g, '#fafafa', bx + 1, by, 15, 7); R(g, '#cfe0ee', bx + 1, by + 1, 4, 5);
      if (i < b.used) { R(g, '#f0c9a6', bx + 2, by + 1, 3, 4); R(g, '#3f8ee0', bx + 6, by + 1, 10, 5); }
    }
  }

  def('hospital', '병원', (g, x, y, st) => {
    ground(g, x, y, '#e6ecf0'); R(g, '#f6f8fa', x + 10, y + 8, 220, 80); R(g, '#3a78c9', x + 10, y + 8, 220, 12); R(g, '#2c5ea0', x + 10, y + 19, 220, 1);
    R(g, '#d9363e', x + 117, y + 22, 6, 24); R(g, '#d9363e', x + 108, y + 31, 24, 6);
    for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) win(g, x + 20 + i * 36, y + 26, 18, 16, st); R(g, '#8fc8e8', x + 100, y + 58, 40, 30); R(g, '#7a8a98', x + 119, y + 58, 2, 30);
    R(g, '#f4f4f4', x + 176, y + 66, 26, 14); R(g, '#d9363e', x + 176, y + 71, 26, 3); R(g, '#8fc8e8', x + 192, y + 68, 8, 5); R(g, '#222', x + 180, y + 80, 6, 3); R(g, '#222', x + 194, y + 80, 6, 3); R(g, '#ff4040', x + 184, y + 64, 4, 2);
    R(g, '#d4dce2', x + 10, y + 90, 220, 56); bedStrip(g, x, y, st);
  });
  def('pharmacy', '약국', (g, x, y, st) => {
    ground(g, x, y, '#cfd3da'); R(g, '#f0f6f0', x + 50, y + 26, 140, 60); R(g, '#3fa76a', x + 50, y + 26, 140, 12); R(g, '#fff', x + 112, y + 29, 16, 6); R(g, '#3fa76a', x + 118, y + 4, 4, 20); R(g, '#3fa76a', x + 110, y + 11, 20, 4);
    if (st.closed) shutter(g, x + 60, y + 46, 120, 40); else { R(g, '#8fc8e8', x + 60, y + 46, 120, 40); R(g, '#566a86', x + 119, y + 46, 2, 40); for (let i = 0; i < 4; i++) R(g, ['#f2c14e', '#d9534f', '#3a78c9', '#5a8f5a'][i], x + 70 + i * 28, y + 62, 14, 10); }
    tree(g, x + 14, y + 100, 1);
  });
  def('nursing_home', '요양원', (g, x, y, st) => {
    ground(g, x, y, '#b6d8a0'); R(g, '#f0e6d2', x + 20, y + 28, 200, 58); roofTri(g, x + 12, y + 8, 216, 24, '#8a6a58', '#7a5a48');
    for (let i = 0; i < 6; i++) win(g, x + 32 + i * 32, y + 44, 14, 14, st, i % 2 === 0); R(g, '#6a4a2a', x + 108, y + 62, 24, 24); R(g, '#d9363e', x + 112, y + 22, 16, 5); R(g, '#fff', x + 118, y + 20, 4, 9); R(g, '#fff', x + 113, y + 24, 14, 3);
    R(g, '#e0d3a8', x + 10, y + 92, 220, 6); tree(g, x + 10, y + 108, 1); tree(g, x + 230, y + 108, 1);
  });
  def('covid_center', '생활치료센터', (g, x, y, st) => {
    ground(g, x, y, '#cfd3da'); R(g, '#d8d4c8', x + 20, y + 20, 200, 66); R(g, '#8a96a3', x + 20, y + 20, 200, 8); for (let i = 0; i < 8; i++) R(g, '#cfe6f6', x + 30 + i * 24, y + 32, 16, 10);
    R(g, '#c4925a', x + 20, y + 52, 200, 34); for (let i = 0; i < 5; i++) { R(g, '#aebbc8', x + 30 + i * 38, y + 58, 28, 1); R(g, '#f4f4f4', x + 32 + i * 38, y + 62, 24, 8); R(g, '#cfe0ee', x + 32 + i * 38, y + 62, 6, 8); if (st.beds && i < Math.ceil((st.centerUsed || 0))) R(g, '#9ec5ea', x + 40 + i * 38, y + 63, 14, 6); }
    R(g, '#d9363e', x + 112, y + 6, 4, 14); R(g, '#d9363e', x + 107, y + 11, 14, 4); R(g, '#8a8a92', x + 30, y + 96, 180, 3);
    if (!st.centerOpen) { R(g, 'rgba(60,60,70,.5)', x + 20, y + 20, 200, 66); R(g, '#e8c84a', x + 80, y + 48, 80, 12); R(g, '#222', x + 84, y + 52, 72, 1); }
  });
  def('office', '사무빌딩', (g, x, y, st) => {
    ground(g, x, y, '#d3d6dd'); [[10, 24, 46, 64, '#4f6d8f'], [62, 6, 54, 82, '#3f5d80'], [122, 20, 44, 68, '#5a7898'], [172, 34, 52, 54, '#46658a']].forEach(([dx, dy, w, h, c], t) => {
      R(g, 'rgba(0,0,0,.22)', x + dx + 3, y + dy + h - 2, w, 5); R(g, c, x + dx, y + dy, w, h); R(g, 'rgba(255,255,255,.12)', x + dx, y + dy, 5, h);
      for (let cx = 6; cx < w - 6; cx += 8) for (let cy = 6; cy < h - 14; cy += 9) R(g, st.closed ? '#6a7a90' : (((cx * 7 + cy * 3 + t * 5) % 11 < 3 || st.night) ? '#ffe48a' : '#9cc9ec'), x + dx + cx, y + dy + cy, 5, 5);
      R(g, '#2c3e55', x + dx, y + dy, w, 3); R(g, '#8fc8e8', x + dx + w / 2 - 7, y + dy + h - 10, 14, 10); });
    R(g, '#8a8f99', x + 90, y - 2, 2, 8);
  });
  def('factory', '공장', (g, x, y, st) => {
    ground(g, x, y, '#b9bcc2'); R(g, '#8a8f99', x + 10, y + 36, 150, 52); roofTri(g, x + 6, y + 18, 80, 20, '#6a6f78', '#5a5f68'); roofTri(g, x + 86, y + 18, 80, 20, '#6a6f78', '#5a5f68');
    for (let i = 0; i < 5; i++) win(g, x + 20 + i * 28, y + 50, 16, 10, st, false); R(g, '#4a4e58', x + 60, y + 66, 44, 22);
    R(g, '#a8a8b0', x + 176, y + 20, 18, 68); R(g, '#d9363e', x + 176, y + 30, 18, 6); R(g, '#d9363e', x + 176, y + 50, 18, 6); R(g, '#a8a8b0', x + 204, y + 34, 14, 54);
    if (!st.closed) { R(g, 'rgba(255,255,255,.7)', x + 178, y + 12, 14, 8); R(g, 'rgba(255,255,255,.5)', x + 184, y + 4, 14, 8); R(g, 'rgba(255,255,255,.35)', x + 192, y - 2, 14, 6); }
    R(g, '#e0b33a', x + 16, y + 96, 60, 4);
  });
  def('subway', '지하철역', (g, x, y, st) => {
    ground(g, x, y, '#cfc7ae'); R(g, '#8a8f9a', x + 50, y + 34, 140, 52); R(g, '#3a78c9', x + 44, y + 28, 152, 10); R(g, '#fff', x + 100, y + 30, 40, 6);
    R(g, '#2a2f3a', x + 90, y + 52, 60, 34); R(g, '#4a5060', x + 94, y + 56, 52, 30); for (let i = 0; i < 6; i++) R(g, '#3a4050', x + 98 + i * 8, y + 60, 3, 26);
    R(g, '#3fa76a', x + 40, y + 20, 14, 14); R(g, '#fff', x + 44, y + 24, 6, 6); R(g, '#3fa76a', x + 186, y + 20, 14, 14); R(g, '#fff', x + 190, y + 24, 6, 6);
    R(g, '#c8ccd2', x + 20, y + 92, 200, 4);
  });
  def('bus_terminal', '버스터미널', (g, x, y, st) => {
    ground(g, x, y, '#b6b9c0'); R(g, '#e8e0cc', x + 20, y + 28, 120, 56); R(g, '#4a78c0', x + 16, y + 22, 128, 10); for (let i = 0; i < 4; i++) win(g, x + 30 + i * 28, y + 42, 18, 14, st); R(g, '#6a4a2a', x + 70, y + 62, 20, 22);
    [['#d9534f', 0], ['#3a78c9', 1]].forEach(([c, i]) => { const bx = x + 150 + (i ? 0 : 0), by = y + 36 + i * 28; R(g, c, bx, by, 80, 20); R(g, '#bfe3f5', bx + 4, by + 3, 14, 8); R(g, '#bfe3f5', bx + 22, by + 3, 14, 8); R(g, '#bfe3f5', bx + 40, by + 3, 14, 8); R(g, '#222', bx + 8, by + 18, 10, 6); R(g, '#222', bx + 58, by + 18, 10, 6); });
    for (let i = 0; i < 6; i++) R(g, '#e8c84a', x + 20 + i * 36, y + 104, 20, 2);
  });
  def('grave', '묘지', (g, x, y, st) => {
    ground(g, x, y, '#6e8f5e'); R(g, '#8a8f95', x + 10, y + 8, 220, 4); R(g, '#8a8f95', x + 10, y + 138, 220, 4); R(g, '#8a8f95', x + 10, y + 8, 4, 134); R(g, '#8a8f95', x + 226, y + 8, 4, 134);
    R(g, '#b8bcc2', x + 117, y + 18, 6, 22); R(g, '#b8bcc2', x + 108, y + 24, 24, 6);
    const n = Math.min(st.dead || 0, 48);
    for (let i = 0; i < n; i++) { const sx = x + 24 + (i % 12) * 16, sy = y + 50 + Math.floor(i / 12) * 22; R(g, '#6b5a3a', sx - 1, sy + 11, 12, 4); R(g, '#a4aab2', sx, sy + 2, 10, 10); R(g, '#a4aab2', sx + 1, sy, 8, 2); R(g, '#7a8088', sx + 4, sy + 3, 2, 7); R(g, '#7a8088', sx + 2, sy + 5, 6, 2); }
    tree(g, x + 22, y + 40, 1); tree(g, x + 218, y + 40, 1);
  });
  def('church', '예배당', (g, x, y, st) => {
    ground(g, x, y, '#a8d492'); R(g, '#f1ece0', x + 60, y + 36, 110, 52); roofTri(g, x + 54, y + 16, 122, 24, '#6a5a7a', '#5a4a6a'); R(g, '#f1ece0', x + 104, y + 4, 22, 34); roofTri(g, x + 100, y - 8, 30, 14, '#6a5a7a', '#5a4a6a');
    R(g, '#e8c84a', x + 113, y + 8, 4, 12); R(g, '#e8c84a', x + 109, y + 12, 12, 4); R(g, '#86c3e6', x + 72, y + 48, 12, 22); R(g, '#e8a0a8', x + 146, y + 48, 12, 22); R(g, '#5a3a22', x + 107, y + 58, 16, 30);
    R(g, '#d8cdb0', x + 90, y + 90, 60, 6); tree(g, x + 30, y + 100, 1); tree(g, x + 210, y + 100, 1);
  });
  def('stadium', '경기장', (g, x, y, st) => {
    ground(g, x, y, '#8fc27a'); R(g, '#6fb35a', x + 20, y + 30, 200, 90); R(g, '#f4f4f0', x + 24, y + 34, 192, 1); R(g, '#f4f4f0', x + 24, y + 116, 192, 1); R(g, '#f4f4f0', x + 24, y + 34, 1, 82); R(g, '#f4f4f0', x + 215, y + 34, 1, 82); R(g, '#f4f4f0', x + 120, y + 34, 1, 82);
    R(g, '#f4f4f0', x + 108, y + 64, 25, 1); R(g, '#f4f4f0', x + 108, y + 86, 25, 1); R(g, '#f4f4f0', x + 108, y + 64, 1, 23); R(g, '#f4f4f0', x + 132, y + 64, 1, 23);
    R(g, '#8a8f99', x + 10, y + 8, 220, 20); for (let i = 0; i < 22; i++) R(g, ['#d9534f', '#3a78c9', '#e0b33a'][i % 3], x + 12 + i * 10, y + 12, 6, 12);
    if (st.closed) { R(g, '#e8c84a', x + 80, y + 70, 80, 12); R(g, '#222', x + 84, y + 74, 72, 1); }
  });
  def('lake', '호수공원', (g, x, y, st) => {
    ground(g, x, y, '#7fc46a'); R(g, '#7ec8e8', x + 30, y + 24, 180, 70); R(g, '#a8dcf0', x + 44, y + 32, 40, 4); R(g, '#a8dcf0', x + 120, y + 50, 50, 4); R(g, '#5a9a4a', x + 28, y + 22, 184, 3);
    R(g, '#8a6a48', x + 60, y + 60, 40, 5); R(g, '#e03a3a', x + 150, y + 64, 18, 8); R(g, '#fff', x + 154, y + 60, 2, 6);
    R(g, '#e0d3a8', x + 10, y + 100, 220, 8); tree(g, x + 18, y + 80, 2); tree(g, x + 222, y + 80, 2); tree(g, x + 120, y + 120, 1);
  });
})(window);
