# -*- coding: utf-8 -*-
"""
Bộ phân loại mức độ nhận thức (NB / TH / VD / VDC) theo thang GDPT 2025 cho NHCH Toán 11.
Kiến trúc 2 tầng:
- Tầng 1 (0 token): Rubric theo đặc trưng toán học tường minh + đánh dấu câu borderline.
- Tầng 2: Chỉ rà soát nhóm borderline (có thể ghi vào OVERRIDES) rồi --apply và tự tách Family.
"""

import argparse
import json
import re
from collections import defaultdict

FILES = [
    "js/nhch11-cd15-data.js",
    "js/nhch11-cd16-data.js",
    "js/nhch11-cd17-data.js",
]

# Override thủ công cho các câu borderline sau khi rà soát (nếu cần)
OVERRIDES = {}


def classify_question(q_text: str, explanation: str, q_type: str, topic_code: str, options: list):
    """Trả về (level, confidence, reason) theo thang GDPT 2025."""
    qt = q_text or ""
    exp = explanation or ""
    full = f"{qt} {exp}"
    low = full.lower()
    qt_low = qt.lower()

    # Các tín hiệu đặc trưng
    has_conj_3 = bool(re.search(r"\\sqrt\[3\]", full))
    has_conj_2 = bool(
        re.search(r"liên hợp", low)
        or (
            re.search(r"\\sqrt(?!\[3\])", qt)
            and re.search(r"\\sqrt(?!\[3\])", exp)
            and ("\\lim" in full or "liên tục" in low)
            and re.search(r"\\sqrt\{[^}]+\}\s*[-+]|[-+]\s*\\sqrt\{[^}]+\}", qt)
        )
    )

    # Tham số m, a, b, k cần tìm / biện luận
    has_param_kw = bool(
        re.search(
            r"tham số|tìm\s*\$?[mabk]\$?|giá trị của\s*\$?[mabk]\$?|khi\s*\$?[mabk]\s*=|"
            r"bao nhiêu giá trị nguyên|có bao nhiêu số nguyên|có bao nhiêu số tự nhiên|"
            r"\$?[mabk]\s*=\s*\?|\b[ab]\s*\+\s*[ab]\b|tối giản",
            low,
        )
    )
    has_param_deg2_or_multi = bool(
        re.search(
            r"bao nhiêu giá trị nguyên|có bao nhiêu số nguyên|có bao nhiêu số tự nhiên|"
            r"m\^\{?2\}?|a\^\{?2\}?|b\^\{?2\}?|"
            r"(?:a|m)\s*(?:và|,)\s*(?:b|n)\b.*?(?:tính|tìm|bằng|giá trị)",
            low,
        )
    )
    has_realworld_or_geo_inf = topic_code in ("15.5", "15.6", "16.8", "17.5") or bool(
        re.search(r"tháp nghiêng|quả bóng|nồng độ|dân số|lãi suất|hình vuông|tam giác đều|bán kính", low)
    )
    has_ivt_proof = topic_code in ("17.4", "17.6") or bool(
        re.search(r"chứng minh.*có.*nghiệm|có ít nhất.*nghiệm|f\([^)]+\)\s*\\cdot\s*f\(", low)
    )
    has_telescoping = bool(
        re.search(r"sai phân|u_\{n\+1\}\s*=|truy hồi|tổng\s*S\s*=\s*\\dfrac\{1\}", low)
    )
    is_tf = q_type == "true_false"

    # 1. VDC
    if has_conj_3 or (topic_code in ("15.7", "16.9", "17.6") and (has_telescoping or len(exp) > 380 or has_param_deg2_or_multi)):
        return "VDC", "high", "căn bậc 3 / sai phân / VD-VDC nâng cao"
    if has_param_deg2_or_multi and has_conj_2:
        return "VDC", "high", "tham số bậc>=2 + liên hợp"

    # 2. VD
    if has_param_kw and has_conj_2:
        return "VD", "high", "tham số + liên hợp bậc 2"
    if has_realworld_or_geo_inf:
        return "VD", "high", "bài toán thực tế / hình học vô hạn"
    if has_ivt_proof:
        return "VD", "high", "chứng minh / đếm nghiệm hàm liên tục"
    if has_param_deg2_or_multi:
        return "VD", "high", "tham số bậc >=2 hoặc >=2 tham số"
    if is_tf:
        return "VD" if (has_param_kw or has_conj_2 or len(exp) > 350) else "TH", "borderline", "câu Đúng/Sai nhiều ý"
    if topic_code in ("15.7", "16.9"):
        return "VD", "borderline", f"thuộc dạng nâng cao {topic_code}"

    # 3. TH
    if has_conj_2:
        return "TH", "high", "nhân liên hợp bậc 2 không tham số"
    if has_param_kw:
        return "TH", "high", "tham số bậc nhất đơn giản"
    if re.search(r"x\s*\\to\s*[^\s}]+\^\{?[+-]\}?|giới hạn một bên|liên tục tại|gián đoạn", low) and len(exp) > 170:
        return "TH", "high", "giới hạn một bên / xét liên tục phân nhánh"
    if len(exp) > 220 or len(re.findall(r"=", exp)) >= 3:
        return "TH", "borderline", "biến đổi nhiều bước"

    # 4. NB
    if re.search(r"khẳng định nào|mệnh đề nào|phát biểu nào|\(I\)|\(II\)", qt_low) and len(exp) > 180:
        return "TH", "borderline", "lý thuyết nhiều khẳng định"
    return "NB", "high", "nhận diện / thay trực tiếp / 1 bước"


def load_file(path: str):
    txt = open(path, encoding="utf-8").read()
    m_meta = re.search(r"const M_META = (\{.*?\});\n", txt, re.DOTALL)
    m_raw = re.search(r"(const RAW = )(\[.*?\])(;\n)", txt, re.DOTALL)
    meta = json.loads(m_meta.group(1))
    raw = json.loads(m_raw.group(2))
    return txt, m_raw, meta, raw


def split_families(raw: list) -> int:
    """Tách Family nếu có biến thể khác (m, ck, t, d) với Master."""
    by_fid = defaultdict(list)
    for r in raw:
        by_fid[r["fid"]].append(r)

    splits = 0
    for fid, items in list(by_fid.items()):
        if len(items) <= 1:
            continue
        master = next((x for x in items if x.get("is_m")), items[0])
        m_key = (master["m"], master.get("ck", ""), master["t"], master["d"])
        same = []
        diff_groups = defaultdict(list)
        for x in items:
            k = (x["m"], x.get("ck", ""), x["t"], x["d"])
            if k == m_key:
                same.append(x)
            else:
                diff_groups[k].append(x)
        if not diff_groups:
            continue
        # Cập nhật Master cũ
        master["is_m"] = True
        master["vc"] = len(same) - 1
        for x in same:
            if x["id"] != master["id"]:
                x["is_m"] = False
                x["fid"] = master["id"]
                x.pop("vc", None)
        # Tạo Family mới cho từng nhóm lệch mức độ
        for _, grp in diff_groups.items():
            splits += 1
            new_m = grp[0]
            new_m["is_m"] = True
            new_m["fid"] = new_m["id"]
            new_m["vc"] = len(grp) - 1
            for x in grp[1:]:
                x["is_m"] = False
                x["fid"] = new_m["id"]
                x.pop("vc", None)
    return splits


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--report", action="store_true")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()

    total_q = 0
    borderline = []
    old_dist, new_dist = defaultdict(int), defaultdict(int)
    total_splits = 0

    for path in FILES:
        txt, m_raw, meta, raw = load_file(path)
        for r in raw:
            total_q += 1
            tc = meta[str(r["m"])]["topic_code"]
            old_d = r["d"]
            old_dist[old_d] += 1
            new_d, conf, reason = classify_question(r["q"], r["e"], r["t"], tc, r.get("o", []))
            if r["id"] in OVERRIDES:
                new_d = OVERRIDES[r["id"]]
                conf = "override"
            new_dist[new_d] += 1
            if conf == "borderline":
                borderline.append((r["id"], tc, old_d, new_d, reason, r["q"][:75].replace("\n", " ")))
            if args.apply:
                r["d"] = new_d

        if args.apply:
            total_splits += split_families(raw)
            new_raw_str = json.dumps(raw, ensure_ascii=False)
            txt = txt[: m_raw.start(2)] + new_raw_str + txt[m_raw.end(2) :]
            open(path, "w", encoding="utf-8").write(txt)

    print(f"TOTAL={total_q} | BORDERLINE={len(borderline)} ({len(borderline)*100//total_q}%)")
    print(f"OLD_DIST={dict(old_dist)}")
    print(f"NEW_DIST={dict(new_dist)}")
    if args.apply:
        print(f"FAMILY_SPLITS={total_splits}")
    if args.report:
        for b in borderline[:25]:
            print("  BORDER:", b)
        if len(borderline) > 25:
            print(f"  ... ({len(borderline) - 25} more)")


if __name__ == "__main__":
    main()
