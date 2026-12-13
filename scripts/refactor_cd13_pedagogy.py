# -*- coding: utf-8 -*-
"""
Refactor sư phạm toàn diện Bài 14 (Phương trình mặt phẳng) theo chuẩn toan-thpt-pedagogy:
1. Rút 4 câu Bài 16/17 sang scripts/deferred_bai16_17_questions.json
2. Loại 4 câu trùng + 5 câu đánh đố/cồng kềnh
3. Sửa lỗi đề, làm đẹp số liệu, chuyển lệch dạng (#125150104 -> 14.1), sửa mức độ, thay ý góc 5 câu Đ/S
4. Sửa định dạng (A./a), [[HINH]], dấu câu) & bổ sung 4 câu nền tảng cho 14.4 & 14.5
5. Chia lại Question Family theo chuẩn SIÊU MỊN (giữ nguyên biến thể thay số sạch)
"""

import glob
import json
import re
import sys
from collections import defaultdict

sys.path.insert(0, "scripts")
from latex_polish import (
    clean_mc_explanation,
    explanation_refs_option_letters,
    polish_explanation_text,
    polish_latex,
    polish_option_text,
    polish_question_text,
)

DEFER_IDS = {1251739, 125173901, 1251818, 1251821}
REMOVE_IDS = {1251702, 1251826, 1251827, 125120105, 1251806, 1251808, 1251817, 1251823, 1251742}


def load_cd13():
    dec = json.JSONDecoder()
    pat_m = re.compile(r"global\.NHCH_DANG_[A-Z0-9_]+_MASTERS\s*=\s*")
    pat_v = re.compile(r"global\.NHCH_DANG_[A-Z0-9_]+_VARIANTS\s*=\s*")
    files_meta = {}
    pool = []
    for path in sorted(glob.glob("js/nhch-dang-13-*-data.js")):
        txt = open(path, encoding="utf-8").read()
        mm = pat_m.search(txt)
        mv = pat_v.search(txt)
        ms, m_end = dec.raw_decode(txt, mm.end())
        vs, v_end = dec.raw_decode(txt, mv.end())
        mat_id = ms[0]["material_id"]
        files_meta[mat_id] = (path, txt, mm.end(), m_end, mv.end(), v_end)
        for q in ms:
            pool.append(q)
        for lst in vs.values():
            for q in lst:
                pool.append(q)
    return files_meta, pool


def fix_hinh_position(q_text: str) -> str:
    if not q_text.startswith("[[HINH]]"):
        return q_text
    body = q_text[len("[[HINH]]") :].lstrip()
    # Chèn \n[[HINH]]\n trước câu hỏi cuối cùng (sau dấu chấm gần cuối)
    m = re.search(r"^(.*\.)\s+([^.]+(?:\?|\.)\s*)$", body, re.DOTALL)
    if m:
        return f"{m.group(1).strip()}\n[[HINH]]\n{m.group(2).strip()}"
    return f"{body}\n[[HINH]]"


def ensure_option_prefixes(q: dict):
    t = q.get("question_type")
    opts = q.get("options", [])
    if t == "multiple_choice":
        lbls = ["A. ", "B. ", "C. ", "D. "]
        new_opts = []
        for i, o in enumerate(opts):
            ot = o.strip()
            if i < 4 and not re.match(r"^[A-D]\.\s", ot):
                ot = lbls[i] + ot
            new_opts.append(polish_option_text(ot, t))
        q["options"] = new_opts
    elif t == "true_false":
        lbls = ["a) ", "b) ", "c) ", "d) "]
        new_opts = []
        for i, o in enumerate(opts):
            ot = o["text"].strip()
            if i < 4 and not re.match(r"^[a-d]\)\s", ot):
                ot = lbls[i] + ot
            new_opts.append({**o, "text": polish_option_text(ot, t)})
        q["options"] = new_opts


def fine_family_info(q: dict) -> tuple[str, str, str]:
    """Trả về (family_key, family_title, family_description) theo luật SIÊU MỊN."""
    qid = q["id"]
    mat = q["material_id"]
    qt = q.get("question_text", "")
    low = qt.lower()
    exp = q.get("explanation", "")
    t = q.get("question_type", "multiple_choice")
    d = q.get("difficulty", "NB")
    opts_str = " ".join(o["text"] if isinstance(o, dict) else o for o in q.get("options", []))

    base_title = q.get("family_title", "")
    base_desc = q.get("family_description", "")

    # 14.1
    if mat == 12511:
        ck = q.get("cluster_key", "")
        if "VTPT|cung_phuong" in ck or str(qid).startswith("1251101"):
            if "không" in low:
                return f"14.1|VTPT|phu_dinh_khong_la_vtpt__{t}_{d}", "Nhận diện vectơ KHÔNG phải VTPT", "Kiểm tra hệ số tỉ lệ để loại vectơ không cùng phương với VTPT"
            if re.search(r"-\s*z\s*\+\s*2y|y.*\bx\b", qt):
                return f"14.1|VTPT|dao_thu_tu_an__{t}_{d}", "VTPT cùng phương khi đảo thứ tự ẩn", "Sắp xếp đúng thứ tự x, y, z trước khi nhân tỉ lệ tìm VTPT cùng phương"
            return f"14.1|VTPT|khang_dinh_cung_phuong__{t}_{d}", "Nhận diện VTPT cùng phương với (A; B; C)", "Kiểm tra bộ số tỉ lệ k(A; B; C) với k != 0"

        if "DIEM|thuoc_mat_phang" in ck or str(qid).startswith("1251102"):
            if "gốc tọa độ" in low:
                return f"14.1|DIEM|qua_goc_O__{t}_{d}", "Nhận diện mặt phẳng đi qua gốc tọa độ O", "Mặt phẳng đi qua O(0;0;0) khi và chỉ khi hệ số tự do D = 0"
            if "thuộc mặt phẳng có phương trình nào" in low:
                return f"14.1|DIEM|cho_diem_tim_mp__{t}_{d}", "Cho điểm M, tìm mặt phẳng chứa M", "Thay tọa độ điểm M vào từng phương trình ở các phương án"
            if r"\dfrac{x}" in qt:
                return f"14.1|DIEM|khong_thuoc_doan_chan__{t}_{d}", "Điểm KHÔNG thuộc mặt phẳng đoạn chắn", "Thay tọa độ vào phương trình đoạn chắn x/a + y/b + z/c = 1"
            if re.search(r"\(x\s*[-+]\s*\d+\)", qt):
                return f"14.1|DIEM|thuoc_chua_khai_trien__{t}_{d}", "Điểm thuộc mặt phẳng dạng chưa khai triển", "Thay trực tiếp tọa độ vào dạng A(x-x0)+B(y-y0)+C(z-z0)=0"
            if "không" in low:
                return f"14.1|DIEM|khong_thuoc_pttq__{t}_{d}", "Tìm điểm KHÔNG thuộc mặt phẳng (PTTQ)", "Thay tọa độ điểm vào Ax+By+Cz+D để tìm điểm cho kết quả khác 0"
            return f"14.1|DIEM|thuoc_pttq__{t}_{d}", "Tìm điểm thuộc mặt phẳng (PTTQ)", "Thay tọa độ điểm vào Ax+By+Cz+D để tìm điểm thỏa mãn = 0"

        if "VTPT|doc_truc_tiep" in ck or str(qid).startswith("1251103"):
            if "mặt phẳng nào dưới đây nhận" in low:
                return f"14.1|VTPT|cho_vtpt_tim_mp__{t}_{d}", "Cho VTPT n, tìm mặt phẳng nhận n làm VTPT", "Đối chiếu bộ hệ số (A; B; C) của mặt phẳng với vectơ đã cho"
            return f"14.1|VTPT|doc_truc_tiep__{t}_{d}", "Đọc trực tiếp VTPT từ phương trình tổng quát", "Đọc đúng bộ hệ số (A; B; C) trước x, y, z"

        if "VTPT|khu_an_doan_chan" in ck or str(qid).startswith("1251106"):
            if r"\dfrac" in qt:
                return f"14.1|VTPT|doan_chan_phan_so__{t}_{d}", "VTPT từ phương trình mặt phẳng chứa phân số", "Quy đồng khử mẫu phương trình đoạn chắn/phân số để lấy VTPT nguyên"
            eq_part = qt.split("=")[0].split(":")[-1]
            has_x = bool(re.search(r"(?<![a-zA-Z])x(?![a-zA-Z])", eq_part))
            has_y = bool(re.search(r"(?<![a-zA-Z])y(?![a-zA-Z])", eq_part))
            if not has_x:
                if qid == 125110618:
                    return f"14.1|VTPT|khuyet_x_cung_phuong__{t}_{d}", "VTPT cùng phương khi phương trình khuyết x", "Khuyết x nên A = 0, sau đó nhân hệ số k để chọn VTPT cùng phương"
                return f"14.1|VTPT|khuyet_x__{t}_{d}", "VTPT của mặt phẳng khuyết ẩn x", "Phương trình khuyết x nên hoành độ VTPT bằng 0: n = (0; B; C)"
            if not has_y:
                return f"14.1|VTPT|khuyet_y__{t}_{d}", "VTPT của mặt phẳng khuyết ẩn y", "Phương trình khuyết y nên tung độ VTPT bằng 0: n = (A; 0; C)"
            return f"14.1|VTPT|khuyet_z__{t}_{d}", "VTPT của mặt phẳng khuyết ẩn z", "Phương trình khuyết z nên cao độ VTPT bằng 0: n = (A; B; 0)"

        if "MPTD|mat_phang_toa_do" in ck or str(qid).startswith("1251108") or qid == 125150104:
            if qid == 125150104:
                return f"14.1|MPTD|giao_truc_ox__{t}_{d}", "Giao điểm của mặt phẳng với trục Ox", "Cho y = 0, z = 0 giải x để tìm tọa độ giao điểm trên Ox"
            if "phương trình tổng quát" in low:
                return f"14.1|MPTD|nhan_dien_pttq__{t}_{d}", "Nhận diện phương trình tổng quát mặt phẳng", "Phân biệt Ax+By+Cz+D=0 với phương trình đường thẳng, mặt cầu"
            if "đi qua điểm nào" in low and "Oxy" in qt:
                return f"14.1|MPTD|diem_thuoc_oxy__{t}_{d}", "Điểm thuộc mặt phẳng tọa độ (Oxy)", "Mọi điểm thuộc (Oxy) đều có cao độ z = 0"
            for mp in ("Oxy", "Oxz", "Oyz"):
                if mp in qt:
                    if "vectơ pháp tuyến" in low:
                        return f"14.1|MPTD|vtpt_{mp.lower()}__{t}_{d}", f"VTPT của mặt phẳng tọa độ ({mp})", f"Xác định vectơ đơn vị vuông góc với ({mp})"
                    return f"14.1|MPTD|pt_{mp.lower()}__{t}_{d}", f"Phương trình mặt phẳng tọa độ ({mp})", f"Xác định ẩn bằng 0 đặc trưng cho mặt phẳng ({mp})"

    # 14.2
    if mat == 12512:
        if str(qid).startswith("1251201"):
            if "x_0" in qt:
                return f"14.2|VTPT|cong_thuc_tong_quat__{t}_{d}", "Công thức tổng quát PTMP qua điểm và VTPT", "Nhận diện công thức a(x-x0)+b(y-y0)+c(z-z0)=0"
            if "Rút gọn VTPT" in exp:
                return f"14.2|VTPT|rut_gon_vtpt__{t}_{d}", "Viết PTMP qua 1 điểm và rút gọn VTPT", "Chia VTPT cho ước chung trước khi thay công thức"
            if r"\left(x-1\right)" in opts_str:
                return f"14.2|VTPT|chua_khai_trien__{t}_{d}", "Viết PTMP dạng chưa khai triển", "Thay trực tiếp tọa độ điểm và VTPT vào A(x-x0)+B(y-y0)+C(z-z0)=0"
            return f"14.2|VTPT|da_khai_trien__{t}_{d}", "Viết PTMP qua 1 điểm biết VTPT (khai triển)", "Thay công thức và rút gọn về dạng Ax+By+Cz+D=0"
        if str(qid).startswith("1251203"):
            if "BC" in qt:
                return f"14.2|DOAN|qua_A_vuong_goc_BC__{t}_{d}", "PTMP qua A và vuông góc đường thẳng BC", "Tính VTCP BC rồi dùng làm VTPT của mặt phẳng qua A"
            return f"14.2|DOAN|qua_A_vuong_goc_AB__{t}_{d}", "PTMP qua A và vuông góc đoạn thẳng AB", "Tính vectơ AB rồi dùng làm VTPT của mặt phẳng qua A"
        if str(qid).startswith("1251204"):
            truc = "ox" if "trục hoành" in low or "Ox" in qt else "oz"
            return f"14.2|TRUC|vuong_goc_{truc}__{t}_{d}", f"PTMP qua 1 điểm và vuông góc trục {truc.upper()}", f"Mặt phẳng vuông góc {truc.upper()} nhận vectơ đơn vị trục đó làm VTPT"

    # 14.3
    if mat == 12513:
        if str(qid).startswith("1251302"):
            if "cắt cả ba trục" in low:
                return f"14.3|DOANCHAN|dieu_kien_cat_3_truc__{t}_{d}", "Điều kiện mặt phẳng cắt cả ba trục tọa độ", "Cả 3 hệ số A, B, C đều khác 0 và D khác 0"
            if "vectơ pháp tuyến" in low:
                return f"14.3|DOANCHAN|vtpt_tu_doan_chan__{t}_{d}", "Tìm VTPT của mặt phẳng qua 3 điểm trên trục", "Viết phương trình đoạn chắn rồi quy đồng đọc VTPT"
            if r"\dfrac{x}" in opts_str or r"\dfrac{y}" in opts_str:
                return f"14.3|DOANCHAN|dang_doan_chan__{t}_{d}", "Viết PTMP theo phương trình đoạn chắn", "Áp dụng trực tiếp công thức x/a + y/b + z/c = 1"
            return f"14.3|DOANCHAN|doan_chan_ve_pttq__{t}_{d}", "PTMP qua 3 điểm trên trục đưa về PTTQ", "Viết phương trình đoạn chắn rồi quy đồng về Ax+By+Cz+D=0"
        if str(qid).startswith("1251305"):
            if "xác định $ a $ và $ d$" in low or "ax + y - z + d" in qt:
                return f"14.3|3DIEM|qua_3_diem_tim_he_so__{t}_{d}", "PTMP qua 3 điểm quy về tham số a, d", "Tính tích có hướng AB, AC rồi chuẩn hóa hệ số y, z"
            return f"14.3|3DIEM|qua_3_diem_pttq__{t}_{d}", "Viết PTTQ mặt phẳng đi qua 3 điểm", "Tính tích có hướng [AB, AC] làm VTPT và viết phương trình"
        if str(qid).startswith("1251308"):
            kind = "tu_dien_oabc" if "tứ diện" in low else "tam_giac_abc"
            return f"14.3|BAITOAN|trong_tam_{kind}__{t}_{d}", "PTMP đoạn chắn qua trọng tâm", "Dùng công thức trọng tâm suy ra tọa độ 3 giao điểm trên 3 trục"

    # 14.4
    if mat == 12514:
        if str(qid).startswith("1251401"):
            if "trục $ Ox" in qt or "trục Ox" in qt:
                return f"14.4|VG|chua_ox_vuong_goc_mp__{t}_{d}", "PTMP chứa trục Ox và vuông góc mặt phẳng", "Lấy tích có hướng của vectơ i và VTPT mặt phẳng đã cho"
            if "gốc tọa độ" in low:
                return f"14.4|VG|qua_O_vuong_goc_2mp__{t}_{d}", "PTMP qua gốc O và vuông góc 2 mặt phẳng", "Tính tích có hướng 2 VTPT và đi qua O(0;0;0)"
            return f"14.4|VG|qua_A_vuong_goc_2mp__{t}_{d}", "PTMP qua A và vuông góc 2 mặt phẳng", "Tính tích có hướng 2 VTPT và đi qua điểm A"
        if str(qid).startswith("1251402"):
            if "vectơ pháp tuyến" in low:
                return f"14.4|VG|qua_2_diem_vuong_goc_vtpt__{t}_{d}", "Tìm VTPT của mp qua 2 điểm và vuông góc mp", "Tính tích có hướng [AB, n_P]"
            return f"14.4|VG|qua_2_diem_vuong_goc_pttq__{t}_{d}", "Viết PTMP qua 2 điểm và vuông góc mp", "Tính tích có hướng [AB, n_P] rồi viết phương trình qua A"
        if str(qid).startswith("1251403"):
            for mp in ("Oxy", "Oxz", "Oyz"):
                if mp in qt:
                    return f"14.4|SS|song_song_{mp.lower()}__{t}_{d}", f"PTMP qua 1 điểm và song song ({mp})", f"Nhận VTPT của ({mp}) và thay tọa độ điểm đi qua"
            return f"14.4|SS|song_song_mp_tong_quat__{t}_{d}", "PTMP qua 1 điểm và song song mp tổng quát", "Giữ nguyên bộ (A;B;C) của mp đã cho và tìm hệ số tự do D"

    # 14.5
    if mat == 12515:
        if str(qid).startswith("1251501"):
            if "mệnh đề nào sau đây" in low:
                return f"14.5|VTTD|xet_3_mp_menh_de_sai__{t}_{d}", "Xét quan hệ song song/vuông góc giữa 3 mp", "So sánh VTPT từng cặp mặt phẳng để tìm mệnh đề sai"
            if "vuông góc" in low:
                return f"14.5|VTTD|nhan_dien_vuong_goc__{t}_{d}", "Nhận diện hai mặt phẳng vuông góc", "Kiểm tra tích vô hướng hai VTPT bằng 0"
            return f"14.5|VTTD|nhan_dien_song_song__{t}_{d}", "Nhận diện hai mặt phẳng song song", "Kiểm tra hệ số x, y, z tỉ lệ và hệ số tự do khác tỉ lệ"
        if qid == 1251503:
            return f"14.5|VTTD|dem_m_song_song__{t}_{d}", "Đếm số giá trị m để 2 mặt phẳng song song", "Kiểm tra điều kiện tỉ lệ kèm điều kiện khác nhau ở hệ số tự do"
        if qid == 125150301:
            return f"14.5|VTTD|tim_2_tham_so_song_song__{t}_{d}", "Tìm 2 tham số a, b để 2 mặt phẳng song song", "Giải hệ tỉ lệ A1/A2 = B1/B2 = C1/C2"

    # 14.6
    if mat == 12516:
        if str(qid).startswith("1251602"):
            if "Oxy" in qt:
                return f"14.6|KC|den_oxy__{t}_{d}", "Khoảng cách từ điểm đến mặt phẳng (Oxy)", "d(A, (Oxy)) = |z_A|"
            if "Oxz" in qt:
                return f"14.6|KC|den_oxz__{t}_{d}", "Khoảng cách từ điểm đến mặt phẳng (Oxz)", "d(A, (Oxz)) = |y_A|"
            if r"\dfrac{x}" in qt:
                return f"14.6|KC|den_doan_chan__{t}_{d}", "Khoảng cách từ điểm đến mặt phẳng đoạn chắn", "Quy đồng mp đoạn chắn về PTTQ trước khi tính khoảng cách"
            if "hình chiếu" in low:
                return f"14.6|KC|do_dai_hinh_chieu_ah__{t}_{d}", "Tính độ dài đoạn vuông góc AH", "Độ dài AH chính là khoảng cách từ A đến mặt phẳng (P)"
            if "ax + by + cz + d" in qt:
                return f"14.6|KC|cong_thuc_tong_quat__{t}_{d}", "Nhận diện công thức khoảng cách điểm đến mp", "Thay tọa độ M vào |Ax0+By0+Cz0+D| / sqrt(A^2+B^2+C^2)"
            if "qua $ O $ và có vectơ pháp tuyến" in qt or "qua $O$ và có vectơ pháp tuyến" in qt:
                return f"14.6|KC|viet_pt_roi_tinh_kc__{t}_{d}", "Viết PTMP qua O biết VTPT rồi tính khoảng cách", "Lập phương trình mặt phẳng trước khi áp dụng công thức khoảng cách"
            return f"14.6|KC|diem_den_pttq__{t}_{d}", "Tính khoảng cách từ điểm đến mp (PTTQ)", "Áp dụng trực tiếp công thức d(M, (P))"
        if str(qid).startswith("1251611"):
            if "cách đều" in low:
                return f"14.6|KC|song_song_cach_deu_D_va_ABC__{t}_{d}", "PTMP song song (ABC) và cách đều D và (ABC)", "Khoảng cách tới (ABC) bằng một nửa d(D, (ABC))"
            if "cách $\\left(\\alpha\\right)$" in qt or "cách (\\alpha)" in qt:
                return f"14.6|KC|song_song_cach_mp_k__{t}_{d}", "PTMP song song và cách mặt phẳng cho trước k", "Lấy 1 điểm trên mp gốc và giải |D - D0| / |n| = k"
            return f"14.6|KC|song_song_cach_diem_k__{t}_{d}", "PTMP song song mp (Q) và cách điểm M khoảng k", "Giải phương trình |AxM+ByM+CzM+D| / |n| = k với D != D_Q"

    # Mặc định: giữ nguyên family theo ID để không gom nhầm các bài độc lập (14.7, 14.8, Đúng/Sai, TLN)
    if q.get("is_master"):
        return q.get("family_key", f"{mat}|Q{qid}"), base_title, base_desc
    return f"{mat}|F{q.get('family_id', qid)}__{t}_{d}", base_title, base_desc


def main():
    files_meta, pool = load_cd13()
    deferred = []
    kept = []

    for q in pool:
        qid = q["id"]
        if qid in DEFER_IDS:
            deferred.append(q)
            continue
        if qid in REMOVE_IDS:
            continue

        # Chuyển lệch Dạng
        if qid == 125150104:
            q["material_id"] = 12511
            q["topic_id"] = 1401
            q["topic_code"] = "14.1"
            q["skill_tag"] = "Dạng 14.1"
            q["cluster_key"] = "14.1|MPTD|mat_phang_toa_do"
            q["cluster_title"] = "Phương trình, VTPT và tập hợp điểm mặt phẳng tọa độ"
            q["cluster_description"] = "Nhận diện mặt phẳng tọa độ, giao điểm trục tọa độ và tập hợp điểm"
            q["question_text"] = r"Trong không gian với hệ trục tọa độ $Oxyz$, mặt phẳng $(P): x+2y-z-2=0$ cắt trục hoành tại điểm có tọa độ"

        # Làm đẹp số liệu #125110202
        if qid == 125110202:
            q["question_text"] = r"Trong không gian $Oxyz$, cho mặt phẳng $(Q)$ có phương trình $2x - 3y + z - 5 = 0$. Điểm nào trong các điểm sau <strong>không</strong> thuộc mặt phẳng $(Q)$?"
            q["options"] = [
                r"A. $B(1; -1; 0)$.",
                r"B. $C(2; 0; 1)$.",
                r"C. $H(3; 1; 2)$.",
                r"D. $D(1; 1; 1)$.",
            ]
            q["correct_option"] = 3
            q["explanation"] = (
                "<p><strong>Lời giải chi tiết:</strong></p>"
                "<p>Thay tọa độ điểm $D(1; 1; 1)$ vào phương trình mặt phẳng $(Q)$: $2\\cdot 1 - 3\\cdot 1 + 1 - 5 = -5 \\neq 0$.</p>"
                "<p>Vậy điểm $D(1; 1; 1)$ không thuộc mặt phẳng $(Q)$.</p>"
            )

        # Sửa lỗi đề & trùng tên mặt phẳng
        if qid == 1251721:
            q["question_text"] = q["question_text"].replace("các mệnh đề sau?", "các mệnh đề sau:")
            q["options"][2]["text"] = r"c) Mặt phẳng $(\alpha)$ đi qua $A, B$ và vuông góc với mặt phẳng $(P)$ có phương trình là $2x+2y+z-1=0$."
        if qid == 1251711:
            q["options"][3]["text"] = q["options"][3]["text"].replace(r"Mặt phẳng $\left(P\right)$", r"Mặt phẳng $(R)$")
            q["explanation"] = q["explanation"].replace(r"Mặt phẳng $\left(P\right)$", r"Mặt phẳng $(R)$")
        if qid == 1251723:
            q["options"][3]["text"] = q["options"][3]["text"].replace(r"Mặt phẳng $\left(R\right)$", r"Mặt phẳng $(S)$")
            q["explanation"] = q["explanation"].replace(r"Mặt phẳng $\left(R\right)$", r"Mặt phẳng $(S)$")

        # Thay riêng ý hỏi góc (Bài 16) trong 5 câu Đ/S ở 14.7
        if qid == 1251719:
            q["options"][3] = {
                "text": r"d) Mặt phẳng $(Q)$ đi qua điểm $D$ và song song với mặt phẳng $(ABC)$ có phương trình là $2x - y + 2z - 5 = 0$.",
                "is_correct": True,
            }
            q["correct_option"] = [1, 1, 0, 1]
            q["explanation"] = re.sub(
                r"<p>d\).*?</p>",
                lambda m: r"<p>d) Đúng. Mặt phẳng $(Q)$ song song $(ABC)$ có dạng $2x - y + 2z + m = 0$ ($m \neq -4$). Thay $D(1;-1;1)$ được $2\cdot 1 - (-1) + 2\cdot 1 + m = 0 \Rightarrow m = -5$, nên $(Q): 2x - y + 2z - 5 = 0$.</p>",
                q["explanation"],
            )
        if qid == 1251720:
            q["options"][3] = {
                "text": r"d) Khoảng cách từ gốc tọa độ $O(0; 0; 0)$ đến mặt phẳng $(ABC)$ bằng $\dfrac{7}{\sqrt{11}}$.",
                "is_correct": True,
            }
            q["correct_option"] = [1, 1, 0, 1]
            q["explanation"] = re.sub(
                r"<p>d\).*?</p>",
                lambda m: r"<p>d) Đúng. $d(O, (ABC)) = \dfrac{|-7|}{\sqrt{1^2+1^2+3^2}} = \dfrac{7}{\sqrt{11}}$.</p>",
                q["explanation"],
            )
        if qid == 1251735:
            q["options"][2] = {
                "text": r"c) Mặt phẳng $(AMI)$ vuông góc với mặt phẳng $(Q): x + 2y + z - 5 = 0$.",
                "is_correct": True,
            }
            q["options"][3] = {
                "text": r"d) Khoảng cách từ đỉnh $A'$ đến mặt phẳng $(AMI)$ bằng $\dfrac{12}{\sqrt{21}}$.",
                "is_correct": True,
            }
            q["correct_option"] = [0, 0, 1, 1]
            q["explanation"] = (
                "<p><strong>Lời giải chi tiết:</strong></p>"
                "<p>Tâm hình vuông $CDD'C'$ là $I(1{,}5; 3; 1{,}5) \\Rightarrow$ a) sai.</p>"
                "<p>Ta có $\\overrightarrow{AM} = (3;0;1{,}5)$, $\\overrightarrow{AI} = (1{,}5;3;1{,}5) \\Rightarrow \\vec{n}_{AMI} = (2;1;-4)$, nên $(AMI): 2x + y - 4z = 0 \\Rightarrow$ b) sai.</p>"
                "<p>Ta có $\\vec{n}_{AMI}\\cdot\\vec{n}_Q = 2\\cdot 1 + 1\\cdot 2 + (-4)\\cdot 1 = 0 \\Rightarrow (AMI) \\perp (Q) \\Rightarrow$ c) đúng.</p>"
                "<p>Khoảng cách từ $A'(0;0;3)$ đến $(AMI)$ là $d(A',(AMI)) = \\dfrac{|-12|}{\\sqrt{2^2+1^2+(-4)^2}} = \\dfrac{12}{\\sqrt{21}} \\Rightarrow$ d) đúng.</p>"
            )
        if qid == 1251740:
            q["options"][1] = {
                "text": r"b) Mặt phẳng chứa phần mái $(EFDC)$ có phương trình là $x + 2z - 16 = 0$.",
                "is_correct": True,
            }
            q["correct_option"] = [0, 1, 0, 1]
            q["explanation"] = (
                "<p><strong>Lời giải chi tiết:</strong></p>"
                "<p>Do $EC \\parallel Oy$ và đối xứng qua $(Oxz)$ nên $E(0;-4;8) \\Rightarrow$ a) sai.</p>"
                "<p>Ta có $D(2;4;7)$, $\\overrightarrow{CD}=(2;0;-1)$, $\\overrightarrow{CE}=(0;-8;0) \\Rightarrow \\vec{n}_{EFDC}=(1;0;2)$, qua $C(0;4;8)$ nên $(EFDC): x + 2z - 16 = 0 \\Rightarrow$ b) đúng.</p>"
                "<p>$CD = \\sqrt{5}$, $CE = 8 \\Rightarrow S_{EFDC} = 8\\sqrt{5}\\text{ m}^2 \\Rightarrow$ c) sai; sàn nhà $10\\text{ m} \\times 8\\text{ m} \\Rightarrow$ d) đúng.</p>"
            )
        if qid == 1251741:
            q["options"][3] = {
                "text": r"d) Khoảng cách từ điểm $A'(0; -6; 0)$ đến mặt phẳng $(DCC'D')$ bằng $4\sqrt{3}\text{ cm}$.",
                "is_correct": True,
            }
            q["correct_option"] = [1, 1, 0, 1]
            q["explanation"] = (
                "<p><strong>Lời giải chi tiết:</strong></p>"
                "<p>Đáy lớn có diện tích $72\\text{ cm}^2 \\Rightarrow A'B' = 6\\sqrt{2} \\Rightarrow OD' = 6 \\Rightarrow B'(-6;0;0)$ (a đúng).</p>"
                "<p>Đáy nhỏ có tâm $I(0;0;3)$ và song song $(Oxy)$ nên $(ABCD): z = 3$ (b đúng).</p>"
                "<p>$(BCC'B'): x - y - z + 6 = 0 \\Rightarrow d(O,(BCC'B')) = \\dfrac{6}{\\sqrt{3}} = 2\\sqrt{3}\\text{ cm}$ (c sai).</p>"
                "<p>$(DCC'D'): x + y + z - 6 = 0 \\Rightarrow d(A',(DCC'D')) = \\dfrac{|0 - 6 + 0 - 6|}{\\sqrt{3}} = 4\\sqrt{3}\\text{ cm}$ (d đúng).</p>"
            )

        # Sửa mức độ lệch
        if qid in (1251709, 1251208, 1251502, 1251504, 125160204):
            q["difficulty"] = "TH"

        # Sửa lỗi dấu câu nhỏ
        if qid == 1251502:
            q["question_text"] = q["question_text"].replace("vuông góc với nhau khi.", "vuông góc với nhau khi")
        if qid == 1251208:
            q["question_text"] = q["question_text"].replace("trục $ Oz$ thì.", "trục $Oz$ thì")
        if qid == 125120107:
            q["question_text"] = q["question_text"].replace("có phương trình.", "có phương trình là")
        if qid == 125110618:
            q["question_text"] = q["question_text"].replace("làm vectơ pháp tuyến.", "làm vectơ pháp tuyến?")
        if qid == 125140310:
            q["question_text"] = q["question_text"].replace("tọa độ Oxyz,", "tọa độ $Oxyz$,")

        q["question_text"] = fix_hinh_position(q.get("question_text", ""))
        ensure_option_prefixes(q)
        q["question_text"] = polish_question_text(polish_latex(q["question_text"]), q["question_type"])
        q["explanation"] = polish_explanation_text(
            clean_mc_explanation(q["explanation"]) if q["question_type"] == "multiple_choice" else q["explanation"]
        )
        if q["question_type"] == "multiple_choice" and explanation_refs_option_letters(q["explanation"]):
            q["shuffle_options"] = False
        kept.append(q)

    # Bổ sung 4 câu nền tảng SGK KNTT cho 14.4 & 14.5
    new_qs = [
        {
            "id": 1251407, "family_id": 1251407, "is_master": True, "variant_count": 0,
            "material_id": 12514, "course_id": 1200, "chapter_id": 1205, "lesson_id": 1251,
            "topic_id": 1404, "topic_code": "14.4", "chuyen_de_id": 14,
            "question_type": "true_false", "difficulty": "TH",
            "question_text": r"Trong không gian $Oxyz$, cho điểm $M(1;-2;3)$ và mặt phẳng $(P): 2x - y + 2z - 5 = 0$. Xét tính đúng, sai của các khẳng định sau:",
            "options": [
                {"text": r"a) Mặt phẳng $(P)$ có một vectơ pháp tuyến là $\overrightarrow{n} = (2;-1;2)$.", "is_correct": True},
                {"text": r"b) Điểm $M$ thuộc mặt phẳng $(P)$.", "is_correct": False},
                {"text": r"c) Mặt phẳng $(Q)$ đi qua $M$ và song song với $(P)$ có phương trình là $2x - y + 2z - 10 = 0$.", "is_correct": True},
                {"text": r"d) Mặt phẳng $(R)$ đi qua $O, M$ và vuông góc với $(P)$ có phương trình là $x - 4y - 3z = 0$.", "is_correct": True},
            ],
            "correct_option": [1, 0, 1, 1],
            "explanation": "<p><strong>Lời giải chi tiết:</strong></p><p>a) Đúng. VTPT của $(P)$ là $\\overrightarrow{n}=(2;-1;2)$.</p><p>b) Sai. Thay $M(1;-2;3)$ vào $(P)$ được $2\\cdot 1 - (-2) + 2\\cdot 3 - 5 = 5 \\neq 0$.</p><p>c) Đúng. $(Q)$ song song $(P)$ qua $M(1;-2;3)$ có phương trình $2(x-1)-(y+2)+2(z-3)=0 \\Leftrightarrow 2x-y+2z-10=0$.</p><p>d) Đúng. $\\overrightarrow{OM}=(1;-2;3)$, $\\left[\\overrightarrow{OM},\\overrightarrow{n}\\right]=(-1;4;3)=-(1;-4;-3)$, qua $O$ nên $(R): x-4y-3z=0$.</p>",
            "skill_tag": "Dạng 14.4",
            "cluster_key": "14.4|DS|dung_sai_song_song_vuong_goc",
            "cluster_title": "Đúng/Sai tổng hợp: Mặt phẳng song song và vuông góc",
            "cluster_description": "Kiểm tra tổng hợp VTPT, điểm thuộc, viết PTMP song song và vuông góc",
            "family_key": "14.4|DS|dung_sai_ss_vg__q01",
            "family_title": "Đúng/Sai tổng hợp: Song song và vuông góc mp",
            "family_description": "Vận dụng điều kiện song song, vuông góc và tích có hướng viết PTMP",
            "family_label": "Đúng/Sai tổng hợp: Song song và vuông góc mp",
            "source_type": "sgk_kntt",
            "pedagogical_hints": [
                {"title": "Định hướng & Phương pháp giải", "content": "Đọc VTPT của $(P)$, kiểm tra điểm $M$, rồi dùng tính chất song song giữ nguyên VTPT và vuông góc dùng tích có hướng."},
                {"title": "Công thức / Bước khởi đầu", "content": "Mặt phẳng qua $O, M$ vuông góc $(P)$ có VTPT là $\\left[\\overrightarrow{OM}, \\overrightarrow{n}_P\\right]$."},
            ],
        },
        {
            "id": 1251408, "family_id": 1251408, "is_master": True, "variant_count": 0,
            "material_id": 12514, "course_id": 1200, "chapter_id": 1205, "lesson_id": 1251,
            "topic_id": 1404, "topic_code": "14.4", "chuyen_de_id": 14,
            "question_type": "true_false", "difficulty": "TH",
            "question_text": r"Trong không gian $Oxyz$, cho hai mặt phẳng $(P): x + 2y - z + 1 = 0$, $(Q): 2x - y + z - 3 = 0$ và điểm $A(1;0;-2)$. Xét tính đúng, sai của các khẳng định sau:",
            "options": [
                {"text": r"a) Hai mặt phẳng $(P)$ và $(Q)$ song song với nhau.", "is_correct": False},
                {"text": r"b) Tích có hướng $\left[\overrightarrow{n}_P, \overrightarrow{n}_Q\right] = (1;-3;-5)$.", "is_correct": True},
                {"text": r"c) Mặt phẳng $(\alpha)$ đi qua $A$ và vuông góc với cả $(P)$ và $(Q)$ có phương trình là $x - 3y - 5z - 11 = 0$.", "is_correct": True},
                {"text": r"d) Mặt phẳng $(\beta)$ đi qua $A$ và song song với $(Oxy)$ có phương trình là $z - 2 = 0$.", "is_correct": False},
            ],
            "correct_option": [0, 1, 1, 0],
            "explanation": "<p><strong>Lời giải chi tiết:</strong></p><p>a) Sai. $\\overrightarrow{n}_P=(1;2;-1)$ và $\\overrightarrow{n}_Q=(2;-1;1)$ không cùng phương nên $(P)$ và $(Q)$ cắt nhau.</p><p>b) Đúng. $\\left[\\overrightarrow{n}_P,\\overrightarrow{n}_Q\\right]=(2\\cdot 1-(-1)(-1); (-1)\\cdot 2-1\\cdot 1; 1\\cdot(-1)-2\\cdot 2)=(1;-3;-5)$.</p><p>c) Đúng. $(\\alpha)$ qua $A(1;0;-2)$ nhận $(1;-3;-5)$ làm VTPT: $(x-1)-3y-5(z+2)=0 \\Leftrightarrow x-3y-5z-11=0$.</p><p>d) Sai. $(\\beta)$ qua $A(1;0;-2)$ song song $(Oxy)$ có phương trình $z = -2 \\Leftrightarrow z + 2 = 0$.</p>",
            "skill_tag": "Dạng 14.4",
            "cluster_key": "14.4|DS|dung_sai_song_song_vuong_goc",
            "cluster_title": "Đúng/Sai tổng hợp: Mặt phẳng song song và vuông góc",
            "cluster_description": "Kiểm tra tổng hợp VTPT, điểm thuộc, viết PTMP song song và vuông góc",
            "family_key": "14.4|DS|dung_sai_ss_vg__q02",
            "family_title": "Đúng/Sai tổng hợp: Vuông góc 2 mặt phẳng",
            "family_description": "Phân biệt hai mặt phẳng cắt nhau, tính tích có hướng viết PTMP vuông góc 2 mp",
            "family_label": "Đúng/Sai tổng hợp: Vuông góc 2 mặt phẳng",
            "source_type": "sgk_kntt",
            "pedagogical_hints": [
                {"title": "Định hướng & Phương pháp giải", "content": "Kiểm tra tỉ lệ hai VTPT để xét cắt nhau hay song song, sau đó lấy tích có hướng cho mặt phẳng vuông góc cả $(P)$ và $(Q)$."},
            ],
        },
        {
            "id": 1251507, "family_id": 1251507, "is_master": True, "variant_count": 0,
            "material_id": 12515, "course_id": 1200, "chapter_id": 1205, "lesson_id": 1251,
            "topic_id": 1405, "topic_code": "14.5", "chuyen_de_id": 14,
            "question_type": "multiple_choice", "difficulty": "NB",
            "question_text": r"Trong không gian $Oxyz$, cho hai mặt phẳng $(P): x - 2y + 3z - 4 = 0$ và $(Q): 2x - 4y + 6z - 8 = 0$. Khẳng định nào sau đây đúng?",
            "options": [
                r"A. $(P)$ và $(Q)$ song song với nhau.",
                r"B. $(P)$ và $(Q)$ trùng nhau.",
                r"C. $(P)$ và $(Q)$ vuông góc với nhau.",
                r"D. $(P)$ và $(Q)$ cắt nhau nhưng không vuông góc.",
            ],
            "correct_option": 1,
            "explanation": "<p><strong>Lời giải chi tiết:</strong></p><p>Ta có $\\dfrac{1}{2} = \\dfrac{-2}{-4} = \\dfrac{3}{6} = \\dfrac{-4}{-8} = \\dfrac{1}{2}$ nên hai mặt phẳng $(P)$ và $(Q)$ trùng nhau.</p>",
            "skill_tag": "Dạng 14.5",
            "cluster_key": "14.5|VTTD|xet_vi_tri_tuong_doi",
            "cluster_title": "Nhận dạng hai mặt phẳng song song, trùng, cắt, vuông góc",
            "cluster_description": "Kiểm tra điều kiện tỉ lệ VTPT và hệ số tự do để phân biệt song song và trùng nhau",
            "family_key": "14.5|VTTD|nhan_dien_trung_nhau__multiple_choice_NB",
            "family_title": "Nhận diện hai mặt phẳng trùng nhau",
            "family_description": "Phân biệt hai mặt phẳng trùng nhau (cả 4 hệ số A, B, C, D cùng tỉ lệ)",
            "family_label": "Nhận diện hai mặt phẳng trùng nhau",
            "source_type": "sgk_kntt",
            "pedagogical_hints": [
                {"title": "Định hướng & Phương pháp giải", "content": "Kiểm tra đồng thời tỉ lệ của $(A;B;C)$ và cả hệ số tự do $D$ để phân biệt song song và trùng nhau."},
            ],
        },
        {
            "id": 1251508, "family_id": 1251508, "is_master": True, "variant_count": 0,
            "material_id": 12515, "course_id": 1200, "chapter_id": 1205, "lesson_id": 1251,
            "topic_id": 1405, "topic_code": "14.5", "chuyen_de_id": 14,
            "question_type": "multiple_choice", "difficulty": "TH",
            "question_text": r"Trong không gian $Oxyz$, cho hai mặt phẳng $(P): 2x - y + 3z - 1 = 0$ và $(Q): 4x - 2y + 6z + m = 0$. Hai mặt phẳng $(P)$ và $(Q)$ trùng nhau khi",
            "options": [
                r"A. $m = -2$.",
                r"B. $m = 2$.",
                r"C. $m \neq -2$.",
                r"D. $m = -1$.",
            ],
            "correct_option": 0,
            "explanation": "<p><strong>Lời giải chi tiết:</strong></p><p>Hai mặt phẳng $(P)$ và $(Q)$ trùng nhau khi $\\dfrac{2}{4} = \\dfrac{-1}{-2} = \\dfrac{3}{6} = \\dfrac{-1}{m} \\Leftrightarrow m = -2$.</p>",
            "skill_tag": "Dạng 14.5",
            "cluster_key": "14.5|VTTD|tham_so_song_song_vuong_goc_tn",
            "cluster_title": "Tìm tham số để hai mặt phẳng song song, trùng, vuông góc",
            "cluster_description": "Thiết lập điều kiện tỉ lệ hoặc tích vô hướng theo tham số",
            "family_key": "14.5|VTTD|tham_so_trung_nhau__multiple_choice_TH",
            "family_title": "Tìm tham số để hai mặt phẳng trùng nhau",
            "family_description": "Giải điều kiện A1/A2 = B1/B2 = C1/C2 = D1/D2",
            "family_label": "Tìm tham số để hai mặt phẳng trùng nhau",
            "source_type": "sgk_kntt",
            "pedagogical_hints": [
                {"title": "Định hướng & Phương pháp giải", "content": "Để hai mặt phẳng trùng nhau, cả 4 tỉ số $\\frac{A_1}{A_2}=\\frac{B_1}{B_2}=\\frac{C_1}{C_2}=\\frac{D_1}{D_2}$ phải bằng nhau."},
            ],
        },
    ]
    kept.extend(new_qs)

    # Lưu 4 câu dự trữ cho Bài 16 & Bài 17
    open("scripts/deferred_bai16_17_questions.json", "w", encoding="utf-8").write(
        json.dumps(deferred, ensure_ascii=False, indent=4)
    )

    # Nhóm theo material_id và chia lại Family SIÊU MỊN
    by_mat = defaultdict(list)
    for q in kept:
        fk, ftitle, fdesc = fine_family_info(q)
        q["family_key"] = fk
        if ftitle:
            q["family_title"] = ftitle
            q["family_label"] = ftitle
        if fdesc:
            q["family_description"] = fdesc
        if isinstance(q.get("source_metadata"), dict):
            q["source_metadata"]["family_title"] = q.get("family_title", "")
            q["source_metadata"]["family_description"] = q.get("family_description", "")
        by_mat[q["material_id"]].append(q)

    tot_m, tot_v = 0, 0
    for mat_id, (path, txt, m_start, m_end, v_start, v_end) in files_meta.items():
        items = by_mat[mat_id]
        fam_groups = defaultdict(list)
        for q in items:
            grp_key = (q["material_id"], q.get("cluster_key", ""), q["question_type"], q["difficulty"], q["family_key"])
            fam_groups[grp_key].append(q)

        masters = []
        variants = {}
        for _, grp in fam_groups.items():
            # Ưu tiên giữ câu vốn là is_master làm Master
            grp.sort(key=lambda x: (0 if x.get("is_master") else 1, x["id"]))
            m = grp[0]
            m["is_master"] = True
            m["family_id"] = m["id"]
            m["variant_count"] = len(grp) - 1
            masters.append(m)
            if len(grp) > 1:
                vlist = []
                for v in grp[1:]:
                    v["is_master"] = False
                    v["family_id"] = m["id"]
                    v.pop("variant_count", None)
                    vlist.append(v)
                variants[str(m["id"])] = vlist

        masters.sort(key=lambda x: x["id"])
        tot_m += len(masters)
        tot_v += sum(len(v) for v in variants.values())

        m_str = json.dumps(masters, ensure_ascii=False, indent=4)
        v_str = json.dumps(variants, ensure_ascii=False, indent=4)
        if v_start > m_start:
            new_txt = txt[:v_start] + v_str + txt[v_end:]
            new_txt = new_txt[:m_start] + m_str + new_txt[m_end:]
        else:
            new_txt = txt[:m_start] + m_str + txt[m_end:]
            new_txt = new_txt[:v_start] + v_str + new_txt[v_end:]
        open(path, "w", encoding="utf-8").write(new_txt)
        print(f"{path}: masters={len(masters)}, variants={sum(len(v) for v in variants.values())}, total={len(items)}")

    print(f"GRAND_TOTAL: masters={tot_m}, variants={tot_v}, total={tot_m + tot_v}, deferred={len(deferred)}")


if __name__ == "__main__":
    main()
