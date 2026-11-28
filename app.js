(function () {
  'use strict';
  var M = window.GradeModel;
  var D = window.AdmissionData;
  var NAESIN = ['gyogwa', 'hakjong'];
  var KINDS = ['gyogwa', 'hakjong', 'jeongsi'];
  var KIND_LABEL = { gyogwa: '학생부교과', hakjong: '학생부종합', jeongsi: '정시(수능)' };
  var BAND_LABEL = { safe: '안정', fit: '적정', reach: '소신', risk: '상향' };
  var KEY_LABEL = { all: '전과목', hum: '국영수사', sci: '국영수과' };
  var METRIC_LABEL = { '70': '70%컷', '50': '50%컷', avg: '평균', grade: '등급', pct: '백분위', pct70: '백분위 70%컷', pctavg: '백분위 평균', pct50: '백분위 50%컷', pct_subj70: '국수탐 백분위 70%컷 평균', pct_subjavg: '국수탐 백분위 평균', pct_subj50: '국수탐 백분위 50%컷 평균', pct_subj: '국수탐 백분위 평균' };
  var HAK_ADJ = {
    acad: { '상': -0.12, '중': 0, '하': 0.15 },
    career: { '상': -0.10, '중': 0, '하': 0.12 },
    comm: { '상': -0.04, '중': 0, '하': 0.06 }
  };
  var PAGE = 50;
  var STORE_KEY = 'naesin-map-v2';

  // 합격선을 잠재 위치와 5등급제 값으로 미리 바꿔 둔다
  D.departments.forEach(function (d) {
    d.z = {}; d.cut5 = {};
    NAESIN.forEach(function (k) {
      var c = d.cut[k];
      if (c == null) return;
      d.z[k] = M.toZ(c, 9);
      d.cut5[k] = M.fromZ(d.z[k], 5);
    });
  });
  var BY_ID = D.departments;

  var SAMPLE_ROWS = [
    ['1-1', '국어', '공통국어1', 4, 2], ['1-1', '수학', '공통수학1', 4, 1], ['1-1', '영어', '공통영어1', 4, 2],
    ['1-1', '사회', '한국사1', 3, 1], ['1-1', '사회', '통합사회1', 4, 2], ['1-1', '과학', '통합과학1', 4, 2],
    ['1-2', '국어', '공통국어2', 4, 2], ['1-2', '수학', '공통수학2', 4, 2], ['1-2', '영어', '공통영어2', 4, 1],
    ['1-2', '사회', '한국사2', 3, 2], ['1-2', '사회', '통합사회2', 4, 1], ['1-2', '과학', '통합과학2', 4, 3],
    ['2-1', '국어', '문학', 4, 2], ['2-1', '수학', '대수', 4, 2], ['2-1', '영어', '영어Ⅰ', 4, 2],
    ['2-1', '사회', '사회와 문화', 3, 1], ['2-1', '과학', '물리학', 3, 3], ['2-1', '과학', '생명과학', 3, 2]
  ].map(function (r) { return { sem: r[0], grp: r[1], name: r[2], cr: r[3], gr: r[4] }; });

  var SOCIAL = ['생활과 윤리', '윤리와 사상', '한국지리', '세계지리', '동아시아사', '세계사', '경제', '정치와 법', '사회·문화'];
  var SCIENCE = ['물리학Ⅰ', '화학Ⅰ', '생명과학Ⅰ', '지구과학Ⅰ', '물리학Ⅱ', '화학Ⅱ', '생명과학Ⅱ', '지구과학Ⅱ'];

  var state = {
    view: 'gyogwa',
    listView: 'gyogwa',
    scale: 5,
    grades: { all: '1.84', hum: '1.66', sci: '1.98' },
    edited: false,
    reflect: 'track',
    hak: { acad: '중', career: '중', comm: '중', interest: 'any' },
    sn: { korSel: '화법과 작문', kor: '89', mathSel: '미적분', math: '85', eng: '2', hist: '3', t1Sel: '생명과학Ⅰ', t1: '88', t2Sel: '지구과학Ⅰ', t2: '91' },
    snEdited: false,
    filter: { q: '', group: '', field: '', type: '', sort: 'cut', show: 5, realOnly: false, bands: { safe: true, fit: true, reach: true, risk: false } },
    shown: PAGE,
    calcScale: 5,
    rows: SAMPLE_ROWS.map(function (r) { return Object.assign({}, r); })
  };

  try {
    var saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      ['scale', 'edited', 'reflect', 'calcScale', 'snEdited'].forEach(function (k) { if (saved[k] != null) state[k] = saved[k]; });
      if (saved.grades) state.grades = Object.assign(state.grades, saved.grades);
      if (saved.hak) state.hak = Object.assign(state.hak, saved.hak);
      if (saved.sn) state.sn = Object.assign(state.sn, saved.sn);
      if (saved.filter) {
        state.filter = Object.assign(state.filter, saved.filter);
        state.filter.bands = Object.assign({ safe: true, fit: true, reach: true, risk: false }, saved.filter.bands || {});
      }
      if (Array.isArray(saved.rows)) state.rows = saved.rows;
    }
  } catch (e) { /* 저장소를 못 쓰면 예시 값으로 시작 */ }

  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify({
          scale: state.scale, grades: state.grades, edited: state.edited, reflect: state.reflect, hak: state.hak,
          sn: state.sn, snEdited: state.snEdited, filter: state.filter, calcScale: state.calcScale, rows: state.rows
        }));
      } catch (e) { /* 무시 */ }
    }, 250);
  }

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function f2(x) { return (Math.round(x * 100) / 100).toFixed(2); }
  function f1(x) { return (Math.round(x * 10) / 10).toFixed(1); }
  function maxOf(scale) { return scale === 9 ? 9 : 5; }

  function parseGrade(str, scale) {
    if (str == null) return null;
    var s = String(str).trim().replace(',', '.');
    if (s === '') return null;
    var v = Number(s);
    if (!isFinite(v) || v < 1 || v > maxOf(scale)) return NaN;
    return v;
  }
  function parsePct(str) {
    var s = String(str == null ? '' : str).trim();
    if (s === '') return null;
    var v = Number(s);
    return isFinite(v) && v >= 0 && v <= 100 ? v : NaN;
  }

  function setPressed(group, attr, value) {
    group.querySelectorAll('button[' + attr + ']').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute(attr) === String(value)));
    });
  }

  /* ---------- 내 성적 (내신) ---------- */
  var gInputs = { all: $('gAll'), hum: $('gHum'), sci: $('gSci') };

  function readGrades() {
    var out = {}, bad = false;
    Object.keys(gInputs).forEach(function (k) {
      var v = parseGrade(state.grades[k], state.scale);
      gInputs[k].setAttribute('aria-invalid', String(v !== null && isNaN(v)));
      if (v !== null && isNaN(v)) { bad = true; v = null; }
      out[k] = v;
    });
    if (out.all == null) {
      var parts = [out.hum, out.sci].filter(function (v) { return v != null; });
      if (parts.length) out.all = parts.reduce(function (a, b) { return a + b; }, 0) / parts.length;
    }
    if (out.all == null) return { ok: false, bad: bad };
    var g = { all: out.all, hum: out.hum != null ? out.hum : out.all, sci: out.sci != null ? out.sci : out.all };
    return { ok: true, bad: bad, g: g, z: { all: M.toZ(g.all, state.scale), hum: M.toZ(g.hum, state.scale), sci: M.toZ(g.sci, state.scale) } };
  }

  function inScale(value, z, scale) { return scale === state.scale ? value : M.fromZ(z, scale); }

  /* ---------- 수능 ---------- */
  function readSuneung() {
    var sn = state.sn, bad = false, out = {};
    ['kor', 'math', 't1', 't2'].forEach(function (k) {
      var v = parsePct(sn[k]);
      var el = $('sn_' + k);
      if (el) el.setAttribute('aria-invalid', String(v !== null && isNaN(v)));
      if (v === null || isNaN(v)) { if (v !== null) bad = true; out[k] = null; } else out[k] = v;
    });
    out.eng = Number(sn.eng) || 1;
    out.hist = Number(sn.hist) || 1;
    out.mathSel = sn.mathSel;
    out.sciCount = [sn.t1Sel, sn.t2Sel].filter(function (s) { return SCIENCE.indexOf(s) !== -1; }).length;
    var ok = out.kor != null && out.math != null && out.t1 != null && out.t2 != null;
    return { ok: ok, bad: bad, sc: out };
  }

  function jeongsiScore(d, sn) {
    var s = M.suneungScore(sn.sc, d.track, d.cut.jeongsi);
    // 자연·의약 학과: 확률과 통계, 사회탐구 응시는 가산점을 못 받는 만큼 낮춘다
    if (d.field === '자연공학' || d.field === '의약') {
      if (sn.sc.mathSel === '확률과 통계') s -= 1.0;
      if (sn.sc.sciCount === 0) s -= 1.0;
    }
    return s;
  }

  /* ---------- 가능성 계산 ---------- */
  function hakAdjust(d) {
    var career = state.hak.career;
    if (state.hak.interest !== 'any' && state.hak.interest !== d.field) career = '하';
    return HAK_ADJ.acad[state.hak.acad] + HAK_ADJ.career[career] + HAK_ADJ.comm[state.hak.comm];
  }

  function evaluate(d, kind, ctx) {
    if (d.cut[kind] == null) return null;
    if (kind === 'jeongsi') {
      if (!ctx.sn.ok) return null;
      var score = jeongsiScore(d, ctx.sn);
      var p = M.chanceJeongsi(score, d.cut.jeongsi);
      return { p: p, band: M.band(p), mine: score, cut: d.cut.jeongsi, unit: 'pct', note: '환산 백분위' };
    }
    if (!ctx.r.ok) return null;
    var key, sz;
    if (kind === 'gyogwa') {
      key = state.reflect === 'all' || d.track === 'a' ? 'all' : (d.track === 'h' ? 'hum' : 'sci');
      sz = ctx.r.z[key];
    } else {
      key = 'all';
      sz = ctx.r.z.all + hakAdjust(d);
    }
    var pr = M.chance(sz, d.z[kind], kind);
    var show = state.filter.show;
    return {
      p: pr, band: M.band(pr), key: key,
      mine: inScale(ctx.r.g[key], ctx.r.z[key], show),
      cut: show === 9 ? d.cut[kind] : d.cut5[kind],
      unit: show === 9 ? 'g9' : 'g5', note: KEY_LABEL[key]
    };
  }

  function context() { return { r: readGrades(), sn: readSuneung() }; }

  /* ---------- 목록 ---------- */
  function matches(d, kind) {
    var f = state.filter;
    if (f.group && d.group !== f.group) return false;
    if (f.field && d.field !== f.field) return false;
    if (f.type && d.type !== f.type) return false;
    if (f.realOnly && d.src[kind] !== 'real') return false;
    if (f.q) {
      var q = f.q.replace(/\s+/g, '').toLowerCase();
      if ((d.uni + d.name).replace(/\s+/g, '').toLowerCase().indexOf(q) === -1) return false;
    }
    return true;
  }

  function hardness(d, kind) { return kind === 'jeongsi' ? -d.cut.jeongsi : d.z[kind]; }

  function sortItems(items, kind) {
    var s = state.filter.sort;
    items.sort(function (a, b) {
      if (s === 'chance') return b.e.p - a.e.p || hardness(a.d, kind) - hardness(b.d, kind);
      if (s === 'chanceAsc') return a.e.p - b.e.p || hardness(a.d, kind) - hardness(b.d, kind);
      if (s === 'name') return a.d.uni.localeCompare(b.d.uni, 'ko') || a.d.name.localeCompare(b.d.name, 'ko');
      return hardness(a.d, kind) - hardness(b.d, kind) || b.e.p - a.e.p;
    });
    return items;
  }

  function fmtVal(v, unit) { return unit === 'pct' ? f1(v) : f2(v); }

  function srcChip(d, kind) {
    var s = d.src[kind];
    if (s === 'real') {
      var m = d.info[kind] && d.info[kind].main;
      return '<span class="src real" title="대학 발표 입시결과">실제 ' + (m && m.year ? esc(String(m.year).slice(2)) + '학년' : '') + '</span>';
    }
    return '<span class="src est" title="대학 대표 수준으로 만든 추정치">추정</span>';
  }

  function rowHTML(item, kind) {
    var d = item.d, e = item.e;
    var cutNote = e.unit === 'pct' ? '백분위' : (e.unit === 'g9' ? '9등급 환산' : '5등급');
    return '<li class="row band-' + e.band + '"><a class="row-link" href="#dept-' + d.id + '">' +
      '<div class="r-main"><div class="r-uni">' + esc(d.uni) + ' <small>' + esc(d.region) + ' · ' + esc(d.type) + '</small></div>' +
      '<div class="r-dept">' + esc(d.name) + ' <span class="tag">' + esc(d.field) + '</span>' + srcChip(d, kind) + '</div></div>' +
      '<div class="r-cut"><span class="lbl">합격선 (' + cutNote + ')</span><b>' + fmtVal(e.cut, e.unit) + '</b></div>' +
      '<div class="r-me"><span class="lbl">내 성적</span><b>' + fmtVal(e.mine, e.unit) + '</b><small>' + esc(e.note) + '</small></div>' +
      '<div class="r-chance"><div class="bar"><i style="width:' + e.p + '%"></i>' +
      '<span class="tick" style="left:35%"></span><span class="tick" style="left:60%"></span><span class="tick" style="left:80%"></span></div>' +
      '<span class="pct">' + e.p + '<small>%</small></span></div>' +
      '<div class="r-band"><span class="chip">' + BAND_LABEL[e.band] + '</span></div>' +
      '</a></li>';
  }

  var VIEW_COPY = {
    gyogwa: { eyebrow: '수시 · 학생부교과전형', title: '교과로 갈 수 있는 학과', desc: '내신 등급이 당락을 거의 결정하는 전형입니다. 합격선과 0.1등급만 달라도 가능성이 크게 바뀝니다.' },
    hakjong: { eyebrow: '수시 · 학생부종합전형', title: '학종으로 갈 수 있는 학과', desc: '성적과 함께 세특과 활동 내용을 봅니다. 같은 성적이라도 학생부 평가에 따라 결과가 달라지고 교과보다 가능성이 완만하게 움직입니다.' },
    jeongsi: { eyebrow: '정시 · 수능위주전형', title: '수능으로 갈 수 있는 학과', desc: '국어·수학·탐구 백분위와 영어 등급으로 학과별 가능성을 냅니다. 대학 입결의 국수탐 백분위 평균과 비교합니다.' },
    convert: { eyebrow: '5등급제 ↔ 9등급제', title: '등급 변환', desc: '2025학년도 고1부터 내신이 5등급제로 바뀌었습니다. 지금까지의 입시 결과는 모두 9등급제라서 비교하려면 환산이 필요합니다.' }
  };

  function renderList(ctx) {
    var kind = state.view;
    var isJ = kind === 'jeongsi';
    $('showWrap').hidden = isJ;
    $('headCut').textContent = isJ ? '합격선 (백분위)' : '합격선 (' + (state.filter.show === 9 ? '9등급 환산' : '5등급') + ')';
    setPressed($('showSeg'), 'data-show', state.filter.show);
    $('realOnly').checked = !!state.filter.realOnly;

    var empty = $('empty'), wrap = $('listWrap');
    var ready = isJ ? ctx.sn.ok : ctx.r.ok;
    if (!ready) {
      wrap.hidden = true; empty.hidden = false;
      empty.textContent = isJ ? '왼쪽에 국어·수학·탐구 백분위를 모두 넣으면 학과 목록이 나옵니다.' :
        (ctx.r.bad ? '입력한 등급이 범위를 벗어났습니다. 왼쪽 내 성적을 고쳐 주세요.' : '왼쪽 내 성적에 전과목 평균 등급을 넣으면 학과 목록이 나옵니다.');
      $('resultCount').textContent = ''; $('resultBasis').textContent = '';
      document.querySelectorAll('.band-btn .b-count').forEach(function (el) { el.textContent = '0'; });
      return;
    }

    var all = [];
    D.departments.forEach(function (d) {
      if (!matches(d, kind)) return;
      var e = evaluate(d, kind, ctx);
      if (e) all.push({ d: d, e: e });
    });
    var counts = { safe: 0, fit: 0, reach: 0, risk: 0 };
    all.forEach(function (it) { counts[it.e.band]++; });
    document.querySelectorAll('.band-btn').forEach(function (btn) {
      var b = btn.getAttribute('data-band');
      btn.setAttribute('aria-pressed', String(!!state.filter.bands[b]));
      btn.querySelector('.b-count').innerHTML = counts[b] + '<small>개</small>';
    });

    var items = sortItems(all.filter(function (it) { return state.filter.bands[it.e.band]; }), kind);
    var shown = items.slice(0, state.shown);
    $('list').innerHTML = shown.map(function (it) { return rowHTML(it, kind); }).join('');
    var realCount = items.filter(function (it) { return it.d.src[kind] === 'real'; }).length;
    $('resultCount').innerHTML = '조건에 맞는 학과 <b>' + items.length.toLocaleString('ko-KR') + '</b>개' +
      (items.length > shown.length ? ' 중 ' + shown.length + '개 표시' : '') + ' · 실제 입결 <b>' + realCount.toLocaleString('ko-KR') + '</b>개';
    $('resultBasis').textContent = kind === 'gyogwa'
      ? (state.reflect === 'all' ? '전과목 평균으로 비교' : '계열별 반영 과목 평균으로 비교')
      : (kind === 'hakjong' ? '전과목 평균 + 학생부 평가 반영' : '계열별 국수탐 가중 백분위 - 영어 감점');
    $('moreBtn').hidden = items.length <= shown.length;
    $('moreBtn').textContent = Math.min(PAGE, items.length - shown.length) + '개 더 보기';

    if (!items.length) {
      wrap.hidden = true; empty.hidden = false;
      var anyBand = Object.keys(state.filter.bands).some(function (b) { return state.filter.bands[b]; });
      empty.textContent = anyBand ? '조건에 맞는 학과가 없습니다. 검색어나 지역, 계열 조건을 넓혀 보세요.' : '위의 안정·적정·소신·상향 중 하나 이상을 눌러 켜 주세요.';
    } else {
      wrap.hidden = false; empty.hidden = true;
    }
  }

  /* ---------- 학과 상세 ---------- */
  function chartSVG(d, kind, ctx, e) {
    // 성적에 따른 합격 가능성 곡선
    var avail = ($('viewDetail').clientWidth || 640) - 40;
    var W = Math.max(300, Math.min(640, avail)), H = W < 420 ? 200 : 220, L = 40, R = 12, T = 14, B = 34;
    var pts = [], xs, toX, xLabel, ticks;
    if (kind === 'jeongsi') {
      var c = d.cut.jeongsi;
      var lo = Math.max(0, Math.floor(c - 12)), hi = Math.min(100, Math.ceil(c + 8));
      toX = function (v) { return L + (v - lo) / (hi - lo) * (W - L - R); };
      for (var v = lo; v <= hi; v += 0.25) pts.push([toX(v), M.chanceJeongsi(v, c)]);
      xs = e ? e.mine : null; xLabel = '내 환산 백분위';
      ticks = []; var st = W < 420 ? 4 : 2; for (var t = Math.ceil(lo / st) * st; t <= hi; t += st) ticks.push([toX(t), String(t)]);
    } else {
      var scale = state.filter.show;
      var gmin = 1, gmax = maxOf(scale);
      var cz = d.z[kind];
      var cutG = M.fromZ(cz, scale);
      var span = scale === 9 ? 1.6 : 0.9;
      var a = Math.max(gmin, cutG - span), b = Math.min(gmax, cutG + span);
      toX = function (g) { return L + (g - a) / (b - a) * (W - L - R); };
      var adj = kind === 'hakjong' ? hakAdjust(d) : 0;
      for (var g = a; g <= b + 1e-9; g += (b - a) / 120) pts.push([toX(g), M.chance(M.toZ(g, scale) + adj, cz, kind)]);
      xs = e ? e.mine : null; xLabel = '내 평균 등급 (' + scale + '등급제)';
      ticks = []; var step = (scale === 9 ? 0.5 : 0.25) * (W < 420 ? 2 : 1);
      for (var tg = Math.ceil(a / step) * step; tg <= b + 1e-9; tg += step) ticks.push([toX(tg), tg.toFixed(2)]);
    }
    var toY = function (p) { return T + (100 - p) / 100 * (H - T - B); };
    var path = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + toY(p[1]).toFixed(1); }).join(' ');
    var area = path + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + toY(0) + ' L' + pts[0][0].toFixed(1) + ' ' + toY(0) + ' Z';
    var grid = [0, 35, 60, 80, 100].map(function (p) {
      return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + toY(p) + '" y2="' + toY(p) + '" class="c-grid"></line>' +
        '<text x="' + (L - 6) + '" y="' + (toY(p) + 4) + '" class="c-lbl" text-anchor="end">' + p + '%</text>';
    }).join('');
    var xt = ticks.map(function (t) { return '<text x="' + t[0].toFixed(1) + '" y="' + (H - B + 16) + '" class="c-lbl" text-anchor="middle">' + t[1] + '</text>'; }).join('');
    var me = '';
    if (xs != null) {
      var mx = Math.min(W - R, Math.max(L, toX(xs)));
      me = '<line x1="' + mx + '" x2="' + mx + '" y1="' + T + '" y2="' + toY(0) + '" class="c-me"></line>' +
        '<circle cx="' + mx + '" cy="' + toY(e.p) + '" r="5" class="c-dot"></circle>' +
        '<text x="' + Math.min(W - R - 4, mx + 8) + '" y="' + (T + 12) + '" class="c-me-lbl" text-anchor="' + (mx > W - 120 ? 'end' : 'start') + '">나 ' + e.p + '%</text>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="성적별 합격 가능성 그래프">' + grid +
      '<path d="' + area + '" class="c-area"></path><path d="' + path + '" class="c-line"></path>' + xt + me +
      '<text x="' + ((L + W - R) / 2) + '" y="' + (H - 2) + '" class="c-lbl" text-anchor="middle">' + esc(xLabel) + '</text></svg>';
  }

  function recordsTable(d, kind) {
    var inf = d.info[kind];
    if (!inf) return '';
    var recs = inf.all.slice().sort(function (a, b) { return (b.year || 0) - (a.year || 0) || (b.cap || 0) - (a.cap || 0); });
    var isJ = kind === 'jeongsi';
    var rows = recs.map(function (r) {
      return '<tr><td>' + esc(r.jh || '-') + '</td><td class="n">' + esc(r.year || '-') + '</td><td class="n">' + (r.cap != null ? r.cap : '-') + '</td>' +
        '<td class="n">' + (r.rate != null ? esc(r.rate) : '-') + '</td><td class="n">' + (r.extra != null ? r.extra : '-') + '</td>' +
        '<td class="n"><b>' + (isJ ? f1(r.pct) : f2(r.cut)) + '</b> <small>' + esc(METRIC_LABEL[r.metric] || r.metric || '') + '</small></td></tr>';
    }).join('');
    var src = inf.source && inf.source.url ? '<a href="' + esc(inf.source.url) + '" target="_blank" rel="noopener">대학 발표 자료 (' + esc(inf.source.year) + '학년도 PDF)</a>' : '대학 발표 자료';
    return '<div class="tbl-wrap"><table class="rec"><thead><tr><th>전형</th><th>학년도</th><th>모집</th><th>경쟁률</th><th>충원</th><th>' + (isJ ? '백분위' : '등급 (9등급제)') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="hint">출처: ' + src + '. 표에서 자동으로 읽은 값이라 원본과 다를 수 있습니다.</p>';
  }

  function renderDetail(id, ctx) {
    var d = BY_ID[id];
    var box = $('viewDetail');
    if (!d) { box.innerHTML = '<p class="empty">학과를 찾을 수 없습니다. <a href="#' + state.listView + '">목록으로</a></p>'; return; }
    $('viewEyebrow').textContent = d.uni + ' · ' + d.region + ' · ' + d.type;
    $('viewTitle').textContent = d.name;
    $('viewDesc').textContent = d.field + ' 계열. 아래 세 전형의 가능성은 지금 입력한 내신과 수능 성적으로 계산했습니다.';

    var cards = KINDS.map(function (k) {
      if (d.cut[k] == null) {
        return '<div class="kcard none"><div class="k-head"><span>' + KIND_LABEL[k] + '</span></div><p class="hint">이 전형 자료가 없습니다.</p></div>';
      }
      var e = evaluate(d, k, ctx);
      var cutTxt, mineTxt;
      if (k === 'jeongsi') {
        cutTxt = f1(d.cut.jeongsi) + ' <small>백분위</small>';
        mineTxt = e ? f1(e.mine) + ' <small>환산 백분위</small>' : '수능 성적 없음';
      } else {
        cutTxt = f2(d.cut5[k]) + ' <small>5등급</small> · ' + f2(d.cut[k]) + ' <small>9등급</small>';
        mineTxt = e ? f2(inScale(ctx.r.g[e.key], ctx.r.z[e.key], 5)) + ' <small>' + esc(e.note) + '</small>' : '내신 없음';
      }
      return '<a class="kcard band-' + (e ? e.band : 'none') + (state.detailKind === k ? ' on' : '') + '" href="#dept-' + d.id + '" data-kind="' + k + '">' +
        '<div class="k-head"><span>' + KIND_LABEL[k] + '</span>' + srcChip(d, k) + '</div>' +
        '<div class="k-pct">' + (e ? e.p + '<small>%</small>' : '–') + (e ? ' <span class="chip">' + BAND_LABEL[e.band] + '</span>' : '') + '</div>' +
        '<dl><dt>합격선</dt><dd>' + cutTxt + '</dd><dt>내 성적</dt><dd>' + mineTxt + '</dd></dl></a>';
    }).join('');

    var k = state.detailKind && d.cut[state.detailKind] != null ? state.detailKind : KINDS.filter(function (x) { return d.cut[x] != null; })[0];
    state.detailKind = k;
    var e = evaluate(d, k, ctx);

    // 같은 대학 다른 학과, 비슷한 합격선
    var same = [], similar = [];
    D.departments.forEach(function (o) {
      if (o.id === d.id || o.cut[k] == null) return;
      var oe = evaluate(o, k, ctx);
      if (!oe) return;
      if (o.uni === d.uni) same.push({ d: o, e: oe });
      else {
        var diff = k === 'jeongsi' ? Math.abs(o.cut.jeongsi - d.cut.jeongsi) / 4 : Math.abs(o.z[k] - d.z[k]);
        similar.push({ d: o, e: oe, diff: diff });
      }
    });
    same.sort(function (a, b) { return b.e.p - a.e.p; });
    similar.sort(function (a, b) { return a.diff - b.diff; });
    function mini(list, withUni) {
      return list.map(function (it) {
        return '<li class="band-' + it.e.band + '"><a href="#dept-' + it.d.id + '"><span>' + (withUni ? esc(it.d.uni) + ' ' : '') + esc(it.d.name) + '</span>' +
          '<b class="pct">' + it.e.p + '<small>%</small></b></a></li>';
      }).join('');
    }

    var realBlock = d.src[k] === 'real' ? '<section class="card"><h2>' + KIND_LABEL[k] + ' 전형별 입결</h2>' + recordsTable(d, k) + '</section>' :
      '<section class="card"><h2>' + KIND_LABEL[k] + ' 입결</h2><p class="hint">이 대학의 ' + KIND_LABEL[k] + ' 실제 입결을 아직 넣지 못해 대학 대표 수준으로 만든 추정치를 보여 줍니다. 원서 전에 대학 입학처 자료를 꼭 확인하세요.</p></section>';

    box.innerHTML =
      '<p class="back"><a href="#' + state.listView + '">← ' + KIND_LABEL[state.listView === 'convert' ? 'gyogwa' : state.listView] + ' 목록으로</a></p>' +
      '<div class="kcards">' + cards + '</div>' +
      '<section class="card"><h2>' + KIND_LABEL[k] + ' · 성적에 따른 합격 가능성</h2>' + chartSVG(d, k, ctx, e) +
      '<p class="hint">' + (e ? '세로선이 지금 내 위치입니다. ' : '') + '곡선은 같은 학과에 성적만 바꿔 지원했을 때의 가능성입니다.</p></section>' +
      realBlock +
      '<div class="two">' +
      '<section class="card"><h2>' + esc(d.uni) + ' 다른 학과</h2><ol class="mini">' + (mini(same.slice(0, 10), false) || '<li class="hint">없음</li>') + '</ol></section>' +
      '<section class="card"><h2>합격선이 비슷한 다른 대학</h2><ol class="mini">' + (mini(similar.slice(0, 10), true) || '<li class="hint">없음</li>') + '</ol></section>' +
      '</div>';
    box.querySelectorAll('.kcard[data-kind]').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        state.detailKind = a.getAttribute('data-kind');
        renderDetail(id, context());
      });
    });
  }

  /* ---------- 등급 변환 ---------- */
  function buildStrip() {
    function bar(el, shares) {
      el.innerHTML = shares.map(function (s, i) {
        return '<div style="width:calc(' + s + '% - ' + (2 * (shares.length - 1) / shares.length).toFixed(2) + 'px)">' + (i + 1) + '</div>';
      }).join('');
    }
    function axis(el, cum) {
      el.innerHTML = cum.map(function (c) { return '<span style="left:' + (c * 100) + '%">' + Math.round(c * 100) + '</span>'; }).join('');
    }
    bar($('sbar9'), M.SHARE9); bar($('sbar5'), M.SHARE5);
    axis($('axis9'), M.CUM9); axis($('axis5'), M.CUM5);
  }
  function gradeAtPercent(pct, cum) {
    for (var i = 0; i < cum.length; i++) if (pct <= cum[i] * 100) return i + 1;
    return cum.length + 1;
  }
  function renderConvert(from) {
    var c5 = $('c5'), c9 = $('c9');
    var v5 = parseGrade(c5.value, 5), v9 = parseGrade(c9.value, 9);
    c5.setAttribute('aria-invalid', String(v5 !== null && isNaN(v5)));
    c9.setAttribute('aria-invalid', String(v9 !== null && isNaN(v9)));
    var z = null;
    if (from === 9) {
      if (v9 != null && !isNaN(v9)) { z = M.toZ(v9, 9); c5.value = f2(M.fromZ(z, 5)); c5.setAttribute('aria-invalid', 'false'); }
    } else if (v5 != null && !isNaN(v5)) {
      z = M.toZ(v5, 5); c9.value = f2(M.fromZ(z, 9)); c9.setAttribute('aria-invalid', 'false');
    }
    var marker = $('marker');
    if (z == null) { marker.hidden = true; $('convRank').textContent = '5등급제는 1.00~5.00, 9등급제는 1.00~9.00 사이 값을 넣어 주세요.'; return; }
    var pct = M.topPercent(z);
    marker.hidden = false;
    marker.style.left = Math.min(99.6, Math.max(0.4, pct)) + '%';
    var label = pct < 1 ? '상위 1% 이내' : '상위 약 ' + Math.round(pct) + '%';
    $('markerLabel').textContent = label;
    $('convRank').innerHTML = '이 성적은 전체 학생 중 <b>' + label + '</b> 위치로 봅니다.';
    var g9 = gradeAtPercent(pct, M.CUM9), g5 = gradeAtPercent(pct, M.CUM5);
    $('sbar9').querySelectorAll('div').forEach(function (el, i) { el.classList.toggle('on', i + 1 === g9); });
    $('sbar5').querySelectorAll('div').forEach(function (el, i) { el.classList.toggle('on', i + 1 === g5); });
    var cur = parseGrade(c5.value, 5);
    var near = cur != null && !isNaN(cur) ? Math.round(cur * 10) / 10 : null;
    $('ctable').querySelectorAll('li').forEach(function (li) {
      li.classList.toggle('on', near != null && Math.abs(Number(li.getAttribute('data-g')) - near) < 0.001);
    });
  }
  function buildTable() {
    var html = '';
    for (var i = 10; i <= 50; i++) {
      var g = i / 10;
      html += '<li data-g="' + g.toFixed(1) + '"><b>' + g.toFixed(1) + '</b><span>' + f2(M.convert(g, 5, 9)) + '</span></li>';
    }
    $('ctable').innerHTML = html;
  }

  /* ---------- 과목별 계산 ---------- */
  var SEMS = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2'];
  var GROUPS = ['국어', '수학', '영어', '사회', '과학', '기타'];
  function options(list, value) {
    return list.map(function (v) { return '<option' + (String(v) === String(value) ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('');
  }
  function renderCalc() {
    setPressed($('calcScaleSeg'), 'data-scale', state.calcScale);
    var gradeList = [];
    for (var g = 1; g <= maxOf(state.calcScale); g++) gradeList.push(g);
    $('calcRows').innerHTML = state.rows.map(function (r, i) {
      return '<tr data-i="' + i + '">' +
        '<td><select data-k="sem" aria-label="학기">' + options(SEMS, r.sem) + '</select></td>' +
        '<td><select data-k="grp" aria-label="교과">' + options(GROUPS, r.grp) + '</select></td>' +
        '<td><input data-k="name" value="' + esc(r.name || '') + '" placeholder="과목 이름" aria-label="과목 이름"></td>' +
        '<td><input data-k="cr" type="number" min="1" max="10" step="1" value="' + esc(r.cr) + '" aria-label="학점"></td>' +
        '<td><select data-k="gr" aria-label="등급">' + options(gradeList, Math.min(r.gr, maxOf(state.calcScale))) + '</select></td>' +
        '<td class="del"><button type="button" class="icon-btn" data-del="' + i + '" aria-label="이 과목 삭제">×</button></td></tr>';
    }).join('');
    renderCalcSum();
  }
  function calcAverages() {
    function avg(test) {
      var s = 0, c = 0;
      state.rows.forEach(function (r) {
        var cr = Number(r.cr), gr = Number(r.gr);
        if (!(cr > 0) || !(gr >= 1) || !test(r.grp)) return;
        s += cr * Math.min(gr, maxOf(state.calcScale)); c += cr;
      });
      return c ? { v: s / c, credits: c } : null;
    }
    return {
      all: avg(function () { return true; }),
      hum: avg(function (g) { return g === '국어' || g === '수학' || g === '영어' || g === '사회'; }),
      sci: avg(function (g) { return g === '국어' || g === '수학' || g === '영어' || g === '과학'; })
    };
  }
  function renderCalcSum() {
    var a = calcAverages();
    function show(x) { return x ? f2(x.v) : '–'; }
    $('calcSum').innerHTML = '전과목<b>' + show(a.all) + '</b> 국영수사<b>' + show(a.hum) + '</b> 국영수과<b>' + show(a.sci) + '</b><span>총 ' + (a.all ? a.all.credits : 0) + '학점</span>';
    $('calcApply').disabled = !a.all;
  }
  function openCalc() {
    var dlg = $('calcDialog');
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); } else { dlg.setAttribute('open', ''); }
    renderCalc();
  }
  function closeCalc() {
    var dlg = $('calcDialog');
    if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
  }

  /* ---------- 화면 전환 ---------- */
  function currentView() {
    var h = (location.hash || '').replace('#', '');
    if (/^dept-\d+$/.test(h)) return h;
    return ['hakjong', 'jeongsi', 'convert'].indexOf(h) !== -1 ? h : 'gyogwa';
  }

  function renderInputs(ctx) {
    Object.keys(gInputs).forEach(function (k) { if (document.activeElement !== gInputs[k]) gInputs[k].value = state.grades[k]; });
    setPressed($('scaleSeg'), 'data-scale', state.scale);
    $('rangeHint').textContent = '평균 등급을 1.00~' + maxOf(state.scale) + '.00 사이로 넣으세요. 국영수사·국영수과를 비워 두면 전과목 값을 씁니다.';
    $('exampleNote').hidden = state.edited;
    var line = $('convLine'), r = ctx.r;
    if (!r.ok) {
      line.textContent = r.bad ? '범위를 벗어난 값이 있습니다. 1.00~' + maxOf(state.scale) + '.00 사이로 넣어 주세요.' : '전과목 평균을 넣으면 결과가 나옵니다.';
    } else {
      var other = state.scale === 5 ? 9 : 5;
      line.innerHTML = other + '등급제로 환산하면 ' + [['전과목', 'all'], ['국영수사', 'hum'], ['국영수과', 'sci']].map(function (p) {
        return p[0] + ' <b>' + f2(M.fromZ(r.z[p[1]], other)) + '</b>';
      }).join(' · ');
    }
    // 수능
    ['kor', 'math', 't1', 't2'].forEach(function (k) {
      var el = $('sn_' + k);
      if (document.activeElement !== el) el.value = state.sn[k];
      var v = parsePct(state.sn[k]);
      $('sg_' + k).textContent = v != null && !isNaN(v) ? M.gradeFromPercentile(v) : '–';
    });
    ['korSel', 'mathSel', 't1Sel', 't2Sel', 'eng', 'hist'].forEach(function (k) { $('sn_' + k).value = state.sn[k]; });
    $('snExample').hidden = state.snEdited;
  }

  function render() {
    var v = currentView();
    var isDept = v.indexOf('dept-') === 0;
    if (!isDept && v !== 'convert') state.listView = v;
    if (!isDept) state.detailKind = null;
    state.view = isDept ? 'dept' : v;
    var tabView = isDept ? state.listView : v;
    document.querySelectorAll('.tabs a').forEach(function (a) {
      if (a.getAttribute('data-view') === tabView) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var ctx = context();
    var isConvert = v === 'convert';
    $('panel').hidden = isConvert;
    $('layout').classList.toggle('single', isConvert);
    $('viewList').hidden = isConvert || isDept;
    $('viewConvert').hidden = !isConvert;
    $('viewDetail').hidden = !isDept;
    document.querySelectorAll('[data-for]').forEach(function (el) {
      var f = el.getAttribute('data-for').split(' ');
      el.hidden = f.indexOf(isDept ? 'dept' : v) === -1;
    });
    renderInputs(ctx);
    if (isDept) {
      if (!state.detailKind && state.listView !== 'convert') state.detailKind = state.listView;
      renderDetail(Number(v.slice(5)), ctx);
      return;
    }
    $('viewEyebrow').textContent = VIEW_COPY[v].eyebrow;
    $('viewTitle').textContent = VIEW_COPY[v].title;
    $('viewDesc').textContent = VIEW_COPY[v].desc;
    if (!isConvert) renderList(ctx);
  }

  function initConvertFromGrades() {
    var r = readGrades();
    if (r.ok) { $('c5').value = f2(inScale(r.g.all, r.z.all, 5)); $('c9').value = f2(inScale(r.g.all, r.z.all, 9)); }
    else { $('c5').value = '2.00'; $('c9').value = ''; }
    renderConvert(5);
  }

  /* ---------- 이벤트 ---------- */
  var renderTimer = null;
  function soon() { clearTimeout(renderTimer); renderTimer = setTimeout(render, 120); }

  Object.keys(gInputs).forEach(function (k) {
    gInputs[k].addEventListener('input', function () { state.grades[k] = gInputs[k].value; state.edited = true; state.shown = PAGE; save(); soon(); });
    gInputs[k].addEventListener('blur', function () {
      var v = parseGrade(gInputs[k].value, state.scale);
      if (v != null && !isNaN(v)) { state.grades[k] = f2(v); gInputs[k].value = state.grades[k]; save(); }
    });
  });
  ['kor', 'math', 't1', 't2'].forEach(function (k) {
    $('sn_' + k).addEventListener('input', function () { state.sn[k] = this.value; state.snEdited = true; state.shown = PAGE; save(); soon(); });
  });
  ['korSel', 'mathSel', 't1Sel', 't2Sel', 'eng', 'hist'].forEach(function (k) {
    $('sn_' + k).addEventListener('change', function () { state.sn[k] = this.value; state.snEdited = true; state.shown = PAGE; save(); render(); });
  });

  $('scaleSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-scale]');
    if (!b) return;
    var to = Number(b.getAttribute('data-scale'));
    if (to === state.scale) return;
    Object.keys(state.grades).forEach(function (k) {
      var v = parseGrade(state.grades[k], state.scale);
      state.grades[k] = v != null && !isNaN(v) ? f2(M.convert(v, state.scale, to)) : '';
    });
    state.scale = to; save(); render();
  });
  $('reflectSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-reflect]');
    if (!b) return;
    state.reflect = b.getAttribute('data-reflect');
    setPressed($('reflectSeg'), 'data-reflect', state.reflect);
    state.shown = PAGE; save(); render();
  });
  document.querySelectorAll('[data-hak]').forEach(function (seg) {
    var key = seg.getAttribute('data-hak');
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-v]');
      if (!b) return;
      state.hak[key] = b.getAttribute('data-v');
      setPressed(seg, 'data-v', state.hak[key]);
      state.shown = PAGE; save(); render();
    });
  });
  $('interest').addEventListener('change', function () { state.hak.interest = this.value; state.shown = PAGE; save(); render(); });
  $('bands').addEventListener('click', function (e) {
    var b = e.target.closest('.band-btn');
    if (!b) return;
    var k = b.getAttribute('data-band');
    state.filter.bands[k] = !state.filter.bands[k];
    state.shown = PAGE; save(); render();
  });

  function fillSelect(el, list) { el.insertAdjacentHTML('beforeend', list.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('')); }
  fillSelect($('fGroup'), D.regionGroups);
  fillSelect($('fField'), D.fields);
  fillSelect($('fType'), D.types);
  var SHORT = { '생활과 윤리': '생윤', '윤리와 사상': '윤사', '한국지리': '한지', '세계지리': '세지', '동아시아사': '동사', '세계사': '세계사', '경제': '경제', '정치와 법': '정법', '사회·문화': '사문',
    '물리학Ⅰ': '물1', '화학Ⅰ': '화1', '생명과학Ⅰ': '생1', '지구과학Ⅰ': '지1', '물리학Ⅱ': '물2', '화학Ⅱ': '화2', '생명과학Ⅱ': '생2', '지구과학Ⅱ': '지2' };
  function subjOptions(list) { return list.map(function (v) { return '<option value="' + esc(v) + '">' + esc(SHORT[v] || v) + '</option>'; }).join(''); }
  $('sn_t1Sel').innerHTML = '<optgroup label="사회탐구">' + subjOptions(SOCIAL) + '</optgroup><optgroup label="과학탐구">' + subjOptions(SCIENCE) + '</optgroup>';
  $('sn_t2Sel').innerHTML = $('sn_t1Sel').innerHTML;

  $('q').addEventListener('input', function () { state.filter.q = this.value.trim(); state.shown = PAGE; save(); soon(); });
  [['fGroup', 'group'], ['fField', 'field'], ['fType', 'type'], ['fSort', 'sort']].forEach(function (p) {
    $(p[0]).addEventListener('change', function () { state.filter[p[1]] = this.value; state.shown = PAGE; save(); render(); });
  });
  $('realOnly').addEventListener('change', function () { state.filter.realOnly = this.checked; state.shown = PAGE; save(); render(); });
  $('showSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-show]');
    if (!b) return;
    state.filter.show = Number(b.getAttribute('data-show'));
    save(); render();
  });
  $('moreBtn').addEventListener('click', function () { state.shown += PAGE; render(); });
  $('c5').addEventListener('input', function () { renderConvert(5); });
  $('c9').addEventListener('input', function () { renderConvert(9); });

  $('openCalc').addEventListener('click', function () {
    if (!state.rows.length) state.rows = SAMPLE_ROWS.map(function (r) { return Object.assign({}, r); });
    openCalc();
  });
  $('calcClose').addEventListener('click', closeCalc);
  $('calcAdd').addEventListener('click', function () {
    var last = state.rows[state.rows.length - 1];
    state.rows.push({ sem: last ? last.sem : '1-1', grp: '국어', name: '', cr: 4, gr: Math.min(2, maxOf(state.calcScale)) });
    renderCalc(); save();
    var inputs = $('calcRows').querySelectorAll('input[data-k="name"]');
    if (inputs.length) inputs[inputs.length - 1].focus();
  });
  $('calcSample').addEventListener('click', function () { state.rows = SAMPLE_ROWS.map(function (r) { return Object.assign({}, r); }); state.calcScale = 5; renderCalc(); save(); });
  $('calcClear').addEventListener('click', function () { state.rows = []; renderCalc(); save(); });
  $('calcScaleSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-scale]');
    if (!b) return;
    state.calcScale = Number(b.getAttribute('data-scale'));
    renderCalc(); save();
  });
  $('calcRows').addEventListener('input', function (e) {
    var el = e.target, tr = el.closest('tr');
    if (!tr || !el.getAttribute('data-k')) return;
    var r = state.rows[Number(tr.getAttribute('data-i'))];
    var k = el.getAttribute('data-k');
    r[k] = k === 'cr' || k === 'gr' ? Number(el.value) : el.value;
    renderCalcSum(); save();
  });
  $('calcRows').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-del]');
    if (!b) return;
    state.rows.splice(Number(b.getAttribute('data-del')), 1);
    renderCalc(); save();
  });
  $('calcApply').addEventListener('click', function () {
    var a = calcAverages();
    if (!a.all) return;
    ['all', 'hum', 'sci'].forEach(function (k) { state.grades[k] = a[k] ? f2(M.convert(a[k].v, state.calcScale, state.scale)) : ''; });
    state.edited = true; state.shown = PAGE;
    save(); closeCalc(); render();
  });

  window.addEventListener('hashchange', function () {
    state.shown = PAGE;
    var wasConvert = state.view === 'convert';
    render();
    if (state.view === 'convert' && !wasConvert) initConvertFromGrades();
    window.scrollTo(0, 0);
  });

  $('q').value = state.filter.q;
  $('fGroup').value = state.filter.group;
  $('fField').value = state.filter.field;
  $('fType').value = state.filter.type;
  $('fSort').value = state.filter.sort;
  $('interest').value = state.hak.interest;
  setPressed($('reflectSeg'), 'data-reflect', state.reflect);
  document.querySelectorAll('[data-hak]').forEach(function (seg) { setPressed(seg, 'data-v', state.hak[seg.getAttribute('data-hak')]); });
  $('realCount').textContent = D.realUniversityCount;
  $('uniCount').textContent = D.universities.length;
  buildStrip();
  buildTable();
  render();
  initConvertFromGrades();
})();
