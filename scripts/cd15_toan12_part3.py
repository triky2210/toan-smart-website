# -*- coding: utf-8 -*-
"""Part 3 of Bài 15 Toán 12 (Phương trình đường thẳng Oxyz): Bổ sung từ 3 tài liệu mới (45 câu)."""


def get_part3_questions():
    return [
        # ================= DẠNG 15.1 (12521) — +13 TN =================
        # Cluster 1: 15_1_vtcp_pt (existing max_fo=5 -> fo=6..10)
        {
            "id": 1252116, "m": 12521, "cl": "15_1_vtcp_pt", "co": 1, "fm": "15_1_vtcp_k_cung_phuong_doc", "fo": 6,
            "t": "multiple_choice", "d": "NB",
            "q": "Cho đường thẳng $\\Delta$ có một vectơ chỉ phương là $\\overrightarrow{u}=(2;-4;-6)$. Vectơ nào sau đây <strong>không</strong> phải là vectơ chỉ phương của $\\Delta$?",
            "o": [
                "A. $\\overrightarrow{u}_1=(1;-2;-3)$.",
                "B. $\\overrightarrow{u}_2=(-1;2;3)$.",
                "C. $\\overrightarrow{u}_3=(-2;-4;6)$.",
                "D. $\\overrightarrow{u}_4=(-3;6;9)$."
            ],
            "a": 2,
            "e": "<p><strong>Lời giải:</strong></p><p>Ta có $\\dfrac{-2}{2}=-1\\ne\\dfrac{-4}{-4}=1$ nên $\\overrightarrow{u}_3=(-2;-4;6)$ không cùng phương với $\\overrightarrow{u}=(2;-4;-6)$.</p><p>Vậy $\\overrightarrow{u}_3=(-2;-4;6)$ không phải là vectơ chỉ phương của $\\Delta$.</p>",
        },
        {
            "id": 1252117, "m": 12521, "cl": "15_1_vtcp_pt", "co": 1, "fm": "15_1_vtcp_ct_doi_so", "fo": 7,
            "t": "multiple_choice", "d": "NB",
            "q": "Cho đường thẳng $\\Delta$ có phương trình $\\dfrac{x-1}{3}=\\dfrac{y+2}{-2}=\\dfrac{z-1}{4}$. Vectơ nào sau đây là vectơ chỉ phương của $\\Delta$?",
            "o": [
                "A. $\\overrightarrow{u}_1=(-1;2;-1)$.",
                "B. $\\overrightarrow{u}_2=(1;-2;1)$.",
                "C. $\\overrightarrow{u}_3=(-3;2;-4)$.",
                "D. $\\overrightarrow{u}_4=(3;2;4)$."
            ],
            "a": 2,
            "e": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $\\Delta$ có một vectơ chỉ phương là $\\overrightarrow{u}=(3;-2;4)$.</p><p>Suy ra $\\overrightarrow{u}_3=-\\overrightarrow{u}=(-3;2;-4)$ cũng là một vectơ chỉ phương của $\\Delta$.</p>",
        },
        {
            "id": 1252118, "m": 12521, "cl": "15_1_vtcp_pt", "co": 1, "fm": "15_1_vtcp_ts_khuyet_y", "fo": 8,
            "t": "multiple_choice", "d": "NB",
            "q": "Cho đường thẳng $\\Delta$ có phương trình $\\begin{cases} x=3-t \\\\ y=-1 \\\\ z=3t \\end{cases}$ $(t\\in \\mathbb{R})$. Vectơ nào sau đây là vectơ chỉ phương của $\\Delta$?",
            "o": [
                "A. $\\overrightarrow{u}_1=(3;-1;3)$.",
                "B. $\\overrightarrow{u}_2=(3;-1;0)$.",
                "C. $\\overrightarrow{u}_3=(-1;-1;3)$.",
                "D. $\\overrightarrow{u}_4=(-1;0;3)$."
            ],
            "a": 3,
            "e": "<p><strong>Lời giải:</strong></p><p>Từ phương trình tham số của $\\Delta$, đọc các hệ số của tham số $t$ ta được một vectơ chỉ phương là $\\overrightarrow{u}_4=(-1;0;3)$.</p>",
        },
        {
            "id": 1252119, "m": 12521, "cl": "15_1_vtcp_pt", "co": 1, "fm": "15_1_vtcp_ct_am", "fo": 9,
            "t": "multiple_choice", "d": "NB",
            "q": "Trong không gian $Oxyz$, một vectơ chỉ phương của đường thẳng $d:\\dfrac{x+2}{3}=\\dfrac{y+1}{-2}=\\dfrac{z-3}{-1}$ là:",
            "o": [
                "A. $\\overrightarrow{u}_1=(-2;1;-3)$.",
                "B. $\\overrightarrow{u}_2=(-3;2;1)$.",
                "C. $\\overrightarrow{u}_3=(3;-2;1)$.",
                "D. $\\overrightarrow{u}_4=(2;1;3)$."
            ],
            "a": 1,
            "e": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $d$ có một vectơ chỉ phương là $\\overrightarrow{u}=(3;-2;-1)$.</p><p>Do đó $\\overrightarrow{u}_2=-\\overrightarrow{u}=(-3;2;1)$ cũng là một vectơ chỉ phương của $d$.</p>",
        },
        {
            "id": 1252120, "m": 12521, "cl": "15_1_vtcp_pt", "co": 1, "fm": "15_1_vtcp_rut_gon_phan_so", "fo": 10,
            "t": "multiple_choice", "d": "TH",
            "q": "Trong không gian $Oxyz$, tọa độ nào sau đây là tọa độ của một vectơ chỉ phương của đường thẳng $\\Delta:\\begin{cases} x=2+4t \\\\ y=1-6t \\\\ z=9t \\end{cases}$ $(t\\in \\mathbb{R})$?",
            "o": [
                "A. $\\left(\\dfrac{1}{3};-\\dfrac{1}{2};\\dfrac{3}{4}\\right)$.",
                "B. $\\left(\\dfrac{1}{3};\\dfrac{1}{2};\\dfrac{3}{4}\\right)$.",
                "C. $(2;1;0)$.",
                "D. $(4;-6;0)$."
            ],
            "a": 0,
            "e": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $\\Delta$ có một vectơ chỉ phương là $\\overrightarrow{u}=(4;-6;9)$.</p><p>Chia các tọa độ của $\\overrightarrow{u}$ cho $12$, ta được $\\overrightarrow{u}_1=\\dfrac{1}{12}\\overrightarrow{u}=\\left(\\dfrac{1}{3};-\\dfrac{1}{2};\\dfrac{3}{4}\\right)$ cũng là một vectơ chỉ phương của $\\Delta$.</p>",
        },
        # Cluster 2: 15_1_vtcp_hh (existing max_fo=3 -> fo=4..6)
        {
            "id": 1252121, "m": 12521, "cl": "15_1_vtcp_hh", "co": 2, "fm": "15_1_vtcp_vg_oxy", "fo": 4,
            "t": "multiple_choice", "d": "NB",
            "q": "Cho đường thẳng $\\Delta$ vuông góc với mặt phẳng $(Oxy)$. Vectơ nào sau đây là vectơ chỉ phương của $\\Delta$?",
            "o": [
                "A. $\\overrightarrow{i}=(1;0;0)$.",
                "B. $\\overrightarrow{j}=(0;1;0)$.",
                "C. $\\overrightarrow{k}=(0;0;1)$.",
                "D. $\\overrightarrow{u}=(1;1;0)$."
            ],
            "a": 2,
            "e": "<p><strong>Lời giải:</strong></p><p>Mặt phẳng $(Oxy)$ có phương trình $z=0$ nên có một vectơ pháp tuyến là $\\overrightarrow{k}=(0;0;1)$.</p><p>Đường thẳng $\\Delta$ vuông góc với mặt phẳng $(Oxy)$ nên $\\overrightarrow{k}=(0;0;1)$ là một vectơ chỉ phương của $\\Delta$.</p>",
        },
        {
            "id": 1252122, "m": 12521, "cl": "15_1_vtcp_hh", "co": 2, "fm": "15_1_vtcp_hinh_chieu_truc", "fo": 5,
            "t": "multiple_choice", "d": "TH",
            "q": "Trong không gian $Oxyz$, cho điểm $M(1;2;3)$. Gọi $M_1$, $M_2$ lần lượt là hình chiếu vuông góc của $M$ lên các trục $Ox$, $Oy$. Vectơ nào dưới đây là một vectơ chỉ phương của đường thẳng $M_1M_2$?",
            "o": [
                "A. $\\overrightarrow{u}_4=(-1;2;0)$.",
                "B. $\\overrightarrow{u}_1=(0;2;0)$.",
                "C. $\\overrightarrow{u}_2=(1;2;0)$.",
                "D. $\\overrightarrow{u}_3=(1;0;0)$."
            ],
            "a": 0,
            "e": "<p><strong>Lời giải:</strong></p><p>Hình chiếu vuông góc của $M(1;2;3)$ lên các trục $Ox$, $Oy$ lần lượt là $M_1(1;0;0)$ và $M_2(0;2;0)$.</p><p>Do đó đường thẳng $M_1M_2$ có một vectơ chỉ phương là $\\overrightarrow{M_1M_2}=(-1;2;0)$.</p>",
        },
        {
            "id": 1252123, "m": 12521, "cl": "15_1_vtcp_hh", "co": 2, "fm": "15_1_vtcp_ss_2mp", "fo": 6,
            "t": "multiple_choice", "d": "TH",
            "q": "Trong không gian $Oxyz$, cho hai mặt phẳng $(P): x+y-z-2=0$ và $(Q): x-y-5=0$. Đường thẳng $d$ song song với cả hai mặt phẳng $(P)$ và $(Q)$ có vectơ chỉ phương là:",
            "o": [
                "A. $\\overrightarrow{u}=(-1;-1;1)$.",
                "B. $\\overrightarrow{u}=(2;-1;1)$.",
                "C. $\\overrightarrow{u}=(1;-2;1)$.",
                "D. $\\overrightarrow{u}=(-1;-1;-2)$."
            ],
            "a": 3,
            "e": "<p><strong>Lời giải:</strong></p><p>Mặt phẳng $(P)$ có VTPT $\\overrightarrow{n}_P=(1;1;-1)$, mặt phẳng $(Q)$ có VTPT $\\overrightarrow{n}_Q=(1;-1;0)$.</p><p>Vì đường thẳng $d$ song song với cả $(P)$ và $(Q)$ nên VTCP của $d$ vuông góc với cả $\\overrightarrow{n}_P$ và $\\overrightarrow{n}_Q$, tức là $\\overrightarrow{u}=[\\overrightarrow{n}_P,\\overrightarrow{n}_Q]=(-1;-1;-2)$.</p>",
        },
        # Cluster 4: 15_1_diem (existing max_fo=4 -> fo=5..9)
        {
            "id": 1252124, "m": 12521, "cl": "15_1_diem", "co": 4, "fm": "15_1_diem_thuoc_ct_2", "fo": 5,
            "t": "multiple_choice", "d": "NB",
            "q": "Trong không gian $Oxyz$, cho đường thẳng $\\Delta$ có phương trình $\\dfrac{x-1}{3}=\\dfrac{y+3}{-2}=\\dfrac{z-7}{5}$, điểm nào dưới đây thuộc đường thẳng $\\Delta$?",
            "o": [
                "A. $M(1;-3;5)$.",
                "B. $N(2;-1;7)$.",
                "C. $P(1;-3;7)$.",
                "D. $Q(3;-5;7)$."
            ],
            "a": 2,
            "e": "<p><strong>Lời giải:</strong></p><p>Thay tọa độ điểm $P(1;-3;7)$ vào phương trình đường thẳng $\\Delta$ ta được $\\dfrac{1-1}{3}=\\dfrac{-3+3}{-2}=\\dfrac{7-7}{5}=0$ (đúng). Vậy $P(1;-3;7)\\in\\Delta$.</p>",
        },
        {
            "id": 1252125, "m": 12521, "cl": "15_1_diem", "co": 4, "fm": "15_1_diem_thuoc_ts_2", "fo": 6,
            "t": "multiple_choice", "d": "NB",
            "q": "Trong không gian $Oxyz$, cho đường thẳng $\\Delta$ có phương trình $\\begin{cases} x=3-t \\\\ y=1+3t \\\\ z=2t \\end{cases}$, điểm nào dưới đây thuộc đường thẳng $\\Delta$?",
            "o": [
                "A. $M(3;1;2)$.",
                "B. $N(3;1;0)$.",
                "C. $P(-1;3;2)$.",
                "D. $Q(-1;-3;0)$."
            ],
            "a": 1,
            "e": "<p><strong>Lời giải:</strong></p><p>Với $t=0$ ta có $\\begin{cases} x=3 \\\\ y=1 \\\\ z=0 \\end{cases}$, suy ra điểm $N(3;1;0)$ thuộc đường thẳng $\\Delta$.</p>",
        },
        {
            "id": 1252126, "m": 12521, "cl": "15_1_diem", "co": 4, "fm": "15_1_diem_thuoc_ts_3", "fo": 7,
            "t": "multiple_choice", "d": "NB",
            "q": "Trong không gian với hệ trục tọa độ $Oxyz$, cho đường thẳng $d:\\begin{cases} x=t \\\\ y=1-t \\\\ z=2+t \\end{cases}$. Đường thẳng $d$ đi qua điểm nào sau đây?",
            "o": [
                "A. $E(1;1;2)$.",
                "B. $F(0;1;2)$.",
                "C. $K(1;-1;1)$.",
                "D. $H(1;2;0)$."
            ],
            "a": 1,
            "e": "<p><strong>Lời giải:</strong></p><p>Cho $t=0$ vào phương trình tham số của $d$, ta thu được điểm $F(0;1;2)\\in d$.</p>",
        },
        {
            "id": 1252127, "m": 12521, "cl": "15_1_diem", "co": 4, "fm": "15_1_dt_qua_diem_A", "fo": 8,
            "t": "multiple_choice", "d": "NB",
            "q": "Trong không gian $Oxyz$, đường thẳng nào dưới đây đi qua điểm $A(3;-3;2)$?",
            "o": [
                "A. $\\dfrac{x-3}{1}=\\dfrac{y+3}{2}=\\dfrac{z+2}{2}$.",
                "B. $\\dfrac{x+3}{3}=\\dfrac{y-3}{1}=\\dfrac{z+2}{-2}$.",
                "C. $\\dfrac{x-3}{-1}=\\dfrac{y+3}{-3}=\\dfrac{z-2}{2}$.",
                "D. $\\dfrac{x+1}{3}=\\dfrac{y-3}{-3}=\\dfrac{z+5}{2}$."
            ],
            "a": 2,
            "e": "<p><strong>Lời giải:</strong></p><p>Thay $A(3;-3;2)$ vào phương trình $\\dfrac{x-3}{-1}=\\dfrac{y+3}{-3}=\\dfrac{z-2}{2}$ ta được $\\dfrac{3-3}{-1}=\\dfrac{-3+3}{-3}=\\dfrac{2-2}{2}=0$ (đúng).</p>",
        },
        {
            "id": 1252128, "m": 12521, "cl": "15_1_diem", "co": 4, "fm": "15_1_diem_khong_thuoc_ts", "fo": 9,
            "t": "multiple_choice", "d": "NB",
            "q": "Trong không gian $Oxyz$, điểm nào dưới đây <strong>không</strong> thuộc đường thẳng $\\Delta:\\begin{cases} x=5-3t \\\\ y=1-t \\\\ z=2+2t \\end{cases}$?",
            "o": [
                "A. $M(3;1;-2)$.",
                "B. $N(5;1;2)$.",
                "C. $P(-1;-1;6)$.",
                "D. $Q(2;0;4)$."
            ],
            "a": 0,
            "e": "<p><strong>Lời giải:</strong></p><p>Thay $M(3;1;-2)$ vào $\\Delta$: $\\begin{cases} 3=5-3t \\\\ 1=1-t \\\\ -2=2+2t \\end{cases}\\Leftrightarrow \\begin{cases} t=\\dfrac{2}{3} \\\\ t=0 \\\\ t=-2 \\end{cases}$ (vô nghiệm). Vậy $M(3;1;-2)\\notin\\Delta$.</p>",
        },

        # ================= DẠNG 15.2 (12522) — +6 TN =================
        # Cluster 2: 15_2_2diem_ss (existing max_fo=3 -> fo=4..7)
        {
            "id": 1252212, "m": 12522, "cl": "15_2_2diem_ss", "co": 2, "fm": "15_2_qua_AB_doi_diem", "fo": 4,
            "t": "multiple_choice", "d": "NB",
            "q": "Trong không gian $Oxyz$, phương trình chính tắc của đường thẳng $AB$ với $A(1;1;2)$ và $B(-4;3;-2)$ là:",
            "o": [
                "A. $\\dfrac{x+4}{1}=\\dfrac{y-3}{-2}=\\dfrac{z+2}{-2}$.",
                "B. $\\dfrac{x-1}{1}=\\dfrac{y-1}{-2}=\\dfrac{z-2}{-2}$.",
                "C. $\\dfrac{x+1}{-5}=\\dfrac{y+1}{2}=\\dfrac{z+2}{-4}$.",
                "D. $\\dfrac{x+4}{-5}=\\dfrac{y-3}{2}=\\dfrac{z+2}{-4}$."
            ],
            "a": 3,
            "e": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $AB$ đi qua điểm $B(-4;3;-2)$ và nhận $\\overrightarrow{AB}=(-5;2;-4)$ làm một vectơ chỉ phương nên có phương trình chính tắc $\\dfrac{x+4}{-5}=\\dfrac{y-3}{2}=\\dfrac{z+2}{-4}$.</p>",
        },
        {
            "id": 1252213, "m": 12522, "cl": "15_2_2diem_ss", "co": 2, "fm": "15_2_qua_AB_doi_dau_vtcp", "fo": 5,
            "t": "multiple_choice", "d": "NB",
            "q": "Trong không gian $Oxyz$, đường thẳng đi qua hai điểm $A(1;-3;5)$ và $B(2;-1;7)$ có phương trình chính tắc là:",
            "o": [
                "A. $\\dfrac{x-1}{1}=\\dfrac{y+3}{2}=\\dfrac{z-7}{2}$.",
                "B. $\\dfrac{x-1}{1}=\\dfrac{y+3}{2}=\\dfrac{z-5}{-2}$.",
                "C. $\\dfrac{x-1}{-1}=\\dfrac{y+3}{-2}=\\dfrac{z-5}{-2}$.",
                "D. $\\dfrac{x+1}{1}=\\dfrac{y-3}{2}=\\dfrac{z+5}{-2}$."
            ],
            "a": 2,
            "e": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $AB$ đi qua $A(1;-3;5)$ và nhận $\\overrightarrow{BA}=(-1;-2;-2)$ làm vectơ chỉ phương nên có phương trình chính tắc $\\dfrac{x-1}{-1}=\\dfrac{y+3}{-2}=\\dfrac{z-5}{-2}$.</p>",
        },
        {
            "id": 1252214, "m": 12522, "cl": "15_2_2diem_ss", "co": 2, "fm": "15_2_qua_AB_tens", "fo": 6,
            "t": "multiple_choice", "d": "NB",
            "q": "Trong không gian với hệ trục tọa độ $Oxyz$, phương trình nào sau đây là phương trình chính tắc của đường thẳng $\\Delta$ đi qua hai điểm $A(1;-2;5)$ và $B(3;1;1)$?",
            "o": [
                "A. $\\dfrac{x-1}{2}=\\dfrac{y+2}{3}=\\dfrac{z-5}{-4}$.",
                "B. $\\dfrac{x-1}{3}=\\dfrac{y+2}{1}=\\dfrac{z-5}{1}$.",
                "C. $\\dfrac{x+1}{2}=\\dfrac{y-2}{3}=\\dfrac{z+5}{-4}$.",
                "D. $\\dfrac{x+1}{1}=\\dfrac{y-2}{-2}=\\dfrac{z+5}{-5}$."
            ],
            "a": 0,
            "e": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $\\Delta$ đi qua $A(1;-2;5)$ và có vectơ chỉ phương $\\overrightarrow{AB}=(2;3;-4)$ nên có phương trình chính tắc là $\\dfrac{x-1}{2}=\\dfrac{y+2}{3}=\\dfrac{z-5}{-4}$.</p>",
        },
        {
            "id": 1252215, "m": 12522, "cl": "15_2_2diem_ss", "co": 2, "fm": "15_2_trung_tuyen_tam_giac", "fo": 7,
            "t": "multiple_choice", "d": "TH",
            "q": "Trong không gian với hệ trục tọa độ $Oxyz$, cho tam giác $ABC$ với $A(-2;4;2)$, $B(1;0;2)$, $C(3;-4;-2)$. Phương trình đường trung tuyến $AM$ của tam giác $ABC$ là:",
            "o": [
                "A. $\\dfrac{x-2}{2}=\\dfrac{y+2}{-3}=\\dfrac{z}{-1}$.",
                "B. $\\dfrac{x-2}{4}=\\dfrac{y+4}{-6}=\\dfrac{z+2}{-2}$.",
                "C. $\\dfrac{x+2}{1}=\\dfrac{y-2}{-2}=\\dfrac{z}{1}$.",
                "D. $\\dfrac{x-1}{3}=\\dfrac{y-4}{6}=\\dfrac{z-3}{3}$."
            ],
            "a": 0,
            "e": "<p><strong>Lời giải:</strong></p><p>Trung điểm của $BC$ là $M(2;-2;0)$. Đường trung tuyến $AM$ có vectơ chỉ phương $\\overrightarrow{AM}=(4;-6;-2)=2(2;-3;-1)$.</p><p>Đường thẳng $AM$ đi qua $M(2;-2;0)$ và nhận $\\overrightarrow{u}=(2;-3;-1)$ làm VTCP nên có phương trình chính tắc $\\dfrac{x-2}{2}=\\dfrac{y+2}{-3}=\\dfrac{z}{-1}$.</p>",
        },
        # Cluster 3: 15_2_vg_mp (existing max_fo=1 -> fo=2..3)
        {
            "id": 1252216, "m": 12522, "cl": "15_2_vg_mp", "co": 3, "fm": "15_2_qua_A_vg_P_ts", "fo": 2,
            "t": "multiple_choice", "d": "NB",
            "q": "Trong không gian $Oxyz$, phương trình tham số của đường thẳng đi qua điểm $A(2;0;-1)$ và vuông góc với mặt phẳng $(P): 2x-y+z+3=0$ là:",
            "o": [
                "A. $\\begin{cases} x=2+2t \\\\ y=-t \\\\ z=-1+t \\end{cases}$ $(t\\in \\mathbb{R})$.",
                "B. $\\begin{cases} x=2+2t \\\\ y=-1 \\\\ z=1-t \\end{cases}$ $(t\\in \\mathbb{R})$.",
                "C. $\\begin{cases} x=2+2t \\\\ y=-1 \\\\ z=-1+t \\end{cases}$ $(t\\in \\mathbb{R})$.",
                "D. $\\begin{cases} x=2+2t \\\\ y=-t \\\\ z=1-t \\end{cases}$ $(t\\in \\mathbb{R})$."
            ],
            "a": 0,
            "e": "<p><strong>Lời giải:</strong></p><p>Mặt phẳng $(P): 2x-y+z+3=0$ có vectơ pháp tuyến là $\\overrightarrow{n}=(2;-1;1)$.</p><p>Đường thẳng đi qua $A(2;0;-1)$ và vuông góc với $(P)$ nhận $\\overrightarrow{n}=(2;-1;1)$ làm VTCP nên có phương trình tham số $\\begin{cases} x=2+2t \\\\ y=-t \\\\ z=-1+t \\end{cases}$ $(t\\in \\mathbb{R})$.</p>",
        },
        {
            "id": 1252217, "m": 12522, "cl": "15_2_vg_mp", "co": 3, "fm": "15_2_qua_A_vg_alpha_ts", "fo": 3,
            "t": "multiple_choice", "d": "NB",
            "q": "Trong không gian với hệ trục tọa độ $Oxyz$, cho mặt phẳng $(\\alpha): -2x+y+z+2=0$. Phương trình nào sau đây là phương trình của đường thẳng đi qua $A(1;-1;1)$ và vuông góc với mặt phẳng $(\\alpha)$?",
            "o": [
                "A. $\\begin{cases} x=1-2t \\\\ y=-1+t \\\\ z=1+t \\end{cases}$.",
                "B. $\\begin{cases} x=-2+t \\\\ y=2-t \\\\ z=1+t \\end{cases}$.",
                "C. $\\begin{cases} x=-2+t \\\\ y=1-t \\\\ z=1+t \\end{cases}$.",
                "D. $\\begin{cases} x=1+2t \\\\ y=1-t \\\\ z=1-t \\end{cases}$."
            ],
            "a": 0,
            "e": "<p><strong>Lời giải:</strong></p><p>Mặt phẳng $(\\alpha)$ có VTPT $\\overrightarrow{n}=(-2;1;1)$.</p><p>Đường thẳng đi qua $A(1;-1;1)$ và vuông góc với $(\\alpha)$ nhận $\\overrightarrow{n}=(-2;1;1)$ làm VTCP nên có phương trình $\\begin{cases} x=1-2t \\\\ y=-1+t \\\\ z=1+t \\end{cases}$.</p>",
        },

        # ================= DẠNG 15.3 (12523) — +4 TN + 1 ĐS =================
        # Cluster 1: 15_3_vttd_dd (existing max_fo=8 -> fo=9..11)
        {
            "id": 1252321, "m": 12523, "cl": "15_3_vttd_dd", "co": 1, "fm": "15_3_vttd_song_song", "fo": 9,
            "t": "multiple_choice", "d": "TH",
            "q": "Trong không gian $Oxyz$, cho hai đường thẳng $d_1:\\dfrac{x-1}{2}=\\dfrac{y}{1}=\\dfrac{z+2}{-2}$ và $d_2:\\dfrac{x+2}{-2}=\\dfrac{y-1}{-1}=\\dfrac{z}{2}$. Xét vị trí tương đối của hai đường thẳng đã cho.",
            "o": [
                "A. Chéo nhau.",
                "B. Trùng nhau.",
                "C. Song song.",
                "D. Cắt nhau."
            ],
            "a": 2,
            "e": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $d_1$ đi qua $M(1;0;-2)$ có VTCP $\\overrightarrow{u}_1=(2;1;-2)$; $d_2$ có VTCP $\\overrightarrow{u}_2=(-2;-1;2)=-\\overrightarrow{u}_1$ nên hai VTCP cùng phương.</p><p>Thay $M(1;0;-2)$ vào phương trình $d_2$ ta có $\\dfrac{1+2}{-2}\\ne\\dfrac{0-1}{-1}$ nên $M\\notin d_2$. Vậy $d_1$ và $d_2$ song song với nhau.</p>",
        },
        {
            "id": 1252322, "m": 12523, "cl": "15_3_vttd_dd", "co": 1, "fm": "15_3_vttd_cat_nhau_tens", "fo": 10,
            "t": "multiple_choice", "d": "TH",
            "q": "Trong không gian với hệ trục tọa độ $Oxyz$, xét vị trí tương đối của hai đường thẳng $\\Delta_1:\\dfrac{x-1}{2}=\\dfrac{y+1}{2}=\\dfrac{z}{3}$ và $\\Delta_2:\\dfrac{x-3}{-1}=\\dfrac{y-3}{-2}=\\dfrac{z+2}{1}$.",
            "o": [
                "A. $\\Delta_1$ chéo với $\\Delta_2$.",
                "B. $\\Delta_1$ trùng với $\\Delta_2$.",
                "C. $\\Delta_1$ cắt $\\Delta_2$.",
                "D. $\\Delta_1\\parallel\\Delta_2$."
            ],
            "a": 2,
            "e": "<p><strong>Lời giải:</strong></p><p>$\\Delta_1$ qua $M_1(1;-1;0)$ có VTCP $\\overrightarrow{u}_1=(2;2;3)$; $\\Delta_2$ qua $M_2(3;3;-2)$ có VTCP $\\overrightarrow{u}_2=(-1;-2;1)$.</p><p>Ta có $[\\overrightarrow{u}_1,\\overrightarrow{u}_2]=(8;-5;-2)\\ne\\overrightarrow{0}$ và $\\overrightarrow{M_1M_2}=(2;4;-2)$.</p><p>Tích hỗn tạp $[\\overrightarrow{u}_1,\\overrightarrow{u}_2]\\cdot\\overrightarrow{M_1M_2}=8\\cdot 2+(-5)\\cdot 4+(-2)\\cdot(-2)=16-20+4=0$. Vậy $\\Delta_1$ cắt $\\Delta_2$.</p>",
        },
        {
            "id": 1252323, "m": 12523, "cl": "15_3_vttd_dd", "co": 1, "fm": "15_3_ds_vttd_3_dt", "fo": 11,
            "t": "true_false", "d": "TH",
            "q": "Trong không gian $Oxyz$, cho các đường thẳng $d:\\begin{cases} x=-3+2t \\\\ y=1-t \\\\ z=-1+4t \\end{cases}$, $d':\\dfrac{x+4}{3}=\\dfrac{y+2}{2}=\\dfrac{z-4}{-1}$ và $\\Delta:\\dfrac{x-2}{-3}=\\dfrac{y-2}{-2}=\\dfrac{z-1}{1}$. Xét tính đúng, sai của các khẳng định sau:",
            "o": [
                {"text": "a) Hai đường thẳng $d$ và $d'$ vuông góc với nhau.", "is_correct": True},
                {"text": "b) Hai đường thẳng $d$ và $d'$ cắt nhau tại điểm có tọa độ $(-1;0;3)$.", "is_correct": True},
                {"text": "c) Hai đường thẳng $d'$ và $\\Delta$ song song hoặc trùng nhau.", "is_correct": True},
                {"text": "d) Hai đường thẳng $d'$ và $\\Delta$ trùng nhau.", "is_correct": False}
            ],
            "a": [1, 1, 1, 0],
            "e": "<p><strong>Lời giải:</strong></p><p>(a) Ta có $\\overrightarrow{u}_d=(2;-1;4)$ và $\\overrightarrow{u}_{d'}=(3;2;-1)$. Vì $\\overrightarrow{u}_d\\cdot\\overrightarrow{u}_{d'}=2\\cdot 3+(-1)\\cdot 2+4\\cdot(-1)=0$ nên $d\\perp d'$.</p><p>» Chọn ĐÚNG.</p><p>(b) Thay $t=1$ vào $d$ được điểm $I(-1;0;3)$. Thay $I(-1;0;3)$ vào $d'$ được $\\dfrac{-1+4}{3}=\\dfrac{0+2}{2}=\\dfrac{3-4}{-1}=1$, suy ra $I\\in d'$. Do đó $d$ và $d'$ cắt nhau tại $(-1;0;3)$.</p><p>» Chọn ĐÚNG.</p><p>(c) Ta có $\\overrightarrow{u}_{d'}=(3;2;-1)=-(-3;-2;1)=-\\overrightarrow{u}_\\Delta$ nên $d'$ và $\\Delta$ song song hoặc trùng nhau.</p><p>» Chọn ĐÚNG.</p><p>(d) Lấy $M(2;2;1)\\in\\Delta$, thay vào $d'$: $\\dfrac{2+4}{3}=2$ nhưng $\\dfrac{1-4}{-1}=3\\ne 2$, suy ra $M\\notin d'$. Vậy $d'\\parallel\\Delta$ (không trùng nhau).</p><p>» Chọn SAI.</p>",
        },
        # Cluster 4: 15_3_tham_so_dm (existing max_fo=3 -> fo=4..5)
        {
            "id": 1252324, "m": 12523, "cl": "15_3_tham_so_dm", "co": 4, "fm": "15_3_ts_dm_vg_tens", "fo": 4,
            "t": "multiple_choice", "d": "TH",
            "q": "Trong không gian với hệ trục tọa độ $Oxyz$, cho đường thẳng $d:\\begin{cases} x=3+2t \\\\ y=5-3mt \\\\ z=-1+t \\end{cases}$ và mặt phẳng $(P): 4x-4y+2z-5=0$. Tìm $m$ để đường thẳng $d$ vuông góc với mặt phẳng $(P)$.",
            "o": [
                "A. $m=\\dfrac{3}{2}$.",
                "B. $m=\\dfrac{2}{3}$.",
                "C. $m=-\\dfrac{5}{6}$.",
                "D. $m=\\dfrac{5}{6}$."
            ],
            "a": 1,
            "e": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $d$ có VTCP $\\overrightarrow{u}=(2;-3m;1)$, mặt phẳng $(P)$ có VTPT $\\overrightarrow{n}=(4;-4;2)$.</p><p>Để $d\\perp (P)$ thì $\\overrightarrow{u}$ cùng phương với $\\overrightarrow{n}$, tức là $\\dfrac{2}{4}=\\dfrac{-3m}{-4}=\\dfrac{1}{2}\\Leftrightarrow 3m=2\\Leftrightarrow m=\\dfrac{2}{3}$.</p>",
        },
        {
            "id": 1252325, "m": 12523, "cl": "15_3_tham_so_dm", "co": 4, "fm": "15_3_ts_dm_nam_trong_bac2", "fo": 5,
            "t": "multiple_choice", "d": "VD",
            "q": "Trong không gian $Oxyz$, cho đường thẳng $d:\\dfrac{x-1}{1}=\\dfrac{y-1}{4}=\\dfrac{z-m}{-1}$ và mặt phẳng $(P): 2x+my-(m^2+1)z+m-2m^2=0$. Có bao nhiêu giá trị của $m$ để đường thẳng $d$ nằm trên $(P)$?",
            "o": [
                "A. $0$.",
                "B. $1$.",
                "C. $2$.",
                "D. Vô số."
            ],
            "a": 1,
            "e": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $d$ đi qua $M(1;1;m)$ và có VTCP $\\overrightarrow{u}=(1;4;-1)$; $(P)$ có VTPT $\\overrightarrow{n}=(2;m;-m^2-1)$.</p><p>Để $d\\subset (P)$ thì $\\begin{cases} \\overrightarrow{u}\\cdot\\overrightarrow{n}=0 \\\\ M\\in (P) \\end{cases}\\Leftrightarrow \\begin{cases} 2+4m+(m^2+1)=0 \\\\ 2+m-m(m^2+1)+m-2m^2=0 \\end{cases}$.</p><p>Phương trình đầu tương đương $m^2+4m+3=0\\Leftrightarrow m=-1$ hoặc $m=-3$.</p><p>Thử vào phương trình sau: với $m=-1$ được $2-1+2-1-2=0$ (thỏa mãn); với $m=-3$ được $2-3+30-3-18=8\\ne 0$ (loại). Vậy có đúng $1$ giá trị $m=-1$.</p>",
        },

        # ================= DẠNG 15.4 (12524) — +2 TN + 2 TLN =================
        # Cluster 1: 15_4_hc_dd (existing max_fo=2 -> fo=3)
        {
            "id": 1252412, "m": 12524, "cl": "15_4_hc_dd", "co": 1, "fm": "15_4_tln_hc_diem_len_dt", "fo": 3,
            "t": "short_answer", "d": "TH",
            "q": "Trong không gian $Oxyz$, cho điểm $A(0;2;-4)$ và đường thẳng $d_1:\\dfrac{x-2}{1}=\\dfrac{y-1}{-1}=\\dfrac{z+1}{2}$. Gọi $H$ là hình chiếu vuông góc của $A$ trên đường thẳng $d_1$. Đường thẳng $AH$ có một vectơ chỉ phương là $\\overrightarrow{u}=(a;b;c)$ với $a,b,c\\in\\mathbb{Z}$, $a>0$ và ước chung lớn nhất của $|a|,|b|,|c|$ bằng $1$. Khi đó $2a-b+c$ bằng bao nhiêu?",
            "o": [],
            "a": "1",
            "e": "<p><strong>Lời giải:</strong></p><p>Trả lời: 1.</p><p>Phương trình tham số của $d_1$ là $\\begin{cases} x=2+t \\\\ y=1-t \\\\ z=-1+2t \\end{cases}$, có VTCP $\\overrightarrow{u}_1=(1;-1;2)$.</p><p>Vì $H\\in d_1$ nên $H(2+t;1-t;-1+2t)\\Rightarrow \\overrightarrow{AH}=(2+t;-1-t;3+2t)$.</p><p>Do $AH\\perp d_1\\Leftrightarrow \\overrightarrow{AH}\\cdot\\overrightarrow{u}_1=0\\Leftrightarrow (2+t)-(-1-t)+2(3+2t)=0\\Leftrightarrow 6t+9=0\\Leftrightarrow t=-\\dfrac{3}{2}$.</p><p>Suy ra $\\overrightarrow{AH}=\\left(\\dfrac{1}{2};\\dfrac{1}{2};0\\right)=\\dfrac{1}{2}(1;1;0)$. Chọn $\\overrightarrow{u}=(1;1;0)$ thỏa điều kiện, khi đó $2a-b+c=2\\cdot 1-1+0=1$.</p>",
        },
        # Cluster 2: 15_4_hc_mp (existing max_fo=4 -> fo=5..7)
        {
            "id": 1252413, "m": 12524, "cl": "15_4_hc_mp", "co": 2, "fm": "15_4_hc_dt_len_oyz", "fo": 5,
            "t": "multiple_choice", "d": "TH",
            "q": "Trong không gian $Oxyz$, cho đường thẳng $d:\\dfrac{x-2}{1}=\\dfrac{y+3}{2}=\\dfrac{z-1}{3}$. Viết phương trình đường thẳng $d'$ là hình chiếu vuông góc của $d$ lên mặt phẳng $(Oyz)$.",
            "o": [
                "A. $d':\\begin{cases} x=-7+2t \\\\ y=0 \\\\ z=-5+3t \\end{cases}$.",
                "B. $d':\\begin{cases} x=0 \\\\ y=-5+3t \\\\ z=-7+2t \\end{cases}$.",
                "C. $d':\\begin{cases} x=0 \\\\ y=-3-4t \\\\ z=1+6t \\end{cases}$.",
                "D. $d':\\begin{cases} x=0 \\\\ y=-5+2t \\\\ z=-2+3t \\end{cases}$."
            ],
            "a": 3,
            "e": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $d$ có phương trình tham số $\\begin{cases} x=2+s \\\\ y=-3+2s \\\\ z=1+3s \\end{cases}$.</p><p>Hình chiếu vuông góc của mỗi điểm $(x;y;z)\\in d$ lên mặt phẳng $(Oyz)$ là $(0;y;z)$, nên hình chiếu $d'$ có phương trình $\\begin{cases} x=0 \\\\ y=-3+2s \\\\ z=1+3s \\end{cases}$.</p><p>Đặt $s=t-1$, ta được $d':\\begin{cases} x=0 \\\\ y=-5+2t \\\\ z=-2+3t \\end{cases}$.</p>",
        },
        {
            "id": 1252414, "m": 12524, "cl": "15_4_hc_mp", "co": 2, "fm": "15_4_doi_xung_dt_qua_mp", "fo": 6,
            "t": "multiple_choice", "d": "VD",
            "q": "Trong không gian $Oxyz$, cho đường thẳng $d:\\dfrac{x+1}{1}=\\dfrac{y+7}{5}=\\dfrac{z-3}{-1}$ và mặt phẳng $(P): 2x+y+z=0$. Đường thẳng đối xứng của $d$ qua $(P)$ có phương trình là:",
            "o": [
                "A. $\\dfrac{x+4}{1}=\\dfrac{y-2}{-1}=\\dfrac{z+2}{1}$.",
                "B. $\\dfrac{x+3}{3}=\\dfrac{y-1}{1}=\\dfrac{z+1}{-1}$.",
                "C. $\\dfrac{x}{3}=\\dfrac{y+2}{1}=\\dfrac{z-2}{-1}$.",
                "D. $\\dfrac{x-3}{1}=\\dfrac{y+1}{-1}=\\dfrac{z-1}{1}$."
            ],
            "a": 0,
            "e": "<p><strong>Lời giải:</strong></p><p>Giao điểm $I=d\\cap (P)$ ứng với $2(-1+t)+(-7+5t)+(3-t)=0\\Leftrightarrow 6t-6=0\\Leftrightarrow t=1\\Rightarrow I(0;-2;2)$.</p><p>Lấy $M(-1;-7;3)\\in d$. Đường thẳng qua $M$ vuông góc $(P)$ là $\\begin{cases} x=-1+2s \\\\ y=-7+s \\\\ z=3+s \\end{cases}$, cắt $(P)$ tại $s=1\\Rightarrow H(1;-6;4)$.</p><p>Điểm đối xứng của $M$ qua $(P)$ là $M'=2H-M=(3;-5;5)$. Đường thẳng đối xứng qua $I(0;-2;2)$ và $M'(3;-5;5)$ nên có VTCP $\\overrightarrow{IM'}=(3;-3;3)=3(1;-1;1)$.</p><p>Thay $I(0;-2;2)$ vào phương trình $\\dfrac{x+4}{1}=\\dfrac{y-2}{-1}=\\dfrac{z+2}{1}$ thấy thỏa mãn ($4=4=4$). Vậy đó là phương trình cần tìm.</p>",
        },
        {
            "id": 1252415, "m": 12524, "cl": "15_4_hc_mp", "co": 2, "fm": "15_4_tln_truc_tam_bcd", "fo": 7,
            "t": "short_answer", "d": "VD",
            "q": "Trong không gian $Oxyz$, cho điểm $A(2;-3;5)$ có hình chiếu vuông góc trên các trục $Ox$, $Oy$, $Oz$ lần lượt là $B$, $C$, $D$. Gọi $H$ là trực tâm tam giác $BCD$. Phương trình chính tắc của đường thẳng $OH$ có dạng $\\dfrac{x}{a}=\\dfrac{y}{-b}=\\dfrac{z}{-c}$ với $a,b,c\\in\\mathbb{Z}$, $a>0$ và ước chung lớn nhất của $|a|,|b|,|c|$ bằng $1$. Khi đó $a+b+c$ bằng bao nhiêu?",
            "o": [],
            "a": "19",
            "e": "<p><strong>Lời giải:</strong></p><p>Trả lời: 19.</p><p>Ta có $B(2;0;0)$, $C(0;-3;0)$, $D(0;0;5)$.</p><p>Mặt phẳng $(BCD)$ có phương trình đoạn chắn $\\dfrac{x}{2}+\\dfrac{y}{-3}+\\dfrac{z}{5}=1\\Leftrightarrow 15x-10y+6z-30=0$.</p><p>Vì $O.BCD$ là tứ diện vuông tại $O$ và $H$ là trực tâm tam giác $BCD$ nên $OH\\perp (BCD)$.</p><p>Do đó $OH$ nhận VTPT của $(BCD)$ là $\\overrightarrow{u}=(15;-10;6)$ làm VTCP và đi qua $O(0;0;0)$, có phương trình $\\dfrac{x}{15}=\\dfrac{y}{-10}=\\dfrac{z}{6}$.</p><p>Đối chiếu $\\dfrac{x}{a}=\\dfrac{y}{-b}=\\dfrac{z}{-c}$ suy ra $a=15, b=10, c=-6$. Vậy $a+b+c=15+10-6=19$.</p>",
        },

        # ================= DẠNG 15.5 (12525) — +4 TN + 1 TLN =================
        # Cluster 1: 15_5_cat_vg (existing max_fo=5 -> fo=6..8)
        {
            "id": 1252513, "m": 12525, "cl": "15_5_cat_vg", "co": 1, "fm": "15_5_qua_A_cat_d_ss_P", "fo": 6,
            "t": "multiple_choice", "d": "VD",
            "q": "Viết phương trình đường thẳng $d$ qua $A(1;2;3)$, cắt đường thẳng $d_1:\\dfrac{x}{2}=\\dfrac{y}{1}=\\dfrac{z-2}{1}$ và song song với mặt phẳng $(P): x+y-z-2=0$.",
            "o": [
                "A. $\\begin{cases} x=1+t \\\\ y=2-t \\\\ z=3+t \\end{cases}$.",
                "B. $\\begin{cases} x=1+t \\\\ y=2+t \\\\ z=3 \\end{cases}$.",
                "C. $\\begin{cases} x=1+t \\\\ y=2-t \\\\ z=3 \\end{cases}$.",
                "D. $\\begin{cases} x=1+t \\\\ y=2+t \\\\ z=3+t \\end{cases}$."
            ],
            "a": 2,
            "e": "<p><strong>Lời giải:</strong></p><p>Gọi $B=d\\cap d_1\\Rightarrow B(2t;t;2+t)$, suy ra $\\overrightarrow{AB}=(2t-1;t-2;t-1)$.</p><p>Mặt phẳng $(P)$ có VTPT $\\overrightarrow{n}=(1;1;-1)$. Vì $d\\parallel (P)$ nên $\\overrightarrow{AB}\\cdot\\overrightarrow{n}=0\\Leftrightarrow (2t-1)+(t-2)-(t-1)=0\\Leftrightarrow 2t-2=0\\Leftrightarrow t=1$.</p><p>Khi đó $B(2;1;3)$, $\\overrightarrow{AB}=(1;-1;0)$ nên phương trình tham số của $d$ là $\\begin{cases} x=1+t \\\\ y=2-t \\\\ z=3 \\end{cases}$.</p>",
        },
        {
            "id": 1252514, "m": 12525, "cl": "15_5_cat_vg", "co": 1, "fm": "15_5_qua_A_cat_vg_d_ts", "fo": 7,
            "t": "multiple_choice", "d": "VD",
            "q": "Trong không gian với hệ trục tọa độ $Oxyz$, cho điểm $A(2;0;2)$ và đường thẳng $d:\\begin{cases} x=t \\\\ y=-1-t \\\\ z=t \\end{cases}$. Viết phương trình đường thẳng $d'$ đi qua điểm $A$, cắt và vuông góc với đường thẳng $d$.",
            "o": [
                "A. $d':\\dfrac{x-2}{1}=\\dfrac{y}{-1}=\\dfrac{z-2}{1}$.",
                "B. $d':\\dfrac{x-2}{1}=\\dfrac{y}{2}=\\dfrac{z-2}{1}$.",
                "C. $d':\\dfrac{x+2}{1}=\\dfrac{y}{2}=\\dfrac{z+2}{1}$.",
                "D. $d':\\dfrac{x+2}{1}=\\dfrac{y}{-1}=\\dfrac{z+2}{1}$."
            ],
            "a": 1,
            "e": "<p><strong>Lời giải:</strong></p><p>Gọi $B=d'\\cap d\\Rightarrow B(t;-1-t;t)$. Đường thẳng $d$ có VTCP $\\overrightarrow{u}=(1;-1;1)$, còn $\\overrightarrow{AB}=(t-2;-1-t;t-2)$.</p><p>Vì $d'\\perp d\\Leftrightarrow \\overrightarrow{AB}\\cdot\\overrightarrow{u}=0\\Leftrightarrow (t-2)+(1+t)+(t-2)=0\\Leftrightarrow 3t-3=0\\Leftrightarrow t=1$.</p><p>Suy ra $B(1;-2;1)$, $\\overrightarrow{BA}=(1;2;1)$. Vậy $d':\\dfrac{x-2}{1}=\\dfrac{y}{2}=\\dfrac{z-2}{1}$.</p>",
        },
        {
            "id": 1252515, "m": 12525, "cl": "15_5_cat_vg", "co": 1, "fm": "15_5_nam_trong_P_cat_vg_d_ts", "fo": 8,
            "t": "multiple_choice", "d": "VD",
            "q": "Trong không gian với hệ trục tọa độ $Oxyz$, cho đường thẳng $d:\\dfrac{x+1}{2}=\\dfrac{y}{-1}=\\dfrac{z+2}{2}$ và mặt phẳng $(P): x+y-z+1=0$. Đường thẳng nằm trong mặt phẳng $(P)$ đồng thời cắt và vuông góc với $d$ có phương trình là:",
            "o": [
                "A. $\\begin{cases} x=-1+t \\\\ y=-4t \\\\ z=-3t \\end{cases}$.",
                "B. $\\begin{cases} x=3+t \\\\ y=-2-4t \\\\ z=2-3t \\end{cases}$.",
                "C. $\\begin{cases} x=3+t \\\\ y=-2+4t \\\\ z=2+t \\end{cases}$.",
                "D. $\\begin{cases} x=3+2t \\\\ y=-2+6t \\\\ z=2+t \\end{cases}$."
            ],
            "a": 1,
            "e": "<p><strong>Lời giải:</strong></p><p>Giao điểm $I=d\\cap (P)$ ứng với $(-1+2t)+(-t)-(-2+2t)+1=0\\Leftrightarrow -t+2=0\\Leftrightarrow t=2\\Rightarrow I(3;-2;2)$.</p><p>Đường thẳng cần tìm nằm trong $(P)$ và vuông góc với $d$ nên có VTCP $\\overrightarrow{u}=[\\overrightarrow{u}_d,\\overrightarrow{n}_P]=[(2;-1;2),(1;1;-1)]=(-1;4;3)=-(1;-4;-3)$.</p><p>Vậy phương trình tham số của đường thẳng là $\\begin{cases} x=3+t \\\\ y=-2-4t \\\\ z=2-3t \\end{cases}$.</p>",
        },
        # Cluster 2: 15_5_cat_2d (existing max_fo=3 -> fo=4..5)
        {
            "id": 1252516, "m": 12525, "cl": "15_5_cat_2d", "co": 2, "fm": "15_5_vg_mp_cat_2d_tens", "fo": 4,
            "t": "multiple_choice", "d": "VD",
            "q": "Trong không gian với hệ trục tọa độ $Oxyz$, cho mặt phẳng $(P): 3x+y-2z=0$ và hai đường thẳng $d_1:\\dfrac{x+1}{-1}=\\dfrac{y-6}{2}=\\dfrac{z}{1}$, $d_2:\\dfrac{x-1}{-3}=\\dfrac{y-2}{-1}=\\dfrac{z+4}{4}$. Đường thẳng vuông góc với $(P)$ và cắt cả hai đường thẳng $d_1, d_2$ có phương trình là:",
            "o": [
                "A. $\\dfrac{x+2}{3}=\\dfrac{y-1}{1}=\\dfrac{z}{-2}$.",
                "B. $\\dfrac{x+5}{3}=\\dfrac{y}{1}=\\dfrac{z-4}{2}$.",
                "C. $\\dfrac{x+2}{3}=\\dfrac{y-8}{1}=\\dfrac{z-1}{-2}$.",
                "D. $\\dfrac{x-1}{3}=\\dfrac{y-2}{1}=\\dfrac{z-2}{-2}$."
            ],
            "a": 0,
            "e": "<p><strong>Lời giải:</strong></p><p>Gọi $\\Delta$ là đường thẳng cần tìm, $A=\\Delta\\cap d_1\\Rightarrow A(-1-t_1;6+2t_1;t_1)$ và $B=\\Delta\\cap d_2\\Rightarrow B(1-3t_2;2-t_2;-4+4t_2)$.</p><p>Ta có $\\overrightarrow{AB}=(2-3t_2+t_1;-4-t_2-2t_1;-4+4t_2-t_1)$ cùng phương với $\\overrightarrow{n}_P=(3;1;-2)$ nên $\\overrightarrow{AB}=k(3;1;-2)$.</p><p>Giải hệ $\\begin{cases} t_1-3t_2-3k=-2 \\\\ -2t_1-t_2-k=4 \\\\ -t_1+4t_2+2k=4 \\end{cases}\\Leftrightarrow \\begin{cases} t_1=-2 \\\\ t_2=1 \\\\ k=-1 \\end{cases}$.</p><p>Suy ra $B(-2;1;0)$ và $\\Delta$ nhận $\\overrightarrow{n}_P=(3;1;-2)$ làm VTCP nên có phương trình $\\dfrac{x+2}{3}=\\dfrac{y-1}{1}=\\dfrac{z}{-2}$.</p>",
        },
        {
            "id": 1252517, "m": 12525, "cl": "15_5_cat_2d", "co": 2, "fm": "15_5_tln_ti_so_AB_AC", "fo": 5,
            "t": "short_answer", "d": "VD",
            "q": "Trong không gian $Oxyz$, cho hai đường thẳng $d_1:\\begin{cases} x=4+t \\\\ y=-4-t \\\\ z=6+2t \\end{cases}$ và $d_2:\\dfrac{x-5}{2}=\\dfrac{y-11}{4}=\\dfrac{z-5}{2}$. Đường thẳng $d$ đi qua $A(5;-3;5)$ cắt $d_1, d_2$ lần lượt tại $B, C$. Tính tỉ số $\\dfrac{AB}{AC}$.",
            "o": [],
            "a": "0,5",
            "e": "<p><strong>Lời giải:</strong></p><p>Trả lời: 0,5.</p><p>Ta có $B(4+t;-4-t;6+2t)\\in d_1$ và $C(5+2s;11+4s;5+2s)\\in d_2$.</p><p>Suy ra $\\overrightarrow{AB}=(t-1;-t-1;2t+1)$ và $\\overrightarrow{AC}=(2s;4s+14;2s)$.</p><p>Vì $A, B, C$ thẳng hàng nên $\\overrightarrow{AB}=k\\overrightarrow{AC}$. Do hoành độ và cao độ của $\\overrightarrow{AC}$ bằng nhau nên $t-1=2t+1\\Leftrightarrow t=-2\\Rightarrow \\overrightarrow{AB}=(-3;1;-3)$.</p><p>Khi đó $\\dfrac{2s}{-3}=\\dfrac{4s+14}{1}\\Leftrightarrow 2s=-12s-42\\Leftrightarrow s=-3\\Rightarrow \\overrightarrow{AC}=(-6;2;-6)=2\\overrightarrow{AB}$. Vậy $\\dfrac{AB}{AC}=\\dfrac{1}{2}=0{,}5$.</p>",
        },

        # ================= DẠNG 15.6 (12526) — +5 ĐS + 6 TLN =================
        # Cluster 1: 15_6_ds_tong_hop (existing max_fo=4 -> fo=5..9)
        {
            "id": 1252609, "m": 12526, "cl": "15_6_ds_tong_hop", "co": 1, "fm": "15_6_ds_vtcp_nang_cao", "fo": 5,
            "t": "true_false", "d": "TH",
            "q": "Trong không gian $Oxyz$, cho các đường thẳng $\\Delta_1:\\begin{cases} x=1 \\\\ y=2-3t \\\\ z=3+4t \\end{cases}$ $(t\\in\\mathbb{R})$, $\\Delta_2:\\dfrac{x-1}{3}=\\dfrac{y}{-3}=\\dfrac{z+3}{2}$ và mặt phẳng $(P): x+3y-2z+1=0$. Xét tính đúng, sai của các khẳng định sau:",
            "o": [
                {"text": "a) Vectơ chỉ phương của đường thẳng $\\Delta_1$ là $\\overrightarrow{a}=(1;-3;4)$.", "is_correct": False},
                {"text": "b) Đường thẳng $d_1$ vuông góc với $(P)$ có vectơ chỉ phương là $\\overrightarrow{u}=(1;3;-2)$.", "is_correct": True},
                {"text": "c) Đường thẳng $d_2$ vuông góc với $\\Delta_2$ và song song với mặt phẳng $(Oxy)$ có vectơ chỉ phương là $\\overrightarrow{u}_2=(3;-3;2)$.", "is_correct": False},
                {"text": "d) Đường thẳng $d_3$ qua $A(1;-1;2)$, cắt và vuông góc với trục $Oz$ có vectơ chỉ phương là $\\overrightarrow{u}_3=(-1;-1;0)$.", "is_correct": False}
            ],
            "a": [0, 1, 0, 0],
            "e": "<p><strong>Lời giải:</strong></p><p>(a) Từ phương trình tham số của $\\Delta_1$, một vectơ chỉ phương là $\\overrightarrow{a}=(0;-3;4)$.</p><p>» Chọn SAI.</p><p>(b) Mặt phẳng $(P)$ có VTPT $\\overrightarrow{n}=(1;3;-2)$, nên đường thẳng $d_1\\perp (P)$ nhận $\\overrightarrow{u}=(1;3;-2)$ làm VTCP.</p><p>» Chọn ĐÚNG.</p><p>(c) Vì $d_2\\perp \\Delta_2$ và $d_2\\parallel (Oxy)$ nên $\\overrightarrow{u}_2=[\\overrightarrow{u}_{\\Delta_2},\\overrightarrow{k}]=[(3;-3;2),(0;0;1)]=(-3;-3;0)=-3(1;1;0)$.</p><p>» Chọn SAI.</p><p>(d) Đường thẳng $d_3$ qua $A(1;-1;2)$, cắt và vuông góc với trục $Oz$ tại hình chiếu $H(0;0;2)$ nên có VTCP $\\overrightarrow{AH}=(-1;1;0)$.</p><p>» Chọn SAI.</p>",
        },
        {
            "id": 1252610, "m": 12526, "cl": "15_6_ds_tong_hop", "co": 1, "fm": "15_6_ds_dt_vg_mp", "fo": 6,
            "t": "true_false", "d": "TH",
            "q": "Trong không gian $Oxyz$, cho mặt phẳng $(P): x-2y+3z+2=0$ và đường thẳng $d$ vuông góc với mặt phẳng $(P)$. Xét tính đúng, sai của các khẳng định sau:",
            "o": [
                {"text": "a) Vectơ pháp tuyến của $(P)$ là vectơ chỉ phương của $d$.", "is_correct": True},
                {"text": "b) Một vectơ chỉ phương của $d$ là $(-1;2;-3)$.", "is_correct": True},
                {"text": "c) Nếu $d$ đi qua gốc tọa độ thì phương trình tham số của đường thẳng $d$ là $\\begin{cases} x=t \\\\ y=-2t \\\\ z=3t \\end{cases}$ $(t\\in\\mathbb{R})$.", "is_correct": True},
                {"text": "d) Nếu $d$ đi qua điểm $(5;5;-1)$ thì $d$ cắt $(P)$ tại điểm có hoành độ bằng $\\dfrac{38}{7}$.", "is_correct": True}
            ],
            "a": [1, 1, 1, 1],
            "e": "<p><strong>Lời giải:</strong></p><p>(a) Vì $d\\perp (P)$ nên mọi VTPT của $(P)$ đều là VTCP của $d$.</p><p>» Chọn ĐÚNG.</p><p>(b) $(P)$ có VTPT $\\overrightarrow{n}=(1;-2;3)$, suy ra $-\\overrightarrow{n}=(-1;2;-3)$ cũng là một VTCP của $d$.</p><p>» Chọn ĐÚNG.</p><p>(c) $d$ qua $O(0;0;0)$ và có VTCP $\\overrightarrow{n}=(1;-2;3)$ nên có phương trình tham số $\\begin{cases} x=t \\\\ y=-2t \\\\ z=3t \\end{cases}$ $(t\\in\\mathbb{R})$.</p><p>» Chọn ĐÚNG.</p><p>(d) Nếu $d$ qua $(5;5;-1)$ thì $d:\\begin{cases} x=5+t \\\\ y=5-2t \\\\ z=-1+3t \\end{cases}$. Giao điểm với $(P)$ ứng với $(5+t)-2(5-2t)+3(-1+3t)+2=0\\Leftrightarrow 14t-6=0\\Leftrightarrow t=\\dfrac{3}{7}$, suy ra hoành độ giao điểm $x=5+\\dfrac{3}{7}=\\dfrac{38}{7}$.</p><p>» Chọn ĐÚNG.</p>",
        },
        {
            "id": 1252611, "m": 12526, "cl": "15_6_ds_tong_hop", "co": 1, "fm": "15_6_ds_doc_ct_cat_oyz", "fo": 7,
            "t": "true_false", "d": "TH",
            "q": "Trong không gian với hệ tọa độ $Oxyz$, cho đường thẳng $d$ có phương trình $\\dfrac{x-2}{1}=\\dfrac{y-1}{2}=\\dfrac{z}{-3}$. Xét tính đúng, sai của các khẳng định sau:",
            "o": [
                {"text": "a) Một vectơ chỉ phương của $d$ là $(1;2;-3)$.", "is_correct": True},
                {"text": "b) Đường thẳng $d$ đi qua điểm $(2;1;-3)$.", "is_correct": False},
                {"text": "c) Đường thẳng $d$ vuông góc với đường thẳng $d': x=4y=2z$.", "is_correct": True},
                {"text": "d) Đường thẳng $d$ cắt mặt phẳng $(Oyz)$ tại điểm $(0;-3;6)$.", "is_correct": True}
            ],
            "a": [1, 0, 1, 1],
            "e": "<p><strong>Lời giải:</strong></p><p>(a) Từ phương trình chính tắc, một VTCP của $d$ là $\\overrightarrow{u}=(1;2;-3)$.</p><p>» Chọn ĐÚNG.</p><p>(b) Thay $(2;1;-3)$ vào $d$ được $\\dfrac{0}{1}=\\dfrac{0}{2}\\ne\\dfrac{-3}{-3}$ nên điểm này không thuộc $d$.</p><p>» Chọn SAI.</p><p>(c) Viết lại $d':\\dfrac{x}{4}=\\dfrac{y}{1}=\\dfrac{z}{2}$ có VTCP $\\overrightarrow{u}'=(4;1;2)$. Vì $\\overrightarrow{u}\\cdot\\overrightarrow{u}'=1\\cdot 4+2\\cdot 1+(-3)\\cdot 2=0$ nên $d\\perp d'$.</p><p>» Chọn ĐÚNG.</p><p>(d) Mặt phẳng $(Oyz)$ có phương trình $x=0$. Thay $x=0$ vào $d$ được $\\dfrac{-2}{1}=\\dfrac{y-1}{2}=\\dfrac{z}{-3}\\Rightarrow y=-3, z=6$, giao điểm là $(0;-3;6)$.</p><p>» Chọn ĐÚNG.</p>",
        },
        {
            "id": 1252612, "m": 12526, "cl": "15_6_ds_tong_hop", "co": 1, "fm": "15_6_ds_dt_qua_3_diem", "fo": 8,
            "t": "true_false", "d": "TH",
            "q": "Trong không gian với hệ trục tọa độ $Oxyz$, cho ba điểm $A(1;0;1)$, $B(1;1;0)$ và $C(3;4;-1)$. Xét tính đúng, sai của các khẳng định sau:",
            "o": [
                {"text": "a) Đường thẳng $BC$ có một vectơ chỉ phương là $(2;3;1)$.", "is_correct": False},
                {"text": "b) Đường thẳng đi qua $A$, song song với $BC$ có phương trình $\\dfrac{x+1}{2}=\\dfrac{y}{3}=\\dfrac{z+1}{-1}$.", "is_correct": False},
                {"text": "c) Có vô số đường thẳng qua $A$, vuông góc với $BC$.", "is_correct": True},
                {"text": "d) Đường thẳng qua $A$ và $O$, vuông góc với $BC$ có phương trình $x-1=-y=1-z$.", "is_correct": False}
            ],
            "a": [0, 0, 1, 0],
            "e": "<p><strong>Lời giải:</strong></p><p>(a) Ta có $\\overrightarrow{BC}=(2;3;-1)$, không cùng phương với $(2;3;1)$.</p><p>» Chọn SAI.</p><p>(b) Đường thẳng đi qua $A(1;0;1)$ song song $BC$ phải có phương trình $\\dfrac{x-1}{2}=\\dfrac{y}{3}=\\dfrac{z-1}{-1}$.</p><p>» Chọn SAI.</p><p>(c) Các đường thẳng đi qua $A$ và vuông góc với $BC$ cùng nằm trong mặt phẳng qua $A$ vuông góc $BC$ nên có vô số đường thẳng như vậy.</p><p>» Chọn ĐÚNG.</p><p>(d) Đường thẳng $OA$ có VTCP $\\overrightarrow{OA}=(1;0;1)$ với $\\overrightarrow{OA}\\cdot\\overrightarrow{BC}=2+0-1=1\\ne 0$ nên $OA$ không vuông góc với $BC$.</p><p>» Chọn SAI.</p>",
        },
        {
            "id": 1252613, "m": 12526, "cl": "15_6_ds_tong_hop", "co": 1, "fm": "15_6_ds_2dt_cheo_cat_vg", "fo": 9,
            "t": "true_false", "d": "VD",
            "q": "Trong không gian $Oxyz$, cho điểm $M(1;1;4)$, đường thẳng $d_1:\\dfrac{x-10}{7}=\\dfrac{y+4}{1}=\\dfrac{z-15}{8}$ và đường thẳng $d_2:\\dfrac{x+1}{-3}=\\dfrac{y-1}{4}=\\dfrac{z}{5}$. Xét tính đúng, sai của các khẳng định sau:",
            "o": [
                {"text": "a) Phương trình tham số của đường thẳng $d_2$ là $\\begin{cases} x=-1-3t \\\\ y=1+4t \\\\ z=5t \\end{cases}$.", "is_correct": True},
                {"text": "b) Đường thẳng $d_1$ đi qua điểm $M$.", "is_correct": False},
                {"text": "c) Hai đường thẳng $d_1$ và $d_2$ cắt nhau.", "is_correct": False},
                {"text": "d) Đường thẳng $d$ đi qua $M$, vuông góc với $d_1$ và cắt $d_2$ có phương trình là $\\dfrac{x-1}{4}=\\dfrac{y-1}{-4}=\\dfrac{z-4}{-3}$.", "is_correct": True}
            ],
            "a": [1, 0, 0, 1],
            "e": "<p><strong>Lời giải:</strong></p><p>(a) Từ phương trình chính tắc của $d_2$, đặt bằng $t$ ta được $\\begin{cases} x=-1-3t \\\\ y=1+4t \\\\ z=5t \\end{cases}$.</p><p>» Chọn ĐÚNG.</p><p>(b) Thay $M(1;1;4)$ vào $d_1$ được $\\dfrac{-9}{7}\\ne\\dfrac{5}{1}$ nên $M\\notin d_1$.</p><p>» Chọn SAI.</p><p>(c) $d_1$ qua $M_1(10;-4;15)$, $\\overrightarrow{u}_1=(7;1;8)$; $d_2$ qua $M_2(-1;1;0)$, $\\overrightarrow{u}_2=(-3;4;5)$. Ta có $[\\overrightarrow{u}_1,\\overrightarrow{u}_2]=(-27;-59;31)$ và $[\\overrightarrow{u}_1,\\overrightarrow{u}_2]\\cdot\\overrightarrow{M_1M_2}=-463\\ne 0$ nên $d_1, d_2$ chéo nhau.</p><p>» Chọn SAI.</p><p>(d) Gọi $N(-1-3t;1+4t;5t)=d\\cap d_2$, $\\overrightarrow{MN}=(-2-3t;4t;5t-4)$. Vì $d\\perp d_1\\Leftrightarrow 7(-2-3t)+4t+8(5t-4)=0\\Leftrightarrow 23t-46=0\\Leftrightarrow t=2\\Rightarrow \\overrightarrow{MN}=(-8;8;6)=-2(4;-4;-3)$. Vậy $d:\\dfrac{x-1}{4}=\\dfrac{y-1}{-4}=\\dfrac{z-4}{-3}$.</p><p>» Chọn ĐÚNG.</p>",
        },
        # Cluster 2: 15_6_thuc_te (existing max_fo=4 -> fo=5..10)
        {
            "id": 1252614, "m": 12526, "cl": "15_6_thuc_te", "co": 2, "fm": "15_6_thuc_te_ban_sung", "fo": 5,
            "t": "short_answer", "d": "TH",
            "q": "Một phần mềm mô phỏng vận động viên đang tập bắn súng trong không gian $Oxyz$. Cho biết trục $d$ của nòng súng có phương trình $\\dfrac{x-1}{1}=\\dfrac{y-2}{-3}=\\dfrac{z-3}{-5}$ và hồng tâm đặt tại $A(8;-19;6m+4)$. Hỏi $m$ bằng bao nhiêu để vận động viên bắn trúng hồng tâm?",
            "o": [],
            "a": "-6",
            "e": "<p><strong>Lời giải:</strong></p><p>Trả lời: -6.</p><p>Để vận động viên bắn trúng hồng tâm thì điểm $A(8;-19;6m+4)$ phải thuộc đường thẳng $d$.</p><p>Thay tọa độ $A$ vào phương trình $d$: $\\dfrac{8-1}{1}=\\dfrac{-19-2}{-3}=\\dfrac{6m+4-3}{-5}\\Leftrightarrow 7=\\dfrac{6m+1}{-5}\\Leftrightarrow 6m+1=-35\\Leftrightarrow m=-6$.</p>",
        },
        {
            "id": 1252615, "m": 12526, "cl": "15_6_thuc_te", "co": 2, "fm": "15_6_thuc_te_zipline", "fo": 6,
            "t": "short_answer", "d": "TH",
            "q": "Trong một khu du lịch, người ta cho du khách trải nghiệm bằng cách đu theo đường trượt zipline từ vị trí $A$ cao $15\\text{ m}$ của tháp 1 sang vị trí $B$ cao $10\\text{ m}$ của tháp 2. Với hệ trục tọa độ $Oxyz$ cho trước (đơn vị: mét), tọa độ của $A$ và $B$ lần lượt là $(3;2{,}5;15)$ và $(21;27{,}5;10)$. Khi du khách ở độ cao $12\\text{ m}$, vị trí của du khách có tọa độ $C(a;b;c)$. Tính tổng $a+b+c$.",
            "o": [],
            "a": "43,3",
            "e": "<p><strong>Lời giải:</strong></p><p>Trả lời: 43,3.</p><p>Ta có $\\overrightarrow{AB}=(18;25;-5)$, suy ra phương trình tham số của đường thẳng $AB$ là $\\begin{cases} x=3+18t \\\\ y=2{,}5+25t \\\\ z=15-5t \\end{cases}$.</p><p>Khi du khách ở độ cao $12\\text{ m}$ thì $z=12\\Rightarrow 15-5t=12\\Leftrightarrow t=\\dfrac{3}{5}=0{,}6$.</p><p>Thay $t=0{,}6$ vào phương trình $AB$ được $C(13{,}8;17{,}5;12)$. Vậy $a+b+c=13{,}8+17{,}5+12=43{,}3$.</p>",
        },
        {
            "id": 1252616, "m": 12526, "cl": "15_6_thuc_te", "co": 2, "fm": "15_6_thuc_te_cap_treo_bana", "fo": 7,
            "t": "short_answer", "d": "VD",
            "q": "Trong không gian $Oxyz$ (đơn vị trên mỗi trục tọa độ là mét), một cabin cáp treo xuất phát từ điểm $A(-2;1;5)$ và chuyển động đều theo đường cáp có vectơ chỉ phương $\\overrightarrow{u}=(0;-2;6)$ với tốc độ $4\\text{ m/s}$. Giả sử sau $5$ giây kể từ lúc xuất phát, cabin đến điểm $M(a;b;c)$. Tính giá trị biểu thức $a+3b+c$.",
            "o": [],
            "a": "6",
            "e": "<p><strong>Lời giải:</strong></p><p>Trả lời: 6.</p><p>Phương trình tham số của đường cáp là $\\begin{cases} x=-2 \\\\ y=1-2k \\\\ z=5+6k \\end{cases}$ $(k\\in\\mathbb{R})$.</p><p>Sau $5$ giây, quãng đường cabin đi được là $AM=4\\cdot 5=20\\text{ m}$. Ta có $\\overrightarrow{AM}=(0;-2k;6k)$ nên $AM=\\sqrt{4k^2+36k^2}=2\\sqrt{10}|k|=20\\Leftrightarrow |k|=\\sqrt{10}$.</p><p>Dù $k=\\sqrt{10}$ hay $k=-\\sqrt{10}$ thì $M(-2;1-2k;5+6k)$ luôn thỏa mãn $a+3b+c=-2+3(1-2k)+(5+6k)=6$.</p>",
        },
        {
            "id": 1252617, "m": 12526, "cl": "15_6_thuc_te", "co": 2, "fm": "15_6_thuc_te_cau_cong_vang", "fo": 8,
            "t": "short_answer", "d": "VD",
            "q": "Xét hệ trục tọa độ $Oxyz$ (đơn vị mét) gắn với một nhịp cầu dây văng sao cho $O$ là chân cột trụ tại mặt nước, trục $Oz$ trùng với cột trụ, mặt phẳng $(Oxy)$ là mặt nước và trục $Oy$ dọc theo thân cầu. Dây cáp thẳng $AD$ nối đỉnh cột trụ $D$ (thuộc $Oz$, cao $227\\text{ m}$ so với mặt nước) với điểm neo $A$ thuộc $(Oyz)$ cách mặt nước $75\\text{ m}$ và cách trục $Oz$ một khoảng $343\\text{ m}$. Dùng một đoạn dây thẳng $MN$ nối điểm $N$ trên dây cáp $AD$ với điểm $M$ trên thành cầu (cách mặt nước $75\\text{ m}$, cách trục $Oz$ một khoảng $230\\text{ m}$), biết $MN$ song song với cột trụ. Tính độ dài $MN$ (đơn vị mét, làm tròn kết quả đến hàng phần mười).",
            "o": [],
            "a": "50,1",
            "e": "<p><strong>Lời giải:</strong></p><p>Trả lời: 50,1.</p><p>Ta có $D(0;0;227)$, $A(0;343;75)$ và $M(0;230;75)$ (cùng nằm trong phần tọa độ dương của $(Oyz)$).</p><p>Đường thẳng $AD$ có VTCP $\\overrightarrow{DA}=(0;343;-152)$ nên có phương trình $\\begin{cases} x=0 \\\\ y=343t \\\\ z=227-152t \\end{cases}$.</p><p>Vì $MN\\parallel Oz$ nên $N\\in AD$ có tung độ bằng tung độ của $M$: $343t=230\\Leftrightarrow t=\\dfrac{230}{343}$.</p><p>Khi đó $z_N=227-152\\cdot\\dfrac{230}{343}=\\dfrac{42901}{343}$. Độ dài dây nối là $MN=z_N-75=\\dfrac{17176}{343}\\approx 50{,}1\\text{ m}$.</p>",
        },
        {
            "id": 1252618, "m": 12526, "cl": "15_6_thuc_te", "co": 2, "fm": "15_6_thuc_te_hai_dang", "fo": 9,
            "t": "short_answer", "d": "VD",
            "q": "Trong không gian $Oxyz$, nhà công vụ của một trạm hải đăng nằm trên mặt phẳng $(P): x+2y+z-4=0$ và trục tháp hải đăng là đường thẳng $d:\\dfrac{x+1}{2}=\\dfrac{y}{1}=\\dfrac{z+2}{3}$. Người ta muốn làm một con đường thẳng $\\Delta$ nằm trong mặt phẳng $(P)$ đồng thời cắt và vuông góc với $d$. Biết phương trình của $\\Delta$ có dạng $\\dfrac{x-1}{a}=\\dfrac{y-b}{-1}=\\dfrac{z-d}{c}$. Hỏi có bao nhiêu số trong các số $a,b,c,d$ chia hết cho $3$?",
            "o": [],
            "a": "1",
            "e": "<p><strong>Lời giải:</strong></p><p>Trả lời: 1.</p><p>Gọi $A=d\\cap (P)$. Thay $x=-1+2t, y=t, z=-2+3t$ vào $(P)$: $(-1+2t)+2t+(-2+3t)-4=0\\Leftrightarrow 7t-7=0\\Leftrightarrow t=1\\Rightarrow A(1;1;1)$.</p><p>Vì $\\Delta\\subset (P)$ và $\\Delta\\perp d$ nên VTCP của $\\Delta$ là $\\overrightarrow{u}_\\Delta=[\\overrightarrow{n}_P,\\overrightarrow{u}_d]=[(1;2;1),(2;1;3)]=(5;-1;-3)$.</p><p>Do đó phương trình $\\Delta$ là $\\dfrac{x-1}{5}=\\dfrac{y-1}{-1}=\\dfrac{z-1}{-3}$, suy ra $a=5, b=1, c=-3, d=1$. Chỉ có $1$ số chia hết cho $3$ (là $c=-3$).</p>",
        },
        {
            "id": 1252619, "m": 12526, "cl": "15_6_thuc_te", "co": 2, "fm": "15_6_thuc_te_nut_giao", "fo": 10,
            "t": "short_answer", "d": "VD",
            "q": "Tại một nút giao thông có hai con đường khác mức. Trên bản thiết kế trong không gian $Oxyz$, hai con đường đó thuộc hai đường thẳng $d_1:\\dfrac{x-2}{1}=\\dfrac{y-2}{1}=\\dfrac{z}{-1}$ và $d_2:\\dfrac{x-2}{1}=\\dfrac{y+1}{2}=\\dfrac{z}{-3}$. Người ta muốn xây dựng một cầu nối thẳng $\\Delta$ cắt $d_1, d_2$ lần lượt tại $A$ và $B$ sao cho độ dài $AB$ nhỏ nhất. Tính độ dài $AB$ (làm tròn kết quả đến hàng phần trăm).",
            "o": [],
            "a": "2,45",
            "e": "<p><strong>Lời giải:</strong></p><p>Trả lời: 2,45.</p><p>Độ dài $AB$ nhỏ nhất chính là khoảng cách giữa hai đường thẳng chéo nhau $d_1$ và $d_2$.</p><p>Đường thẳng $d_1$ qua $M_1(2;2;0)$ có VTCP $\\overrightarrow{u}_1=(1;1;-1)$; $d_2$ qua $M_2(2;-1;0)$ có VTCP $\\overrightarrow{u}_2=(1;2;-3)$.</p><p>Ta có $\\overrightarrow{M_1M_2}=(0;-3;0)$ và $[\\overrightarrow{u}_1,\\overrightarrow{u}_2]=(-1;2;1)$.</p><p>Do đó $AB_{\\min}=d(d_1,d_2)=\\dfrac{|[\\overrightarrow{u}_1,\\overrightarrow{u}_2]\\cdot\\overrightarrow{M_1M_2}|}{|[\\overrightarrow{u}_1,\\overrightarrow{u}_2]|}=\\dfrac{|-6|}{\\sqrt{1+4+1}}=\\sqrt{6}\\approx 2{,}45$.</p>",
        },

        # ================= DẠNG 15.7 (12527) — +1 TLN =================
        # Cluster 2: 15_7_diem_tam_giac (existing max_fo=3 -> fo=4)
        {
            "id": 1252720, "m": 12527, "cl": "15_7_diem_tam_giac", "co": 2, "fm": "15_7_tln_chan_phan_giac", "fo": 4,
            "t": "short_answer", "d": "VD",
            "q": "Trong không gian $Oxyz$, cho tam giác $ABC$ có $A(1;2;-1)$, $B(2;-1;3)$, $C(-4;7;5)$. Tọa độ chân đường phân giác trong góc $\\widehat{ABC}$ của tam giác $ABC$ là $I(a;b;c)$. Tính tổng $a+b+c$.",
            "o": [],
            "a": "4",
            "e": "<p><strong>Lời giải:</strong></p><p>Trả lời: 4.</p><p>Ta có $\\overrightarrow{BA}=(-1;3;-4)\\Rightarrow BA=\\sqrt{1+9+16}=\\sqrt{26}$ và $\\overrightarrow{BC}=(-6;8;2)\\Rightarrow BC=\\sqrt{36+64+4}=\\sqrt{104}=2\\sqrt{26}$.</p><p>Theo tính chất đường phân giác trong tam giác $ABC$, ta có $\\dfrac{IA}{IC}=\\dfrac{BA}{BC}=\\dfrac{1}{2}$, mà $I$ nằm giữa $A$ và $C$ nên $\\overrightarrow{IA}=-\\dfrac{1}{2}\\overrightarrow{IC}\\Leftrightarrow 2\\overrightarrow{IA}+\\overrightarrow{IC}=\\overrightarrow{0}$.</p><p>Suy ra $I=\\dfrac{2A+C}{3}=\\left(\\dfrac{2\\cdot 1-4}{3};\\dfrac{2\\cdot 2+7}{3};\\dfrac{2(-1)+5}{3}\\right)=\\left(-\\dfrac{2}{3};\\dfrac{11}{3};1\\right)$. Vậy $a+b+c=-\\dfrac{2}{3}+\\dfrac{11}{3}+1=4$.</p>",
        },
    ]
