# -*- coding: utf-8 -*-
"""
Áp dụng trọn bộ quy tắc chuẩn hóa từ latex_polish.py lên 17 file NHCH Toán 12 (js/nhch-dang-*-data.js).
"""

import glob
import json
import re
import sys

sys.path.insert(0, "scripts")
from latex_polish import (
    clean_mc_explanation,
    explanation_refs_option_letters,
    polish_explanation_text,
    polish_latex,
    polish_option_text,
    polish_question_text,
)


def process_item(item: dict, stats: dict):
    stats["total_q"] += 1
    qt_type = item.get("question_type", "multiple_choice")

    # 1. question_text
    if "question_text" in item and item["question_text"]:
        old_q = item["question_text"]
        new_q = polish_question_text(polish_latex(old_q), qt_type)
        if new_q != old_q:
            stats["q_changed"] += 1
            if "<strong>" in new_q and "<strong>" not in old_q:
                stats["bold_added"] += 1
            item["question_text"] = new_q

    # 2. options
    if isinstance(item.get("options"), list) and item["options"]:
        new_opts = []
        for o in item["options"]:
            if isinstance(o, dict):
                ot = o.get("text", "")
                nt = polish_option_text(polish_latex(ot), qt_type)
                if nt != ot:
                    stats["opt_changed"] += 1
                new_opts.append({**o, "text": nt})
            else:
                nt = polish_option_text(polish_latex(o), qt_type)
                if nt != o:
                    stats["opt_changed"] += 1
                new_opts.append(nt)
        item["options"] = new_opts

    # 3. explanation + shuffle_options
    if "explanation" in item and item["explanation"]:
        old_e = item["explanation"]
        e = old_e
        if qt_type == "multiple_choice":
            e = clean_mc_explanation(e)
        e = polish_explanation_text(e)
        if e != old_e:
            stats["exp_changed"] += 1
            if e == "":
                stats["sgk_removed"] += 1
            item["explanation"] = e
        if qt_type == "multiple_choice" and explanation_refs_option_letters(e):
            if item.get("shuffle_options") is not False:
                stats["shuffle_false"] += 1
            item["shuffle_options"] = False


def main():
    files = sorted(glob.glob("js/nhch-dang-*-data.js"))
    stats = {
        "files": 0,
        "total_q": 0,
        "q_changed": 0,
        "opt_changed": 0,
        "exp_changed": 0,
        "bold_added": 0,
        "shuffle_false": 0,
        "sgk_removed": 0,
    }

    pat_m = re.compile(r"global\.NHCH_DANG_[A-Z0-9_]+_MASTERS\s*=\s*")
    pat_v = re.compile(r"global\.NHCH_DANG_[A-Z0-9_]+_VARIANTS\s*=\s*")
    dec = json.JSONDecoder()

    for path in files:
        txt = open(path, encoding="utf-8").read()
        mm = pat_m.search(txt)
        mv = pat_v.search(txt)
        if not mm or not mv:
            raise RuntimeError(f"Không tìm thấy MASTERS/VARIANTS trong {path}")

        m_start = mm.end()
        masters, m_end = dec.raw_decode(txt, m_start)
        v_start = mv.end()
        variants, v_end = dec.raw_decode(txt, v_start)

        for m in masters:
            process_item(m, stats)
        for _, vlist in variants.items():
            for v in vlist:
                process_item(v, stats)

        m_str = json.dumps(masters, ensure_ascii=False, indent=4)
        v_str = json.dumps(variants, ensure_ascii=False, indent=4)

        # Thay từ sau ra trước để không lệch offset
        if v_start > m_start:
            txt = txt[:v_start] + v_str + txt[v_end:]
            txt = txt[:m_start] + m_str + txt[m_end:]
        else:
            txt = txt[:m_start] + m_str + txt[m_end:]
            txt = txt[:v_start] + v_str + txt[v_end:]

        open(path, "w", encoding="utf-8").write(txt)
        stats["files"] += 1

    print("NHCH12_POLISH_DONE:", stats)


if __name__ == "__main__":
    main()
