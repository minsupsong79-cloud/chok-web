/* 촉 CHOK — 브랜드 심볼 (YES 상승 화살표 + NO 하락 화살표가 같은 사선 축 위에서 맞물린 S자 기하학 마크)
 * ChokLogo.svg(size, opts)        → 인라인 SVG 문자열 (투명 배경, 재사용 컴포넌트)
 * ChokLogo.draw(ctx, x, y, size)  → Canvas(PNG 인증 카드)용 동일 도형 렌더링
 * 좌표계: viewBox -2 -2 68 68 (중심 32,32) · 아래 NO 화살표는 위 YES 화살표를 180° 회전한 점대칭
 * 위: #09C285 (접힘 음영 #009B68) / 아래: #E53935 (접힘 음영 #C62828)
 */
(function (global) {
  'use strict';
  var GREEN = '#09C285', GREEN_SH = '#009B68', RED = '#E53935', RED_SH = '#C62828';
  var W = 14;                                           // 리본/축 두께
  // C자로 감싸는 두꺼운 리본 훅 (끝단이 화살표 축 아래로 들어감)
  var HOOK = 'M38 26 L21 9 Q17 5 13 9 L9 13 Q5 17 9 21 L15 27';
  var SHAFT = 'M33 31 L53 11';                           // 화살표 축 (사선 NE)
  var HEAD = [[43, 1], [63, 1], [63, 21]];               // 화살촉
  var SHADE_W = 22;                                      // 축 옆으로 보이는 접힘 음영 폭(축 두께 + 양쪽 4)
  var VB = '-2 -2 68 68', VBS = 68, seq = 0;

  function half(main, shade, maskId) {
    return '<path d="' + HOOK + '" fill="none" stroke="' + main + '" stroke-width="' + W + '" stroke-linejoin="round"/>' +
      '<path d="' + HOOK + '" fill="none" stroke="' + shade + '" stroke-width="' + W + '" stroke-linejoin="round" mask="url(#' + maskId + ')"/>' +
      '<path d="' + SHAFT + '" fill="none" stroke="' + main + '" stroke-width="' + W + '"/>' +
      '<polygon points="' + HEAD.map(function (p) { return p.join(','); }).join(' ') + '" fill="' + main + '" stroke="' + main + '" stroke-width="2" stroke-linejoin="round"/>';
  }

  function svg(size, opts) {
    opts = opts || {};
    var id = 'ckm' + (++seq), s = size || 30;
    var a11y = opts.decorative ? 'aria-hidden="true"' : 'role="img" aria-label="Chok 로고"';
    return '<svg class="chok-logo" xmlns="http://www.w3.org/2000/svg" viewBox="' + VB + '" width="' + s + '" height="' + s + '" ' + a11y + ' focusable="false">' +
      '<defs><mask id="' + id + '" maskUnits="userSpaceOnUse" x="-2" y="-2" width="68" height="68"><path d="' + SHAFT + '" fill="none" stroke="#fff" stroke-width="' + SHADE_W + '"/></mask></defs>' +
      half(GREEN, GREEN_SH, id) +
      '<g transform="rotate(180 32 32)">' + half(RED, RED_SH, id) + '</g></svg>';
  }

  function drawHalf(ctx, x, y, size, main, shade, rotate) {
    var px = Math.max(8, Math.round(size)), k = px / VBS;
    var off = document.createElement('canvas'); off.width = off.height = px;
    var o = off.getContext('2d');
    o.scale(k, k); o.translate(2, 2);
    o.lineJoin = 'round'; o.lineCap = 'butt';
    o.lineWidth = W; o.strokeStyle = main; o.stroke(new Path2D(HOOK));
    o.globalCompositeOperation = 'source-atop';           // SVG mask 와 동일: 리본이 있는 곳에만 음영
    o.lineWidth = SHADE_W; o.strokeStyle = shade; o.stroke(new Path2D(SHAFT));
    o.globalCompositeOperation = 'source-over';
    o.lineWidth = W; o.strokeStyle = main; o.stroke(new Path2D(SHAFT));
    o.beginPath(); HEAD.forEach(function (p, i) { i ? o.lineTo(p[0], p[1]) : o.moveTo(p[0], p[1]); }); o.closePath();
    o.fillStyle = main; o.fill(); o.lineWidth = 2; o.stroke();
    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    if (rotate) ctx.rotate(Math.PI);
    ctx.drawImage(off, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
  function draw(ctx, x, y, size) {
    drawHalf(ctx, x, y, size, GREEN, GREEN_SH, false);
    drawHalf(ctx, x, y, size, RED, RED_SH, true);
  }

  global.ChokLogo = { svg: svg, draw: draw, colors: { green: GREEN, greenShade: GREEN_SH, red: RED, redShade: RED_SH } };
})(window);
