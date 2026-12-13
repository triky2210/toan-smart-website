# -*- coding: utf-8 -*-
"""
Tái cấu trúc mạch sư phạm, tách/gộp Chùm & Family và sửa sạch family_title
cho toàn bộ 8 file Bài 14: Phương trình mặt phẳng (js/nhch-dang-13-1..8-data.js).
"""

import glob
import json
import re
from collections import defaultdict

FILES = [f"js/nhch-dang-13-{i}-data.js" for i in range(1, 9)]


def clean_title_from_q(qt: str, fallback: str = "Bài toán mặt phẳng Oxyz") -> str:
    s = re.sub(r"^\s*Trong không gian(?:\s+với hệ(?:\s+trục)?\s+tọa độ)?\s+\(?Oxyz\)?\s*(?:\([^)]+\))?\s*,?\s*", "", qt)
    s = re.sub(r"^\s*Trong hệ trục\s+\$?Oxyz\s*\$?\s*,?\s*", "", s)
    s = s.strip()
    if not s or s.startswith("$"):
        # Take first ~52 chars cleanly without cutting inside $...$
        pass
    # Strip leading stray punctuation
    s = re.sub(r"^[\$,\.\s:]+", "", s).strip()
    if len(s) > 64:
        cut = s[:64]
        # Avoid cutting inside $...$
        if cut.count("$") % 2 == 1:
            last_dollar = cut.rfind("$")
            if last_dollar > 10:
                cut = cut[:last_dollar]
        s = cut.rstrip(" ,;:") + "..."
    if not s:
        return fallback
    return s[0].upper() + s[1:]


def load_all():
    dec = json.JSONDecoder()
    pool = {}
    file_meta = {}
    for fn in FILES:
        txt = open(fn, encoding="utf-8").read()
        ms = re.search(r"MASTERS\s*=\s*\[", txt)
        vs = re.search(r"VARIANTS\s*=\s*\{", txt)
        masters, m_end = dec.raw_decode(txt, ms.end() - 1)
        variants_map, v_end = dec.raw_decode(txt, vs.end() - 1)
        file_meta[fn] = (txt[: ms.end() - 1], txt[m_end : vs.end() - 1], txt[v_end:])
        for q in masters:
            pool[q["id"]] = q
        for vlist in variants_map.values():
            for v in vlist:
                pool[v["id"]] = v
    return pool, file_meta


def assign_bai14(q: dict):
    qid = q["id"]

    # --- 14.1 (13-1) ---
    if qid == 125110502:
        # Chuyển sang 14.3
        q["material_id"] = 12513
        q["topic_id"] = 1403
        q["topic_code"] = "14.3"
        q["skill_tag"] = "Dạng 14.3"
        return (
            "js/nhch-dang-13-3-data.js",
            "14.3|DOANCHAN|phuong_trinh_doan_chan",
            "Viết phương trình mặt phẳng theo đoạn chắn",
            1,
            "14.3|DOANCHAN|vtpt_tu_doan_chan__multiple_choice_NB",
            "Tìm VTPT của mặt phẳng qua 3 điểm trên trục",
            3,
        )

    if q["material_id"] == 12511 or qid == 125150104:
        if qid == 125150104:
            q["question_text"] = q["question_text"].replace("tại điểm có tọa độ.", "tại điểm có tọa độ là")
        if qid == 125110336:
            return ("js/nhch-dang-13-1-data.js", "14.1|VTPT|doc_truc_tiep", "Đọc trực tiếp VTPT từ phương trình tổng quát", 1, "14.1|VTPT|cho_vtpt_tim_mp__multiple_choice_NB", "Cho VTPT n, tìm mặt phẳng nhận n làm VTPT", 2)
        if str(qid).startswith("1251103"):
            return ("js/nhch-dang-13-1-data.js", "14.1|VTPT|doc_truc_tiep", "Đọc trực tiếp VTPT từ phương trình tổng quát", 1, "14.1|VTPT|doc_truc_tiep__multiple_choice_NB", "Đọc trực tiếp VTPT từ phương trình tổng quát", 1)

        if qid in {1251101, 125110101, 125110103, 125110104}:
            return ("js/nhch-dang-13-1-data.js", "14.1|VTPT|cung_phuong", "Nhận diện VTPT cùng phương & phủ định", 2, "14.1|VTPT|cung_phuong_khang_dinh__multiple_choice_NB", "Nhận diện VTPT cùng phương với (A; B; C)", 1)
        if qid in {125110102, 125110105}:
            return ("js/nhch-dang-13-1-data.js", "14.1|VTPT|cung_phuong", "Nhận diện VTPT cùng phương & phủ định", 2, "14.1|VTPT|phu_dinh_khong_la_vtpt__multiple_choice_NB", "Nhận diện vectơ KHÔNG phải VTPT", 2)

        if qid in {125110603, 125110615}:
            return ("js/nhch-dang-13-1-data.js", "14.1|VTPT|khu_an_doan_chan", "VTPT từ phương trình khuyết ẩn hoặc đoạn chắn", 3, "14.1|VTPT|khuyet_x__multiple_choice_NB", "VTPT của mặt phẳng khuyết ẩn x", 1)
        if qid == 125110618:
            return ("js/nhch-dang-13-1-data.js", "14.1|VTPT|khu_an_doan_chan", "VTPT từ phương trình khuyết ẩn hoặc đoạn chắn", 3, "14.1|VTPT|khuyet_x_cung_phuong__multiple_choice_NB", "VTPT cùng phương khi phương trình khuyết x", 2)
        if qid in {125110601, 125110602, 125110608, 125110609, 125110617}:
            return ("js/nhch-dang-13-1-data.js", "14.1|VTPT|khu_an_doan_chan", "VTPT từ phương trình khuyết ẩn hoặc đoạn chắn", 3, "14.1|VTPT|khuyet_y__multiple_choice_NB", "VTPT của mặt phẳng khuyết ẩn y", 3)
        if qid in {125110604, 125110605, 125110606, 125110611, 125110612, 125110613, 125110614, 125110616, 125110619}:
            return ("js/nhch-dang-13-1-data.js", "14.1|VTPT|khu_an_doan_chan", "VTPT từ phương trình khuyết ẩn hoặc đoạn chắn", 3, "14.1|VTPT|khuyet_z__multiple_choice_NB", "VTPT của mặt phẳng khuyết ẩn z", 4)
        if qid in {125110607, 125110610, 125110620}:
            return ("js/nhch-dang-13-1-data.js", "14.1|VTPT|khu_an_doan_chan", "VTPT từ phương trình khuyết ẩn hoặc đoạn chắn", 3, "14.1|VTPT|doan_chan_chuan__multiple_choice_NB", "VTPT từ phương trình đoạn chắn chuẩn", 5)
        if qid == 1251106:
            return ("js/nhch-dang-13-1-data.js", "14.1|VTPT|khu_an_doan_chan", "VTPT từ phương trình khuyết ẩn hoặc đoạn chắn", 3, "14.1|VTPT|pttq_he_so_phan_so__multiple_choice_NB", "VTPT từ phương trình có hệ số phân số", 6)

        mptd_map = {
            1251108: ("14.1|MPTD|nhan_dien_pttq__multiple_choice_NB", "Nhận diện phương trình tổng quát mặt phẳng", 1),
            125110803: ("14.1|MPTD|pt_oxy__multiple_choice_NB", "Phương trình mặt phẳng tọa độ (Oxy)", 2),
            125110801: ("14.1|MPTD|pt_oxz__multiple_choice_NB", "Phương trình mặt phẳng tọa độ (Oxz)", 3),
            125110802: ("14.1|MPTD|pt_oyz__multiple_choice_NB", "Phương trình mặt phẳng tọa độ (Oyz)", 4),
            125110804: ("14.1|MPTD|vtpt_oxz__multiple_choice_NB", "VTPT của mặt phẳng tọa độ (Oxz)", 5),
            125110805: ("14.1|MPTD|vtpt_oyz__multiple_choice_NB", "VTPT của mặt phẳng tọa độ (Oyz)", 6),
            125110806: ("14.1|MPTD|diem_thuoc_oxy__multiple_choice_NB", "Điểm thuộc mặt phẳng tọa độ (Oxy)", 7),
            125150104: ("14.1|MPTD|giao_truc_ox__multiple_choice_NB", "Giao điểm của mặt phẳng với trục Ox", 8),
        }
        if qid in mptd_map:
            fk, ft, fo = mptd_map[qid]
            return ("js/nhch-dang-13-1-data.js", "14.1|MPTD|mat_phang_toa_do", "Phương trình & VTPT các mặt phẳng tọa độ", 4, fk, ft, fo)

        if qid in {125110203, 125110204, 125110205, 125110206, 125110208, 125110209, 125110210, 125110214}:
            return ("js/nhch-dang-13-1-data.js", "14.1|DIEM|thuoc_mat_phang", "Kiểm tra điểm thuộc, không thuộc & tập hợp điểm mặt phẳng", 5, "14.1|DIEM|thuoc_pttq__multiple_choice_NB", "Tìm điểm thuộc mặt phẳng (PTTQ)", 1)
        if qid == 125110201:
            return ("js/nhch-dang-13-1-data.js", "14.1|DIEM|thuoc_mat_phang", "Kiểm tra điểm thuộc, không thuộc & tập hợp điểm mặt phẳng", 5, "14.1|DIEM|thuoc_chua_khai_trien__multiple_choice_NB", "Tìm điểm thuộc mặt phẳng (dạng chưa khai triển)", 2)
        if qid in {1251102, 125110202, 125110207, 125110215}:
            return ("js/nhch-dang-13-1-data.js", "14.1|DIEM|thuoc_mat_phang", "Kiểm tra điểm thuộc, không thuộc & tập hợp điểm mặt phẳng", 5, "14.1|DIEM|khong_thuoc_pttq__multiple_choice_NB", "Tìm điểm KHÔNG thuộc mặt phẳng (PTTQ)", 3)
        if qid == 125110212:
            return ("js/nhch-dang-13-1-data.js", "14.1|DIEM|thuoc_mat_phang", "Kiểm tra điểm thuộc, không thuộc & tập hợp điểm mặt phẳng", 5, "14.1|DIEM|khong_thuoc_doan_chan__multiple_choice_NB", "Điểm KHÔNG thuộc mặt phẳng đoạn chắn", 4)
        if qid == 125110211:
            return ("js/nhch-dang-13-1-data.js", "14.1|DIEM|thuoc_mat_phang", "Kiểm tra điểm thuộc, không thuộc & tập hợp điểm mặt phẳng", 5, "14.1|DIEM|cho_diem_tim_mp__multiple_choice_NB", "Cho điểm M, tìm mặt phẳng chứa M", 5)
        if qid == 125110213:
            return ("js/nhch-dang-13-1-data.js", "14.1|DIEM|thuoc_mat_phang", "Kiểm tra điểm thuộc, không thuộc & tập hợp điểm mặt phẳng", 5, "14.1|DIEM|qua_goc_O__multiple_choice_NB", "Nhận diện mặt phẳng đi qua gốc tọa độ O", 6)
        if qid == 1251109:
            return ("js/nhch-dang-13-1-data.js", "14.1|DIEM|thuoc_mat_phang", "Kiểm tra điểm thuộc, không thuộc & tập hợp điểm mặt phẳng", 5, "14.1|DIEM|tap_hop_diem_mp__multiple_choice_TH", "Nhận diện tập hợp điểm tạo thành mặt phẳng", 7)

        vtcp_map = {
            1251105: ("14.1|VTCP|hinh_lap_phuong_abcd__multiple_choice_NB", "VTPT mặt đáy (ABCD) hình lập phương", 1),
            125110501: ("14.1|VTCP|hinh_lap_phuong_adda__multiple_choice_NB", "VTPT mặt bên (ADD'A') hình lập phương", 2),
            125110402: ("14.1|VTCP|tu_cap_vtcp__multiple_choice_TH", "Tìm VTPT từ cặp VTCP cho trước", 3),
            1251104: ("14.1|VTCP|tu_3_diem_oab__multiple_choice_TH", "Tìm VTPT của mặt phẳng (OAB) qua gốc O", 4),
            125110401: ("14.1|VTCP|tu_3_diem_abc__multiple_choice_TH", "Tìm VTPT của mặt phẳng qua 3 điểm A, B, C", 5),
            125110403: ("14.1|VTCP|moment_luc_thuc_te__multiple_choice_TH", "Ứng dụng tích có hướng: Moment lực trong không gian", 6),
        }
        if qid in vtcp_map:
            fk, ft, fo = vtcp_map[qid]
            return ("js/nhch-dang-13-1-data.js", "14.1|VTCP|cap_vtcp_hinh_hoc", "VTPT từ hình học không gian, cặp VTCP và 3 điểm", 6, fk, ft, fo)

        if qid == 1251107:
            return ("js/nhch-dang-13-1-data.js", "14.1|TS|tham_so_diem_thuoc", "Liên hệ tham số khi điểm thuộc mặt phẳng", 7, "14.1|TS|tham_so_diem_thuoc_tn__multiple_choice_TH", "Liên hệ tham số khi điểm thuộc mặt phẳng (TN)", 1)
        if qid == 1251110:
            return ("js/nhch-dang-13-1-data.js", "14.1|TS|tham_so_diem_thuoc", "Liên hệ tham số khi điểm thuộc mặt phẳng", 7, "14.1|TS|tham_so_diem_thuoc_tln__short_answer_TH", "Tính biểu thức tham số điểm thuộc mặt phẳng (TLN)", 2)

        if qid == 1251111:
            return ("js/nhch-dang-13-1-data.js", "14.1|DS|dung_sai_vtpt_diem", "Đúng/Sai tổng hợp: VTPT, cặp VTCP và điểm thuộc", 8, "14.1|DS|dung_sai_vtpt_khuyet_y__true_false_TH", "Đúng/Sai: VTPT & điểm thuộc mặt phẳng khuyết y", 1)
        if qid == 125111101:
            return ("js/nhch-dang-13-1-data.js", "14.1|DS|dung_sai_vtpt_diem", "Đúng/Sai tổng hợp: VTPT, cặp VTCP và điểm thuộc", 8, "14.1|DS|dung_sai_3_diem_vtpt__true_false_TH", "Đúng/Sai: Cặp VTCP & VTPT mặt phẳng (ABC)", 2)

    # --- 14.2 (13-2) ---
    if q["material_id"] == 12512:
        if qid == 125120107:
            return ("js/nhch-dang-13-2-data.js", "14.2|VTPT|qua_diem_biet_vtpt", "Viết PTMP đi qua 1 điểm biết vectơ pháp tuyến", 1, "14.2|VTPT|cong_thuc_tong_quat__multiple_choice_NB", "Công thức tổng quát PTMP qua điểm và VTPT", 1)
        if qid == 1251201:
            return ("js/nhch-dang-13-2-data.js", "14.2|VTPT|qua_diem_biet_vtpt", "Viết PTMP đi qua 1 điểm biết vectơ pháp tuyến", 1, "14.2|VTPT|chua_khai_trien__multiple_choice_NB", "Viết PTMP dạng chưa khai triển", 2)
        if qid in {125120108, 125120119}:
            return ("js/nhch-dang-13-2-data.js", "14.2|VTPT|qua_diem_biet_vtpt", "Viết PTMP đi qua 1 điểm biết vectơ pháp tuyến", 1, "14.2|VTPT|vtpt_khuyet_y__multiple_choice_NB", "Viết PTMP qua 1 điểm biết VTPT khuyết y", 4)
        if qid == 125120121:
            return ("js/nhch-dang-13-2-data.js", "14.2|VTPT|qua_diem_biet_vtpt", "Viết PTMP đi qua 1 điểm biết vectơ pháp tuyến", 1, "14.2|VTPT|rut_gon_vtpt__multiple_choice_NB", "Viết PTMP qua 1 điểm và rút gọn VTPT", 5)
        if str(qid).startswith("1251201"):
            return ("js/nhch-dang-13-2-data.js", "14.2|VTPT|qua_diem_biet_vtpt", "Viết PTMP đi qua 1 điểm biết vectơ pháp tuyến", 1, "14.2|VTPT|da_khai_trien__multiple_choice_NB", "Viết PTMP qua 1 điểm biết VTPT (khai triển)", 3)

        if qid in {125120203, 125120204}:
            return ("js/nhch-dang-13-2-data.js", "14.2|O|qua_goc_toa_do", "Viết PTMP đi qua gốc tọa độ O(0; 0; 0)", 2, "14.2|O|qua_O_du_3_an__multiple_choice_NB", "Viết PTMP qua gốc O (VTPT đủ 3 ẩn)", 1)
        if qid == 125120201:
            return ("js/nhch-dang-13-2-data.js", "14.2|O|qua_goc_toa_do", "Viết PTMP đi qua gốc tọa độ O(0; 0; 0)", 2, "14.2|O|qua_O_khuyet_x__multiple_choice_NB", "Viết PTMP qua gốc O (VTPT khuyết x)", 2)
        if qid == 1251202:
            return ("js/nhch-dang-13-2-data.js", "14.2|O|qua_goc_toa_do", "Viết PTMP đi qua gốc tọa độ O(0; 0; 0)", 2, "14.2|O|qua_O_khuyet_y__multiple_choice_NB", "Viết PTMP qua gốc O (VTPT khuyết y)", 3)
        if qid == 125120202:
            return ("js/nhch-dang-13-2-data.js", "14.2|O|qua_goc_toa_do", "Viết PTMP đi qua gốc tọa độ O(0; 0; 0)", 2, "14.2|O|qua_O_khuyet_z__multiple_choice_NB", "Viết PTMP qua gốc O (VTPT khuyết z)", 4)

        truc_map = {
            125120401: ("14.2|TRUC|vuong_goc_ox__multiple_choice_NB", "PTMP qua 1 điểm và vuông góc trục Ox", 1),
            1251204: ("14.2|TRUC|vuong_goc_oz__multiple_choice_NB", "PTMP qua 1 điểm và vuông góc trục Oz", 2),
            1251207: ("14.2|TRUC|nhan_dien_chua_ox__multiple_choice_TH", "Nhận diện mặt phẳng chứa trục Ox", 3),
            1251208: ("14.2|TRUC|dieu_kien_chua_oz__multiple_choice_TH", "Điều kiện mặt phẳng chứa trục Oz", 4),
            1251205: ("14.2|TRUC|viet_pt_chua_oz__multiple_choice_TH", "Viết PTMP chứa trục Oz qua 1 điểm", 5),
            125120601: ("14.2|TRUC|nhan_dien_song_song_oz__multiple_choice_TH", "Nhận diện mặt phẳng song song trục Oz", 6),
            1251206: ("14.2|TRUC|viet_pt_song_song_truc__multiple_choice_TH", "Viết PTMP qua 2 điểm và song song trục tọa độ", 7),
        }
        if qid in truc_map:
            fk, ft, fo = truc_map[qid]
            return ("js/nhch-dang-13-2-data.js", "14.2|TRUC|vuong_goc_chua_song_song_truc", "PTMP vuông góc, chứa hoặc song song trục tọa độ", 3, fk, ft, fo)

        if qid in {125120304, 125120305}:
            return ("js/nhch-dang-13-2-data.js", "14.2|DOAN|vuong_goc_doan_thang", "PTMP qua 1 điểm và vuông góc đoạn AB, BC", 4, "14.2|DOAN|qua_A_vuong_goc_BC__multiple_choice_TH", "PTMP qua A và vuông góc đường thẳng BC", 2)
        if qid == 1251211:
            return ("js/nhch-dang-13-2-data.js", "14.2|DOAN|vuong_goc_doan_thang", "PTMP qua 1 điểm và vuông góc đoạn AB, BC", 4, "14.2|DOAN|vuong_goc_doan_thang_tln__short_answer_TH", "PTMP qua A và vuông góc đường thẳng BC (TLN)", 3)
        if str(qid).startswith("1251203"):
            return ("js/nhch-dang-13-2-data.js", "14.2|DOAN|vuong_goc_doan_thang", "PTMP qua 1 điểm và vuông góc đoạn AB, BC", 4, "14.2|DOAN|qua_A_vuong_goc_AB__multiple_choice_TH", "PTMP qua A và vuông góc đoạn thẳng AB", 1)

        if qid in {1251209, 125120901}:
            return ("js/nhch-dang-13-2-data.js", "14.2|CAPVTCP|chua_ab_song_song_cd", "Viết PTMP chứa AB và song song CD", 5, "14.2|CAPVTCP|chua_ab_song_song_cd__multiple_choice_TH", "Viết PTMP chứa AB và song song CD", 1)
        if qid == 1251210:
            return ("js/nhch-dang-13-2-data.js", "14.2|DS|dung_sai_ptmp_co_ban", "Đúng/Sai tổng hợp: Lập PTMP và điều kiện vuông góc", 6, "14.2|DS|dung_sai_ptmp_co_ban__true_false_VD", "Đúng/Sai tổng hợp: Lập PTMP và điều kiện vuông góc", 1)

    # --- 14.3 (13-3) ---
    if q["material_id"] == 12513:
        if qid in {125130205, 125130206}:
            return ("js/nhch-dang-13-3-data.js", "14.3|DOANCHAN|phuong_trinh_doan_chan", "Viết phương trình mặt phẳng theo đoạn chắn", 1, "14.3|DOANCHAN|vtpt_tu_doan_chan__multiple_choice_NB", "Tìm VTPT của mặt phẳng qua 3 điểm trên trục", 3)
        if qid in {125130202, 125130203}:
            return ("js/nhch-dang-13-3-data.js", "14.3|DOANCHAN|phuong_trinh_doan_chan", "Viết phương trình mặt phẳng theo đoạn chắn", 1, "14.3|DOANCHAN|doan_chan_ve_pttq__multiple_choice_NB", "PTMP qua 3 điểm trên trục đưa về PTTQ", 2)
        if qid == 125130212:
            return ("js/nhch-dang-13-3-data.js", "14.3|DOANCHAN|phuong_trinh_doan_chan", "Viết phương trình mặt phẳng theo đoạn chắn", 1, "14.3|DOANCHAN|dieu_kien_cat_3_truc__multiple_choice_NB", "Điều kiện mặt phẳng cắt cả ba trục tọa độ", 4)
        if str(qid).startswith("1251302"):
            return ("js/nhch-dang-13-3-data.js", "14.3|DOANCHAN|phuong_trinh_doan_chan", "Viết phương trình mặt phẳng theo đoạn chắn", 1, "14.3|DOANCHAN|dang_doan_chan__multiple_choice_NB", "Viết PTMP theo phương trình đoạn chắn", 1)
        if qid in {1251303, 125130301}:
            return ("js/nhch-dang-13-3-data.js", "14.3|HINHCHIEU|hinh_chieu_3_truc", "PTMP qua hình chiếu vuông góc lên 3 trục tọa độ", 2, "14.3|HINHCHIEU|hinh_chieu_3_truc__multiple_choice_NB", "PTMP qua hình chiếu vuông góc của 1 điểm lên 3 trục", 1)
        if qid == 1251304:
            return ("js/nhch-dang-13-3-data.js", "14.3|HINHCHIEU|hinh_chieu_3_truc", "PTMP qua hình chiếu vuông góc lên 3 trục tọa độ", 2, "14.3|HINHCHIEU|hinh_chieu_3_truc__multiple_choice_TH", "PTMP qua hình chiếu 3 điểm lên 3 trục tọa độ", 2)
        if qid in {1251305, 125130501, 125130503}:
            return ("js/nhch-dang-13-3-data.js", "14.3|3DIEM|qua_3_diem", "Viết PTMP đi qua 3 điểm không thẳng hàng", 3, "14.3|3DIEM|qua_3_diem_pttq__multiple_choice_TH", "Viết PTTQ mặt phẳng đi qua 3 điểm", 1)
        if qid == 125130502:
            return ("js/nhch-dang-13-3-data.js", "14.3|3DIEM|qua_3_diem", "Viết PTMP đi qua 3 điểm không thẳng hàng", 3, "14.3|3DIEM|qua_3_diem_tim_he_so__multiple_choice_TH", "PTMP qua 3 điểm quy về tham số a, d", 2)
        if qid == 1251301:
            return ("js/nhch-dang-13-3-data.js", "14.3|TRUNGTRUC|mat_phang_trung_truc", "Viết phương trình mặt phẳng trung trực đoạn thẳng", 4, "14.3|TRUNGTRUC|trung_truc_tim_he_so__multiple_choice_TH", "Mặt phẳng trung trực quy về tổng hệ số", 2)
        if qid in {125130101, 125130102}:
            return ("js/nhch-dang-13-3-data.js", "14.3|TRUNGTRUC|mat_phang_trung_truc", "Viết phương trình mặt phẳng trung trực đoạn thẳng", 4, "14.3|TRUNGTRUC|trung_truc_pttq__multiple_choice_TH", "Viết PTTQ mặt phẳng trung trực đoạn thẳng", 1)
        if qid == 1251308:
            return ("js/nhch-dang-13-3-data.js", "14.3|BAITOAN|trong_tam_the_tich_tia_tn", "Đoạn chắn gắn trọng tâm tam giác, tứ diện (TN)", 5, "14.3|BAITOAN|trong_tam_tam_giac_abc__multiple_choice_TH", "PTMP đoạn chắn qua trọng tâm tam giác ABC", 1)
        if qid == 125130801:
            return ("js/nhch-dang-13-3-data.js", "14.3|BAITOAN|trong_tam_the_tich_tia_tn", "Đoạn chắn gắn trọng tâm tam giác, tứ diện (TN)", 5, "14.3|BAITOAN|trong_tam_tu_dien_oabc__multiple_choice_TH", "PTMP đoạn chắn qua trọng tâm tứ diện OABC", 2)
        if qid == 1251309:
            return ("js/nhch-dang-13-3-data.js", "14.3|DS|dung_sai_qua_3_diem_trung_truc", "Đúng/Sai tổng hợp: Qua 3 điểm và mặt phẳng trung trực", 6, "14.3|DS|dung_sai_trung_truc__true_false_TH", "Đúng/Sai: Mặt phẳng trung trực đoạn AB", 1)
        if qid == 125130901:
            return ("js/nhch-dang-13-3-data.js", "14.3|DS|dung_sai_qua_3_diem_trung_truc", "Đúng/Sai tổng hợp: Qua 3 điểm và mặt phẳng trung trực", 6, "14.3|DS|dung_sai_qua_3_diem__true_false_TH", "Đúng/Sai: Mặt phẳng đi qua 3 điểm A, B, C", 2)
        tln_143 = {
            1251306: ("14.3|BAITOAN|doan_chan_ti_le_tia__short_answer_VD", "Đoạn chắn qua M thỏa tỉ lệ trên các tia (TLN)", 1),
            125130601: ("14.3|BAITOAN|doan_chan_the_tich_chop__short_answer_VD", "Đoạn chắn gắn thể tích khối chóp (TLN)", 2),
            1251307: ("14.3|BAITOAN|dem_mp_cat_3_truc_1__short_answer_VDC", "Đếm số mặt phẳng qua M(1;1;2) cắt 3 tia", 3),
            125130701: ("14.3|BAITOAN|dem_mp_cat_3_truc_2__short_answer_VDC", "Đếm số mặt phẳng qua M(3;-4;5) cắt 3 tia", 4),
        }
        if qid in tln_143:
            fk, ft, fo = tln_143[qid]
            return ("js/nhch-dang-13-3-data.js", "14.3|BAITOAN|trong_tam_the_tich_tia_tln", "Đoạn chắn gắn thể tích, tỉ lệ tia hoặc số mặt phẳng", 7, fk, ft, fo)

    # --- 14.4 (13-4) ---
    if q["material_id"] == 12514:
        if qid == 125140308:
            return ("js/nhch-dang-13-4-data.js", "14.4|SS|song_song_mp_cho_truoc", "Viết PTMP đi qua 1 điểm và song song mặt phẳng", 1, "14.4|SS|song_song_mp_khuyet_z__multiple_choice_NB", "PTMP qua 1 điểm và song song mp khuyết z", 2)
        if qid == 125140306:
            return ("js/nhch-dang-13-4-data.js", "14.4|SS|song_song_mp_cho_truoc", "Viết PTMP đi qua 1 điểm và song song mặt phẳng", 1, "14.4|SS|song_song_oxy__multiple_choice_NB", "PTMP qua 1 điểm và song song (Oxy)", 3)
        if qid == 125140312:
            return ("js/nhch-dang-13-4-data.js", "14.4|SS|song_song_mp_cho_truoc", "Viết PTMP đi qua 1 điểm và song song mặt phẳng", 1, "14.4|SS|song_song_oyz__multiple_choice_NB", "PTMP qua 1 điểm và song song (Oyz)", 4)
        if qid == 1251405:
            return ("js/nhch-dang-13-4-data.js", "14.4|SS|song_song_mp_cho_truoc", "Viết PTMP đi qua 1 điểm và song song mặt phẳng", 1, "14.4|SS|song_song_mp_tln__short_answer_TH", "Viết PTMP song song mặt phẳng cho trước (TLN)", 5)
        if str(qid).startswith("1251403"):
            return ("js/nhch-dang-13-4-data.js", "14.4|SS|song_song_mp_cho_truoc", "Viết PTMP đi qua 1 điểm và song song mặt phẳng", 1, "14.4|SS|song_song_mp_tong_quat__multiple_choice_NB", "PTMP qua 1 điểm và song song mp tổng quát", 1)

        if qid in {1251401, 125140102}:
            return ("js/nhch-dang-13-4-data.js", "14.4|VG|vuong_goc_hai_mp_tn", "Viết PTMP đi qua 1 điểm và vuông góc 2 mặt phẳng", 2, "14.4|VG|qua_A_vuong_goc_2mp__multiple_choice_TH", "PTMP qua A và vuông góc 2 mặt phẳng", 1)
        if qid == 125140101:
            return ("js/nhch-dang-13-4-data.js", "14.4|VG|vuong_goc_hai_mp_tn", "Viết PTMP đi qua 1 điểm và vuông góc 2 mặt phẳng", 2, "14.4|VG|chua_ox_vuong_goc_mp__multiple_choice_TH", "PTMP chứa trục Ox và vuông góc mặt phẳng", 2)
        if qid == 125140103:
            return ("js/nhch-dang-13-4-data.js", "14.4|VG|vuong_goc_hai_mp_tn", "Viết PTMP đi qua 1 điểm và vuông góc 2 mặt phẳng", 2, "14.4|VG|qua_O_vuong_goc_2mp__multiple_choice_TH", "PTMP qua gốc O và vuông góc 2 mặt phẳng", 3)

        if qid == 1251402:
            return ("js/nhch-dang-13-4-data.js", "14.4|VG|qua_2_diem_vuong_goc_mp", "Viết PTMP qua 2 điểm và vuông góc mặt phẳng", 3, "14.4|VG|qua_2_diem_vuong_goc_vtpt__multiple_choice_TH", "Tìm VTPT của mp qua 2 điểm và vuông góc mp", 1)
        if qid in {125140201, 125140202}:
            return ("js/nhch-dang-13-4-data.js", "14.4|VG|qua_2_diem_vuong_goc_mp", "Viết PTMP qua 2 điểm và vuông góc mặt phẳng", 3, "14.4|VG|qua_2_diem_vuong_goc_pttq__multiple_choice_TH", "Viết PTMP qua 2 điểm và vuông góc mp", 2)
        if qid in {1251406, 125140601}:
            return ("js/nhch-dang-13-4-data.js", "14.4|VG|qua_2_diem_vuong_goc_mp", "Viết PTMP qua 2 điểm và vuông góc mặt phẳng", 3, "14.4|VG|qua_2_diem_vuong_goc_mp_tln__short_answer_TH", "Viết PTMP qua 2 điểm và vuông góc mặt phẳng (TLN)", 3)

        if qid == 1251404:
            return ("js/nhch-dang-13-4-data.js", "14.4|SS|doi_xung_qua_diem", "Viết PTMP đối xứng với mặt phẳng qua điểm I", 4, "14.4|SS|doi_xung_qua_diem__multiple_choice_TH", "Viết PTMP đối xứng với mặt phẳng qua điểm I", 1)
        if qid == 1251407:
            return ("js/nhch-dang-13-4-data.js", "14.4|DS|dung_sai_song_song_vuong_goc", "Đúng/Sai tổng hợp: Mặt phẳng song song và vuông góc", 5, "14.4|DS|dung_sai_ss_vg__q01", "Đúng/Sai: Song song và vuông góc mặt phẳng", 1)
        if qid == 1251408:
            return ("js/nhch-dang-13-4-data.js", "14.4|DS|dung_sai_song_song_vuong_goc", "Đúng/Sai tổng hợp: Mặt phẳng song song và vuông góc", 5, "14.4|DS|dung_sai_ss_vg__q02", "Đúng/Sai: Vuông góc 2 mặt phẳng", 2)

    # --- 14.5 (13-5) ---
    if q["material_id"] == 12515:
        if qid in {1251501, 125150101, 125150102}:
            return ("js/nhch-dang-13-5-data.js", "14.5|VTTD|xet_vi_tri_tuong_doi", "Nhận dạng hai mặt phẳng song song, cắt, vuông góc", 1, "14.5|VTTD|nhan_dien_song_song__multiple_choice_NB", "Nhận diện hai mặt phẳng song song", 1)
        if qid == 1251507:
            return ("js/nhch-dang-13-5-data.js", "14.5|VTTD|xet_vi_tri_tuong_doi", "Nhận dạng hai mặt phẳng song song, cắt, vuông góc", 1, "14.5|VTTD|nhan_dien_trung_nhau__multiple_choice_NB", "Nhận diện hai mặt phẳng trùng nhau", 2)
        if qid == 125150103:
            return ("js/nhch-dang-13-5-data.js", "14.5|VTTD|xet_vi_tri_tuong_doi", "Nhận dạng hai mặt phẳng song song, cắt, vuông góc", 1, "14.5|VTTD|nhan_dien_vuong_goc__multiple_choice_NB", "Nhận diện hai mặt phẳng vuông góc", 3)
        if qid == 125150105:
            return ("js/nhch-dang-13-5-data.js", "14.5|VTTD|xet_vi_tri_tuong_doi", "Nhận dạng hai mặt phẳng song song, cắt, vuông góc", 1, "14.5|VTTD|xet_3_mp_menh_de_sai__multiple_choice_NB", "Xét quan hệ song song/vuông góc giữa 3 mp", 4)

        ts_145 = {
            1251502: ("14.5|VTTD|tham_so_vuong_goc__multiple_choice_TH", "Tìm tham số để hai mặt phẳng vuông góc", 1),
            1251508: ("14.5|VTTD|tham_so_trung_nhau__multiple_choice_TH", "Tìm tham số để hai mặt phẳng trùng nhau", 2),
            1251504: ("14.5|VTTD|tham_so_song_song_1_an__multiple_choice_TH", "Tìm tham số để hai mặt phẳng song song", 3),
            1251503: ("14.5|VTTD|dem_m_song_song__multiple_choice_TH", "Đếm số giá trị m để 2 mặt phẳng song song", 4),
            125150301: ("14.5|VTTD|tim_2_tham_so_song_song__multiple_choice_TH", "Tìm 2 tham số a, b để 2 mặt phẳng song song", 5),
            1251506: ("14.5|VTTD|tham_so_song_song_tln__short_answer_TH", "Tìm tham số để hai mặt phẳng song song (TLN)", 6),
        }
        if qid in ts_145:
            fk, ft, fo = ts_145[qid]
            return ("js/nhch-dang-13-5-data.js", "14.5|VTTD|tham_so_song_song_vuong_goc", "Tìm tham số để hai mặt phẳng song song, trùng, vuông góc", 2, fk, ft, fo)

        if qid == 1251505:
            return ("js/nhch-dang-13-5-data.js", "14.5|DS|dung_sai_vttd_hai_mp", "Đúng/Sai tổng hợp: Vị trí tương đối hai mặt phẳng", 3, "14.5|DS|dung_sai_vttd_hai_mp__true_false_TH", "Đúng/Sai tổng hợp: Vị trí tương đối hai mặt phẳng", 1)

    # --- 14.6 (13-6) ---
    if q["material_id"] == 12516:
        kc_cl1 = {
            125160209: ("14.6|KC|cong_thuc_tong_quat__multiple_choice_NB", "Công thức khoảng cách từ điểm đến mặt phẳng", 1),
            125160210: ("14.6|KC|den_oxy__multiple_choice_NB", "Khoảng cách từ điểm đến mặt phẳng (Oxy)", 2),
            125160211: ("14.6|KC|den_oxz__multiple_choice_NB", "Khoảng cách từ điểm đến mặt phẳng (Oxz)", 3),
            125160201: ("14.6|KC|den_doan_chan__multiple_choice_NB", "Khoảng cách từ điểm đến mặt phẳng đoạn chắn", 5),
            125160203: ("14.6|KC|do_dai_hinh_chieu_ah__multiple_choice_NB", "Độ dài đoạn vuông góc từ điểm đến hình chiếu H", 6),
            125160204: ("14.6|KC|diem_den_mp_qua_O__multiple_choice_TH", "Khoảng cách đến mặt phẳng qua O biết VTPT", 7),
        }
        if qid in kc_cl1:
            fk, ft, fo = kc_cl1[qid]
            return ("js/nhch-dang-13-6-data.js", "14.6|KC|diem_den_mp_tong_quat_tn", "Tính khoảng cách từ điểm đến mặt phẳng (TN)", 1, fk, ft, fo)
        if str(qid).startswith("1251602"):
            return ("js/nhch-dang-13-6-data.js", "14.6|KC|diem_den_mp_tong_quat_tn", "Tính khoảng cách từ điểm đến mặt phẳng (TN)", 1, "14.6|KC|diem_den_pttq__multiple_choice_NB", "Tính khoảng cách từ điểm đến mp (PTTQ)", 4)

        if qid == 125160301:
            return ("js/nhch-dang-13-6-data.js", "14.6|KC|hai_mp_song_song_tn", "Khoảng cách giữa hai mặt phẳng song song", 2, "14.6|KC|hai_mp_ss_cung_he_so__multiple_choice_TH", "Khoảng cách 2 mp song song cùng hệ số", 1)
        if qid == 1251603:
            return ("js/nhch-dang-13-6-data.js", "14.6|KC|hai_mp_song_song_tn", "Khoảng cách giữa hai mặt phẳng song song", 2, "14.6|KC|hai_mp_ss_he_so_ti_le__multiple_choice_TH", "Khoảng cách 2 mp song song hệ số tỉ lệ", 2)

        if qid == 1251601:
            return ("js/nhch-dang-13-6-data.js", "14.6|KC|diem_den_mp_abc", "Khoảng cách từ điểm đến mặt phẳng (ABC)", 3, "14.6|KC|diem_den_mp_abc_tn__multiple_choice_TH", "Khoảng cách từ gốc O đến mặt phẳng (ABC) (TN)", 1)
        if qid in {1251609, 125160901}:
            return ("js/nhch-dang-13-6-data.js", "14.6|KC|diem_den_mp_abc", "Khoảng cách từ điểm đến mặt phẳng (ABC)", 3, "14.6|KC|diem_den_mp_abc_tln__short_answer_TH", "Khoảng cách từ điểm đến mặt phẳng (ABC) (TLN)", 2)

        if qid == 1251610:
            return ("js/nhch-dang-13-6-data.js", "14.6|KC|tham_so_khoang_cach_tn", "Tìm tham số m thỏa mãn điều kiện khoảng cách", 4, "14.6|KC|tham_so_khoang_cach_tn__multiple_choice_TH", "Tìm tham số m thỏa mãn điều kiện khoảng cách", 1)

        ss_kc = {
            1251611: ("14.6|KC|song_song_cach_diem_k__multiple_choice_TH", "PTMP song song mp (Q) và cách điểm M khoảng k", 1),
            125161101: ("14.6|KC|song_song_cach_deu_D_va_ABC__multiple_choice_TH", "PTMP song song (ABC) và cách đều D và (ABC)", 2),
            125161102: ("14.6|KC|song_song_cach_mp_k__multiple_choice_TH", "PTMP song song và cách mặt phẳng cho trước k", 3),
            1251614: ("14.6|KC|song_song_cach_diem_k_tln__short_answer_TH", "PTMP song song và cách điểm khoảng k (TLN)", 4),
            1251615: ("14.6|KC|song_song_cach_diem_k_tln__short_answer_VD", "PTMP song song và cách điểm khoảng k (TLN VD)", 5),
        }
        if qid in ss_kc:
            fk, ft, fo = ss_kc[qid]
            return ("js/nhch-dang-13-6-data.js", "14.6|KC|song_song_cach_khoang_cho_truoc", "Tìm mặt phẳng song song và cách điểm/mp khoảng k", 5, fk, ft, fo)

        if qid == 1251612:
            return ("js/nhch-dang-13-6-data.js", "14.6|DS|dung_sai_khoang_cach_mp", "Đúng/Sai tổng hợp: Khoảng cách điểm và hai mp song song", 6, "14.6|DS|dung_sai_khoang_cach_mp__q01", "Đúng/Sai: Khoảng cách điểm M và 2 mp song song", 1)
        if qid == 1251613:
            return ("js/nhch-dang-13-6-data.js", "14.6|DS|dung_sai_khoang_cach_mp", "Đúng/Sai tổng hợp: Khoảng cách điểm và hai mp song song", 6, "14.6|DS|dung_sai_khoang_cach_mp__q02", "Đúng/Sai: Tham số m và khoảng cách 2 mp song song", 2)

        hinh_146 = {
            1251606: ("14.6|HINH|kc_chop_chu_nhat__sh_TH", "Khoảng cách trong hình chóp đáy hình chữ nhật", 1),
            1251604: ("14.6|HINH|kc_lang_tru_tam_giac_1__sh_VD", "Khoảng cách trong lăng trụ tam giác đều (cạnh 12)", 2),
            1251605: ("14.6|HINH|kc_lang_tru_tam_giac_2__sh_VD", "Khoảng cách trong lăng trụ tam giác đều (cạnh 2)", 3),
            1251607: ("14.6|HINH|kc_chop_thang_vuong_1__sh_VD", "Khoảng cách trong hình chóp đáy thang vuông (SBD)", 4),
            1251608: ("14.6|HINH|kc_chop_thang_vuong_2__sh_VD", "Khoảng cách trong hình chóp đáy thang vuông (SAD)", 5),
        }
        if qid in hinh_146:
            fk, ft, fo = hinh_146[qid]
            return ("js/nhch-dang-13-6-data.js", "14.6|HINH|khoang_cach_chop_lang_tru_oxyz", "Khoảng cách trong hình chóp, lăng trụ gắn hệ Oxyz", 7, fk, ft, fo)

    # --- 14.7 (13-7) ---
    if q["material_id"] == 12517:
        if q.get("question_type") == "short_answer":
            ft = clean_title_from_q(q["question_text"], "Bài toán thực tế Oxyz")
            return ("js/nhch-dang-13-7-data.js", "14.7|THUCTE|ung_dung_thuc_te_oxyz", "Bài toán thực tế mô hình hóa bằng hệ trục Oxyz", 1, q.get("family_key") or f"14.7|THUCTE|{qid}", ft, qid % 100)
        if qid in {1251710, 1251711, 1251713, 1251723, 1251726, 1251727, 1251729}:
            ft = clean_title_from_q(q["question_text"], "Đúng/Sai mặt phẳng cho trước")
            return ("js/nhch-dang-13-7-data.js", "14.7|DS|dung_sai_mp_cho_truoc", "Đúng/Sai tổng hợp: Từ 1 hoặc 2 mặt phẳng cho trước", 2, f"14.7|DS|mp_cho_truoc_{qid}", ft, qid % 100)
        if qid in {1251712, 1251714, 1251716, 1251718, 1251719, 1251720, 1251721, 1251722, 1251724, 1251725, 1251731, 1251732}:
            ft = clean_title_from_q(q["question_text"], "Đúng/Sai lập PTMP từ tọa độ điểm")
            return ("js/nhch-dang-13-7-data.js", "14.7|DS|dung_sai_lap_ptmp_tu_diem", "Đúng/Sai tổng hợp: Lập PTMP từ tọa độ các điểm", 3, f"14.7|DS|lap_ptmp_{qid}", ft, qid % 100)
        if qid in {1251715, 1251717, 1251728, 1251730}:
            ft = clean_title_from_q(q["question_text"], "Đúng/Sai đoạn chắn & tham số")
            return ("js/nhch-dang-13-7-data.js", "14.7|DS|dung_sai_doan_chan_tham_so", "Đúng/Sai tổng hợp: Mặt phẳng đoạn chắn & tham số", 4, f"14.7|DS|doan_chan_{qid}", ft, qid % 100)
        if qid in {1251733, 1251734, 1251735, 1251736, 1251737, 1251738}:
            ft = clean_title_from_q(q["question_text"], "Đúng/Sai hình hộp, hình chóp Oxyz")
            return ("js/nhch-dang-13-7-data.js", "14.7|DS|dung_sai_tong_hop_hinh_khong_gian", "Đúng/Sai tổng hợp: Hình hộp, hình chóp gắn hệ Oxyz", 5, f"14.7|DS|hinh_kg_{qid}", ft, qid % 100)
        if qid in {1251740, 1251741}:
            ft = clean_title_from_q(q["question_text"], "Đúng/Sai mô hình hóa thực tế")
            return ("js/nhch-dang-13-7-data.js", "14.7|DS|dung_sai_thuc_te_oxyz", "Đúng/Sai mô hình hóa thực tế bằng Oxyz", 6, f"14.7|DS|thuc_te_{qid}", ft, qid % 100)

    # --- 14.8 (13-8) ---
    if q["material_id"] == 12518:
        ft = clean_title_from_q(q["question_text"], "Bài toán nâng cao Oxyz")
        if qid in {1251832, 1251833, 1251834}:
            return ("js/nhch-dang-13-8-data.js", "14.8|TICHCH|ung_dung_tich_co_huong_dgnl", "Ứng dụng tích có hướng tính diện tích và thể tích", 1, f"14.8|TICHCH|{qid}", ft, qid % 100)
        if qid in {1251801, 1251802, 1251803, 1251820, 1251822, 1251824, 1251825, 1251828}:
            return ("js/nhch-dang-13-8-data.js", "14.8|DOANCHAN|doan_chan_nang_cao", "Mặt phẳng đoạn chắn nâng cao: trực tâm, tỉ lệ & diện tích", 2, f"14.8|DOANCHAN|{qid}", ft, qid % 100)
        if qid in {1251829, 1251830, 1251807, 1251819, 1251810, 1251816}:
            return ("js/nhch-dang-13-8-data.js", "14.8|TOIUU|cuc_tri_khoang_cach_mp_quay", "Cực trị khoảng cách từ điểm đến mặt phẳng quay", 3, f"14.8|TOIUU|{qid}", ft, qid % 100)
        if qid in {1251831, 1251809, 1251811, 1251815}:
            return ("js/nhch-dang-13-8-data.js", "14.8|TOIUU|cuc_tri_doan_chan", "Cực trị mặt phẳng đoạn chắn", 4, f"14.8|TOIUU|{qid}", ft, qid % 100)
        if qid in {1251805, 1251812, 1251813, 1251814, 1251804}:
            return ("js/nhch-dang-13-8-data.js", "14.8|TOIUU|cuc_tri_diem_thuoc_mp", "Cực trị tổng khoảng cách & tổng bình phương điểm thuộc mp", 5, f"14.8|TOIUU|{qid}", ft, qid % 100)

    raise ValueError(f"Unmapped question ID={qid} mat={q['material_id']}")


def main():
    pool, file_meta = load_all()
    assert len(pool) == 317, f"Expected 317 questions, got {len(pool)}"

    # Keep existing cluster hints by cluster_key (or fallback from any question in same material)
    hints_by_cl = {}
    hints_by_mat = {}
    for q in pool.values():
        if q.get("pedagogical_hints") and len(q["pedagogical_hints"]) >= 2:
            hints_by_cl.setdefault(q.get("cluster_key", ""), q["pedagogical_hints"])
            hints_by_mat.setdefault(q.get("material_id"), q["pedagogical_hints"])

    by_file_fam = defaultdict(lambda: defaultdict(list))
    for q in pool.values():
        fn, ck, ct, co, fk, ft, fo = assign_bai14(q)
        q["cluster_key"] = ck
        q["cluster_title"] = ct
        q["cluster_order"] = co
        q["family_key"] = fk
        q["family_title"] = ft
        q["family_order"] = fo
        if not q.get("pedagogical_hints") or len(q["pedagogical_hints"]) < 2:
            q["pedagogical_hints"] = hints_by_cl.get(ck) or hints_by_mat.get(q["material_id"]) or []
        by_file_fam[fn][(ck, fk)].append(q)

    for fn in FILES:
        masters = []
        variants_map = {}
        for (ck, fk), items in by_file_fam[fn].items():
            items.sort(key=lambda x: x["id"])
            m = items[0]
            m["is_master"] = True
            m["family_id"] = m["id"]
            m["variant_count"] = len(items) - 1
            masters.append(m)
            if len(items) > 1:
                vlist = []
                for v in items[1:]:
                    v["is_master"] = False
                    v["family_id"] = m["id"]
                    v["variant_count"] = 0
                    vlist.append(v)
                variants_map[str(m["id"])] = vlist

        p0, p1, p2 = file_meta[fn]
        new_txt = p0 + json.dumps(masters, ensure_ascii=False, indent=4) + p1 + json.dumps(variants_map, ensure_ascii=False, indent=4) + p2
        open(fn, "w", encoding="utf-8").write(new_txt)
        tot = len(masters) + sum(len(x) for x in variants_map.values())
        print(f"Wrote {fn}: M={len(masters)}, V={tot-len(masters)}, TOT={tot}")


if __name__ == "__main__":
    main()
