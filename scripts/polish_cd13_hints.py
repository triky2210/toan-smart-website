# -*- coding: utf-8 -*-
"""
1. Sửa lỗi khớp chuỗi 'Oxy' trong 'Oxyz' ở family_key (13-1, 13-4, 13-6).
2. Gom lại các biến thể thay số bị tách nhầm bởi fallback key |F1251...
3. Bổ sung 100% pedagogical_hints (3 nấc, No-Spoiler) cho mọi Master còn thiếu hoặc < 2 nấc.
4. Sửa sạch 23 câu rò rỉ kiến thức Góc Bài 16 trong hints của 13-7.
"""

import glob
import json
import re
import sys
from collections import defaultdict

sys.path.insert(0, "scripts")
from latex_polish import polish_latex


def hint3(h1: str, h2: str, h3: str) -> list:
    return [
        {"title": "Định hướng & Phương pháp giải", "content": polish_latex(h1)},
        {"title": "Công thức / Bước khởi đầu", "content": polish_latex(h2)},
        {"title": "Lưu ý bẫy & Mẹo kiểm tra", "content": polish_latex(h3)},
    ]


# Bảng hint chuẩn theo family_key (hoặc ID đặc thù)
HINTS_MAP = {
    # 14.1
    "14.1|DIEM|cho_diem_tim_mp__multiple_choice_NB": hint3(
        "Thay lần lượt tọa độ điểm $M(x_0; y_0; z_0)$ vào vế trái phương trình từng mặt phẳng.",
        "Điểm $M$ thuộc mặt phẳng $Ax+By+Cz+D=0$ khi và chỉ khi $Ax_0+By_0+Cz_0+D=0$.",
        "Tính cẩn thận dấu của từng số hạng âm khi nhân với tọa độ âm."
    ),
    "14.1|DIEM|khong_thuoc_doan_chan__multiple_choice_NB": hint3(
        "Thay tọa độ từng điểm vào vế trái phương trình đoạn chắn $\\frac{x}{a}+\\frac{y}{b}+\\frac{z}{c}=1$.",
        "Điểm KHÔNG thuộc mặt phẳng là điểm làm giá trị vế trái khác $1$.",
        "Đừng nhầm vế phải bằng $1$ với bằng $0$ như ở phương trình tổng quát."
    ),
    "14.1|DIEM|qua_goc_O__multiple_choice_NB": hint3(
        "Thay tọa độ gốc tọa độ $O(0; 0; 0)$ vào các phương trình.",
        "Mặt phẳng $Ax+By+Cz+D=0$ đi qua gốc $O(0;0;0)$ khi và chỉ khi hệ số tự do $D=0$.",
        "Quan sát nhanh phương trình nào khuyết hằng số tự do."
    ),
    "14.1|VTPT|cho_vtpt_tim_mp__multiple_choice_NB": hint3(
        "Đối chiếu bộ hệ số $(A; B; C)$ của $x, y, z$ trong từng phương trình với vectơ $\\overrightarrow{n}$ đã cho.",
        "Mặt phẳng $Ax+By+Cz+D=0$ nhận $\\overrightarrow{n}=(A;B;C)$ (hoặc vectơ cùng phương $k\\overrightarrow{n}$) làm VTPT.",
        "Chú ý nếu khuyết ẩn nào thì hệ số tương ứng bằng $0$, không lấy nhầm hằng số tự do $D$."
    ),
    "14.1|VTPT|khuyet_x__multiple_choice_NB": hint3(
        "Viết lại phương trình về dạng đầy đủ $0\\cdot x + By + Cz + D = 0$.",
        "Vì phương trình khuyết ẩn $x$ nên hoành độ của VTPT bằng $0$: $\\overrightarrow{n}=(0; B; C)$.",
        "Tránh nhầm hằng số tự do $D$ vào vị trí hoành độ hoặc cao độ."
    ),
    "14.1|VTPT|khuyet_x_cung_phuong__multiple_choice_NB": hint3(
        "Đọc VTPT gốc $\\overrightarrow{n}_0 = (0; B; C)$ do phương trình khuyết ẩn $x$.",
        "Mọi vectơ $\\overrightarrow{n} = k\\overrightarrow{n}_0$ ($k \\neq 0$) đều là VTPT của mặt phẳng.",
        "Kiểm tra tỉ lệ cả 3 thành phần (đặc biệt dấu âm/dương khi nhân $k < 0$)."
    ),
    "14.1|VTPT|khuyet_y__multiple_choice_NB": hint3(
        "Viết lại phương trình về dạng đầy đủ $Ax + 0\\cdot y + Cz + D = 0$.",
        "Vì phương trình khuyết ẩn $y$ nên tung độ của VTPT bằng $0$: $\\overrightarrow{n}=(A; 0; C)$.",
        "Không lấy nhầm hệ số của $z$ hoặc hằng số $D$ đặt vào vị trí tung độ."
    ),
    "14.1|VTPT|khuyet_z__multiple_choice_NB": hint3(
        "Viết lại phương trình về dạng đầy đủ $Ax + By + 0\\cdot z + D = 0$.",
        "Vì phương trình khuyết ẩn $z$ nên cao độ của VTPT bằng $0$: $\\overrightarrow{n}=(A; B; 0)$.",
        "Cẩn thận không lấy hằng số tự do $D$ làm cao độ của VTPT."
    ),
    "14.1|MPTD|pt_oxy__multiple_choice_NB": hint3(
        "Xác định đặc trưng tọa độ của mọi điểm nằm trên mặt phẳng tọa độ $(Oxy)$.",
        "Mọi điểm thuộc $(Oxy)$ đều có cao độ $z = 0$, nên phương trình là $z = 0$.",
        "Nhớ quy tắc nhanh: tên mặt phẳng thiếu chữ cái nào thì phương trình chính là chữ cái đó bằng $0$."
    ),
    "14.1|MPTD|pt_oxz__multiple_choice_NB": hint3(
        "Xác định đặc trưng tọa độ của mọi điểm nằm trên mặt phẳng tọa độ $(Oxz)$.",
        "Mọi điểm thuộc $(Oxz)$ đều có tung độ $y = 0$, nên phương trình là $y = 0$.",
        "Tên mặt phẳng $(Oxz)$ thiếu $y$ nên phương trình là $y = 0$."
    ),
    "14.1|MPTD|pt_oyz__multiple_choice_NB": hint3(
        "Xác định đặc trưng tọa độ của mọi điểm nằm trên mặt phẳng tọa độ $(Oyz)$.",
        "Mọi điểm thuộc $(Oyz)$ đều có hoành độ $x = 0$, nên phương trình là $x = 0$.",
        "Tên mặt phẳng $(Oyz)$ thiếu $x$ nên phương trình là $x = 0$."
    ),
    "14.1|MPTD|vtpt_oxy__multiple_choice_NB": hint3(
        "Xác định trục tọa độ vuông góc với mặt phẳng $(Oxy)$.",
        "Trục $Oz \\perp (Oxy)$ nên vectơ đơn vị $\\overrightarrow{k}=(0;0;1)$ là một VTPT của $(Oxy)$.",
        "Từ phương trình $z=0$, đọc hệ số trước $(x; y; z)$ là $(0; 0; 1)$."
    ),
    "14.1|MPTD|vtpt_oxz__multiple_choice_NB": hint3(
        "Xác định trục tọa độ vuông góc với mặt phẳng $(Oxz)$.",
        "Trục $Oy \\perp (Oxz)$ nên vectơ đơn vị $\\overrightarrow{j}=(0;1;0)$ là một VTPT của $(Oxz)$.",
        "Từ phương trình $y=0$, đọc hệ số trước $(x; y; z)$ là $(0; 1; 0)$."
    ),
    "14.1|MPTD|vtpt_oyz__multiple_choice_NB": hint3(
        "Xác định trục tọa độ vuông góc với mặt phẳng $(Oyz)$.",
        "Trục $Ox \\perp (Oyz)$ nên vectơ đơn vị $\\overrightarrow{i}=(1;0;0)$ là một VTPT của $(Oyz)$.",
        "Từ phương trình $x=0$, đọc hệ số trước $(x; y; z)$ là $(1; 0; 0)$."
    ),
    "14.1|MPTD|diem_thuoc_oxy__multiple_choice_NB": hint3(
        "Viết phương trình mặt phẳng tọa độ $(Oxy)$: $z = 0$.",
        "Kiểm tra tọa độ các điểm đã cho, điểm thuộc $(Oxy)$ phải có cao độ $z = 0$.",
        "Tránh nhầm sang điều kiện $x=0$ hay $y=0$."
    ),
    "14.1|MPTD|giao_truc_ox__multiple_choice_NB": hint3(
        "Mọi điểm nằm trên trục hoành $Ox$ đều có tung độ và cao độ bằng $0$: $M(x; 0; 0)$.",
        "Thay $y = 0, z = 0$ vào phương trình mặt phẳng $(P)$ để giải tìm hoành độ $x$.",
        "Kiểm tra lại tọa độ giao điểm phải có dạng $(x; 0; 0)$."
    ),
    "14.1|MPTD|tap_hop_diem_mp__multiple_choice_TH": hint3(
        "Đặt $x = a, y = b, z = a + b$ để khử các tham số $a, b$.",
        "Rút ra mối liên hệ tuyến tính giữa $x, y, z$: $x + y - z = 0$.",
        "Đây là phương trình bậc nhất ba ẩn nên tập hợp điểm là một mặt phẳng."
    ),
    # 14.2
    "14.2|VTPT|da_khai_trien__multiple_choice_NB": hint3(
        "Áp dụng công thức phương trình mặt phẳng đi qua $M(x_0;y_0;z_0)$ với VTPT $\\overrightarrow{n}=(A;B;C)$.",
        "Thay vào $A(x-x_0)+B(y-y_0)+C(z-z_0)=0$ rồi khai triển, rút gọn về dạng tổng quát.",
        "Thay lại tọa độ điểm $M$ vào phương trình kết quả để kiểm tra nhanh."
    ),
    "14.2|VTPT|cong_thuc_tong_quat__multiple_choice_NB": hint3(
        "Nhớ lại công thức chuẩn viết phương trình mặt phẳng qua điểm $I(x_0;y_0;z_0)$ có VTPT $\\overrightarrow{n}=(a;b;c)$.",
        "Công thức đúng có dạng $a(x-x_0)+b(y-y_0)+c(z-z_0)=0$.",
        "Chú ý đúng thứ tự ghép $a$ với $(x-x_0)$, $b$ với $(y-y_0)$, $c$ với $(z-z_0)$."
    ),
    "14.2|VTPT|rut_gon_vtpt__multiple_choice_NB": hint3(
        "Rút gọn vectơ pháp tuyến $\\overrightarrow{n}$ bằng cách chia cho ước chung lớn nhất trước khi viết phương trình.",
        "Thay điểm $A$ và VTPT đã rút gọn vào $A'(x-x_0)+B'(y-y_0)+C'(z-z_0)=0$.",
        "Việc rút gọn VTPT giúp tránh nhầm lẫn với các phương án gây nhiễu chưa rút gọn."
    ),
    "14.2|DOAN|qua_A_vuong_goc_BC__multiple_choice_TH": hint3(
        "Mặt phẳng vuông góc với đường thẳng $BC$ nhận $\\overrightarrow{BC}$ làm một vectơ pháp tuyến.",
        "Tính $\\overrightarrow{BC} = (x_C-x_B; y_C-y_B; z_C-z_B)$, sau đó viết PTMP qua $A$ với VTPT $\\overrightarrow{BC}$.",
        "Cẩn thận không lấy nhầm điểm đi qua là $B$ hoặc $C$ thay vì $A$."
    ),
    # 14.3
    "14.3|DOANCHAN|doan_chan_ve_pttq__multiple_choice_NB": hint3(
        "Viết phương trình mặt phẳng theo đoạn chắn khi biết giao điểm trên ba trục $Ox, Oy, Oz$.",
        "Lập $\\frac{x}{a}+\\frac{y}{b}+\\frac{z}{c}=1$ rồi quy đồng mẫu số để đưa về dạng tổng quát $Ax+By+Cz+D=0$.",
        "Chú ý chuyển số hạng tự do sang vế trái để xác định đúng dấu của $D$."
    ),
    "14.3|DOANCHAN|vtpt_tu_doan_chan__multiple_choice_NB": hint3(
        "Viết phương trình mặt phẳng theo đoạn chắn $\\frac{x}{a}+\\frac{y}{b}+\\frac{z}{c}=1$.",
        "Quy đồng khử mẫu để đưa về dạng $Ax+By+Cz+D=0$ hoặc chọn vectơ cùng phương với $\\left(\\frac{1}{a};\\frac{1}{b};\\frac{1}{c}\\right)$.",
        "Đừng lấy nhầm trực tiếp bộ $(a; b; c)$ làm vectơ pháp tuyến."
    ),
    "14.3|DOANCHAN|dieu_kien_cat_3_truc__multiple_choice_NB": hint3(
        "Mặt phẳng cắt cả ba trục tọa độ $Ox, Oy, Oz$ khi và chỉ khi nó có đủ cả ba ẩn $x, y, z$ với hệ số khác $0$.",
        "Kiểm tra phương trình $Ax+By+Cz+D=0$ có $A \\neq 0, B \\neq 0, C \\neq 0$.",
        "Nếu khuyết ẩn nào thì mặt phẳng sẽ song song hoặc chứa trục tương ứng."
    ),
    "14.3|3DIEM|qua_3_diem_tim_he_so__multiple_choice_TH": hint3(
        "Tìm một vectơ pháp tuyến của mặt phẳng $(ABC)$ bằng tích có hướng $\\left[\\overrightarrow{AB}, \\overrightarrow{AC}\\right]$.",
        "Viết PTMP qua $A$, sau đó nhân hoặc chia cả hai vế sao cho hệ số của $y$ và $z$ khớp với dạng $ax+y-z+d=0$.",
        "Thay lại tọa độ cả $B$ và $C$ để chắc chắn không sai dấu."
    ),
    "14.3|BAITOAN|trong_tam_tu_dien_oabc__multiple_choice_TH": hint3(
        "Dùng công thức tọa độ trọng tâm tứ diện $OABC$: $x_G = \\frac{x_O+x_A+x_B+x_C}{4}$ (tương tự với $y_G, z_G$).",
        "Vì $O(0;0;0)$ và $A, B, C$ nằm trên ba trục nên $a = 4x_G, b = 4y_G, c = 4z_G$.",
        "Đừng nhầm hệ số $4$ của trọng tâm tứ diện với hệ số $3$ của trọng tâm tam giác!"
    ),
    # 14.4
    "14.4|VG|chua_ox_vuong_goc_mp__multiple_choice_TH": hint3(
        "Mặt phẳng chứa trục $Ox$ nên đi qua gốc $O(0;0;0)$ và nhận $\\overrightarrow{i}=(1;0;0)$ làm một VTCP.",
        "Vì mặt phẳng cũng vuông góc với $(\\alpha)$ nên nhận $\\overrightarrow{n}_{\\alpha}$ làm VTCP thứ hai; lấy $\\left[\\overrightarrow{i}, \\overrightarrow{n}_{\\alpha}\\right]$ làm VTPT.",
        "Mặt phẳng chứa $Ox$ luôn khuyết ẩn $x$ và khuyết hệ số tự do $D$."
    ),
    "14.4|VG|qua_O_vuong_goc_2mp__multiple_choice_TH": hint3(
        "Mặt phẳng $(P)$ vuông góc với cả $(\\alpha)$ và $(\\beta)$ nên có VTPT $\\overrightarrow{n}_P = \\left[\\overrightarrow{n}_{\\alpha}, \\overrightarrow{n}_{\\beta}\\right]$.",
        "Viết phương trình mặt phẳng đi qua gốc tọa độ $O(0;0;0)$ với VTPT vừa tìm được.",
        "Mặt phẳng đi qua $O$ luôn có hệ số tự do $D = 0$."
    ),
    "14.4|VG|qua_2_diem_vuong_goc_pttq__multiple_choice_TH": hint3(
        "Mặt phẳng $(Q)$ đi qua $A, B$ và vuông góc $(P)$ nên nhận $\\overrightarrow{AB}$ và $\\overrightarrow{n}_P$ làm cặp VTCP.",
        "Tính tích có hướng $\\overrightarrow{n}_Q = \\left[\\overrightarrow{AB}, \\overrightarrow{n}_P\\right]$, rồi viết phương trình qua $A$.",
        "Thay lại tọa độ điểm $B$ để kiểm tra kết quả."
    ),
    "14.4|SS|song_song_oxy__multiple_choice_NB": hint3(
        "Mặt phẳng song song với $(Oxy)$ có cùng VTPT $\\overrightarrow{k}=(0;0;1)$, nên có dạng $z + D = 0$ ($D \\neq 0$).",
        "Thay cao độ của điểm $M$ vào để xác định $z = z_M$.",
        "Nhớ kiểm tra điều kiện song song (không trùng với $z=0$)."
    ),
    "14.4|SS|song_song_oyz__multiple_choice_NB": hint3(
        "Mặt phẳng song song với $(Oyz)$ có cùng VTPT $\\overrightarrow{i}=(1;0;0)$, nên có dạng $x + D = 0$ ($D \\neq 0$).",
        "Thay hoành độ của điểm $K$ vào để xác định $x = x_K$.",
        "Tránh nhầm phương trình của $(Oyz)$ là $x=0$ với $y=0$ hay $z=0$."
    ),
    "14.4|DS|dung_sai_ss_vg__q02": hint3(
        "Kiểm tra độc lập từng mệnh đề về vị trí tương đối, tích có hướng và viết phương trình mặt phẳng.",
        "Hai mặt phẳng cắt nhau khi hai VTPT không cùng phương; mặt phẳng vuông góc cả $(P)$ và $(Q)$ nhận $\\left[\\overrightarrow{n}_P, \\overrightarrow{n}_Q\\right]$ làm VTPT.",
        "Ở ý d), nhớ $(Oxy)$ có phương trình $z=0$ nên mặt phẳng song song $(Oxy)$ qua $A(x_A;y_A;z_A)$ là $z = z_A$."
    ),
    # 14.5
    "14.5|VTTD|nhan_dien_trung_nhau__multiple_choice_NB": hint3(
        "So sánh bộ bốn hệ số $(A; B; C; D)$ của hai mặt phẳng $(P)$ và $(Q)$.",
        "Hai mặt phẳng trùng nhau khi và chỉ khi $\\frac{A_1}{A_2} = \\frac{B_1}{B_2} = \\frac{C_1}{C_2} = \\frac{D_1}{D_2}$.",
        "Phân biệt kỹ với trường hợp song song (chỉ tỉ lệ $A, B, C$ còn $D$ khác tỉ lệ)."
    ),
    "14.5|VTTD|tham_so_trung_nhau__multiple_choice_TH": hint3(
        "Áp dụng điều kiện để hai mặt phẳng $(P)$ và $(Q)$ trùng nhau.",
        "Thiết lập dãy tỉ số bằng nhau $\\frac{A_1}{A_2} = \\frac{B_1}{B_2} = \\frac{C_1}{C_2} = \\frac{D_1}{D_2}$ để giải tìm $m$.",
        "Chú ý giữ đúng dấu của $D_1$ và $D_2$ khi chuyển về cùng một vế."
    ),
    "14.5|VTTD|nhan_dien_vuong_goc__multiple_choice_NB": hint3(
        "Hai mặt phẳng vuông góc với nhau khi và chỉ khi hai vectơ pháp tuyến của chúng vuông góc.",
        "Tính tích vô hướng $\\overrightarrow{n}_{\\alpha}\\cdot\\overrightarrow{n}_{\\beta} = A_1A_2 + B_1B_2 + C_1C_2 = 0$.",
        "Kiểm tra nhanh từng phương án bằng phép nhân vô hướng."
    ),
    "14.5|VTTD|xet_3_mp_menh_de_sai__multiple_choice_NB": hint3(
        "Đọc bộ ba VTPT $\\overrightarrow{n}_{\\alpha}, \\overrightarrow{n}_{\\beta}, \\overrightarrow{n}_{\\gamma}$ của ba mặt phẳng.",
        "Kiểm tra từng cặp: tích vô hướng bằng $0$ là vuông góc; các thành phần tỉ lệ là song song hoặc trùng nhau.",
        "Đọc kỹ yêu cầu đề bài tìm mệnh đề SAI."
    ),
    "14.5|VTTD|tim_2_tham_so_song_song__multiple_choice_TH": hint3(
        "Áp dụng điều kiện song song của hai mặt phẳng: $\\frac{A_1}{A_2}=\\frac{B_1}{B_2}=\\frac{C_1}{C_2}\\neq\\frac{D_1}{D_2}$.",
        "Giải từng tỉ lệ để tìm $a$ và $b$, sau đó đối chiếu với tỉ lệ của hệ số tự do.",
        "Kiểm tra lại xem $a, b$ tìm được có làm hệ số tự do khác tỉ lệ không."
    ),
    # 14.6
    "14.6|KC|den_doan_chan__multiple_choice_NB": hint3(
        "Đưa phương trình mặt phẳng đoạn chắn về dạng tổng quát $Ax+By+Cz+D=0$ bằng cách quy đồng khử mẫu.",
        "Áp dụng công thức khoảng cách $d(M,(P)) = \\frac{|Ax_0+By_0+Cz_0+D|}{\\sqrt{A^2+B^2+C^2}}$.",
        "Đừng quên chuyển số $1$ từ vế phải sang thành $-1$ trước khi quy đồng."
    ),
    "14.6|KC|den_oxy__multiple_choice_NB": hint3(
        "Mặt phẳng $(Oxy)$ có phương trình là $z = 0$.",
        "Khoảng cách từ điểm $A(x_A; y_A; z_A)$ đến $(Oxy)$ bằng $|z_A|$.",
        "Khoảng cách luôn không âm nên phải lấy giá trị tuyệt đối."
    ),
    "14.6|KC|den_oxz__multiple_choice_NB": hint3(
        "Mặt phẳng $(Oxz)$ có phương trình là $y = 0$.",
        "Khoảng cách từ điểm $A(x_A; y_A; z_A)$ đến $(Oxz)$ bằng $|y_A|$.",
        "Khoảng cách luôn không âm nên phải lấy giá trị tuyệt đối."
    ),
    "14.6|KC|viet_pt_roi_tinh_kc__multiple_choice_TH": hint3(
        "Trước hết lập phương trình mặt phẳng $(P)$ đi qua $O(0;0;0)$ và có VTPT $\\overrightarrow{n}$.",
        "Sau đó áp dụng công thức $d(M,(P)) = \\frac{|Ax_M+By_M+Cz_M|}{\\sqrt{A^2+B^2+C^2}}$.",
        "Kiểm tra kỹ độ dài vectơ pháp tuyến ở mẫu số."
    ),
    "14.6|KC|diem_den_pttq__multiple_choice_TH": hint3(
        "Trước hết lập phương trình mặt phẳng $(P)$ đi qua $O(0;0;0)$ và có VTPT $\\overrightarrow{n}$.",
        "Sau đó áp dụng công thức $d(M,(P)) = \\frac{|Ax_M+By_M+Cz_M|}{\\sqrt{A^2+B^2+C^2}}$.",
        "Kiểm tra kỹ độ dài vectơ pháp tuyến ở mẫu số."
    ),
    "14.6|KC|do_dai_hinh_chieu_ah__multiple_choice_NB": hint3(
        "Hình chiếu vuông góc $H$ của $A$ lên $(P)$ có tính chất $AH \\perp (P)$.",
        "Do đó độ dài đoạn $AH$ chính là khoảng cách $d(A, (P))$.",
        "Áp dụng công thức khoảng cách mà không cần tìm tọa độ điểm $H$."
    ),
    "14.6|KC|cong_thuc_tong_quat__multiple_choice_NB": hint3(
        "Nhớ lại công thức tính khoảng cách từ điểm $M(x_0;y_0;z_0)$ đến mặt phẳng $(P): ax+by+cz+d=0$.",
        "Thay tọa độ $M$ vào tử số $|ax_0+by_0+cz_0+d|$, mẫu số là độ dài VTPT $\\sqrt{a^2+b^2+c^2}$.",
        "Tránh nhầm mẫu số lấy tọa độ điểm $M$ thay vì hệ số $(a;b;c)$ hoặc thiếu dấu căn."
    ),
    "14.6|KC|song_song_cach_deu_D_va_ABC__multiple_choice_TH": hint3(
        "Viết phương trình mặt phẳng $(ABC)$ theo đoạn chắn rồi đưa về dạng tổng quát.",
        "Vì $(P) \\parallel (ABC)$ và cách đều $D$ với $(ABC)$ nên $(P)$ đi qua trung điểm hoặc có hằng số tự do là trung bình cộng ứng với $D$ và $(ABC)$.",
        "Kiểm tra lại bằng cách tính $d(D, (P))$ và $d((P), (ABC))$ xem có bằng nhau không."
    ),
    "14.6|KC|song_song_cach_mp_k__multiple_choice_TH": hint3(
        "Mặt phẳng $(P) \\parallel (\\alpha)$ có dạng $Ax+By+Cz+c=0$ ($c \\neq D_{\\alpha}$).",
        "Lấy 1 điểm bất kỳ thuộc $(\\alpha)$ rồi dùng công thức $d(M, (P)) = k$ (hoặc $\\frac{|c - D_{\\alpha}|}{\\sqrt{A^2+B^2+C^2}} = k$).",
        "Nhớ loại bỏ nghiệm $c = D_{\\alpha}$ (vì khi đó hai mặt phẳng trùng nhau)."
    ),
}

# Hints cho các câu standalone có fallback key hoặc ID riêng
HINTS_BY_ID = {
    125110501: hint3(
        "Tìm một đường thẳng vuông góc với mặt phẳng $(ADD'A')$ trong hình lập phương.",
        "Cạnh $AB \\perp AD$ và $AB \\perp AA'$ nên $AB \\perp (ADD'A')$.",
        "Mọi vectơ nằm trên đường thẳng vuông góc với mặt phẳng đều là VTPT của mặt phẳng đó."
    ),
    125110401: hint3(
        "Mặt phẳng $(ABC)$ có cặp vectơ chỉ phương là $\\overrightarrow{AB}$ và $\\overrightarrow{AC}$.",
        "Tính tích có hướng $\\left[\\overrightarrow{AB}, \\overrightarrow{AC}\\right]$ để tìm một VTPT của $(ABC)$.",
        "Có thể rút gọn VTPT tìm được bằng cách chia cho ước chung."
    ),
    125111101: hint3(
        "Kiểm tra độc lập từng mệnh đề a), b), c), d) bằng cách tính $\\overrightarrow{AB}$ và $\\overrightarrow{AC}$.",
        "Hai vectơ vuông góc khi tích vô hướng bằng $0$; VTPT của $(ABC)$ cùng phương với $\\left[\\overrightarrow{AB}, \\overrightarrow{AC}\\right]$.",
        "Để kiểm tra $O \\in (ABC)$, viết phương trình $(ABC)$ hoặc kiểm tra $\\overrightarrow{OA}, \\overrightarrow{OB}, \\overrightarrow{OC}$ đồng phẳng."
    ),
    125120601: hint3(
        "Xác định điều kiện của phương trình mặt phẳng song song với trục $Oz$.",
        "Mặt phẳng song song với trục $Oz$ có VTPT vuông góc với $\\overrightarrow{k}=(0;0;1)$, nên phương trình khuyết ẩn $z$ và hệ số tự do $D \\neq 0$.",
        "Nếu $D = 0$ thì mặt phẳng sẽ chứa trục $Oz$ chứ không song song."
    ),
    125130101: hint3(
        "Mặt phẳng trung trực của đoạn $AB$ đi qua trung điểm $I$ của $AB$ và nhận $\\overrightarrow{AB}$ làm VTPT.",
        "Tính $I = \\left(\\frac{x_A+x_B}{2}; \\frac{y_A+y_B}{2}; \\frac{z_A+z_B}{2}\\right)$ và rút gọn $\\overrightarrow{AB}$.",
        "Kiểm tra lại dấu của $D$ sau khi khai triển."
    ),
    125130901: hint3(
        "Kiểm tra tuần tự từng ý từ tính $\\overrightarrow{AB}$, tìm VTPT $(ABC)$, viết phương trình $(ABC)$ đến kiểm tra điểm $O$.",
        "Dùng $\\left[\\overrightarrow{AB}, \\overrightarrow{AC}\\right]$ làm VTPT của $(ABC)$ rồi thay tọa độ $A$ viết phương trình.",
        "Điểm $O(0;0;0)$ thuộc mặt phẳng khi và chỉ khi hệ số tự do $D=0$."
    ),
    125130601: hint3(
        "Mặt phẳng cắt tia $Oy$ tại $C(0;b;0)$ ($b > 0$) tạo với $A, B$ tứ diện vuông $OABC$.",
        "Dùng công thức thể tích $V_{OABC} = \\frac{1}{6}OA\\cdot OB\\cdot OC = 2$ để tìm $b$, rồi viết PTMP đoạn chắn.",
        "Thay tọa độ $S(-1;6;m)$ vào phương trình $(P)$ vừa lập để giải ra $m$."
    ),
    125130701: hint3(
        "Mặt phẳng cắt các trục tại $A(a;0;0), B(0;b;0), C(0;0;c)$ với $|a|=k>0, |b|=|c|=2k$.",
        "Xét các bộ dấu của $(a, b, c)$ khi thay điểm $M(3;-4;5)$ vào $\\frac{x}{a}+\\frac{y}{b}+\\frac{z}{c}=1$.",
        "Mỗi giá trị $k > 0$ tìm được ứng với một mặt phẳng phân biệt thỏa mãn đề bài."
    ),
}


def main():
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
        pool.extend(ms)
        for lst in vs.values():
            pool.extend(lst)

    # 1. Sửa Oxy vs Oxyz và các fallback key thay số thuần túy
    re_oxy = re.compile(r"(?:\(|\\left\()Oxy(?:\)|\\right\))")
    re_oxz = re.compile(r"(?:\(|\\left\()Oxz(?:\)|\\right\))")
    re_oyz = re.compile(r"(?:\(|\\left\()Oyz(?:\)|\\right\))")

    for q in pool:
        qid = q["id"]
        qt = q.get("question_text", "")
        mat = q["material_id"]
        t = q["question_type"]
        d = q["difficulty"]

        # Fix 13-1 Oxy bug
        if mat == 12511 and ("14.1|MPTD|" in q.get("family_key", "")):
            if "đi qua điểm nào" in qt.lower() and re_oxy.search(qt):
                q["family_key"] = f"14.1|MPTD|diem_thuoc_oxy__{t}_{d}"
            elif "tập hợp tất cả các điểm" in qt.lower():
                q["family_key"] = f"14.1|MPTD|tap_hop_diem_mp__{t}_{d}"
                q["family_title"] = "Nhận diện tập hợp điểm tạo thành mặt phẳng"
                q["family_label"] = q["family_title"]
            elif "vectơ pháp tuyến" in qt.lower():
                for mp, fn in ((re_oxy, "oxy"), (re_oxz, "oxz"), (re_oyz, "oyz")):
                    if mp.search(qt):
                        q["family_key"] = f"14.1|MPTD|vtpt_{fn}__{t}_{d}"
                        q["family_title"] = f"VTPT của mặt phẳng tọa độ ({mp.pattern[-4:-1] if fn!='oxy' else 'Oxy'})"
                        q["family_title"] = f"VTPT của mặt phẳng tọa độ ({fn.capitalize()})"
                        q["family_label"] = q["family_title"]
            elif "phương trình" in qt.lower() and "tổng quát" not in qt.lower():
                for mp, fn in ((re_oxy, "oxy"), (re_oxz, "oxz"), (re_oyz, "oyz")):
                    if mp.search(qt):
                        q["family_key"] = f"14.1|MPTD|pt_{fn}__{t}_{d}"
                        q["family_title"] = f"Phương trình mặt phẳng tọa độ ({fn.capitalize()})"
                        q["family_label"] = q["family_title"]

        # Fix 13-4 Oxy bug
        if mat == 12514 and str(qid).startswith("1251403"):
            if re_oxy.search(qt):
                q["family_key"] = f"14.4|SS|song_song_oxy__{t}_{d}"
            elif re_oxz.search(qt):
                q["family_key"] = f"14.4|SS|song_song_oxz__{t}_{d}"
            elif re_oyz.search(qt):
                q["family_key"] = f"14.4|SS|song_song_oyz__{t}_{d}"
            else:
                q["family_key"] = f"14.4|SS|song_song_mp_tong_quat__{t}_{d}"
                q["family_title"] = "PTMP qua 1 điểm và song song mp tổng quát"
                q["family_label"] = q["family_title"]

        # Fix 13-6 Oxy bug
        if mat == 12516 and str(qid).startswith("1251602"):
            if re_oxy.search(qt):
                q["family_key"] = f"14.6|KC|den_oxy__{t}_{d}"
            elif re_oxz.search(qt):
                q["family_key"] = f"14.6|KC|den_oxz__{t}_{d}"
            elif r"\dfrac{x}" in qt:
                q["family_key"] = f"14.6|KC|den_doan_chan__{t}_{d}"
            elif "hình chiếu" in qt.lower():
                q["family_key"] = f"14.6|KC|do_dai_hinh_chieu_ah__{t}_{d}"
            elif "ax + by + cz + d" in qt:
                q["family_key"] = f"14.6|KC|cong_thuc_tong_quat__{t}_{d}"
            elif "qua $o$" in qt.lower().replace(" ", ""):
                q["family_key"] = f"14.6|KC|viet_pt_roi_tinh_kc__{t}_{d}"
            else:
                q["family_key"] = f"14.6|KC|diem_den_pttq__{t}_{d}"
                q["family_title"] = "Tính khoảng cách từ điểm đến mp (PTTQ)"
                q["family_label"] = q["family_title"]

        # Gom lại các biến thể thay số thuần túy bị tách nhầm
        if str(qid).startswith("1251202"):
            q["family_key"] = f"14.2|O|qua_goc_toa_do__{t}_{d}"
        elif str(qid).startswith("1251209"):
            q["family_key"] = f"14.2|CAPVTCP|chua_ab_song_song_cd__{t}_{d}"
        elif str(qid).startswith("1251303"):
            q["family_key"] = f"14.3|HINHCHIEU|hinh_chieu_3_truc__{t}_{d}"
        elif str(qid).startswith("1251406"):
            q["family_key"] = f"14.4|VG|qua_2_diem_vuong_goc_mp_tln__{t}_{d}"
        elif str(qid).startswith("1251603"):
            q["family_key"] = f"14.6|KC|hai_mp_song_song_tn__{t}_{d}"
        elif str(qid).startswith("1251609"):
            q["family_key"] = f"14.6|KC|diem_den_mp_toa_do_tln__{t}_{d}"

        # Sửa rò rỉ Góc Bài 16 trong hints của 13-7
        if isinstance(q.get("pedagogical_hints"), list):
            for h in q["pedagogical_hints"]:
                c = h.get("content", "")
                c = c.replace(
                    "tính khoảng cách hoặc góc giữa mặt phẳng với mặt phẳng/trục tọa độ",
                    "xét vị trí tương đối (song song, vuông góc) và tính khoảng cách",
                )
                c = c.replace(
                    "khoảng cách và góc (lưu ý $\\sin $ góc giữa trục và mặt phẳng hay $\\cos$ góc giữa hai mặt phẳng)",
                    "điều kiện song song/vuông góc và công thức khoảng cách từ điểm đến mặt phẳng",
                )
                h["content"] = polish_latex(c)

    # Nhóm lại theo material_id và Family
    by_mat = defaultdict(list)
    for q in pool:
        by_mat[q["material_id"]].append(q)

    added_hints = 0
    for mat_id, (path, txt, m_start, m_end, v_start, v_end) in files_meta.items():
        items = by_mat[mat_id]
        fam_groups = defaultdict(list)
        for q in items:
            grp_key = (q["material_id"], q.get("cluster_key", ""), q["question_type"], q["difficulty"], q["family_key"])
            fam_groups[grp_key].append(q)

        masters = []
        variants = {}
        for _, grp in fam_groups.items():
            grp.sort(key=lambda x: (0 if x.get("is_master") and isinstance(x.get("pedagogical_hints"), list) and len(x.get("pedagogical_hints", [])) >= 2 else 1, x["id"]))
            m = grp[0]
            m["is_master"] = True
            m["family_id"] = m["id"]
            m["variant_count"] = len(grp) - 1

            # Bổ sung hints nếu thiếu hoặc < 2 nấc
            hs = m.get("pedagogical_hints")
            if not isinstance(hs, list) or len(hs) < 2:
                if m["id"] in HINTS_BY_ID:
                    m["pedagogical_hints"] = HINTS_BY_ID[m["id"]]
                elif m["family_key"] in HINTS_MAP:
                    m["pedagogical_hints"] = HINTS_MAP[m["family_key"]]
                else:
                    raise RuntimeError(f"Chưa có hint cho Master #{m['id']} ({m['family_key']})")
                added_hints += 1

            masters.append(m)
            if len(grp) > 1:
                vlist = []
                for v in grp[1:]:
                    v["is_master"] = False
                    v["family_id"] = m["id"]
                    v.pop("variant_count", None)
                    vlist.append(v)
                variants[str(m["id"])] = vlist

        m_str = json.dumps(masters, ensure_ascii=False, indent=4)
        v_str = json.dumps(variants, ensure_ascii=False, indent=4)
        if v_start > m_start:
            new_txt = txt[:v_start] + v_str + txt[v_end:]
            new_txt = new_txt[:m_start] + m_str + new_txt[m_end:]
        else:
            new_txt = txt[:m_start] + m_str + txt[m_end:]
            new_txt = new_txt[:v_start] + v_str + new_txt[v_end:]
        open(path, "w", encoding="utf-8").write(new_txt)

    print(f"DONE_HINTS: added_or_upgraded={added_hints}")


if __name__ == "__main__":
    main()
