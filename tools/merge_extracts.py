"""여러 학년도 추출 결과를 합친다. 대학·수시/정시마다 기록이 많은 쪽을 고르되, 최신 학년도에 10건 이상 있으면 최신을 쓴다.

사용법: python3 tools/merge_extracts.py <출력 JSON> <출력 manifest> <extract1.json> <manifest1.json> [<extract2.json> <manifest2.json> ...]
"""
import json
import sys


def main():
    out_ext, out_man = sys.argv[1], sys.argv[2]
    pairs = sys.argv[3:]
    best = {}
    for i in range(0, len(pairs), 2):
        ext = json.load(open(pairs[i], encoding='utf-8'))
        man = json.load(open(pairs[i + 1], encoding='utf-8'))
        for uni, seasons in ext.items():
            for season, data in seasons.items():
                n = len(data['records'])
                cur = best.get((uni, season))
                cand = (data, man.get(uni, {}).get(season, {}))
                if cur is None:
                    best[(uni, season)] = cand
                    continue
                cn = len(cur[0]['records'])
                newer = data['file_year'] > cur[0]['file_year']
                if (newer and n >= 10) or (not newer and cn < 10 and n > cn) or (newer and n > cn):
                    best[(uni, season)] = cand
    ext_out, man_out = {}, {}
    for (uni, season), (data, m) in best.items():
        ext_out.setdefault(uni, {})[season] = data
        if m:
            man_out.setdefault(uni, {})[season] = m
    json.dump(ext_out, open(out_ext, 'w', encoding='utf-8'), ensure_ascii=False)
    json.dump(man_out, open(out_man, 'w', encoding='utf-8'), ensure_ascii=False)


if __name__ == '__main__':
    main()
