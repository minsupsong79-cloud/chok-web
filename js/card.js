/* 촉 Chok — 9:16 인증 카드 (옵션 B: 플랫 단색 타이포 포스터)
 * 순수 Canvas 1080×1920 · 그라데이션/글로우/격자/글래스/박스/이모지 없음 · 외부 이미지 없음(CORS 오염 없음)
 * 적중 카드 = 플랫 칼시 그린(#00A870) / 똥촉 카드 = 플랫 차콜(#121212)
 * 폰트: 로고 Plus Jakarta Sans 700 · 대형 결과 숫자 Anton 400(숫자 폭 고정=tabular) · 영문 라벨 Inter Tight 700 · 한글 Pretendard 700 */
(function (global) {
  'use strict';
  var W = 1080, H = 1920, PX = 80;
  var F_KO = '"Pretendard",-apple-system,BlinkMacSystemFont,sans-serif';
  var F_NUM = '"Inter Tight","Pretendard",-apple-system,BlinkMacSystemFont,sans-serif';
  var F_LOGO = '"Plus Jakarta Sans","Pretendard",-apple-system,BlinkMacSystemFont,sans-serif';
  var F_ANTON = '"Anton","Inter Tight",sans-serif'; // 대형 결과 숫자 전용 (Anton 은 단일 굵기 400)
  var FAMILIES = { ko: F_KO, num: F_NUM, logo: F_LOGO, anton: F_ANTON };
  var CAT_EN = { '스포츠': 'SPORTS', '금융': 'FINANCE', '문화': 'CULTURE', '생활': 'LIFE' };
  var GREEN = '#00A870', INK = '#0D0D0D', CHARCOAL = '#121212', RED = '#E53935', GRAY = '#A3A3A3';

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // kind: 'ko'(기본) | 'num' | 'logo' · ls: 자간(em) — letterSpacing 미지원 브라우저에서는 무시됨
  function font(ctx, size, weight, kind, ls) {
    ctx.font = Math.min(weight || 700, 700) + ' ' + size + 'px ' + FAMILIES[kind || 'ko']; // 굵기 상한 700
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
   * 네트워크가 막혀도 저장이 멈추지 않도록 최대 4초만 기다리고 폴백 폰트로 진행한다. */
  var BASE_TEXT = '돈 말고 촉 남들 다 틀릴 때 나만 맞힘 이번 촉은 제대로 꽂혔다 내 반대로만 갔어도 부자였다 공식 인간지표 반대로 갔다면 소수 다수 의견 적중 오답 베팅 올인 수령 제왕 신의 트렌드왕 장인 역지표의 똥촉 1위 반대로가 스포츠 금융 문화 생활 연승 각성 생존자 개근 0123456789,+−-%';
  function ensureFonts(extraText) {
    var text = BASE_TEXT + ' ' + (extraText || '');
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var jobs = document.fonts.ready.then(function () {
      return Promise.all([
        document.fonts.load('700 44px "Pretendard"', text),
        document.fonts.load('600 34px "Pretendard"', text),
        document.fonts.load('700 40px "Plus Jakarta Sans"', 'Chok'),
        document.fonts.load('700 120px "Inter Tight"', '0123456789+−,-P SPORTSFINANCECULTURELIFE chok.kr'),
        document.fonts.load('400 180px "Anton"', '0123456789+−,-P')   // 대형 결과 숫자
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

  // 상단 바: 좌 = 로고 마크 + 'Chok' 워드마크(흰색) / 우 = 대문자 카테고리 라벨
  function topBar(ctx, bg, catLabel, catColor) {
    var cy = 115;                                      // 상단 여백: 마크 상단 y=75 (첨부 시안 비율)
    drawMark(ctx, PX, cy - 40, 80, '#FFFFFF', bg);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#FFFFFF'; font(ctx, 60, 700, 'logo', -0.02);
    ctx.fillText('Chok', PX + 80 + 20, cy + 20);
    if (catLabel) {
      var sp = 0.14, size = 34;
      font(ctx, size, 700, 'num', sp);
      var w = ctx.measureText(catLabel).width - sp * size;   // 끝 글자 뒤 자간 제외
      ctx.fillStyle = catColor;
      ctx.fillText(catLabel, W - PX - w, cy + 12);
      font(ctx, size, 700, 'num', 0);
    }
  }

  /* ---------- 대형 결과 숫자 (Anton 400, 숫자 폭 고정 = tabular-nums, 자간 -0.01em) ---------- */
  var TRACK = -0.01;
  function numMetrics(ctx, text, size) {
    font(ctx, size, 400, 'anton', 0);                  // 글자별로 직접 배치하므로 ctx 자간은 0
    var dw = 0, d;
    for (d = 0; d <= 9; d++) dw = Math.max(dw, ctx.measureText(String(d)).width);
    var items = [], total = 0, i, ch, w, isD;
    for (i = 0; i < text.length; i++) {
      ch = text.charAt(i); isD = /[0-9]/.test(ch);
      w = isD ? dw : ctx.measureText(ch).width;
      items.push({ ch: ch, w: w, dig: isD, cw: ctx.measureText(ch).width });
      total += w + TRACK * size;
    }
    return { items: items, width: total - TRACK * size };
  }
  function fitNumSize(ctx, text, maxW, maxS) {
    var s = maxS;
    while (s > 96 && numMetrics(ctx, text, s).width > maxW) s -= 4;
    return s;
  }
  // 실제 숫자 글자 높이(Anton 은 키가 커서 측정값 사용, 미지원 시 근사값)
  function digitHeight(ctx, size) {
    font(ctx, size, 400, 'anton', 0);
    var m = ctx.measureText('0');
    return m.actualBoundingBoxAscent > 0 ? m.actualBoundingBoxAscent : size * 0.73;
  }
  // 좌측 x, 기준선 base 에 그림. 반환: 글자 높이(캡 높이 근사)
  function drawBigNum(ctx, text, x, base, size, color) {
    var m = numMetrics(ctx, text, size), cx = x;
    font(ctx, size, 400, 'anton', 0);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
    m.items.forEach(function (it) {
      ctx.fillText(it.ch, cx + (it.dig ? (it.w - it.cw) / 2 : 0), base);   // 숫자는 같은 폭 칸 안에서 가운데 정렬
      cx += it.w + TRACK * size;
    });
    return size * 0.73;
  }
  // 상단 40%(≈y 230~768) 영역의 세로 중앙에 대형 숫자를 배치하고 기준선 y 반환
  // 글자 높이를 고정(CAP_TARGET)해 두 카드의 숫자 크기가 같게 보이도록 크기를 역산하고, 폭이 넘칠 때만 줄인다
  // 숫자 기준선(하단)을 고정 → 아래 흰색 카피와의 간격이 항상 일정(약 100px), 크기가 줄어도 간격 유지
  // v2.3.4: 기준선(base)은 히어로 블록 배치(layoutHero)가 질문 높이에 맞춰 정해서 넘겨 준다
  var CAP_TARGET = 264;
  function bigNumBlock(ctx, text, color, base) {
    var size = 300, cap = digitHeight(ctx, size);
    size = Math.max(96, Math.round(size * CAP_TARGET / cap / 2) * 2);
    size = fitNumSize(ctx, text, W - PX * 2 + 8, size);
    drawBigNum(ctx, text, PX - 4, base, size, color);
    return base;
  }

  // 하단: 이슈 질문과 'chok.kr' 사이에 가는 구분선 1개 + 우측 정렬 'chok.kr' (1줄, '돈 말고 촉' 문구 삭제)
  // v2.3.4: 질문이 상단으로 올라가 푸터는 구분선 + chok.kr 만 남음 → 원래 간격으로 복원
  var RULE_Y = H - 148, FOOT_Y = H - 88;
  function footer(ctx, color, ruleColor) {
    ctx.fillStyle = ruleColor; ctx.fillRect(PX, RULE_Y, W - PX * 2, 2);
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
    font(ctx, 34, 700, 'num', 0); ctx.textAlign = 'right'; ctx.fillText('chok.kr', W - PX, FOOT_Y);
    ctx.textAlign = 'left';
  }
  // 이슈 질문 (v2.3.4: 헤더 바로 아래로 이동) — Pretendard 700, 48px, 줄간격 1.38(66px), 어절 단위(keep-all) 줄바꿈, 최대 3줄
  // 3줄을 넘으면 44px까지 줄이고 그래도 넘치면 말줄임(…). 첫 줄 기준선 y=268(헤더 마크 하단 155 → 글자 윗선까지 약 78px ≈ 모바일 프리뷰 28px)
  // 반환: 질문 블록 아래 끝 y (히어로 배치의 상단 경계로 사용)
  var Q_BASE = 268;
  function questionBlock(ctx, text, color) {
    var clean = stripEmoji(text), size = 48;
    font(ctx, size, 700, 'ko', -0.01);
    while (size > 44 && wrap(ctx, clean, W - PX * 2, 9).length > 3) { size -= 2; font(ctx, size, 700, 'ko', -0.01); }
    var lines = wrap(ctx, clean, W - PX * 2, 3), lh = Math.round(size * 1.38);
    ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    lines.forEach(function (ln, i) { ctx.fillText(ln, PX, Q_BASE + i * lh); });
    return Q_BASE + (lines.length - 1) * lh; // 질문 마지막 줄 기준선 (한글 글자 아랫선과 거의 같음)
  }
  // 히어로 블록(대형 수치 → 결과 카피 → 배지/서브 → 베팅 한 줄)을 '질문 마지막 줄 ~ 구분선' 사이의 수직 중앙에 배치.
  // 폰트가 바뀌거나 로딩 전후로 글자 높이가 달라져도 어긋나지 않도록, 같은 함수를 임시 캔버스에 한 번 먼저 그려
  // 실제로 잉크가 칠해진 첫 줄/마지막 줄을 픽셀로 측정한 뒤 위·아래 여백이 같도록 기준선을 정한다. (프리뷰와 PNG는 같은 코드)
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
    return first < 0 ? null : { top: first - probe, bottom: last - probe }; // 기준선 대비 잉크 상·하단 오프셋
  }
  function layoutHero(ctx, qBase, drawHero) {
    var probe = 900, m = null;
    try { m = measureInk(drawHero, probe); } catch (e) { m = null; }
    if (!m) m = { top: -CAP_TARGET, bottom: 700 };                  // 측정 불가 시 근사값
    var heroH = m.bottom - m.top;
    var free = RULE_Y - qBase - heroH;                              // 질문 아랫선 ~ 구분선 사이에서 히어로를 뺀 남는 높이
    var gap = Math.max(48, free / 2);                               // 위·아래 같은 여백(최소 48px 안전 마진)
    return drawHero(ctx, Math.round(qBase + gap - m.top));
  }
  // 메인 카피 (흰색 Pretendard 700, 최대 2줄) → 마지막 줄 기준선 반환
  function mainCopy(ctx, text, y0) {
    font(ctx, 72, 700, 'ko', -0.03);
    var size = 72;
    while (size > 52 && wrap(ctx, text, W - PX * 2, 9).length > 2) { size -= 4; font(ctx, size, 700, 'ko', -0.03); }
    var lines = wrap(ctx, text, W - PX * 2, 2), lh = Math.round(size * 1.24);
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    lines.forEach(function (ln, i) { ctx.fillText(ln, PX, y0 + i * lh); });
    return y0 + (lines.length - 1) * lh;
  }
  function betLine(d) { return (d.allin ? '올인 ' : '') + fmt(d.amount) + 'P 베팅'; }

  /* ---------- 적중 카드 (신의 촉) : 플랫 그린 포스터 ---------- */
  function draw(canvas, d) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = GREEN; ctx.fillRect(0, 0, W, H);

    // 1) 헤더 → 2) 질문(헤더 바로 아래) → 3) 히어로(질문~구분선 사이 수직 균형) → 4) 푸터(구분선 + chok.kr)
    topBar(ctx, GREEN, CAT_EN[d.category] || '', '#FFFFFF');
    var qBottom = questionBlock(ctx, d.question, INK);

    var minority = d.prob < 50;
    var title = d.badge ? stripEmoji(d.badge.text) : '';
    var sub = (title ? title + ' · ' : '') + (minority ? '소수 ' : '') + d.prob + '% 적중';
    layoutHero(ctx, qBottom, function (c, base) {
      bigNumBlock(c, '+' + fmt(d.net) + 'P', INK, base);
      var y = mainCopy(c, minority ? '남들 다 틀릴 때 나만 맞힘' : '이번 촉은 제대로 꽂혔다', base + 150);

      // 서브 배지: 얇은 블랙 단색 테두리 알약 (이모지 없음)
      var fs = 34;
      font(c, fs, 700, 'ko', -0.01);
      while (fs > 26 && c.measureText(sub).width + 76 > W - PX * 2) { fs -= 2; font(c, fs, 700, 'ko', -0.01); }
      var pw = c.measureText(sub).width + 76, ph = 80, py = y + 64;
      rr(c, PX, py, pw, ph, ph / 2);
      c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(sub, PX + 38, py + ph / 2 + 2);
      c.textBaseline = 'alphabetic';

      // 내 베팅 한 줄 (예: 300P 베팅 · YES 적중)
      font(c, 30, 700, 'ko', -0.01); c.fillStyle = INK;
      c.fillText(betLine(d) + ' · ' + d.side + ' 적중', PX, py + ph + 62);
      return py + ph + 62 + 8; // 히어로 아래 끝(하강부 포함)
    });

    footer(ctx, INK, 'rgba(13,13,13,.4)');
  }

  /* ---------- 똥촉 카드 (인간 지표) : 플랫 차콜 포스터 ---------- */
  function drawFlop(canvas, d) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = CHARCOAL; ctx.fillRect(0, 0, W, H);

    // 1) 헤더 → 2) 질문(헤더 바로 아래) → 3) 히어로(질문~구분선 사이 수직 균형) → 4) 푸터(구분선 + chok.kr)
    topBar(ctx, CHARCOAL, CAT_EN[d.category] || '', RED);
    var qBottom = questionBlock(ctx, d.question, GRAY);

    var title = d.badge && d.badge.line === 'human' ? stripEmoji(d.badge.text) : '공식 인간지표';
    var sub = title + ' · 반대로 갔다면 +' + fmt(d.oppProfit) + 'P';
    layoutHero(ctx, qBottom, function (c, base) {
      bigNumBlock(c, '\u2212' + fmt(d.amount) + 'P', RED, base);
      var y = mainCopy(c, '내 반대로만 갔어도 부자였다', base + 150);

      // 서브 카피: 시그널 레드 (이모지 없음)
      var fs = 44;
      font(c, fs, 700, 'ko', -0.02);
      while (fs > 30 && wrap(c, sub, W - PX * 2, 9).length > 2) { fs -= 2; font(c, fs, 700, 'ko', -0.02); }
      var lines = wrap(c, sub, W - PX * 2, 2), lh = Math.round(fs * 1.35), sy = y + 50 + fs;
      c.fillStyle = RED; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      lines.forEach(function (ln, i) { c.fillText(ln, PX, sy + i * lh); });

      // 내 베팅 한 줄 (예: 올인 1,000P 베팅 · YES → 결과 NO)
      var by = sy + (lines.length - 1) * lh + 66;
      font(c, 30, 700, 'ko', -0.01); c.fillStyle = GRAY;
      c.fillText(betLine(d) + ' · ' + d.side + ' \u2192 결과 ' + d.result, PX, by);
      return by + 8; // 히어로 아래 끝(하강부 포함)
    });

    footer(ctx, GRAY, 'rgba(255,255,255,.2)');
  }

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

  global.ShareCard = { draw: draw, drawFlop: drawFlop, download: download, ensureFonts: ensureFonts };
})(window);
