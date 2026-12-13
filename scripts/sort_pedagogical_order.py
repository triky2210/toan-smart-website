# -*- coding: utf-8 -*-
"""
Sắp xếp mạch sư phạm tăng dần cho cả NHCH Toán 12 (js/nhch-dang-*-data.js)
và NHCH Toán 11 (js/nhch11-cd*-data.js):
- Chùm trong 1 Dạng: (min_rank, avg_rank, max_rank, min_type_rank, first_id)
- Family trong 1 Chùm: (RANK[difficulty], TYPE_RANK[question_type], id)
"""

import glob
import json
import re
from collections import defaultdict

RANK = {"NB": 1, "TH": 2, "VD": 3, "VDC": 4}
TYPE_RANK = {"multiple_choice": 1, "true_false": 2, "short_answer": 3}


def sort_masters_list(masters: list, get_ck, get_d, get_t, get_id) -> list:
    clusters = defaultdict(list)
    for m in masters:
        ck = get_ck(m) or "__other__"
        clusters[ck].append(m)

    sorted_clusters = []
    for ck, items in clusters.items():
        items_sorted = sorted(
            items,
            key=lambda x: (
                RANK.get(get_d(x), 9),
                TYPE_RANK.get(get_t(x), 9),
                int(x.get("family_order", 999)),
                int(get_id(x)),
            ),
        )
        ranks = [RANK.get(get_d(x), 9) for x in items_sorted]
        tranks = [TYPE_RANK.get(get_t(x), 9) for x in items_sorted]
        cl_orders = [int(x.get("cluster_order", 999)) for x in items_sorted]
        cl_key = (
            min(ranks),
            round(sum(ranks) / len(ranks), 4),
            max(ranks),
            min(tranks),
            1 if ck == "__other__" else 0,
            min(cl_orders),
            int(get_id(items_sorted[0])),
        )
        sorted_clusters.append((cl_key, items_sorted))

    sorted_clusters.sort(key=lambda pair: pair[0])
    out = []
    for _, items_sorted in sorted_clusters:
        out.extend(items_sorted)
    return out


def sort_nhch12():
    dec = json.JSONDecoder()
    pat_m = re.compile(r"global\.NHCH_DANG_[A-Z0-9_]+_MASTERS\s*=\s*")
    files = sorted(glob.glob("js/nhch-dang-*-data.js"))
    for path in files:
        txt = open(path, encoding="utf-8").read()
        mm = pat_m.search(txt)
        m_start = mm.end()
        ms, m_end = dec.raw_decode(txt, m_start)
        ms_sorted = sort_masters_list(
            ms,
            lambda x: x.get("cluster_key"),
            lambda x: x.get("difficulty", "NB"),
            lambda x: x.get("question_type", "multiple_choice"),
            lambda x: x["id"],
        )
        assert len(ms_sorted) == len(ms)
        m_str = json.dumps(ms_sorted, ensure_ascii=False, indent=4)
        open(path, "w", encoding="utf-8").write(txt[:m_start] + m_str + txt[m_end:])
    print(f"NHCH12 sorted: {len(files)} files")


def sort_nhch11():
    files = ["js/nhch11-cd15-data.js", "js/nhch11-cd16-data.js", "js/nhch11-cd17-data.js", "js/nhch12-cd15-data.js"]
    for path in files:
        txt = open(path, encoding="utf-8").read()
        m_raw = re.search(r"(const RAW = )(\[.*?\])(;\n)", txt, re.DOTALL)
        raw = json.loads(m_raw.group(2))

        vars_by_fid = defaultdict(list)
        masters_by_m = defaultdict(list)
        for r in raw:
            if r.get("is_m"):
                masters_by_m[r["m"]].append(r)
            else:
                vars_by_fid[r["fid"]].append(r)

        new_raw = []
        for m_id in sorted(masters_by_m.keys()):
            ms_sorted = sort_masters_list(
                masters_by_m[m_id],
                lambda x: x.get("cl"),
                lambda x: x.get("d", "NB"),
                lambda x: x.get("t", "multiple_choice"),
                lambda x: x["id"],
            )
            for m in ms_sorted:
                new_raw.append(m)
                for v in sorted(vars_by_fid.get(m["id"], []), key=lambda x: x["id"]):
                    new_raw.append(v)

        assert len(new_raw) == len(raw), f"Count mismatch in {path}"
        new_raw_str = json.dumps(new_raw, ensure_ascii=False)
        open(path, "w", encoding="utf-8").write(txt[: m_raw.start(2)] + new_raw_str + txt[m_raw.end(2) :])
    print(f"NHCH11 sorted: {len(files)} files")


if __name__ == "__main__":
    sort_nhch12()
    sort_nhch11()
