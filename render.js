// 도시 화면: 6개 구역 중 하나를 그린다. 시설(facilities*.js) 위에 시민(sprites.js)을 올리며, 정책에 따라 시설이 닫히고 시민이 이동한다.
// 확진되지 않은 감염자는 건강한 사람처럼 보인다
(function (root) {
  const W = 480, H = 300;
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const COLORS = { S: '#6bbf59', E1: '#f2d16b', E2: '#f09a2a', I1: '#e2563a', I2: '#9c1736', H: '#3f8ee0', R: '#b48be0', D: '#4a4a4a' };
  const NAMES = { S: '감수성자', E1: '전파 불가 노출자', E2: '전파 가능 노출자', I1: '경증 감염자', I2: '중증 감염자', H: '입원자', R: '회복자', D: '사망자' };
  const hash = Sprites.hash;
  const SHOW_N = 260; // 화면에는 시민 약 260명(대표)만 그린다(구역마다 일부가 보임)

  // 화면에 보이는 상태: 확진·접종 기록이 없는 감염자는 건강한 사람(S)처럼 보인다
  function shownState(p) { return (p.st === 'D' || p.conf || p.vacc) ? p.st : 'S'; }

  // 시설 마당 안의 고정 자리(번호 기반)
  function slot(p, fac) {
    const c = Districts.cell(Districts.FAC_DIST[fac].i);
    return { x: c.x + 18 + hash(p.id, 1) * 204, y: c.y + 108 + hash(p.id, 2) * 36 };
  }

  function createCity(canvas) {
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    const pos = new Map();
    let last = 0;
    return {
      draw(model, view, flags, nowMs) {
        const now = nowMs != null ? nowMs : Date.now(), dt = last ? Math.min(60, now - last) : 16;
        last = now;
        const SCL = Model.P.SCALE || 1, cnt = Model.cached(model), dist = Districts.DIST[view], closed = Districts.closedSet(flags);
        if (!model._base) model._base = model.people.filter(p => hash(p.id, 77) <= SHOW_N / model.people.length);
        if (model._visKey !== model.day) { // 확진된 감염자는 초기에도 눈에 띄도록 대표 표본에 더해서 보여 준다
          const inBase = new Set(model._base.map(p => p.id)), extra = [];
          for (const p of model.people) { if (extra.length >= 160) break; if (p.conf && !inBase.has(p.id) && p.st !== 'S' && p.st !== 'D' && p.st !== 'H') extra.push(p); }
          model._vis = model._base.concat(extra); model._visKey = model.day;
        }
        const beds = { icons: Math.min(24, Math.max(4, Math.round(model.beds / SCL))), used: Math.ceil(cnt.H / SCL) };
        dist.items.forEach((f, i) => {
          const c = Districts.cell(i);
          Fac.DRAW[f](g, c.x, c.y, { closed: closed.has(f), night: false, beds, dead: Math.ceil(cnt.D / (SCL / 10)), centerOpen: !!flags.center, centerUsed: Math.min(5, Math.ceil(cnt.I1 / (SCL * 6))) });
        });
        R(g, 'rgba(0,0,0,.35)', 239, 0, 2, H); R(g, 'rgba(0,0,0,.35)', 0, 149, W, 2);
        // 시민: 보이는 구역 안의 대표만 그린다
        const vis = [], k = 1 - Math.pow(0.001, dt / 1000);
        model._vis.forEach(p => {
          if (p.st === 'D' || p.st === 'H') return;
          const fac = Districts.locate(p, model, flags, closed), t = slot(p, fac);
          let c = pos.get(p.id);
          if (!c) { c = { x: t.x, y: t.y }; pos.set(p.id, c); }
          if (Districts.FAC_DIST[fac].d !== view) { c.x = t.x; c.y = t.y; c.moving = false; return; } // 다른 구역 시민은 위치만 맞춰 둔다
          const dx = t.x - c.x, dy = t.y - c.y;
          c.moving = Math.abs(dx) + Math.abs(dy) > 1.5; c.x += dx * k; c.y += dy * k;
          vis.push({ p, c });
        });
        vis.sort((a, b) => a.c.y - b.c.y);
        const maskOn = model.policy.probMul < 0.95;
        vis.forEach(({ p, c }) => {
          const st = shownState(p), known = st !== 'S';
          const opts = { ring: known ? COLORS[st] : null, walk: c.moving && Math.floor(now / 160) % 2 === 0, mask: maskOn && hash(p.id, 55) < 0.2 + (1 - model.policy.probMul) * 2.2 };
          if (known && st !== 'R') opts.mark = { c: COLORS[st], cross: st === 'I2' };
          Sprites.draw(g, c.x, c.y, p, opts);
        });
      }
    };
  }

  root.City = { createCity, COLORS, NAMES, W, H };
})(window);
