// 선명한 그래프(실제 해상도 캔버스): 선·점·면 그래프, 기간 선택(xmin~xmax), 자동 축, 범위 밖 기준선 표시
(function (root) {
  const FONT = "12px 'DotGothic16', 'Malgun Gothic', sans-serif";
  // 보기 좋은 축 눈금: 10, 20, 50, 100, 200, 500, 1000 ...
  const NICE = [10, 20, 50];
  function niceCeil(v) {
    let base = 1;
    for (;;) { for (const n of NICE) if (v <= n * base) return n * base; base *= 10; }
  }

  // opts: { title, series:[{label,color,data}], xmin, xmax, ymax(필수), marks:[{day,label}], line:{value,label,color}(범위 밖이면 화살표로만 표시), unit }
  function draw(canvas, opts) {
    const dpr = window.devicePixelRatio || 1;
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) { canvas.width = cw * dpr; canvas.height = ch * dpr; }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cw, ch);
    const L = 40, R = 10, T = 24, B = 20, w = cw - L - R, h = ch - T - B;
    const max = opts.ymax, x0 = opts.xmin, x1 = Math.max(opts.xmax, x0 + 1);
    const X = d => L + ((d - x0) / (x1 - x0)) * w, Y = v => T + h - Math.min(1, v / max) * h;

    g.fillStyle = '#12141d'; g.fillRect(0, 0, cw, ch);
    g.font = FONT; g.textBaseline = 'middle';
    g.fillStyle = '#e8e8f0'; g.textAlign = 'left'; g.fillText(opts.title, 6, 10);
    // 가로 격자와 눈금
    g.strokeStyle = '#2a2e44'; g.lineWidth = 1; g.fillStyle = '#8a90b8'; g.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const v = (max / 4) * i, y = Math.round(Y(v)) + .5;
      g.beginPath(); g.moveTo(L, y); g.lineTo(L + w, y); g.stroke();
      g.fillText(v >= 1000 ? Math.round(v).toLocaleString('ko-KR') : String(+v.toFixed(v < 10 ? 1 : 0)), L - 4, y);
    }
    // 가로축: 구간 길이에 맞는 눈금
    g.textAlign = 'center';
    const span = x1 - x0, step = span <= 10 ? 1 : span <= 20 ? 2 : span <= 50 ? 5 : 10;
    for (let d = Math.ceil(x0 / step) * step; d <= x1; d += step) { const x = Math.round(X(d)) + .5; g.fillText(d + '일', x, ch - 8); g.strokeStyle = '#1e2133'; g.beginPath(); g.moveTo(x, T); g.lineTo(x, T + h); g.stroke(); }
    // 표시(첫 확진 등)
    (opts.marks || []).forEach(mk => {
      if (mk.day < x0 || mk.day > x1) return; const x = Math.round(X(mk.day)) + .5;
      g.strokeStyle = '#ffd35a'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, T); g.lineTo(x, T + h); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#ffd35a'; g.textAlign = x > L + w - 60 ? 'right' : 'left'; g.fillText(mk.label, x + (g.textAlign === 'left' ? 4 : -4), T + 8);
    });
    // 기준선: 축 안에 들어올 때만 선으로, 범위 밖이면 위쪽 화살표 안내
    if (opts.line) {
      g.textAlign = 'right';
      if (opts.line.value <= max) {
        const y = Math.round(Y(opts.line.value)) + .5;
        g.strokeStyle = opts.line.color; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(L, y); g.lineTo(L + w, y); g.stroke(); g.setLineDash([]);
        g.fillStyle = opts.line.color; g.fillText(opts.line.label, L + w, y - 8);
      } else { g.fillStyle = opts.line.color; g.fillText('▲ ' + opts.line.label + ' (범위 밖)', L + w, T + 8); }
    }
    // 데이터: 면 + 선 + 점
    opts.series.forEach(s => {
      const pts = [];
      s.data.forEach((v, i) => { if (i >= Math.floor(x0) && i <= x1) pts.push([X(i), Y(v), v]); });
      if (!pts.length) return;
      if (!s.noFill) { g.fillStyle = s.color + '33'; g.beginPath(); g.moveTo(pts[0][0], T + h);
        pts.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(pts[pts.length - 1][0], T + h); g.closePath(); g.fill(); }
      g.strokeStyle = s.color; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
      g.fillStyle = s.color;
      if (!s.noFill && pts.length <= 60) pts.forEach(p => g.fillRect(p[0] - 2, p[1] - 2, 4, 4)); // 초기 소규모 변화가 눈에 띄도록 점을 찍는다
      if (!s.noFill) { const l = pts[pts.length - 1]; g.fillRect(l[0] - 4, l[1] - 4, 8, 8); }
    });
    // 범례
    g.textAlign = 'left'; let lx = L + 6;
    opts.series.forEach(s => {
      g.fillStyle = s.color; g.fillRect(lx, 26, 10, 3);
      g.fillStyle = '#c8cce0'; g.fillText(s.label, lx + 14, 28);
      lx += 22 + g.measureText(s.label).width;
    });
  }

  root.Chart2 = { draw, niceCeil };
})(window);
