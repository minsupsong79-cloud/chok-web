/* 촉 Chok — 9:16 인증 카드 · '예언 영수증' 최종 디자인
 * 순수 Canvas 1080×1920 · 그라데이션/글로우/글래스/이모지 없음 · 외부 이미지 없음(CORS 오염 없음)
 * 프리뷰(모달 캔버스)와 PNG 저장은 같은 코드(같은 캔버스)로 그린다.
 *
 * 구조(위 → 아래): 헤더(Chok 로고 · 카테고리 EN) → 질문 → 플레인 타임스탬프
 *   → 히어로 블록[번역 라벨 → Anton 숫자/영문 히어로 → 같은 색 펀치라인 → 포인트 칩 + 한 줄 → 참여 메타] → 푸터(1px 구분선 + chok.kr)
 *
 * 프리뷰 px → 캔버스 px 환산: 카드 폭 390px 기준 S = 1080/390 ≈ 2.77
 *   카드 패딩 26/28/22px → 72/78/61 · 질문 16.5px → 46 · 타임스탬프 12.5px → 35 · 라벨 14px → 39
 *   히어로 Anton 98px → 271 · WIN 94px → 260 · 기호 Inter 800 52px → 144 · 펀치라인 20px → 55 · 메타 12px → 33
 * 폰트: 히어로 Anton 400 · 기호·칩·영문 Inter 600~800 · 한글 Pretendard(질문·라벨 700, 타임스탬프 600, 펀치라인 800) · 로고 Plus Jakarta Sans 700 */
(function (global) {
  'use strict';
  var W = 1080, H = 1920, PX = 78, S = W / 390;
  var FALL = ',"Pretendard",-apple-system,BlinkMacSystemFont,sans-serif';
  var FAMILIES = {
    ko: '"Pretendard",-apple-system,BlinkMacSystemFont,sans-serif',
    inter: '"Inter"' + FALL,
    anton: '"Anton","Inter",sans-serif',
    logo: '"Plus Jakarta Sans"' + FALL
  };
  var CAT_EN = { '스포츠': 'SPORTS', '금융': 'FINANCE', '문화': 'CULTURE', '생활': 'LIFE' };
  var WHITE = '#FFFFFF';
  // 적중(그린) / 실패(매트 다크 + 시그널 레드) 컬러 시스템
  var PALETTE = {
    win: {
      bg: '#00B365', cat: WHITE, q: '#08140E', hero: '#090E0B', label: 'rgba(9,14,11,.72)', stamp: 'rgba(8,20,14,.56)',
      chipBg: '#090E0B', chipBd: null, chipFg: '#00D278', row: '#08140E', meta: 'rgba(8,20,14,.56)',
      rule: 'rgba(8,20,14,.22)', foot: 'rgba(8,20,14,.6)', border: null
    },
    flop: {
      bg: '#121315', cat: '#EF3B36', q: '#D6D8DB', hero: '#EF3B36', label: 'rgba(255,255,255,.62)', stamp: 'rgba(255,255,255,.42)',
      chipBg: 'rgba(255,255,255,.12)', chipBd: 'rgba(255,255,255,.10)', chipFg: WHITE, row: '#F3F4F6', meta: 'rgba(255,255,255,.42)',
      rule: 'rgba(255,255,255,.14)', foot: 'rgba(255,255,255,.42)', border: 'rgba(255,255,255,.07)'
    }
  };

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // kind: 'ko'(기본) | 'inter' | 'anton' | 'logo' · ls: 자간(em) — letterSpacing 미지원 브라우저에서는 무시됨
  function font(ctx, size, weight, kind, ls) {
    ctx.font = Math.min(weight || 700, 800) + ' ' + size + 'px ' + FAMILIES[kind || 'ko'];
    if ('letterSpacing' in ctx) ctx.letterSpacing = ls ? (ls * size).toFixed(2) + 'px' : '0px';
  }
  // OS 이모지/픽토그램 문자 제거 (카드에는 이모지를 일절 쓰지 않는다)
  function stripEmoji(s) {
    return String(s == null ? '' : s)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu, '')
      .replace(/\s+/g, ' ').trim();
  }
  function fmt(n) { return Number(n || 0).toLocaleString('ko-KR'); }

  /* ---------- 웹폰트 선로딩 ----------
   * Pretendard dynamic-subset 은 unicode-range 조각이라, 카드에 쓸 글자(text)를 함께 넘겨 필요한 조각을 불러온다.
   * Anton · Inter 를 포함한 모든 폰트를 document.fonts.load 로 받은 뒤 document.fonts.ready 까지 기다린다.
   * 네트워크가 막혀도 저장이 멈추지 않도록 최대 4초만 기다리고 폴백 폰트로 진행한다. */
  var BASE_TEXT = '맞힌 사람 단 글로벌 예측 뒤집고 연속 적중 기록 회 빗나감 공식 인간 반지표 데이터보다 내 촉이 정확했다 남들 다 틀릴 때 나만 맞힘 촉이 멈추지 않는다 이번 촉은 제대로 꽂혔다 완벽히 빗나갔다 내 반대로만 갔어도 부자였다 공식 예상에 완패 반대로 갔다면 소수 승리 참여 전액 결과 예측 선택 이번 맞혔다 전 일 시간 분 방금 스포츠 금융 문화 생활 0123456789,+−-%·→ ';
  function ensureFonts(extraText) {
    var text = BASE_TEXT + ' ' + (extraText || '');
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var jobs = document.fonts.ready.then(function () {
      return Promise.all([
        document.fonts.load('700 44px "Pretendard"', text),
        document.fonts.load('600 34px "Pretendard"', text),
        document.fonts.load('800 55px "Pretendard"', text),
        document.fonts.load('700 40px "Plus Jakarta Sans"', 'Chok'),
        document.fonts.load('400 270px "Anton"', '0123456789WINMISS'),
        document.fonts.load('800 144px "Inter"', '%/+-P0123456789'),
        document.fonts.load('700 44px "Inter"', 'SPORTSFINANCECULTURELIFE chok.kr YESNO'),
        document.fonts.load('600 44px "Inter"', '0123456789P')
      ]);
    }).then(function () { return document.fonts.ready; });
    var timeout = new Promise(function (res) { setTimeout(res, 4000); });
    return Promise.race([jobs.catch(function () {}), timeout]);
  }

  // 한글 단어 단위 줄바꿈 (word-break: keep-all 과 동일). 한 단어가 한 줄보다 길 때만 글자 단위로 분할
  function wrap(ctx, text, maxW, maxLines) {
    var lines = [], line = '', words = String(text).split(/\s+/).filter(Boolean), i, j, w, test;
    for (i = 0; i < words.length; i++) {
      w = words[i];
      test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width <= maxW) { line = test; continue; }
      if (line) { lines.push(line); line = ''; }
      if (ctx.measureText(w).width <= maxW) { line = w; continue; }
      for (j = 0; j < w.length; j++) {
        if (ctx.measureText(line + w[j]).width > maxW && line) { lines.push(line); line = w[j]; }
        else line += w[j];
      }
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1];
      while (last.length && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last + '…';
    }
    return lines;
  }
  // 한 줄 텍스트가 maxW 안에 들어오도록 글자 크기를 minSize 까지 줄여 반환
  function fitSize(ctx, text, maxW, size, minSize, weight, kind, ls) {
    font(ctx, size, weight, kind, ls);
    while (size > minSize && ctx.measureText(text).width > maxW) { size -= 2; font(ctx, size, weight, kind, ls); }
    return size;
  }

  /* ---------- 단색 벡터 로고 마크 ----------
   * ChokLogo 와 같은 기하(YES 상승 + NO 하락 화살표)를 Path2D 로 직접 그리는 단색 버전.
   * 아래 화살표는 배경색 외곽선으로 위 화살표와 분리해 단색에서도 두 개의 화살표가 읽히게 한다. */
  var HOOK = 'M38 26 L21 9 Q17 5 13 9 L9 13 Q5 17 9 21 L15 27';
  var SHAFT = 'M33 31 L53 11';
  var HEAD = [[43, 1], [63, 1], [63, 21]];
  function markHalf(ctx, color, gapColor) {
    var hook = new Path2D(HOOK), shaft = new Path2D(SHAFT);
    function headPath() { ctx.beginPath(); HEAD.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); }
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    if (gapColor) {                                   // 분리선(배경색)
      ctx.strokeStyle = gapColor; ctx.lineWidth = 14 + 8; ctx.stroke(hook); ctx.stroke(shaft);
      headPath(); ctx.lineWidth = 8 + 2; ctx.stroke();
    }
    ctx.strokeStyle = color; ctx.lineWidth = 14; ctx.stroke(hook); ctx.stroke(shaft);
    headPath(); ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
  }
  function drawMark(ctx, x, y, size, color, bg) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(size / 68, size / 68); ctx.translate(2, 2);
    markHalf(ctx, color, null);
    ctx.translate(32, 32); ctx.rotate(Math.PI); ctx.translate(-32, -32);
    markHalf(ctx, color, bg);
    ctx.restore();
  }

  // 헤더: 카드 상단 패딩 26px(72) 아래, 좌 = 화이트 로고 마크 + 'Chok' / 우 = 카테고리 영문 라벨. 반환: 헤더 아래 끝 y
  var HEAD_TOP = Math.round(26 * S), HEAD_H = 80;
  function topBar(ctx, P, catLabel) {
    var cy = HEAD_TOP + 40;
    drawMark(ctx, PX, HEAD_TOP, HEAD_H, WHITE, P.bg);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = WHITE; font(ctx, 60, 700, 'logo', -0.02);
    ctx.fillText('Chok', PX + HEAD_H + 20, cy + 20);
    if (catLabel) {
      var sp = 0.14, size = 34;
      font(ctx, size, 700, 'inter', sp);
      var w = ctx.measureText(catLabel).width - sp * size;   // 끝 글자 뒤 자간 제외
      ctx.fillStyle = P.cat;
      ctx.fillText(catLabel, W - PX - w, cy + 12);
      font(ctx, size, 700, 'inter', 0);
    }
    return HEAD_TOP + HEAD_H;
  }

  // 푸터: 카드 하단 패딩 22px(61) 위에 우측 'chok.kr', 그 위 1px(캔버스 3px) 구분선
  var FOOT_Y = H - Math.round(22 * S) - 8, RULE_Y = FOOT_Y - 34 - 40;
  function footer(ctx, P) {
    ctx.fillStyle = P.rule; ctx.fillRect(PX, RULE_Y, W - PX * 2, 3);
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = P.foot;
    font(ctx, 34, 700, 'inter', 0); ctx.textAlign = 'right'; ctx.fillText('chok.kr', W - PX, FOOT_Y);
    ctx.textAlign = 'left';
  }

  // 질문: 헤더 아래 22px(61), 16.5px(46) Bold, 줄간격 1.40, 어절 단위(keep-all), 최대 3줄 (3줄 초과 시 42px까지 축소 후 말줄임)
  // 반환: 마지막 줄 박스 아래 끝 y (타임스탬프 배치용)
  function questionBlock(ctx, text, P, headerBottom) {
    var clean = stripEmoji(text), size = Math.round(16.5 * S);
    font(ctx, size, 700, 'ko', -0.01);
    while (size > 42 && wrap(ctx, clean, W - PX * 2, 9).length > 3) { size -= 2; font(ctx, size, 700, 'ko', -0.01); }
    var lines = wrap(ctx, clean, W - PX * 2, 3), lh = Math.round(size * 1.4);
    var top = headerBottom + Math.round(22 * S), base0 = top + Math.round((lh - size) / 2 + size * 0.84);
    ctx.fillStyle = P.q; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    lines.forEach(function (ln, i) { ctx.fillText(ln, PX, base0 + i * lh); });
    return top + lines.length * lh;
  }

  // 플레인 타임스탬프: 박스·테두리 없이 텍스트만 (12.5px → 35px, SemiBold). 질문 박스 아래 8px(22). 반환: 텍스트 아래 끝 y
  function stampLine(ctx, qBottom, text, P) {
    var size = 35;
    font(ctx, size, 600, 'ko', -0.01);
    while (size > 26 && ctx.measureText(text).width > W - PX * 2) { size -= 1; font(ctx, size, 600, 'ko', -0.01); }
    var top = qBottom + Math.round(8 * S), base = top + Math.round(size * 0.82);
    ctx.fillStyle = P.stamp; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, PX, base);
    return top + Math.round(size * 1.2);
  }

  // 히어로 블록을 '타임스탬프 아래 ~ 푸터 구분선' 사이의 수직 중앙에 배치.
  // 같은 함수를 임시 캔버스에 한 번 먼저 그려 실제 잉크의 첫 줄/마지막 줄을 픽셀로 측정한 뒤 위·아래 여백을 같게 한다. (프리뷰와 PNG는 같은 코드)
  var SCRATCH = null;
  function measureInk(drawHero, probe) {
    if (!SCRATCH) { SCRATCH = document.createElement('canvas'); SCRATCH.width = W; SCRATCH.height = H; }
    var sc = SCRATCH.getContext('2d', { willReadFrequently: true });
    sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, W, H);
    drawHero(sc, probe);
    var data = sc.getImageData(0, 0, W, H).data, first = -1, last = -1, y, x, row;
    for (y = 0; y < H; y++) {
      row = y * W * 4;
      for (x = 0; x < W; x += 2) { if (data[row + x * 4 + 3] > 24) { if (first < 0) first = y; last = y; break; } }
    }
    return first < 0 ? null : { top: first - probe, bottom: last - probe }; // 히어로 기준선 대비 잉크 상·하단 오프셋
  }
  function layoutHero(ctx, topY, drawHero) {
    var probe = 900, m = null;
    try { m = measureInk(drawHero, probe); } catch (e) { m = null; }
    if (!m) m = { top: -330, bottom: 420 };                         // 측정 불가 시 근사값
    var heroH = m.bottom - m.top;
    var free = RULE_Y - topY - heroH;
    var gap = Math.max(48, free / 2);                               // 위·아래 같은 여백(최소 48px 안전 마진)
    return drawHero(ctx, Math.round(topY + gap - m.top));
  }

  /* ---------- 카피 규칙 ----------
   * 적중: ① 공식 예상 뒤집기 → ② 소수 참여(≤35%) → ③ 3연속 이상 → ④ 일반
   * 실패: ① 연속 오답(2회↑) → ② 공식 예상에 패배 → ③ 일반
   * 히어로는 숫자·영문만(Anton), 기호(% /)는 Inter 800 으로 줄여 같은 기준선에 둔다. 한글은 라벨·펀치라인이 맡는다. */
  function offName(d) { return String(d.officialLabel || '공식 예상').replace(/해외\s*배당/g, '글로벌 예측'); }
  function offConf(d) { var o = Math.round(Number(d.officialProb)); if (!(o >= 0)) return null; return Math.max(o, 100 - o); }
  function betLine(d) { return d.allin ? '전액 참여 ' + fmt(d.amount) + 'P' : fmt(d.amount) + 'P 참여'; }
  function A(t, px, gap) { return { t: t, k: 'anton', px: px, gap: gap || 0 }; }
  function I(t, px, gap, alpha) { return { t: t, k: 'inter', px: px, gap: gap || 0, alpha: alpha || 1 }; }
  function copy(kind, d) {
    var off = offName(d), p = Math.round(d.prob || 0), c = offConf(d), out;
    if (kind === 'win') {
      var st = d.streak || 0;
      if (d.beatOfficial) out = {
        label: off + (c != null ? ' ' + c + '%' : '') + ' 뒤집고', segs: [A('WIN', 94)], punch: '데이터보다 내 촉이 정확했다', row: off + ' 승리' };
      else if (p <= 35) out = {
        label: '맞힌 사람 단', segs: [A(String(p), 98), I('%', 52, 8)], punch: '남들 다 틀릴 때 나만 맞힘', row: '소수 ' + p + '% 적중' };
      else if (st >= 3) out = {
        label: '연속 적중 기록', segs: [A(String(st), 98), A('W', 76, 10)], punch: '촉이 멈추지 않는다', row: st + '연속 적중' };
      else out = {
        label: '이번 예측 결과', segs: [A('WIN', 94)], punch: '이번 촉은 제대로 꽂혔다', row: p + '% 적중' };
      out.chip = '+' + fmt(d.net) + 'P';
      out.meta = betLine(d) + ' · ' + d.side + ' 적중';
    } else {
      var cf = d.consFail || 0, opp = Math.round(d.oppProfit || 0);
      if (cf >= 2) out = {
        label: cf + '회 연속 빗나감 · 공식 인간 반지표', segs: [A('0', 98), I('/', 74, 14, 0.85), A(String(cf), 98, 14)], punch: '내 반대로만 갔어도 부자였다' };
      else if (d.officialBeatUs) out = {
        label: off + ' 적중 · 내 촉은 빗나감', segs: [A('MISS', 94)], punch: '공식 예상에 완패' };
      else out = {
        label: '내 선택 ' + p + '% · 결과 ' + (d.result || ''), segs: [A('MISS', 94)], punch: '이번 촉은 완벽히 빗나갔다' };
      out.chip = '\u2212' + fmt(d.amount) + 'P';
      out.row = opp > 0 ? '반대로 갔다면 +' + fmt(opp) + 'P' : (cf >= 2 ? '인간 반지표 ' + cf + '연속' : '내 선택 ' + p + '%');
      out.meta = betLine(d) + ' · ' + d.side + ' \u2192 결과 ' + (d.result || '');
    }
    out.stamp = d.stamp || (d.side + ' 예측');
    return out;
  }

  // 히어로 한 줄(세그먼트 조합) 폭·캡 높이 계산. 폭이 넘치면 전체 배율을 줄인다
  function heroMetrics(c, segs, maxW) {
    var scale = 1, total, items;
    function measure() {
      total = 0;
      items = segs.map(function (g, i) {
        var size = Math.round(g.px * S * scale);
        font(c, size, g.k === 'anton' ? 400 : 800, g.k, 0);
        var w = c.measureText(g.t).width, gap = i ? Math.round(g.gap * S * scale) : 0;
        total += gap + w;
        return { g: g, size: size, w: w, gap: gap };
      });
    }
    measure();
    if (total > maxW) { scale = maxW / total; measure(); }
    var maxA = 0; items.forEach(function (it) { if (it.g.k === 'anton') maxA = Math.max(maxA, it.size); });
    font(c, maxA, 400, 'anton', 0);
    var cap = c.measureText('0').actualBoundingBoxAscent;
    if (!(cap > 0)) cap = maxA * 0.73;
    return { items: items, cap: cap, width: total };
  }

  // 히어로 블록. base = 히어로 기준선. 반환: 블록 아래 끝 y
  function heroBlock(c, base, cp, P) {
    var maxW = W - PX * 2, hm = heroMetrics(c, cp.segs, maxW), x;

    // 상단 번역 라벨 (14px → 39px Bold) — 히어로 위 6px(17)
    var ls = fitSize(c, cp.label, maxW, Math.round(14 * S), 28, 700, 'ko', -0.01);
    font(c, ls, 700, 'ko', -0.01);
    c.fillStyle = P.label; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText(cp.label, PX, Math.round(base - hm.cap - 6 * S - ls * 0.2));

    // 히어로: Anton 숫자/영문 + Inter 800 기호, 같은 기준선, 같은 색
    x = PX;
    hm.items.forEach(function (it) {
      x += it.gap;
      font(c, it.size, it.g.k === 'anton' ? 400 : 800, it.g.k, 0);
      c.globalAlpha = it.g.alpha || 1; c.fillStyle = P.hero;
      c.fillText(it.g.t, x, base);
      c.globalAlpha = 1;
      x += it.w;
    });

    // 펀치라인: 히어로와 같은 색, 20px → 55px ExtraBold, 위 14px(39), 최대 2줄
    var ps = Math.round(20 * S);
    font(c, ps, 800, 'ko', -0.02);
    while (ps > 44 && wrap(c, cp.punch, maxW, 9).length > 2) { ps -= 2; font(c, ps, 800, 'ko', -0.02); }
    var pl = wrap(c, cp.punch, maxW, 2), plh = Math.round(ps * 1.3);
    var pb = base + Math.round(14 * S) + Math.round(ps * 0.8);
    c.fillStyle = P.hero;
    pl.forEach(function (ln, i) { c.fillText(ln, PX, pb + i * plh); });
    var lastP = pb + (pl.length - 1) * plh;

    // 하단 강조 행: 포인트 칩 + 한 줄 텍스트, 위 14px(39)
    var ch = 88, cy = lastP + Math.round(ps * 0.22) + Math.round(14 * S), padX = 34;
    font(c, 44, 800, 'inter', 0);
    var cw = Math.ceil(c.measureText(cp.chip).width) + padX * 2;
    rr(c, PX, cy, cw, ch, 24);
    c.fillStyle = P.chipBg; c.fill();
    if (P.chipBd) { rr(c, PX + 1.5, cy + 1.5, cw - 3, ch - 3, 22.5); c.strokeStyle = P.chipBd; c.lineWidth = 3; c.stroke(); }
    c.fillStyle = P.chipFg; c.textBaseline = 'middle'; c.textAlign = 'left';
    c.fillText(cp.chip, PX + padX, cy + ch / 2 + 2);
    var rx = PX + cw + 26, rs = fitSize(c, cp.row, W - PX - rx, 42, 28, 700, 'ko', -0.01);
    font(c, rs, 700, 'ko', -0.01);
    c.fillStyle = P.row;
    c.fillText(cp.row, rx, cy + ch / 2 + 2);
    c.textBaseline = 'alphabetic';

    // 참여 요약 메타: 위 10px(28), 12px → 33px SemiBold
    var mb = cy + ch + Math.round(10 * S) + 26;
    font(c, 33, 600, 'ko', -0.01); c.fillStyle = P.meta;
    c.fillText(cp.meta, PX, mb);
    return mb + 8;
  }

  function render(canvas, d, kind) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d'), P = PALETTE[kind], cp = copy(kind, d);
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
    if (P.border) {                                                     // 실패 카드: 1px(캔버스 3px) 안쪽 테두리
      ctx.strokeStyle = P.border; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
    }
    var hb = topBar(ctx, P, CAT_EN[d.category] || '');                  // 1) 헤더
    var qb = questionBlock(ctx, d.question, P, hb);                     // 2) 질문
    var sb = stampLine(ctx, qb, cp.stamp, P);                           // 3) 플레인 타임스탬프
    layoutHero(ctx, sb, function (c, base) { return heroBlock(c, base, cp, P); }); // 4) 히어로 블록 (수직 중앙)
    footer(ctx, P);                                                     // 5) 푸터
  }
  function draw(canvas, d) { render(canvas, d, 'win'); }
  function drawFlop(canvas, d) { render(canvas, d, 'flop'); }

  function download(canvas, name) {
    function fallback() {
      try {
        var a = document.createElement('a');
        a.href = canvas.toDataURL('image/png'); a.download = name;
        document.body.appendChild(a); a.click(); a.remove(); return true;
      } catch (e) { return false; }
    }
    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        if (!blob) return fallback();
        var url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      }, 'image/png');
      return true;
    }
    return fallback();
  }

  global.ShareCard = { draw: draw, drawFlop: drawFlop, download: download, ensureFonts: ensureFonts, copy: copy, palette: PALETTE };
})(window);
