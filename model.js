/*
 * 등급 환산과 합격 가능성 계산.
 *
 * 환산 방식
 *  - 학생마다 '잠재 위치' z(전체에서의 상대 위치, 표준정규 척도)가 있고,
 *    과목별 성적은 이 위치에서 표준편차 SIGMA만큼 흔들린다고 본다.
 *  - 같은 z를 가진 학생이 9등급제와 5등급제에서 받을 평균 등급의 기댓값을 각각 구해
 *    두 값을 서로 대응시킨다. (등급 경계는 누적 비율 그대로 사용)
 *  - 9등급제: 4 / 11 / 23 / 40 / 60 / 77 / 89 / 96 / 100 %
 *  - 5등급제: 10 / 34 / 66 / 90 / 100 %
 */
(function (global) {
  'use strict';

  var SIGMA = 0.45;
  var CUM9 = [0.04, 0.11, 0.23, 0.40, 0.60, 0.77, 0.89, 0.96];
  var CUM5 = [0.10, 0.34, 0.66, 0.90];
  var SHARE9 = [4, 7, 12, 17, 20, 17, 12, 7, 4];
  var SHARE5 = [10, 24, 32, 24, 10];

  // 표준정규 누적분포 (Abramowitz-Stegun 7.1.26, 오차 1.5e-7)
  function phi(x) {
    var s = x < 0 ? -1 : 1;
    var t = Math.abs(x) / Math.SQRT2;
    var k = 1 / (1 + 0.3275911 * t);
    var y = 1 - (((((1.061405429 * k - 1.453152027) * k) + 1.421413741) * k - 0.284496736) * k + 0.254829592) * k * Math.exp(-t * t);
    return 0.5 * (1 + s * y);
  }

  // 표준정규 역함수 (Acklam)
  function phiInv(p) {
    var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.3577518672690, -30.66479806614716, 2.506628277459239];
    var b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    var c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    var d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    var q, r;
    if (p < 0.02425) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (p > 1 - 0.02425) {
      q = Math.sqrt(-2 * Math.log(1 - p));
      return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    q = p - 0.5;
    r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }

  var B9 = CUM9.map(phiInv);
  var B5 = CUM5.map(phiInv);

  // 잠재 위치 z에서 기대되는 평균 등급
  function expectedGrade(z, bounds) {
    var g = 1;
    for (var i = 0; i < bounds.length; i++) g += 1 - phi((bounds[i] - z) / SIGMA);
    return g;
  }

  function toZ(grade, scale) {
    var bounds = scale === 9 ? B9 : B5;
    var max = scale === 9 ? 9 : 5;
    // 1.00, 5.00(9.00) 같은 끝값은 무한대로 가므로 살짝 안쪽으로 당긴다
    var eps = scale === 9 ? 0.005 : 0.003;
    var g = Math.min(Math.max(grade, 1 + eps), max - eps);
    var lo = -6, hi = 6;
    for (var i = 0; i < 60; i++) {
      var mid = (lo + hi) / 2;
      if (expectedGrade(mid, bounds) < g) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  function fromZ(z, scale) {
    return expectedGrade(z, scale === 9 ? B9 : B5);
  }

  function convert(grade, fromScale, toScale) {
    if (fromScale === toScale) return grade;
    return fromZ(toZ(grade, fromScale), toScale);
  }

  // 전체 학생 중 상위 몇 %쯤인지 (잠재 위치 기준)
  function topPercent(z) {
    var spread = Math.sqrt(1 - SIGMA * SIGMA);
    return phi(z / spread) * 100;
  }

  /*
   * 합격 가능성
   *  - cutZ: 예상 합격선(70%컷)의 잠재 위치, studentZ: 학생의 잠재 위치
   *  - 교과는 성적 차이에 민감하고(폭 0.14), 학종은 서류 평가가 섞여 완만하다(폭 0.28).
   *  - 70%컷과 성적이 같으면 교과 약 60%, 학종 약 56%.
   */
  var MODEL = {
    gyogwa: { width: 0.14, shift: 0.25, min: 1, max: 99 },
    hakjong: { width: 0.28, shift: 0.15, min: 2, max: 95 }
  };

  function chance(studentZ, cutZ, kind) {
    var m = MODEL[kind];
    var p = phi((cutZ - studentZ) / m.width + m.shift) * 100;
    return Math.round(Math.min(m.max, Math.max(m.min, p)));
  }

  /*
   * 정시
   *  - 대학 입결은 국어·수학·탐구 백분위 평균(70%컷)으로 비교한다.
   *  - 내 점수 = 계열별 가중 평균(인문 국40 수30 탐30, 자연·의약 국30 수40 탐30, 교대 1/3씩) - 영어 감점
   *  - 영어 감점은 상위권 대학일수록 크게 잡는다.
   *  - 70%컷과 같으면 약 60%, 백분위 1.8점 차이가 표준편차 하나.
   */
  var PCT_CUT9 = [96, 89, 77, 60, 40, 23, 11, 4];
  function gradeFromPercentile(p) {
    for (var i = 0; i < PCT_CUT9.length; i++) if (p >= PCT_CUT9[i]) return i + 1;
    return 9;
  }
  var ENGLISH_PENALTY = [0, 1.2, 3.0, 5.0, 7.5, 10, 13, 16, 19];
  var WEIGHTS = { h: [0.4, 0.3, 0.3], s: [0.3, 0.4, 0.3], a: [1 / 3, 1 / 3, 1 / 3] };

  function suneungScore(sc, track, cutPct) {
    var w = WEIGHTS[track] || WEIGHTS.h;
    var tam = (sc.t1 + sc.t2) / 2;
    var raw = w[0] * sc.kor + w[1] * sc.math + w[2] * tam;
    var level = cutPct == null ? 0.8 : Math.min(1, Math.max(0.5, (cutPct - 60) / 35));
    var pen = ENGLISH_PENALTY[Math.min(9, Math.max(1, sc.eng)) - 1] * level;
    return raw - pen;
  }

  function chanceJeongsi(score, cutPct) {
    var p = phi((score - cutPct) / 1.8 + 0.25) * 100;
    return Math.round(Math.min(99, Math.max(1, p)));
  }

  function band(p) {
    if (p >= 80) return 'safe';
    if (p >= 60) return 'fit';
    if (p >= 35) return 'reach';
    return 'risk';
  }

  global.GradeModel = {
    SIGMA: SIGMA,
    SHARE9: SHARE9,
    SHARE5: SHARE5,
    CUM9: CUM9,
    CUM5: CUM5,
    toZ: toZ,
    fromZ: fromZ,
    convert: convert,
    topPercent: topPercent,
    chance: chance,
    chanceJeongsi: chanceJeongsi,
    suneungScore: suneungScore,
    gradeFromPercentile: gradeFromPercentile,
    band: band
  };
})(typeof window !== 'undefined' ? window : globalThis);
