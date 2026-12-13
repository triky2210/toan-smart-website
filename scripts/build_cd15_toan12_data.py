# -*- coding: utf-8 -*-
"""
Build js/nhch12-cd15-data.js (Bài 15: Phương trình đường thẳng trong không gian - Toán 12)
và cập nhật scripts/deferred_bai16_17_questions.json (thêm 12 câu Bài 16-17 từ PDF).
"""

import json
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
from cd15_toan12_part1 import get_part1_questions
from cd15_toan12_part2 import get_part2_questions

OUT_JS = "js/nhch12-cd15-data.js"
DEFERRED_PATH = "scripts/deferred_bai16_17_questions.json"

M_META = {
    "12521": {"lesson_id": 1252, "topic_id": 1501, "topic_code": "15.1"},
    "12522": {"lesson_id": 1252, "topic_id": 1502, "topic_code": "15.2"},
    "12523": {"lesson_id": 1252, "topic_id": 1503, "topic_code": "15.3"},
    "12524": {"lesson_id": 1252, "topic_id": 1504, "topic_code": "15.4"},
    "12525": {"lesson_id": 1252, "topic_id": 1505, "topic_code": "15.5"},
    "12526": {"lesson_id": 1252, "topic_id": 1506, "topic_code": "15.6"},
    "12527": {"lesson_id": 1252, "topic_id": 1507, "topic_code": "15.7"},
}


def hint3(h1: str, h2: str, h3: str) -> list:
    return [
        {"title": "Định hướng & Phương pháp giải", "content": polish_latex(h1)},
        {"title": "Công thức / Bước khởi đầu", "content": polish_latex(h2)},
        {"title": "Lưu ý bẫy & Mẹo kiểm tra", "content": polish_latex(h3)},
    ]


CLUSTERS = {
    # 15.1
    "15_1_vtcp_pt": [
        "Đọc VTCP từ phương trình chính tắc & tham số",
        "Xác định vectơ chỉ phương từ mẫu số chính tắc hoặc hệ số của tham số t",
        hint3(
            "Xác định dạng phương trình của đường thẳng (chính tắc hay tham số) để đọc hệ số tương ứng.",
            "Với $\\dfrac{x-x_0}{a}=\\dfrac{y-y_0}{b}=\\dfrac{z-z_0}{c}$ thì VTCP là $(a;b;c)$; với tham số thì là hệ số của $t$.",
            "Nếu tử số có dạng $m-x$ hoặc $m-y$, cần đổi dấu cả tử và mẫu để đưa về chuẩn $x-x_0$. Mọi vectơ $k\\overrightarrow{u}$ ($k\\ne 0$) đều là VTCP."
        ),
    ],
    "15_1_vtcp_hh": [
        "Tìm VTCP từ 2 điểm, trung tuyến hoặc vuông góc mặt phẳng",
        "Sử dụng vectơ nối 2 điểm hoặc vectơ pháp tuyến của mặt phẳng vuông góc",
        hint3(
            "Xác định đường thẳng song song, đi qua hai điểm hay vuông góc với mặt phẳng nào.",
            "Đường thẳng qua $A, B$ nhận $\\overrightarrow{AB}$ làm VTCP; đường thẳng vuông góc với $(P)$ nhận $\\overrightarrow{n}_P$ làm VTCP.",
            "Có thể rút gọn tọa độ vectơ chỉ phương bằng cách chia cho hằng số $k\\ne 0$."
        ),
    ],
    "15_1_convert": [
        "Chuyển đổi giữa phương trình tham số, chính tắc & trục tọa độ",
        "Đọc điểm đi qua và VTCP rồi chuyển đổi dạng phương trình tương ứng",
        hint3(
            "Đọc một điểm đi qua $M(x_0;y_0;z_0)$ và một vectơ chỉ phương $\\overrightarrow{u}=(a;b;c)$ từ phương trình đã cho.",
            "Chú ý một đường thẳng có vô số điểm đi qua (cho $t$ một giá trị khác nhau) và vô số VTCP $k\\overrightarrow{u}$.",
            "Nếu một thành phần của $\\overrightarrow{u}$ bằng $0$, không viết phương trình chính tắc với mẫu bằng $0$."
        ),
    ],
    "15_1_diem": [
        "Điểm thuộc, không thuộc đường thẳng & tham số",
        "Thay tọa độ điểm vào phương trình đường thẳng để kiểm tra hoặc giải hệ tìm t",
        hint3(
            "Thay lần lượt tọa độ $(x;y;z)$ của điểm vào phương trình chính tắc hoặc tham số của đường thẳng.",
            "Điểm thuộc đường thẳng khi ba tỉ số ở phương trình chính tắc bằng nhau (hoặc tồn tại duy nhất $t$ thỏa mãn cả 3 phương trình tham số).",
            "Với phương trình tham số, ứng với $t=0$ ta đọc được ngay điểm $(x_0;y_0;z_0)$."
        ),
    ],
    # 15.2
    "15_2_vtcp": [
        "Viết PTĐT qua 1 điểm biết vectơ chỉ phương",
        "Áp dụng trực tiếp công thức phương trình chính tắc hoặc tham số",
        hint3(
            "Xác định điểm đi qua $M(x_0;y_0;z_0)$ và vectơ chỉ phương $\\overrightarrow{u}=(a;b;c)$.",
            "Phương trình chính tắc: $\\dfrac{x-x_0}{a}=\\dfrac{y-y_0}{b}=\\dfrac{z-z_0}{c}$; tham số: $x=x_0+at, y=y_0+bt, z=z_0+ct$.",
            "Kiểm tra kỹ dấu của $x_0, y_0, z_0$ khi lắp vào công thức $x-x_0$, đồng thời có thể rút gọn $\\overrightarrow{u}$."
        ),
    ],
    "15_2_2diem_ss": [
        "Viết PTĐT qua 2 điểm hoặc song song đường thẳng, trục tọa độ",
        "Lấy VTCP từ vectơ nối 2 điểm hoặc VTCP của đường thẳng song song",
        hint3(
            "Xác định một điểm đi qua và một vectơ chỉ phương từ giả thiết song song hoặc hai điểm.",
            "Nếu $d$ qua $A, B$ thì $\\overrightarrow{u}=\\overrightarrow{AB}$; nếu $d\\parallel \\Delta$ thì $\\overrightarrow{u}_d=\\overrightarrow{u}_\\Delta$; song song $Oy$ thì $\\overrightarrow{j}=(0;1;0)$.",
            "Nếu đáp án không dùng điểm $A$ hay $B$, hãy thử cho $t$ một giá trị nguyên nhỏ để tìm điểm tương đương trên đường thẳng."
        ),
    ],
    "15_2_vg_mp": [
        "Viết PTĐT qua 1 điểm và vuông góc mặt phẳng",
        "Đường thẳng vuông góc với mặt phẳng $(P)$ nhận VTPT của $(P)$ làm VTCP",
        hint3(
            "Đọc vectơ pháp tuyến $\\overrightarrow{n}_P$ của mặt phẳng $(P)$.",
            "Vì $d\\perp (P)$ nên $d$ nhận $\\overrightarrow{u}_d=\\overrightarrow{n}_P$ làm VTCP.",
            "Kiểm tra xem điểm đã cho $M$ có thuộc đường thẳng ở các phương án bằng cách giải nhanh hệ tìm $t$."
        ),
    ],
    "15_2_tich_co_huong": [
        "Viết PTĐT dùng tích có hướng (vuông góc 2 đường / song song 2 mặt)",
        "Tính tích có hướng của hai vectơ pháp tuyến/chỉ phương để tìm VTCP",
        hint3(
            "Xác định hai vectơ cùng có giá vuông góc với đường thẳng cần tìm.",
            "Lấy tích có hướng $[\\overrightarrow{v}_1,\\overrightarrow{v}_2]$ làm vectơ chỉ phương của đường thẳng.",
            "Tính cẩn thận từng tọa độ của tích có hướng và rút gọn tỉ lệ nếu cần."
        ),
    ],
    # 15.3
    "15_3_vttd_dd": [
        "Vị trí tương đối & giao điểm hai đường thẳng",
        "Kiểm tra tính cùng phương của hai VTCP, tính tích hỗn tạp hoặc giải hệ giao điểm",
        hint3(
            "Đọc điểm đi qua $M_1, M_2$ và hai VTCP $\\overrightarrow{u}_1, \\overrightarrow{u}_2$ của hai đường thẳng.",
            "Nếu $\\overrightarrow{u}_1\\parallel \\overrightarrow{u}_2$: xét $M_1\\in d_2$ (trùng) hoặc $M_1\\notin d_2$ (song song). Nếu không cùng phương: giải hệ tìm giao điểm (hoặc xét $[\\overrightarrow{u}_1,\\overrightarrow{u}_2]\\cdot\\overrightarrow{M_1M_2}=0$).",
            "Hai đường thẳng vuông góc khi $\\overrightarrow{u}_1\\cdot\\overrightarrow{u}_2=0$ (có thể cắt nhau hoặc chéo nhau)."
        ),
    ],
    "15_3_tham_so_dd": [
        "Tìm tham số để hai đường thẳng song song, trùng, cắt nhau",
        "Thiết lập điều kiện cùng phương của VTCP hoặc điều kiện có nghiệm duy nhất của hệ giao điểm",
        hint3(
            "Viết rõ điều kiện hình học tương ứng với vị trí tương đối đề bài yêu cầu.",
            "Song song/trùng nhau: $\\overrightarrow{u}_1\\parallel \\overrightarrow{u}_2$ và kiểm tra $M_1\\in d_2$ hay $M_1\\notin d_2$. Cắt nhau: giải hệ hai phương trình không chứa tham số trước rồi thế vào phương trình còn lại.",
            "Khi giải điều kiện cắt nhau, nhớ kiểm tra lại hai VTCP không cùng phương."
        ),
    ],
    "15_3_vttd_dm": [
        "Giao điểm & vị trí tương đối giữa đường thẳng và mặt phẳng",
        "Thay phương trình tham số của đường thẳng vào phương trình mặt phẳng",
        hint3(
            "Đọc VTCP $\\overrightarrow{u}_d$, điểm $M\\in d$ và VTPT $\\overrightarrow{n}_P$ của mặt phẳng $(P)$.",
            "Tính $\\overrightarrow{u}_d\\cdot\\overrightarrow{n}_P$: nếu khác $0$ thì cắt nhau; nếu bằng $0$ thì kiểm tra $M\\in (P)$ (nằm trong) hoặc $M\\notin (P)$ (song song).",
            "Để tìm giao điểm, đưa $d$ về dạng tham số $(x(t); y(t); z(t))$ rồi thế vào phương trình $(P)$ giải $t$."
        ),
    ],
    "15_3_tham_so_dm": [
        "Tìm tham số để đường thẳng vuông góc, nằm trong hoặc song song mặt phẳng",
        "Áp dụng điều kiện cùng phương/vuông góc giữa VTCP và VTPT kết hợp điểm thuộc mặt phẳng",
        hint3(
            "Chuyển quan hệ giữa $d$ và $(P)$ thành điều kiện giữa $\\overrightarrow{u}_d$, $M\\in d$ và $\\overrightarrow{n}_P$.",
            "Vuông góc: $\\overrightarrow{u}_d\\parallel \\overrightarrow{n}_P$. Nằm trong: $\\overrightarrow{u}_d\\cdot\\overrightarrow{n}_P=0$ và $M\\in (P)$. Song song: $\\overrightarrow{u}_d\\cdot\\overrightarrow{n}_P=0$ và $M\\notin (P)$.",
            "Đừng quên điều kiện $M\\notin (P)$ khi tìm tham số để đường thẳng song song với mặt phẳng."
        ),
    ],
    # 15.4
    "15_4_hc_dd": [
        "Hình chiếu vuông góc & điểm đối xứng qua đường thẳng",
        "Tham số hóa hình chiếu $H\\in d$ và dùng điều kiện $\\overrightarrow{MH}\\cdot\\overrightarrow{u}_d=0$",
        hint3(
            "Tham số hóa tọa độ hình chiếu $H(x(t);y(t);z(t))$ thuộc đường thẳng $d$.",
            "Giải phương trình $\\overrightarrow{MH}\\cdot\\overrightarrow{u}_d=0$ để tìm $t$ và suy ra tọa độ $H$.",
            "Nếu tìm điểm đối xứng $M'$ qua $d$, áp dụng công thức trung điểm $M'=2H-M$."
        ),
    ],
    "15_4_hc_mp": [
        "Hình chiếu vuông góc & điểm đối xứng qua mặt phẳng",
        "Viết đường thẳng qua điểm vuông góc với mặt phẳng rồi tìm giao điểm",
        hint3(
            "Lập phương trình tham số đường thẳng $\\Delta$ đi qua điểm đã cho và nhận $\\overrightarrow{n}_P$ làm VTCP.",
            "Tìm giao điểm $H=\\Delta\\cap (P)$ bằng cách thế vào phương trình $(P)$.",
            "Để tìm hình chiếu của đường thẳng $d$ lên $(P)$ (khi $d$ cắt $(P)$ tại $I$), chỉ cần tìm thêm hình chiếu $A'$ của một điểm $A\\in d$ rồi nối $IA'$."
        ),
    ],
    "15_4_kc_diem": [
        "Khoảng cách từ điểm đến đường thẳng & đường thẳng song song mặt phẳng",
        "Áp dụng công thức $d(M,d)=\\dfrac{|[\\overrightarrow{u}_d,\\overrightarrow{AM}]|}{|\\overrightarrow{u}_d|}$",
        hint3(
            "Chọn một điểm $A$ bất kì trên đường thẳng $d$ và đọc VTCP $\\overrightarrow{u}_d$.",
            "Tính tích có hướng $[\\overrightarrow{u}_d,\\overrightarrow{AM}]$ rồi chia độ dài của nó cho $|\\overrightarrow{u}_d|$.",
            "Với khoảng cách giữa $d\\parallel (P)$, lấy một điểm $M\\in d$ bất kì rồi tính $d(M,(P))$."
        ),
    ],
    "15_4_kc_cheo": [
        "Khoảng cách & độ dài đoạn vuông góc chung hai đường thẳng chéo nhau",
        "Áp dụng công thức $d(d_1,d_2)=\\dfrac{|[\\overrightarrow{u}_1,\\overrightarrow{u}_2]\\cdot\\overrightarrow{M_1M_2}|}{|[\\overrightarrow{u}_1,\\overrightarrow{u}_2]|}$",
        hint3(
            "Đọc điểm đi qua $M_1\\in d_1$, $M_2\\in d_2$ và hai VTCP $\\overrightarrow{u}_1, \\overrightarrow{u}_2$.",
            "Tính tích có hướng $[\\overrightarrow{u}_1,\\overrightarrow{u}_2]$ rồi lấy trị tuyệt đối tích vô hướng với $\\overrightarrow{M_1M_2}$ chia cho $|[\\overrightarrow{u}_1,\\overrightarrow{u}_2]|$.",
            "Độ dài đoạn vuông góc chung của hai đường thẳng chéo nhau chính bằng khoảng cách giữa chúng."
        ),
    ],
    # 15.5
    "15_5_cat_vg": [
        "Viết PTĐT cắt đường thẳng/trục tọa độ thỏa điều kiện vuông góc hoặc song song",
        "Tham số hóa giao điểm rồi giải điều kiện tích vô hướng bằng 0",
        hint3(
            "Gọi $B$ là giao điểm của đường thẳng cần tìm với đường thẳng (hoặc trục tọa độ) đã cho và tham số hóa $B$ theo 1 ẩn $t$.",
            "Tính vectơ $\\overrightarrow{AB}$, sau đó sử dụng điều kiện vuông góc $\\overrightarrow{AB}\\cdot\\overrightarrow{u}=0$ (hoặc song song $\\overrightarrow{AB}\\cdot\\overrightarrow{n}_P=0$) để tìm $t$.",
            "Sau khi tìm được $B$, viết phương trình đường thẳng đi qua hai điểm $A, B$."
        ),
    ],
    "15_5_cat_2d": [
        "Viết PTĐT cắt 2 đường thẳng & đường vuông góc chung",
        "Tham số hóa 2 điểm $A\\in d_1$, $B\\in d_2$ theo $t_1, t_2$ rồi giải hệ điều kiện",
        hint3(
            "Tham số hóa tọa độ hai giao điểm $A\\in d_1$ (theo $t_1$) và $B\\in d_2$ (theo $t_2$).",
            "Lập hệ phương trình từ điều kiện trung điểm (nếu có) hoặc $\\overrightarrow{AB}$ cùng phương $\\overrightarrow{n}_P$ hoặc $\\overrightarrow{AB}\\perp \\overrightarrow{u}_1, \\overrightarrow{AB}\\perp \\overrightarrow{u}_2$.",
            "Kiểm tra lại tọa độ $A, B$ sau khi giải hệ trước khi viết phương trình đường thẳng."
        ),
    ],
    "15_5_giao_tuyen_hh": [
        "Giao tuyến hai mặt phẳng, đường cao tam giác & đường thẳng cách đều",
        "Tìm điểm chung của hai mặt phẳng và lấy tích có hướng hai VTPT làm VTCP",
        hint3(
            "Với giao tuyến hai mặt phẳng, VTCP là $[\\overrightarrow{n}_1,\\overrightarrow{n}_2]$ và chọn một điểm chung thỏa mãn cả hai phương trình.",
            "Với đường cao tam giác $ABC$ kẻ từ $B$: đường cao nằm trong $(ABC)$ và vuông góc $AC$ nên có VTCP là $[\\overrightarrow{AC},\\overrightarrow{n}_{ABC}]$.",
            "Với tập hợp điểm cách đều $A, B$ trên $(P)$: đó là giao tuyến của $(P)$ và mặt phẳng trung trực của $AB$."
        ),
    ],
    # 15.6
    "15_6_ds_tong_hop": [
        "Đúng/Sai tổng hợp về phương trình đường thẳng",
        "Kiểm tra độc lập từng mệnh đề về VTCP, điểm thuộc, vị trí tương đối và hình chiếu",
        hint3(
            "Đọc kỹ điểm đi qua và VTCP của các đường thẳng, VTPT của mặt phẳng trước khi xét từng ý.",
            "Xử lý độc lập từng ý a), b), c), d) bằng cách thay tọa độ, tính tích vô hướng hoặc giải hệ giao điểm.",
            "Kiểm tra kỹ dấu của $x_0, y_0, z_0$ và tránh nhầm lẫn giữa cắt nhau với chéo nhau."
        ),
    ],
    "15_6_thuc_te": [
        "Bài toán thực tế mô hình hóa bằng đường thẳng Oxyz",
        "Thiết lập phương trình tham số quỹ đạo chuyển động hoặc áp dụng công thức khoảng cách",
        hint3(
            "Xác định mô hình hình học tương ứng: giao điểm tia sáng với mặt phẳng, thời điểm đạt độ cao $z$, hay khoảng cách đến đường thẳng.",
            "Viết phương trình tham số theo thời gian $t$ (với điểm xuất phát $A$ và vectơ vận tốc $\\overrightarrow{v}$) rồi giải phương trình theo yêu cầu.",
            "Kiểm tra kỹ đơn vị đo và quy tắc làm tròn kết quả ở câu Trả lời ngắn."
        ),
    ],
    # 15.7 (ĐGNL)
    "15_7_diem_do_dai_kc": [
        "Tìm điểm thuộc đường thẳng thỏa điều kiện độ dài, khoảng cách, trung điểm",
        "Tham số hóa điểm trên đường thẳng theo $t$ rồi giải phương trình bậc 1 hoặc bậc 2",
        hint3(
            "Tham số hóa tọa độ điểm cần tìm thuộc đường thẳng $d$ theo một tham số $t$.",
            "Biểu diễn điều kiện độ dài, khoảng cách hoặc trung điểm theo $t$ và giải phương trình.",
            "Đối chiếu điều kiện ràng buộc của đề bài (hoành độ dương, tung độ không âm, cao độ dương) để loại nghiệm ngoại lai."
        ),
    ],
    "15_7_diem_tam_giac": [
        "Tìm điểm thuộc đường thẳng thỏa điều kiện tam giác (cân, đều, diện tích)",
        "Tham số hóa đỉnh thuộc đường thẳng và sử dụng công thức độ dài hoặc diện tích tích có hướng",
        hint3(
            "Tham số hóa đỉnh nằm trên đường thẳng $d$ theo tham số $t$.",
            "Với tam giác cân tại $P$: giải $PM^2=PN^2$; với diện tích: giải $\\dfrac{1}{2}|[\\overrightarrow{AB},\\overrightarrow{AC}]|=S$; với tam giác đều: liên hệ cạnh và đường cao $MH=d(M,d)$.",
            "Kiểm tra lại xem 3 điểm có thẳng hàng hay không trước khi kết luận."
        ),
    ],
    "15_7_cuc_tri_d": [
        "Cực trị hình học cho điểm di động trên đường thẳng",
        "Tham số hóa điểm $M\\in d$ đưa biểu thức về tam thức bậc hai theo $t$",
        hint3(
            "Tham số hóa $M(x(t);y(t);z(t))$ thuộc đường thẳng $d$.",
            "Thay vào biểu thức $MA^2+MB^2$, $|\\overrightarrow{MA}-k\\overrightarrow{MB}|$ hoặc $\\overrightarrow{MA}\\cdot\\overrightarrow{MB}$ để thu được tam thức bậc hai $at^2+bt+c$.",
            "Tách thành $a(t-t_0)^2+m$ (hoặc tìm đỉnh parabol $t_0=-\\dfrac{b}{2a}$) để suy ra giá trị nhỏ nhất."
        ),
    ],
    "15_7_cuc_tri_mp": [
        "Cực trị khoảng cách & tâm tỉ cự cho điểm di động trên mặt phẳng (Ôn thi ĐGNL)",
        "Dùng đối xứng qua mặt phẳng (với $MA+MB$, $|MA-MB|$) hoặc điểm tâm tỉ cự $I$ kết hợp hình chiếu",
        hint3(
            "Kiểm tra vị trí tương đối của $A, B$ so với $(P)$ bằng cách xét dấu $f(A)\\cdot f(B)$ (với bài $MA+MB$ hoặc $|MA-MB|$).",
            "Với biểu thức $\\alpha MA^2+\\beta MB^2$ hoặc $|\\alpha\\overrightarrow{MA}+\\beta\\overrightarrow{MB}|$, tìm điểm $I$ thỏa $\\alpha\\overrightarrow{IA}+\\beta\\overrightarrow{IB}=\\overrightarrow{0}$ để đưa về $MI$ nhỏ nhất.",
            "Điểm $M\\in (P)$ làm $MI$ nhỏ nhất chính là hình chiếu vuông góc của $I$ lên mặt phẳng $(P)$."
        ),
    ],
}


DEFERRED_NEW = [
    {
        "id": 1253001, "material_id": 12531, "deferred_target": "Bai 16 - Goc Oxyz",
        "question_type": "multiple_choice", "difficulty": "TH",
        "question_text": "Trong không gian với hệ tọa độ $Oxyz$, cho mặt phẳng $(P): x+2y+2z-7=0$ và đường thẳng $d:\\dfrac{x-1}{2}=\\dfrac{y+1}{2}=\\dfrac{z+2}{1}$. Gọi $I$ là giao điểm của $d$ và $(P)$. Tính khoảng cách từ điểm $M$ thuộc $d$ đến $(P)$, biết $IM=9$.",
        "options": ["A. $3\\sqrt{2}$.", "B. $2\\sqrt{5}$.", "C. $\\sqrt{15}$.", "D. $8$."],
        "correct_option": 3,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $d$ có VTCP $\\overrightarrow{u}_d=(2;2;1)$, $(P)$ có VTPT $\\overrightarrow{n}_P=(1;2;2)$.</p><p>Gọi $\\alpha$ là góc giữa $d$ và $(P)$, ta có $\\sin\\alpha=|\\cos(\\overrightarrow{u}_d,\\overrightarrow{n}_P)|=\\dfrac{|2+4+2|}{3\\cdot 3}=\\dfrac{8}{9}$.</p><p>Do đó $d(M,(P))=IM\\cdot\\sin\\alpha=9\\cdot\\dfrac{8}{9}=8$.</p>",
    },
    {
        "id": 1253002, "material_id": 12531, "deferred_target": "Bai 16 - Goc Oxyz",
        "question_type": "multiple_choice", "difficulty": "NB",
        "question_text": "Trong không gian với hệ tọa độ $Oxyz$, góc giữa hai đường thẳng $d_1:\\begin{cases} x=-t \\\\ y=-1+4t \\\\ z=3t \\end{cases}$ và $d_2:\\dfrac{x}{1}=\\dfrac{y+8}{-4}=\\dfrac{z+3}{-3}$ bằng",
        "options": ["A. $0^\\circ$.", "B. $30^\\circ$.", "C. $90^\\circ$.", "D. $180^\\circ$."],
        "correct_option": 0,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Đường thẳng $d_1$ có VTCP $\\overrightarrow{u}_1=(-1;4;3)$, $d_2$ có VTCP $\\overrightarrow{u}_2=(1;-4;-3)=-\\overrightarrow{u}_1$ nên hai đường thẳng song song hoặc trùng nhau. Vậy góc giữa chúng bằng $0^\\circ$.</p>",
    },
    {
        "id": 1253003, "material_id": 12531, "deferred_target": "Bai 16 - Goc Oxyz",
        "question_type": "multiple_choice", "difficulty": "NB",
        "question_text": "Trong không gian $Oxyz$, góc giữa hai đường thẳng $d_1:\\dfrac{x-1}{-2}=\\dfrac{y+2}{1}=\\dfrac{z-3}{2}$ và $d_2:\\dfrac{x+3}{1}=\\dfrac{y-1}{1}=\\dfrac{z+2}{-4}$ bằng",
        "options": ["A. $30^\\circ$.", "B. $45^\\circ$.", "C. $60^\\circ$.", "D. $135^\\circ$."],
        "correct_option": 1,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Ta có $\\cos(d_1,d_2)=\\dfrac{|-2\\cdot 1+1\\cdot 1+2\\cdot(-4)|}{\\sqrt{4+1+4}\\cdot\\sqrt{1+1+16}}=\\dfrac{9}{3\\cdot 3\\sqrt{2}}=\\dfrac{\\sqrt{2}}{2}\\Rightarrow (d_1,d_2)=45^\\circ$.</p>",
    },
    {
        "id": 1253004, "material_id": 12531, "deferred_target": "Bai 16 - Goc Oxyz",
        "question_type": "multiple_choice", "difficulty": "TH",
        "question_text": "Trong không gian với hệ tọa độ $Oxyz$, cho hai đường thẳng $d_1:\\begin{cases} x=-1+t \\\\ y=-\\sqrt{2}t \\\\ z=2+t \\end{cases}$ và $d_2:\\begin{cases} x=2+t \\\\ y=1+\\sqrt{2}t \\\\ z=2+mt \\end{cases}$. Để hai đường thẳng hợp với nhau một góc bằng $60^\\circ$ thì giá trị của $m$ bằng",
        "options": ["A. $m=1$.", "B. $m=-1$.", "C. $m=\\dfrac{1}{2}$.", "D. $m=-\\dfrac{1}{2}$."],
        "correct_option": 1,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Ta có $\\cos 60^\\circ=\\dfrac{|1-2+m|}{2\\sqrt{m^2+3}}=\\dfrac{1}{2}\\Leftrightarrow |m-1|=\\sqrt{m^2+3}\\Leftrightarrow -2m+1=3\\Leftrightarrow m=-1$.</p>",
    },
    {
        "id": 1253005, "material_id": 12531, "deferred_target": "Bai 16 - Goc Oxyz",
        "question_type": "multiple_choice", "difficulty": "TH",
        "question_text": "Trong không gian với hệ tọa độ $Oxyz$, cho đường thẳng $d:\\begin{cases} x=6+5t \\\\ y=2+t \\\\ z=1 \\end{cases}$ và mặt phẳng $(P): 3x-2y+1=0$. Góc hợp bởi giữa đường thẳng $d$ và mặt phẳng $(P)$ bằng",
        "options": ["A. $30^\\circ$.", "B. $45^\\circ$.", "C. $60^\\circ$.", "D. $90^\\circ$."],
        "correct_option": 1,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Gọi $\\varphi$ là góc giữa $d$ và $(P)$, với $\\overrightarrow{u}_d=(5;1;0)$ và $\\overrightarrow{n}_P=(3;-2;0)$. Ta có $\\sin\\varphi=\\dfrac{|15-2|}{\\sqrt{26}\\cdot\\sqrt{13}}=\\dfrac{13}{13\\sqrt{2}}=\\dfrac{\\sqrt{2}}{2}\\Rightarrow \\varphi=45^\\circ$.</p>",
    },
    {
        "id": 1253006, "material_id": 12531, "deferred_target": "Bai 16 - Goc Oxyz",
        "question_type": "multiple_choice", "difficulty": "TH",
        "question_text": "Trong không gian với hệ tọa độ $Oxyz$, cho đường thẳng $\\Delta:\\dfrac{x-1}{2}=\\dfrac{y+1}{-1}=\\dfrac{z}{2}$ và mặt phẳng $(\\alpha): x+y-z-2=0$. Cosin của góc tạo bởi đường thẳng $\\Delta$ và mặt phẳng $(\\alpha)$ bằng",
        "options": ["A. $-\\dfrac{\\sqrt{78}}{9}$.", "B. $-\\dfrac{\\sqrt{3}}{9}$.", "C. $\\dfrac{\\sqrt{3}}{9}$.", "D. $\\dfrac{\\sqrt{78}}{9}$."],
        "correct_option": 3,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Ta có $\\sin(\\Delta,(\\alpha))=\\dfrac{|2-1-2|}{\\sqrt{4+1+4}\\cdot\\sqrt{1+1+1}}=\\dfrac{1}{3\\sqrt{3}}=\\dfrac{\\sqrt{3}}{9}\\Rightarrow \\cos(\\Delta,(\\alpha))=\\sqrt{1-\\dfrac{3}{81}}=\\dfrac{\\sqrt{78}}{9}$.</p>",
    },
    {
        "id": 1254001, "material_id": 12541, "deferred_target": "Bai 17 - Mat cau Oxyz",
        "question_type": "multiple_choice", "difficulty": "VD",
        "question_text": "Trong không gian với hệ tọa độ $Oxyz$, cho hai đường thẳng $d:\\dfrac{x-2}{1}=\\dfrac{y}{2}=\\dfrac{z-1}{-1}$, $\\Delta:\\dfrac{x}{1}=\\dfrac{y}{1}=\\dfrac{z-1}{-1}$ và mặt cầu $(S): (x+1)^2+(y-1)^2+(z+2)^2=2$. Phương trình nào dưới đây là phương trình của một mặt phẳng tiếp xúc với $(S)$ và song song với $d, \\Delta$?",
        "options": ["A. $y+z+3=0$.", "B. $x+z+1=0$.", "C. $x+y+1=0$.", "D. $x+z-1=0$."],
        "correct_option": 1,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Mặt cầu $(S)$ có tâm $I(-1;1;-2)$, bán kính $R=\\sqrt{2}$. VTPT của $(P)$ là $\\overrightarrow{n}=[\\overrightarrow{u}_d,\\overrightarrow{u}_\\Delta]=(-1;0;-1)=-(1;0;1)$, nên $(P): x+z+D=0$.</p><p>Do $d(I,(P))=R\\Leftrightarrow \\dfrac{|-1-2+D|}{\\sqrt{2}}=\\sqrt{2}\\Leftrightarrow |D-3|=2\\Leftrightarrow D=5$ hoặc $D=1$. Vậy có mặt phẳng $x+z+1=0$.</p>",
    },
    {
        "id": 1254002, "material_id": 12541, "deferred_target": "Bai 17 - Mat cau Oxyz",
        "question_type": "multiple_choice", "difficulty": "NB",
        "question_text": "Trong không gian với hệ tọa độ $Oxyz$, cho điểm $I(1;2;3)$ và mặt phẳng $(\\alpha): 2x-2y-z-4=0$. Mặt cầu tâm $I$ tiếp xúc với $(\\alpha)$ tại điểm $H$. Tìm tọa độ điểm $H$.",
        "options": ["A. $H(-3;0;-2)$.", "B. $H(-1;4;4)$.", "C. $H(3;0;2)$.", "D. $H(1;-1;0)$."],
        "correct_option": 2,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Tọa độ tiếp điểm $H$ là hình chiếu vuông góc của $I(1;2;3)$ lên $(\\alpha)$. Đường thẳng qua $I$ vuông góc $(\\alpha)$ là $\\begin{cases} x=1+2t \\\\ y=2-2t \\\\ z=3-t \\end{cases}$, cắt $(\\alpha)$ tại $t=1\\Rightarrow H(3;0;2)$.</p>",
    },
    {
        "id": 1254003, "material_id": 12541, "deferred_target": "Bai 17 - Mat cau Oxyz",
        "question_type": "multiple_choice", "difficulty": "NB",
        "question_text": "Trong không gian tọa độ $Oxyz$, biết rằng mặt phẳng $(P): 2x-2y-z-3=0$ cắt mặt cầu $(S)$ có tâm $I(3;1;-4)$ theo giao tuyến là một đường tròn. Tâm $H$ của đường tròn giao tuyến là điểm nào sau đây?",
        "options": ["A. $H(1;1;3)$.", "B. $H(1;1;-3)$.", "C. $H(-1;1;3)$.", "D. $H(-3;1;1)$."],
        "correct_option": 1,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Tâm $H$ của đường tròn giao tuyến là hình chiếu vuông góc của tâm $I(3;1;-4)$ lên $(P)$. Đường thẳng qua $I$ vuông góc $(P)$ là $\\begin{cases} x=3+2t \\\\ y=1-2t \\\\ z=-4-t \\end{cases}$, cắt $(P)$ tại $t=-1\\Rightarrow H(1;1;-3)$.</p>",
    },
    {
        "id": 1254004, "material_id": 12541, "deferred_target": "Bai 17 - Mat cau Oxyz",
        "question_type": "multiple_choice", "difficulty": "TH",
        "question_text": "Trong không gian tọa độ $Oxyz$, bán kính của mặt cầu tâm $I(1;3;5)$ và tiếp xúc với đường thẳng $d:\\dfrac{x}{1}=\\dfrac{y+1}{-1}=\\dfrac{z-2}{-1}$ bằng",
        "options": ["A. $\\sqrt{7}$.", "B. $\\sqrt{14}$.", "C. $7$.", "D. $14$."],
        "correct_option": 1,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Bán kính mặt cầu là $R=d(I,d)$. Lấy $A(0;-1;2)\\in d$, $\\overrightarrow{u}=(1;-1;-1)$, $\\overrightarrow{AI}=(1;4;3)$, $[\\overrightarrow{u},\\overrightarrow{AI}]=(1;-4;5)$.</p><p>Suy ra $R=\\dfrac{\\sqrt{1+16+25}}{\\sqrt{3}}=\\dfrac{\\sqrt{42}}{\\sqrt{3}}=\\sqrt{14}$.</p>",
    },
    {
        "id": 1254005, "material_id": 12541, "deferred_target": "Bai 17 - Mat cau Oxyz",
        "question_type": "multiple_choice", "difficulty": "TH",
        "question_text": "Trong không gian tọa độ $Oxyz$, cho mặt cầu $(S): (x+1)^2+(y-2)^2+(z-1)^2=4$. Đường thẳng nào sau đây cắt mặt cầu $(S)$?",
        "options": ["A. $d_1:\\dfrac{x}{2}=\\dfrac{y-1}{1}=\\dfrac{z+2}{3}$.", "B. $d_2:\\dfrac{x+2}{3}=\\dfrac{y}{-2}=\\dfrac{z}{-1}$.", "C. $d_3:\\dfrac{x-1}{1}=\\dfrac{y}{2}=\\dfrac{z}{-2}$.", "D. $d_4:\\dfrac{x}{1}=\\dfrac{y-2}{-1}=\\dfrac{z-3}{2}$."],
        "correct_option": 3,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Mặt cầu $(S)$ có tâm $I(-1;2;1)$, bán kính $R=2$. Với $d_4$ qua $A(0;2;3)$ và VTCP $\\overrightarrow{u}=(1;-1;2)$: $\\overrightarrow{AI}=(-1;0;-2)$, $[\\overrightarrow{u},\\overrightarrow{AI}]=(2;0;-1)\\Rightarrow d(I,d_4)=\\dfrac{\\sqrt{5}}{\\sqrt{6}}<2=R$. Do đó $d_4$ cắt mặt cầu $(S)$.</p>",
    },
    {
        "id": 1254006, "material_id": 12541, "deferred_target": "Bai 17 - Mat cau Oxyz",
        "question_type": "multiple_choice", "difficulty": "VD",
        "question_text": "Trong không gian với hệ tọa độ $Oxyz$, cho mặt cầu $(S): (x-1)^2+(y-2)^2+(z-3)^2=36$, điểm $I(1;2;0)$ và đường thẳng $d:\\dfrac{x-2}{3}=\\dfrac{y-2}{4}=\\dfrac{z}{-1}$. Gọi $M(a;b;c)$ là điểm có hoành độ dương thuộc $d$, $N$ thuộc $(S)$ sao cho $I$ là trung điểm $MN$. Tổng $a+b+c$ bằng",
        "options": ["A. $-4$.", "B. $-2$.", "C. $8$.", "D. $10$."],
        "correct_option": 3,
        "explanation": "<p><strong>Lời giải:</strong></p><p>Vì $M\\in d$ và $a>0$ nên $M(2+3t;2+4t;-t)$. Do $I(1;2;0)$ là trung điểm $MN$ nên $N(-3t;2-4t;t)$.</p><p>Vì $N\\in (S)\\Rightarrow (-3t-1)^2+(-4t)^2+(t-3)^2=36\\Leftrightarrow 26t^2-26=0\\Leftrightarrow t=1$ (nhận) hoặc $t=-1$ (loại vì $a=-1<0$).</p><p>Vậy $M(5;6;-1)$, suy ra $a+b+c=10$.</p>",
    },
]


def main():
    raw = get_part1_questions() + get_part2_questions()
    assert len(raw) == 96, f"Expected 96 questions, got {len(raw)}"

    # Polish all questions
    for r in raw:
        r["q"] = polish_question_text(r["q"])
        if r["t"] == "multiple_choice":
            r["o"] = [polish_option_text(x) for x in r["o"]]
            r["e"] = clean_mc_explanation(r["e"])
            if explanation_refs_option_letters(r["e"]):
                r["so"] = False
        elif r["t"] == "true_false":
            for item in r["o"]:
                item["text"] = polish_option_text(item["text"])
        r["e"] = polish_explanation_text(r["e"])
        r["fid"] = r["id"]
        r["is_m"] = True
        r["vc"] = 0

    # Sort pedagogically: by material_id, cluster_order, difficulty, type, family_order, id
    DIFF_RANK = {"NB": 1, "TH": 2, "VD": 3, "VDC": 4}
    TYPE_RANK = {"multiple_choice": 1, "true_false": 2, "short_answer": 3}
    raw.sort(key=lambda r: (
        r["m"],
        r["co"],
        DIFF_RANK.get(r["d"], 9),
        TYPE_RANK.get(r["t"], 9),
        r.get("fo", 999),
        r["id"],
    ))

    # Build FAMILIES dictionary cleanly with unique readable titles
    import re as _re
    families = {}
    for r in raw:
        fm_key = r["fm"]
        qt = r["q"]
        s = _re.sub(r"^\s*Trong không gian(?:\s+với hệ(?:\s+trục)?\s+tọa độ)?\s+(?:\$?Oxyz\$?|\(?Oxyz\)?)\s*(?:\([^)]+\))?\s*,?\s*", "", qt)
        s = _re.sub(r"^\s*tọa độ\s+\$?Oxyz\$?\s*,?\s*", "", s)
        s = _re.sub(r"^[\$,\.\s:]+", "", s).strip()
        if len(s) > 64:
            cut = s[:64]
            if cut.count("$") % 2 == 1:
                ld = cut.rfind("$")
                if ld > 10:
                    cut = cut[:ld]
            s = cut.rstrip(" ,;:") + "..."
        ft = (s[0].upper() + s[1:]) if s else CLUSTERS[r["cl"]][0]
        families[fm_key] = [ft, CLUSTERS[r["cl"]][1]]

    header = "// Auto-generated by scripts/build_cd15_toan12_data.py — Toán 12 Bài 15 (Phương trình đường thẳng Oxyz)\n(function(global) {\n    'use strict';\n"
    footer = """
    const MODULES = {};
    Object.keys(M_META).forEach(m => { MODULES[m] = { masters: [], variants: {} }; });
    RAW.forEach(r => {
        const meta = M_META[r.m];
        const cl = CLUSTERS[r.cl] || ['Tổng hợp', '', []];
        const fm = r.fm && FAMILIES[r.fm] ? FAMILIES[r.fm] : [r.q.slice(0, 48) + '...', cl[1]];
        const obj = {
            id: r.id, family_id: r.fid, is_master: r.is_m, variant_count: r.vc,
            material_id: r.m, course_id: 1200, chapter_id: 1205, lesson_id: meta.lesson_id,
            topic_id: meta.topic_id, topic_code: meta.topic_code, chuyen_de_id: 15,
            question_type: r.t, difficulty: r.d, question_text: r.q, options: r.o,
            correct_option: r.a, explanation: r.e, skill_tag: 'Dạng ' + meta.topic_code,
            pedagogical_hints: (cl && cl[2]) ? cl[2] : [],
            cluster_order: r.co || 999, family_order: r.fo || 999,
            ...(r.so === false ? { shuffle_options: false } : {}),
            cluster_key: r.cl, cluster_title: cl[0], cluster_description: cl[1],
            family_key: r.fm || (meta.topic_code + '|Q' + r.id), family_title: fm[0], family_description: fm[1]
        };
        if (r.is_m) {
            MODULES[r.m].masters.push(obj);
        } else {
            if (!MODULES[r.m].variants[r.fid]) MODULES[r.m].variants[r.fid] = [];
            MODULES[r.m].variants[r.fid].push(obj);
        }
    });
    global.NHCH12_CD15_MODULES = MODULES;
})(typeof window !== 'undefined' ? window : this);
"""
    new_txt = (
        header
        + f"    const M_META = {json.dumps(M_META, ensure_ascii=False)};\n"
        + f"    const CLUSTERS = {json.dumps(CLUSTERS, ensure_ascii=False)};\n"
        + f"    const FAMILIES = {json.dumps(families, ensure_ascii=False)};\n"
        + f"    const RAW = {json.dumps(raw, ensure_ascii=False)};\n"
        + footer
    )
    open(OUT_JS, "w", encoding="utf-8").write(new_txt)
    print(f"Built {OUT_JS}: {len(raw)} questions across {len(M_META)} modules.")

    # Update deferred_bai16_17_questions.json
    existing = json.load(open(DEFERRED_PATH, encoding="utf-8"))
    existing_ids = {q["id"] for q in existing}
    added = 0
    for dq in DEFERRED_NEW:
        if dq["id"] not in existing_ids:
            dq["question_text"] = polish_question_text(dq["question_text"])
            dq["options"] = [polish_option_text(x) for x in dq["options"]]
            dq["explanation"] = polish_explanation_text(clean_mc_explanation(dq["explanation"]))
            existing.append(dq)
            added += 1
    open(DEFERRED_PATH, "w", encoding="utf-8").write(json.dumps(existing, ensure_ascii=False, indent=4))
    print(f"Updated {DEFERRED_PATH}: added {added}, total={len(existing)} deferred questions.")


if __name__ == "__main__":
    main()
