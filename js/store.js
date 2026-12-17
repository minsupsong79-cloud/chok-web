/* 촉 CHOK — 상태 / localStorage / 포인트 경제 · 정산 · 랭킹 · 뱃지 로직 (백엔드 없음) */
(function (global) {
  'use strict';

  // v4: 포인트 경제(가용/예측 중/순수익) · 출석 · 파산 구제금 · 참여 포인트 · 카테고리 네임드 뱃지.
  // 이전 버전 키(chok:v1, chok_v2, chok_v3)는 삭제·덮어쓰기 없이 그대로 보존한다.
  var KEY = 'chok_v4';
  var SHEET_API_URL = 'https://script.google.com/macros/s/AKfycbyNFKLRNbUjxU6Lzcs1nJ7mKkvOVsI43gD34B954Xyr3LVbJDI-5yhFdgDMS_pGjfdg/exec'; // https://script.google.com/macros/s/.../exec
  var HOUR = 3600 * 1000, DAY = 24 * HOUR;
  var CATEGORIES = ['스포츠', '금융', '문화', '생활'];
  var START_POINTS = 1000;                 // 최초 진입 지급 포인트
  var STAMP = [0, 100, 100, 150, 100, 100, 100, 300]; // 1~7일차 출석 보상 (3일차 +150 / 7일차 +300)
  var RELIEF_AMOUNT = 200, RELIEF_LIMIT = 100;        // 파산 구제금: (가용+예측 중) < 100P 일 때 하루 1회 +200P
  var TITLE_MIN = 3;                       // 카테고리 타이틀 자격: 해당 분야 3회 이상 정산
  var GOD_TITLE = { '스포츠': '스포츠 제왕', '금융': '금융 신의 촉', '문화': '문화 트렌드왕', '생활': '생활 촉 장인' };
  var HUMAN_TITLE = { '스포츠': '스포츠 공식 인간지표', '금융': '금융 역지표의 신', '문화': '문화 똥촉 1위', '생활': '생활 반대로가' };
  var memoryFallback = null;
  var state = null;

  /* ---------- 유틸 ---------- */
  function rng(seed) { // mulberry32
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function uid(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function p2(n) { return ('0' + n).slice(-2); }
  // 로컬 기준 YYYY-MM-DD (출석·구제금 1일 1회 판정)
  function dayStr(d) { d = d || new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function addDays(str, n) { var a = str.split('-'); return dayStr(new Date(+a[0], +a[1] - 1, +a[2] + n)); }

  function makeSeries(now, target, seed, start) {
    var r = rng(seed), n = 24, noise = [0], i;
    for (i = 1; i <= n; i++) noise.push(noise[i - 1] + (r() - 0.5) * 7);
    var end = noise[n], out = [];
    for (i = 0; i <= n; i++) {
      var base = start + (target - start) * (i / n);
      var p = base + noise[i] - end * (i / n);
      out.push({ t: now - (n - i) * HOUR, p: +clamp(p, 4, 96).toFixed(1) });
    }
    out[n].p = +target.toFixed(1);
    return out;
  }

  function fmtRemain(ms) {
    if (ms <= 0) return '마감';
    var m = Math.floor(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    if (d > 0) return d + '일 ' + h + '시간 남음';
    if (h > 0) return h + '시간 ' + mm + '분 남음';
    return mm + '분 남음';
  }
  function fmtAgo(t) {
    var s = Math.max(0, Date.now() - t) / 1000;
    if (s < 60) return '방금 전';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    return Math.floor(s / 86400) + '일 전';
  }
  function fmtClock(t) {
    var d = new Date(t), w = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    var h = d.getHours(), ap = h < 12 ? '오전' : '오후', hh = h % 12 === 0 ? 12 : h % 12;
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + w + ') ' + ap + ' ' + hh + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function fmtNum(n) { return Number(n).toLocaleString('ko-KR'); }

  // 이번 주 일요일 밤 23:59:59 (로컬)
  function weeklyDeadline() {
    var d = new Date();
    var add = (7 - d.getDay()) % 7;
    var end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + add, 23, 59, 59, 999);
    if (end.getTime() < Date.now()) end = new Date(end.getTime() + 7 * DAY);
    return end.getTime();
  }

  function emptyCat() { return { n: 0, hit: 0, net: 0, streak: 0, best: 0 }; }

  /* ---------- 시드 데이터 (2026년 12월 3주차: 12/14~20) ---------- */
  // 목업 랭커: [닉네임, 연승, { 카테고리: [정산 수, 적중 수, 순수익] }]
  // 카테고리마다 신의 촉 상위권 / 인간 지표(똥촉) 상위권이 모두 채워지도록 구성
  var MOCK_USERS = [
    ['손흥민팬', 7, { '스포츠': [12, 9, 1480], '금융': [3, 1, -120] }],
    ['골넣는손', 6, { '스포츠': [10, 7, 1210], '문화': [2, 1, 40] }],
    ['축구분석가', 3, { '스포츠': [9, 6, 820], '문화': [2, 2, 90] }],
    ['농구광', 2, { '스포츠': [6, 4, 410] }],
    ['버저비터', 1, { '스포츠': [5, 3, 150] }],
    ['글로벌예측러', 1, { '스포츠': [4, 2, 50] }],
    ['코트위분석가', 0, { '스포츠': [4, 2, -60] }],
    ['코인고래', 5, { '금융': [11, 8, 1620], '생활': [2, 1, -60] }],
    ['나스닥곰', 4, { '금융': [10, 7, 1190], '스포츠': [2, 1, 80] }],
    ['황소개미', 1, { '금융': [8, 5, 640], '스포츠': [1, 0, -100] }],
    ['온체인덕후', 2, { '금융': [6, 4, 520] }],
    ['미장러', 1, { '금융': [7, 4, 310] }],
    ['차분한개미', 1, { '금융': [5, 3, 90] }],
    ['넷플정주행', 4, { '문화': [9, 7, 960], '생활': [2, 1, 30] }],
    ['영화광민수', 2, { '문화': [7, 5, 610] }],
    ['멜론차트러', 0, { '문화': [8, 5, 560] }],
    ['음원덕후', 1, { '문화': [5, 3, 180] }],
    ['주말정주행', 0, { '문화': [6, 3, 120] }],
    ['해외드라마덕', 0, { '문화': [4, 2, 30] }],
    ['주유소투어', 4, { '생활': [8, 6, 780], '금융': [2, 1, 20] }],
    ['데이터덕후', 2, { '생활': [7, 5, 540], '금융': [2, 1, 10] }],
    ['출퇴근러', 0, { '생활': [6, 4, 360], '금융': [1, 1, 40] }],
    ['라떼한잔', 0, { '생활': [5, 3, 140], '문화': [1, 0, -50] }],
    ['무한도전', 2, { '생활': [4, 2, 20] }],
    // 인간 지표(똥촉) 라인 — 정산 3회 이상 + 오답률 높음
    ['역신김대리', 0, { '스포츠': [8, 1, -640] }],
    ['붉은악마', 0, { '스포츠': [7, 1, -520] }],
    ['무승부요정', 0, { '스포츠': [5, 1, -310] }],
    ['소수파러', 0, { '스포츠': [4, 1, -130] }],
    ['고점매수왕', 0, { '금융': [9, 1, -880] }],
    ['물타기장인', 0, { '금융': [8, 1, -700] }],
    ['꼭지잡이', 0, { '금융': [6, 1, -430] }],
    ['존버의민족', 0, { '금융': [5, 1, -360], '생활': [4, 1, -250] }],
    ['유행역주행', 0, { '문화': [7, 1, -480] }],
    ['핫플눈치제로', 0, { '문화': [6, 1, -390] }],
    ['손절은내일', 0, { '문화': [5, 1, -340] }],
    ['우산안챙김', 0, { '생활': [8, 1, -560] }],
    ['반대로가세요', 0, { '생활': [7, 1, -470] }],
    ['단타왕', 0, { '생활': [5, 1, -380], '금융': [4, 2, 150] }]
  ];

  function seedState() {
    var now = Date.now();
    // 실제 마감 시각(2026-MM-DD HH:mm). 이미 지났거나 임박했다면 now+fbHours 로 대체해 데모가 항상 동작하게 한다.
    function at(m, d, h, mi, fbHours) {
      var t = new Date(2026, m - 1, d, h, mi, 0).getTime();
      return t > now + 30 * 60000 ? t : now + fbHours * HOUR;
    }
    function mk(o) {
      // 공식 예상 데이터가 있는 이슈만 officialSide 부여 (없으면 vs 공식 예상 대결·비교 카드 없음)
      if (typeof o.officialProb === 'number') o.officialSide = o.officialProb >= 50 ? 'YES' : 'NO';
      o.status = o.status || 'open';
      o.result = o.result || null;
      return o;
    }
    // 목업 댓글: amt = 참여 포인트(P) 또는 'ALL'(전액 참여)
    function cm(nick, side, text, minsAgo, amt) {
      var c = { id: uid('c'), nick: nick, side: side, text: text, t: now - minsAgo * 60000, me: false };
      if (amt === 'ALL') { c.allin = true; c.amount = 0; } else c.amount = amt || 100;
      return c;
    }
    // 인간 지표(이슈별 '똥촉 TOP 10' 픽 비중, 데모용 가상 데이터)
    var HM = { i1: ['YES', 78], i2: ['NO', 61], i3: ['YES', 69], i4: ['YES', 66], i5: ['NO', 63], i6: ['YES', 74], s0: ['NO', 71], s1: ['YES', 80] };

    var issues = [
      mk({
        id: 'i1', category: '스포츠', question: '이번 주말(12/19~20) EPL 경기에서 토트넘이 승리할까요?',
        criteria: '프리미어리그 공식 경기 최종 스코어 기준(정규시간 승리 시 YES)',
        officialLabel: '글로벌 예측', officialProb: 48,
        logoUrl: 'https://cdn.simpleicons.org/premierleague/38003C', logoText: 'EPL', logoBg: '#38003C',
        yes: 262, no: 242, closesAt: at(12, 19, 21, 0, 54), seed: 11, start: 44,
        comments: [
          cm('손흥민팬', 'YES', '홈에서 최근 5경기 4승이라 분위기가 확실히 올라왔어요', 38, 500),
          cm('축구분석가', 'NO', '핵심 수비수 결장 소식이 있어서 실점이 걱정돼요', 140, 300),
          cm('글로벌예측러', 'YES', '글로벌 예측은 48%지만 홈 어드밴티지를 생각하면 더 높다고 봐요', 330, 100),
          cm('무승부요정', 'NO', '정규시간 승리만 인정이라 무승부 변수가 커요', 610, 'ALL')
        ]
      }),
      mk({
        id: 'i2', category: '금융', question: '이번 주 일요일(12/20) 비트코인 가격이 지난주 종가보다 오를까요?',
        criteria: '업비트 BTC/KRW 12월 20일 23:59 종가 > 직전 주 일요일 종가 시 YES',
        officialLabel: '시장 심리', officialProb: 58,
        logoUrl: 'https://cdn.simpleicons.org/bitcoin/F7931A', logoText: 'BTC', logoBg: '#F7931A',
        yes: 331, no: 215, closesAt: at(12, 20, 23, 0, 175), seed: 23, start: 52,
        comments: [
          cm('코인고래', 'YES', 'ETF 순유입이 3일 연속이라 단기 수급은 우호적이에요', 25, 500),
          cm('고점매수왕', 'NO', '연말 차익실현 물량이 주말에 몰릴 수 있어요', 170, 100),
          cm('온체인덕후', 'YES', '거래소 보유량이 계속 줄고 있어서 매도 압력이 약해요', 420, 300)
        ]
      }),
      mk({
        id: 'i3', category: '문화', question: '이번 일요일(12/20) 넷플릭스 대한민국 TOP 10 시리즈 1위는 한국 작품일까요?',
        criteria: '12월 20일 18:00 넷플릭스 대한민국 TOP 10 시리즈 1위가 한국 작품이면 YES',
        officialLabel: '최근 4주 비중', officialProb: 72,
        logoUrl: 'https://cdn.simpleicons.org/netflix/E50914', logoText: 'N', logoBg: '#E50914',
        yes: 402, no: 126, closesAt: at(12, 20, 17, 0, 160), seed: 37, start: 82,
        comments: [
          cm('넷플정주행', 'YES', '이번 주 공개작이 화제성 1위라 1위 유지할 것 같아요', 52, 300),
          cm('유행역주행', 'NO', '연말 시즌에 해외 시리즈 신작이 몰려서 뒤집힐 수도 있어요', 210, 100),
          cm('주말정주행', 'YES', '최근 4주 중 3주가 한국 작품 1위였어요', 480, 200)
        ]
      }),
      mk({
        id: 'i4', category: '생활', question: '이번 주 서울 평균 휘발유 가격, 지난주보다 오를까요?',
        criteria: '한국석유공사 오피넷 12월 3주차 서울 평균 보통휘발유 가격 > 2주차 가격 시 YES',
        // 생활·일반 이슈: 공식 예상 데이터 없음 (상세에는 비교 카드 대신 24시간 흐름 1줄만 표시)
        logoUrl: '', logoIcon: 'fuel', logoTint: '#FFF4E8', logoText: 'OIL', logoBg: '#1E5AA8',
        yes: 143, no: 171, closesAt: at(12, 20, 23, 0, 175), seed: 41, start: 55,
        comments: [
          cm('주유소투어', 'NO', '국제 유가가 지난주부터 내림세라 국내 가격도 따라갈 듯해요', 65, 300),
          cm('출퇴근러', 'YES', '환율이 올라서 정유사 공급가는 오히려 오를 수 있어요', 240, 100),
          cm('데이터덕후', 'NO', '서울은 최근 3주 연속 하락 흐름이었어요', 540, 500)
        ]
      }),
      mk({
        id: 'i5', category: '스포츠', question: '이번 주말(12/19~20) NBA 경기에서 LA 레이커스가 승리할까요?',
        criteria: 'NBA 공식 박스스코어 최종 결과 기준(연장전 포함 승리 시 YES)',
        officialLabel: '글로벌 컨센서스', officialProb: 54,
        logoUrl: 'https://cdn.simpleicons.org/nba/1D428A', logoText: 'NBA', logoBg: '#1D428A',
        yes: 276, no: 236, closesAt: at(12, 19, 23, 0, 58), seed: 53, start: 49,
        comments: [
          cm('농구광', 'YES', '핵심 선수 컨디션이 좋아서 홈 경기는 무난히 이길 것 같아요', 90, 300),
          cm('역신김대리', 'NO', '백투백 일정이라 체력 부담이 커 보여요', 260, 100),
          cm('코트위분석가', 'YES', '최근 홈 5연승 중이라 흐름이 좋아요', 700, 200)
        ]
      }),
      mk({
        id: 'i6', category: '금융', question: '이번 주 금요일(12/18) 엔비디아 주가가 지난주 종가보다 높게 마감할까요?',
        criteria: '나스닥 12월 18일 정규장 마감 종가 > 직전 주 금요일 종가 시 YES',
        officialLabel: '월가 컨센서스', officialProb: 61,
        logoUrl: 'https://cdn.simpleicons.org/nvidia/76B900', logoText: 'NVDA', logoBg: '#76B900',
        yes: 318, no: 205, closesAt: at(12, 18, 22, 0, 105), seed: 59, start: 66,
        comments: [
          cm('나스닥곰', 'NO', '단기 급등 후 차익실현 구간이라 조정 가능성이 커 보여요', 55, 500),
          cm('황소개미', 'YES', '데이터센터 수요 전망이 계속 상향되고 있어요', 150, 300),
          cm('물타기장인', 'NO', '금리 발표 전후로 변동성이 커질 수 있어요', 520, 'ALL')
        ]
      }),
      /* ---- 정산 완료 (내 촉 > 정산 완료 / 9:16 인증 카드 체험용 기록) ---- */
      mk({
        id: 's0', category: '문화', question: '지난 일요일 밤 11시 멜론 TOP100 1위는 직전 주와 같은 곡이었을까요?',
        criteria: '12월 13일 23:00 멜론 TOP100 실시간 차트 1위 곡 기준',
        officialLabel: '차트 예측', officialProb: 35, status: 'settled', result: 'YES',
        logoUrl: 'https://www.google.com/s2/favicons?domain=melon.com&sz=128', logoText: 'M', logoBg: '#00CD3C',
        yes: 118, no: 302, closesAt: now - 2 * HOUR, seed: 67, start: 40,
        comments: [
          cm('멜론차트러', 'YES', '1위 곡이 아직 스트리밍 증가세라 안 바뀔 것 같았어요', 3200, 300),
          cm('음원덕후', 'NO', '신곡 발매 직후라 순위가 뒤집힐 거라 봤어요', 3300, 100)
        ]
      }),
      mk({
        id: 's1', category: '스포츠', question: '지난 주말 EPL 경기에서 맨체스터 유나이티드가 승리했을까요?',
        criteria: '프리미어리그 공식 경기 최종 스코어 기준(정규시간 승리 시 YES)',
        officialLabel: '글로벌 예측', officialProb: 55, status: 'settled', result: 'NO',
        logoUrl: 'https://cdn.simpleicons.org/premierleague/38003C', logoText: 'EPL', logoBg: '#38003C',
        yes: 384, no: 216, closesAt: now - 62 * HOUR, seed: 71, start: 58,
        comments: [
          cm('붉은악마', 'YES', '홈 경기에 최근 폼도 좋아서 이길 줄 알았어요', 4300, 500),
          cm('소수파러', 'NO', '수비 라인이 불안해서 무승부 이하라고 봤어요', 4400, 200),
          cm('축구분석가', 'YES', '예측은 팽팽했지만 홈 이점이 크다고 판단했어요', 4600, 300)
        ]
      })
    ];

    issues.forEach(function (it) {
      var endAt = it.id === 's0' ? now - 1 * HOUR : (it.id === 's1' ? now - 60 * HOUR : now);
      it.series = makeSeries(endAt, (it.yes / (it.yes + it.no)) * 100, it.seed, it.start);
      delete it.seed; delete it.start;
      it.createdAt = now - 24 * HOUR;
      if (it.id === 's0' || it.id === 's1') it.archived = true; // 홈 피드에는 노출하지 않는 정산 이슈 (내 촉에서 확인)
      it.hm = { side: HM[it.id][0], pct: HM[it.id][1] };
    });

    var users = MOCK_USERS.map(function (u, i) {
      var cats = {};
      CATEGORIES.forEach(function (c) { var s = u[2][c] || [0, 0, 0]; cats[c] = { n: s[0], hit: s[1], net: s[2] }; });
      return { id: 'u' + i, nick: u[0], streak: u[1], cats: cats };
    });

    // 체험용 정산 기록 2건(demo): 9:16 인증 카드 · 내 촉 > 정산 완료 시연용. 과거 기록이라 가용 포인트는 건드리지 않는다 → 최초 가용 포인트는 정확히 1,000P (순수익에는 +771/-200 이 포함)
    var votes = {
      s0: { side: 'YES', prob: 28, amount: 300, payout: 1071, pts: 357, t: now - 3 * DAY - 6 * HOUR, result: 'YES', correct: true, gain: 1071, net: 771, beatOfficial: true, streakAt: 3, settledAt: now - 1 * HOUR, demo: true },
      s1: { side: 'YES', prob: 64, amount: 200, payout: 313, pts: 156, t: now - 5 * DAY, result: 'NO', correct: false, gain: 0, net: -200, beatOfficial: false, streakAt: 0, settledAt: now - 60 * HOUR, demo: true }
    };

    return {
      v: 4,
      issues: issues,
      users: users,
      me: {
        nick: '예측러',
        streak: 3, best: 3, settledCount: 2, correctCount: 1, vsWins: 1, vsLosses: 0,
        net: 571,                                 // 예측 순수익(정산 손익 합계, 출석·구제금 제외) = 랭킹 기준. 체험 기록 s0(+771) + s1(-200)
        wallet: { avail: START_POINTS, bonus: 0 }, // 가용 포인트 / 출석·구제금 누적(랭킹 제외)
        attend: { last: null, streak: 0, max: 0, total: 0 },
        relief: { last: null, total: 0 },
        flags: { allinWin: false },
        seenResultIds: ['s0', 's1'],              // 확인한 정산 결과 이슈 ID (체험용 과거 기록은 처음부터 '확인함')
        bannerClosedIds: [],                      // 홈 '결과 도착' 배너를 닫은 이슈 ID
        cats: {
          '스포츠': { n: 1, hit: 0, net: -200, streak: 0, best: 0 },
          '금융': emptyCat(),
          '문화': { n: 1, hit: 1, net: 771, streak: 1, best: 1 },
          '생활': emptyCat()
        },
        votes: votes
      }
    };
  }

  /* ---------- 저장 ---------- */
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = memoryFallback; }
    if (raw) {
      try {
        var s = JSON.parse(raw);
        if (s && s.v === 4 && s.issues && s.me && s.me.wallet) {
          if (migrateSeen(s)) { state = s; save(); }   // 기존 chok_v4 데이터에는 추적 필드만 안전하게 추가
          return s;
        }
      } catch (e) {
        // 손상된 데이터는 지우지 않고 백업 키로 보존
        try { localStorage.setItem(KEY + ':corrupt:' + Date.now(), raw); } catch (e2) {}
      }
    }
    var seeded = seedState();
    state = seeded; save();
    return seeded;
  }
  // 미확인 정산 결과 추적 필드가 없는 기존 데이터: 필드만 기본값으로 추가한다 (다른 값은 건드리지 않음).
  // 이미 정산된 과거 결과는 '확인함'으로 두어, 업데이트 직후 오래된 카드가 한꺼번에 뜨지 않게 한다.
  function migrateSeen(s) {
    var m = s.me, changed = false;
    if (!Array.isArray(m.seenResultIds)) {
      m.seenResultIds = Object.keys(m.votes || {}).filter(function (id) { return m.votes[id] && m.votes[id].result != null; });
      changed = true;
    }
    if (!Array.isArray(m.bannerClosedIds)) { m.bannerClosedIds = []; changed = true; }
    return changed;
  }
  function save() {
    var raw = JSON.stringify(state);
    memoryFallback = raw;
    try { localStorage.setItem(KEY, raw); } catch (e) {}
  }

  /* ---------- 조회 ---------- */
  function S() { if (!state) state = load(); return state; }
  function issues() { return S().issues; }
  function issue(id) { return S().issues.filter(function (i) { return i.id === id; })[0] || null; }
  function me() { return S().me; }
  function participants(it) { return it.yes + it.no; }
  function probYes(it) { return participants(it) ? (it.yes / participants(it)) * 100 : 50; }
  function probInt(it) { return Math.round(probYes(it)); }
  // 해당 선택지의 현재 확률(정수, 5~95 클램프)
  function sideProb(it, side) {
    var y = clamp(probInt(it), 5, 95);
    return side === 'YES' ? y : 100 - y;
  }
  // 100P 를 걸었을 때의 적중 시 수령 포인트 (원금 포함)
  function pointsFor(it, side) { return Math.round(10000 / sideProb(it, side)); }
  function isClosed(it) { return it.status !== 'open' || it.closesAt <= Date.now(); }
  function myVote(id) { return S().me.votes[id] || null; }

  /* ---------- 자산: 가용 / 예측 중 / 순수익 ---------- */
  // 예측 중 포인트 = 미정산 이슈에 묶인 참여 포인트 합계 (저장값이 아니라 투표 기록에서 항상 계산 → 불일치 없음)
  function lockedPoints() {
    var m = me(), sum = 0, id, v;
    for (id in m.votes) {
      v = m.votes[id];
      if (v && v.result == null && !v.demo) sum += v.amount || 0;
    }
    return sum;
  }
  function wallet() {
    var m = me(), locked = lockedPoints();
    return { avail: m.wallet.avail, locked: locked, net: m.net, bonus: m.wallet.bonus, total: m.wallet.avail + locked };
  }
  // 예상 배율·수령 포인트 (실시간 계산 박스)
  function calc(it, side, amount) {
    var prob = sideProb(it, side), amt = Math.max(0, Math.floor(amount || 0));
    var payout = Math.round(amt * 100 / prob);
    return { prob: prob, odds: +(100 / prob).toFixed(2), amount: amt, payout: payout, profit: payout - amt };
  }

  /* ---------- 출석 체크 ---------- */
  function attendInfo() {
    var a = me().attend, today = dayStr(), checked = a.last === today;
    var cont = a.last === addDays(today, -1);
    var doneUpTo = checked ? ((a.streak - 1) % 7) + 1 : (cont ? a.streak % 7 : 0);
    var nextPos = checked ? null : doneUpTo + 1;
    return {
      checked: checked, streak: checked || cont ? a.streak : 0, doneUpTo: doneUpTo, nextPos: nextPos,
      nextReward: nextPos ? STAMP[nextPos] : 0, today: today, max: a.max, total: a.total
    };
  }
  function checkIn() {
    var m = me(), a = m.attend, info = attendInfo();
    if (info.checked) return { ok: false, msg: '오늘은 이미 출석했어요' };
    var cont = a.last === addDays(info.today, -1);
    a.streak = cont ? a.streak + 1 : 1;
    var pos = ((a.streak - 1) % 7) + 1, reward = STAMP[pos];
    m.wallet.avail += reward; m.wallet.bonus += reward; // 보너스는 순수익(m.net)에 넣지 않는다 → 랭킹 어뷰징 방지
    a.last = info.today; a.max = Math.max(a.max, a.streak); a.total += 1;
    save();
    return { ok: true, reward: reward, pos: pos, streak: a.streak };
  }

  /* ---------- 파산 구제금 ---------- */
  // (가용 + 예측 중) 합산이 100P 미만이고 오늘 아직 받지 않았을 때만 활성화 → 전액 참여 직후(미정산 자산 보유)에는 뜨지 않는다
  function reliefInfo() {
    var m = me(), w = wallet();
    var broke = w.total < RELIEF_LIMIT, claimed = m.relief.last === dayStr();
    return { available: broke && !claimed, broke: broke, claimedToday: claimed, amount: RELIEF_AMOUNT, total: w.total };
  }
  function claimRelief() {
    var m = me(), r = reliefInfo();
    if (!r.available) return { ok: false, msg: r.claimedToday ? '재기 지원금은 하루 한 번만 받을 수 있어요' : '합산 자산이 100P 미만일 때만 받을 수 있어요' };
    m.wallet.avail += RELIEF_AMOUNT; m.wallet.bonus += RELIEF_AMOUNT;
    m.relief.last = dayStr(); m.relief.total += 1;
    save();
    return { ok: true, amount: RELIEF_AMOUNT };
  }

  /* ---------- 어드민 테스트 도구 ---------- */
  // 날짜 체크만 한 칸 풀어준다: 오늘 출석/구제금 기록을 '어제'로 되돌려 연속 출석 보상을 바로 다시 받을 수 있게 함
  function simulateNextDay() {
    var m = me(), today = dayStr(), yest = addDays(today, -1), changed = false;
    if (m.attend.last === today) { m.attend.last = yest; changed = true; }
    if (m.relief.last === today) { m.relief.last = yest; changed = true; }
    if (!changed) return { ok: false, msg: '이미 출석 가능한 상태예요' };
    save();
    return { ok: true };
  }
  function setAvail50() {
    var m = me();
    m.wallet.avail = 50; save();
    var r = reliefInfo(), w = wallet();
    return { ok: true, relief: r.available, locked: w.locked, claimedToday: r.claimedToday };
  }

  /* ---------- 참여 / 정산 ---------- */
  function placeBet(id, side, amount) {
    var it = issue(id), m = me();
    amount = Math.floor(Number(amount) || 0);
    if (!it || it.status !== 'open' || it.closesAt <= Date.now()) return { ok: false, msg: '마감된 이슈예요' };
    if (m.votes[id]) return { ok: false, msg: '이미 예측을 완료했어요' };
    if (side !== 'YES' && side !== 'NO') return { ok: false, msg: '방향을 선택해 주세요' };
    if (amount <= 0) return { ok: false, msg: '참여 포인트를 선택해 주세요' };
    if (amount > m.wallet.avail) return { ok: false, msg: '가용 포인트가 부족해요' };
    var c = calc(it, side, amount);
    m.votes[id] = {
      side: side, prob: c.prob, amount: amount, payout: c.payout, pts: Math.round(10000 / c.prob),
      allin: amount === m.wallet.avail, t: Date.now(), result: null
    };
    m.wallet.avail -= amount; // 가용 → 예측 중 (예측 중 포인트는 votes 에서 계산)
    if (side === 'YES') it.yes += 1; else it.no += 1;
    it.series.push({ t: Date.now(), p: +probYes(it).toFixed(1) });
    save();
    return { ok: true, prob: c.prob, amount: amount, payout: c.payout, profit: c.profit, allin: m.votes[id].allin, avail: m.wallet.avail };
  }

  function addComment(id, text) {
    var it = issue(id), m = me(), v = m.votes[id];
    text = (text || '').trim().slice(0, 60);
    if (!it || !v) return { ok: false, msg: '예측 후에 작성할 수 있어요' };
    if (!text) return { ok: false, msg: '한 줄 근거를 입력해 주세요' };
    // 내 실제 참여 포지션·금액이 댓글에 그대로 붙는다 (뱃지는 렌더링 시 닉네임으로 조회)
    it.comments.unshift({ id: uid('c'), nick: m.nick, side: v.side, amount: v.amount, allin: !!v.allin, text: text, t: Date.now(), me: true });
    save();
    return { ok: true };
  }

  function settle(id, result) {
    var it = issue(id), m = me();
    if (!it) return { ok: false, msg: '이슈를 찾을 수 없어요' };
    if (it.status === 'settled') return { ok: false, msg: '이미 정산된 이슈예요' };
    it.status = 'settled'; it.result = result;
    it.series.push({ t: Date.now(), p: result === 'YES' ? 100 : 0, final: true });
    var out = { ok: true, result: result, voted: false };
    var v = m.votes[id];
    if (v) {
      var hasOff = it.officialSide === 'YES' || it.officialSide === 'NO';
      var correct = v.side === result, offCorrect = hasOff && it.officialSide === result, amt = v.amount || 0;
      var cs = m.cats[it.category] || (m.cats[it.category] = emptyCat());
      out.voted = true; out.correct = correct; out.amount = amt;
      m.settledCount += 1; cs.n += 1;
      v.result = result; v.correct = correct; v.settledAt = Date.now();
      v.beatOfficial = hasOff && correct && !offCorrect;
      v.streakAt = correct ? m.streak + 1 : 0;
      if (correct) {
        v.gain = v.payout; v.net = v.payout - amt;
        m.wallet.avail += v.payout;            // 예측 중 해제 + 원금·순수익 수령
        m.net += v.net; cs.net += v.net;
        m.streak += 1; m.best = Math.max(m.best, m.streak);
        m.correctCount += 1; cs.hit += 1; cs.streak += 1; cs.best = Math.max(cs.best, cs.streak);
        if (v.allin) m.flags.allinWin = true;
      } else {
        v.gain = 0; v.net = -amt;              // 원금은 이미 차감됨 → 순수익만 마이너스 반영
        m.net -= amt; cs.net -= amt;
        m.streak = 0; cs.streak = 0;
      }
      out.payout = v.payout; out.gain = v.gain; out.net = v.net;
      if (hasOff && correct && !offCorrect) { m.vsWins += 1; out.vs = 'win'; }
      else if (hasOff && !correct && offCorrect) { m.vsLosses += 1; out.vs = 'lose'; }
      else out.vs = 'draw';
      out.streak = m.streak;
    }
    save();
    return out;
  }

  function addIssue(f) {
    var q = (f.question || '').trim();
    if (!q) return { ok: false, msg: '질문을 입력해 주세요' };
    // 공식 예상 확률을 비우면 '공식 예상 없음' 이슈 (상세에는 비교 카드 대신 24시간 흐름 1줄, 홈 vs 메타 없음)
    var opRaw = parseInt(f.officialProb, 10), hasOp = !isNaN(opRaw), op = hasOp ? clamp(opRaw, 1, 99) : null;
    var hours = clamp(parseFloat(f.hours) || 24, 0.1, 24 * 30);
    var now = Date.now(), seed = (now % 100000) | 0;
    var cat = CATEGORIES.indexOf(f.category) >= 0 ? f.category : '문화';
    var it = {
      id: uid('i'), category: cat, question: q,
      criteria: (f.criteria || '').trim() || '마감 시점 공식 발표 기준으로 정산',
      logoUrl: '', logoText: cat.charAt(0), logoBg: '#111111',
      hm: { side: seed % 2 ? 'YES' : 'NO', pct: 55 + (seed % 26) },
      status: 'open', result: null, yes: 20, no: 20, closesAt: now + hours * HOUR, createdAt: now,
      comments: []
    };
    if (hasOp) { it.officialLabel = (f.officialLabel || '').trim() || '공식 예상'; it.officialProb = op; it.officialSide = op >= 50 ? 'YES' : 'NO'; }
    it.series = makeSeries(now, 50, seed, 50);
    S().issues.unshift(it); save();
    return { ok: true, issue: it };
  }

  function reset() { state = seedState(); save(); }

  /* ---------- 랭킹 · 카테고리 타이틀 ---------- */
  // 모든 랭킹은 '예측 순수익(정산 손익)'과 적중/오답 기록만 사용 — 출석·구제금 보너스(wallet.bonus)는 절대 포함하지 않는다
  function allRows() {
    var m = me();
    var rows = S().users.map(function (u) { return { nick: u.nick, me: false, streak: u.streak, cats: u.cats }; });
    rows.push({ nick: m.nick, me: true, streak: m.streak, cats: m.cats });
    return rows;
  }
  function agg(row, cat) {
    if (cat && cat !== '전체') { var c = row.cats[cat] || emptyCat(); return { n: c.n, hit: c.hit, net: c.net }; }
    var s = { n: 0, hit: 0, net: 0 };
    CATEGORIES.forEach(function (k) { var c2 = row.cats[k] || emptyCat(); s.n += c2.n; s.hit += c2.hit; s.net += c2.net; });
    return s;
  }
  function rawGod(cat) {
    var rows = allRows().map(function (r) {
      var a = agg(r, cat);
      return { nick: r.nick, me: r.me, streak: r.streak, n: a.n, hit: a.hit, net: a.net };
    }).filter(function (r) { return r.me || r.n > 0; });
    rows.sort(function (a, b) { return b.net - a.net || (a.me ? 1 : 0) - (b.me ? 1 : 0) || (a.nick < b.nick ? -1 : 1); });
    rows.forEach(function (r, i) { r.rank = i + 1; });
    return rows;
  }
  function rawHuman(cat) {
    var rows = allRows().map(function (r) {
      var a = agg(r, cat), miss = a.n ? (a.n - a.hit) / a.n : 0;
      return { nick: r.nick, me: r.me, streak: r.streak, n: a.n, hit: a.hit, net: a.net, miss: miss, rev: Math.round(miss * 100) };
    }).filter(function (r) { return r.n >= TITLE_MIN && r.miss >= 0.6; });
    rows.sort(function (a, b) { return b.miss - a.miss || b.n - a.n || (a.nick < b.nick ? -1 : 1); });
    rows.forEach(function (r, i) { r.rank = i + 1; });
    return rows;
  }
  // 타이틀 보유자: 분야별 TOP 3 (해당 분야 3회 이상 정산 + 신의 촉은 순수익 > 0)
  function titles() {
    var t = { god: {}, human: {} };
    CATEGORIES.forEach(function (c) {
      t.god[c] = rawGod(c).filter(function (r) { return r.n >= TITLE_MIN && r.net > 0; }).slice(0, 3).map(function (r) { return r.nick; });
      t.human[c] = rawHuman(c).slice(0, 3).map(function (r) { return r.nick; });
    });
    return t;
  }
  function mkTitle(line, cat, rank) {
    return { line: line, cat: cat, rank: rank, text: (line === 'god' ? GOD_TITLE[cat] : HUMAN_TITLE[cat]) };
  }
  // 해당 카테고리에서 닉네임이 가진 네임드 뱃지 (신의 촉 우선)
  function lookup(t, nick, cat) {
    var i = t.god[cat] ? t.god[cat].indexOf(nick) : -1;
    if (i >= 0) return mkTitle('god', cat, i + 1);
    i = t.human[cat] ? t.human[cat].indexOf(nick) : -1;
    if (i >= 0) return mkTitle('human', cat, i + 1);
    return null;
  }
  function repLookup(t, nick) {
    var i, c;
    for (i = 0; i < CATEGORIES.length; i++) { c = CATEGORIES[i]; if (t.god[c].indexOf(nick) >= 0) return mkTitle('god', c, t.god[c].indexOf(nick) + 1); }
    for (i = 0; i < CATEGORIES.length; i++) { c = CATEGORIES[i]; if (t.human[c].indexOf(nick) >= 0) return mkTitle('human', c, t.human[c].indexOf(nick) + 1); }
    return null;
  }
  function titleFor(nick, cat) { return lookup(titles(), nick, cat); }
  // 댓글 목록처럼 여러 번 조회할 때: 랭킹 계산은 한 번만
  function titleFinder() { var t = titles(); return function (nick, cat) { return lookup(t, nick, cat); }; }
  function repTitle(nick) { return repLookup(titles(), nick); }
  function titleHolder(line, cat) {
    var list = line === 'god' ? rawGod(cat).filter(function (r) { return r.n >= TITLE_MIN && r.net > 0; }) : rawHuman(cat);
    return list[0] || null;
  }
  function godRanking(cat) {
    var t = titles(), rows = rawGod(cat || '전체'), one = cat && cat !== '전체';
    rows.forEach(function (r) {
      var ti = one ? (t.god[cat].indexOf(r.nick) >= 0 ? mkTitle('god', cat, t.god[cat].indexOf(r.nick) + 1) : null) : repLookup(t, r.nick);
      r.title = ti;
    });
    return rows;
  }
  function humanRanking(cat) {
    var t = titles(), rows = rawHuman(cat || '전체'), one = cat && cat !== '전체';
    rows.forEach(function (r) {
      r.title = one ? (t.human[cat].indexOf(r.nick) >= 0 ? mkTitle('human', cat, t.human[cat].indexOf(r.nick) + 1) : null) : repLookup(t, r.nick);
    });
    return rows;
  }
  function myRankInfo(cat) {
    var r = godRanking(cat || '전체'), idx = r.findIndex(function (x) { return x.me; });
    var above = idx > 0 ? r[idx - 1] : null;
    return { rank: idx + 1, total: r.length, net: r[idx].net, n: r[idx].n, gap: above ? above.net - r[idx].net + 1 : 0, aboveNick: above ? above.nick : null };
  }
  // 내가 가진 카테고리 타이틀 목록
  function myTitles() {
    var t = titles(), nick = me().nick, out = [];
    CATEGORIES.forEach(function (c) {
      var i = t.god[c].indexOf(nick); if (i >= 0) out.push(mkTitle('god', c, i + 1));
    });
    CATEGORIES.forEach(function (c) {
      var i = t.human[c].indexOf(nick); if (i >= 0) out.push(mkTitle('human', c, i + 1));
    });
    return out;
  }

  /* ---------- 달성형 뱃지 ---------- */
  function catSummary() {
    var m = me(), t = titles();
    return CATEGORIES.map(function (c) {
      var cs = m.cats[c] || emptyCat(), miss = cs.n ? (cs.n - cs.hit) / cs.n : 0;
      return {
        cat: c, n: cs.n, hit: cs.hit, net: cs.net, streak: cs.streak, best: cs.best,
        god: t.god[c].indexOf(m.nick) >= 0, human: t.human[c].indexOf(m.nick) >= 0,
        streak3: cs.best >= 3, rev: cs.n >= 3 && miss >= 2 / 3
      };
    });
  }
  function achievements() { // 카테고리 무관 달성 뱃지
    var m = me();
    function b(key, name, desc, cur, need) { return { key: key, name: name, desc: desc, cur: Math.min(cur, need), need: need, got: cur >= need }; }
    return [
      b('allin', '풀파워 생존자', '전액 참여로 적중', m.flags.allinWin ? 1 : 0, 1),
      b('streak5', '5연승 달성', '5연속 적중', m.best, 5),
      b('attend', '7일 개근', '7일 연속 출석', m.attend.max, 7)
    ];
  }
  // 대표 뱃지: 타이틀 > 카테고리 달성 뱃지 > 일반 달성 뱃지
  function repBadge() {
    var t = repTitle(me().nick);
    if (t) return t;
    var cs = catSummary(), i;
    for (i = 0; i < cs.length; i++) if (cs[i].streak3) return { line: 'ach', text: cs[i].cat + ' 3연승' };
    for (i = 0; i < cs.length; i++) if (cs[i].rev) return { line: 'human', text: cs[i].cat + ' 역지표 각성' };
    var a = achievements().filter(function (x) { return x.got; })[0];
    return a ? { line: 'ach', text: a.name } : null;
  }
  // 새 뱃지 획득 감지용 (정산 전후 비교)
  function badgeKeys() {
    var keys = myTitles().map(function (x) { return x.text; });
    catSummary().forEach(function (c) { if (c.streak3) keys.push(c.cat + ' 3연승'); if (c.rev) keys.push(c.cat + ' 역지표 각성'); });
    achievements().forEach(function (a) { if (a.got) keys.push(a.name); });
    return keys;
  }

  /* ---------- 미확인 정산 결과 (9:16 인증 카드 진입 동선) ---------- */
  // 내가 참여해 정산된 이슈 ID 목록 (최근 정산이 먼저)
  function settledResults() {
    var m = me(), rows = [], id, v, it;
    for (id in m.votes) {
      v = m.votes[id]; it = issue(id);
      if (v && v.result != null && it && it.status === 'settled') rows.push({ id: id, t: v.settledAt || 0 });
    }
    rows.sort(function (a, b) { return b.t - a.t; });
    return rows.map(function (r) { return r.id; });
  }
  function isSeen(id) { return me().seenResultIds.indexOf(id) >= 0; }
  function unseenResults() { return settledResults().filter(function (id) { return !isSeen(id); }); }
  function markSeen(id) {
    var seen = me().seenResultIds;
    if (seen.indexOf(id) >= 0) return false;
    seen.push(id); save(); return true;
  }
  // 홈 '결과 도착' 배너 대상: 미확인 중 가장 최근 1건, 없으면 정산 완료 중 가장 최근 1건
  function latestResult() {
    var un = unseenResults(), id = un[0] || settledResults()[0];
    if (!id) return null;
    return { id: id, unseen: un.indexOf(id) >= 0, closed: me().bannerClosedIds.indexOf(id) >= 0 };
  }
  // 테스트용: 확인 기록(확인한 결과 · 닫은 배너)만 비운다. 포인트·참여·정산 기록은 절대 건드리지 않음. 반환: 다시 미확인이 된 결과 개수
  function resetSeenResults() {
    var m = me();
    m.seenResultIds = []; m.bannerClosedIds = [];
    save();
    return unseenResults().length;
  }
  function closeResultBanner(id) {
    var c = me().bannerClosedIds;
    if (c.indexOf(id) < 0) { c.push(id); save(); }
  }

  // 인간 지표(똥촉) '반대 적중률' (재미용 가상 지표: 대세를 따라갈수록 더 빛남)
  function reverseRate(v) { return clamp(Math.round(60 + (v && v.prob ? v.prob : 50) * 0.35), 70, 95); }
  function hitRate() { var m = me(); return m.settledCount ? Math.round((m.correctCount / m.settledCount) * 100) : 0; }

  /* ---------- 구글 시트 연동 (A 방식) ---------- */
  function hashStr(str) {
    var h = 2166136261, i;
    for (i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function syncFromSheet(onDone) {
    if (!SHEET_API_URL || SHEET_API_URL.indexOf('https://script.google.com/') !== 0) {
      if (onDone) onDone({ ok: false, reason: 'no_url' });
      return Promise.resolve({ ok: false, reason: 'no_url' });
    }
    return fetch(SHEET_API_URL)
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (!data || !data.ok || !Array.isArray(data.items) || !data.items.length) {
          if (onDone) onDone({ ok: false, reason: 'empty' });
          return { ok: false, reason: 'empty' };
        }
        var s = S(), now = Date.now(), byId = {}, next = [], toSettle = [], seenIds = {};
        s.issues.forEach(function (it) { byId[it.id] = it; });

        data.items.forEach(function (raw) {
          var id = String(raw.id || '').trim();
          if (!id || seenIds[id]) return;
          seenIds[id] = true;

          var sheetStatus = String(raw.status || 'OPEN').trim().toLowerCase();
          if (sheetStatus !== 'open' && sheetStatus !== 'closed' && sheetStatus !== 'settled') sheetStatus = 'open';
          var sheetResult = (raw.result === 'YES' || raw.result === 'NO') ? raw.result : null;
          var closesAt = Date.parse(raw.closesAt);
          if (isNaN(closesAt)) closesAt = now + 24 * HOUR;
          var cat = CATEGORIES.indexOf(raw.category) >= 0 ? raw.category : '생활';
          var hasOp = raw.officialProb !== null && raw.officialProb !== '' && !isNaN(Number(raw.officialProb));
          var op = hasOp ? clamp(Math.round(Number(raw.officialProb)), 1, 99) : null;

          var prev = byId[id], it;
          if (prev) {
            it = prev;
            it.category = cat;
            it.question = raw.question || it.question;
            it.criteria = raw.criteria || it.criteria;
            it.closesAt = closesAt;
            it.logoUrl = raw.logoUrl || '';
            it.logoText = raw.logoText || cat.charAt(0);
            it.logoBg = raw.logoBg || '#111827';
            it.archived = false;
            if (hasOp) {
              it.officialLabel = raw.officialLabel || '공식 예상';
              it.officialProb = op;
              it.officialSide = op >= 50 ? 'YES' : 'NO';
            } else {
              delete it.officialLabel; delete it.officialProb; delete it.officialSide;
            }
            if (sheetStatus === 'settled' && sheetResult && it.status !== 'settled') {
              toSettle.push({ id: id, result: sheetResult });
            } else if (sheetStatus !== 'settled') {
              it.status = sheetStatus;
              it.result = null;
            }
          } else {
            var seed = hashStr(id);
            it = {
              id: id, category: cat,
              question: raw.question || '',
              criteria: raw.criteria || '마감 시점 공식 발표 기준으로 정산',
              logoUrl: raw.logoUrl || '',
              logoText: raw.logoText || cat.charAt(0),
              logoBg: raw.logoBg || '#111827',
              hm: { side: seed % 2 ? 'YES' : 'NO', pct: 55 + (seed % 26) },
              status: sheetStatus,
              result: sheetStatus === 'settled' ? sheetResult : null,
              yes: 0, no: 0, closesAt: closesAt, createdAt: now, comments: []
            };
            if (hasOp) {
              it.officialLabel = raw.officialLabel || '공식 예상';
              it.officialProb = op;
              it.officialSide = op >= 50 ? 'YES' : 'NO';
            }
            it.series = makeSeries(now, 50, seed, 50);
          }
          next.push(it);
        });

        // 체험용 과거 정산 기록(archived)이나 내가 이미 참여한 이슈는 유지
        s.issues.forEach(function (it) {
          if (!seenIds[it.id] && (it.archived || s.me.votes[it.id])) next.push(it);
        });

        s.issues = next;
        toSettle.forEach(function (job) { settle(job.id, job.result); });
        save();

        try { global.dispatchEvent(new CustomEvent('chok:synced', { detail: { count: data.items.length } })); } catch (e) {}
        if (onDone) onDone({ ok: true, count: data.items.length });
        return { ok: true, count: data.items.length };
      })
      .catch(function (err) {
        if (onDone) onDone({ ok: false, error: err });
        return { ok: false, error: err };
      });
  }

  global.Store = {
    CATEGORIES: CATEGORIES, STAMP: STAMP, GOD_TITLE: GOD_TITLE, HUMAN_TITLE: HUMAN_TITLE, TITLE_MIN: TITLE_MIN,
    START_POINTS: START_POINTS, RELIEF_AMOUNT: RELIEF_AMOUNT, RELIEF_LIMIT: RELIEF_LIMIT,
    issues: issues, issue: issue, me: me, participants: participants,
    probYes: probYes, probInt: probInt, sideProb: sideProb, pointsFor: pointsFor, calc: calc,
    isClosed: isClosed, myVote: myVote,
    wallet: wallet, lockedPoints: lockedPoints,
    attendInfo: attendInfo, checkIn: checkIn, reliefInfo: reliefInfo, claimRelief: claimRelief,
    simulateNextDay: simulateNextDay, setAvail50: setAvail50,
    placeBet: placeBet, addComment: addComment, settle: settle, addIssue: addIssue, reset: reset,
    godRanking: godRanking, humanRanking: humanRanking, myRankInfo: myRankInfo, titleHolder: titleHolder,
    titleFor: titleFor, titleFinder: titleFinder, repTitle: repTitle, myTitles: myTitles, catSummary: catSummary, achievements: achievements,
    repBadge: repBadge, badgeKeys: badgeKeys, hitRate: hitRate, reverseRate: reverseRate,
    settledResults: settledResults, unseenResults: unseenResults, isSeen: isSeen, markSeen: markSeen, latestResult: latestResult, closeResultBanner: closeResultBanner, resetSeenResults: resetSeenResults,
    weeklyDeadline: weeklyDeadline,
    syncFromSheet: syncFromSheet,
    fmtRemain: fmtRemain, fmtAgo: fmtAgo, fmtClock: fmtClock, fmtNum: fmtNum
  };
})(window);