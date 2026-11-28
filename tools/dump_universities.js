// data.js의 대학 목록을 JSON으로 출력한다 (build_real.py의 이름 대조·이상값 검사용)
globalThis.REAL_RESULTS = {};
require('../data.js');
process.stdout.write(JSON.stringify(globalThis.AdmissionData.universities));
