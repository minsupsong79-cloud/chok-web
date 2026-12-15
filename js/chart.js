/* 촉 CHOK — 경량 SVG 꺾은선 차트 (외부 라이브러리 없음, 호버/터치 툴팁) */
(function (global) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function fmtT(t) {
    var d = new Date(t), h = d.getHours(), ap = h < 12 ? '오전' : '오후', hh = h % 12 === 0 ? 12 : h % 12;
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + ap + ' ' + hh + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  function render(box, series, opts) {
    opts = opts || {};
    if (box._chartCleanup) box._chartCleanup();
    box.innerHTML = '';
    box.style.position = 'relative';

    var data = series.map(function (d) { return { t: d.t, p: d.p }; });
    var W = Math.max(box.clientWidth || 340, 200), H = opts.height || 210;
    var padL = 4, padR = 34, padT = 14, padB = 22;
    var iw = W - padL - padR, ih = H - padT - padB;

    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.setAttribute('role', 'img');
    svg.setAttribute('font-family', "'Inter Tight','Pretendard',-apple-system,sans-serif"); // 차트 축 숫자: Inter Tight (한글은 Pretendard 폴백)
    svg.setAttribute('aria-label', opts.ariaLabel || '최근 24시간 YES 확률 변동 그래프');
    box.appendChild(svg);

    var tip = document.createElement('div');
    tip.className = 'chart-tip';
    box.appendChild(tip);

    function el(name, attrs, parent) {
      var e = document.createElementNS(NS, name);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      (parent || svg).appendChild(e); return e;
    }

    // y 도메인
    var vals = data.map(function (d) { return d.p; });
    if (opts.official != null) vals.push(opts.official);
    var lo = Math.floor((Math.min.apply(null, vals) - 8) / 10) * 10;
    var hi = Math.ceil((Math.max.apply(null, vals) + 8) / 10) * 10;
    lo = Math.max(0, lo); hi = Math.min(100, hi);
    if (hi - lo < 30) { lo = Math.max(0, hi - 30); hi = lo + 30; if (hi > 100) { hi = 100; lo = 70; } }
    var step = (hi - lo) > 60 ? 25 : 10;
    var t0 = data[0].t, t1 = data[data.length - 1].t;
    if (t1 === t0) t1 = t0 + 1;

    function X(t) { return padL + ((t - t0) / (t1 - t0)) * iw; }
    function Y(p) { return padT + (1 - (p - lo) / (hi - lo)) * ih; }

    // 그리드
    var tick = Math.ceil(lo / step) * step;
    for (; tick <= hi; tick += step) {
      el('line', { x1: padL, x2: padL + iw, y1: Y(tick), y2: Y(tick), stroke: '#EFEFF1', 'stroke-width': 1 });
      var tx = el('text', { x: W - 2, y: Y(tick) + 4, 'text-anchor': 'end', 'font-size': 10.5, fill: '#6B7280', 'font-weight': 600 });
      tx.textContent = tick + '%';
    }
    // 시간축
    [0, 0.5, 1].forEach(function (f, i) {
      var t = t0 + (t1 - t0) * f, d = new Date(t), h = d.getHours();
      var lab = i === 2 ? '지금' : (f === 0 ? '24시간 전' : (h < 12 ? '오전 ' : '오후 ') + (h % 12 === 0 ? 12 : h % 12) + '시');
      var a = el('text', { x: padL + iw * f, y: H - 4, 'text-anchor': i === 0 ? 'start' : (i === 2 ? 'end' : 'middle'), 'font-size': 10.5, fill: '#6B7280' });
      a.textContent = lab;
    });

    // 공식 예상 기준선
    if (opts.official != null) {
      el('line', { x1: padL, x2: padL + iw, y1: Y(opts.official), y2: Y(opts.official), stroke: '#6B7280', 'stroke-width': 1.3, 'stroke-dasharray': '4 4', opacity: .8 });
      var ol = el('text', { x: padL + 2, y: Y(opts.official) - 5, 'font-size': 10.5, fill: '#6B7280', 'font-weight': 700 });
      ol.textContent = (opts.officialLabel || '공식 예상') + ' ' + opts.official + '%';
    }

    var defs = el('defs', {});
    var gid = 'g' + Math.random().toString(36).slice(2, 7);
    var grad = el('linearGradient', { id: gid, x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
    el('stop', { offset: '0%', 'stop-color': '#09C285', 'stop-opacity': .07 }, grad);
    el('stop', { offset: '100%', 'stop-color': '#09C285', 'stop-opacity': 0 }, grad);
    var area = el('path', { fill: 'url(#' + gid + ')', stroke: 'none' });
    var line = el('path', { fill: 'none', stroke: '#09C285', 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    var guide = el('line', { y1: padT, y2: padT + ih, stroke: '#C9CCD3', 'stroke-width': 1, opacity: 0 });
    var halo = el('circle', { r: 6, fill: '#09C285', 'class': 'halo' });
    var endDot = el('circle', { r: 5, fill: '#fff', stroke: '#09C285', 'stroke-width': 2.6 });
    var hoverDot = el('circle', { r: 4.5, fill: '#fff', stroke: '#111318', 'stroke-width': 2, opacity: 0 });
    var endLbl = el('text', { 'text-anchor': 'end', 'font-size': 12, 'font-weight': 700, fill: '#007A52' });

    function draw(lastP) {
      var pts = data.map(function (d, i) { return [X(d.t), Y(i === data.length - 1 && lastP != null ? lastP : d.p)]; });
      var dstr = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
      line.setAttribute('d', dstr);
      area.setAttribute('d', dstr + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (padT + ih) + ' L' + pts[0][0].toFixed(1) + ' ' + (padT + ih) + ' Z');
      var e = pts[pts.length - 1];
      halo.setAttribute('cx', e[0]); halo.setAttribute('cy', e[1]);
      endDot.setAttribute('cx', e[0]); endDot.setAttribute('cy', e[1]);
      var v = lastP != null ? lastP : data[data.length - 1].p;
      endLbl.setAttribute('x', e[0] - 2); endLbl.setAttribute('y', Math.max(e[1] - 11, 11));
      endLbl.textContent = Math.round(v) + '%';
    }
    draw();

    // 마지막 점 애니메이션 (투표 직후 반영)
    var raf = null;
    if (opts.animateFrom != null) {
      var from = opts.animateFrom, to = data[data.length - 1].p, st = performance.now(), dur = 700;
      (function loop(now) {
        var k = Math.min(1, (now - st) / dur), e = 1 - Math.pow(1 - k, 3);
        draw(from + (to - from) * e);
        if (k < 1) raf = requestAnimationFrame(loop); else draw();
      })(st);
    }

    // 툴팁 (마우스 / 터치)
    function show(clientX) {
      var r = svg.getBoundingClientRect(), x = (clientX - r.left) * (W / r.width);
      var best = 0, bd = 1e9;
      data.forEach(function (d, i) { var dd = Math.abs(X(d.t) - x); if (dd < bd) { bd = dd; best = i; } });
      var d = data[best], cx = X(d.t), cy = Y(d.p);
      guide.setAttribute('x1', cx); guide.setAttribute('x2', cx); guide.setAttribute('opacity', 1);
      hoverDot.setAttribute('cx', cx); hoverDot.setAttribute('cy', cy); hoverDot.setAttribute('opacity', 1);
      tip.innerHTML = '<b>YES ' + d.p.toFixed(1) + '%</b>' + fmtT(d.t);
      tip.classList.add('show');
      var tw = tip.offsetWidth, left = Math.min(Math.max(cx - tw / 2, 0), W - tw);
      tip.style.left = left + 'px';
      tip.style.top = Math.max(cy - tip.offsetHeight - 12, 0) + 'px';
    }
    function hide() {
      tip.classList.remove('show');
      guide.setAttribute('opacity', 0); hoverDot.setAttribute('opacity', 0);
    }
    svg.addEventListener('pointermove', function (e) { show(e.clientX); });
    svg.addEventListener('pointerdown', function (e) { show(e.clientX); });
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') setTimeout(hide, 1400); });
    svg.addEventListener('pointercancel', hide);

    // 반응형 리렌더
    var lastW = box.clientWidth, onResize = function () {
      if (box.clientWidth && Math.abs(box.clientWidth - lastW) > 2) {
        var o = {}; for (var k in opts) o[k] = opts[k]; o.animateFrom = null;
        render(box, series, o);
      }
    };
    window.addEventListener('resize', onResize);
    box._chartCleanup = function () {
      window.removeEventListener('resize', onResize);
      if (raf) cancelAnimationFrame(raf);
      box._chartCleanup = null;
    };
  }

  global.Chart2 = { render: render };
})(window);
