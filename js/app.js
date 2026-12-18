/* 촉 CHOK — UI / 라우팅 / 이벤트 */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var frameEl = $('#frame'), dbBack = $('#dbar-back'), dbBackLabel = $('#dbar-back-label'), dbTitle = $('#dbar-title');
  var detailId = null; // 현재 상세 화면의 이슈 id (공유 링크용)
  var viewEl = $('#view'), tabbar = $('#tabbar'), modalRoot = $('#modal-root'), toasts = $('#toasts');
  var timers = [];
  var homeCat = '전체', meTab = 'progress', onlyNew = false, rankTab = 'god', rankCat = '전체';
  var betCtx = null; // 열려 있는 참여 바텀시트 상태 {id, side, key}
  var cardCtx = null; // 열려 있는 인증 카드 상태 {id, queue(미확인 결과 id 스냅샷), idx} — 열고 닫을 때 '확인함' 처리
  var cardBusy = false; // 카드 전환 애니메이션(약 200ms) 중에는 추가 전환 입력 무시
  var freshIds = [];     // 방금 일괄 읽음 처리된 정산 결과 id — '내 촉'에 머무는 동안만 NEW 배지 표시(메모리 임시 상태, 저장 안 함, 다른 화면으로 가면 비움)
  var meVisible = false; // '정산 완료된 예측' 목록이 화면에 노출 중인지(IntersectionObserver 결과)
  var meIO = null, meArmed = false, meRenderAt = 0; // '정산 완료된 예측' 목록 노출 감지(IntersectionObserver) · 유저가 직접 스크롤하기 전에는 작동하지 않음
  var autoShown = false; // 홈 최초 진입 자동 팝업은 세션당 1회
  var logoMark = $('#logo-mark');
  if (logoMark && window.ChokLogo) logoMark.innerHTML = ChokLogo.svg(30, { decorative: true }); // 헤더 브랜드 심볼 (투명 배경 SVG)

  /* 상세 화면 진입 컨텍스트: 직전 탭(home|me) / 내 촉 하위 탭 / 스크롤 위치 (세션 한정 UI 상태, 사용자 데이터 아님) */
  var NAV_KEY = 'chok:nav', curPage = null, navCtx = loadNav();
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; // 복원은 앱이 직접 처리
  function loadNav() {
    try {
      var c = JSON.parse(sessionStorage.getItem(NAV_KEY) || 'null');
      return c && (c.from === 'home' || c.from === 'me') && typeof c.y === 'number' ? c : null;
    } catch (e) { return null; }
  }
  function saveNav() {
    try { if (navCtx) sessionStorage.setItem(NAV_KEY, JSON.stringify(navCtx)); else sessionStorage.removeItem(NAV_KEY); } catch (e) {}
  }

  /* Lucide 벡터 아이콘 (stroke 기반) */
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
  ICONS.trendUp = '<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>';
  ICONS.trendDown = '<path d="M22 17 13.5 8.5 8.5 13.5 2 7"/><path d="M16 17h6v-6"/>';
  ICONS.globe = '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>';
  ICONS.clock = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
  ICONS.chevR = '<path d="m9 18 6-6-6-6"/>';
  ICONS.chevL = '<path d="m15 18-6-6 6-6"/>';
  ICONS.close = '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>';
  function ic(name, px) { // 크기 지정 인라인 Lucide 아이콘
    return '<svg viewBox="0 0 24 24" width="' + px + '" height="' + px + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }
  var GEAR = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h0A1.7 1.7 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56h0a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v0A1.7 1.7 0 0 0 20.91 10H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1.03z"/></svg>';
  var pendingAnim = null; // {id, from}

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // 공식 예상 이름 표시용: 기존 저장 데이터에 남아 있는 옛 명칭('해외 배당')은 표시 단계에서만 '글로벌 예측'으로 바꿔 보여준다 (저장값은 건드리지 않음)
function offShort(label) { return label == null ? '' : String(label).replace(/해외\s*배당/g, '글로벌 예측'); }
  // 공식 예상(글로벌 예측 등) 데이터가 있는 이슈인지 — 없으면 비교 카드·대결 메타를 아예 그리지 않는다
  function hasOfficial(it) { return !!it.officialLabel && typeof it.officialProb === 'number'; }
  function clearTimers() { timers.forEach(clearInterval); timers = []; }
  var N = Store.fmtNum;
  function sg(n) { return (n > 0 ? '+' : (n < 0 ? '−' : '')) + N(Math.abs(n)) + 'P'; } // 부호 포인트 (+576P / −300P)
  function betLabel(v) { return (v.allin ? '전액 참여 ' : '') + N(v.amount) + 'P'; }          // 전액 참여 1,000P / 300P
  function posText(c) { return c.side + ' · ' + (c.allin ? '전액 참여' : N(c.amount) + 'P'); }  // YES · 500P / NO · 전액 참여

  /* ---------- 토스트 ---------- */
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

  /* ---------- 공통 조각 ---------- */
/* 질문 좌측 로고 썸네일: 테스트용 실제 브랜드/리그 로고 (시각적 크기 보정 포함) */
  var USE_REAL_LOGOS = true;
  var FAV = function (domain) { return 'https://www.google.com/s2/favicons?domain=' + domain + '&sz=128'; };

  var BRAND_LOGOS = [
    // 스포츠 리그 (ESPN 고해상도 256px + 여백 보정 scale)
    { re: /\bnba\b/i, url: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500/nba.png&w=256&h=256', scale: 1.32 },
    { re: /\bmlb\b|메이저리그/i, url: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500/mlb.png&w=256&h=256', scale: 1.18 },
    { re: /\bufc\b/i, url: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500/ufc.png&w=256&h=256', scale: 1.12 },
    { re: /\bepl\b|프리미어리그/i, url: FAV('premierleague.com'), scale: 0.92 },
    { re: /\bucl\b|챔피언스리그/i, url: FAV('uefa.com'), scale: 0.95 },
    { re: /\blck\b|롤챔스/i, url: FAV('lolesports.com'), scale: 0.92 },
    { re: /\bf1\b|포뮬러/i, url: FAV('formula1.com'), scale: 0.95 },
// 국내 리그 공식 심볼 (위키미디어 고해상도 직링크)
    { re: /\bkbl\b|프로농구/i, url: 'https://en.wikipedia.org/wiki/Special:FilePath/Korean_Basketball_League_logo.png', scale: 1.12 },
    { re: /\bkbo\b|프로야구/i, url: 'https://ko.wikipedia.org/wiki/Special:FilePath/Korea_Baseball_Organization_-_2022_logo_with_wordmark_horizontal.svg', scale: 1.25 },
    // 고해상도 PNG/SVG를 images/logos/ 폴더에 넣으면 아래 주석을 풀어 바로 연결 가능
    // { re: /\bkbl\b|프로농구/i, url: 'images/logos/kbl.png', scale: 1.0 },
    // { re: /\bkbo\b|프로야구/i, url: 'images/logos/kbo.png', scale: 1.0 },
    // { re: /v리그|v-리그|프로배구/i, url: 'images/logos/kovo.png', scale: 1.0 },

    // OTT · 엔터 · 플랫폼 (꽉 찬 아이콘은 0.8~0.85로 시각적 축소)
    { re: /쿠팡플레이/i, url: FAV('coupangplay.com'), scale: 0.80 },
    { re: /넷플릭스|\bnetflix\b/i, url: 'https://cdn.simpleicons.org/netflix/E50914', scale: 0.85 },
    { re: /티빙|\btving\b/i, url: FAV('tving.com'), scale: 0.85 },
    { re: /디즈니\+|디즈니플러스/i, url: FAV('disneyplus.com'), scale: 0.88 },
    { re: /웨이브|\bwavve\b/i, url: FAV('wavve.com'), scale: 0.85 },
    { re: /멜론|\bmelon\b/i, url: FAV('melon.com'), scale: 0.85 },
    { re: /유튜브|\byoutube\b/i, url: 'https://cdn.simpleicons.org/youtube/FF0000', scale: 0.88 },

    // 금융 · 크립토 · 빅테크
    { re: /비트코인|\bbtc\b/i, url: 'https://cdn.simpleicons.org/bitcoin/F7931A', scale: 0.88 },
    { re: /이더리움|\beth\b/i, url: 'https://cdn.simpleicons.org/ethereum/627EEA', scale: 0.88 },
    { re: /엔비디아|\bnvidia\b/i, url: 'https://cdn.simpleicons.org/nvidia/76B900', scale: 0.90 },
    { re: /테슬라|\btesla\b/i, url: 'https://cdn.simpleicons.org/tesla/CC0000', scale: 0.85 },
    { re: /애플|\bapple\b/i, url: 'https://cdn.simpleicons.org/apple/111111', scale: 0.84 },
    { re: /삼성전자|삼성/i, url: FAV('samsung.com'), scale: 0.92 }
  ];

  var LEAGUE_BADGES = [
    { re: /\bnba\b/i, text: 'NBA', bg: '#1D428A', fg: '#FFFFFF' },
    { re: /\bkbl\b|프로농구/i, text: 'KBL', bg: '#0F2A5F', fg: '#FFFFFF' },
    { re: /\bwkbl\b|여자농구/i, text: 'WKBL', bg: '#6D28D9', fg: '#FFFFFF' },
    { re: /\bmlb\b|메이저리그/i, text: 'MLB', bg: '#041E42', fg: '#FFFFFF' },
    { re: /\bkbo\b|프로야구/i, text: 'KBO', bg: '#002561', fg: '#FFFFFF' },
    { re: /\bepl\b|프리미어리그/i, text: 'EPL', bg: '#37003C', fg: '#FFFFFF' },
    { re: /\bucl\b|챔피언스리그/i, text: 'UCL', bg: '#0E1E5B', fg: '#FFFFFF' },
    { re: /v리그|v-리그|프로배구/i, text: 'V리그', bg: '#0369A1', fg: '#FFFFFF' },
    { re: /k리그|k-리그/i, text: 'K1', bg: '#0F172A', fg: '#FFFFFF' },
    { re: /\blck\b|롤챔스/i, text: 'LCK', bg: '#111827', fg: '#FFFFFF' },
    { re: /\bufc\b/i, text: 'UFC', bg: '#B91C1C', fg: '#FFFFFF' },
    { re: /\bf1\b|포뮬러/i, text: 'F1', bg: '#DC2626', fg: '#FFFFFF' },
    { re: /비트코인|\bbtc\b/i, text: 'BTC', bg: '#F7931A', fg: '#FFFFFF' },
    { re: /이더리움|\beth\b/i, text: 'ETH', bg: '#627EEA', fg: '#FFFFFF' },
    { re: /환율|원달러|\busd\b/i, text: 'USD', bg: '#047857', fg: '#FFFFFF' }
  ];
  var TOPIC_ICONS = {
    snow: { bg: '#E0F2FE', fg: '#0284C7', svg: '<path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07"/><path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M4.5 9.5L7 12l-2.5 2.5M19.5 9.5L17 12l2.5 2.5"/>' },
    weather: { bg: '#E0F2FE', fg: '#0369A1', svg: '<path d="M17.5 19H8a4 4 0 1 1 .9-7.9A5.5 5.5 0 0 1 19.5 13a3 3 0 0 1-2 6Z"/><path d="M12 3v1.5M5.5 6.5l1 1M18.5 6.5l-1 1"/>' },
    drama: { bg: '#F3E8FF', fg: '#7C3AED', svg: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 3.5L12 7l3.5-3.5"/><path d="M10 11.5l4.5 2.5-4.5 2.5v-5z" fill="currentColor" stroke="none"/>' },
    movie: { bg: '#FEE2E2', fg: '#DC2626', svg: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 8h4M3 12h18M3 16h4M17 8h4M17 16h4"/>' },
    music: { bg: '#FCE7F3', fg: '#DB2777', svg: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>' },
    award: { bg: '#FEF3C7', fg: '#D97706', svg: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M6 4h12v6a6 6 0 0 1-12 0V4Z"/><path d="M12 16v4M8 20h8"/>' },
    oil: { bg: '#FEF3C7', fg: '#B45309', svg: '<path d="M12 3.5C12 3.5 6 10.2 6 14.5a6 6 0 0 0 12 0C18 10.2 12 3.5 12 3.5Z"/><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5"/>' },
    chart: { bg: '#ECFDF5', fg: '#059669', svg: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>' },
    sports: { bg: '#DBEAFE', fg: '#1D4ED8', svg: '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 0 0 18M12 3a13 13 0 0 1 0 18"/>' },
    trend: { bg: '#F1F5F9', fg: '#475569', svg: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>' }
  };

  function resolveBrandLogo(it) {
    var text = (it.question || '') + ' ' + (it.logoText || '');
    for (var i = 0; i < BRAND_LOGOS.length; i++) {
      if (BRAND_LOGOS[i].re.test(text)) return BRAND_LOGOS[i];
    }
    return null;
  }
  function resolveBadge(it) {
    var text = (it.question || '') + ' ' + (it.logoText || '');
    var cat = String(it.category || '').trim();
    for (var i = 0; i < LEAGUE_BADGES.length; i++) {
      if (LEAGUE_BADGES[i].re.test(text)) return { type: 'badge', text: LEAGUE_BADGES[i].text, bg: LEAGUE_BADGES[i].bg, fg: LEAGUE_BADGES[i].fg };
    }
    var k = 'trend';
    if (/폭설|대설|적설|한파|영하|눈이|눈\s/.test(text)) k = 'snow';
    else if (/날씨|기온|강수|태풍|미세먼지|폭염|장마|weat/i.test(text)) k = 'weather';
    else if (/박스오피스|영화|관객|개봉|예매율|극장|movie/i.test(text)) k = 'movie';
    else if (/드라마|시청률|화제성|넷플릭스|쿠팡플레이|티빙|디즈니|예능|방송|ott|dram/i.test(text)) k = 'drama';
    else if (/음원|멜론|차트|신곡|컴백|콘서트|가요|빌보드|아이돌|유튜브|music/i.test(text)) k = 'music';
    else if (/시상식|연예대상|연기대상|수상|오스카/.test(text)) k = 'award';
    else if (/휘발유|유가|기름값|오피넷|경유|\boil\b/i.test(text)) k = 'oil';
    else if (/코스피|코스닥|나스닥|증시|주가|금리|삼성전자|엔비디아|테슬라|애플/.test(text)) k = 'chart';
    else if (/경기|승리|선발|출전|득점|축구|야구|농구|배구|손흥민|이강인|김민재/.test(text)) k = 'sports';
    else if (cat === '스포츠') k = 'sports';
    else if (cat === '문화') k = 'drama';
    else if (cat === '금융') k = 'chart';
    var icObj = TOPIC_ICONS[k];
    return { type: 'icon', bg: icObj.bg, fg: icObj.fg, svg: icObj.svg };
  }
  function logoHtml(it, size) {
    if (it.logoIcon) return '<span class="lg lg-' + size + ' ico" style="background:' + esc(it.logoTint || '#F3F4F6') + '" aria-hidden="true">' + ic(it.logoIcon, size - 20) + '</span>';
    var brand = (!it.logoUrl && USE_REAL_LOGOS) ? resolveBrandLogo(it) : null;
    var imgUrl = it.logoUrl || (brand ? brand.url : '');
    var imgScale = brand && brand.scale ? brand.scale : 1;
    var imgStyle = imgScale !== 1 ? ' style="transform:scale(' + imgScale + ')"' : '';
    var hasImg = !!imgUrl, b = resolveBadge(it), fbHtml;
    if (b.type === 'badge') {
      var szCls = (/[가-힣]/.test(b.text) || b.text.length >= 4) ? 'lg-t4' : (b.text.length === 3 ? 'lg-t3' : 'lg-t2');
      fbHtml = '<span class="lg-fb lg-badge ' + szCls + '" style="background:' + esc(b.bg) + ';color:' + esc(b.fg) + '">' + esc(b.text) + '</span>';
    } else {
      var px = Math.round(size * 0.54);
      fbHtml = '<span class="lg-fb lg-svg" style="background:' + esc(b.bg) + ';color:' + esc(b.fg) + '"><svg viewBox="0 0 24 24" width="' + px + '" height="' + px + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b.svg + '</svg></span>';
    }
    return '<span class="lg lg-' + size + (hasImg ? '' : ' fb') + '" aria-hidden="true">' +
      (hasImg ? '<img src="' + esc(imgUrl) + '" alt=""' + imgStyle + ' decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb\')">' : '') +
      fbHtml + '</span>';
  }
  // 홈 카드 YES/NO 버튼: 디자인은 그대로, 누르면 상세 이동 대신 참여 바텀시트가 열린다
  function cvBtn(it, side) {
    var pr = Store.sideProb(it, side), pt = Store.pointsFor(it, side);
    return '<button type="button" class="cv-btn ' + side.toLowerCase() + '" data-action="bet" data-id="' + it.id + '" data-side="' + side + '" aria-label="' + side + ' ' + pr + '%, 100포인트를 걸고 적중하면 ' + pt + '포인트 수령. 금액 선택 열기">' +
      '<span class="a font-num">' + side + ' <b>' + pr + '%</b></span><span class="b font-num">+' + pt + 'P</span></button>';
  }
  // 네임드 뱃지 / 포지션 뱃지 (댓글·랭킹·내 촉 공통)
  function titleBadge(t) { return t ? '<span class="ti-badge ' + t.line + '">' + esc(t.text) + '</span>' : ''; }
  function issueCard(it) {
    var p = Store.probInt(it), v = Store.myVote(it.id), settled = it.status === 'settled';
    var remain = settled ? '정산 완료' : Store.fmtRemain(it.closesAt - Date.now());
    var urgent = !settled && it.closesAt - Date.now() < 6 * 3600e3;
    var dl = deltaInfo(it);
// 1) 상단 1줄 메타
    var top = '<div class="issue-top"><span class="l"><span class="cat">' + it.category + '</span></span>' +
      '<span class="r">참여 ' + N(Store.participants(it)) + '명 · <span class="' + (urgent ? 'urgent' : '') + '">' + remain + '</span></span></div>';
    var href = '#/issue/' + it.id;
    var qMain = '<h3 class="q-title">' + esc(it.question) + '</h3>';
    // 공식 예상 데이터가 있는 이슈에만: 참여 비율 바 근처 슬림 1줄 메타 (예: 공식 예상 · 글로벌 예측 YES 52%)
    var hasOff = hasOfficial(it);
    var offMeta = hasOff ? '<div class="off-meta"><span class="ol">공식 예상</span><i aria-hidden="true">·</i><span class="on">' + esc(offShort(it.officialLabel)) + ' <b class="font-num">YES ' + it.officialProb + '%</b></span></div>' : '';

// 미참여 + 진행 중: 선명한 액션 카드 (큰 확률 숫자/진행 바 없음)
    // 시맨틱 분리: 상세 이동 링크(메타·로고·질문)와 YES/NO 버튼을 형제 요소로 둔다.
    if (!v && !settled) {
      return '<article class="card issue fresh"><a class="i-link" href="' + href + '">' + top +
        '<div class="q-row">' + logoHtml(it, 40) + '<div class="q-main">' + qMain + '</div></div>' + offMeta + '</a>' +
        '<div class="cv-btns">' + cvBtn(it, 'YES') + cvBtn(it, 'NO') + '</div></article>';
    }

    // 참여 완료(또는 정산된 미참여): 차분한 무채색 디밍 + 슬림 요약
    var left, right;
    if (v) {
      left = '✓ 내 촉 · <b class="pk-' + v.side + '">' + v.side + ' ' + betLabel(v) + '</b>';
      if (!settled) right = '적중 시 ' + N(v.payout) + 'P';
      else right = v.correct ? '적중 ' + sg(v.net) : '오답 ' + sg(-v.amount);
    } else {
      left = '정산 결과: <b class="pk-' + it.result + '">' + it.result + '</b>';
      right = '참여하지 않았어요';
    }
    // YES/NO 비율 바: 두 구간 사이에 2px 흰색 간격(적록색약 경계 구분)
    return '<a class="card issue taken" href="' + href + '">' + top +
      '<div class="q-row">' + logoHtml(it, 40) + '<div class="q-main">' + qMain + '</div></div>' +
      '<div class="bar2" role="img" aria-label="YES ' + p + '%, NO ' + (100 - p) + '%" style="grid-template-columns:' + p + 'fr ' + (100 - p) + 'fr"><i class="y"></i><i class="n"></i></div>' +
      '<div class="bar-lbl"><span class="y">YES ' + p + '%</span><span class="n">NO ' + (100 - p) + '%</span></div>' + offMeta +
      '<div class="sum"><span>' + left + '</span><span class="sum-r font-num">' + right + '</span></div></a>';
  }

  /* ---------- 홈: 요약 바(가용 포인트 · 대표 뱃지/순위 · 출석) + 파산 구제금 ---------- */
  function walletBar() {
    var w = Store.wallet(), ai = Store.attendInfo(), ri = Store.myRankInfo('전체'), rep = Store.repBadge();
    var mid = rep
      ? '<a class="wb-rep ' + rep.line + '" href="#/me" aria-label="내 대표 뱃지 ' + esc(rep.text) + '">' + esc(rep.text) + '</a>'
      : '<a class="wb-rep" href="#/rank">이번 주 <b>' + ri.rank + '위</b></a>';
    var att = ai.checked
      ? '<button type="button" class="wb-att done" data-action="attend-open" aria-label="출석 현황 보기">' + ic('check', 12) + '출석 완료</button>'
      : '<button type="button" class="wb-att" data-action="attend-open" aria-label="출석 체크하고 ' + ai.nextReward + '포인트 받기">출석 +' + ai.nextReward + 'P</button>';
    return '<div class="statusbar wallet" role="group" aria-label="내 포인트 현황">' +
      '<a class="wb-pts" href="#/me" aria-label="가용 포인트 ' + N(w.avail) + '포인트. 내 촉으로 이동"><i class="wb-coin" aria-hidden="true">P</i><b class="font-num">' + N(w.avail) + 'P</b></a>' +
      '<span class="sep">·</span>' + mid + att + '</div>';
  }
  function reliefBanner() {
    return Store.reliefInfo().available
      ? '<button type="button" class="relief" data-action="relief"><span>촉이 바닥났네요! 재기 지원금 <b class="font-num">+' + Store.RELIEF_AMOUNT + 'P</b> 받기</span><i aria-hidden="true">›</i></button>'
      : '';
  }
  // 홈 상단 1줄 '결과 도착' 배너: 요약 바 바로 아래. 미확인 1건(없으면 가장 최근 정산 1건), 닫은 이슈는 숨김
  function resultBanner() {
    var r = Store.latestResult();
    if (!r || r.closed) return '';
    var it = Store.issue(r.id), v = Store.myVote(r.id);
    if (!it || !v) return '';
    var win = !!v.correct;
    var res = win ? '적중 ' + sg(v.net) : '예측 실패 ' + sg(-v.amount);
    return '<div class="rbn ' + (win ? 'win' : 'lose') + '" role="group" aria-label="정산 결과 도착">' +
      '<i class="rbn-dot" aria-hidden="true"></i>' +
      '<span class="rbn-t">정산 완료 · ' + esc(it.question) + '</span>' +
      '<b class="rbn-res font-num">' + res + '</b>' +
      '<button type="button" class="rbn-open" data-action="banner-open" data-id="' + it.id + '">카드 보기</button>' +
      '<button type="button" class="rbn-x" data-action="banner-close" data-id="' + it.id + '" aria-label="결과 배너 닫기">' + ic('close', 14) + '</button></div>';
  }
  function renderHome() {
    var list = Store.issues().filter(function (i) { return !i.archived && (homeCat === '전체' || i.category === homeCat) && (!onlyNew || !Store.myVote(i.id)); });
    // 진행 중 이슈: 미참여가 위, 참여 완료가 아래 (각 그룹 내 기존 순서 유지)
    var openAll = list.filter(function (i) { return i.status === 'open'; });
    var open = openAll.filter(function (i) { return !Store.myVote(i.id); }).concat(openAll.filter(function (i) { return Store.myVote(i.id); }));
    var done = list.filter(function (i) { return i.status !== 'open'; });
    var chips = ['전체'].concat(Store.CATEGORIES).map(function (c) {
      return '<button type="button" class="chip' + (c === homeCat ? ' on' : '') + '" data-action="cat" data-cat="' + c + '" aria-pressed="' + (c === homeCat) + '">' + c + '</button>';
    }).join('');
    viewEl.className = 'view';
    viewEl.innerHTML = walletBar() + resultBanner() + reliefBanner() +
      '<div class="filters"><div class="chips" id="chips" role="group" aria-label="카테고리 필터">' + chips + '</div>' +
      '<button type="button" class="tgl' + (onlyNew ? ' on' : '') + '" role="switch" aria-checked="' + onlyNew + '" data-action="onlynew"><span class="tgl-pill"><i></i>미참여만</span></button></div>' +
      (open.length ? open.map(issueCard).join('') : '<div class="empty"><b>' + (onlyNew ? '아직 참여하지 않은 이슈가 없어요' : '진행 중인 이슈가 없어요') + '</b>' + (onlyNew ? '모든 이슈에 예측을 완료했어요' : '어드민에서 새 이슈를 추가해 보세요.') + '</div>') +
      (done.length ? '<div class="sec-title">정산 완료<small>' + done.length + '건</small></div>' + done.map(issueCard).join('') : '');
    // 활성 카테고리가 가로 스크롤 영역 안에서 보이도록 좌우 스크롤만 조정 (페이지 세로 스크롤은 건드리지 않음)
    var cEl = $('#chips'), on = cEl && cEl.querySelector('.chip.on');
    if (on) cEl.scrollLeft = Math.max(0, on.offsetLeft - (cEl.clientWidth - on.offsetWidth) / 2);
  }

  /* ---------- 상세 ---------- */
  // 한국어 조사 자동 선택: 마지막 글자의 받침 유무로 고른다 (예: josa('글로벌 예측','과','와') → '과', josa('월가 컨센서스','과','와') → '와')
  // 한글은 받침 유무, 숫자는 읽는 소리(영·일·삼·육·칠·팔 = 받침 있음), 영문은 l·m·n·r 로 끝나면 받침 있음으로 본다
  function hasBatchim(word) {
    var s = String(word).replace(/[\s.,!?)\]'"]+$/, ''), ch = s.charAt(s.length - 1), c = ch.charCodeAt(0);
    if (!ch) return false;
    if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 !== 0;
    if (/[0-9]/.test(ch)) return '013678'.indexOf(ch) >= 0;
    if (/[A-Za-z]/.test(ch)) return 'lmnrLMNR'.indexOf(ch) >= 0;
    return false;
  }
  function josa(word, withBatchim, without) { return hasBatchim(word) ? withBatchim : without; }
  // 인간 지표(똥촉) 시그널 행: 이슈별 'TOP 10 픽' 비중 (재미용 가상 데이터). 데이터가 있을 때만 그린다
  function hmRow(it) {
    if (!it.hm) return '';
    return '<div class="sc-row hm"><span class="sc-l">' + ic('zap', 15) + '<span>인간 지표 TOP 10</span></span>' +
      '<span class="sc-r"><b class="sc-v font-num">' + it.hm.side + ' ' + it.hm.pct + '%</b><span class="sc-hint">반대로 가면 꿀?</span></span></div>';
  }
  function deltaInfo(it) {
    var s = it.series, d = s[s.length - 1].p - s[0].p;
    return { v: d, txt: (d >= 0 ? '▲ ' : '▼ ') + Math.abs(d).toFixed(1) + '%p', cls: d >= 0 ? 'up' : 'down',
      aria: '최근 24시간 ' + Math.abs(d).toFixed(1) + '퍼센트포인트 ' + (d >= 0 ? '상승' : '하락') };
  }
  // 마감 시각 짧은 표기: '12.19(토) 21:30'
  function fmtDeadline(t) {
    var d = new Date(t), w = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return (d.getMonth() + 1) + '.' + d.getDate() + '(' + w + ') ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  // 단일 통합 현황 카드: ① YES/NO 비율(항상) + ② 공식 예상 마커 핀(공식 예상이 있을 때만)
  //  + ③ 하단 비교 행(공식 예상 행 / 인간 지표 행 — 데이터가 있는 것만, 둘 다 없으면 구분선과 영역 자체를 그리지 않음)
  function statusCard(it, anim) {
    var p = Store.probInt(it), n = 100 - p, hasOff = hasOfficial(it), bc = anim ? ' bump' : '';
    var o = hasOff ? Math.round(it.officialProb) : 0, name = hasOff ? offShort(it.officialLabel) : '';
    var pin = hasOff ? '<i class="sc-pin" style="left:' + o + '%" title="' + esc(name) + ' YES ' + o + '%" aria-hidden="true"></i>' : '';
    var rows = '';
    if (hasOff) {
      var diff = p - o, ad = Math.abs(diff);
      var tag = ad === 0 ? '유저 촉과 일치' : '촉 유저 ' + (diff > 0 ? '+' : '−') + ad + '%p ' + (diff > 0 ? '우세' : '열세');
      var say = ad === 0 ? '같은 비율이에요' : '퍼센트포인트 ' + (diff > 0 ? '높아요' : '낮아요');
      rows += '<div class="sc-row off" role="group" aria-label="' + esc(name) + ' YES ' + o + '퍼센트. 촉 유저는 ' + esc(name) + josa(name, '과', '와') + ' ' + (ad === 0 ? '' : ad + ' ') + say + '">' +
        '<span class="sc-l"><i class="sc-pin-ic" aria-hidden="true"></i><span class="sc-nm">' + esc(name) + '</span></span>' +
        '<span class="sc-r"><b class="sc-v font-num">YES ' + o + '%</b><span class="sc-tag font-num">' + tag + '</span></span></div>';
    }
    rows += hmRow(it);
    return '<section class="card status-card" aria-label="현재 참여 현황">' +
      '<div class="sc-top">현재 참여 현황 · 총 <b class="font-num">' + N(Store.participants(it)) + '명</b> 참여</div>' +
      '<div class="sc-nums font-num" role="group" aria-label="YES ' + p + '퍼센트, NO ' + n + '퍼센트">' +
      '<span class="sc-y' + bc + '" id="d-prob">YES ' + p + '%</span><span class="sc-n' + bc + '">NO ' + n + '%</span></div>' +
      '<div class="sc-barwrap">' + pin + '<div class="sc-bar" role="img" aria-label="YES ' + p + '%, NO ' + n + '%" style="grid-template-columns:' + p + 'fr ' + n + 'fr"><i class="y"></i><i class="n"></i></div></div>' +
      (rows ? '<div class="sc-rows">' + rows + '</div>' : '') + '</section>';
  }
  // 댓글: 닉네임 옆에 ① 이 이슈의 참여 포지션·금액 뱃지 ② 이 카테고리의 네임드 뱃지
  function commentsHtml(it) {
    var v = Store.myVote(it.id), find = Store.titleFinder();
    var form = v
      ? '<form class="cm-form" data-form="comment" data-id="' + it.id + '"><input name="text" maxlength="60" placeholder="한 줄 근거를 남겨보세요 (60자)" autocomplete="off" aria-label="한 줄 근거"><button type="submit">등록</button></form>' +
        '<div class="cm-as">내 포지션 <span class="pos-badge ' + v.side + '">' + esc(posText(v)) + '</span>' + josa(posText(v), '이', '가') + ' 댓글에 함께 표시돼요</div>'
      : '<div class="cm-lock">예측을 완료하면 한 줄 근거를 남길 수 있어요</div>';
    var items = it.comments.map(function (c) {
      var pos = '<span class="pos-badge ' + c.side + '">' + esc(posText(c)) + '</span>';
      return '<li class="cm-item"><div class="cm-meta"><b>' + esc(c.nick) + '</b>' + (c.me ? '<span class="cm-me">나</span>' : '') + pos + titleBadge(find(c.nick, it.category)) + '<span class="t">' + Store.fmtAgo(c.t) + '</span></div><div class="cm-txt">' + esc(c.text) + '</div></li>';
    }).join('');
    // 외곽 박스 없이 화이트 캔버스 위에 직접 배치 (댓글 사이만 1px 구분선)
    return '<div class="sec-title cm-title">한 줄 근거<small>' + it.comments.length + '개</small></div>' +
      '<div class="cm-body">' + form + (items ? '<ul>' + items + '</ul>' : '<div class="empty">아직 근거가 없어요</div>') + '</div>';
  }
  // 정산 완료 이슈 + 내 참여 기록: YES/NO 버튼 자리에 9:16 인증 카드 직통 공유 CTA
  function resultCtaHtml(it, v) {
    var win = !!v.correct;
    return '<div class="votebar"><div class="vote-hint font-num">정산 완료 · ' + it.result + ' 확정 · 내 촉 ' + v.side + ' ' + betLabel(v) + ' · ' + (win ? '적중 ' + sg(v.net) : '예측 실패 ' + sg(-v.amount)) + '</div>' +
      '<button type="button" class="share-cta ' + (win ? 'win' : 'lose') + '" data-action="' + (win ? 'card' : 'flop') + '" data-id="' + it.id + '">' + ic('share', 18) + (win ? '내 적중 카드 공유하기' : '내 똥촉 카드 공유하기') + '</button></div>';
  }
  function voteBarHtml(it) {
    var v = Store.myVote(it.id), m = Store.me(), w = Store.wallet();
    if (it.status === 'settled' && v) return resultCtaHtml(it, v); // 정산 완료 + 내 참여 기록 → 인증 카드 직통 공유 CTA
    if (it.status === 'settled') {
      var extra = v ? (v.correct ? '<button class="btn" data-action="card" data-id="' + it.id + '">인증 카드</button>' : '<button class="btn flop" data-action="flop" data-id="' + it.id + '">' + ic('zap', 15) + '인증 카드</button>') : '<div class="vd-r">미참여</div>';
      return '<div class="votebar"><div class="vote-done"><div class="vd-ic ' + it.result + '">' + (it.result === 'YES' ? 'Y' : 'N') + '</div><div class="vd-t"><b>정산 완료 · ' + it.result + ' 확정</b><span class="font-num">' + (v ? '내 촉 ' + v.side + ' ' + betLabel(v) + (v.correct ? ' · 적중 ' + sg(v.net) : ' · 오답 ' + sg(-v.amount)) : '이 이슈에는 참여하지 않았어요') + '</span></div>' + extra + '</div></div>';
    }
    if (v) {
      return '<div class="votebar"><div class="vote-done"><div class="vd-ic ' + v.side + '">✓</div><div class="vd-t"><b>내 촉 · ' + v.side + ' <span class="font-num">' + betLabel(v) + '</span></b><span class="font-num">당시 ' + v.prob + '% · 적중 시 ' + N(v.payout) + 'P 수령 (' + sg(v.payout - v.amount) + ')</span></div><div class="vd-r">결과 대기<br><span class="streak-o">' + ic('streak3', 12) + ' ' + (m.streak + 1) + '연승 도전</span></div></div></div>';
    }
    if (Store.isClosed(it)) return '<div class="votebar"><div class="vote-done"><div class="vd-ic" style="background:#C4C7CE">' + ic('clock', 22) + '</div><div class="vd-t"><b>투표 마감</b><span>정산 결과를 기다리고 있어요</span></div></div></div>';
    return '<div class="votebar"><div class="vote-hint">가용 <b class="font-num">' + N(w.avail) + 'P</b> · 적중 시 <b>' + (m.streak + 1) + '연속 적중</b></div>' +
      '<div class="vote-btns"><button class="vbtn yes" data-action="bet" data-id="' + it.id + '" data-side="YES"><span class="vl">YES <b>' + Store.sideProb(it, 'YES') + '%</b></span><span class="vp">100P → ' + Store.pointsFor(it, 'YES') + 'P</span></button>' +
      '<button class="vbtn no" data-action="bet" data-id="' + it.id + '" data-side="NO"><span class="vl">NO <b>' + Store.sideProb(it, 'NO') + '%</b></span><span class="vp">100P → ' + Store.pointsFor(it, 'NO') + 'P</span></button></div></div>';
  }
  /* 상세 전용 헤더: 뒤로가기 대상/라벨 + 스크롤 시 질문 타이틀 노출 */
  function setDetailBar(fromMe, question) {
    dbBack.setAttribute('href', fromMe ? '#/me' : '#/home');
    dbBack.setAttribute('aria-label', fromMe ? '내 촉으로 돌아가기' : '홈으로 돌아가기');
    dbBackLabel.textContent = fromMe ? '내 촉' : '홈';
    dbTitle.textContent = question || '';
    dbTitle.classList.remove('show');
  }
  function updateDetailTitle() {
    if (curPage !== 'issue') return;
    var q = $('.d-q');
    var past = !!q && q.getBoundingClientRect().bottom < 54 + 4; // 질문이 고정 헤더 뒤로 넘어갔는지
    dbTitle.classList.toggle('show', past);
  }
  window.addEventListener('scroll', updateDetailTitle, { passive: true });

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    return new Promise(function (resolve) {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { resolve(true); }, function () { resolve(legacyCopy(text)); });
      } else resolve(legacyCopy(text));
    });
  }
  function shareIssue() {
    if (!detailId) return;
    var url = location.href.split('#')[0] + '#/issue/' + detailId;
    copyText(url).then(function (ok) {
      if (ok) toast('이슈 링크가 복사됐어요', '', 'dark', 2200);
      else toast('링크 복사에 실패했어요', '주소창의 링크를 직접 복사해 주세요', 'error');
    });
  }

  function renderDetail(id) {
    var it = Store.issue(id);
    detailId = id;
    if (!it) {
      detailId = null; setDetailBar(false, '');
      viewEl.className = 'view detail'; viewEl.innerHTML = '<div class="empty"><b>이슈를 찾을 수 없어요</b><a class="btn" href="#/home" style="margin-top:12px">홈으로</a></div>'; return;
    }
    var anim = pendingAnim && pendingAnim.id === id ? pendingAnim : null;
    pendingAnim = null;
    viewEl.className = 'view detail';
    // 진입한 위치에 따라 돌아갈 곳과 버튼 텍스트가 달라짐 (기억된 맥락이 없는 직접 진입은 홈)
    var fromMe = navCtx && navCtx.from === 'me';
    setDetailBar(fromMe, it.question); // 상단 고정 헤더의 뒤로가기 버튼/중앙 제목 갱신
    viewEl.innerHTML =
      '<div class="d-top">' +
      // 메타(카테고리 · 남은 시간 · 마감 일시)는 질문 위 한 곳에만 표시. 현황 카드에는 남은 시간을 다시 쓰지 않는다
      '<div class="d-meta"><span class="cat">' + it.category + '</span>' +
      (it.status === 'settled' ? '<span class="dot" aria-hidden="true">·</span><span class="done-chip">정산 완료 · ' + it.result + ' 확정</span>'
        : '<span class="dot" aria-hidden="true">·</span><span>' + Store.fmtRemain(it.closesAt - Date.now()) + '</span><span class="dot" aria-hidden="true">·</span><span class="font-num">' + fmtDeadline(it.closesAt) + ' 마감</span>') + '</div>' +
      '<div class="d-head">' + logoHtml(it, 44) + '<h1 class="d-q">' + esc(it.question) + '</h1></div>' +
      '</div>' + statusCard(it, anim) +
      '<p class="d-note">정산 기준 · ' + esc(it.criteria) + '</p>' +
      '<div id="comments" class="cm-wrap">' + commentsHtml(it) + '</div>' +
      '<div id="votebar-slot">' + voteBarHtml(it) + '</div>';
  }

  /* ---------- 랭킹 ---------- */
  function cdParts(ms) {
    ms = Math.max(0, ms);
    var s = Math.floor(ms / 1000);
    return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
  }
  function pad(n) { return ('0' + n).slice(-2); }
  function cdHtml(ms) {
    var c = cdParts(ms);
    function box(v, l) { return '<div class="cd-box"><span class="num">' + v + '</span><small>' + l + '</small></div>'; }
    return box(c.d, '일') + '<span class="cd-sep">:</span>' + box(pad(c.h), '시간') + '<span class="cd-sep">:</span>' + box(pad(c.m), '분') + '<span class="cd-sep">:</span>' + box(pad(c.s), '초');
  }
  // 주간 랭킹 2분할 세그먼트: 신의 촉(고수) / 인간 지표(똥촉)
  function rankSeg() {
    function b(key, label, extra) {
      return '<button type="button" role="tab" class="' + (rankTab === key ? 'on ' : '') + key + '" aria-selected="' + (rankTab === key) + '" data-action="rktab" data-tab="' + key + '">' + extra + label + '</button>';
    }
    return '<div class="seg rk-seg" role="tablist" aria-label="랭킹 종류">' + b('god', '신의 촉 (고수)', '') + b('flop', '인간 지표 (똥촉)', ic('zap', 14)) + '</div>';
  }
  // 카테고리 필터 칩 (컴팩트)
  function rankChips() {
    return '<div class="rk-chips" role="group" aria-label="랭킹 분야 필터">' + ['전체'].concat(Store.CATEGORIES).map(function (c) {
      return '<button type="button" class="chip rkc' + (rankTab === 'flop' ? ' vio' : '') + (c === rankCat ? ' on' : '') + '" data-action="rkcat" data-cat="' + c + '" aria-pressed="' + (c === rankCat) + '">' + c + '</button>';
    }).join('') + '</div>';
  }
  // 상단 강조: 분야별 1위 '제왕' / '공식 인간지표'
  function champHtml() {
    var god = rankTab === 'god', line = god ? 'god' : 'human', names = god ? Store.GOD_TITLE : Store.HUMAN_TITLE, mark = god ? ic('streak5', 12) : ic('refresh', 12);
    function sub(h) {
      if (!h) return '';
      return god ? '순수익 ' + sg(h.net) + ' · 적중률 ' + Math.round(h.hit / h.n * 100) + '%' : '반대 적중률 ' + h.rev + '% · ' + h.n + '회 중 ' + (h.n - h.hit) + '회 빗나감';
    }
    if (rankCat === '전체') {
      return '<div class="champs ' + line + '" role="list" aria-label="분야별 1위">' + Store.CATEGORIES.map(function (c) {
        var h = Store.titleHolder(line, c);
        return '<button type="button" class="champ ' + line + '" role="listitem" data-action="rkcat" data-cat="' + c + '"><small>' + mark + ' ' + names[c] + '</small><b>' + (h ? esc(h.nick) + (h.me ? ' <em class="me-tag">나</em>' : '') : '공석') + '</b></button>';
      }).join('') + '</div>';
    }
    var hh = Store.titleHolder(line, rankCat);
    return '<div class="champ-hero ' + line + '"><div class="ch-ic" aria-hidden="true">' + mark + '</div><div class="ch-tx"><small>' + names[rankCat] + ' · 현재 1위</small>' +
      (hh ? '<b>' + esc(hh.nick) + (hh.me ? '<em class="me-tag">나</em>' : '') + '</b><span class="font-num">' + sub(hh) + '</span>'
          : '<b>아직 주인이 없어요</b><span>' + rankCat + ' 분야 ' + Store.TITLE_MIN + '회 이상 정산하면 도전할 수 있어요</span>') + '</div></div>';
  }
  function godRows() {
    var all = Store.godRanking(rankCat), top = all.slice(0, 20), meRow = all.filter(function (r) { return r.me; })[0];
    if (meRow && meRow.rank > 20) top.push(meRow);
    return top.map(function (r, i) {
      var cls = 'rk-row' + (r.rank <= 3 ? ' t' + r.rank : '') + (r.me ? ' me' : '') + (i === 20 ? ' gap' : '');
      return '<li class="' + cls + '"><div class="rk-no num">' + r.rank + '</div>' +
        '<div class="rk-nick"><span class="nm">' + esc(r.nick) + (r.me ? '<em class="me-tag">나</em>' : '') + '</span>' + titleBadge(r.title) + '</div>' +
        '<div class="rk-hit font-num">' + (r.n ? '적중 ' + Math.round(r.hit / r.n * 100) + '%' : '–') + '</div>' +
        '<div class="rk-pts num' + (r.net < 0 ? ' neg' : '') + '">' + (r.net > 0 ? '+' : (r.net < 0 ? '−' : '')) + N(Math.abs(r.net)) + '<small>P</small></div></li>';
    }).join('');
  }
  function flopRows() {
    var rows = Store.humanRanking(rankCat);
    if (!rows.length) return '<div class="empty"><b>아직 인간 지표가 없어요</b>' + (rankCat === '전체' ? '' : rankCat + ' ') + '3회 이상 정산 + 오답률 60% 이상이면 이 명단에 올라요.</div>';
    return '<ul class="fl-list">' + rows.slice(0, 20).map(function (r) {
      return '<li class="fl-row' + (r.rank <= 3 ? ' t' + r.rank : '') + '"><div class="fl-no num">' + r.rank + '</div>' +
        '<div class="fl-main"><b>' + esc(r.nick) + (r.me ? '<em class="me-tag">나</em>' : '') + '</b>' + titleBadge(r.title) + '<span>' + ic('refresh', 12) + r.n + '회 중 ' + (r.n - r.hit) + '회 빗나감</span></div>' +
        '<div class="fl-rev"><small>반대 적중</small><b class="num">' + r.rev + '<i>%</i></b></div></li>';
    }).join('') + '</ul>';
  }
  function renderRank() {
    var ri = Store.myRankInfo(rankCat), end = Store.weeklyDeadline(), god = rankTab === 'god';
    var cnt = god ? Store.godRanking(rankCat).length : Store.humanRanking(rankCat).length;
    viewEl.className = god ? 'view has-bar' : 'view';
    viewEl.innerHTML =
      '<div class="rank-banner"><svg class="deco" aria-hidden="true" viewBox="0 0 300 120" preserveAspectRatio="none"><path d="M0 100 L40 84 L80 92 L120 62 L160 70 L200 38 L240 48 L300 14" fill="none" stroke="#2F8BFF" stroke-opacity=".55" stroke-width="2.5"/><path d="M0 100 L40 84 L80 92 L120 62 L160 70 L200 38 L240 48 L300 14 L300 120 L0 120Z" fill="#2F8BFF" fill-opacity=".08"/></svg>' +
      '<div class="rb-in"><div class="rb-eye"><i></i>WEEKLY BATTLE</div><div class="rb-title">이번 주 승부 마감까지</div>' +
      '<div class="cd" id="cd">' + cdHtml(end - Date.now()) + '</div>' +
      '<div class="prize"><div><em>1위</em>주말 영화 예매권 2매</div><div><em>2~3위</em>커피 쿠폰</div></div>' +
      '<div style="font-size:11px;color:#7F8AB0;margin-top:10px">매주 일요일 밤 23:59 마감 · 월요일 0시 초기화 · 순위는 예측 순수익 기준(출석·구제금 제외)</div></div></div>' +
      '<div class="sec-title">주간 랭킹<small>' + cnt + '명</small></div>' + rankSeg() + rankChips() + champHtml() +
      (god ? '<ul class="rk-list" id="rk-panel" role="tabpanel">' + godRows() + '</ul>' +
        '<p class="fl-foot">분야 타이틀은 해당 분야 ' + Store.TITLE_MIN + '회 이상 정산 + 순수익 TOP 3에게 주어져요.</p>'
        : '<div id="rk-panel" role="tabpanel"><div class="fl-note">' + ic('zap', 15) + '<span>적중률이 낮을수록 빛나는 명예의 전당 · 이분들 반대로 가면 꿀</span></div>' + flopRows() + '<p class="fl-foot">재미용 가상 데이터예요. 실제 투자·금융 조언이 아니에요.</p></div>') +
      (!god ? '' : '<div class="myrankbar"><div class="mr-rank num">' + ri.rank + '<small>위</small></div>' +
      '<div class="mr-mid"><b>내 ' + (rankCat === '전체' ? '' : rankCat + ' ') + '순수익 ' + sg(ri.net) + '</b><br>' + (ri.n === 0 ? '아직 정산 기록이 없어요' : (ri.rank === 1 ? '현재 1위! 선두를 지켜요' : esc(ri.aboveNick) + ' 님이 바로 위')) + '</div>' +
      '<div class="mr-gap">' + (ri.rank === 1 ? '<b>1위</b>' : '앞지르기까지<b>+' + N(ri.gap) + 'P</b>') + '</div></div>');
    var cd = $('#cd');
    timers.push(setInterval(function () { if (cd.isConnected) cd.innerHTML = cdHtml(end - Date.now()); }, 1000));
  }

  /* ---------- 내 촉 ---------- */
  // 정산 완료 항목: 항목 전체 탭 + 우측 하단 명시적 [인증 카드] 버튼 (버튼 안에 버튼을 중첩하지 않도록 article 구조)
  function predCard(it, v) {
    if (it.status !== 'settled') return predCardBtn(it, v);
    var win = !!v.correct, act = win ? 'card' : 'flop', unseen = !Store.isSeen(it.id);
    var res = win ? '<span class="res win">적중</span>' : '<span class="res lose">오답</span>';
    var pts = win ? '<span class="pts num win">' + sg(v.net) + '</span>' : '<span class="pts num lose">' + sg(-v.amount) + '</span>';
    var hint = win ? (v.beatOfficial ? esc(offShort(it.officialLabel)) + ' 이김' : '') : ic('zap', 13) + '반대 적중 ' + Store.reverseRate(v) + '%';
    return '<article class="card pred pc' + (win ? '' : ' flop') + '" data-action="' + act + '" data-id="' + it.id + '">' +
      '<div class="pred-top"><span><span class="badge c-' + it.category + '">' + it.category + '</span>' + (unseen ? '<i class="alert-dot new-dot" role="img" aria-label="확인하지 않은 결과"></i>' : (freshIds.indexOf(it.id) >= 0 ? '<span class="new-tag">NEW</span>' : '')) + '</span><span>' + Store.fmtAgo(v.t) + ' 예측</span></div>' +
      '<div class="pred-q">' + esc(it.question) + '</div>' +
      '<div class="pred-bot"><span><span class="mine-chip font-num ' + v.side + '">' + v.side + ' · ' + (v.allin ? '전액 참여 ' : '') + N(v.amount) + 'P</span> <span class="muted">· 당시 ' + v.prob + '%</span> ' + res + '</span>' + pts + '</div>' +
      '<div class="pc-foot"><span class="share-hint' + (win ? '' : ' flop') + '">' + hint + '</span>' +
      '<button type="button" class="pc-share' + (win ? '' : ' flop') + '" data-action="' + act + '" data-id="' + it.id + '" aria-label="' + (win ? '적중' : '똥촉') + ' 인증 카드 열기">' + ic('share', 13) + '인증 카드</button></div></article>';
  }
  function predCardBtn(it, v) {
    var settled = it.status === 'settled';
    var res = !settled ? '<span class="res wait">결과 대기</span>' : (v.correct ? '<span class="res win">적중</span>' : '<span class="res lose">오답</span>');
    var pts = !settled ? '<span class="pts num">' + N(v.payout) + 'P <small class="muted" style="font-size:11px">수령 예상</small></span>' : (v.correct ? '<span class="pts num win">' + sg(v.net) + '</span>' : '<span class="pts num lose">' + sg(-v.amount) + '</span>');
    var wrong = settled && !v.correct;
    var cls = 'card pred' + (wrong ? ' flop' : '');
    return '<button class="' + cls + '" data-action="' + (settled ? (v.correct ? 'card' : 'flop') : 'goto') + '" data-id="' + it.id + '">' +
      '<div class="pred-top"><span><span class="badge c-' + it.category + '">' + it.category + '</span></span><span>' + Store.fmtAgo(v.t) + ' 예측</span></div>' +
      '<div class="pred-q">' + esc(it.question) + '</div>' +
      '<div class="pred-bot"><span><span class="mine-chip font-num ' + v.side + '">' + v.side + ' · ' + (v.allin ? '전액 참여 ' : '') + N(v.amount) + 'P</span> <span class="muted">· 당시 ' + v.prob + '%</span> ' + res + '</span>' + pts + '</div>' +
      (settled && v.correct ? '<div class="share-hint">' + ic('share', 13) + '탭하여 적중 인증 카드 만들기' + (v.beatOfficial ? ' · ' + esc(offShort(it.officialLabel)) + ' 이김' : '') + '</div>' : '') +
      (wrong ? '<div class="share-hint flop">' + ic('zap', 13) + '탭하여 인간 지표(똥촉) 인증 카드 보기 · 반대 적중 ' + Store.reverseRate(v) + '%</div>' : '') + '</button>';
  }
  function renderMe() {
    var m = Store.me(), w = Store.wallet(), hr = Store.hitRate(), total = m.vsWins + m.vsLosses;
    var wpct = total ? Math.round(m.vsWins / total * 100) : 50;
    var verdict = m.vsWins > m.vsLosses ? '내 촉 우세' : (m.vsWins < m.vsLosses ? '공식 예상 우세' : '팽팽한 접전');
    var mine = Store.issues().filter(function (i) { return Store.myVote(i.id); });
    var prog = mine.filter(function (i) { return i.status !== 'settled'; });
    var done = mine.filter(function (i) { return i.status === 'settled'; }).sort(function (a, b) { return Store.myVote(b.id).t - Store.myVote(a.id).t; });
    var shown = meTab === 'progress' ? prog : done;
    var unseenN = Store.unseenResults().length; // 미확인 정산 결과 건수 (힌트 바 · 세그먼트 탭 닷 · 항목 닷 · 하단 탭 닷이 같은 값을 공유)

    // 보유 뱃지: 카테고리 타이틀 + 달성형(카테고리 3연승 · 역지표 각성) + 일반 달성
    var cats = Store.catSummary(), titles = Store.myTitles(), ach = Store.achievements(), earned = [];
    titles.forEach(function (t) { earned.push(titleBadge(t)); });
    cats.forEach(function (c) {
      if (c.streak3) earned.push('<span class="ti-badge ach">' + c.cat + ' 3연승</span>');
      if (c.rev) earned.push('<span class="ti-badge human">' + c.cat + ' 역지표 각성</span>');
    });
    ach.forEach(function (a) { if (a.got) earned.push('<span class="ti-badge ach">' + esc(a.name) + '</span>'); });
    var catRows = cats.map(function (c) {
      var status = c.god ? '타이틀 보유' : (c.human ? '타이틀 보유' : (c.n < Store.TITLE_MIN ? '타이틀까지 ' + (Store.TITLE_MIN - c.n) + '회' : '순위 도전 중'));
      return '<li class="cs-row"><span class="badge c-' + c.cat + '">' + c.cat + '</span><span class="cs-main">정산 ' + c.n + '회 · 적중 ' + c.hit + '/' + c.n + '<small>' + status + '</small></span>' +
        '<b class="num' + (c.net < 0 ? ' neg' : (c.net > 0 ? ' pos' : '')) + '">' + sg(c.net) + '</b></li>';
    }).join('');
    var achGrid = ach.map(function (b) {
      return '<div class="bd' + (b.got ? '' : ' lock') + '"><span class="ic">' + icon(b.key) + '</span><b>' + b.name + '</b><small>' + (b.got ? '획득 완료' : b.cur + '/' + b.need + ' · ' + b.desc) + '</small></div>';
    }).join('');
    viewEl.className = 'view';
    viewEl.innerHTML =
      (unseenN > 0 ? '<button type="button" class="me-hint" data-action="me-hint" aria-label="확인하지 않은 정산 결과 ' + unseenN + '건, 바로 보기"><i class="alert-dot" aria-hidden="true"></i><span class="mh-t">확인하지 않은 정산 결과 <b class="font-num">' + unseenN + '</b>건</span><span class="mh-go">바로 보기' + ic('chevR', 14) + '</span></button>' : '') +
      '<div class="card"><div class="profile"><div class="pf-av">' + esc(m.nick.charAt(0)) + '</div><div><div class="pf-name">' + esc(m.nick) + '</div><div class="pf-sub">촉이 좋은 예측러 · 누적 ' + m.settledCount + '건 정산</div></div></div>' +
      '<div class="as-grid" role="group" aria-label="내 포인트 자산">' +
      '<div class="as-cell"><small>가용 포인트</small><div class="num">' + N(w.avail) + '<span>P</span></div><em>참여 가능</em></div>' +
      '<div class="as-cell"><small>예측 중 포인트</small><div class="num">' + N(w.locked) + '<span>P</span></div><em>미정산 ' + prog.length + '건</em></div>' +
      '<div class="as-cell"><small>예측 순수익</small><div class="num ' + (w.net > 0 ? 'pos' : (w.net < 0 ? 'neg' : '')) + '">' + sg(w.net).replace('P', '') + '<span>P</span></div><em>정산 손익 합계</em></div></div>' +
      '<div class="as-note">총 자산 <b class="font-num">' + N(w.total) + 'P</b> · 출석·구제금 보너스 <b class="font-num">' + N(w.bonus) + 'P</b>는 랭킹에 반영되지 않아요</div>' +
      '<div class="pf-grid">' +
      '<div class="pf-cell yes"><small>전체 적중률</small><div class="num">' + hr + '<span>%</span></div></div>' +
      '<div class="pf-cell hot"><small>현재 / 최고 연승</small><div class="num">' + ic('streak3', 16) + m.streak + '<span>/ ' + m.best + '연승</span></div></div></div></div>' +
      // vs 공식 예상 대결 전적: 프로필 요약 카드 바로 아래(최상단 영역)
      '<div class="card vs-top" style="margin-top:12px"><div class="vs-head"><h3>vs 공식 예상 대결 전적</h3><span class="muted" style="font-size:11px">글로벌 예측·시장 등</span></div>' +
      '<div class="vs-score"><span class="num w">' + m.vsWins + '승</span><span class="num l">' + m.vsLosses + '패</span><span class="tag">· ' + verdict + '</span></div>' +
      '<div class="vs-bar"><i class="w" style="width:' + wpct + '%"></i><i class="l" style="width:' + (100 - wpct) + '%"></i></div>' +
      '<div class="vs-note">내가 맞히고 공식 예상이 틀리면 승, 반대면 패로 기록돼요.</div></div>' +
      '<div class="sec-title">내 뱃지<small>' + earned.length + '개 보유</small></div>' +
      '<div class="card" style="padding:14px 16px">' +
      (earned.length ? '<div class="my-badges">' + earned.join('') + '</div>' : '<div class="cm-lock" style="margin:0 0 4px">아직 획득한 뱃지가 없어요. 한 분야에서 ' + Store.TITLE_MIN + '회 이상 정산하면 타이틀에 도전할 수 있어요.</div>') +
      '<ul class="cs-list">' + catRows + '</ul></div>' +
      '<div class="sec-title">달성형 뱃지<small>' + ach.filter(function (b) { return b.got; }).length + '/' + ach.length + '</small></div><div class="badges">' + achGrid + '</div>' +
      '<div class="sec-title" id="me-records">내 예측 기록</div>' +
      '<div class="seg"><button class="' + (meTab === 'progress' ? 'on' : '') + '" data-action="metab" data-tab="progress">진행 중인 예측 (' + prog.length + ')</button><button class="' + (meTab === 'done' ? 'on' : '') + '" data-action="metab" data-tab="done"><span class="seg-lb">정산 완료된 예측 (' + done.length + ')' + (unseenN > 0 ? '<i class="alert-dot seg-dot" role="img" aria-label="확인하지 않은 결과 있음"></i>' : '') + '</span></button></div>' +
      '<div id="me-list">' + (shown.length ? shown.map(function (i) { return predCard(i, Store.myVote(i.id)); }).join('') :
        '<div class="empty"><b>' + (meTab === 'progress' ? '진행 중인 예측이 없어요' : '정산 완료된 예측이 없어요') + '</b>' + (meTab === 'progress' ? '홈에서 이슈를 골라 YES/NO와 금액을 선택해 보세요.' : '어드민에서 이슈를 정산하면 여기에 쌓여요.') + '</div>') + '</div>';
    meRenderAt = Date.now();
    armMeObserver();
  }

  /* ---------- '내 촉' 미확인 정산 결과 일괄 읽음 ---------- */
  // 읽음 처리 시점은 3가지뿐: ① [바로 보기 ›] 클릭 ② '정산 완료된 예측' 탭 직접 클릭 ③ 유저가 직접 스크롤해 목록 영역이 화면에 노출될 때.
  // 탭 진입 시 자동 탭 전환만으로는 절대 읽음 처리하지 않는다.
  function markAllSeenBatch() {
    var ids = Store.unseenResults();
    if (!ids.length) return false;
    ids.forEach(function (id) { Store.markSeen(id); }); // seenResultIds 에 일괄 추가·저장
    freshIds = ids.slice();                              // 방금 읽음 처리된 항목 → 이 화면에 머무는 동안만 NEW 배지(메모리)
    refreshTabDot();
    if (curPage === 'me') route(true);                   // 힌트 바 · 세그먼트 닷 · 목록 닷 · 하단 탭 닷 즉시 소거 + NEW 배지 표시
    return true;
  }
  // 목록 영역(#me-list)이 하단 탭바에 가려지는 90px을 제외한 화면 안에 있는지 직접 계산 (IntersectionObserver 미지원/지연 시 보조)
  function listInView() {
    var l = $('#me-list');
    if (!l) return false;
    var r = l.getBoundingClientRect();
    return r.height > 0 && r.top < window.innerHeight - 90 && r.bottom > 0;
  }
  function maybeMarkOnView() {
    if (curPage === 'me' && meTab === 'done' && meArmed && (meVisible || listInView())) markAllSeenBatch();
  }
  // '정산 완료된 예측' 목록 영역(#me-list) 노출 감지. 목록이 보일 때만, 그리고 유저가 직접 스크롤/휠/터치/키 입력을 한 뒤에만 작동
  function armMeObserver() {
    if (meIO) { meIO.disconnect(); meIO = null; }
    meVisible = false;
    var list = $('#me-list');
    if (!list || meTab !== 'done' || !Store.unseenResults().length || !('IntersectionObserver' in window)) return;
    meIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { meVisible = e.isIntersecting; });
      maybeMarkOnView();
    }, { rootMargin: '0px 0px -90px 0px', threshold: 0.05 }); // 하단 탭바에 가려지는 영역 제외
    meIO.observe(list);
  }
  function userScrollIntent() { if (curPage === 'me' && !meArmed) { meArmed = true; maybeMarkOnView(); } }
  window.addEventListener('wheel', userScrollIntent, { passive: true });
  window.addEventListener('touchmove', userScrollIntent, { passive: true });
  window.addEventListener('keydown', function (e) { if (/^(PageDown|PageUp|End|Home| |ArrowDown|ArrowUp)$/.test(e.key) && !modalRoot.firstChild) userScrollIntent(); });
  // 렌더 직후(자동 스크롤 복원 등)에 발생하는 scroll 은 유저 입력으로 보지 않는다
  window.addEventListener('scroll', function () {
    if (curPage !== 'me' || Date.now() - meRenderAt <= 600) return;
    meArmed = true; maybeMarkOnView(); // 렌더 600ms 이후의 스크롤 = 유저 스크롤 → 목록이 화면에 들어와 있으면 일괄 읽음
  }, { passive: true });

  /* ---------- 모달: 출석 체크 ---------- */
  function attendInner() {
    var ai = Store.attendInfo(), cells = '', i, st, rw;
    for (i = 1; i <= 7; i++) {
      st = i <= ai.doneUpTo ? 'done' : (ai.nextPos === i ? 'today' : '');
      rw = Store.STAMP[i];
      cells += '<li class="stamp ' + st + (rw > 100 ? ' big' : '') + '"><span class="sd">' + i + '일</span><span class="si" aria-hidden="true">' + (st === 'done' ? ic('check', 16) : (rw > 100 ? '+' : 'P')) + '</span><span class="sr font-num">+' + rw + 'P</span></li>';
    }
    var sub = ai.checked ? '오늘 출석 완료 · 연속 ' + ai.streak + '일째' : (ai.streak ? '연속 ' + ai.streak + '일째 · 오늘은 ' + ai.nextPos + '일차' : '오늘부터 출석 도장을 찍어요');
    return '<div class="at-h"><div><h2>출석 체크</h2><p>' + sub + '</p></div><button type="button" class="x" data-action="modal-close" aria-label="출석 체크 닫기">✕</button></div>' +
      '<ol class="stamps" aria-label="7일 연속 출석 스탬프">' + cells + '</ol>' +
      '<div class="at-rule font-num">매일 +100P · 3일 연속 +150P · 7일 연속 +300P</div>' +
      (ai.checked
        ? '<button type="button" class="btn block at-done" disabled>오늘 출석 완료 ✓</button>'
        : '<button type="button" class="btn yes block" data-action="attend-go">출석하고 +' + ai.nextReward + 'P 받기</button>') +
      '<p class="at-note">출석 보너스는 가용 포인트에만 더해지고, 주간 랭킹(예측 순수익)에는 반영되지 않아요.</p>';
  }
  function openAttend() {
    closeModal();
    modalRoot.innerHTML = '<div class="modal center" data-action="modal-bg"><div class="attend" role="dialog" aria-modal="true" aria-label="출석 체크" id="att-body">' + attendInner() + '</div></div>';
    document.body.classList.add('lock');
  }

  /* ---------- 모달: 참여 포인트 선택 바텀시트 (홈·상세 공통) ---------- */
  function betAmount() {
    var av = Store.wallet().avail, k = betCtx.key;
    if (k === 'all') return av;
    var n = parseInt(String(k).slice(1), 10);
    return n > 0 && n <= av ? n : 0;
  }
  function renderBet() {
    var body = $('#bet-body'), it = betCtx && Store.issue(betCtx.id);
    if (!body || !it) return;
    var w = Store.wallet(), av = w.avail, side = betCtx.side, amt = betAmount(), c = Store.calc(it, side, amt);
    var sideBtns = ['YES', 'NO'].map(function (s) {
      return '<button type="button" role="radio" aria-checked="' + (s === side) + '" class="bs ' + s.toLowerCase() + (s === side ? ' on' : '') + '" data-action="bet-side" data-side="' + s + '"><span>' + s + '</span><b class="font-num">' + Store.sideProb(it, s) + '%</b></button>';
    }).join('');
    var presets = [100, 300, 500].map(function (p) {
      return '<button type="button" class="pre font-num' + (betCtx.key === 'p' + p ? ' on' : '') + '" data-action="bet-amt" data-key="p' + p + '"' + (p > av ? ' disabled' : '') + '>' + p + 'P</button>';
    }).join('') + '<button type="button" class="pre all' + (betCtx.key === 'all' ? ' on' : '') + '" data-action="bet-amt" data-key="all"' + (av <= 0 ? ' disabled' : '') + '>전액 참여' + (av > 0 ? '<small class="font-num">' + N(av) + 'P</small>' : '') + '</button>';
    var note = '';
    if (av <= 0) {
      var r = Store.reliefInfo();
      note = r.available
        ? '<button type="button" class="relief in-sheet" data-action="relief"><span>촉이 바닥났네요! 재기 지원금 <b class="font-num">+' + Store.RELIEF_AMOUNT + 'P</b> 받기</span><i aria-hidden="true">›</i></button>'
        : '<p class="bet-note">' + (w.locked > 0 ? '가용 포인트가 없어요. 예측 중 ' + N(w.locked) + 'P가 정산되면 다시 걸 수 있어요.' : (r.claimedToday ? '오늘의 재기 지원금은 이미 받았어요. 내일 출석하고 다시 도전해요.' : '가용 포인트가 없어요.')) + '</p>';
    } else if (av < 100) note = '<p class="bet-note">가용 포인트가 100P 미만이라 <b>전액 참여</b>만 할 수 있어요.</p>';
    else if (betCtx.key === 'all') note = '<p class="bet-note">전액 참여하면 가용 포인트가 <b class="font-num">0P</b>가 돼요. 정산 전까지 다른 이슈에 참여할 수 없어요.</p>';
    var calc = '<div class="calc font-num" aria-live="polite">' +
      '<div class="cr"><span>' + side + ' 확률 · 예상 배율</span><b>' + c.prob + '% · ×' + c.odds.toFixed(2) + '</b></div>' +
      '<div class="cr main"><span>적중 시 예상 수령</span><b class="big ' + side.toLowerCase() + '">' + (amt ? N(c.payout) + 'P' : '–') + '</b></div>' +
      '<div class="cr sub"><span>원금 ' + (amt ? N(amt) : 0) + 'P + 순수익</span><b>' + (amt ? sg(c.profit) : '–') + '</b></div></div>';
    var label = amt > 0 ? side + ' · ' + (betCtx.key === 'all' ? '전액 참여 ' : '') + N(amt) + 'P로 예측 참여' : '금액을 선택해 주세요';
    body.innerHTML =
      '<div class="bet-h"><div class="bet-q">' + logoHtml(it, 40) + '<div><small>' + it.category + ' · ' + Store.fmtRemain(it.closesAt - Date.now()) + '</small><b>' + esc(it.question) + '</b></div></div>' +
      '<button type="button" class="x" data-action="modal-close" aria-label="참여 시트 닫기">✕</button></div>' +
      '<div class="bs-row" role="radiogroup" aria-label="예측 방향">' + sideBtns + '</div>' +
      '<div class="bet-av"><span>가용 포인트</span><b class="font-num">' + N(av) + 'P</b></div>' +
      '<div class="pre-row" role="group" aria-label="참여 포인트">' + presets + '</div>' + note + calc +
      '<button type="button" class="cta ' + side.toLowerCase() + '" data-action="bet-go"' + (amt > 0 ? '' : ' disabled') + '>' + esc(label) + '</button>';
  }
  function openBet(id, side) {
    var it = Store.issue(id);
    if (!it) return;
    if (Store.myVote(id)) return toast('이미 예측을 완료했어요', '', 'error');
    if (Store.isClosed(it)) return toast('마감된 이슈예요', '', 'error');
    var av = Store.wallet().avail;
    closeModal();
    betCtx = { id: id, side: side === 'NO' ? 'NO' : 'YES', key: av >= 100 ? 'p100' : (av > 0 ? 'all' : '') };
    modalRoot.innerHTML = '<div class="modal" data-action="modal-bg"><div class="sheet bet" role="dialog" aria-modal="true" aria-label="참여 포인트 선택"><div class="grab" aria-hidden="true"></div><div id="bet-body"></div></div></div>';
    document.body.classList.add('lock');
    renderBet();
  }
  function confirmBet() {
    if (!betCtx) return;
    var id = betCtx.id, side = betCtx.side, it = Store.issue(id), before = it ? Store.probYes(it) : 50;
    var r = Store.placeBet(id, side, betAmount());
    if (!r.ok) { toast(r.msg, '', 'error'); return renderBet(); }
    pendingAnim = { id: id, from: before };
    closeModal();
    route(true);
    toast((r.allin ? '전액 참여! ' : '예측 완료! ') + side + ' ' + N(r.amount) + 'P', '적중 시 ' + N(r.payout) + 'P 수령 (' + sg(r.profit) + ') · 가용 ' + N(r.avail) + 'P', 'dark', 3800);
  }

  /* ---------- 모달: 인증 카드 ---------- */
  // 현재 열려 있는 카드의 그리기 함수. 저장 클릭 시 웹폰트 3종(Plus Jakarta Sans / Inter Tight / Pretendard)을
  // 모두 로드한 뒤 캔버스를 다시 그리고 PNG 로 내보낸다 (폰트 누락 방지).
  var cardJob = null;
  function refreshCardAfterFonts(job) {
    ShareCard.ensureFonts(job.text).then(function () {
      if (cardJob === job && $('#share-canvas')) job.draw();
    });
  }
  function saveCard(name) {
    var job = cardJob, cv = $('#share-canvas');
    if (!job || !cv) return;
    ShareCard.ensureFonts(job.text).then(function () {
      job.draw(); // 폰트 준비 후 재렌더
      var ok = ShareCard.download(cv, name);
      toast(ok ? '이미지를 저장했어요' : '저장에 실패했어요', ok ? '다운로드 폴더를 확인해 주세요' : '브라우저를 바꿔 다시 시도해 주세요', ok ? 'success' : 'error');
    });
  }
  // 인증 카드에 붙는 '내가 보유한 카테고리 뱃지' (해당 분야 타이틀 > 대표 뱃지)
  function cardBadge(it, preferLine) {
    var nick = Store.me().nick, t = Store.titleFor(nick, it.category);
    if (t && (!preferLine || t.line === preferLine)) return { text: t.text, line: t.line };
    var rb = Store.repBadge();
    return rb ? { text: rb.text, line: rb.line } : (t ? { text: t.text, line: t.line } : null);
  }
  /* ---------- 인증 카드 진입 동선: 확인 처리 · 다건 내비게이션 ---------- */
  // 카드를 열면 해당 이슈를 '확인함'으로 저장 (닫을 때 closeModal 에서도 한 번 더 저장). 미확인 2건 이상이면 q(큐)로 연속 보기
  function beginCard(id, q, qi) {
    cardCtx = { id: id, queue: q && q.length >= 2 ? q : null, idx: qi || 0 };
    Store.markSeen(id);
    refreshResultUi(); // 모달 뒤 화면(목록 닷 · 힌트 바 · 세그먼트 탭 닷 · 홈 배너)과 하단 탭 닷을 즉시 동기화
  }
  // 모달 전용 탐색 UI(Canvas/PNG에는 그려지지 않음, DOM 오버레이)
  // 1) 좌우 화살표: 카드 좌·우 가장자리, 이동할 카드가 있을 때만 표시(없으면 hidden). 큐가 없으면(1건) 아예 만들지 않음
  function arrowsHtml() {
    var c = cardCtx;
    if (!c || !c.queue) return '';
    var n = c.queue.length;
    return '<button type="button" class="rs-arr l" data-action="result-prev" aria-label="이전 결과"' + (c.idx <= 0 ? ' hidden' : '') + '>' + ic('chevL', 16) + '</button>' +
      '<button type="button" class="rs-arr r" data-action="result-next" aria-label="다음 결과"' + (c.idx >= n - 1 ? ' hidden' : '') + '>' + ic('chevR', 16) + '</button>';
  }
  // 2) 카드 아래 중앙 숫자 인디케이터 '1 / 3' (화살표 없음, 2건 이상일 때만)
  function indicatorHtml() {
    var c = cardCtx;
    if (!c || !c.queue) return '';
    return '<div class="rs-ind font-num" role="status" aria-live="polite" aria-label="정산 결과 ' + c.queue.length + '건 중 ' + (c.idx + 1) + '번째">' + (c.idx + 1) + ' / ' + c.queue.length + '</div>';
  }
  // 전환 후 화살표 표시 여부와 숫자를 현재 인덱스에 맞춤
  function syncNav() {
    var c = cardCtx, ind = $('.rs-ind', modalRoot);
    if (!c || !c.queue) return;
    var l = $('.rs-arr.l', modalRoot), r = $('.rs-arr.r', modalRoot);
    if (l) l.hidden = c.idx <= 0;
    if (r) r.hidden = c.idx >= c.queue.length - 1;
    if (ind) { ind.textContent = (c.idx + 1) + ' / ' + c.queue.length; ind.setAttribute('aria-label', '정산 결과 ' + c.queue.length + '건 중 ' + (c.idx + 1) + '번째'); }
  }
  // 카드를 좌우로 넘김(버튼 · 스와이프 · 방향키 공통). 모달은 그대로 두고 캔버스만 약 200ms 슬라이드+페이드로 교체
  function stepCard(d) {
    var c = cardCtx;
    if (!c || !c.queue || cardBusy) return;
    var ni = c.idx + d;
    if (ni < 0 || ni >= c.queue.length) return;
    var sp = cardSpec(c.queue[ni]), cv = $('#share-canvas');
    if (!sp || !cv) return;
    cardBusy = true;
    setTimeout(function () { cardBusy = false; }, 600); // 안전장치: 애니메이션 콜백이 누락돼도 입력이 영구 잠기지 않게
    c.idx = ni; c.id = c.queue[ni];
    Store.markSeen(c.id); refreshResultUi();         // 실제로 화면에 띄운 카드만 즉시 '확인함' 저장 + 뒤 화면 닷 즉시 소거
    var job = makeCardJob(sp); cardJob = job;         // 저장 버튼은 항상 지금 보고 있는 카드를 기준으로 PNG 생성
    var apply = function () {
      if (cardCtx !== c || !cv.isConnected) return false;
      var md = $('.modal', modalRoot), sv = $('[data-action="save-card"]', modalRoot);
      if (md) md.setAttribute('aria-label', sp.label);
      cv.setAttribute('aria-label', sp.alt);
      if (sv) { sv.className = 'btn ' + sp.btn; sv.setAttribute('data-name', sp.name); } // 문구·위치는 고정, 카드 종류별 색만 기존 규칙대로
      syncNav();
      job.draw(); refreshCardAfterFonts(job);
      return true;
    };
    if (!cv.animate) { apply(); cardBusy = false; return; }
    var out = cv.animate([{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: 'translateX(' + (-d * 24) + 'px)' }], { duration: 100, easing: 'ease-in', fill: 'forwards' });
    out.onfinish = function () {
      if (!apply()) { cardBusy = false; return; }
      var inn = cv.animate([{ opacity: 0, transform: 'translateX(' + (d * 24) + 'px)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 100, easing: 'ease-out' });
      out.cancel();
      inn.onfinish = function () { cardBusy = false; };
    };
  }
  // 정산 결과(적중/똥촉)에 맞는 카드 모달을 연다. opt = {queue, idx} 가 없으면 현재 미확인 목록으로 큐를 구성
  function openResult(id, opt) {
    var it = Store.issue(id), v = Store.myVote(id), q = null, idx = 0;
    if (!it || !v || it.status !== 'settled') return false;
    if (opt && opt.queue) { q = opt.queue; idx = opt.idx || 0; }
    else if (opt && opt.single) { q = null; } // 배너 등 '개별 카드' 진입: 페이저 없이 해당 카드만
    else {
      var un = Store.unseenResults();
      if (un.indexOf(id) >= 0 && un.length >= 2) { q = [id].concat(un.filter(function (x) { return x !== id; })); }
    }
    if (v.correct) openCard(id, q, idx); else openFlopCard(id, q, idx);
    return true;
  }
  function refreshTabDot() {
    var n = Store.unseenResults().length, dot = $('#me-dot'), a = tabbar.querySelector('a[data-tab="me"]');
    if (dot) dot.hidden = n < 1;
    if (a) { if (n) a.setAttribute('aria-label', '내 촉, 확인하지 않은 정산 결과 ' + n + '건'); else a.removeAttribute('aria-label'); }
  }
  // 카드를 닫은 뒤 확인 상태를 화면(홈 배너 · 내 촉 목록 · 탭 점)에 반영
  function refreshResultUi() {
    refreshTabDot();
    if (curPage === 'home' || curPage === 'me') route(true);
  }
  // 홈 최초 진입 시 미확인 결과가 있으면 첫 번째 카드를 자동으로 띄움 (세션당 1회)
  function maybeAutoResult() {
    if (autoShown) return;
    autoShown = true;
    var un = Store.unseenResults();
    if (!un.length) return;
    setTimeout(function () { if (curPage === 'home' && !modalRoot.firstChild) openResult(un[0]); }, 250);
  }
  // 플레인 타임스탬프 문구(참여 시점 기준): '3일 전 · YES 예측'
  function stampText(v) { return Store.fmtAgo(v.t) + ' · ' + v.side + ' 예측'; }
  // 이 정산 건을 포함해 직전까지 이어진 연속 오답 횟수 (정산 시각 순)
  function consecutiveFails(id) {
    var ids = Store.settledResults().slice().reverse(), n = 0, i, k = ids.indexOf(id);
    if (k < 0) return 0;
    for (i = k; i >= 0; i--) { if (Store.myVote(ids[i]).correct) break; n++; }
    return n;
  }
  // 카드 1장의 데이터/메타(접근성 문구 · 저장 파일명 · 저장 버튼 색). 카드 본체는 ShareCard.draw / drawFlop (프리뷰·PNG 공통)
  function cardSpec(id) {
    var it = Store.issue(id), v = Store.myVote(id);
    if (!it || !v || it.status !== 'settled') return null;
    if (v.correct) {
      var data = {
        question: it.question, category: it.category, side: v.side, prob: v.prob, amount: v.amount, allin: !!v.allin, payout: v.payout, net: v.net,
        stamp: stampText(v),
        streak: v.streakAt || Store.me().streak, badge: cardBadge(it, 'god'),
        beatOfficial: !!v.beatOfficial && hasOfficial(it), officialShort: offShort(it.officialLabel), officialLabel: hasOfficial(it) ? it.officialLabel : null, officialProb: hasOfficial(it) ? it.officialProb : null,
        series: it.series.filter(function (p) { return !p.final; }), settledText: Store.fmtClock(v.settledAt || Date.now())
      };
      return { id: id, kind: 'win', data: data, text: it.question + (data.badge ? data.badge.text : ''), btn: 'yes', name: 'chok-적중인증카드.png',
        label: '적중 인증 카드', alt: '적중 인증 카드 미리보기: ' + N(v.amount) + '포인트 참여, ' + N(v.net) + '포인트 획득' };
    }
    var fd = {
      question: it.question, category: it.category, side: v.side, prob: v.prob, amount: v.amount, allin: !!v.allin, net: -v.amount, result: it.result, rev: Store.reverseRate(v),
      oppProfit: Math.max(0, Math.round(v.amount * 100 / Math.max(5, Math.min(95, 100 - v.prob))) - v.amount), // 반대편에 같은 금액을 걸었다면 얻었을 순수익
      badge: cardBadge(it, 'human'), stamp: stampText(v), consFail: consecutiveFails(id), officialBeatUs: hasOfficial(it) && it.officialSide === it.result,
      officialLabel: hasOfficial(it) ? it.officialLabel : null, officialProb: hasOfficial(it) ? it.officialProb : null, settledText: Store.fmtClock(v.settledAt || Date.now())
    };
    return { id: id, kind: 'flop', data: fd, text: it.question + (fd.badge ? fd.badge.text : ''), btn: 'red', name: 'chok-인간지표인증카드.png',
      label: '인간 지표 인증 카드', alt: '인간 지표(똥촉) 인증 카드 미리보기: 반대 적중률 ' + fd.rev + '퍼센트' };
  }
  function makeCardJob(sp) {
    var fn = sp.kind === 'win' ? 'draw' : 'drawFlop';
    return { draw: function () { ShareCard[fn]($('#share-canvas'), sp.data); }, text: sp.text };
  }
  // 모달 구성: 카드 스테이지(캔버스 + 좌우 오버레이 화살표) → (2건 이상일 때만) 중앙 숫자 → [이미지로 저장하기] / [닫기] (버튼 문구·위치 고정)
  function openCardModal(sp, q, qi) {
    closeModal(true);
    cardBusy = false;
    beginCard(sp.id, q, qi);
    cardJob = makeCardJob(sp);
    modalRoot.innerHTML = '<div class="modal center" data-action="modal-bg" role="dialog" aria-modal="true" aria-label="' + sp.label + '"><div class="cardwrap' + (cardCtx.queue ? ' has-nav' : '') + '">' +
      '<div class="cardstage"><canvas id="share-canvas" role="img" aria-label="' + sp.alt + '"></canvas>' + arrowsHtml() + '</div>' + indicatorHtml() +
      '<div class="row"><button type="button" class="btn ' + sp.btn + '" data-action="save-card" data-name="' + sp.name + '">이미지로 저장하기</button><button type="button" class="btn dim" data-action="modal-close" aria-label="인증 카드 닫기">닫기</button></div></div></div>';
    document.body.classList.add('lock');
    cardJob.draw();
    refreshCardAfterFonts(cardJob); // 웹폰트가 뒤늦게 받아지면 미리보기를 다시 그림
  }
  function openCard(id, q, qi) {
    var sp = cardSpec(id);
    if (sp && sp.kind === 'win') openCardModal(sp, q, qi);
  }
  /* 인간 지표(똥촉) 인증 카드 (오답 정산 이슈) */
  function openFlopCard(id, q, qi) {
    var sp = cardSpec(id);
    if (sp && sp.kind === 'flop') openCardModal(sp, q, qi);
  }

  /* ---------- 모달: 어드민 ---------- */
  function adminHtml() {
    var items = Store.issues().map(function (it) {
      var s = it.status === 'settled', v = Store.myVote(it.id);
      return '<div class="ad-item"><div style="display:flex;justify-content:space-between;align-items:center"><span class="badge c-' + it.category + '">' + it.category + '</span><span class="ad-meta">' + (s ? '정산 완료 · ' + it.result : '진행 중 · ' + Store.fmtRemain(it.closesAt - Date.now())) + '</span></div>' +
        '<div class="ad-q">' + esc(it.question) + '</div>' +
        (v && !v.demo ? '<div class="ad-bet font-num">내 참여 · ' + v.side + ' ' + betLabel(v) + (s ? (v.correct ? ' → 적중 ' + sg(v.net) : ' → 오답 ' + sg(-v.amount)) : ' (예측 중)') + '</div>' : '') +
        '<div class="ad-btns"><button class="y' + (s && it.result === 'YES' ? ' picked' : '') + '" data-action="settle" data-id="' + it.id + '" data-r="YES"' + (s ? ' disabled' : '') + '>' + (s && it.result === 'YES' ? '✓ YES 확정됨' : 'YES 확정') + '</button>' +
        '<button class="n' + (s && it.result === 'NO' ? ' picked' : '') + '" data-action="settle" data-id="' + it.id + '" data-r="NO"' + (s ? ' disabled' : '') + '>' + (s && it.result === 'NO' ? '✓ NO 확정됨' : 'NO 확정') + '</button></div></div>';
    }).join('');
    return items || '<div class="empty">등록된 이슈가 없어요</div>';
  }
  function adminToolsHtml() {
    var w = Store.wallet(), ai = Store.attendInfo(), r = Store.reliefInfo();
    return '<div class="ad-stat font-num">가용 <b>' + N(w.avail) + 'P</b> · 예측 중 <b>' + N(w.locked) + 'P</b> · 순수익 <b>' + sg(w.net) + '</b><br>출석 ' + (ai.checked ? '오늘 완료 (연속 ' + ai.streak + '일)' : '가능 (+' + ai.nextReward + 'P)') + ' · 구제금 ' + (r.available ? '받을 수 있음' : (r.claimedToday ? '오늘 수령함' : '조건 미충족(합산 ' + N(r.total) + 'P)')) + '</div>' +
      '<div class="ad-tools"><button type="button" data-action="sim-day">내일 출석 시뮬레이션</button><button type="button" data-action="set-50">가용 포인트 50P로 만들기</button></div>';
  }
  function openAdmin() {
    closeModal();
    var cats = Store.CATEGORIES.map(function (c) { return '<option>' + c + '</option>'; }).join('');
    modalRoot.innerHTML = '<div class="modal" data-action="modal-bg"><div class="sheet" role="dialog" aria-modal="true" aria-label="어드민"><div class="sheet-h"><h2>' + GEAR + '어드민 <small class="muted" style="font-size:12px;font-weight:600">테스트용</small></h2><button type="button" class="x" data-action="modal-close" aria-label="어드민 닫기">✕</button></div><div class="sheet-b">' +
      '<div class="sec-title" style="margin-top:2px">1인 테스트 도구<small>출석 · 파산 구제금</small></div><div class="card" id="ad-tools" style="padding:14px">' + adminToolsHtml() + '</div>' +
      '<div class="sec-title">이슈 정산<small>원클릭 · 중복 정산 불가</small></div><div id="ad-list">' + adminHtml() + '</div>' +
      '<div class="sec-title">새 이슈 추가</div>' +
      '<form class="form card" data-form="newissue">' +
      '<div class="two"><label>카테고리<select name="category">' + cats + '</select></label><label>마감(시간 뒤)<input name="hours" type="number" min="0.1" step="any" value="24"></label></div>' +
      '<label>질문<input name="question" placeholder="예) 이번 주말 한국 시리즈 1위는 신작일까요?" maxlength="60" required></label>' +
      '<label>정산 기준<input name="criteria" placeholder="예) 공식 차트 마감 시점 기준 정산" maxlength="80"></label>' +
      '<div class="two"><label>공식 예상 이름<input name="officialLabel" placeholder="시장 컨센서스" maxlength="14"></label><label>공식 YES 확률(%)<input name="officialProb" type="number" min="1" max="99" placeholder="비우면 비교 없음"></label></div>' +
      '<button class="btn block" type="submit">이슈 추가</button></form>' +
      '<button type="button" class="ad-replay" data-action="replay-results">테스트: 미확인 결과 팝업 다시 보기</button>' +
      '<button class="danger" data-action="reset">데모 초기화</button></div></div></div>';
    document.body.classList.add('lock');
  }
  function refreshAdmin() {
    var l = $('#ad-list'), t = $('#ad-tools');
    if (l) l.innerHTML = adminHtml();
    if (t) t.innerHTML = adminToolsHtml();
  }
  // 어드민 정산 직후: 어드민 모달을 부드럽게(페이드) 닫고 약 300ms 뒤 방금 정산된 이슈의 인증 카드 모달을 연다
  // 어드민 테스트: 확인 기록(seenResultIds · bannerClosedIds)을 초기화 → 어드민 닫기 → 홈 자동 팝업을 즉시 실행
  function replayResultsTest() {
    var n = Store.resetSeenResults();
    freshIds = [];
    if (!n) return toast('다시 볼 정산 결과가 없어요', '내가 참여한 이슈가 정산되면 여기서 다시 확인할 수 있어요', '');
    autoShown = true; // 라우터의 '최초 진입' 자동 팝업과 중복되지 않게, 아래에서 직접 한 번만 실행
    var m = modalRoot.querySelector('.modal');
    if (m) m.classList.add('closing');
    setTimeout(function () {
      closeModal(true);
      if (location.hash !== '#/home') location.hash = '#/home'; else route(true); // 홈이 아니면 홈으로 이동, 홈이면 배너·탭 점 갱신
      setTimeout(function () {
        if (curPage !== 'home' || modalRoot.firstChild) return;
        var un = Store.unseenResults();
        if (un.length) openResult(un[0]);
      }, 150);
    }, 200);
  }
  function showResultAfterAdmin(id) {
    var m = modalRoot.querySelector('.modal');
    if (m) m.classList.add('closing');
    setTimeout(function () { if (m && m.isConnected && !cardCtx) closeModal(true); }, 200);
    setTimeout(function () {
      if (modalRoot.querySelector('.cardwrap') || modalRoot.querySelector('.sheet.bet')) return; // 그사이 다른 모달이 열렸으면 건드리지 않음
      openResult(id);
    }, 300);
  }
  // skipRefresh: 다른 모달로 바로 교체할 때(재렌더 불필요)
  function closeModal(skipRefresh) {
    var c = cardCtx; cardCtx = null; betCtx = null; cardBusy = false;
    modalRoot.innerHTML = ''; document.body.classList.remove('lock');
    if (c) { Store.markSeen(c.id); if (skipRefresh !== true) refreshResultUi(); } // 카드를 닫을 때도 '확인함' 저장
  }

  /* ---------- 라우터 ---------- */
  function setTab(name) {
    frameEl.classList.toggle('detail-mode', name === 'issue'); // 상세: 글로벌 헤더 숨김 + 상세 헤더 노출
    tabbar.classList.toggle('hide', name === 'issue');
    Array.prototype.forEach.call(tabbar.querySelectorAll('a'), function (a) {
      a.classList.toggle('on', a.dataset.tab === name || (name === 'issue' && a.dataset.tab === 'home'));
      if (a.dataset.tab === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); // 현재 탭만 스크린리더에 알림
    });
  }
  function route(keepScroll) {
    clearTimers();
    var parts = (location.hash || '#/home').replace(/^#\/?/, '').split('/');
    var page = parts[0] || 'home', y = window.scrollY, prev = curPage, restoreY = null;
    if (page === 'issue') {
      // 다른 화면에서 새로 들어올 때만 직전 상태를 기억 (투표 등 상세 내 재렌더는 유지)
      if (prev && prev !== 'issue') {
        navCtx = (prev === 'home' || prev === 'me') ? { from: prev, meTab: meTab, y: y } : null;
        saveNav();
      }
    } else if (prev === 'issue' && navCtx && navCtx.from === page && keepScroll !== true) {
      // 상세 → 직전 탭으로 복귀: 하위 탭과 스크롤 위치 복원 (버튼/브라우저 뒤로가기 공통)
      restoreY = navCtx.y;
      if (page === 'me' && (navCtx.meTab === 'progress' || navCtx.meTab === 'done')) meTab = navCtx.meTab;
    }
    if (page !== 'me') freshIds = [];                       // NEW 배지는 '내 촉'에 머무는 동안만
    if (page === 'me' && prev !== 'me') { meArmed = false; freshIds = []; } // 새로 진입: 유저 스크롤 전에는 읽음 처리 없음
    curPage = page;
    if (page === 'issue') { setTab('issue'); renderDetail(parts[1]); }
    else if (page === 'rank') { setTab('rank'); renderRank(); }
    else if (page === 'me') {
      // '내 촉'에 새로 진입할 때만(상세에서 복귀해 이전 탭을 복원하는 경우·같은 화면 재렌더 제외) 기본 탭 자동 선택:
      // 미확인 정산 결과가 있거나, 진행 중 0건 + 정산 완료 1건 이상이면 '정산 완료된 예측'
      if (prev !== 'me' && restoreY == null) {
        var mineV = Store.issues().filter(function (i) { return Store.myVote(i.id); });
        var nProg = mineV.filter(function (i) { return i.status !== 'settled'; }).length, nDone = mineV.length - nProg;
        meTab = (Store.unseenResults().length > 0 || (nProg === 0 && nDone > 0)) ? 'done' : 'progress';
      }
      setTab('me'); renderMe();
    }
    else { setTab('home'); renderHome(); }
    window.scrollTo(0, restoreY != null ? restoreY : (keepScroll === true ? y : 0));
    updateDetailTitle();
    refreshTabDot();
    if (page === 'home') maybeAutoResult(); // 홈 최초 진입 시 미확인 정산 결과 카드 자동 노출 (세션당 1회)
  }
  window.addEventListener('hashchange', function () { route(); });

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action]');
    if (!t) return;
    var a = t.dataset.action;
    if (a === 'modal-bg') { if (e.target === t) closeModal(); return; }
    if (a === 'modal-close') return closeModal();
    if (a === 'admin-open') return openAdmin();
    if (a === 'share') return shareIssue();
    if (a === 'logo') { // 로고: 언제든 홈 탭 최상단으로 (복원 컨텍스트는 무효화)
      e.preventDefault();
      navCtx = null; saveNav();
      if (location.hash === '#/home' || !location.hash) window.scrollTo({ top: 0, behavior: 'smooth' });
      else location.hash = '#/home';
      return;
    }
    if (a === 'onlynew') { onlyNew = !onlyNew; return route(true); }
    if (a === 'cat') { homeCat = t.dataset.cat; return route(true); }
    if (a === 'metab') {
      meTab = t.dataset.tab;
      if (meTab === 'done' && markAllSeenBatch()) return; // 정산 완료 탭을 직접 눌렀을 때 일괄 읽음
      return route(true);
    }
    if (a === 'goto') { location.hash = '#/issue/' + t.dataset.id; return; }
    if (a === 'card') return openCard(t.dataset.id);
    if (a === 'flop') return openFlopCard(t.dataset.id);
    if (a === 'rktab') { rankTab = t.dataset.tab === 'flop' ? 'flop' : 'god'; return route(true); }
    if (a === 'rkcat') { rankCat = t.dataset.cat; return route(true); }
    if (a === 'save-card') return saveCard(t.dataset.name || 'chok-적중인증카드.png');

    /* 정산 결과 진입 동선: 홈 배너 · 다건 내비게이션 */
    if (a === 'replay-results') return replayResultsTest();
    if (a === 'me-hint') { // 내 촉 상단 힌트 바: '정산 완료된 예측' 탭 활성화 후 목록 영역으로 부드럽게 스크롤
      meTab = 'done';
      if (!markAllSeenBatch()) route(true);             // [바로 보기 ›] 클릭 = 일괄 읽음 (힌트 바·닷이 즉시 사라지고 NEW 배지 표시)
      var rec = $('#me-records');
      if (rec) rec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (a === 'banner-open') return openResult(t.dataset.id, { single: true }); // 개별 진입: 페이저 없음
    if (a === 'banner-close') { Store.closeResultBanner(t.dataset.id); return route(true); }
    if (a === 'result-prev') return stepCard(-1);
    if (a === 'result-next') return stepCard(1);

    /* 참여 바텀시트 */
    if (a === 'bet') return openBet(t.dataset.id, t.dataset.side);
    if (a === 'bet-side') { if (betCtx) { betCtx.side = t.dataset.side === 'NO' ? 'NO' : 'YES'; renderBet(); } return; }
    if (a === 'bet-amt') { if (betCtx) { betCtx.key = t.dataset.key; renderBet(); } return; }
    if (a === 'bet-go') return confirmBet();

    /* 출석 · 파산 구제금 */
    if (a === 'attend-open') return openAttend();
    if (a === 'attend-go') {
      var ar = Store.checkIn();
      if (!ar.ok) return toast(ar.msg, '', 'error');
      var body = $('#att-body'); if (body) body.innerHTML = attendInner();
      toast('출석 완료! +' + ar.reward + 'P', ar.streak + '일 연속 출석 · ' + (ar.pos === 3 ? '3일 연속 보너스' : (ar.pos === 7 ? '7일 개근 보너스' : '내일도 만나요')), 'success', 3000);
      if (curPage === 'home' || curPage === 'me' || curPage === 'issue') route(true);
      return;
    }
    if (a === 'relief') {
      var rr = Store.claimRelief();
      if (!rr.ok) return toast(rr.msg, '', 'error');
      toast('재기 지원금 +' + rr.amount + 'P 지급!', '다시 힘내서 촉을 걸어 보세요 · 가용 ' + N(Store.wallet().avail) + 'P', 'success', 3200);
      if (betCtx) renderBet();
      route(true);
      return;
    }

    /* 어드민 테스트 도구 */
    if (a === 'sim-day') {
      var sr = Store.simulateNextDay();
      if (!sr.ok) return toast(sr.msg, '', '');
      toast('내일로 시뮬레이션했어요', '출석 · 재기 지원금 날짜 체크를 풀었어요. 홈에서 [출석]을 눌러 보세요', 'dark', 3600);
      refreshAdmin(); route(true);
      return;
    }
    if (a === 'set-50') {
      var s5 = Store.setAvail50();
      toast('가용 포인트를 50P로 만들었어요', s5.relief ? '홈 상단에 재기 지원금 배너가 나타나요' : (s5.claimedToday ? '오늘 구제금을 이미 받았어요 → [내일 출석 시뮬레이션]을 먼저 눌러 주세요' : '예측 중 포인트가 ' + N(s5.locked) + 'P 남아 있어 합산이 100P 이상이라 구제금은 뜨지 않아요'), 'dark', 4600);
      refreshAdmin(); route(true);
      return;
    }

    if (a === 'settle') {
      var beforeRank = Store.myRankInfo('전체').rank, beforeBadges = Store.badgeKeys();
      var res = Store.settle(t.dataset.id, t.dataset.r);
      if (!res.ok) return toast(res.msg, '', 'error');
      var afterRank = Store.myRankInfo('전체').rank;
      if (!res.voted) toast('정산 완료 · ' + res.result + ' 확정', '이 이슈에는 참여하지 않았어요', '');
      else if (res.correct) {
        var vs = res.vs === 'win' ? ' · 공식 예상 상대 +1승' : '';
        toast('적중 성공! ' + sg(res.net) + ' 순수익', '원금 포함 ' + N(res.payout) + 'P 가용 포인트로 지급 · ' + res.streak + '연속 적중' + vs + (afterRank !== beforeRank ? ' · 랭킹 ' + beforeRank + '위 → ' + afterRank + '위' : ''), 'success', 4600);
      } else {
        var sid = t.dataset.id;
        toast('아쉽게 빗나갔어요! 인간 지표에 한 걸음 더 가까워졌습니다', sg(-res.amount) + ' 반영 · 인간 지표 인증 카드가 곳 열려요' + (res.vs === 'lose' ? ' · 공식 예상 +1패' : ''), 'violet', 7000, function () {
          meTab = 'done';
          if (location.hash === '#/me') route(true); else location.hash = '#/me';
          openFlopCard(sid);
        });
      }
      // 새로 얻은 뱃지가 있으면 이어서 알림
      var fresh = Store.badgeKeys().filter(function (k) { return beforeBadges.indexOf(k) < 0; });
      if (fresh.length) setTimeout(function () { toast('새 뱃지 획득!', fresh.join(' · '), 'success', 4800); }, 700);
      refreshAdmin();
      route(true);
      if (res.voted) showResultAfterAdmin(t.dataset.id); // 내가 참여한 이슈를 정산했으면 어드민을 닫고 인증 카드를 바로 띄움
      return;
    }
    if (a === 'reset') {
      if (!confirm('모든 데모 데이터(포인트·출석·예측 기록 포함)를 초기 상태로 되돌릴까요?')) return;
      Store.reset(); homeCat = '전체'; meTab = 'progress'; rankTab = 'god'; rankCat = '전체'; closeModal();
      location.hash = '#/home'; route(); toast('데모를 초기화했어요', '가용 포인트 1,000P로 다시 시작해요', '');
    }
  });

  document.addEventListener('submit', function (e) {
    var f = e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    var kind = f.dataset.form, d = {};
    new FormData(f).forEach(function (v, k) { d[k] = v; });
    if (kind === 'comment') {
      var r = Store.addComment(f.dataset.id, d.text);
      if (!r.ok) return toast(r.msg, '', 'error');
      var it = Store.issue(f.dataset.id); $('#comments').innerHTML = commentsHtml(it);
      toast('근거를 등록했어요', '', 'success', 1800);
    } else if (kind === 'newissue') {
      var r2 = Store.addIssue(d);
      if (!r2.ok) return toast(r2.msg, '', 'error');
      f.reset(); refreshAdmin();
      toast('새 이슈를 추가했어요', '홈 피드 최상단에서 확인하세요', 'success'); route(true);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') return closeModal();
    // PC 미리보기: 다건 결과 모달에서 ←/→ 로 카드 넘기기
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && cardCtx && cardCtx.queue && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault(); stepCard(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  /* 카드 좌우 스와이프: 가로 이동 ≥ 40px 이고 세로 이동보다 클 때만 전환 (세로 스크롤·뒤로가기 제스처와 충돌 방지 위해 CSS touch-action: pan-y) */
  var swipe = null;
  modalRoot.addEventListener('touchstart', function (e) {
    var cv = e.target.closest && e.target.closest('#share-canvas');
    if (!cv || !cardCtx || !cardCtx.queue || e.touches.length !== 1) { swipe = null; return; }
    swipe = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  modalRoot.addEventListener('touchend', function (e) {
    var s = swipe; swipe = null;
    if (!s || !e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) stepCard(dx < 0 ? 1 : -1); // 왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전
  }, { passive: true });
modalRoot.addEventListener('touchcancel', function () { swipe = null; }, { passive: true });
  route();
  Store.syncFromSheet(function (res) { if (res && res.ok) route(true); });
})();
