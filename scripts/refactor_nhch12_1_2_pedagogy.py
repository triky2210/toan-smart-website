# -*- coding: utf-8 -*-
"""
Rà soát sư phạm & chuẩn hóa 9 file Toán 12 (nhch-dang-1-1 & nhch-dang-2-1..2-8):
- Phủ 100% pedagogical_hints 3 bước (1-1 theo 3 chùm, 2-1..2-5 kế thừa từ Master).
- Sửa triệt để lỗi LaTeX \left\left[ / \right\right.
- Chuẩn hóa văn phong nhỏ trong 1-1.
"""

import glob
import json
import re
import sys

sys.path.insert(0, "scripts")
from latex_polish import polish_latex


def hint3(h1: str, h2: str, h3: str) -> list:
    return [
        {"title": "Định hướng & Phương pháp giải", "content": polish_latex(h1)},
        {"title": "Công thức / Bước khởi đầu", "content": polish_latex(h2)},
        {"title": "Lưu ý bẫy & Mẹo kiểm tra", "content": polish_latex(h3)},
    ]


HINTS_1_1 = {
    "bbt_da_thuc": hint3(
        "Quan sát dòng $f'(x)$ (hoặc chiều mũi tên của $f(x)$) trên bảng biến thiên để xác định các khoảng đồng biến, nghịch biến.",
        "Hàm số đồng biến trên khoảng mà $f'(x) > 0$ (mũi tên đi lên); nghịch biến trên khoảng mà $f'(x) < 0$ (mũi tên đi xuống).",
        "Khoảng đơn điệu luôn đọc trên dòng $x$, tuyệt đối không lấy giá trị ở dòng $y$; đồng thời kiểm tra xem đáp án có phải là khoảng con của khoảng đơn điệu hay không."
    ),
    "bbt_phan_thuc": hint3(
        "Xác định điểm không xác định $x_0$ (ký hiệu hai gạch dọc $\\parallel$) trên bảng biến thiên trước khi xét dấu $f'(x)$.",
        "Hàm số đồng biến trên từng khoảng rời nhau mà $f'(x) > 0$ và nghịch biến trên từng khoảng rời nhau mà $f'(x) < 0$.",
        "Tuyệt đối không dùng ký hiệu hợp ($\\cup$) để kết luận tính đơn điệu trên hai khoảng bị ngắt quãng bởi $x_0$; chỉ chọn từng khoảng riêng biệt."
    ),
    "bxd_f_phay": hint3(
        "Dựa trực tiếp vào dấu của đạo hàm $f'(x)$ trên từng khoảng của trục $x$.",
        "Hàm số đồng biến trên khoảng mà $f'(x) > 0$ và nghịch biến trên khoảng mà $f'(x) < 0$.",
        "Nếu $f'(x) = 0$ tại hữu hạn điểm nhưng không đổi dấu qua điểm đó thì hàm số vẫn giữ nguyên tính đơn điệu trên cả khoảng."
    ),
}


def fix_left_right(s: str) -> str:
    if not s:
        return s
    s = re.sub(
        r"\\left\\left\[\s*\\begin\{aligned\}\s*\\begin\{aligned\}(.*?)\\end\{aligned\}\s*\\end\{aligned\}\s*\\right\.?",
        r"\\left[\\begin{aligned}\1\\end{aligned}\\right.",
        s,
        flags=re.S,
    )
    s = s.replace(r"\left\left[", r"\left[")
    s = s.replace(r"\left\left\{", r"\left\{")
    s = s.replace(r"\right\right.", r"\right.")
    s = s.replace(r"\right\right]", r"\right]")
    s = s.replace(r"\end{aligned}\right$", r"\end{aligned}\right.$")
    return s


def process_file(fn: str):
    txt = open(fn, encoding="utf-8").read()
    dec = json.JSONDecoder()
    ms = re.search(r"MASTERS\s*=\s*\[", txt)
    vs = re.search(r"VARIANTS\s*=\s*\{", txt)
    masters, m_end = dec.raw_decode(txt, ms.end() - 1)
    variants_map, v_end = dec.raw_decode(txt, vs.end() - 1)

    master_by_id = {m["id"]: m for m in masters}

    for q in masters:
        q["explanation"] = fix_left_right(q.get("explanation", ""))
        q["question_text"] = fix_left_right(q.get("question_text", ""))
        if fn.endswith("nhch-dang-1-1-data.js"):
            fk = q.get("family_key", "bbt_da_thuc")
            q["pedagogical_hints"] = HINTS_1_1.get(fk, HINTS_1_1["bbt_da_thuc"])
            if q["id"] == 1211103:
                q["question_text"] = q["question_text"].replace("$y=f\\left(x\\right)$có", "$y=f\\left(x\\right)$ có")

    for fid, vlist in variants_map.items():
        m_obj = master_by_id.get(int(fid) if str(fid).isdigit() else fid)
        for v in vlist:
            v["explanation"] = fix_left_right(v.get("explanation", ""))
            v["question_text"] = fix_left_right(v.get("question_text", ""))
            if fn.endswith("nhch-dang-1-1-data.js"):
                fk = v.get("family_key", "bbt_da_thuc")
                v["pedagogical_hints"] = HINTS_1_1.get(fk, HINTS_1_1["bbt_da_thuc"])
                if v["id"] in (121110104, 121110305):
                    v["question_text"] = v["question_text"].replace("trên khoảng.", "trên khoảng nào sau đây?")
            elif m_obj and (not v.get("pedagogical_hints") or len(v.get("pedagogical_hints", [])) < 2):
                if m_obj.get("pedagogical_hints"):
                    v["pedagogical_hints"] = m_obj["pedagogical_hints"]

    # Rebuild preserving exact outer wrapper
    new_txt = (
        txt[: ms.end() - 1]
        + json.dumps(masters, ensure_ascii=False, indent=2)
        + txt[m_end : vs.end() - 1]
        + json.dumps(variants_map, ensure_ascii=False, indent=2)
        + txt[v_end:]
    )
    open(fn, "w", encoding="utf-8").write(new_txt)
    print(f"Processed {fn}: M={len(masters)}, V={sum(len(x) for x in variants_map.values())}")


def main():
    files = sorted(glob.glob("js/nhch-dang-1-*.js") + glob.glob("js/nhch-dang-2-*.js"))
    for fn in files:
        process_file(fn)


if __name__ == "__main__":
    main()
