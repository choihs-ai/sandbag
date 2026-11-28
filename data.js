/*
 * 대학·학과 예상 합격선 데이터 (추정치)
 *
 * 숫자는 모두 9등급제 기준 70%컷 '추정치'다. 실제 입시 결과를 옮긴 것이 아니라
 * 대학별 대표 수준(g: 교과, j: 학종)에 학과별 보정값을 더해 만든 값이며,
 * 화면에서는 model.js로 5등급제로 환산해 쓴다.
 * 실제 입결(대학어디가 adiga.kr, 각 대학 입학처)을 구하면 이 파일만 바꾸면 된다.
 *
 * 대학 항목
 *   n: 이름, r: 소재지, t: 설립 구분
 *   g: 교과 대표 70%컷(9등급제, 교과전형이 없으면 null)
 *   j: 학종 대표 70%컷(9등급제)
 *   p: 학과 구성 (full 종합 / lang 인문 위주 / tech 공학 위주 / edu 교대 / sci 과기원)
 *   f: 추가 학과 (med 의예, dent 치의예, kmed 한의예, pharm 약학, vet 수의예,
 *               nurse 간호, semi 반도체 계약학과, teach 사범대)
 *   no: 구성에서 뺄 학과, add: 따로 더할 학과 [이름, 보정값, 계열, 반영교과]
 *
 * 학과 항목 (만들어지는 결과)
 *   field: 인문사회 / 자연공학 / 의약 / 교육
 *   track: h 국영수사, s 국영수과, a 전과목  (교과 '계열별 반영'에서 쓰는 과목 묶음)
 */
(function (global) {
  'use strict';

  var UNIVERSITIES = [
    // 서울
    { n: '서울대', r: '서울', t: '국립', g: null, j: 1.60, p: 'full', f: ['med', 'dent', 'pharm', 'vet', 'nurse', 'teach'] },
    { n: '연세대', r: '서울', t: '사립', g: 1.45, j: 1.95, p: 'full', f: ['med', 'dent', 'pharm', 'nurse', 'semi'] },
    { n: '고려대', r: '서울', t: '사립', g: 1.50, j: 2.00, p: 'full', f: ['med', 'nurse', 'semi', 'teach'] },
    { n: '서강대', r: '서울', t: '사립', g: 1.75, j: 2.35, p: 'full', f: ['semi'], no: ['건축학과', '건설환경공학과', '산업공학과', '사회복지학과', '행정학과'] },
    { n: '성균관대', r: '서울', t: '사립', g: 1.60, j: 2.25, p: 'full', f: ['med', 'pharm', 'semi', 'teach'] },
    { n: '한양대', r: '서울', t: '사립', g: 1.60, j: 2.20, p: 'full', f: ['med', 'nurse', 'semi', 'teach'] },
    { n: '중앙대', r: '서울', t: '사립', g: 1.90, j: 2.55, p: 'full', f: ['med', 'pharm', 'nurse', 'teach'] },
    { n: '경희대', r: '서울', t: '사립', g: 2.00, j: 2.60, p: 'full', f: ['med', 'dent', 'kmed', 'pharm', 'nurse'] },
    { n: '이화여대', r: '서울', t: '사립', g: 1.80, j: 2.40, p: 'full', f: ['med', 'pharm', 'nurse', 'teach'] },
    { n: '서울시립대', r: '서울', t: '국립', g: 2.00, j: 2.60, p: 'full', no: ['심리학과'] },
    { n: '한국외대', r: '서울', t: '사립', g: 2.10, j: 2.80, p: 'lang', add: [['영어교육과', -0.20, '교육', 'h']] },
    { n: '건국대', r: '서울', t: '사립', g: 2.10, j: 2.80, p: 'full', f: ['vet', 'teach'] },
    { n: '동국대', r: '서울', t: '사립', g: 2.15, j: 2.85, p: 'full', f: ['pharm', 'teach'] },
    { n: '홍익대', r: '서울', t: '사립', g: 2.30, j: 3.00, p: 'full', f: ['teach'], no: ['사회복지학과', '심리학과'] },
    { n: '숙명여대', r: '서울', t: '사립', g: 2.30, j: 3.00, p: 'full', f: ['pharm'], no: ['건설환경공학과'] },
    { n: '국민대', r: '서울', t: '사립', g: 2.50, j: 3.20, p: 'full' },
    { n: '숭실대', r: '서울', t: '사립', g: 2.50, j: 3.20, p: 'full' },
    { n: '세종대', r: '서울', t: '사립', g: 2.55, j: 3.30, p: 'full' },
    { n: '광운대', r: '서울', t: '사립', g: 2.60, j: 3.30, p: 'full', no: ['사학과', '철학과', '심리학과'] },
    { n: '서울과기대', r: '서울', t: '국립', g: 2.60, j: 3.20, p: 'tech', add: [['행정학과', 0.10, '인문사회', 'h'], ['영어영문학과', 0.15, '인문사회', 'h']] },
    { n: '명지대', r: '서울', t: '사립', g: 2.95, j: 3.60, p: 'full' },
    { n: '성신여대', r: '서울', t: '사립', g: 2.90, j: 3.60, p: 'full', f: ['nurse'], no: ['건설환경공학과'] },
    { n: '상명대', r: '서울', t: '사립', g: 3.05, j: 3.70, p: 'full' },
    { n: '서울여대', r: '서울', t: '사립', g: 3.10, j: 3.70, p: 'full', no: ['건설환경공학과'] },
    { n: '덕성여대', r: '서울', t: '사립', g: 3.30, j: 3.90, p: 'full', f: ['pharm'], no: ['건설환경공학과'] },
    { n: '동덕여대', r: '서울', t: '사립', g: 3.40, j: 4.00, p: 'full', f: ['pharm'], no: ['건설환경공학과'] },
    { n: '삼육대', r: '서울', t: '사립', g: 3.40, j: 3.90, p: 'full', f: ['pharm', 'nurse'] },
    { n: '한성대', r: '서울', t: '사립', g: 3.60, j: 4.20, p: 'full' },
    { n: '서경대', r: '서울', t: '사립', g: 4.00, j: 4.60, p: 'full' },

    // 경기·인천
    { n: '아주대', r: '경기', t: '사립', g: 2.30, j: 3.00, p: 'full', f: ['med', 'pharm', 'nurse'] },
    { n: '인하대', r: '인천', t: '사립', g: 2.40, j: 3.10, p: 'full', f: ['med', 'pharm', 'nurse'] },
    { n: '가톨릭대', r: '경기', t: '사립', g: 2.60, j: 3.30, p: 'full', f: ['med', 'pharm', 'nurse'] },
    { n: '단국대', r: '경기', t: '사립', g: 2.70, j: 3.30, p: 'full', f: ['teach'] },
    { n: '한국항공대', r: '경기', t: '사립', g: 2.70, j: 3.30, p: 'tech', add: [['항공우주공학과', -0.10, '자연공학', 's']] },
    { n: '가천대', r: '경기', t: '사립', g: 2.80, j: 3.50, p: 'full', f: ['med', 'kmed', 'pharm', 'nurse'] },
    { n: '인천대', r: '인천', t: '국립', g: 3.00, j: 3.60, p: 'full', f: ['teach'] },
    { n: '경기대', r: '경기', t: '사립', g: 3.30, j: 3.90, p: 'full' },
    { n: '한국공학대', r: '경기', t: '국립', g: 3.40, j: 3.90, p: 'tech' },
    { n: '강남대', r: '경기', t: '사립', g: 4.00, j: 4.50, p: 'full' },
    { n: '수원대', r: '경기', t: '사립', g: 4.00, j: 4.60, p: 'full' },

    // 충청
    { n: '충남대', r: '대전', t: '국립', g: 2.90, j: 3.40, p: 'full', f: ['med', 'pharm', 'vet', 'nurse', 'teach'] },
    { n: '충북대', r: '충북', t: '국립', g: 3.10, j: 3.60, p: 'full', f: ['med', 'pharm', 'vet', 'nurse', 'teach'] },
    { n: '고려대(세종)', r: '세종', t: '사립', g: 3.60, j: 4.00, p: 'full', f: ['pharm'] },
    { n: '공주대', r: '충남', t: '국립', g: 3.80, j: 4.20, p: 'full', f: ['teach'] },
    { n: '순천향대', r: '충남', t: '사립', g: 3.90, j: 4.30, p: 'full', f: ['med', 'pharm', 'nurse'] },
    { n: '한남대', r: '대전', t: '사립', g: 4.20, j: 4.60, p: 'full', f: ['teach'] },

    // 경상
    { n: '부산대', r: '부산', t: '국립', g: 2.30, j: 2.90, p: 'full', f: ['med', 'dent', 'pharm', 'nurse', 'teach'] },
    { n: '경북대', r: '대구', t: '국립', g: 2.50, j: 3.00, p: 'full', f: ['med', 'dent', 'pharm', 'vet', 'nurse', 'teach'] },
    { n: '부경대', r: '부산', t: '국립', g: 3.20, j: 3.70, p: 'full' },
    { n: '경상국립대', r: '경남', t: '국립', g: 3.40, j: 3.90, p: 'full', f: ['med', 'pharm', 'vet', 'nurse', 'teach'] },
    { n: '울산대', r: '울산', t: '사립', g: 3.40, j: 3.90, p: 'full', f: ['med', 'nurse'] },
    { n: '영남대', r: '경북', t: '사립', g: 3.40, j: 3.90, p: 'full', f: ['med', 'pharm', 'nurse', 'teach'] },
    { n: '계명대', r: '대구', t: '사립', g: 3.80, j: 4.30, p: 'full', f: ['med', 'pharm', 'nurse'] },
    { n: '동아대', r: '부산', t: '사립', g: 3.90, j: 4.30, p: 'full', f: ['med', 'nurse'] },
    { n: '인제대', r: '경남', t: '사립', g: 4.20, j: 4.50, p: 'full', f: ['med', 'pharm', 'nurse'] },

    // 전라
    { n: '전남대', r: '광주', t: '국립', g: 2.80, j: 3.30, p: 'full', f: ['med', 'dent', 'pharm', 'vet', 'nurse', 'teach'] },
    { n: '전북대', r: '전북', t: '국립', g: 3.00, j: 3.50, p: 'full', f: ['med', 'dent', 'pharm', 'vet', 'nurse', 'teach'] },
    { n: '조선대', r: '광주', t: '사립', g: 4.00, j: 4.40, p: 'full', f: ['med', 'dent', 'pharm', 'nurse', 'teach'] },
    { n: '원광대', r: '전북', t: '사립', g: 4.20, j: 4.60, p: 'full', f: ['med', 'dent', 'kmed', 'pharm', 'nurse', 'teach'] },

    // 강원·제주
    { n: '연세대(미래)', r: '강원', t: '사립', g: 3.40, j: 3.90, p: 'full', f: ['med', 'nurse'] },
    { n: '강원대', r: '강원', t: '국립', g: 3.50, j: 4.00, p: 'full', f: ['med', 'pharm', 'vet', 'nurse', 'teach'] },
    { n: '제주대', r: '제주', t: '국립', g: 3.70, j: 4.10, p: 'full', f: ['med', 'pharm', 'vet', 'nurse', 'teach'] },
    { n: '한림대', r: '강원', t: '사립', g: 3.90, j: 4.30, p: 'full', f: ['med', 'nurse'] },

    // 교육대학 (초등교육과)
    { n: '서울교대', r: '서울', t: '교대', g: null, j: 2.00, p: 'edu' },
    { n: '한국교원대', r: '충북', t: '교대', g: 2.20, j: 2.60, p: 'edu' },
    { n: '경인교대', r: '인천', t: '교대', g: 2.10, j: 2.60, p: 'edu' },
    { n: '부산교대', r: '부산', t: '교대', g: 2.40, j: 2.90, p: 'edu' },
    { n: '대구교대', r: '대구', t: '교대', g: 2.50, j: 3.00, p: 'edu' },
    { n: '청주교대', r: '충북', t: '교대', g: 2.50, j: 3.00, p: 'edu' },
    { n: '공주교대', r: '충남', t: '교대', g: 2.60, j: 3.10, p: 'edu' },
    { n: '광주교대', r: '광주', t: '교대', g: 2.60, j: 3.10, p: 'edu' },
    { n: '전주교대', r: '전북', t: '교대', g: 2.60, j: 3.10, p: 'edu' },
    { n: '진주교대', r: '경남', t: '교대', g: 2.70, j: 3.20, p: 'edu' },
    { n: '춘천교대', r: '강원', t: '교대', g: 2.70, j: 3.20, p: 'edu' },

    // 과학기술원 (학종만, 무학과 선발)
    { n: 'KAIST', r: '대전', t: '과기원', g: null, j: 1.50, p: 'sci', unit: '새내기과정학부' },
    { n: 'POSTECH', r: '경북', t: '과기원', g: null, j: 1.60, p: 'sci', unit: '무은재학부' },
    { n: 'UNIST', r: '울산', t: '과기원', g: null, j: 1.85, p: 'sci', unit: '이공계열' },
    { n: 'GIST', r: '광주', t: '과기원', g: null, j: 1.90, p: 'sci', unit: '기초교육학부' },
    { n: 'DGIST', r: '대구', t: '과기원', g: null, j: 2.00, p: 'sci', unit: '기초학부' }
  ];

  // 대학 대표 수준 대비 보정값 (9등급제, 음수일수록 합격선이 높다)
  var HUMANITIES = [
    ['경영학과', -0.15], ['경제학과', -0.10], ['미디어커뮤니케이션학과', -0.12], ['심리학과', -0.12],
    ['정치외교학과', -0.05], ['행정학과', 0.00], ['영어영문학과', 0.10], ['국어국문학과', 0.12],
    ['사학과', 0.18], ['사회복지학과', 0.20], ['철학과', 0.25], ['중어중문학과', 0.25]
  ];
  var SCIENCE = [
    ['컴퓨터공학과', -0.25], ['전자공학과', -0.20], ['화학공학과', -0.15], ['기계공학과', -0.08],
    ['생명과학과', -0.05], ['신소재공학과', -0.02], ['건축학과', 0.05], ['통계학과', 0.05],
    ['수학과', 0.10], ['화학과', 0.10], ['산업공학과', 0.12], ['물리학과', 0.22], ['건설환경공학과', 0.30]
  ];
  var TEACHING = [
    ['교육학과', -0.15, 'h'], ['국어교육과', -0.25, 'h'], ['영어교육과', -0.25, 'h'], ['수학교육과', -0.28, 's']
  ];

  // 의약계열은 대학 수준과의 차이가 작아서 따로 계산한다: [기준, 기울기, 하한]
  var MEDICAL = {
    med:   { name: '의예과',   g: [1.00, 0.12, 1.01], j: [1.05, 0.15, 1.04] },
    dent:  { name: '치의예과', g: [1.05, 0.15, 1.03], j: [1.10, 0.17, 1.08] },
    kmed:  { name: '한의예과', g: [1.15, 0.15, 1.10], j: [1.25, 0.18, 1.20] },
    pharm: { name: '약학과',   g: [1.10, 0.18, 1.05], j: [1.20, 0.20, 1.15] },
    vet:   { name: '수의예과', g: [1.25, 0.18, 1.15], j: [1.35, 0.20, 1.30] }
  };
  var MEDICAL_ORDER = ['med', 'dent', 'kmed', 'pharm', 'vet'];

  var REGION_GROUP = {
    '서울': '서울', '경기': '경기·인천', '인천': '경기·인천',
    '대전': '충청', '세종': '충청', '충남': '충청', '충북': '충청',
    '부산': '경상', '대구': '경상', '울산': '경상', '경북': '경상', '경남': '경상',
    '광주': '전라', '전남': '전라', '전북': '전라',
    '강원': '강원·제주', '제주': '강원·제주'
  };

  function round2(x) { return Math.round(x * 100) / 100; }

  function relative(base, offset) {
    if (base == null) return null;
    return round2(Math.max(1.02, base + offset));
  }

  function medical(base, rule, ref) {
    if (base == null) return null;
    return round2(Math.max(rule[2], rule[0] + (base - ref) * rule[1]));
  }

  function build() {
    var list = [];
    UNIVERSITIES.forEach(function (u) {
      var skip = u.no || [];
      var flags = u.f || [];
      function push(name, field, track, gCut, jCut) {
        if (skip.indexOf(name) !== -1) return;
        if (gCut == null && jCut == null) return;
        list.push({
          id: list.length,
          uni: u.n,
          region: u.r,
          group: REGION_GROUP[u.r],
          type: u.t,
          name: name,
          field: field,
          track: track,
          cut9: { gyogwa: gCut, hakjong: jCut }
        });
      }

      if (u.p === 'edu') {
        push('초등교육과', '교육', 'a', u.g, u.j);
        return;
      }
      if (u.p === 'sci') {
        push(u.unit, '자연공학', 's', null, u.j);
        return;
      }

      MEDICAL_ORDER.forEach(function (key) {
        if (flags.indexOf(key) === -1) return;
        var m = MEDICAL[key];
        push(m.name, '의약', 's', medical(u.g, m.g, 1.3), medical(u.j, m.j, 1.6));
      });
      if (flags.indexOf('nurse') !== -1) push('간호학과', '의약', 's', relative(u.g, -0.30), relative(u.j, -0.25));

      if (u.p === 'full' || u.p === 'lang') {
        HUMANITIES.forEach(function (d) { push(d[0], '인문사회', 'h', relative(u.g, d[1]), relative(u.j, d[1])); });
      }
      if (u.p === 'tech') {
        push('경영학과', '인문사회', 'h', relative(u.g, -0.05), relative(u.j, -0.05));
      }
      if (u.p === 'full' || u.p === 'tech') {
        if (flags.indexOf('semi') !== -1) push('반도체공학과', '자연공학', 's', relative(u.g, -0.35), relative(u.j, -0.35));
        SCIENCE.forEach(function (d) { push(d[0], '자연공학', 's', relative(u.g, d[1]), relative(u.j, d[1])); });
      }
      if (flags.indexOf('teach') !== -1) {
        TEACHING.forEach(function (d) { push(d[0], '교육', d[2], relative(u.g, d[1]), relative(u.j, d[1])); });
      }
      (u.add || []).forEach(function (d) { push(d[0], d[2], d[3], relative(u.g, d[1]), relative(u.j, d[1])); });
    });
    return list;
  }

  global.AdmissionData = {
    universities: UNIVERSITIES,
    departments: build(),
    regionGroups: ['서울', '경기·인천', '충청', '경상', '전라', '강원·제주'],
    fields: ['인문사회', '자연공학', '의약', '교육'],
    types: ['국립', '사립', '교대', '과기원'],
    basis: '9등급제 70%컷 추정치 (대학 대표 수준 + 학과 보정, 실제 입결 아님)'
  };
})(typeof window !== 'undefined' ? window : globalThis);
