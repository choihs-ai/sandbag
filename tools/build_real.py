"""extract_results.py 결과를 화면에서 쓰는 real.js로 바꾼다.

사용법: python3 tools/build_real.py <extract JSON> <manifest JSON> <universities JSON> <real.js 경로>
- universities JSON: data.js의 대학 목록 (node로 뽑음). 이름 대조와 이상값 검사에 쓴다.
- 대학 대표 수준과 너무 다른 값이 나온 전형은 표를 잘못 읽었을 가능성이 커서 뺀다.
"""
import json
import re
import statistics
import sys

ALIASES = {
    '연세대학교(미래캠퍼스)': '연세대학교(미래)', '연세대학교(원주)': '연세대학교(미래)',
    '한양대학교(에리카)': '한양대학교(ERICA)', '동국대학교(경주)': '동국대학교(WISE)',
    '고려대학교(세종캠퍼스)': '고려대학교(세종)', '국립공주대학교': '공주대학교', '국립한밭대학교': '한밭대학교',
    '국립한국교통대학교': '한국교통대학교', '국립부경대학교': '부경대학교', '국립한국해양대학교': '한국해양대학교',
    '국립창원대학교': '창원대학교', '국립안동대학교': '안동대학교', '국립금오공과대학교': '금오공과대학교',
    '국립순천대학교': '순천대학교', '국립목포대학교': '목포대학교', '국립군산대학교': '군산대학교',
    '국립강릉원주대학교': '강릉원주대학교', '상명대학교(서울)': '상명대학교', '경동대학교(메트로폴)': '경동대학교',
}


MEDICAL = re.compile(r'의예|의학|치의|한의|약학|수의|간호')


def norm_name(n):
    n = re.sub(r'\s+', ' ', n).strip()
    n = re.sub(r'[\*※†‡]+', '', n)
    n = re.sub(r'\s*\d\)\s*$', '', n)
    n = re.sub(r'\(\s*\)', '', n)
    return n.strip(' -·')


def main():
    ext, manifest, unis, out = sys.argv[1:5]
    ext = json.load(open(ext, encoding='utf-8'))
    manifest = json.load(open(manifest, encoding='utf-8'))
    unis = {u['full']: u for u in json.load(open(unis, encoding='utf-8'))}
    result = {}
    report = []
    for raw_name, seasons in ext.items():
        full = ALIASES.get(raw_name, raw_name)
        if full not in unis:
            report.append(f'{raw_name}: 대학 목록에 없음, 건너뜀')
            continue
        u = unis[full]
        entry = result.setdefault(full, {'source': {}, 'depts': {}})
        for season, data in seasons.items():
            recs = data['records']
            if data['image_only']:
                report.append(f'{full} {season}: 이미지 PDF라 읽지 못함')
                continue
            if not recs:
                report.append(f'{full} {season}: 표에서 등급/백분위 열을 찾지 못함')
                continue
            m = manifest.get(raw_name, {}).get(season, {})
            entry['source']['수시' if season == '수시' else '정시'] = {'year': data['file_year'], 'url': m.get('url', '')}
            by_kind = {}
            for r in recs:
                by_kind.setdefault(r['kind'], []).append(r)
            for kind, rs in by_kind.items():
                vals = [r['pct'] if kind == 'jeongsi' else r['cut'] for r in rs]
                med = statistics.median(vals)
                ref = {'gyogwa': u.get('g'), 'hakjong': u.get('j'), 'jeongsi': u.get('s')}[kind]
                limit = 18 if kind == 'jeongsi' else 1.8
                if ref is not None and abs(med - ref) > limit:
                    report.append(f'{full} {kind}: 중앙값 {med:.2f}가 대표 수준 {ref}와 너무 달라 뺌 ({len(rs)}건)')
                    continue
                if len(rs) < 3:
                    report.append(f'{full} {kind}: {len(rs)}건뿐이라 뺌')
                    continue
                seen = set()
                dropped = 0
                for r in rs:
                    name = norm_name(r['name'])
                    if not name or len(name) > 40:
                        continue
                    v = r['pct'] if kind == 'jeongsi' else r['cut']
                    medical = bool(MEDICAL.search(name))
                    # 같은 대학 다른 학과들과 너무 동떨어진 값은 표를 잘못 읽은 줄로 본다 (의약계열은 높은 쪽 허용)
                    if kind == 'jeongsi':
                        if v < med - 22 or (v > med + 18 and not medical):
                            dropped += 1
                            continue
                    elif v > med + 2.5 or (v < med - 2.2 and not medical):
                        dropped += 1
                        continue
                    jh = r['jh'] or ''
                    if not re.search(r'[가-힣A-Za-z]', jh) or re.fullmatch(r'[\d.\s]+', jh):
                        jh = {'gyogwa': '학생부교과', 'hakjong': '학생부종합', 'jeongsi': '수능위주'}[kind]
                    jh = re.sub(r'^[■□▷❚●○◦\d.\sⅠⅡⅢ]+', '', jh).strip('❚ ') or jh
                    year = r.get('year') or data['file_year']
                    rec = {'jh': jh, 'year': year}
                    for k in ('cap', 'rate', 'extra', 'cut', 'pct', 'metric'):
                        if r.get(k) is not None:
                            rec[k] = int(r[k]) if k in ('cap', 'extra') else r[k]
                    key = (name, kind, rec['jh'], year, rec.get('cut'), rec.get('pct'))
                    if key in seen:
                        continue
                    seen.add(key)
                    entry['depts'].setdefault(name, {}).setdefault(kind, []).append(rec)
                report.append(f'{full} {kind}: {len(rs) - dropped}건 사용' + (f' (동떨어진 값 {dropped}건 뺌)' if dropped else ''))
        if not entry['depts']:
            del result[full]
    with open(out, 'w', encoding='utf-8') as f:
        f.write('/* 대학 발표 입시결과에서 뽑은 실제 입결. tools/build_real.py가 만든 파일이니 직접 고치지 말 것. */\n')
        f.write('window.REAL_RESULTS = ')
        json.dump(result, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('\n'.join(report))
    print(f'실제 입결 대학 {len(result)}곳')


if __name__ == '__main__':
    main()
