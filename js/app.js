/* 촉 CHOK — UI / 라우팅 / 이벤트 */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var frameEl = $('#frame'), dbBack = $('#dbar-back'), dbBackLabel = $('#dbar-back-label'), dbTitle = $('#dbar-title');
  var detailId = null;
  var viewEl = $('#view'), tabbar = $('#tabbar'), modalRoot = $('#modal-root'), toasts = $('#toasts');
  var timers = [];
  var homeCat = '전체', meTab = 'progress', meBadgeTab = 'cats', onlyNew = false, rankTab = 'god', rankCat = '전체', cmSort = 'likes';
  var showRankHelp = false;
  var betCtx = null, cardCtx = null, cardBusy = false, freshIds = [];
  var meVisible = false, meIO = null, meArmed = false, meRenderAt = 0, autoShown = false;
  var logoMark = $('#logo-mark');
  if (logoMark && window.ChokLogo) logoMark.innerHTML = ChokLogo.svg(30, { decorative: true });

  var NAV_KEY = 'chok:nav', curPage = null, navCtx = loadNav();
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function loadNav() {
    try {
      var c = JSON.parse(sessionStorage.getItem(NAV_KEY) || 'null');
      return c && (c.from === 'home' || c.from === 'me') && typeof c.y === 'number' ? c : null;
    } catch (e) { return null; }
  }
  function saveNav() {
    try { if (navCtx) sessionStorage.setItem(NAV_KEY, JSON.stringify(navCtx)); else sessionStorage.removeItem(NAV_KEY); } catch (e) {}
  }

  var ICONS = {
    sports: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    finance: '<line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    streak3: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    culture: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
    streak5: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    life: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    allin: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
    attend: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>'
  };
  ICONS.zap = ICONS.streak5;
  ICONS.refresh = '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>';
  ICONS.fuel = '<line x1="3" x2="15" y1="22" y2="22"/><line x1="4" x2="14" y1="9" y2="9"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/>';
  ICONS.share = '<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>';
  ICONS.thumb = '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>';
  ICONS.clock = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
  ICONS.chevR = '<path d="m9 18 6-6-6-6"/>';
  ICONS.chevL = '<path d="m15 18-6-6 6-6"/>';
  ICONS.close = '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>';

  var CAT_STYLE = {
    '스포츠': { icon: 'sports', bg: '#DBEAFE', fg: '#1D4ED8' },
    '금융': { icon: 'finance', bg: '#ECFDF5', fg: '#059669' },
    '문화': { icon: 'culture', bg: '#F3E8FF', fg: '#7C3AED' },
    '생활': { icon: 'life', bg: '#FEF3C7', fg: '#D97706' }
  };

  function ic(name, px) {
    return '<svg viewBox="0 0 24 24" width="' + px + '" height="' + px + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }
  function icon(name) {
  return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}
  var GEAR = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h0A1.7 1.7 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56h0a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v0A1.7 1.7 0 0 0 20.91 10H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1.03z"/></svg>';
  var pendingAnim = null;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function offShort(label) { return label == null ? '' : String(label).replace(/해외\s*배당/g, '글로벌 예측'); }
  function hasOfficial(it) { return !!it.officialLabel && typeof it.officialProb === 'number'; }
  function clearTimers() { timers.forEach(clearInterval); timers = []; }
  var N = Store.fmtNum;
  function sg(n) { return (n > 0 ? '+' : (n < 0 ? '−' : '')) + N(Math.abs(n)) + 'P'; }
  function betLabel(v) { return (v.allin ? '전액 참여 ' : '') + N(v.amount) + 'P'; }
  function posText(c) { return c.side + ' · ' + (c.allin ? '전액 참여' : N(c.amount) + 'P'); }

  function toast(title, sub, kind, ms, onClick) {
    var t = document.createElement('div');
    t.className = 'toast ' + (kind || '') + (onClick ? ' act' : '');
    t.innerHTML = '<b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '');
    if (onClick) {
      t.setAttribute('role', 'button'); t.tabIndex = 0;
      t.addEventListener('click', function () { t.remove(); onClick(); });
      t.addEventListener('keydown', function (e) { if (e.key === 'Enter') { t.remove(); onClick(); } });
    }
    toasts.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 260); }, ms || 3200);
  }

  /* 로고 시스템 */
  var USE_REAL_LOGOS = true;
  var FAV = function (domain) { return '[https://www.google.com/s2/favicons?domain=](https://www.google.com/s2/favicons?domain=)' + domain + '&sz=128'; };
  var BRAND_LOGOS = [
    { key: 'nba', re: /\bnba\b/i, url: '[https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500/nba.png&w=100&h=100](https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500/nba.png&w=100&h=100)', scale: 1.2 },
    { key: 'mlb', re: /\bmlb\b|메이저리그/i, url: '[https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500/mlb.png&w=100&h=100](https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500/mlb.png&w=100&h=100)', scale: 1.15 },
    { key: 'ufc', re: /\bufc\b/i, url: '[https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500/ufc.png&w=100&h=100](https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500/ufc.png&w=100&h=100)', scale: 1.1 },
    { key: 'kbl', re: /\bkbl\b|프로농구/i, url: FAV('kbl.or.kr') },
    { key: 'epl', re: /\bepl\b|프리미어리그/i, url: FAV('premierleague.com'), scale: 1.35 },
    { key: 'netflix', re: /넷플릭스|\bnetflix\b/i, url: '[https://cdn.simpleicons.org/netflix/E50914](https://cdn.simpleicons.org/netflix/E50914)' },
    { key: 'melon', re: /멜론|\bmelon\b/i, url: FAV('melon.com') },
    { key: 'btc', re: /비트코인|\bbtc\b/i, url: '[https://cdn.simpleicons.org/bitcoin/F7931A](https://cdn.simpleicons.org/bitcoin/F7931A)' },
    { key: 'nvidia', re: /엔비디아|\bnvidia\b/i, url: '[https://cdn.simpleicons.org/nvidia/76B900](https://cdn.simpleicons.org/nvidia/76B900)' }
  ];
  var LEAGUE_BADGES = [
    { re: /\bnba\b/i, text: 'NBA', bg: '#1D428A', fg: '#FFFFFF' },
    { re: /\bepl\b|프리미어리그/i, text: 'EPL', bg: '#37003C', fg: '#FFFFFF' },
    { re: /비트코인|\bbtc\b/i, text: 'BTC', bg: '#F7931A', fg: '#FFFFFF' },
    { re: /환율|원달러|\busd\b/i, text: 'USD', bg: '#047857', fg: '#FFFFFF' }
  ];
  var TOPIC_ICONS = {
    fuel: { bg: '#FEF3C7', fg: '#B45309', svg: ICONS.fuel },
    sports: { bg: '#DBEAFE', fg: '#1D4ED8', svg: ICONS.sports },
    drama: { bg: '#F3E8FF', fg: '#7C3AED', svg: ICONS.culture },
    chart: { bg: '#ECFDF5', fg: '#059669', svg: ICONS.finance },
    trend: { bg: '#F1F5F9', fg: '#475569', svg: ICONS.life }
  };
  function resolveBrandLogo(it) {
    var text = (it.question || '') + ' ' + (it.logoText || '');
    for (var i = 0; i < BRAND_LOGOS.length; i++) if (BRAND_LOGOS[i].re.test(text)) return BRAND_LOGOS[i];
    return null;
  }
  function resolveBadge(it) {
    var text = (it.question || '') + ' ' + (it.logoText || '');
    var cat = String(it.category || '').trim();
    for (var i = 0; i < LEAGUE_BADGES.length; i++) if (LEAGUE_BADGES[i].re.test(text)) return { type: 'badge', text: LEAGUE_BADGES[i].text, bg: LEAGUE_BADGES[i].bg, fg: LEAGUE_BADGES[i].fg };
    var k = cat === '스포츠' ? 'sports' : (cat === '금융' ? 'chart' : (cat === '문화' ? 'drama' : 'trend'));
    var icObj = TOPIC_ICONS[k];
    return { type: 'icon', bg: icObj.bg, fg: icObj.fg, svg: icObj.svg };
  }
  function logoHtml(it, size) {
    if (it.logoIcon) return '<span class="lg lg-' + size + ' ico" style="background:' + esc(it.logoTint || '#F3F4F6') + '" aria-hidden="true">' + ic(it.logoIcon, size - 20) + '</span>';
    var brand = USE_REAL_LOGOS ? resolveBrandLogo(it) : null;
    var imgUrl = it.logoUrl || (brand ? brand.url : '');
    var imgScale = it.logoScale || (brand && brand.scale) || 1;
    var hasImg = !!imgUrl, b = resolveBadge(it), fbHtml;
    if (b.type === 'badge') {
      var szCls = (/[가-힣]/.test(b.text) || b.text.length >= 4) ? 'lg-t4' : (b.text.length === 3 ? 'lg-t3' : 'lg-t2');
      fbHtml = '<span class="lg-fb lg-badge ' + szCls + '" style="background:' + esc(b.bg) + ';color:' + esc(b.fg) + '">' + esc(b.text) + '</span>';
    } else {
      var px = Math.round(size * 0.54);
      fbHtml = '<span class="lg-fb lg-svg" style="background:' + esc(b.bg) + ';color:' + esc(b.fg) + '"><svg viewBox="0 0 24 24" width="' + px + '" height="' + px + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b.svg + '</svg></span>';
    }
    var scaleStyle = imgScale !== 1 ? ' style="--lg-scale:' + imgScale + '"' : '';
    return '<span class="lg lg-' + size + (hasImg ? '' : ' fb') + '" aria-hidden="true">' +
      (hasImg ? '<img src="' + esc(imgUrl) + '" alt=""' + scaleStyle + ' decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb\')">' : '') +
      fbHtml + '</span>';
  }

  function cvBtn(it, side) {
    var pr = Store.sideProb(it, side), pt = Store.pointsFor(it, side);
    return '<button type="button" class="cv-btn ' + side.toLowerCase() + '" data-action="bet" data-id="' + it.id + '" data-side="' + side + '" aria-label="' + side + ' ' + pr + '%, 100포인트를 걸고 적중하면 ' + pt + '포인트 수령">' +
      '<span class="a font-num">' + side + ' <b>' + pr + '%</b></span><span class="b font-num">100P→' + pt + 'P</span></button>';
  }
  function titleBadge(t) { return t ? '<span class="ti-badge ' + t.line + '">' + esc(t.text) + '</span>' : ''; }
  function issueCard(it) {
    var p = Store.probInt(it), v = Store.myVote(it.id), settled = it.status === 'settled';
    var remain = settled ? '정산 완료' : Store.fmtRemain(it.closesAt - Date.now());
    var urgent = !settled && it.closesAt - Date.now() < 6 * 3600e3;
    var top = '<div class="issue-top"><span class="l"><span class="cat">' + it.category + '</span></span>' +
      '<span class="r">참여 ' + N(Store.participants(it)) + '명 · <span class="' + (urgent ? 'urgent' : '') + '">' + remain + '</span></span></div>';
    var href = '#/issue/' + it.id;
    var qMain = '<h3 class="q-title">' + esc(it.question) + '</h3>';
    var offMeta = hasOfficial(it) ? '<div class="off-meta"><span class="ol">공식 예상</span><i aria-hidden="true">·</i><span class="on">' + esc(offShort(it.officialLabel)) + ' <b class="font-num">YES ' + it.officialProb + '%</b></span></div>' : '';
    if (!v && !settled) {
      return '<article class="card issue fresh"><a class="i-link" href="' + href + '">' + top +
        '<div class="q-row">' + logoHtml(it, 40) + '<div class="q-main">' + qMain + '</div></div>' + offMeta + '</a>' +
        '<div class="cv-btns">' + cvBtn(it, 'YES') + cvBtn(it, 'NO') + '</div></article>';
    }
    var left, right;
    if (v) {
      left = '✓ 내 촉 · <b class="pk-' + v.side + '">' + v.side + ' ' + betLabel(v) + '</b>';
      right = !settled ? '적중 시 ' + N(v.payout) + 'P' : (v.correct ? '적중 ' + sg(v.net) : '오답 ' + sg(-v.amount));
    } else {
      left = '정산 결과: <b class="pk-' + it.result + '">' + it.result + '</b>';
      right = '참여하지 않았어요';
    }
    return '<a class="card issue taken" href="' + href + '">' + top +
      '<div class="q-row">' + logoHtml(it, 40) + '<div class="q-main">' + qMain + '</div></div>' +
      '<div class="bar2" style="grid-template-columns:' + p + 'fr ' + (100 - p) + 'fr"><i class="y"></i><i class="n"></i></div>' +
      '<div class="bar-lbl"><span class="y">YES ' + p + '%</span><span class="n">NO ' + (100 - p) + '%</span></div>' + offMeta +
      '<div class="sum"><span>' + left + '</span><span class="sum-r font-num">' + right + '</span></div></a>';
  }

  function walletBar() {
    var w = Store.wallet(), ai = Store.attendInfo(), ri = Store.myRankInfo('전체'), rep = Store.repBadge();
    var mid = rep ? '<a class="wb-rep" href="#/me">' + esc(rep.text) + '</a>' : '<a class="wb-rep" href="#/rank">이번 주 <b>' + ri.rank + '위</b></a>';
    var att = ai.checked
      ? '<button type="button" class="wb-att done" data-action="attend-open">' + ic('check', 12) + '출석 완료</button>'
      : '<button type="button" class="wb-att" data-action="attend-open">출석 +' + ai.nextReward + 'P</button>';
    return '<div class="statusbar wallet"><a class="wb-pts" href="#/me"><i class="wb-coin" aria-hidden="true">P</i><b class="font-num">' + N(w.avail) + 'P</b></a><span class="sep">·</span>' + mid + att + '</div>';
  }
  function reliefBanner() {
    return Store.reliefInfo().available ? '<button type="button" class="relief" data-action="relief"><span>촉이 바닥났네요! 재기 지원금 <b class="font-num">+' + Store.RELIEF_AMOUNT + 'P</b> 받기</span><i aria-hidden="true">›</i></button>' : '';
  }
  function resultBanner() {
    var r = Store.latestResult();
    if (!r || r.closed) return '';
    var it = Store.issue(r.id), v = Store.myVote(r.id);
    if (!it || !v) return '';
    var win = !!v.correct;
    return '<div class="rbn ' + (win ? 'win' : 'lose') + '"><i class="rbn-dot"></i><span class="rbn-t">정산 완료 · ' + esc(it.question) + '</span>' +
      '<b class="rbn-res font-num">' + (win ? '적중 ' + sg(v.net) : '실패 ' + sg(-v.amount)) + '</b>' +
      '<button type="button" class="rbn-open" data-action="banner-open" data-id="' + it.id + '">카드 보기</button>' +
      '<button type="button" class="rbn-x" data-action="banner-close" data-id="' + it.id + '" aria-label="닫기">' + ic('close', 14) + '</button></div>';
  }
  function renderHome() {
    var list = Store.issues().filter(function (i) { return !i.archived && (homeCat === '전체' || i.category === homeCat) && (!onlyNew || !Store.myVote(i.id)); });
    var openAll = list.filter(function (i) { return i.status === 'open'; });
    var open = openAll.filter(function (i) { return !Store.myVote(i.id); }).concat(openAll.filter(function (i) { return Store.myVote(i.id); }));
    var done = list.filter(function (i) { return i.status !== 'open'; });
    var chips = ['전체'].concat(Store.CATEGORIES).map(function (c) {
      return '<button type="button" class="chip' + (c === homeCat ? ' on' : '') + '" data-action="cat" data-cat="' + c + '" aria-pressed="' + (c === homeCat) + '">' + c + '</button>';
    }).join('');
    viewEl.className = 'view';
    viewEl.innerHTML = walletBar() + resultBanner() + reliefBanner() +
      '<div class="filters"><div class="chips" id="chips">' + chips + '</div>' +
      '<button type="button" class="tgl' + (onlyNew ? ' on' : '') + '" role="switch" aria-checked="' + onlyNew + '" data-action="onlynew"><span class="tgl-pill"><i></i>미참여만</span></button></div>' +
      (open.length ? open.map(issueCard).join('') : '<div class="empty"><b>진행 중인 이슈가 없어요</b></div>') +
      (done.length ? '<div class="sec-title">정산 완료<small>' + done.length + '건</small></div>' + done.map(issueCard).join('') : '');
  }

  /* 상세 */
  function hasBatchim(word) {
    var s = String(word).replace(/[\s.,!?)\]'"]+$/, ''), ch = s.charAt(s.length - 1), c = ch.charCodeAt(0);
    if (!ch) return false;
    if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 !== 0;
    return /[0-9]/.test(ch) ? '013678'.indexOf(ch) >= 0 : /[A-Za-z]/.test(ch) && 'lmnrLMNR'.indexOf(ch) >= 0;
  }
  function josa(word, a, b) { return hasBatchim(word) ? a : b; }
  function hmRow(it) {
    if (!it.hm) return '';
    return '<div class="sc-row hm"><span class="sc-l">' + ic('zap', 15) + '<span>인간 지표 TOP 10</span></span>' +
      '<span class="sc-r"><b class="sc-v font-num">' + it.hm.side + ' ' + it.hm.pct + '%</b><span class="sc-hint">반대로 가면 꿀?</span></span></div>';
  }
  function pad(n) { return ('0' + n).slice(-2); }
  function fmtDeadline(t) {
    var d = new Date(t), w = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return (d.getMonth() + 1) + '.' + d.getDate() + '(' + w + ') ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function statusCard(it, anim) {
    var p = Store.probInt(it), n = 100 - p, hasOff = hasOfficial(it), bc = anim ? ' bump' : '';
    var o = hasOff ? Math.round(it.officialProb) : 0, name = hasOff ? offShort(it.officialLabel) : '';
    var pin = hasOff ? '<i class="sc-pin" style="left:' + o + '%" aria-hidden="true"></i>' : '';
    var rows = '';
    if (hasOff) {
      var diff = p - o, ad = Math.abs(diff);
      var tag = ad === 0 ? '유저 촉과 일치' : '촉 유저 ' + (diff > 0 ? '+' : '−') + ad + '%p ' + (diff > 0 ? '우세' : '열세');
      rows += '<div class="sc-row off"><span class="sc-l"><i class="sc-pin-ic"></i><span class="sc-nm">' + esc(name) + '</span></span>' +
        '<span class="sc-r"><b class="sc-v font-num">YES ' + o + '%</b><span class="sc-tag font-num">' + tag + '</span></span></div>';
    }
    rows += hmRow(it);
    return '<section class="card status-card"><div class="sc-top">현재 참여 현황 · 총 <b class="font-num">' + N(Store.participants(it)) + '명</b> 참여</div>' +
      '<div class="sc-nums font-num"><span class="sc-y' + bc + '" id="d-prob">YES ' + p + '%</span><span class="sc-n' + bc + '">NO ' + n + '%</span></div>' +
      '<div class="sc-barwrap">' + pin + '<div class="sc-bar" style="grid-template-columns:' + p + 'fr ' + n + 'fr"><i class="y"></i><i class="n"></i></div></div>' +
      (rows ? '<div class="sc-rows">' + rows + '</div>' : '') + '</section>';
  }
  function commentsHtml(it) {
    var v = Store.myVote(it.id), find = Store.titleFinder();
    var form = v
      ? '<form class="cm-form" data-form="comment" data-id="' + it.id + '"><input name="text" maxlength="60" placeholder="한 줄 근거를 남겨보세요 (60자)" autocomplete="off"><button type="submit">등록</button></form>' +
        '<div class="cm-as">내 포지션 <span class="pos-badge ' + v.side + '">' + esc(posText(v)) + '</span>' + josa(posText(v), '이', '가') + ' 댓글에 함께 표시돼요</div>'
      : '<div class="cm-lock">예측을 완료하면 한 줄 근거를 남길 수 있어요</div>';
    var sorted = (it.comments || []).slice().sort(function (a, b) {
      return cmSort === 'recent' ? (b.t || 0) - (a.t || 0) : ((b.likes || 0) - (a.likes || 0)) || ((b.t || 0) - (a.t || 0));
    });
    var items = sorted.map(function (c) {
      var likes = c.likes || 0, liked = !!c.liked;
      return '<li class="cm-item"><div class="cm-meta"><b>' + esc(c.nick) + '</b>' + (c.me ? '<span class="cm-me">나</span>' : '') +
        '<span class="pos-badge ' + c.side + '">' + esc(posText(c)) + '</span>' + titleBadge(find(c.nick, it.category)) + '<span class="t">' + Store.fmtAgo(c.t) + '</span></div>' +
        '<div class="cm-txt">' + esc(c.text) + '</div>' +
        '<div class="cm-foot"><button type="button" class="like-btn font-num' + (liked ? ' liked' : '') + '" data-action="cm-like" data-issue="' + it.id + '" data-id="' + c.id + '" aria-pressed="' + liked + '">' + ic('thumb', 13) + '<span>' + likes + '</span></button></div></li>';
    }).join('');
    return '<div class="cm-head"><h2 class="cm-title">한 줄 근거<small>' + it.comments.length + '개</small></h2>' +
      '<div class="cm-sort"><button type="button" class="' + (cmSort === 'likes' ? 'on' : '') + '" data-action="cm-sort" data-sort="likes">좋아요순</button>' +
      '<button type="button" class="' + (cmSort === 'recent' ? 'on' : '') + '" data-action="cm-sort" data-sort="recent">최신순</button></div></div>' +
      '<div class="cm-body">' + form + (items ? '<ul>' + items + '</ul>' : '<div class="empty">아직 근거가 없어요</div>') + '</div>';
  }
  function voteBarHtml(it) {
    var v = Store.myVote(it.id), m = Store.me(), w = Store.wallet();
    if (it.status === 'settled' && v) {
      var win = !!v.correct;
      return '<div class="votebar"><div class="vote-hint font-num">정산 완료 · ' + it.result + ' 확정 · ' + (win ? '적중 ' + sg(v.net) : '실패 ' + sg(-v.amount)) + '</div>' +
        '<button type="button" class="share-cta ' + (win ? 'win' : 'lose') + '" data-action="' + (win ? 'card' : 'flop') + '" data-id="' + it.id + '">' + ic('share', 18) + (win ? '내 적중 카드 공유하기' : '내 똥촉 카드 공유하기') + '</button></div>';
    }
    if (v) return '<div class="votebar"><div class="vote-done"><div class="vd-ic ' + v.side + '">✓</div><div class="vd-t"><b>내 촉 · ' + v.side + ' ' + betLabel(v) + '</b><span>적중 시 ' + N(v.payout) + 'P 수령</span></div><div class="vd-r">' + (m.streak + 1) + '연승 도전</div></div></div>';
    if (Store.isClosed(it)) return '<div class="votebar"><div class="vote-done"><div class="vd-ic" style="background:#C4C7CE">' + ic('clock', 22) + '</div><div class="vd-t"><b>투표 마감</b><span>정산 대기 중</span></div></div></div>';
    return '<div class="votebar"><div class="vote-hint">가용 <b class="font-num">' + N(w.avail) + 'P</b> · 적중 시 <b>' + (m.streak + 1) + '연속 적중</b></div>' +
      '<div class="vote-btns"><button class="vbtn yes" data-action="bet" data-id="' + it.id + '" data-side="YES"><span class="vl">YES <b>' + Store.sideProb(it, 'YES') + '%</b></span><span class="vp">100P→' + Store.pointsFor(it, 'YES') + 'P</span></button>' +
      '<button class="vbtn no" data-action="bet" data-id="' + it.id + '" data-side="NO"><span class="vl">NO <b>' + Store.sideProb(it, 'NO') + '%</b></span><span class="vp">100P→' + Store.pointsFor(it, 'NO') + 'P</span></button></div></div>';
  }
  function setDetailBar(fromMe, question) {
    dbBack.setAttribute('href', fromMe ? '#/me' : '#/home');
    dbBackLabel.textContent = fromMe ? '내 촉' : '홈';
    dbTitle.textContent = question || '';
    dbTitle.classList.remove('show');
  }
  function updateDetailTitle() {
    if (curPage !== 'issue') return;
    var q = $('.d-q');
    dbTitle.classList.toggle('show', !!q && q.getBoundingClientRect().bottom < 58);
  }
  window.addEventListener('scroll', updateDetailTitle, { passive: true });

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    return new Promise(function (resolve) {
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { resolve(true); }, function () { resolve(legacyCopy(text)); });
      else resolve(legacyCopy(text));
    });
  }
  function shareIssue() {
    if (!detailId) return;
    var it = Store.issue(detailId), url = location.href.split('#')[0] + '#/issue/' + detailId, p = it ? Store.probInt(it) : 50;
    var payload = it ? '[촉] "' + it.question + '"\n지금 YES ' + p + '% · NO ' + (100 - p) + '% 갈림길. 네 촉은 버틸 수 있어?\n' + url : url;
    copyText(payload).then(function (ok) { toast(ok ? '도발 문구와 링크가 복사됐어요' : '링크 복사에 실패했어요', '', ok ? 'dark' : 'error', 2200); });
  }
  function renderDetail(id) {
    var it = Store.issue(id); detailId = id;
    if (!it) { viewEl.className = 'view detail'; viewEl.innerHTML = '<div class="empty"><b>이슈를 찾을 수 없어요</b></div>'; return; }
    var anim = pendingAnim && pendingAnim.id === id ? pendingAnim : null; pendingAnim = null;
    viewEl.className = 'view detail';
    setDetailBar(navCtx && navCtx.from === 'me', it.question);
    viewEl.innerHTML = '<div class="d-top"><div class="d-meta"><span class="cat">' + it.category + '</span>' +
      (it.status === 'settled' ? '<span class="dot">·</span><span class="done-chip">정산 완료 · ' + it.result + '</span>' : '<span class="dot">·</span><span>' + Store.fmtRemain(it.closesAt - Date.now()) + '</span><span class="dot">·</span><span class="font-num">' + fmtDeadline(it.closesAt) + ' 마감</span>') +
      '</div><div class="d-head">' + logoHtml(it, 44) + '<h1 class="d-q">' + esc(it.question) + '</h1></div></div>' +
      statusCard(it, anim) + '<p class="d-note">정산 기준 · ' + esc(it.criteria) + '</p>' +
      '<div id="comments" class="cm-wrap">' + commentsHtml(it) + '</div><div id="votebar-slot">' + voteBarHtml(it) + '</div>';
  }

  /* 랭킹 */
  function fmtTimer(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    return Math.floor(s / 86400) + '일 ' + pad(Math.floor((s % 86400) / 3600)) + ':' + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
  }
  function rankSeg() {
    return '<div class="seg rk-seg" role="tablist"><button type="button" role="tab" class="' + (rankTab === 'god' ? 'on' : '') + '" data-action="rktab" data-tab="god">신의 촉 (고수)</button>' +
      '<button type="button" role="tab" class="flop ' + (rankTab === 'flop' ? 'on' : '') + '" data-action="rktab" data-tab="flop">' + ic('zap', 14) + '인간 지표 (똥촉)</button></div>';
  }
  function rankChips() {
    return '<div class="rk-chips">' + ['전체'].concat(Store.CATEGORIES).map(function (c) {
      return '<button type="button" class="chip rkc' + (rankTab === 'flop' ? ' vio' : '') + (c === rankCat ? ' on' : '') + '" data-action="rkcat" data-cat="' + c + '">' + c + '</button>';
    }).join('') + '</div>';
  }
  function champHtml() {
    var god = rankTab === 'god', names = god ? Store.GOD_TITLE : Store.HUMAN_TITLE;
    if (rankCat === '전체') {
      return '<div class="champs">' + Store.CATEGORIES.map(function (c) {
        var h = Store.titleHolder(god ? 'god' : 'human', c), st = CAT_STYLE[c];
        return '<button type="button" class="champ" data-action="rkcat" data-cat="' + c + '">' +
          '<span class="champ-ic" style="background:' + st.bg + ';color:' + st.fg + '">' + ic(st.icon, 19) + '</span>' +
          '<span class="champ-tx"><small>' + names[c] + '</small><b>' + (h ? esc(h.nick) : '공석') + '</b></span></button>';
      }).join('') + '</div>';
    }
    var hh = Store.titleHolder(god ? 'god' : 'human', rankCat), st = CAT_STYLE[rankCat];
    var sub = !hh ? '' : (god ? '순수익 ' + sg(hh.net) + ' · 적중률 ' + Math.round(hh.hit / hh.n * 100) + '%' : '반대 적중률 ' + hh.rev + '% · ' + hh.n + '회 중 ' + (hh.n - hh.hit) + '회 빗나감');
    return '<div class="champ-hero"><span class="champ-ic" style="background:' + st.bg + ';color:' + st.fg + '">' + ic(st.icon, 21) + '</span>' +
      '<div class="champ-tx"><small>' + names[rankCat] + ' · 현재 1위</small><b>' + (hh ? esc(hh.nick) : '공석') + '</b><span class="font-num">' + sub + '</span></div></div>';
  }
  function godRows() {
    var all = Store.godRanking(rankCat), top = all.slice(0, 20), meRow = all.filter(function (r) { return r.me; })[0];
    if (meRow && meRow.rank > 20) top.push(meRow);
    return top.map(function (r, i) {
      return '<li class="rk-row' + (r.rank <= 3 ? ' t' + r.rank : '') + (r.me ? ' me' : '') + (i === 20 ? ' gap' : '') + '">' +
        '<div class="rk-no num">' + r.rank + '</div><div class="rk-nick"><span class="nm">' + esc(r.nick) + (r.me ? '<em class="me-tag">나</em>' : '') + '</span>' + titleBadge(r.title) + '</div>' +
        '<div class="rk-hit font-num">' + (r.n ? '적중 ' + Math.round(r.hit / r.n * 100) + '%' : '–') + '</div>' +
        '<div class="rk-pts num' + (r.net < 0 ? ' neg' : '') + '">' + sg(r.net) + '</div></li>';
    }).join('');
  }
  function flopRows() {
    var rows = Store.humanRanking(rankCat);
    if (!rows.length) return '<div class="empty"><b>아직 인간 지표가 없어요</b></div>';
    return '<ul class="fl-list">' + rows.slice(0, 20).map(function (r) {
      return '<li class="fl-row' + (r.rank <= 3 ? ' t' + r.rank : '') + '"><div class="fl-no num">' + r.rank + '</div>' +
        '<div class="fl-main"><b>' + esc(r.nick) + (r.me ? '<em class="me-tag">나</em>' : '') + '</b>' + titleBadge(r.title) + '<span>' + r.n + '회 중 ' + (r.n - r.hit) + '회 빗나감</span></div>' +
        '<div class="fl-rev"><small>반대 적중</small><b class="num">' + r.rev + '%</b></div></li>';
    }).join('') + '</ul>';
  }
  function renderRank() {
    var ri = Store.myRankInfo(rankCat), end = Store.weeklyDeadline(), god = rankTab === 'god';
    var cnt = god ? Store.godRanking(rankCat).length : Store.humanRanking(rankCat).length;
    viewEl.className = god ? 'view has-bar' : 'view';
    viewEl.innerHTML =
      '<section class="rank-banner"><div class="rb-top"><span class="rb-eye"><i class="rb-dot"></i>이번 주 승부 마감까지</span>' +
      '<button type="button" class="rb-help-btn" data-action="rk-help" aria-label="집계 기준">?</button></div>' +
      '<div class="rb-timer num" id="rk-timer">' + fmtTimer(end - Date.now()) + '</div>' +
      '<div class="rb-prize"><span><b>1위</b> 영화 예매권 2매</span><span>·</span><span><b>2~3위</b> 커피 쿠폰</span></div>' +
      (showRankHelp ? '<div class="rb-rule">매주 일요일 밤 23:59 마감 · 월요일 0시 초기화 · 순위는 예측 순수익 기준(출석·구제금 제외)</div>' : '') + '</section>' +
      '<div class="sec-title">주간 랭킹<small>' + cnt + '명</small></div>' + rankSeg() + rankChips() + champHtml() +
      (god ? '<ul class="rk-list">' + godRows() + '</ul>' : '<div class="fl-note">' + ic('zap', 15) + '<span>적중률이 낮을수록 빛나는 명예의 전당 · 반대로 가면 꿀</span></div>' + flopRows()) +
      (!god ? '' : '<div class="myrankbar"><div class="mr-rank num">' + ri.rank + '<small>위</small></div>' +
      '<div class="mr-mid"><b>내 순수익 ' + sg(ri.net) + '</b><br>' + (ri.rank === 1 ? '현재 1위' : esc(ri.aboveNick) + ' 님이 바로 위') + '</div>' +
      '<div class="mr-gap">' + (ri.rank === 1 ? '<b>1위</b>' : '앞지르기까지<b>+' + N(ri.gap) + 'P</b>') + '</div></div>');
    var tEl = $('#rk-timer');
    timers.push(setInterval(function () { if (tEl && tEl.isConnected) tEl.textContent = fmtTimer(end - Date.now()); }, 1000));
  }

  /* 내 촉 */
  function predCard(it, v) {
    var settled = it.status === 'settled', win = settled && !!v.correct, wrong = settled && !v.correct;
    var act = settled ? (win ? 'card' : 'flop') : 'goto';
    var res = !settled ? '<span class="res wait">대기</span>' : (win ? '<span class="res win">적중</span>' : '<span class="res lose">오답</span>');
    var pts = !settled ? '<span class="pts num">' + N(v.payout) + 'P 예상</span>' : (win ? '<span class="pts num win">' + sg(v.net) + '</span>' : '<span class="pts num lose">' + sg(-v.amount) + '</span>');
    return '<article class="card pred pc' + (wrong ? ' flop' : '') + '" data-action="' + act + '" data-id="' + it.id + '">' +
      '<div class="pred-top"><span class="badge c-' + it.category + '">' + it.category + '</span><span>' + Store.fmtAgo(v.t) + '</span></div>' +
      '<div class="pred-q">' + esc(it.question) + '</div>' +
      '<div class="pred-bot"><span><span class="mine-chip font-num ' + v.side + '">' + v.side + ' · ' + N(v.amount) + 'P</span> ' + res + '</span>' + pts + '</div>' +
      (settled ? '<div class="pc-foot"><span class="share-hint' + (wrong ? ' flop' : '') + '">' + (win ? '적중 인증 카드' : '반대 적중 ' + Store.reverseRate(v) + '%') + '</span>' +
      '<button type="button" class="pc-share' + (wrong ? ' flop' : '') + '" data-action="' + act + '" data-id="' + it.id + '">' + ic('share', 13) + '인증 카드</button></div>' : '') + '</article>';
  }
  function renderMe() {
    var m = Store.me(), w = Store.wallet(), hr = Store.hitRate(), total = m.vsWins + m.vsLosses;
    var wpct = total ? Math.round(m.vsWins / total * 100) : 50;
    var verdict = m.vsWins > m.vsLosses ? '내 촉 우세' : (m.vsWins < m.vsLosses ? '공식 예상 우세' : '접전');
    var mine = Store.issues().filter(function (i) { return Store.myVote(i.id); });
    var prog = mine.filter(function (i) { return i.status !== 'settled'; });
    var done = mine.filter(function (i) { return i.status === 'settled'; }).sort(function (a, b) { return Store.myVote(b.id).t - Store.myVote(a.id).t; });
    var shown = meTab === 'progress' ? prog : done;
    var unseenN = Store.unseenResults().length;

    var cats = Store.catSummary(), ach = Store.achievements();
    var catRows = '<ul>' + cats.map(function (c) {
      var st = c.god || c.human ? '타이틀 보유' : (c.n < Store.TITLE_MIN ? '타이틀까지 ' + (Store.TITLE_MIN - c.n) + '회' : '순위 도전 중');
      return '<li class="cat-row"><span class="badge c-' + c.cat + '">' + c.cat + '</span><div class="cat-row-mid"><b>정산 ' + c.n + '회 · 적중 ' + c.hit + '/' + c.n + '</b><small>' + st + '</small></div>' +
        '<span class="cat-row-pts num ' + (c.net > 0 ? 'pos' : (c.net < 0 ? 'neg' : '')) + '">' + sg(c.net) + '</span></li>';
    }).join('') + '</ul>';
    var achGrid = '<div class="ach-grid">' + ach.map(function (b) {
      return '<div class="ach-item' + (b.got ? ' got' : '') + '"><div class="ach-ic">' + icon(b.key) + '</div><b>' + b.name + '</b><small class="num">' + b.cur + '/' + b.need + '</small></div>';
    }).join('') + '</div>';

    viewEl.className = 'view';
    viewEl.innerHTML =
      (unseenN > 0 ? '<button type="button" class="me-hint" data-action="me-hint"><i class="alert-dot"></i><span class="mh-t">미확인 정산 <b>' + unseenN + '</b>건</span><span class="mh-go">바로 보기' + ic('chevR', 14) + '</span></button>' : '') +
      '<section class="card"><div class="pf-top"><div class="pf-av">' + esc(m.nick.charAt(0)) + '</div><div><div class="pf-name">' + esc(m.nick) + '</div><div class="pf-sub">누적 ' + m.settledCount + '건 정산</div></div></div>' +
      '<div class="pf-hero"><small>가용 포인트</small><div class="big-pts num">' + N(w.avail) + 'P</div></div>' +
      '<div class="pf-stats"><div class="pf-stat"><small>예측 중</small><b class="num">' + N(w.locked) + 'P</b></div><div class="pf-stat"><small>순수익</small><b class="num pos">' + sg(w.net) + '</b></div>' +
      '<div class="pf-stat"><small>적중률</small><b class="num">' + hr + '%</b></div><div class="pf-stat"><small>연승</small><b class="num hot">' + m.streak + '연승</b></div></div></section>' +
      '<div class="sec-title">내 예측 기록</div>' +
      '<div class="seg" role="tablist"><button type="button" role="tab" class="' + (meTab === 'progress' ? 'on' : '') + '" data-action="metab" data-tab="progress">진행 중 <span class="seg-cnt num">' + prog.length + '</span></button>' +
      '<button type="button" role="tab" class="' + (meTab === 'done' ? 'on' : '') + '" data-action="metab" data-tab="done">정산 완료 <span class="seg-cnt num">' + done.length + '</span></button></div>' +
      '<div id="me-list">' + (shown.length ? shown.map(function (i) { return predCard(i, Store.myVote(i.id)); }).join('') : '<div class="empty"><b>기록이 없어요</b></div>') + '</div>' +
      '<section class="card vs-card"><div class="vs-head"><h3>vs 공식 예상 대결 전적</h3></div>' +
      '<div class="vs-score"><span class="big num">' + m.vsWins + '승 ' + m.vsLosses + '패</span><span class="tag">· ' + verdict + '</span></div>' +
      '<div class="vs-bar"><i class="w" style="width:' + wpct + '%"></i><i class="l" style="width:' + (100 - wpct) + '%"></i></div></section>' +
      '<div class="sec-title">뱃지 · 분야별 기록</div>' +
      '<section class="card unified-card"><div class="seg" role="tablist">' +
      '<button type="button" role="tab" aria-selected="' + (meBadgeTab === 'cats') + '" class="' + (meBadgeTab === 'cats' ? 'on' : '') + '" data-action="mebadge" data-tab="cats">분야별 기록</button>' +
      '<button type="button" role="tab" aria-selected="' + (meBadgeTab === 'ach') + '" class="' + (meBadgeTab === 'ach' ? 'on' : '') + '" data-action="mebadge" data-tab="ach">달성 뱃지 <span class="seg-cnt num">' + ach.filter(function (b) { return b.got; }).length + '/' + ach.length + '</span></button></div>' +
      (meBadgeTab === 'cats' ? catRows : achGrid) + '</section>';
    meRenderAt = Date.now();
    armMeObserver();
  }

  /* 참여 시트 · 출석 · 인증 카드 · 어드민 · 라우터 */
  function ratioAmt(av, ratio) { return av <= 0 ? 0 : Math.max(10, Math.min(av, Math.floor((av * ratio) / 10) * 10)); }
  function betAmount() {
    var av = Store.wallet().avail, k = betCtx.key;
    if (k === 'all') return av;
    if (k === 'r25') return ratioAmt(av, 0.25);
    if (k === 'r50') return ratioAmt(av, 0.5);
    var n = parseInt(String(k).slice(1), 10);
    return n > 0 && n <= av ? n : 0;
  }
  function renderBet() {
    var body = $('#bet-body'), it = betCtx && Store.issue(betCtx.id);
    if (!body || !it) return;
    var w = Store.wallet(), av = w.avail, side = betCtx.side, amt = betAmount(), c = Store.calc(it, side, amt);
    var r25 = ratioAmt(av, 0.25), r50 = ratioAmt(av, 0.5);
    body.innerHTML =
      '<div class="bet-h"><div class="bet-q">' + logoHtml(it, 40) + '<div><small>' + it.category + '</small><b>' + esc(it.question) + '</b></div></div><button type="button" class="x" data-action="modal-close">✕</button></div>' +
      '<div class="bs-row">' + ['YES', 'NO'].map(function (s) { return '<button type="button" class="bs ' + s.toLowerCase() + (s === side ? ' on' : '') + '" data-action="bet-side" data-side="' + s + '"><span>' + s + '</span><b>' + Store.sideProb(it, s) + '%</b></button>'; }).join('') + '</div>' +
      '<div class="bet-av"><span>가용 포인트</span><b class="font-num">' + N(av) + 'P</b></div>' +
      '<div class="pre-row">' + [100, 300, 500].map(function (p) { return '<button type="button" class="pre font-num' + (betCtx.key === 'p' + p ? ' on' : '') + '" data-action="bet-amt" data-key="p' + p + '"' + (p > av ? ' disabled' : '') + '>' + p + 'P</button>'; }).join('') +
      '<button type="button" class="pre' + (betCtx.key === 'all' ? ' on' : '') + '" data-action="bet-amt" data-key="all"' + (av <= 0 ? ' disabled' : '') + '>전액 참여</button></div>' +
      '<div class="ratio-row"><button type="button" class="ratio-btn font-num' + (betCtx.key === 'r25' ? ' on' : '') + '" data-action="bet-amt" data-key="r25"' + (av < 10 ? ' disabled' : '') + '>25% (' + N(r25) + 'P)</button>' +
      '<button type="button" class="ratio-btn font-num' + (betCtx.key === 'r50' ? ' on' : '') + '" data-action="bet-amt" data-key="r50"' + (av < 10 ? ' disabled' : '') + '>50% (' + N(r50) + 'P)</button>' +
      '<button type="button" class="ratio-btn font-num' + (betCtx.key === 'all' ? ' on' : '') + '" data-action="bet-amt" data-key="all"' + (av <= 0 ? ' disabled' : '') + '>전액 (' + N(av) + 'P)</button></div>' +
      '<div class="calc font-num"><div class="cr"><span>예상 배율</span><b>×' + c.odds.toFixed(2) + '</b></div><div class="cr main"><span>적중 시 수령</span><b class="big ' + side.toLowerCase() + '">' + (amt ? N(c.payout) + 'P' : '–') + '</b></div></div>' +
      '<button type="button" class="cta ' + side.toLowerCase() + '" data-action="bet-go"' + (amt > 0 ? '' : ' disabled') + '>' + side + ' · ' + N(amt) + 'P 참여</button>';
  }
  function openBet(id, side) {
    var it = Store.issue(id); if (!it || Store.myVote(id) || Store.isClosed(it)) return toast('참여할 수 없어요', '', 'error');
    var av = Store.wallet().avail; closeModal();
    betCtx = { id: id, side: side === 'NO' ? 'NO' : 'YES', key: av >= 100 ? 'p100' : (av > 0 ? 'all' : '') };
    modalRoot.innerHTML = '<div class="modal" data-action="modal-bg"><div class="sheet bet"><div class="grab"></div><div id="bet-body"></div></div></div>';
    document.body.classList.add('lock'); renderBet();
  }
  function confirmBet() {
    var before = Store.issue(betCtx.id) ? Store.probYes(Store.issue(betCtx.id)) : 50;
    var r = Store.placeBet(betCtx.id, betCtx.side, betAmount());
    if (!r.ok) return toast(r.msg, '', 'error');
    pendingAnim = { id: betCtx.id, from: before }; closeModal(); route(true);
    toast('예측 완료!', '적중 시 ' + N(r.payout) + 'P 수령', 'dark', 3200);
  }

  function attendInner() {
    var ai = Store.attendInfo(), cells = '', i;
    for (i = 1; i <= 7; i++) cells += '<li class="stamp ' + (i <= ai.doneUpTo ? 'done' : (ai.nextPos === i ? 'today' : '')) + '"><span class="sd">' + i + '일</span><span class="si">' + (i <= ai.doneUpTo ? '✓' : 'P') + '</span><span class="sr">+' + Store.STAMP[i] + 'P</span></li>';
    return '<div class="at-h"><div><h2>출석 체크</h2><p>연속 ' + ai.streak + '일째</p></div><button type="button" class="x" data-action="modal-close">✕</button></div><ol class="stamps">' + cells + '</ol>' +
      (ai.checked ? '<button type="button" class="btn block at-done" disabled>오늘 출석 완료</button>' : '<button type="button" class="btn yes block" data-action="attend-go">출석하고 +' + ai.nextReward + 'P 받기</button>');
  }
  function openAttend() { closeModal(); modalRoot.innerHTML = '<div class="modal center" data-action="modal-bg"><div class="attend" id="att-body">' + attendInner() + '</div></div>'; document.body.classList.add('lock'); }

  var cardJob = null;
  function cardBadge(it, preferLine) { var t = Store.titleFor(Store.me().nick, it.category); return t && (!preferLine || t.line === preferLine) ? { text: t.text, line: t.line } : Store.repBadge(); }
  function cardSpec(id) {
    var it = Store.issue(id), v = Store.myVote(id); if (!it || !v || it.status !== 'settled') return null;
    if (v.correct) {
      return { id: id, kind: 'win', btn: 'yes', name: 'chok-적중인증카드.png', label: '적중 인증 카드', alt: '적중 인증 카드',
        data: { question: it.question, category: it.category, side: v.side, prob: v.prob, amount: v.amount, allin: !!v.allin, payout: v.payout, net: v.net, stamp: Store.fmtAgo(v.t) + ' · ' + v.side + ' 예측', streak: v.streakAt || Store.me().streak, badge: cardBadge(it, 'god'), beatOfficial: !!v.beatOfficial && hasOfficial(it), officialLabel: hasOfficial(it) ? it.officialLabel : null, officialProb: hasOfficial(it) ? it.officialProb : null } };
    }
    return { id: id, kind: 'flop', btn: 'red', name: 'chok-인간지표인증카드.png', label: '인간 지표 인증 카드', alt: '인간 지표 인증 카드',
      data: { question: it.question, category: it.category, side: v.side, prob: v.prob, amount: v.amount, allin: !!v.allin, net: -v.amount, result: it.result, rev: Store.reverseRate(v), oppProfit: Math.max(0, Math.round(v.amount * 100 / Math.max(5, Math.min(95, 100 - v.prob))) - v.amount), badge: cardBadge(it, 'human'), stamp: Store.fmtAgo(v.t) + ' · ' + v.side + ' 예측', consFail: 2, officialBeatUs: hasOfficial(it) && it.officialSide === it.result, officialLabel: hasOfficial(it) ? it.officialLabel : null, officialProb: hasOfficial(it) ? it.officialProb : null } };
  }
  function openCardModal(sp, q, qi) {
    closeModal(true); cardCtx = { id: sp.id, queue: q && q.length >= 2 ? q : null, idx: qi || 0 }; Store.markSeen(sp.id); refreshTabDot();
    cardJob = { draw: function () { ShareCard[sp.kind === 'win' ? 'draw' : 'drawFlop']($('#share-canvas'), sp.data); }, text: sp.data.question };
    var nav = cardCtx.queue ? '<button type="button" class="rs-arr l" data-action="result-prev" ' + (cardCtx.idx <= 0 ? 'hidden' : '') + '>' + ic('chevL', 16) + '</button><button type="button" class="rs-arr r" data-action="result-next" ' + (cardCtx.idx >= cardCtx.queue.length - 1 ? 'hidden' : '') + '>' + ic('chevR', 16) + '</button>' : '';
    var ind = cardCtx.queue ? '<div class="rs-ind font-num">' + (cardCtx.idx + 1) + ' / ' + cardCtx.queue.length + '</div>' : '';
    modalRoot.innerHTML = '<div class="modal center" data-action="modal-bg"><div class="cardwrap' + (cardCtx.queue ? ' has-nav' : '') + '"><div class="cardstage"><canvas id="share-canvas"></canvas>' + nav + '</div>' + ind +
      '<div class="row"><button type="button" class="btn ' + sp.btn + '" data-action="save-card" data-name="' + sp.name + '">이미지로 저장하기</button><button type="button" class="btn dim" data-action="modal-close">닫기</button></div></div></div>';
    document.body.classList.add('lock'); cardJob.draw(); ShareCard.ensureFonts(cardJob.text).then(function () { if ($('#share-canvas')) cardJob.draw(); });
  }
  function openCard(id, q, qi) { var sp = cardSpec(id); if (sp && sp.kind === 'win') openCardModal(sp, q, qi); }
  function openFlopCard(id, q, qi) { var sp = cardSpec(id); if (sp && sp.kind === 'flop') openCardModal(sp, q, qi); }
  function openResult(id, opt) { var it = Store.issue(id), v = Store.myVote(id); if (!it || !v || it.status !== 'settled') return false; if (v.correct) openCard(id, opt && opt.queue, opt && opt.idx); else openFlopCard(id, opt && opt.queue, opt && opt.idx); return true; }
  function stepCard(d) {
    if (!cardCtx || !cardCtx.queue || cardBusy) return; var ni = cardCtx.idx + d; if (ni < 0 || ni >= cardCtx.queue.length) return;
    var sp = cardSpec(cardCtx.queue[ni]); if (!sp) return; cardBusy = true; cardCtx.idx = ni; cardCtx.id = sp.id;
    openCardModal(sp, cardCtx.queue, ni); setTimeout(function () { cardBusy = false; }, 220);
  }
  function saveCard(name) {
    var cv = $('#share-canvas'); if (!cv || !cardJob) return;
    ShareCard.ensureFonts(cardJob.text).then(function () { cardJob.draw(); toast(ShareCard.download(cv, name) ? '이미지를 저장했어요' : '저장 실패', '', 'success', 2200); });
  }

  function adminHtml() {
    return Store.issues().map(function (it) {
      var s = it.status === 'settled';
      return '<div class="ad-item"><span class="badge c-' + it.category + '">' + it.category + '</span><div class="ad-q">' + esc(it.question) + '</div>' +
        '<div class="ad-btns"><button class="y" data-action="settle" data-id="' + it.id + '" data-r="YES"' + (s ? ' disabled' : '') + '>YES 확정</button>' +
        '<button class="n" data-action="settle" data-id="' + it.id + '" data-r="NO"' + (s ? ' disabled' : '') + '>NO 확정</button></div></div>';
    }).join('');
  }
  function openAdmin() {
    closeModal();
    modalRoot.innerHTML = '<div class="modal" data-action="modal-bg"><div class="sheet"><div class="sheet-h"><h2>' + GEAR + '어드민</h2><button type="button" class="x" data-action="modal-close">✕</button></div><div class="sheet-b">' +
      '<div class="ad-tools" style="margin-bottom:12px"><button type="button" data-action="sim-day">내일 출석 시뮬레이션</button><button type="button" data-action="set-50">가용 50P로 만들기</button></div>' +
      '<div id="ad-list">' + adminHtml() + '</div>' +
      '<button type="button" class="ad-replay" data-action="replay-results">미확인 결과 팝업 다시 보기</button>' +
      '<button class="danger" data-action="reset">데모 초기화</button></div></div></div>';
    document.body.classList.add('lock');
  }
  function closeModal(skipRefresh) { var c = cardCtx; cardCtx = null; betCtx = null; modalRoot.innerHTML = ''; document.body.classList.remove('lock'); if (c) Store.markSeen(c.id); if (!skipRefresh) refreshTabDot(); }
  function refreshTabDot() { var n = Store.unseenResults().length, dot = $('#me-dot'); if (dot) dot.hidden = n < 1; }
  function markAllSeenBatch() { var ids = Store.unseenResults(); if (!ids.length) return false; ids.forEach(Store.markSeen); freshIds = ids.slice(); refreshTabDot(); if (curPage === 'me') route(true); return true; }
  function listInView() { var l = $('#me-list'); if (!l) return false; var r = l.getBoundingClientRect(); return r.height > 0 && r.top < window.innerHeight - 90 && r.bottom > 0; }
  function maybeMarkOnView() { if (curPage === 'me' && meTab === 'done' && meArmed && listInView()) markAllSeenBatch(); }
  function armMeObserver() { if (meIO) meIO.disconnect(); var l = $('#me-list'); if (!l || meTab !== 'done' || !Store.unseenResults().length || !('IntersectionObserver' in window)) return; meIO = new IntersectionObserver(function () { maybeMarkOnView(); }, { rootMargin: '0px 0px -90px 0px' }); meIO.observe(l); }
  window.addEventListener('scroll', function () { updateDetailTitle(); if (curPage === 'me' && Date.now() - meRenderAt > 600) { meArmed = true; maybeMarkOnView(); } }, { passive: true });

  function setTab(name) {
    frameEl.classList.toggle('detail-mode', name === 'issue');
    tabbar.classList.toggle('hide', name === 'issue');
    Array.prototype.forEach.call(tabbar.querySelectorAll('a'), function (a) { a.classList.toggle('on', a.dataset.tab === name || (name === 'issue' && a.dataset.tab === 'home')); });
  }
  function route(keepScroll) {
    clearTimers();
    var parts = (location.hash || '#/home').replace(/^#\/?/, '').split('/'), page = parts[0] || 'home', y = window.scrollY, prev = curPage, restoreY = null;
    if (page === 'issue' && prev && prev !== 'issue') { navCtx = (prev === 'home' || prev === 'me') ? { from: prev, meTab: meTab, y: y } : null; saveNav(); }
    else if (prev === 'issue' && navCtx && navCtx.from === page && keepScroll !== true) { restoreY = navCtx.y; if (page === 'me' && navCtx.meTab) meTab = navCtx.meTab; }
    curPage = page;
    if (page === 'issue') { setTab('issue'); renderDetail(parts[1]); }
    else if (page === 'rank') { setTab('rank'); renderRank(); }
    else if (page === 'me') { setTab('me'); renderMe(); }
    else { setTab('home'); renderHome(); if (!autoShown) { autoShown = true; var un = Store.unseenResults(); if (un.length) setTimeout(function () { openResult(un[0]); }, 250); } }
    window.scrollTo(0, restoreY != null ? restoreY : (keepScroll === true ? y : 0));
    refreshTabDot();
  }
  window.addEventListener('hashchange', function () { route(); });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action]'); if (!t) return; var a = t.dataset.action;
    if (a === 'modal-bg' && e.target === t) return closeModal();
    if (a === 'modal-close') return closeModal();
    if (a === 'admin-open') return openAdmin();
    if (a === 'share') return shareIssue();
    if (a === 'logo') { e.preventDefault(); navCtx = null; saveNav(); if (location.hash === '#/home' || !location.hash) window.scrollTo({ top: 0, behavior: 'smooth' }); else location.hash = '#/home'; return; }
    if (a === 'onlynew') { onlyNew = !onlyNew; return route(true); }
    if (a === 'cat') { homeCat = t.dataset.cat; return route(true); }
    if (a === 'metab') { meTab = t.dataset.tab; if (meTab === 'done' && markAllSeenBatch()) return; return route(true); }
    if (a === 'mebadge') { meBadgeTab = t.dataset.tab; return route(true); }
    if (a === 'rk-help') { showRankHelp = !showRankHelp; return route(true); }
    if (a === 'rktab') { rankTab = t.dataset.tab === 'flop' ? 'flop' : 'god'; return route(true); }
    if (a === 'rkcat') { rankCat = t.dataset.cat; return route(true); }
    if (a === 'goto') { location.hash = '#/issue/' + t.dataset.id; return; }
    if (a === 'card') return openCard(t.dataset.id);
    if (a === 'flop') return openFlopCard(t.dataset.id);
    if (a === 'save-card') return saveCard(t.dataset.name);
    if (a === 'result-prev') return stepCard(-1);
    if (a === 'result-next') return stepCard(1);
    if (a === 'banner-open') return openResult(t.dataset.id);
    if (a === 'banner-close') { Store.closeResultBanner(t.dataset.id); return route(true); }
    if (a === 'me-hint') { meTab = 'done'; if (!markAllSeenBatch()) route(true); return; }
    if (a === 'bet') return openBet(t.dataset.id, t.dataset.side);
    if (a === 'bet-side') { betCtx.side = t.dataset.side; return renderBet(); }
    if (a === 'bet-amt') { betCtx.key = t.dataset.key; return renderBet(); }
    if (a === 'bet-go') return confirmBet();
    if (a === 'cm-sort') { cmSort = t.dataset.sort; var cmEl = $('#comments'), it = Store.issue(detailId); if (cmEl && it) cmEl.innerHTML = commentsHtml(it); return; }
    if (a === 'cm-like') { if (Store.toggleCommentLike(t.dataset.issue, t.dataset.id).ok) { var box = $('#comments'), item = Store.issue(t.dataset.issue); if (box && item) box.innerHTML = commentsHtml(item); } return; }
    if (a === 'attend-open') return openAttend();
    if (a === 'attend-go') { var ar = Store.checkIn(); if (!ar.ok) return toast(ar.msg, '', 'error'); $('#att-body').innerHTML = attendInner(); toast('출석 완료! +' + ar.reward + 'P', '', 'success'); route(true); return; }
    if (a === 'relief') { var rr = Store.claimRelief(); if (!rr.ok) return toast(rr.msg, '', 'error'); toast('재기 지원금 +' + rr.amount + 'P', '', 'success'); route(true); return; }
    if (a === 'sim-day') { Store.simulateNextDay(); toast('내일로 시뮬레이션했어요', '', 'dark'); route(true); return; }
    if (a === 'set-50') { Store.setAvail50(); toast('가용 50P로 변경', '', 'dark'); route(true); return; }
    if (a === 'settle') {
      var res = Store.settle(t.dataset.id, t.dataset.r); if (!res.ok) return toast(res.msg, '', 'error');
      toast(res.correct ? '적중 성공! ' + sg(res.net) : '아쉽게 빗나갔어요! 인간 지표에 한 걸음 더 가까워졌습니다', '', res.correct ? 'success' : 'violet', 4000);
      closeModal(true); route(true); if (res.voted) openResult(t.dataset.id); return;
    }
    if (a === 'reset') { if (!confirm('데모를 초기화할까요?')) return; Store.reset(); closeModal(); location.hash = '#/home'; route(); }
  });

  document.addEventListener('submit', function (e) {
    var f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
    var d = {}; new FormData(f).forEach(function (v, k) { d[k] = v; });
    if (f.dataset.form === 'comment') {
      var r = Store.addComment(f.dataset.id, d.text); if (!r.ok) return toast(r.msg, '', 'error');
      $('#comments').innerHTML = commentsHtml(Store.issue(f.dataset.id)); toast('근거를 등록했어요', '', 'success', 1800);
    }
  });

  route();
  Store.syncFromSheet(function (res) { if (res && res.ok) route(true); });
})();