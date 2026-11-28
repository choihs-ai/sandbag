"""대학이 발표한 입시결과 PDF에서 학과별 교과·학종·정시 결과를 뽑는다.

사용법: python3 tools/extract_results.py <PDF 폴더> <출력 JSON>
PDF 파일 이름은 '<대학명>_<학년도>_<수시|정시>.pdf' 형식이어야 한다.

대학마다 표 양식이 달라서 머리줄 글자로 열의 뜻을 추정한다.
- 교과·학종: 학생부 등급 70%컷 > 50%컷 > 평균 순으로 고른다 (환산점수는 쓰지 않음)
- 정시: 국수탐 백분위 (평균 열이 있으면 그 값, 없으면 국어·수학·탐구 백분위의 평균)
- 농어촌·기회균형·특기자·논술 같은 특별/비교과 전형은 뺀다
글자가 없는 이미지 PDF는 건너뛴다.
"""
import json
import os
import re
import sys

import pdfplumber

EXCLUDE = re.compile(
    r'농어촌|기회균형|고른기회|특성화|재직자|사회배려|사회공헌|사회통합|장애|서해|북한|보훈|기초생활|저소득|차상위|'
    r'특수교육|만학|외국|재외|체육|실기|실적|특기|논술|어학|군사|국방|계약|사관|성인|평생|선취업|한부모|다문화|'
    r'농어업|배려|소외|자립|이월|미충원|추가모집|예체능|미술|음악|연기|무용|디자인실기|검정고시|해병|공군|육군|해군|부사관'
)
SKIPNAME = re.compile(r'^(합계|소계|계|총계|전체|평균|합|구분|모집단위|학과|학부|대학|계열|인문계열|자연계열|인문|자연|예체능|요약)$')
SUBJECT_PCT = ('국어', '수학', '탐구')


def clean(s):
    return re.sub(r'\s+', ' ', (s or '').replace('\n', ' ')).strip()


def num(s):
    s = clean(s).replace(',', '').rstrip('%')
    return float(s) if re.fullmatch(r'-?\d+(?:\.\d+)?', s) else None


def kind_of(text):
    t = text or ''
    if not t or EXCLUDE.search(t):
        return None
    if '종합' in t:
        return 'hakjong'
    if re.search(r'교과|학교장추천|지역균형|고교추천|학생부우수|교과우수|추천형|학교추천', t):
        return 'gyogwa'
    if re.search(r'정시|수능|[가나다]\s*군', t):
        return 'jeongsi'
    if re.search(r'인재|서류형|면접형|활동우수|탐구형|융합형|자기추천|잠재력|바람개비|참빛|ACE|다빈치|SW우수|소프트웨어우수|학업우수|계열적합|미래인재|창의인재', t):
        return 'hakjong'
    return None


def year_of(h):
    m = re.findall(r'(20[2-3]\d)\s*학?년?도?', h)
    if m:
        return int(m[-1])
    m = re.findall(r'(?<![\d.])(2[3-7])(?:학년도)?(?![\d.%])', h)
    if m:
        return 2000 + int(m[-1])
    return None


def header_strings(rows, h):
    ncol = max(len(r) for r in rows)
    grid = [[clean(r[j]) if j < len(r) else '' for j in range(ncol)] for r in rows[:h]]
    # 표 위에 붙은 제목 줄(칸 하나만 차 있는 줄)은 머리줄에서 뺀다
    if ncol > 3:
        grid = [g for g in grid if sum(1 for c in g if c) > 1] or grid
    h = len(grid)
    for r in range(max(0, h - 1)):
        last = ''
        for j in range(ncol):
            if grid[r][j]:
                last = grid[r][j]
            elif j > 0 and any(grid[rr][j] for rr in range(r + 1, h)):
                grid[r][j] = last
    H = [' '.join(grid[r][j] for r in range(h) if grid[r][j]) for j in range(ncol)]
    # 오른쪽에 이름 없는 칸이 이어지는 머리줄은 여러 칸을 묶은 것인데 하위 이름이 없어 뜻을 알 수 없다
    for j in range(ncol - 1):
        if H[j] and not H[j + 1]:
            H[j] = '?' + H[j]
    return H


def is_data_row(r):
    cells = [clean(c) for c in r]
    nums = sum(1 for c in cells if num(c) is not None)
    hang = any(re.search(r'[가-힣]', c) and num(c) is None for c in cells)
    return nums >= 2 and hang


def roles(H, doc70):
    out = {}

    def put(role, j, y):
        out.setdefault(role, {}).setdefault(y, j)

    for j, h in enumerate(H):
        hn = h.replace(' ', '')
        y = year_of(h)
        if 'name' not in out and ('모집단위' in hn or re.search(r'(학과|학부|전공)(명)?$', hn)) and not re.search(r'계열|인원|대학$', hn):
            out['name'] = {None: j}
            continue
        if 'jh' not in out and re.search(r'전형', hn) and not re.search(r'요소|방법|\d', hn.replace('학년도', '')):
            out['jh'] = {None: j}
            continue
        if re.search(r'군$', hn) and 'gun' not in out and len(hn) <= 6:
            out['gun'] = {None: j}
            continue
        if '경쟁' in hn:
            put('rate', j, y)
            continue
        if hn.startswith('?'):
            continue
        if re.search(r'충원|추합|추가합격', hn):
            if not re.search(r'비율|률|율|%|번호|순위', hn):
                put('extra', j, y)
            continue
        if ('모집인원' in hn or ('모집' in hn and '인원' in hn)) and '지원' not in hn:
            put('cap', j, y)
            continue
        if '백분위' in hn:
            subj = next((s for s in SUBJECT_PCT if s in hn), None)
            tag = '70' if '70' in hn else ('50' if '50' in hn else ('avg' if '평균' in hn else ''))
            if re.search(r'최고|최저|최초|90|80|85', hn):
                continue
            if subj:
                put('pct_' + subj + tag, j, y)
            elif tag:
                put('pct' + tag, j, y)
            continue
        if re.search(r'환산점수|점수|표준|충족|최고|최저|최초|1단계|90|80|85|100|원점수|교과성적|표준편차|편차', hn) and '환산등급' not in hn:
            continue
        if re.search(r'수능|영어|한국사|국어|수학|탐구', hn):
            continue
        if '70' in hn and re.search(r'등급|cut|컷|%', hn, re.I):
            put('g70', j, y)
        elif '50' in hn and re.search(r'등급|cut|컷|%', hn, re.I):
            put('g50', j, y)
        elif '평균' in hn and re.search(r'등급|내신|학생부|교과', hn):
            put('avg', j, y)
        elif '등급' in hn:
            put('g70' if doc70 else 'grade', j, y)
    return out


def table_above_text(page, t):
    x0, y0, x1, y1 = page.bbox
    top = min(max(t.bbox[1], y0 + 1), y1)
    try:
        return page.crop((x0, y0, x1, top)).extract_text() or ''
    except Exception:
        return ''


def heading_lines(text):
    out = []
    for line in text.splitlines():
        s = clean(line)
        if not s or len(s) > 60 or s[0] in '※-*(·•ㆍ●○◦' or re.search(r':\s|：|등급은|반영|산출|기준', s):
            continue
        # 논술·실기·특별전형 제목도 잡아야 그 아래 표가 앞 전형으로 잘못 묶이지 않는다
        if re.search(r'교과|종합|정시|수능|[가나다]\s*군|학교장추천|지역균형|고교추천|논술|실기|실적|특기|농어촌|기회균형|고른기회|재직자|특성화|^\[(수시|정시)\]', s):
            out.append(s)
    return out


def extract(path):
    recs = []
    last_H = None
    with pdfplumber.open(path) as pdf:
        doctext = ''.join((p.extract_text() or '') for p in pdf.pages[:4])
        if len(doctext.strip()) < 50:
            return None  # 이미지 PDF
        doc70 = bool(re.search(r'70\s*[%％]', doctext))
        ctx = ''
        for pi, page in enumerate(pdf.pages):
            try:
                tables = page.find_tables()
            except Exception:
                continue
            for t in tables:
                try:
                    rows = t.extract()
                except Exception:
                    continue
                if not rows or len(rows) < 2:
                    continue
                hl = heading_lines(table_above_text(page, t))
                if hl:
                    ctx = hl[-1]
                h = 0
                while h < len(rows) and not is_data_row(rows[h]):
                    h += 1
                if h >= len(rows):
                    continue
                ncol = max(len(r) for r in rows)
                if h == 0:
                    if last_H and len(last_H) == ncol:
                        H = last_H
                    else:
                        continue
                else:
                    H = header_strings(rows, h)
                    last_H = H
                process_table(H, rows[h:], ctx, doc70, recs)
    return recs


def process_table(H, data_rows, ctx, doc70, recs):
    """머리줄 H와 데이터 줄로 기록을 만든다. 표 인식과 글자 위치 인식이 함께 쓴다."""
    R = roles(H, doc70)
    if 'name' not in R:
        return
    ncol = len(H)
    years = sorted({y for m in R.values() for y in m if y}, reverse=True) or [None]
    name_j = R['name'][None]
    jh_j = R.get('jh', {}).get(None)
    last_jh = ''
    for r in data_rows:
        cells = [clean(r[j]) if j < len(r) else '' for j in range(ncol)]
        if jh_j is not None and cells[jh_j]:
            last_jh = cells[jh_j]
        nm = cells[name_j]
        if not nm or SKIPNAME.match(nm.replace(' ', '')) or not re.search(r'[가-힣A-Za-z]', nm) or num(nm) is not None:
            continue
        if re.search(r'요약|합계|소계|평균$', nm):
            continue
        jh = last_jh if jh_j is not None else ''
        k = kind_of(jh) if jh else None
        if k is None and not (jh and EXCLUDE.search(jh)):
            k = kind_of(ctx)
        if not k:
            continue

        def val(role, y, lo, hi):
            m = R.get(role, {})
            j = m.get(y)
            if j is None:
                j = m.get(None)
            if j is None:
                return None
            v = num(cells[j])
            return v if v is not None and lo <= v <= hi else None

        for y in years:
            rec = {'name': nm, 'jh': (jh or ctx)[:60], 'kind': k, 'year': y}
            rec['cap'] = val('cap', y, 1, 3000)
            rec['rate'] = val('rate', y, 0.1, 500)
            rec['extra'] = val('extra', y, 0, 3000)
            if k == 'jeongsi':
                p = None
                for tag in ('70', 'avg', '50', ''):
                    p = val('pct' + tag, y, 20, 100) if tag else None
                    if p is not None:
                        rec['metric'] = 'pct' + (tag or '')
                        break
                if p is None:
                    for tag in ('70', 'avg', '50', ''):
                        vs = [val('pct_' + s + tag, y, 20, 100) for s in SUBJECT_PCT]
                        vs = [v for v in vs if v is not None]
                        if len(vs) >= 2:
                            p = round(sum(vs) / len(vs), 2)
                            rec['metric'] = 'pct_subj' + tag
                            break
                if p is None:
                    continue
                rec['pct'] = p
            else:
                for role, label in (('g70', '70'), ('g50', '50'), ('avg', 'avg'), ('grade', 'grade')):
                    v = val(role, y, 1, 9)
                    if v is not None:
                        rec['cut'], rec['metric'] = v, label
                        break
                if 'cut' not in rec:
                    continue
            recs.append(rec)


NUMTOK = re.compile(r'^-?\d+(?:[.,]\d+)?%?$|^-$')


def word_lines(page):
    """글자 위치로 줄을 묶고, 줄마다 띄어쓰기보다 넓은 간격으로 구절을 나눈다."""
    words = page.extract_words(x_tolerance=1.5, y_tolerance=2, keep_blank_chars=False)
    words.sort(key=lambda w: (round(w['top'] / 3), w['x0']))
    lines = []
    for w in words:
        if lines and abs(lines[-1]['top'] - w['top']) <= 3:
            lines[-1]['words'].append(w)
        else:
            lines.append({'top': w['top'], 'words': [w]})
    out = []
    for ln in lines:
        ws = sorted(ln['words'], key=lambda w: w['x0'])
        phrases = []
        for w in ws:
            isnum = bool(NUMTOK.match(w['text']))
            if phrases and not isnum and not phrases[-1]['num'] and w['x0'] - phrases[-1]['x1'] < 6:
                phrases[-1]['text'] += ' ' + w['text']
                phrases[-1]['x1'] = w['x1']
            else:
                phrases.append({'text': w['text'], 'x0': w['x0'], 'x1': w['x1'], 'num': isnum})
        out.append({'top': ln['top'], 'ph': phrases})
    return out


HEADWORD = re.compile(r'모집|경쟁|합격|등급|Cut|컷|인원|순위|충원|평균|최고|최저|백분위|점수|학년도|전형|계열|구분')


def is_word_data(ln):
    nums = [p for p in ln['ph'] if p['num'] and not p['text'].endswith('%')]
    names = [p for p in ln['ph'] if not p['num'] and re.search(r'[가-힣]', p['text']) and not HEADWORD.search(p['text'])]
    return len(nums) >= 3 and len(names) >= 1


def is_head_line(ln):
    t = ' '.join(p['text'] for p in ln['ph'])
    return len(t) <= 90 and not re.match(r'^[●※\-*·ㆍ▷■□○◦]', t.strip())


def word_tables(page):
    """테두리 없는 표: 숫자 열의 가로 위치에 머리줄 구절을 맞춰 붙인다."""
    lines = word_lines(page)
    i = 0
    ctx_lines = []
    while i < len(lines):
        if not is_word_data(lines[i]):
            i += 1
            continue
        j = i
        while j < len(lines) and (is_word_data(lines[j]) or (j + 1 < len(lines) and is_word_data(lines[j + 1]) and len(lines[j]['ph']) <= 2)):
            j += 1
        block = [ln for ln in lines[i:j] if is_word_data(ln)]
        head = [ln for ln in lines[max(0, i - 4):i] if not is_word_data(ln) and is_head_line(ln) and block[0]['top'] - ln['top'] < 70]
        above = lines[:max(0, i - len(head))]
        # 숫자 열 위치: 블록 안 숫자 구절의 가운데를 모아 묶는다
        toks = sorted((((p['x0'] + p['x1']) / 2), p['x0'], p['x1']) for ln in block for p in ln['ph'] if p['num'])
        groups = []
        for t in toks:
            if groups and t[0] - groups[-1][-1][0] < 9:
                groups[-1].append(t)
            else:
                groups.append([t])
        groups = [g for g in groups if len(g) >= max(1, len(block) // 4)]
        cols = [sum(t[0] for t in g) / len(g) for g in groups]
        extents = [(min(t[1] for t in g), max(t[2] for t in g)) for g in groups]
        if len(cols) < 3:
            i = j
            continue
        labels = []
        for (cx0, cx1) in extents:
            parts = []
            for ln in head:
                hit = [p['text'] for p in ln['ph'] if p['x0'] <= cx1 + 3 and p['x1'] >= cx0 - 3]
                if hit:
                    parts.append(' '.join(hit))
            labels.append(' '.join(parts))
        H = ['모집단위'] + labels
        rows = []
        for ln in block:
            left = [p['text'] for p in ln['ph'] if not p['num'] and re.search(r'[가-힣A-Za-z]', p['text']) and p['x1'] < extents[0][0]]
            name = left[-1] if left else ''
            cells = [name] + [''] * len(cols)
            for p in ln['ph']:
                if not p['num']:
                    continue
                cx = (p['x0'] + p['x1']) / 2
                k = min(range(len(cols)), key=lambda q: abs(cols[q] - cx))
                if abs(cols[k] - cx) < 12:
                    cells[k + 1] = p['text'].replace(',', '')
            rows.append(cells)
        heading = ''
        for ln in above:
            t = ' '.join(p['text'] for p in ln['ph'])
            if heading_lines(t):
                heading = heading_lines(t)[-1]
        yield H, rows, heading
        i = j


def extract_words_mode(path):
    recs = []
    with pdfplumber.open(path) as pdf:
        doctext = ''.join((p.extract_text() or '') for p in pdf.pages[:4])
        doc70 = bool(re.search(r'70\s*[%％]', doctext))
        ctx = ''
        for page in pdf.pages:
            for H, rows, heading in word_tables(page):
                if heading:
                    ctx = heading
                process_table(H, rows, ctx, doc70, recs)
    return recs


def main():
    folder, out = sys.argv[1], sys.argv[2]
    result = {}
    for f in sorted(os.listdir(folder)):
        m = re.match(r'(.+)_(\d{4})_(수시|정시)\.pdf$', f)
        if not m:
            continue
        uni, year, season = m.group(1), int(m.group(2)), m.group(3)
        try:
            recs = extract(os.path.join(folder, f))
            if recs is not None and len(recs) < 5:
                # 표 테두리가 없어 표 인식이 안 된 경우 글자 위치로 다시 읽는다
                alt = extract_words_mode(os.path.join(folder, f))
                if len(alt) > len(recs):
                    recs = alt
        except Exception as e:  # 깨진 PDF
            recs = None
            print('ERR', f, e, file=sys.stderr)
        entry = result.setdefault(uni, {})
        entry[season] = {'file_year': year, 'image_only': recs is None, 'records': recs or []}
        n = len(recs or [])
        print(f'{f:40s} {"IMAGE" if recs is None else n}', file=sys.stderr)
    json.dump(result, open(out, 'w', encoding='utf-8'), ensure_ascii=False)


if __name__ == '__main__':
    main()
