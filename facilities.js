// 시설 그림 1: 중심가·주거·교육 시설. 한 칸은 240x150 (건물 위쪽, 아래쪽 마당에 시민이 선다)
// draw(g, x, y, st): st = {closed, crowd, night}
(function (root) {
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const DRAW = {}, NAMES = {};
  const win = (g, x, y, w, h, st, lit) => { R(g, '#f3ead0', x - 1, y - 1, w + 2, h + 2); R(g, (st && st.night) || lit ? '#ffe9a0' : '#86c3e6', x, y, w, h); R(g, 'rgba(255,255,255,.5)', x + 1, y + 1, 2, 2); };
  const roofTri = (g, x, y, w, h, c, d) => { for (let r = 0; r < h; r++) { const i = Math.floor(r * (w / 2) / h); R(g, r % 2 ? d : c, x + i, y + h - 1 - r, w - 2 * i, 1); } };
  const tree = (g, x, y, s) => { R(g, 'rgba(0,0,0,.2)', x - 6 * s, y - 1, 12 * s, 3); R(g, '#6b4423', x - 1, y - 6 * s, 2, 6 * s); R(g, '#2f7d3a', x - 6 * s, y - 13 * s, 12 * s, 8 * s); R(g, '#3f9a4b', x - 5 * s, y - 16 * s, 10 * s, 9 * s); R(g, '#5bb85f', x - 3 * s, y - 17 * s, 6 * s, 4 * s); };
  const ground = (g, x, y, c) => { R(g, c, x, y, 240, 150); for (let j = 0; j < 150; j += 11) for (let i = (j % 22 ? 4 : 11); i < 240; i += 17) R(g, 'rgba(0,0,0,.06)', x + i, y + j, 3, 1); };
  const shutter = (g, x, y, w, h) => { R(g, '#7a8088', x, y, w, h); for (let k = 2; k < h; k += 4) R(g, '#656b72', x, y + k, w, 1); };
  const sign = (g, x, y, w, c) => { R(g, '#2a2433', x - 1, y - 1, w + 2, 8); R(g, c, x, y, w, 6); R(g, 'rgba(255,255,255,.7)', x + 2, y + 2, w - 4, 1); };
  const kit = { R, win, roofTri, tree, ground, shutter, sign };

  const def = (id, name, fn) => { DRAW[id] = fn; NAMES[id] = name; };

  def('city_hall', '시청', (g, x, y, st) => {
    ground(g, x, y, '#d8cdb0'); R(g, '#e3dccb', x + 30, y + 22, 180, 66); R(g, '#c8c0aa', x + 30, y + 22, 180, 6); R(g, '#8a7a5a', x + 26, y + 18, 188, 5);
    for (let i = 0; i < 7; i++) R(g, '#f3eedc', x + 40 + i * 24, y + 30, 8, 50);
    R(g, '#3a5a8a', x + 108, y + 4, 24, 14); R(g, '#fff', x + 116, y + 8, 8, 6); R(g, '#cfc7b0', x + 36, y + 84, 168, 4);
    R(g, '#5a4a38', x + 108, y + 56, 24, 32); if (st.closed) { R(g, '#e8c84a', x + 104, y + 62, 32, 14); R(g, '#222', x + 106, y + 66, 28, 1); R(g, '#222', x + 106, y + 71, 28, 1); }
    tree(g, x + 16, y + 100, 1); tree(g, x + 226, y + 100, 1);
  });
  def('bank', '은행', (g, x, y, st) => {
    ground(g, x, y, '#cfd3da'); R(g, '#7a8aa0', x + 40, y + 20, 160, 68); R(g, '#566a86', x + 36, y + 16, 168, 6); R(g, '#e8c84a', x + 36, y + 22, 168, 3);
    for (let i = 0; i < 5; i++) win(g, x + 52 + i * 30, y + 34, 18, 16, st); R(g, '#8fc8e8', x + 100, y + 56, 40, 32); R(g, '#566a86', x + 119, y + 56, 2, 32);
    sign(g, x + 88, y + 8, 64, '#3a78c9'); R(g, '#3f9a4b', x + 210, y + 60, 12, 28); R(g, '#e9f5ea', x + 213, y + 64, 6, 6);
  });
  def('cinema', '극장', (g, x, y, st) => {
    ground(g, x, y, '#2e2b3a'); R(g, '#4a3a6a', x + 30, y + 18, 180, 70); R(g, '#d9363e', x + 30, y + 18, 180, 8); for (let i = 0; i < 18; i++) R(g, '#fff', x + 34 + i * 10, y + 20, 4, 4);
    [['#d9534f', 0], ['#e0b33a', 1], ['#3a78c9', 2], ['#5a8f5a', 3]].forEach(([c, i]) => { R(g, '#111', x + 44 + i * 40, y + 34, 32, 40); R(g, c, x + 46 + i * 40, y + 36, 28, 36); R(g, 'rgba(255,255,255,.35)', x + 48 + i * 40, y + 38, 8, 20); });
    if (st.closed) shutter(g, x + 30, y + 60, 180, 28); R(g, '#e8c84a', x + 100, y + 78, 40, 6);
  });
  def('cafe_street', '카페거리', (g, x, y, st) => {
    ground(g, x, y, '#cfc7ae'); const cols = ['#d9534f', '#e0b33a', '#5a8f5a', '#4a78c0'];
    for (let i = 0; i < 4; i++) { const bx = x + 8 + i * 58; R(g, '#efe3c4', bx, y + 24, 54, 62); R(g, cols[i], bx, y + 18, 54, 9); for (let k = 0; k < 6; k++) R(g, '#fff', bx + k * 9, y + 18, 4, 9);
      if (st.closed) shutter(g, bx + 4, y + 40, 46, 46); else { win(g, bx + 6, y + 40, 18, 20, st, true); R(g, '#5a4a38', bx + 32, y + 52, 14, 34); R(g, '#8a6a48', bx + 8, y + 70, 12, 3); R(g, '#8a6a48', bx + 10, y + 73, 2, 6); R(g, '#8a6a48', bx + 18, y + 73, 2, 6); } }
  });
  def('apt', '아파트 단지', (g, x, y, st) => {
    ground(g, x, y, '#a8cf92'); [[10, 14, 64, 74, '#d9d2c0'], [88, 4, 64, 84, '#cfc8b4'], [166, 14, 64, 74, '#d9d2c0']].forEach(([dx, dy, w, h, c], t) => {
      R(g, 'rgba(0,0,0,.2)', x + dx + 3, y + dy + h - 2, w, 4); R(g, c, x + dx, y + dy, w, h); R(g, '#b0a894', x + dx, y + dy, w, 4); R(g, '#9a9280', x + dx + w - 6, y + dy, 6, h);
      for (let cx = 6; cx < w - 12; cx += 14) for (let cy = 10; cy < h - 14; cy += 13) win(g, x + dx + cx, y + dy + cy, 8, 8, st, (cx * 5 + cy * 3 + t) % 9 < 2);
      R(g, '#5a4a38', x + dx + w / 2 - 5, y + dy + h - 12, 10, 12); });
    tree(g, x + 6, y + 104, 1); tree(g, x + 232, y + 104, 1);
  });
  def('houses', '주택가', (g, x, y, st) => {
    ground(g, x, y, '#98c982'); const cols = [['#f2d6a2', '#c4684f', '#b45a43'], ['#a8c8e8', '#6d7fb0', '#5f709f'], ['#e8b0b0', '#8a4a4a', '#7a3f3f'], ['#c8e0b0', '#5a8a58', '#4f7a4d']];
    cols.forEach(([w, r, d], i) => { const hx = x + 6 + i * 58, hy = y + 26; R(g, 'rgba(0,0,0,.2)', hx + 3, hy + 52, 48, 4); R(g, w, hx, hy + 14, 50, 38); roofTri(g, hx - 4, hy - 4, 58, 19, r, d);
      win(g, hx + 6, hy + 22, 10, 10, st, i % 2 === 0); win(g, hx + 34, hy + 22, 10, 10, st, i % 2 === 1); R(g, '#6a4a2a', hx + 20, hy + 30, 10, 22); R(g, '#f1ede0', hx - 2, hy + 54, 54, 2); });
    for (let i = 0; i < 12; i++) R(g, ['#ff8a9a', '#ffe36a', '#fff'][i % 3], x + 10 + (i * 47) % 220, y + 96 + (i * 31) % 40, 2, 2);
  });
  def('park', '공원', (g, x, y, st) => {
    ground(g, x, y, '#7fc46a'); R(g, '#e0d3a8', x + 10, y + 92, 220, 8); R(g, '#e0d3a8', x + 110, y + 20, 8, 80); R(g, '#7ec8e8', x + 150, y + 30, 70, 40); R(g, '#a8dcf0', x + 156, y + 34, 22, 3); R(g, '#5a9a4a', x + 148, y + 28, 74, 2);
    tree(g, x + 24, y + 56, 2); tree(g, x + 70, y + 40, 1); tree(g, x + 60, y + 80, 1); tree(g, x + 226, y + 110, 1);
    R(g, '#7a5232', x + 84, y + 100, 22, 3); R(g, '#5a3a22', x + 86, y + 103, 2, 4); R(g, '#5a3a22', x + 102, y + 103, 2, 4); R(g, '#e03a3a', x + 30, y + 120, 6, 6); R(g, '#ffd35a', x + 40, y + 124, 6, 6);
  });
  def('mart', '마트', (g, x, y, st) => {
    ground(g, x, y, '#cfd3da'); R(g, '#f0ebe0', x + 24, y + 22, 192, 66); R(g, '#d9363e', x + 24, y + 22, 192, 14); for (let i = 0; i < 10; i++) R(g, '#fff', x + 30 + i * 19, y + 25, 8, 8);
    R(g, '#8fc8e8', x + 40, y + 48, 160, 34); R(g, '#566a86', x + 119, y + 48, 2, 34); for (let i = 0; i < 6; i++) R(g, ['#e8c84a', '#d9534f', '#5a8f5a'][i % 3], x + 46 + i * 24, y + 58, 14, 8);
    for (let i = 0; i < 4; i++) { R(g, '#8a96a3', x + 30 + i * 10, y + 100, 8, 5); R(g, '#8a96a3', x + 30 + i * 10, y + 96, 1, 5); }
  });
  def('school', '학교', (g, x, y, st) => {
    ground(g, x, y, '#8ed07a'); R(g, '#d8cdb0', x, y, 240, 90);
    R(g, 'rgba(0,0,0,.22)', x + 12, y + 84, 150, 4); R(g, '#b95f40', x + 10, y + 22, 150, 62); R(g, '#c97352', x + 10, y + 22, 150, 4); R(g, '#7a3b2e', x + 6, y + 12, 158, 10); R(g, '#93493a', x + 6, y + 12, 158, 3);
    for (let c = 0; c < 9; c++) for (let r = 0; r < 2; r++) if (c !== 4 || r === 0) win(g, x + 18 + c * 16, y + 32 + r * 24, 11, 12, st);
    R(g, '#5a3a22', x + 76, y + 62, 18, 22); R(g, '#d9b676', x + 168, y + 10, 32, 74); roofTri(g, x + 164, y - 4, 40, 16, '#7a3b2e', '#93493a');
    R(g, '#fff', x + 176, y + 22, 16, 16); R(g, '#222', x + 183, y + 24, 2, 7); R(g, '#222', x + 183, y + 30, 6, 2);
    R(g, '#cfcfcf', x + 214, y + 20, 2, 64); R(g, '#d9363e', x + 216, y + 21, 16, 10);
    if (st.closed) { R(g, '#7f8a95', x + 60, y + 78, 50, 3); R(g, '#d9363e', x + 56, y + 82, 58, 3); R(g, '#e8c84a', x + 74, y + 66, 22, 10); }
  });
  def('university', '대학', (g, x, y, st) => {
    ground(g, x, y, '#a2d08c'); R(g, '#d8cdb0', x + 0, y + 80, 240, 14); R(g, '#c9b98e', x + 20, y + 22, 200, 64); R(g, '#a9996e', x + 20, y + 22, 200, 5);
    R(g, '#8a7a5a', x + 100, y + 6, 40, 20); roofTri(g, x + 96, y - 6, 48, 14, '#5a7a9a', '#4d6c8c');
    for (let i = 0; i < 8; i++) for (let r = 0; r < 2; r++) win(g, x + 30 + i * 23, y + 34 + r * 20, 14, 12, st);
    R(g, '#6a5a3a', x + 108, y + 62, 24, 24); for (let i = 0; i < 4; i++) R(g, '#f3eedc', x + 98 + i * 14, y + 58, 5, 28);
    tree(g, x + 12, y + 104, 1); tree(g, x + 228, y + 104, 1);
  });
  def('library', '도서관', (g, x, y, st) => {
    ground(g, x, y, '#cfc7ae'); R(g, '#e8dcc0', x + 30, y + 24, 180, 62); R(g, '#8a6a48', x + 30, y + 24, 180, 8); R(g, '#6a4a2a', x + 26, y + 20, 188, 5);
    for (let i = 0; i < 6; i++) { R(g, '#f3eedc', x + 42 + i * 28, y + 36, 14, 50); R(g, '#86c3e6', x + 44 + i * 28, y + 38, 10, 20); }
    R(g, '#3a5a8a', x + 104, y + 44, 32, 42); for (let i = 0; i < 5; i++) { R(g, ['#d9534f', '#e0b33a', '#3a78c9'][i % 3], x + 54 + i * 30, y + 66, 6, 14); }
    tree(g, x + 14, y + 100, 1); tree(g, x + 226, y + 100, 1);
  });
  def('academy', '학원가', (g, x, y, st) => {
    ground(g, x, y, '#d0d3da'); [['#6b8cae', 8], ['#c4906a', 82], ['#7a9a7a', 156]].forEach(([c, dx], i) => {
      R(g, c, x + dx, y + 24, 70, 62); R(g, 'rgba(0,0,0,.18)', x + dx, y + 80, 70, 6); for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) win(g, x + dx + 8 + k * 20, y + 30 + r * 16, 12, 9, st, (k + r + i) % 3 === 0);
      sign(g, x + dx + 12, y + 14, 46, ['#e0b33a', '#d9534f', '#3a78c9'][i]); R(g, '#5a4a38', x + dx + 28, y + 70, 14, 16); });
  });

  root.Fac = { DRAW, NAMES, kit };
})(window);
