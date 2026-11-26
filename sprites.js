// 시민 도트 그림: 약 12x22픽셀 치비 스타일. 번호(id)로 외모가 정해져 항상 같은 사람으로 보인다
(function (root) {
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const SKIN = ['#f7d9bd', '#eab98f', '#c98f60', '#8d5a3b', '#5c3a24'];
  const HAIR = ['#1b1b1f', '#3a2416', '#6a4423', '#c9a24d', '#b4482a', '#7a3b73'];
  const GRAY = ['#d8d8d8', '#a8a8a8'];
  const CASUAL = ['#e05d5d', '#5d9be0', '#e0c25d', '#7ac27a', '#b27ad8', '#e08a4f', '#5dc9c0', '#d86aa8'];
  const ELDER = ['#a58f6a', '#8aa0a0', '#b08a8a', '#7f8fb0'];
  const PANTS = ['#2d3b5e', '#3a3a46', '#5b4a3a', '#6b6b8a', '#263f2e', '#7a5a2a'];
  const HATS = ['#c0392b', '#2c6fb3', '#3a8a49', '#e0b33a', '#444'];
  const pick = (a, r) => a[Math.floor(r * a.length) % a.length];

  function hash(i, k) { // 섞임이 좋은 정수 해시 -> 0~1
    let h = Math.imul(i ^ Math.imul(k + 1, 0x9E3779B1), 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function shade(hex, f) { // 밝기 조절(f<1 어둡게, f>1 밝게)
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const c = v => Math.max(0, Math.min(255, Math.round(v * f)));
    return `rgb(${c(r)},${c(g)},${c(b)})`;
  }

  const looks = new Map();
  function lookOf(p) {
    let L = looks.get(p.id);
    if (L) return L;
    const r = k => hash(p.id, 10 + k);
    const age = p.age || (p.job === 'school' ? 'child' : (p.job === 'home' && r(0) < 0.5) ? 'elder' : 'adult');
    const female = r(12) < 0.5;
    L = { age, female, skin: pick(SKIN, r(1)), pants: pick(PANTS, r(2)), hair: age === 'elder' ? pick(GRAY, r(3)) : pick(HAIR, r(3)),
      style: Math.floor(r(4) * 8), glasses: r(5) < (age === 'elder' ? 0.5 : 0.2), hat: r(6) < 0.1 && age !== 'child' ? pick(HATS, r(7)) : null,
      shirt: age === 'elder' ? pick(ELDER, r(8)) : pick(CASUAL, r(8)), tie: pick(['#c0392b', '#2c6fb3', '#3a8a49'], r(9)), bag: r(11) < 0.7 };
    if (L.style === 7 && age === 'child') L.style = 0;
    looks.set(p.id, L);
    return L;
  }

  function hairDraw(g, L, x, y) {
    const c = L.hair, d = shade(c, 0.72);
    switch (L.style) {
      case 0: R(g, c, x + 1, y, 10, 3); R(g, c, x, y + 1, 12, 2); R(g, c, x + 1, y + 3, 1, 3); R(g, c, x + 10, y + 3, 1, 3); R(g, d, x + 1, y, 10, 1); break;
      case 1: R(g, c, x + 1, y, 10, 3); R(g, c, x, y + 1, 12, 2); R(g, c, x, y + 3, 2, 8); R(g, c, x + 10, y + 3, 2, 8); R(g, c, x + 2, y + 3, 8, 1); break;
      case 2: R(g, c, x + 1, y + 1, 10, 2); R(g, c, x + 1, y, 2, 2); R(g, c, x + 5, y - 1, 2, 3); R(g, c, x + 9, y, 2, 2); R(g, c, x, y + 2, 12, 1); R(g, c, x + 1, y + 3, 1, 2); R(g, c, x + 10, y + 3, 1, 2); break;
      case 3: R(g, c, x + 1, y, 10, 3); R(g, c, x, y + 1, 12, 2); R(g, c, x + 4, y - 3, 4, 3); R(g, d, x + 5, y - 2, 2, 1); R(g, c, x + 1, y + 3, 1, 3); R(g, c, x + 10, y + 3, 1, 3); break;
      case 4: R(g, c, x + 1, y - 1, 10, 4); R(g, c, x - 1, y + 1, 14, 4); R(g, c, x, y + 5, 2, 2); R(g, c, x + 10, y + 5, 2, 2); R(g, d, x + 3, y, 2, 1); R(g, d, x + 8, y + 1, 2, 1); break;
      case 5: R(g, c, x + 1, y, 10, 3); R(g, c, x, y + 1, 12, 2); R(g, c, x + 1, y + 3, 1, 3); R(g, c, x + 10, y + 3, 1, 3); R(g, c, x + 11, y + 3, 2, 3); R(g, c, x + 12, y + 6, 2, 6); break;
      case 6: R(g, c, x + 1, y, 10, 4); R(g, c, x, y + 1, 12, 3); R(g, c, x + 1, y + 4, 10, 1); R(g, c, x, y + 4, 2, 3); R(g, c, x + 10, y + 4, 2, 3); break;
      default: R(g, c, x + 1, y + 1, 10, 2); R(g, c, x, y + 3, 2, 3); R(g, c, x + 10, y + 3, 2, 3); R(g, L.skin, x + 3, y, 6, 2); break;
    }
  }

  // 한 사람 그리기. (fx, fy)는 발 아래 가운데. opts: ring(상태 색), mark(머리 위 표시), mask, walk(걸음 0/1)
  function draw(g, fx, fy, p, opts) {
    const L = lookOf(p), child = L.age === 'child';
    const bodyH = child ? 4 : 6, legH = child ? 2 : 3;
    const x = Math.round(fx) - 6, feet = Math.round(fy);
    const top = feet - (9 + 2 + bodyH + legH) - 1; // 머리 윗줄
    const hy = top, by = hy + 11, ly = by + bodyH;
    R(g, 'rgba(0,0,0,.25)', x + 1, feet - 1, 10, 3);
    if (opts.ring) { R(g, opts.ring, x - 1, feet - 2, 14, 1); R(g, opts.ring, x, feet - 1, 12, 1); R(g, opts.ring, x, feet, 12, 1); R(g, opts.ring, x + 1, feet + 1, 10, 1); }
    if (L.style === 1 || L.style === 5) hairDraw(g, L, x, hy); // 뒷머리
    // 다리와 신발 (걸을 때 한쪽을 짧게)
    const lw = opts.walk ? 1 : 0;
    if (L.female && L.age === 'adult' && L.style % 2 === 0) { R(g, '#3b4a6b', x + 2, by + bodyH - 1, 8, 3); R(g, L.skin, x + 3, ly + 2, 2, legH - 2 + 1); R(g, L.skin, x + 7, ly + 2, 2, legH - 2 + 1 - lw); }
    else { R(g, L.pants, x + 3, ly, 2, legH - lw); R(g, L.pants, x + 7, ly, 2, legH - (opts.walk ? 0 : 0) + lw - 1 + (opts.walk ? 0 : 1)); }
    R(g, '#2a2a33', x + 3, ly + legH - 1 - lw, 3, 1); R(g, '#2a2a33', x + 7, ly + legH - 1 + (opts.walk ? -1 : 0), 3, 1);
    // 몸통
    let shirt = L.shirt, sleeve = L.shirt;
    if (L.age === 'child') { shirt = '#f2f2f2'; sleeve = '#33415c'; }
    else if (p.job === 'work') { shirt = '#3b4252'; sleeve = '#3b4252'; }
    R(g, shade(shirt, 0.55), x + 2, by - 1, 8, bodyH + 2); R(g, shirt, x + 3, by, 6, bodyH);
    R(g, shade(shirt, 1.18), x + 3, by, 6, 1); R(g, shade(shirt, 0.82), x + 3, by + bodyH - 1, 6, 1);
    R(g, sleeve, x + 1, by + 1, 2, bodyH - 2); R(g, sleeve, x + 9, by + 1, 2, bodyH - 2); R(g, L.skin, x + 1, by + bodyH - 1, 2, 1); R(g, L.skin, x + 9, by + bodyH - 1, 2, 1);
    if (L.age === 'child') { R(g, L.tie, x + 5, by, 2, 3); if (L.bag) R(g, '#d8b43a', x + 10, by + 1, 2, 3); }
    else if (p.job === 'work') { R(g, '#f2f2f2', x + 5, by, 2, 3); R(g, L.tie, x + 5, by + 1, 2, 3); }
    // 머리
    R(g, '#2a2433', x + 1, hy - 1, 10, 1); R(g, '#2a2433', x, hy, 12, 9); R(g, '#2a2433', x + 1, hy + 9, 10, 1); // 윤곽
    R(g, L.skin, x + 1, hy, 10, 9); R(g, shade(L.skin, 0.88), x + 1, hy + 8, 10, 1);
    R(g, '#1c1c28', x + 3, hy + 4, 1, 3); R(g, '#1c1c28', x + 8, hy + 4, 1, 3); R(g, '#fff', x + 3, hy + 4, 1, 1); R(g, '#fff', x + 8, hy + 4, 1, 1);
    if (L.female || child) { R(g, 'rgba(240,120,130,.55)', x + 1, hy + 6, 2, 1); R(g, 'rgba(240,120,130,.55)', x + 9, hy + 6, 2, 1); }
    const emo = opts.emo, BR = '#2a2433'; // 표정: smile / worry / sad / angry (기본은 무표정)
    if (emo === 'smile') { R(g, '#a85050', x + 4, hy + 7, 4, 1); R(g, '#a85050', x + 3, hy + 6, 1, 1); R(g, '#a85050', x + 8, hy + 6, 1, 1); }
    else if (emo === 'sad' || emo === 'worry') { R(g, '#a85050', x + 5, hy + 7, 2, 1); R(g, '#a85050', x + 4, hy + 8, 1, 1); R(g, '#a85050', x + 7, hy + 8, 1, 1); R(g, BR, x + 2, hy + 3, 1, 1); R(g, BR, x + 3, hy + 2, 2, 1); R(g, BR, x + 9, hy + 3, 1, 1); R(g, BR, x + 7, hy + 2, 2, 1); }
    else if (emo === 'angry') { R(g, '#a85050', x + 5, hy + 8, 2, 1); R(g, BR, x + 2, hy + 2, 1, 1); R(g, BR, x + 3, hy + 3, 2, 1); R(g, BR, x + 9, hy + 2, 1, 1); R(g, BR, x + 7, hy + 3, 2, 1); }
    else R(g, '#a85050', x + 5, hy + 7, 2, 1);
    if (L.glasses) { R(g, '#222', x + 2, hy + 3, 4, 1); R(g, '#222', x + 7, hy + 3, 4, 1); R(g, '#222', x + 2, hy + 7, 4, 1); R(g, '#222', x + 7, hy + 7, 4, 1); R(g, '#222', x + 5, hy + 4, 2, 1); }
    if (L.style !== 1 && L.style !== 5) hairDraw(g, L, x, hy); else { R(g, L.hair, x + 1, hy, 10, 3); R(g, L.hair, x + 2, hy + 3, 8, 1); }
    if (L.hat) { R(g, L.hat, x, hy - 1, 12, 3); R(g, L.hat, x + (hy % 2 ? 7 : 0), hy + 2, 5, 1); }
    if (opts.mask) { R(g, '#eef6fa', x + 2, hy + 6, 8, 3); R(g, '#b9d4e0', x + 2, hy + 8, 8, 1); R(g, '#eef6fa', x + 1, hy + 5, 1, 1); R(g, '#eef6fa', x + 10, hy + 5, 1, 1); }
    if (L.age === 'elder') { R(g, '#7a5a2a', x + 11, by + 2, 1, bodyH + legH); R(g, '#7a5a2a', x + 10, by + 2, 2, 1); }
    // 확진 표시: 머리 위 말풍선
    if (opts.mark) {
      const bx = x + 3, by2 = hy - 9;
      R(g, '#fff', bx - 1, by2, 8, 7); R(g, opts.mark.c, bx, by2 + 1, 6, 5); R(g, '#fff', bx + 2, by2 + 7, 2, 1);
      if (opts.mark.cross) { R(g, '#fff', bx + 2, by2 + 2, 2, 3); R(g, '#fff', bx + 1, by2 + 3, 4, 1); }
    }
  }

  root.Sprites = { draw, lookOf, hash, shade, R, SKIN };
})(window);
