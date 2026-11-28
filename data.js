/*
 * 대학·학과 데이터
 *
 * 두 종류를 합친다.
 *  1) 실제 입결 (real.js): 대학이 발표한 입시결과 PDF에서 tools/extract_results.py로 뽑은 값
 *  2) 추정치: 실제 입결을 못 구한 대학·전형은 대학 대표 수준에 학과 보정을 더해 만든다
 * 화면에는 학과·전형마다 '실제'인지 '추정'인지 표시한다.
 *
 * 대학 항목
 *   n: 짧은 이름, full: 공식 이름(입결 파일 이름과 같음), r: 소재지, t: 설립 구분
 *   g: 교과 대표 70%컷(9등급제), j: 학종 대표 70%컷(9등급제), s: 정시 국수탐 백분위 평균 70%컷
 *   (없는 전형은 null)
 *   p: 학과 구성 (full 종합 / lang 인문 위주 / tech 공학 위주 / edu 교대 / sci 과기원)
 *   f: 추가 학과 (med 의예, dent 치의예, kmed 한의예, pharm 약학, vet 수의예, nurse 간호,
 *                semi 반도체, teach 사범대, hlth 보건계열)
 *   no: 뺄 학과, add: 더할 학과 [이름, 보정값, 계열, 반영교과], unit: 과기원 모집단위 이름
 */
(function (global) {
  'use strict';

  function U(n, full, r, t, g, j, s, p, f, extra) {
    var u = { n: n, full: full, r: r, t: t, g: g, j: j, s: s, p: p || 'full', f: f || [] };
    if (extra) Object.keys(extra).forEach(function (k) { u[k] = extra[k]; });
    return u;
  }

  var UNIVERSITIES = [
    // 서울
    U('서울대', '서울대학교', '서울', '국립', null, 1.60, 98.0, 'full', ['med', 'dent', 'pharm', 'vet', 'nurse', 'teach']),
    U('연세대', '연세대학교', '서울', '사립', 1.45, 1.95, 96.5, 'full', ['med', 'dent', 'pharm', 'nurse', 'semi']),
    U('고려대', '고려대학교', '서울', '사립', 1.50, 2.00, 96.3, 'full', ['med', 'nurse', 'semi', 'teach']),
    U('서강대', '서강대학교', '서울', '사립', 1.75, 2.35, 94.5, 'full', ['semi'], { no: ['건축학과', '건설환경공학과', '산업공학과', '사회복지학과', '행정학과'] }),
    U('성균관대', '성균관대학교', '서울', '사립', 1.60, 2.25, 95.0, 'full', ['med', 'pharm', 'semi', 'teach']),
    U('한양대', '한양대학교', '서울', '사립', 1.60, 2.20, 95.0, 'full', ['med', 'nurse', 'semi', 'teach']),
    U('중앙대', '중앙대학교', '서울', '사립', 1.90, 2.55, 93.5, 'full', ['med', 'pharm', 'nurse', 'teach']),
    U('경희대', '경희대학교', '서울', '사립', 2.00, 2.60, 93.0, 'full', ['med', 'dent', 'kmed', 'pharm', 'nurse']),
    U('이화여대', '이화여자대학교', '서울', '사립', 1.80, 2.40, 92.5, 'full', ['med', 'pharm', 'nurse', 'teach']),
    U('서울시립대', '서울시립대학교', '서울', '국립', 2.00, 2.60, 92.5, 'full', [], { no: ['심리학과'] }),
    U('한국외대', '한국외국어대학교', '서울', '사립', 2.10, 2.80, 92.0, 'lang', [], { add: [['영어교육과', -0.20, '교육', 'h']] }),
    U('건국대', '건국대학교', '서울', '사립', 2.10, 2.80, 91.5, 'full', ['vet', 'teach']),
    U('동국대', '동국대학교', '서울', '사립', 2.15, 2.85, 91.0, 'full', ['pharm', 'teach']),
    U('홍익대', '홍익대학교', '서울', '사립', 2.30, 3.00, 90.0, 'full', ['teach'], { no: ['사회복지학과', '심리학과'] }),
    U('숙명여대', '숙명여자대학교', '서울', '사립', 2.30, 3.00, 89.5, 'full', ['pharm'], { no: ['건설환경공학과'] }),
    U('국민대', '국민대학교', '서울', '사립', 2.50, 3.20, 88.0, 'full'),
    U('숭실대', '숭실대학교', '서울', '사립', 2.50, 3.20, 88.0, 'full'),
    U('세종대', '세종대학교', '서울', '사립', 2.55, 3.30, 87.5, 'full'),
    U('광운대', '광운대학교', '서울', '사립', 2.60, 3.30, 87.5, 'full', [], { no: ['사학과', '철학과', '심리학과'] }),
    U('서울과기대', '서울과학기술대학교', '서울', '국립', 2.60, 3.20, 87.0, 'tech', [], { add: [['행정학과', 0.10, '인문사회', 'h'], ['영어영문학과', 0.15, '인문사회', 'h']] }),
    U('명지대', '명지대학교', '서울', '사립', 2.95, 3.60, 84.5, 'full'),
    U('성신여대', '성신여자대학교', '서울', '사립', 2.90, 3.60, 84.0, 'full', ['nurse'], { no: ['건설환경공학과'] }),
    U('상명대', '상명대학교', '서울', '사립', 3.05, 3.70, 84.0, 'full'),
    U('서울여대', '서울여자대학교', '서울', '사립', 3.10, 3.70, 83.0, 'full', [], { no: ['건설환경공학과'] }),
    U('덕성여대', '덕성여자대학교', '서울', '사립', 3.30, 3.90, 82.0, 'full', ['pharm'], { no: ['건설환경공학과'] }),
    U('동덕여대', '동덕여자대학교', '서울', '사립', 3.40, 4.00, 81.0, 'full', ['pharm'], { no: ['건설환경공학과'] }),
    U('삼육대', '삼육대학교', '서울', '사립', 3.40, 3.90, 81.0, 'full', ['pharm', 'nurse', 'hlth']),
    U('한성대', '한성대학교', '서울', '사립', 3.60, 4.20, 80.5, 'full'),
    U('서경대', '서경대학교', '서울', '사립', 4.00, 4.60, 77.0, 'full'),

    // 경기·인천
    U('아주대', '아주대학교', '경기', '사립', 2.30, 3.00, 88.0, 'full', ['med', 'pharm', 'nurse']),
    U('인하대', '인하대학교', '인천', '사립', 2.40, 3.10, 88.0, 'full', ['med', 'pharm', 'nurse']),
    U('한양대(ERICA)', '한양대학교(ERICA)', '경기', '사립', 2.70, 3.40, 84.0, 'full', ['pharm']),
    U('가톨릭대', '가톨릭대학교', '경기', '사립', 2.60, 3.30, 86.0, 'full', ['med', 'pharm', 'nurse']),
    U('단국대', '단국대학교', '경기', '사립', 2.70, 3.30, 85.5, 'full', ['teach']),
    U('한국항공대', '한국항공대학교', '경기', '사립', 2.70, 3.30, 85.0, 'tech', [], { add: [['항공우주공학과', -0.10, '자연공학', 's']] }),
    U('가천대', '가천대학교', '경기', '사립', 2.80, 3.50, 84.0, 'full', ['med', 'kmed', 'pharm', 'nurse', 'hlth']),
    U('차의과학대', '차의과학대학교', '경기', '사립', 3.00, 3.60, 80.0, 'full', ['pharm', 'nurse', 'hlth'], { no: ['건설환경공학과', '기계공학과', '건축학과', '산업공학과'] }),
    U('인천대', '인천대학교', '인천', '국립', 3.00, 3.60, 83.5, 'full', ['teach']),
    U('을지대', '을지대학교', '경기', '사립', 3.30, 3.90, 78.0, 'full', ['nurse', 'hlth'], { no: ['건설환경공학과', '기계공학과', '건축학과', '물리학과', '화학공학과'] }),
    U('경기대', '경기대학교', '경기', '사립', 3.30, 3.90, 80.5, 'full'),
    U('한국공학대', '한국공학대학교', '경기', '국립', 3.40, 3.90, 79.0, 'tech'),
    U('강남대', '강남대학교', '경기', '사립', 4.00, 4.50, 74.0, 'full'),
    U('수원대', '수원대학교', '경기', '사립', 4.00, 4.60, 73.0, 'full', ['nurse']),
    U('한경국립대', '한경국립대학교', '경기', '국립', 4.20, 4.70, 70.0, 'full'),
    U('성결대', '성결대학교', '경기', '사립', 4.30, 4.80, 70.0, 'full'),
    U('용인대', '용인대학교', '경기', '사립', 4.30, 4.80, 68.0, 'full', ['hlth']),
    U('한신대', '한신대학교', '경기', '사립', 4.60, 5.00, 68.0, 'full'),
    U('안양대', '안양대학교', '경기', '사립', 4.60, 5.00, 66.0, 'full'),
    U('대진대', '대진대학교', '경기', '사립', 4.80, 5.20, 66.0, 'full', ['nurse']),
    U('평택대', '평택대학교', '경기', '사립', 5.00, 5.30, 62.0, 'full'),
    U('협성대', '협성대학교', '경기', '사립', 5.20, 5.50, 60.0, 'full'),
    U('한세대', '한세대학교', '경기', '사립', 4.80, 5.20, 62.0, 'full', ['nurse']),
    U('동양대(북서울)', '동양대학교(북서울)', '경기', '사립', 5.20, 5.50, 58.0, 'full'),
    U('총신대', '총신대학교', '서울', '사립', 4.50, 4.90, 66.0, 'lang'),

    // 충청
    U('충남대', '충남대학교', '대전', '국립', 2.90, 3.40, 84.0, 'full', ['med', 'pharm', 'vet', 'nurse', 'teach']),
    U('한국기술교육대', '한국기술교육대학교', '충남', '국립', 3.20, 3.70, 80.0, 'tech'),
    U('충북대', '충북대학교', '충북', '국립', 3.10, 3.60, 82.0, 'full', ['med', 'pharm', 'vet', 'nurse', 'teach']),
    U('단국대(천안)', '단국대학교(천안)', '충남', '사립', 3.70, 4.30, 74.0, 'full', ['med', 'dent', 'pharm', 'nurse', 'hlth']),
    U('고려대(세종)', '고려대학교(세종)', '세종', '사립', 3.60, 4.00, 78.0, 'full', ['pharm']),
    U('홍익대(세종)', '홍익대학교(세종)', '세종', '사립', 4.20, 4.70, 69.0, 'tech'),
    U('한밭대', '한밭대학교', '대전', '국립', 3.90, 4.40, 72.0, 'tech', [], { add: [['경영학과', 0.0, '인문사회', 'h']] }),
    U('공주대', '공주대학교', '충남', '국립', 3.80, 4.20, 74.0, 'full', ['teach', 'nurse']),
    U('순천향대', '순천향대학교', '충남', '사립', 3.90, 4.30, 74.0, 'full', ['med', 'pharm', 'nurse', 'hlth']),
    U('한국교통대', '한국교통대학교', '충북', '국립', 4.30, 4.70, 68.0, 'full', ['nurse', 'hlth']),
    U('상명대(천안)', '상명대학교(천안)', '충남', '사립', 4.30, 4.80, 68.0, 'full'),
    U('건양대', '건양대학교', '충남', '사립', 4.40, 4.90, 66.0, 'full', ['med', 'nurse', 'hlth']),
    U('한남대', '한남대학교', '대전', '사립', 4.20, 4.60, 71.0, 'full', ['teach', 'nurse']),
    U('대전대', '대전대학교', '대전', '사립', 4.60, 5.00, 65.0, 'full', ['kmed', 'nurse', 'hlth']),
    U('호서대', '호서대학교', '충남', '사립', 4.60, 5.00, 65.0, 'full', ['nurse', 'hlth']),
    U('남서울대', '남서울대학교', '충남', '사립', 4.60, 5.00, 64.0, 'full', ['nurse', 'hlth']),
    U('선문대', '선문대학교', '충남', '사립', 4.80, 5.20, 63.0, 'full', ['nurse', 'hlth']),
    U('세명대', '세명대학교', '충북', '사립', 4.80, 5.20, 62.0, 'full', ['kmed', 'nurse', 'hlth']),
    U('우송대', '우송대학교', '대전', '사립', 4.80, 5.20, 62.0, 'full', ['nurse', 'hlth']),
    U('백석대', '백석대학교', '충남', '사립', 4.90, 5.30, 62.0, 'full', ['nurse', 'hlth']),
    U('청주대', '청주대학교', '충북', '사립', 4.90, 5.20, 62.0, 'full', ['nurse', 'hlth']),
    U('배재대', '배재대학교', '대전', '사립', 5.00, 5.30, 62.0, 'full', ['nurse']),
    U('서원대', '서원대학교', '충북', '사립', 5.00, 5.30, 60.0, 'full', ['nurse']),
    U('목원대', '목원대학교', '대전', '사립', 5.20, 5.50, 60.0, 'full'),
    U('건국대(글로컬)', '건국대학교(글로컬)', '충북', '사립', 4.40, 4.80, 66.0, 'full', ['med', 'nurse', 'hlth']),
    U('나사렛대', '나사렛대학교', '충남', '사립', 5.00, 5.30, 60.0, 'full', ['nurse', 'hlth']),
    U('청운대', '청운대학교', '충남', '사립', 5.20, 5.50, 58.0, 'full', ['nurse']),

    // 경상
    U('부산대', '부산대학교', '부산', '국립', 2.30, 2.90, 88.0, 'full', ['med', 'dent', 'pharm', 'nurse', 'teach']),
    U('경북대', '경북대학교', '대구', '국립', 2.50, 3.00, 86.5, 'full', ['med', 'dent', 'pharm', 'vet', 'nurse', 'teach']),
    U('부경대', '부경대학교', '부산', '국립', 3.20, 3.70, 80.0, 'full'),
    U('경상국립대', '경상국립대학교', '경남', '국립', 3.40, 3.90, 78.0, 'full', ['med', 'pharm', 'vet', 'nurse', 'teach']),
    U('울산대', '울산대학교', '울산', '사립', 3.40, 3.90, 79.0, 'full', ['med', 'nurse']),
    U('영남대', '영남대학교', '경북', '사립', 3.40, 3.90, 78.5, 'full', ['med', 'pharm', 'nurse', 'teach']),
    U('한동대', '한동대학교', '경북', '사립', 3.90, 4.10, 74.0, 'full', [], { no: ['건설환경공학과', '물리학과', '화학과', '사학과', '철학과', '중어중문학과'] }),
    U('금오공대', '금오공과대학교', '경북', '국립', 3.80, 4.30, 73.0, 'tech'),
    U('계명대', '계명대학교', '대구', '사립', 3.80, 4.30, 74.0, 'full', ['med', 'pharm', 'nurse']),
    U('동아대', '동아대학교', '부산', '사립', 3.90, 4.30, 74.0, 'full', ['med', 'nurse']),
    U('한국해양대', '한국해양대학교', '부산', '국립', 4.00, 4.50, 70.0, 'tech'),
    U('창원대', '창원대학교', '경남', '국립', 4.20, 4.60, 69.0, 'full'),
    U('인제대', '인제대학교', '경남', '사립', 4.20, 4.50, 70.0, 'full', ['med', 'pharm', 'nurse', 'hlth']),
    U('대구가톨릭대', '대구가톨릭대학교', '경북', '사립', 4.30, 4.70, 68.0, 'full', ['med', 'pharm', 'nurse', 'hlth']),
    U('동국대(WISE)', '동국대학교(WISE)', '경북', '사립', 4.40, 4.80, 66.0, 'full', ['med', 'kmed', 'nurse', 'hlth']),
    U('동의대', '동의대학교', '부산', '사립', 4.40, 4.80, 66.0, 'full', ['kmed', 'nurse', 'hlth']),
    U('대구대', '대구대학교', '경북', '사립', 4.50, 4.90, 66.0, 'full', ['nurse', 'hlth']),
    U('고신대', '고신대학교', '부산', '사립', 4.50, 4.90, 66.0, 'full', ['med', 'nurse', 'hlth'], { no: ['건설환경공학과', '기계공학과', '물리학과', '화학공학과', '신소재공학과'] }),
    U('안동대', '안동대학교', '경북', '국립', 4.60, 5.00, 64.0, 'full', ['nurse']),
    U('대구한의대', '대구한의대학교', '경북', '사립', 4.60, 5.00, 64.0, 'full', ['kmed', 'nurse', 'hlth']),
    U('경성대', '경성대학교', '부산', '사립', 4.60, 5.00, 64.0, 'full', ['pharm', 'nurse']),
    U('경남대', '경남대학교', '경남', '사립', 4.90, 5.20, 60.0, 'full', ['nurse']),
    U('동서대', '동서대학교', '부산', '사립', 4.90, 5.20, 60.0, 'full', ['nurse', 'hlth']),
    U('부산외대', '부산외국어대학교', '부산', '사립', 4.90, 5.20, 60.0, 'lang'),
    U('경일대', '경일대학교', '경북', '사립', 5.00, 5.30, 60.0, 'full', ['nurse', 'hlth']),
    U('신라대', '신라대학교', '부산', '사립', 5.20, 5.50, 58.0, 'full', ['nurse', 'hlth']),
    U('영산대', '영산대학교', '경남', '사립', 5.20, 5.50, 58.0, 'full', ['nurse']),

    // 전라
    U('전남대', '전남대학교', '광주', '국립', 2.80, 3.30, 84.0, 'full', ['med', 'dent', 'pharm', 'vet', 'nurse', 'teach']),
    U('전북대', '전북대학교', '전북', '국립', 3.00, 3.50, 82.0, 'full', ['med', 'dent', 'pharm', 'vet', 'nurse', 'teach']),
    U('조선대', '조선대학교', '광주', '사립', 4.00, 4.40, 72.0, 'full', ['med', 'dent', 'pharm', 'nurse', 'teach', 'hlth']),
    U('원광대', '원광대학교', '전북', '사립', 4.20, 4.60, 70.0, 'full', ['med', 'dent', 'kmed', 'pharm', 'nurse', 'teach', 'hlth']),
    U('순천대', '순천대학교', '전남', '국립', 4.40, 4.80, 66.0, 'full', ['pharm', 'nurse']),
    U('목포대', '목포대학교', '전남', '국립', 4.60, 5.00, 64.0, 'full', ['pharm', 'nurse']),
    U('전주대', '전주대학교', '전북', '사립', 4.70, 5.10, 62.0, 'full', ['nurse', 'hlth']),
    U('군산대', '군산대학교', '전북', '국립', 4.80, 5.10, 62.0, 'full'),
    U('우석대', '우석대학교', '전북', '사립', 4.90, 5.20, 60.0, 'full', ['kmed', 'pharm', 'nurse', 'hlth']),
    U('동신대', '동신대학교', '전남', '사립', 5.00, 5.30, 60.0, 'full', ['kmed', 'nurse', 'hlth']),
    U('호남대', '호남대학교', '광주', '사립', 5.00, 5.30, 60.0, 'full', ['nurse', 'hlth']),
    U('광주대', '광주대학교', '광주', '사립', 5.20, 5.50, 58.0, 'full', ['nurse', 'hlth']),

    // 강원·제주
    U('연세대(미래)', '연세대학교(미래)', '강원', '사립', 3.40, 3.90, 77.0, 'full', ['med', 'nurse', 'hlth']),
    U('강원대', '강원대학교', '강원', '국립', 3.50, 4.00, 78.0, 'full', ['med', 'pharm', 'vet', 'nurse', 'teach']),
    U('제주대', '제주대학교', '제주', '국립', 3.70, 4.10, 75.0, 'full', ['med', 'pharm', 'vet', 'nurse', 'teach']),
    U('한림대', '한림대학교', '강원', '사립', 3.90, 4.30, 72.0, 'full', ['med', 'nurse', 'hlth']),
    U('강릉원주대', '강릉원주대학교', '강원', '국립', 4.40, 4.80, 66.0, 'full', ['dent', 'nurse']),
    U('가톨릭관동대', '가톨릭관동대학교', '강원', '사립', 4.90, 5.20, 60.0, 'full', ['med', 'nurse', 'hlth']),
    U('상지대', '상지대학교', '강원', '사립', 5.00, 5.30, 60.0, 'full', ['kmed', 'nurse', 'hlth']),
    U('경동대', '경동대학교', '강원', '사립', 5.00, 5.30, 60.0, 'full', ['nurse', 'hlth']),

    // 교육대학 (초등교육과)
    U('서울교대', '서울교육대학교', '서울', '교대', null, 2.00, 91.0, 'edu'),
    U('한국교원대', '한국교원대학교', '충북', '교대', 2.20, 2.60, 89.0, 'edu'),
    U('경인교대', '경인교육대학교', '인천', '교대', 2.10, 2.60, 88.0, 'edu'),
    U('부산교대', '부산교육대학교', '부산', '교대', 2.40, 2.90, 86.0, 'edu'),
    U('대구교대', '대구교육대학교', '대구', '교대', 2.50, 3.00, 85.0, 'edu'),
    U('청주교대', '청주교육대학교', '충북', '교대', 2.50, 3.00, 85.0, 'edu'),
    U('공주교대', '공주교육대학교', '충남', '교대', 2.60, 3.10, 84.0, 'edu'),
    U('광주교대', '광주교육대학교', '광주', '교대', 2.60, 3.10, 84.0, 'edu'),
    U('전주교대', '전주교육대학교', '전북', '교대', 2.60, 3.10, 83.0, 'edu'),
    U('진주교대', '진주교육대학교', '경남', '교대', 2.70, 3.20, 83.0, 'edu'),
    U('춘천교대', '춘천교육대학교', '강원', '교대', 2.70, 3.20, 83.0, 'edu'),

    // 과학기술원 (학종 무학과 선발)
    U('KAIST', '한국과학기술원', '대전', '과기원', null, 1.50, null, 'sci', [], { unit: '새내기과정학부' }),
    U('POSTECH', '포항공과대학교', '경북', '과기원', null, 1.60, null, 'sci', [], { unit: '무은재학부' }),
    U('UNIST', '울산과학기술원', '울산', '과기원', null, 1.85, null, 'sci', [], { unit: '이공계열' }),
    U('GIST', '광주과학기술원', '광주', '과기원', null, 1.90, null, 'sci', [], { unit: '기초교육학부' }),
    U('DGIST', '대구경북과학기술원', '대구', '과기원', null, 2.00, null, 'sci', [], { unit: '기초학부' })
  ];

  // 학과 보정값 (9등급제, 음수일수록 합격선이 높다). 정시 백분위는 이 값의 -4배를 더한다.
  var HUMANITIES = [
    ['경영학과', -0.15], ['경제학과', -0.10], ['미디어커뮤니케이션학과', -0.12], ['심리학과', -0.12],
    ['정치외교학과', -0.05], ['행정학과', 0.00], ['영어영문학과', 0.10], ['국어국문학과', 0.12],
    ['사학과', 0.18], ['사회복지학과', 0.20], ['철학과', 0.25], ['중어중문학과', 0.25]
  ];
  var HUMANITIES_MORE = [ // 합격선 3.0 이내 대학에만
    ['국제통상학과', -0.02], ['사회학과', 0.05], ['문헌정보학과', 0.10], ['일어일문학과', 0.25], ['독어독문학과', 0.30], ['불어불문학과', 0.30]
  ];
  var SCIENCE = [
    ['컴퓨터공학과', -0.25], ['전자공학과', -0.20], ['화학공학과', -0.15], ['기계공학과', -0.08],
    ['생명과학과', -0.05], ['신소재공학과', -0.02], ['건축학과', 0.05], ['통계학과', 0.05],
    ['수학과', 0.10], ['화학과', 0.10], ['산업공학과', 0.12], ['물리학과', 0.22], ['건설환경공학과', 0.30]
  ];
  var SCIENCE_MORE = [
    ['인공지능학과', -0.22], ['소프트웨어학과', -0.22], ['정보보호학과', -0.05], ['식품공학과', 0.10], ['환경공학과', 0.15], ['에너지공학과', 0.05]
  ];
  var TEACHING = [
    ['교육학과', -0.15, 'h'], ['국어교육과', -0.25, 'h'], ['영어교육과', -0.25, 'h'], ['수학교육과', -0.28, 's']
  ];
  var HEALTH = [ // 보건계열 (주로 지방 사립·보건 특성화 대학)
    ['물리치료학과', -0.85], ['임상병리학과', -0.55], ['방사선학과', -0.55], ['작업치료학과', -0.45],
    ['치위생학과', -0.45], ['응급구조학과', -0.30], ['보건행정학과', 0.10]
  ];

  // 의약계열은 대학 수준과 차이가 작아서 따로 계산: [기준, 기울기, 하한]
  var MEDICAL = {
    med:   { name: '의예과',   g: [1.00, 0.12, 1.01], j: [1.05, 0.15, 1.04], s: [99.6, 0.035, 98.8] },
    dent:  { name: '치의예과', g: [1.05, 0.15, 1.03], j: [1.10, 0.17, 1.08], s: [99.2, 0.045, 98.0] },
    kmed:  { name: '한의예과', g: [1.15, 0.15, 1.10], j: [1.25, 0.18, 1.20], s: [98.6, 0.060, 97.0] },
    pharm: { name: '약학과',   g: [1.10, 0.18, 1.05], j: [1.20, 0.20, 1.15], s: [98.8, 0.060, 97.0] },
    vet:   { name: '수의예과', g: [1.25, 0.18, 1.15], j: [1.35, 0.20, 1.30], s: [98.0, 0.070, 96.0] }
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
  function rel(base, offset) { return base == null ? null : round2(Math.max(1.02, base + offset)); }
  function relPct(base, offset) { return base == null ? null : round2(Math.min(99.5, base - offset * 4)); }
  function medical(base, rule, ref) { return base == null ? null : round2(Math.max(rule[2], rule[0] + (base - ref) * rule[1])); }
  function medicalPct(base, rule) { return base == null ? null : round2(Math.max(rule[2], rule[0] - (98 - base) * rule[1])); }

  /* ---------- 학과 이름으로 계열·보정값 추정 (실제 입결 학과에 쓴다) ---------- */
  var KEYWORDS = [
    [/의예|의학과|의과/, 'med'], [/치의/, 'dent'], [/한의/, 'kmed'], [/약학/, 'pharm'], [/수의/, 'vet'],
    [/간호/, '간호학과'], [/물리치료/, '물리치료학과'], [/임상병리/, '임상병리학과'], [/방사선/, '방사선학과'],
    [/작업치료/, '작업치료학과'], [/치위생/, '치위생학과'], [/응급구조/, '응급구조학과'],
    [/반도체/, '반도체공학과'], [/컴퓨터|소프트웨어|인공지능|AI|데이터|SW/, '컴퓨터공학과'], [/전자|전기|정보통신/, '전자공학과'],
    [/화학공|화공/, '화학공학과'], [/기계|모빌리티|자동차|로봇/, '기계공학과'], [/신소재|재료/, '신소재공학과'],
    [/건축/, '건축학과'], [/건설|토목|도시/, '건설환경공학과'], [/산업공/, '산업공학과'], [/수학/, '수학과'], [/통계/, '통계학과'],
    [/물리/, '물리학과'], [/화학/, '화학과'], [/생명|바이오|생물/, '생명과학과'], [/환경/, '환경공학과'],
    [/경영|회계|금융|경제|무역|통상/, '경영학과'], [/미디어|커뮤니케이션|광고|언론/, '미디어커뮤니케이션학과'], [/심리/, '심리학과'],
    [/정치|외교/, '정치외교학과'], [/행정|경찰/, '행정학과'], [/영어|영문/, '영어영문학과'], [/국어|국문/, '국어국문학과'],
    [/사학|역사/, '사학과'], [/복지/, '사회복지학과'], [/철학/, '철학과'], [/중어|중국/, '중어중문학과']
  ];
  var OFFSET = {};
  [HUMANITIES, HUMANITIES_MORE, SCIENCE, SCIENCE_MORE, HEALTH].forEach(function (list) { list.forEach(function (d) { OFFSET[d[0]] = d[1]; }); });
  OFFSET['간호학과'] = -0.30; OFFSET['반도체공학과'] = -0.35;

  function classify(name) {
    if (/교육과|교육학|초등교육/.test(name)) return { field: '교육', track: /수학|과학|물리|화학|생물|지구|컴퓨터|기술/.test(name) ? 's' : (/초등/.test(name) ? 'a' : 'h') };
    if (/의예|의학과|치의|한의|약학|수의|간호|물리치료|임상병리|방사선|작업치료|치위생|응급구조|보건|재활|언어치료/.test(name)) return { field: '의약', track: 's' };
    if (/공학|과학|소프트웨어|컴퓨터|전자|전기|반도체|로봇|건축|수학|물리|화학|생명|바이오|정보|환경|에너지|모빌리티|보안|데이터|디지털|인공지능|AI|SW|자연|통계|식품|농|생물|지구|해양|항공|기계|재료|신소재|산업|IT|ICT|스마트|자동차|조선|원자력|게임/.test(name)) return { field: '자연공학', track: 's' };
    return { field: '인문사회', track: 'h' };
  }

  function estimateFor(u, name) {
    var key = null;
    for (var i = 0; i < KEYWORDS.length; i++) if (KEYWORDS[i][0].test(name)) { key = KEYWORDS[i][1]; break; }
    if (key && MEDICAL[key]) {
      var m = MEDICAL[key];
      return { gyogwa: medical(u.g, m.g, 1.3), hakjong: medical(u.j, m.j, 1.6), jeongsi: medicalPct(u.s, m.s) };
    }
    var off = key && OFFSET[key] != null ? OFFSET[key] : 0;
    return { gyogwa: rel(u.g, off), hakjong: rel(u.j, off), jeongsi: relPct(u.s, off) };
  }

  /* ---------- 실제 입결 → 학과 항목 ---------- */
  var KINDS = ['gyogwa', 'hakjong', 'jeongsi'];
  var METRIC_SHIFT = { gyogwa: { '70': 0, '50': 0.08, avg: 0.05, grade: 0 }, hakjong: { '70': 0, '50': 0.15, avg: 0, grade: 0 } };

  function mainRecord(recs) {
    // 가장 최근 학년도에서 모집인원이 가장 많은 전형
    var latest = Math.max.apply(null, recs.map(function (r) { return r.year || 0; }));
    var cand = recs.filter(function (r) { return (r.year || 0) === latest; });
    cand.sort(function (a, b) { return (b.cap || 0) - (a.cap || 0); });
    return cand[0];
  }

  function cutFromRecord(kind, r) {
    if (kind === 'jeongsi') return r.pct;
    return round2(r.cut + ((METRIC_SHIFT[kind] || {})[r.metric] || 0));
  }

  function build() {
    var real = global.REAL_RESULTS || {};
    var list = [];
    UNIVERSITIES.forEach(function (u) {
      var base = { uni: u.n, full: u.full, region: u.r, group: REGION_GROUP[u.r], type: u.t };
      function push(name, field, track, cut, src, info) {
        if (cut.gyogwa == null && cut.hakjong == null && cut.jeongsi == null) return;
        var d = Object.assign({ id: list.length, name: name, field: field, track: track, cut: cut, src: src || {}, info: info || {} }, base);
        list.push(d);
      }

      var R = real[u.full];
      var realKinds = R ? KINDS.filter(function (k) { return Object.keys(R.depts).some(function (n) { return R.depts[n][k] && R.depts[n][k].length; }); }) : [];
      if (realKinds.length) {
        Object.keys(R.depts).forEach(function (name) {
          var rd = R.depts[name];
          var c = classify(name);
          var est = estimateFor(u, name);
          var cut = {}, src = {}, info = {};
          KINDS.forEach(function (k) {
            if (rd[k] && rd[k].length) {
              var m = mainRecord(rd[k]);
              cut[k] = cutFromRecord(k, m);
              src[k] = 'real';
              info[k] = { main: m, all: rd[k], source: R.source && R.source[k === 'jeongsi' ? '정시' : '수시'] };
            } else if (realKinds.indexOf(k) === -1 && est[k] != null) {
              // 이 대학에서 이 전형의 실제 입결을 못 구했을 때만 추정치로 채운다
              cut[k] = est[k];
              src[k] = 'est';
            } else {
              cut[k] = null;
            }
          });
          push(name, c.field, c.track, cut, src, info);
        });
        return;
      }

      // 실제 입결이 없는 대학: 대표 학과 구성으로 추정
      var skip = u.no || [];
      var flags = u.f;
      var estSrc = { gyogwa: 'est', hakjong: 'est', jeongsi: 'est' };
      function add(name, field, track, cut) {
        if (skip.indexOf(name) !== -1) return;
        push(name, field, track, cut, estSrc);
      }
      if (u.p === 'edu') { add('초등교육과', '교육', 'a', { gyogwa: u.g, hakjong: u.j, jeongsi: u.s }); return; }
      if (u.p === 'sci') { add(u.unit, '자연공학', 's', { gyogwa: null, hakjong: u.j, jeongsi: null }); return; }
      function offs(o) { return { gyogwa: rel(u.g, o), hakjong: rel(u.j, o), jeongsi: relPct(u.s, o) }; }

      MEDICAL_ORDER.forEach(function (key) {
        if (flags.indexOf(key) === -1) return;
        var m = MEDICAL[key];
        add(m.name, '의약', 's', { gyogwa: medical(u.g, m.g, 1.3), hakjong: medical(u.j, m.j, 1.6), jeongsi: medicalPct(u.s, m.s) });
      });
      if (flags.indexOf('nurse') !== -1) add('간호학과', '의약', 's', offs(-0.30));
      if (flags.indexOf('hlth') !== -1) HEALTH.forEach(function (d) { add(d[0], '의약', 's', offs(d[1])); });

      var big = u.g != null ? u.g <= 3.0 : u.j <= 3.4;
      if (u.p === 'full' || u.p === 'lang') {
        HUMANITIES.forEach(function (d) { add(d[0], '인문사회', 'h', offs(d[1])); });
        if (big || u.p === 'lang') HUMANITIES_MORE.forEach(function (d) { add(d[0], '인문사회', 'h', offs(d[1])); });
      }
      if (u.p === 'tech') add('경영학과', '인문사회', 'h', offs(-0.05));
      if (u.p === 'full' || u.p === 'tech') {
        if (flags.indexOf('semi') !== -1) add('반도체공학과', '자연공학', 's', offs(-0.35));
        SCIENCE.forEach(function (d) { add(d[0], '자연공학', 's', offs(d[1])); });
        if (big || u.p === 'tech') SCIENCE_MORE.forEach(function (d) { add(d[0], '자연공학', 's', offs(d[1])); });
      }
      if (flags.indexOf('teach') !== -1) TEACHING.forEach(function (d) { add(d[0], '교육', d[2], offs(d[1])); });
      (u.add || []).forEach(function (d) { add(d[0], d[2], d[3], offs(d[1])); });
    });
    return list;
  }

  var departments = build();
  var realUnis = {};
  departments.forEach(function (d) {
    ['gyogwa', 'hakjong', 'jeongsi'].forEach(function (k) { if (d.src[k] === 'real') realUnis[d.uni] = true; });
  });

  global.AdmissionData = {
    universities: UNIVERSITIES,
    departments: departments,
    realUniversityCount: Object.keys(realUnis).length,
    regionGroups: ['서울', '경기·인천', '충청', '경상', '전라', '강원·제주'],
    fields: ['인문사회', '자연공학', '의약', '교육'],
    types: ['국립', '사립', '교대', '과기원']
  };
})(typeof window !== 'undefined' ? window : globalThis);
