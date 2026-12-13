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
from cd15_toan12_part3 import get_part3_questions

OUT_JS = "js/nhch12-cd15-data.js"
DEFERRED_PATH = "scripts/deferred_bai16_17_questions.json"

def sanitize_lr(txt: str) -> str:
    return txt.replace("\\left\\left[", "\\left[").replace("\\left\\left\\{", "\\left\\{").replace("\\right\\right.", "\\right.")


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
    {'id': 1253007, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'multiple_choice', 'difficulty': 'NB', 'question_text': 'Trong không gian $Oxyz,$ cho hai đường thẳng $\\Delta _{1}:\\begin{cases} x=5-2t \\\\ y=5+3t \\\\ z=2t \\end{cases}$ , $\\Delta _{2}:\\frac{x-1}{1}=\\frac{y+3}{-2}=\\frac{z-6}{4}$ . Góc giữa hai đường thẳng $\\Delta _{1}$ và $\\Delta _{2}$ bằng', 'options': ['A. $30^\\circ$ .', 'B. $90^\\circ$ .', 'C. $60^\\circ$', 'D. $45^\\circ$ .'], 'correct_option': 1, 'explanation': '<p><strong>Lời giải:</strong></p><p>Ta có VTCP của $\\Delta _{1}$ và $\\Delta _{2}$ lần lượt là $\\overrightarrow{a_{1}}(2;-3; 2)$ và $\\overrightarrow{a_{2}}(1;-2; 4) \\Rightarrow \\overrightarrow{a_{1}}.\\overrightarrow{a_{2}}=0$</p><p>Vậy góc giữa $\\Delta _{1}$ và $\\Delta _{2}$ bằng $90^\\circ$ .</p>'},
    {'id': 1253008, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'multiple_choice', 'difficulty': 'NB', 'question_text': 'Trên một phần mềm đã thiết kế sân khấu 3D trong không gian $Oxyz$ . Tính $\\cos$ giữa hai tia sáng có phương trình lần lượt là $d_{1}:\\frac{x}{2}=\\frac{y}{1}=\\frac{z}{-1}, d_{2}:\\frac{x-1}{3}=\\frac{y-1}{3}=\\frac{z-1}{9}.$', 'options': ['A. $-\\frac{1}{2}.$', 'B. $0.$', 'C. $1.$', 'D. $\\frac{1}{2}.$'], 'correct_option': 1, 'explanation': '<p><strong>Lời giải:</strong></p><p>$d_{1}$ có vectơ chỉ phương $\\overrightarrow{u}_{1}=(2; 1; -1).$</p><p>$d_{2}$ có vectơ chỉ phương $\\overrightarrow{u}_{2}=(3; 3; 9).$</p><p>Ta có $\\cos(d_{1},d_{2})=\\frac{|2.3+1.3+(-1).9|}{\\sqrt{2^{2}+1^{2}+(-1)^{2}}.\\sqrt{3^{2}+3^{2}+9^{2}}}=0$ .</p>'},
    {'id': 1253009, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'multiple_choice', 'difficulty': 'NB', 'question_text': 'Trong không gian $Oxyz,$ tính góc giữa hai đường thẳng $d_{1}:\\frac{x}{1}=\\frac{y+1}{-1}=\\frac{z-1}{2}$ và $d_{2}:\\frac{x+1}{-1}=\\frac{y}{1}=\\frac{z-3}{1}$', 'options': ['A. $45^\\circ$ .', 'B. $30^\\circ$ .', 'C. $60^\\circ$ .', 'D. $90^\\circ$ .'], 'correct_option': 3, 'explanation': '<p><strong>Lời giải:</strong></p><p>VTCP $\\overrightarrow{u}_{d_{1}}=(1; -1; 2)$ , VTCP $\\overrightarrow{u}_{d_{2}}=(-1; 1; 1)$</p><p>Ta có $\\cos(d_{1},d_{2})=|\\cos(\\overrightarrow{u}_{d_{1}},\\overrightarrow{u}_{d_{2}})|=\\frac{|1.(-1)-1.1+2.1|}{\\sqrt{1^{2}+(-1)^{2}+2^{2}}.\\sqrt{(-1)^{2}+1^{2}+1^{2}}}=0$</p><p>Vậy $(d_{1},d_{2})=90^\\circ.$</p>'},
    {'id': 1253010, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'multiple_choice', 'difficulty': 'NB', 'question_text': 'Tính cosin góc giữa đường thẳng $d$ với trục $Ox$ biết $d:\\frac{x+1}{2}=\\frac{y-1}{1}=\\frac{z-2}{1}$ .', 'options': ['A. $\\frac{\\sqrt{2}}{6}$ .', 'B. $\\frac{\\sqrt{6}}{3}$ .', 'C. $\\frac{\\sqrt{2}}{3}$ .', 'D. $\\frac{1}{6}$ .'], 'correct_option': 1, 'explanation': '<p><strong>Lời giải:</strong></p><p>VTCP $\\overrightarrow{u}_{d}=(2; 1; 1)$ , VTCP của trục $Ox$ là $\\overrightarrow{i}=(1; 0; 0)$ .</p><p>Vậy $\\cos(d,Ox)=|\\cos(\\overrightarrow{u}_{d},\\overrightarrow{i})|=\\frac{|2+0+0|}{\\sqrt{2^{2}+1^{2}+1^{2}}.\\sqrt{1^{2}+0^{2}+0^{2}}}=\\frac{2}{\\sqrt{6}}=\\frac{\\sqrt{6}}{3}$ .</p>'},
    {'id': 1253011, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'multiple_choice', 'difficulty': 'TH', 'question_text': 'Trong không gian $Oxyz,$ cho hai mặt phẳng $(P):2x-y-z-3=0$ và $(Q):x-z-2=0.$ Góc giữa hai mặt phẳng $(P)$ và $(Q)$ bằng', 'options': ['A. $30^\\circ.$', 'B. $45^\\circ.$', 'C. $60^\\circ.$', 'D. $90^\\circ.$'], 'correct_option': 0, 'explanation': '<p><strong>Lời giải:</strong></p><p>Mp $(P)$ có một VTPT $\\overrightarrow{n}_{P}=(2;-1;-1).$ Mp $(Q)$ có một VTPT $\\overrightarrow{n}_{Q}=(1;0;-1).$</p><p>Ta có $\\cos [(P),(Q)]=|\\cos(\\overrightarrow{n}_{P},\\overrightarrow{n}_{Q})|=\\frac{|\\overrightarrow{n}_{P}.\\overrightarrow{n}_{Q}|}{|\\overrightarrow{n}_{P}|.|\\overrightarrow{n}_{Q}|}=\\frac{|2+0+1|}{\\sqrt{4+1+1}.\\sqrt{1+1}}=\\frac{\\sqrt{3}}{2}.$</p><p>Vậy $[(P),(Q)]=30^\\circ.$</p>'},
    {'id': 1253012, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'multiple_choice', 'difficulty': 'TH', 'question_text': 'Trong không gian $Oxyz,$ cho ba điểm $M(1;0;0), N(0;1;0)$ và $P(0;0;1).$ Cosin của góc giữa hai mặt phẳng $(MNP)$ và mặt phẳng $(Oxy)$ bằng', 'options': ['A. $\\frac{1}{\\sqrt{3}}.$', 'B. $\\frac{1}{\\sqrt{5}}.$', 'C. $\\frac{2}{\\sqrt{5}}.$', 'D. $\\frac{1}{3}.$'], 'correct_option': 0, 'explanation': '<p><strong>Lời giải:</strong></p><p>Mặt phẳng $(MNP)$ có một VTPT là $\\overrightarrow{n}=[\\overrightarrow{MN},\\overrightarrow{MP}]=(1;1;1).$</p><p>Mặt phẳng $(Oxy)$ có một VTPT là $\\overrightarrow{k}=(0;0;1).$</p><p>Gọi $\\varphi$ là góc giữa hai mặt phẳng $(MNP)$ và $(Oxy).$</p><p>Ta có $\\cos \\varphi =|\\cos(\\overrightarrow{n},\\overrightarrow{k})|=\\frac{|1.0+1.0+1.1|}{\\sqrt{1^{2}+1^{2}+1^{2}}}=\\frac{1}{\\sqrt{3}}.$</p>'},
    {'id': 1253013, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'multiple_choice', 'difficulty': 'VD', 'question_text': 'Cho hình chóp tứ giác đều $S.ABCD$ có cạnh đáy bằng $a\\sqrt{2},$ chiều cao bằng $2a$ và $O$ là tâm của đáy. Bằng cách thiết lập hệ trục tọa độ $Oxyz$ như hình vẽ bên dưới, khoảng cách từ điểm $C$ đến mặt phẳng $(SAB)$ bằng', 'options': ['A. $\\frac{2a}{3}.$', 'B. $\\frac{2a}{\\sqrt{17}}.$', 'C. $\\frac{4a}{\\sqrt{17}}.$', 'D. $\\frac{4a}{3}.$'], 'correct_option': 3, 'explanation': '<p><strong>Lời giải:</strong></p><p>Vì $S.ABCD$ là hình chóp tứ giác đều nên $SO\\perp (ABCD)$ và $ABCD$ là hình vuông.</p><p>Suy ra $OA=OB=OC=\\frac{AC}{2}=\\frac{a\\sqrt{2}.\\sqrt{2}}{2}=a.$</p><p>Dựa vào hình vẽ, ta có $C(a;0;0),B(0;a;0),A(-a;0;0),S(0;0;2a).$</p><p>Suy ra $\\overrightarrow{AS}=(a;0;2a),\\overrightarrow{BS}=(0;-a;2a).$</p><p>Mặt phẳng $(SAB)$ có một cặp vectơ chỉ phương $\\overrightarrow{u}=(1;0;2)$ và $\\overrightarrow{v}=(0;-1;2)$ nên có VTPT là $\\overrightarrow{n}=[\\overrightarrow{u},\\overrightarrow{v}]=(|0 & 2 \\\\ -1 & 2|;|2 & 1 \\\\ 2 & 0|;|1 & 0 \\\\ 0 & -1|)=(2;-2;-1).$</p><p>Suy ra $(SAB)$ có phương trình là $(SAB):2x-2y-z+2a=0.$</p><p>Vậy $d(C,(SAB))=\\frac{|2.a-2.0-2.0+2a|}{\\sqrt{2^{2}+(-2)^{2}+(-1)^{2}}}=\\frac{4a}{3}.$</p>'},
    {'id': 1253014, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'multiple_choice', 'difficulty': 'VD', 'question_text': 'Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình chữ nhật và $SA\\perp (ABCD).$ Cho biết $AB=2a,AD=3a$ và $SA=2a.$ Cosin góc giữa hai đường thẳng $SC$ và $BD$ bằng', 'options': ['A. $-\\frac{5}{\\sqrt{221}}.$', 'B. $\\frac{5}{\\sqrt{221}}.$', 'C. $\\frac{3}{\\sqrt{221}}.$', 'D. $-\\frac{3}{\\sqrt{221}}.$'], 'correct_option': 1, 'explanation': '<p><strong>Lời giải:</strong></p><p>Chọn hệ trục tọa độ $Oxyz$ như hình vẽ sao cho $A≡O.$</p><p>Ta có $B(2a;0;0),D(0;3a;0),S(0;0;2a)$ và $C(2a;3a;0).$</p><p>Suy ra $\\overrightarrow{SC}=(2a;3a;-2a)$ và $\\overrightarrow{BD}=(-2a;3a;0).$</p><p>Hai đường thẳng $SC$ và $BD$ có vectơ chỉ phương lần lượt là $\\overrightarrow{u}=(2;3;-2)$ và $\\overrightarrow{v}=(-2;3;0).$</p><p>Vậy $\\cos(SC,BD)=\\frac{|\\overrightarrow{u},\\overrightarrow{v}|}{|\\overrightarrow{u}|.|\\overrightarrow{v}|}=\\frac{|2.(-2)+3.3+(-2).0|}{\\sqrt{2^{2}+3^{2}+(-2)^{2}}.\\sqrt{(-2)^{2}+3^{2}+0^{2}}}=\\frac{5}{\\sqrt{221}}.$</p>'},
    {'id': 1253015, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'multiple_choice', 'difficulty': 'TH', 'question_text': 'Trong không gian $Oxyz$ , với mặt phẳng $(Oxy)$ là mặt đất, một máy bay cất cánh từ vị trí $A(0;10;0)$ với vận tốc $\\overrightarrow{v}=(150;150;40).$ Tính góc nâng của máy bay (góc giữa hướng chuyển động bay lên của máy bay với đường băng và làm tròn kết quả đến hàng đơn vị).', 'options': ['A. $10^\\circ.$', 'B. $12^\\circ.$', 'C. $11^\\circ.$', 'D. $9^\\circ.$'], 'correct_option': 2, 'explanation': '<p><strong>Lời giải:</strong></p><p>Gọi $\\Delta$ là đường thẳng biểu thị cho hướng chuyển động bay lên của máy bay.</p><p>Ta có $\\Delta$ nhận vectơ $\\overrightarrow{v}=(150;150;40)=10(15;15;4)$ làm vectơ chỉ phương.</p><p>Mặt phẳng $(Oxy)$ có VTPT $\\overrightarrow{n}=(0;0;1).$</p><p>Gọi $\\varphi$ là góc giữa đường thẳng $\\Delta$ và mặt phẳng $(Oxy).$</p><p>Suy ra $\\sin \\varphi =|\\cos(\\overrightarrow{v},\\overrightarrow{n})|=\\frac{|\\overrightarrow{v}.\\overrightarrow{n}|}{|\\overrightarrow{v}|.|\\overrightarrow{n}|}=\\frac{|15.0+15.0+4.1|}{\\sqrt{15^{2}+15^{2}+4^{2}}.\\sqrt{0^{2}+0^{2}+1^{2}}}=\\frac{4}{\\sqrt{466}}.$</p><p>Vậy góc nâng của máy bay là $\\varphi \\approx 11^\\circ.$</p>'},
    {'id': 1253016, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'true_false', 'difficulty': 'TH', 'question_text': 'Trong không gian $Oxyz$ , cho hai đường thẳng $d_{1}:\\frac{x+2}{-1}=\\frac{y-1}{-2}=\\frac{z+3}{2}$ ; $d_{2}:\\begin{cases} x=-1+t \\\\ y=3+t \\\\ z=2-mt \\end{cases}$ và mặt phẳng $(P):2x+2y+z-3=0$ .', 'options': [{'text': 'a) Khi $m=0$ , số đo góc giữa hai đường thẳng $d_{1}$ và $d_{2}$ bằng $135^\\circ$', 'is_correct': False}, {'text': 'b) $\\cos(d_{1},Ox)=\\frac{-1}{3}$', 'is_correct': False}, {'text': 'c) Đường thẳng $\\Delta$ đi qua gốc toạ độ $O$ và vuông góc với $(P)$ tạo với đường thẳng $d_{1}$ một góc $\\alpha$ có $\\cos \\alpha =\\frac{4}{9}$', 'is_correct': True}, {'text': 'd) Khi $m=\\frac{a}{b}, a,b\\in \\mathbb{Z}$ , $\\frac{a}{b}$ là phân số tối giản, số đo góc giữa hai đường thẳng $d_{1}$ và $d_{2}$ bằng $90^\\circ$ . Giá trị biểu thức $a^{2}+b^{2}=13$', 'is_correct': True}], 'correct_option': [0, 0, 1, 1], 'explanation': '<p><strong>Lời giải:</strong></p><p>$d_{1}:\\frac{x+2}{-1}=\\frac{y-1}{-2}=\\frac{z+3}{2}$ có vectơ chỉ phương là $\\overrightarrow{u}=(-1;-2;2)$</p><p>(a) Khi $m=0$ , số đo góc giữa hai đường thẳng $d_{1}$ và $d_{2}$ bằng $135^\\circ$ .</p><p>Khi $m=0$ ,đường thẳng $d_{2}$ có vectơ chỉ phương là $\\overrightarrow{v}=(1;1;0)$</p><p>$\\cos(d_{1},d_{2})=|\\cos(\\overrightarrow{u},\\overrightarrow{v})|=\\frac{\\sqrt{2}}{2}$</p><p>Suy ra số đo góc giữa hai đường thẳng $d_{1}$ và $d_{2}$ bằng $45^\\circ$ .</p><p>» Chọn SAI.</p><p>(b) $\\cos(d_{1},Ox)=\\frac{-1}{3}$ .</p><p>Trục $Ox$ có vectơ chỉ phương là $\\overrightarrow{i}=(1;0;0)$</p><p>$\\cos(d_{1},Ox)=|\\cos(\\overrightarrow{u},\\overrightarrow{i})|=\\frac{1}{3}$</p><p>» Chọn SAI.</p><p>(c) Đường thẳng $\\Delta$ đi qua gốc toạ độ $O$ và vuông góc với $(P)$ tạo với đường thẳng $d_{1}$ một góc $\\alpha$ có $\\cos \\alpha =\\frac{4}{9}$ .</p><p>Mặt phẳng $(P):2x+2y+z-3=0$ có vectơ pháp tuyến là $\\overrightarrow{n}=(2;2;1)$</p><p>Đường thẳng $\\Delta$ đi qua gốc toạ độ $O$ và vuông góc với $(P)$ nên có vectơ chỉ phương là $\\overrightarrow{n}=(2;-2;1)$</p><p>$\\cos(d_{1},\\Delta)=|\\cos(\\overrightarrow{u},\\overrightarrow{n})|=\\frac{4}{9}$</p><p>» Chọn ĐÚNG.</p><p>(d) Khi $m=\\frac{a}{b}, a,b\\in \\mathbb{Z}$ , $\\frac{a}{b}$ là phân số tối giản, số đo góc giữa hai đường thẳng $d_{1}$ và $d_{2}$ bằng $90^\\circ$ . Giá trị biểu thức $a^{2}+b^{2}=13$ .</p><p>Số đo góc giữa hai đường thẳng $d_{1}$ và $d_{2}$ bằng $90^\\circ$ khi hai đường thẳng vuông góc</p><p>Khi đó $\\overrightarrow{u}\\perp \\overrightarrow{v}\\Leftrightarrow \\overrightarrow{u}.\\overrightarrow{v}=0\\Leftrightarrow -3-2m=0\\Leftrightarrow m=\\frac{-3}{2}$</p><p>Suy ra $a=-3;b=2$</p><p>Vậy $a^{2}+b^{2}=13$</p><p>» Chọn ĐÚNG.</p>'},
    {'id': 1253017, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'true_false', 'difficulty': 'VD', 'question_text': 'Trong không gian $Oxyz$ , cho đường thẳng $\\Delta:\\frac{x}{-1}=\\frac{y+3}{2}=\\frac{z-2}{3}$ và mặt phẳng $(P):x+2y-z+2025=0$ .', 'options': [{'text': 'a) Số đo góc giữa hai đường thẳng $\\Delta$ và $(P)$ bằng $90^\\circ$', 'is_correct': False}, {'text': 'b) Biết hình chiếu của $O$ lên $(P)$ là $H(3;-1;2)$ . $\\alpha$ là số đo góc giữa $(P)$ và đường thẳng $\\Delta$ , $\\cos \\alpha =\\frac{1}{14}$', 'is_correct': False}, {'text': 'c) Đường thẳng $d_{1}$ là giao tuyến của $(P)$ và $(Oxy)$ . Gọi $\\beta$ là góc giữa $d_{1}$ và mặt phẳng $(Oxz)$ . Khi đó $\\beta >30^\\circ$', 'is_correct': False}, {'text': 'd) Đường thẳng $d_{2}$ vuông góc với $(P)$ tạo với $(Q):x+my-3=0$ một góc $30^\\circ$ . Khi đó tổng tất cả các giá trị của tham số $m$ bằng $\\frac{-16}{5}$ .', 'is_correct': True}], 'correct_option': [0, 0, 0, 1], 'explanation': '<p><strong>Lời giải:</strong></p><p>$\\Delta:\\frac{x}{-1}=\\frac{y+3}{2}=\\frac{z-2}{3}$ có vectơ chỉ phương là $\\overrightarrow{u}=(-1;2;3)$</p><p>(a) Số đo góc giữa hai đường thẳng $\\Delta$ và $(P)$ bằng $90^\\circ$ .</p><p>$(P):x+2y-z+2025=0$ có vectơ pháp tuyến là $\\overrightarrow{v}=(1;2;-1)$</p><p>$\\sin(\\Delta,(P))=|\\cos(\\overrightarrow{u},\\overrightarrow{v})|=0$ , suy ra số đo góc giữa hai đường thẳng $\\Delta$ và mặt phẳng $(P):x+2y-z+2025=0$ bằng $0^\\circ$ .</p><p>» Chọn SAI.</p><p>(b) Biết hình chiếu của $O$ lên mặt phẳng $(P)$ là $H(3;-1;2)$ . $\\alpha$ là số đo góc giữa mặt phẳng $(P)$ và đường thẳng $\\Delta$ , $\\cos \\alpha =\\frac{1}{14}$</p><p>Hình chiếu của $O$ lên mặt phẳng $(P)$ là $H(3;-1;2)$ nên vectơ pháp tuyến của $(P)$ là $\\overrightarrow{OH}=(3;-1;2)$</p><p>$\\sin \\alpha =|\\cos(\\overrightarrow{u},\\overrightarrow{OH})|=\\frac{|-3-2+6|}{14}=\\frac{1}{14}$</p><p>» Chọn SAI.</p><p>(c) Đường thẳng $d_{1}$ là giao tuyến của $(P)$ và $(Oxy)$ . Gọi $\\beta$ là góc giữa $d_{1}$ và mặt phẳng $(Oxz)$ . Khi đó $\\beta >30^\\circ$</p><p>$(Oxy)$ có vectơ pháp tuyến là $\\overrightarrow{k}=(0;0;1)$</p><p>$(P):x+2y-z+2025=0$ có vectơ pháp tuyến là $\\overrightarrow{v}=(1;2;-1)$</p><p>Suy ra vectơ chỉ phương của $d$ là $[\\overrightarrow{k},\\overrightarrow{v}]=(-2,1,0)=\\overrightarrow{a}$</p><p>$\\sin \\beta =|\\cos(\\overrightarrow{a},\\overrightarrow{j})|=\\frac{1}{\\sqrt{5}}\\Rightarrow \\beta \\approx 27^\\circ<30^\\circ$</p><p>» Chọn SAI.</p><p>(d) Đường thẳng $d_{2}$ vuông góc với $(P)$ tạo với $(Q):x+my-3=0$ một góc $30^\\circ$ . Khi đó tổng tất cả các giá trị của tham số $m$ bằng $\\frac{-16}{5}$ .</p><p>Đường thẳng $d_{2}$ vuông góc với $(P)$ nên có vectơ chỉ phương là $\\overrightarrow{v}=(1;2;-1)$</p><p>$(Q):x+my-3=0$ có vectơ pháp tuyến là $\\overrightarrow{n}_{Q}=(1;m;0)$</p><p>$\\sin(d_{2},(Q))=|\\cos(\\overrightarrow{n}_{Q},\\overrightarrow{v})|=\\frac{|2+2m|}{\\sqrt{6}.\\sqrt{m^{2}+1}}=\\frac{1}{2}$</p><p>$\\Leftrightarrow 2|2+2m|=\\sqrt{6}.\\sqrt{m^{2}+1}$</p><p>$\\Leftrightarrow 2(4+8m+4m^{2})=3(m^{2}+1) \\Leftrightarrow 5m^{2}+16m+5=0\\Leftrightarrow m=\\frac{-8\\pm \\sqrt{39}}{5}$</p><p>Tổng tất cả các giá trị của tham số $m$ bằng $\\frac{-16}{5}$</p><p>» Chọn ĐÚNG.</p>'},
    {'id': 1253018, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'true_false', 'difficulty': 'VD', 'question_text': 'Trong không gian $Oxyz$ , cho hình chóp $S.ABC$ có ba điểm $S(0;0;3)$ , $A(0;0;0)$ , $B(1;0;0)$ , $C(0;2;0)$ và mặt phẳng $(P):x+y+z-3=0$ . Trong các khẳng định sau, khẳng định nào đúng ? Khẳng định nào sai ?', 'options': [{'text': 'a) Côsin góc giữa hai mặt phẳng $(SAB)$ và mặt phẳng $(ABC)$ bằng $0$', 'is_correct': True}, {'text': 'b) Côsin góc giữa hai mặt phẳng $(SBC)$ và mặt phẳng $(ABC)$ bằng $\\frac{2}{7}$', 'is_correct': True}, {'text': 'c) Côsin góc giữa hai mặt phẳng $(SBC)$ và mặt phẳng $(P)$ bằng $\\frac{10\\sqrt{3}}{21}$', 'is_correct': True}, {'text': 'd) Góc giữa hai mặt phẳng $(SAC)$ và mặt phẳng $(ABC)$ bằng $90^\\circ$', 'is_correct': True}], 'correct_option': [1, 1, 1, 1], 'explanation': '<p><strong>Lời giải:</strong></p><p>(a) Côsin góc giữa hai mặt phẳng $(SAB)$ và mặt phẳng $(ABC)$ bằng $0$</p><p>Nhận xét bốn điểm $S(0;0;3)$ , $A(0;0;0)$ , $B(1;0;0)$ , $C(0;2;0)$ thuộc một tứ diện vuông $S.ABC$ nên dễ thấy $(SAB)\\perp (ABC) \\Rightarrow \\cos((SAB); (ABC))=0$</p><p>» Chọn ĐÚNG.</p><p>(b) Côsin góc giữa hai mặt phẳng $(SBC)$ và mặt phẳng $(ABC)$ bằng $\\frac{2}{7}$</p><p>Ta có: $(SBC):\\frac{x}{1}+\\frac{y}{2}+\\frac{z}{3}=1 \\Rightarrow (SBC):6x+3y+2z-6=0 \\Rightarrow \\overrightarrow{n}_{(SBC)}=(6;3;2)$</p><p>$(ABC)$ có $\\overrightarrow{n}_{(ABC)}=\\overrightarrow{SA}=(0;0;3)$</p><p>$\\cos((SBC);(ABC))=\\frac{|\\overrightarrow{n}_{(ABC)}.\\overrightarrow{n}_{(SBC)}|}{|\\overrightarrow{n}_{(ABC)}|.|\\overrightarrow{n}_{(SBC)}|} =\\frac{|6.0+3.0+2.3|}{\\sqrt{0^{2}+0^{2}+3^{2}}.\\sqrt{6^{2}+3^{2}+2^{2}}}=\\frac{2}{7}$</p><p>» Chọn ĐÚNG</p><p>(c) Côsin góc giữa hai mặt phẳng $(SBC)$ và mặt phẳng $(P)$ bằng $\\frac{10\\sqrt{3}}{21}$</p><p>Ta có: $\\begin{cases} \\overrightarrow{n}_{(SBC)}=(6;3;2) \\\\ \\overrightarrow{n}_{(P)}=(1;1;1) \\end{cases}$</p><p>Nên $\\cos((SBC);(P))=\\frac{|\\overrightarrow{n}_{(SBC)}.\\overrightarrow{n}_{(P)}|}{|\\overrightarrow{n}_{(SBC)}|.|\\overrightarrow{n}_{(P)}|} =\\frac{|6.1+3.1+2.1|}{\\sqrt{6^{2}+3^{2}+2^{2}}.\\sqrt{1^{2}+1^{2}+1^{2}}}=\\frac{10\\sqrt{3}}{21}$</p><p>» Chọn ĐÚNG.</p><p>(d) Góc giữa hai mặt phẳng $(SAC)$ và mặt phẳng $(ABC)$ bằng $90^\\circ$</p><p>Nhận xét bốn điểm $S(0;0;3)$ , $A(0;0;0)$ , $B(1;0;0)$ , $C(0;2;0)$ thuộc một tứ diện vuông $S.ABC$ nên dễ thấy $(SAC)\\perp (ABC) \\Rightarrow ((SAB);(ABC))=90^\\circ$</p><p>» Chọn ĐÚNG</p>'},
    {'id': 1253019, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'true_false', 'difficulty': 'VD', 'question_text': 'Trong không gian $Oxyz$ , Hai máy bay cùng xuất phát từ hai phi trường, trên màn hình rađa của trạm điều khiển (với đơn vị trên ba trục chính theo đơn vị km), sau khi xuất phát $t$ giờ $(t\\ge 0)$ , vị trí của máy bay số một được xác định bởi công thức $\\begin{cases} x=20+2t \\\\ y=20+t \\\\ z=-10-t \\end{cases}$ , vị trí máy bay số hai có tọa độ là $(30+\\tilde{t};20+\\tilde{t};-10-\\tilde{t})$ Trong các khẳng định sau, khẳng định nào đúng ? Khẳng định nào sai ?', 'options': [{'text': 'a) Côsin góc giữa hai máy bay số một và máy bay số hai là $\\frac{5\\sqrt{2}}{6}$', 'is_correct': True}, {'text': 'b) Sau $10$ giờ kể từ thời điểm bay hai máy bay gần nhau nhất', 'is_correct': True}, {'text': 'c) Nếu máy bay số một vẫn ở phi trường (đứng ở vị trí ban đầu) thì vị trí tọa độ của máy bay là $(20;20;-10)$', 'is_correct': True}, {'text': 'd) Sau $5$ giờ thì vị trí tọa dộ máy bay số 2 trong không gian là $(35;25;-10)$', 'is_correct': False}], 'correct_option': [1, 1, 1, 0], 'explanation': '<p><strong>Lời giải:</strong></p><p>(a) Côsin góc giữa hai máy bay số một và máy bay số hai là $\\frac{5\\sqrt{2}}{6}$</p><p>Giả sử đường bay của máy bay số 1 là $(\\Delta _{1}):\\begin{cases} x=20+2t \\\\ y=20+t \\\\ z=-10-t \\end{cases}$ có $\\overrightarrow{u}_{1}=(2;1;-1)$ và đường bay của máy bay số 2 thỏa $(30+\\tilde{t};20+\\tilde{t};-10-\\tilde{t})\\in (\\Delta _{2})\\begin{cases} x=30+\\tilde{t} \\\\ y=20+\\tilde{t} \\\\ z=-10-\\tilde{t} \\end{cases}$ có $\\overrightarrow{u}_{2}=(1;1;-1)$</p><p>Ta có: $\\cos(\\Delta _{1},\\Delta _{2})=\\frac{|\\overrightarrow{u}_{1}.\\overrightarrow{u}_{2}|}{|\\overrightarrow{u}_{1}|.|\\overrightarrow{u}_{2}|}=\\frac{|2.1+1.1+2|}{\\sqrt{2^{2}+1^{2}+(-1)^{2}}.\\sqrt{1^{2}+1^{2}+(-1)^{2}}}=\\frac{5\\sqrt{2}}{6}$</p><p>» Chọn ĐÚNG.</p><p>(b) Sau $10$ giờ kể từ thời điểm bay hai máy bay gần nhau nhất.</p><p>Sau bao lâu kể từ thời điểm bay hai máy bay gần nhau nhất?</p><p>Kể từ thời điểm xuất phát, để hai may bay gần nhau nhất thì hai máy bay phải gần tọa độ giao điểm của $\\Delta _{1}$ và $\\Delta _{2}$</p><p>Ta có: $\\Delta _{1}\\cap \\Delta _{2}\\Leftrightarrow \\begin{cases} 20+2t=30+\\tilde{t} \\\\ 20+t=20+\\tilde{t} \\\\ -10-t=-10-\\tilde{t} \\end{cases}\\Leftrightarrow \\begin{cases} 2t-\\tilde{t}=10 \\\\ t-\\tilde{t}=0 \\\\ t-\\tilde{t}=0 \\end{cases}\\Leftrightarrow \\begin{cases} t=10 \\\\ \\tilde{t}=10 \\end{cases}$</p><p>Vậy sau $10$ giờ thì hai máy bay gần nhau nhất.</p><p>» Chọn ĐÚNG.</p><p>(c) Nếu máy bay số một vẫn ở phi trường (đứng ở vị trí ban đầu) thì vị trí tọa độ của máy bay là $(20;20;-10)$</p><p>Nếu máy bay số một vẫn ở phi trường thì thời điểm lúc đó là $0$ giờ $\\Rightarrow t=0$ thay $(\\Delta _{1}):\\begin{cases} x=20+2t \\\\ y=20+t \\\\ z=-10-t \\end{cases} \\Rightarrow \\begin{cases} x=20 \\\\ y=20 \\\\ z=-10 \\end{cases}$ thì vị trí tọa độ của máy bay là $(20;20;-10)$</p><p>» Chọn ĐÚNG.</p><p>(d) Sau $5$ giờ thì vị trí tọa dộ máy bay số 2 trong không gian là $(35;25;-10)$</p><p>Sau $5$ giờ thì vị trí tọa dộ máy bay số 2 trong không gian nên $\\tilde{t}=5$</p><p>Suy ra $\\begin{cases} x=30+5 \\\\ y=20+5 \\\\ z=-10-5 \\end{cases}\\Leftrightarrow \\begin{cases} x=35 \\\\ y=25 \\\\ z=-15 \\end{cases}$ , vậy trí tọa độ máy bay số 2 trong không gian là $(35;25;-15)$</p><p>» Chọn SAI.</p>'},
    {'id': 1253020, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'true_false', 'difficulty': 'VD', 'question_text': 'Trong không gian với hệ tọa độ $Oxyz$ , một cabin cáp treo xuất phát từ điểm $A(10;3;0)$ và chuyển động đều theo đường cáp có vectơ chỉ phương là $\\overrightarrow{u}=(2;-2;1)$ với tốc độ là $4,5 m/s$ (đơn vị trên mỗi trục tọa độ là mét).\nCác khẳng định sau đúng hay sai?', 'options': [{'text': 'a) Phương trình tham số của đường cáp là: $\\begin{cases} x=10+2t \\\\ y=3-2t \\\\ z=t \\end{cases},t\\in \\mathbb{R}$ .', 'is_correct': True}, {'text': 'b) Giả sử sau thời gian $t(s)$ kể từ lúc xuất phát $(t\\ge 0)$ , cabin đến điểm $M$ . Khi đó tọa độ điểm $M$ là $M(3t+10;-3t+3;\\frac{3t}{2})$', 'is_correct': True}, {'text': 'c) Cabin dừng ở điểm $B$ có hoành độ $x_{B}=550$ , khi đó quảng đường $AB$ dài $800m$ .', 'is_correct': False}, {'text': 'd) Đường cáp $AB$ tạo với mặt phẳng $(Oxy)$ một góc $30^\\circ$ .', 'is_correct': False}], 'correct_option': [1, 1, 0, 0], 'explanation': '<p><strong>Lời giải:</strong></p><p>Gắn hệ trục tọa độ $Oxyz$</p><p>(a) Phương trình tham số của đường cáp là: $\\begin{cases} x=10+2t \\\\ y=3-2t \\\\ z=t \\end{cases},t\\in \\mathbb{R}$ .</p><p>Phương trình tham số của đường cáp là: $\\begin{cases} x=10+2t \\\\ y=3-2t \\\\ z=t \\end{cases},t\\in \\mathbb{R}$ .</p><p>» Chọn ĐÚNG.</p><p>(b) Giả sử sau thời gian $t(s)$ kể từ lúc xuất phát $(t\\ge 0)$ , cabin đến điểm $M$ . Khi đó tọa độ điểm $M$ là $M(3t+10;-3t+3;\\frac{3t}{2})$ .</p><p>Do tốc độ di chuyển của cabin là $4,5m/s$ nên độ dài $AM=4,5t(m)$ . Vì vậy $|\\overrightarrow{AM}|=4,5t$ với $t\\ge 0$ .</p><p>Ta có $\\overrightarrow{AM}$ và $\\overrightarrow{u}$ cùng hướng nên $\\overrightarrow{AM}=k\\overrightarrow{u}$ với $k>0$ .</p><p>Suy ra $|\\overrightarrow{AM}|=k|\\overrightarrow{u}|=k.\\sqrt{2^{2}+(-2)^{2}+1}=3k \\Rightarrow 3k=4,5t\\Rightarrow k=\\frac{3t}{2}\\Rightarrow \\overrightarrow{AM}=\\frac{3t}{2}\\overrightarrow{u}=(3t;-3t;\\frac{3t}{2})$</p><p>Gọi tọa độ điểm $M$ là $M(x_{M};y_{M};z_{M})$ .</p><p>Vì $\\overrightarrow{AM}=(3t;-3t;\\frac{3t}{2})$ nên $\\begin{cases} x_{M}=3t+x_{A} \\\\ y_{M}=-3t+y_{M} \\\\ z_{M}=\\frac{3t}{2}+z_{A} \\end{cases}\\Leftrightarrow \\begin{cases} x_{M}=3t+10 \\\\ y_{M}=-3t+3 \\\\ x_{M}=\\frac{3t}{2} \\end{cases}$ .</p><p>Vậy điểm $M$ có tọa độ là $M(3t+10;-3t+3;\\frac{3t}{2})$ .</p><p>» Chọn ĐÚNG.</p><p>(c) Cabin dừng ở điểm $B$ có hoành độ $x_{B}=550$ , khi đó quảng đường $AB$ dài $800m$ .</p><p>Do $x_{B}=550$ nên $3t+10=550\\Rightarrow t=180(s)$ .</p><p>Do đó điểm $B(550;-537;270)$ .</p><p>Vậy $AB=\\sqrt{(550-10)^{2}+(-537-3)^{2}+(270-0)^{2}}=\\sqrt{656100}=810(m)$ .</p><p>» Chọn SAI.</p><p>(d) Đường cáp $AB$ tạo với mặt phẳng $(Oxy)$ một góc $30^\\circ$ .</p><p>Đường thẳng $AB$ có một vectơ chỉ phương $\\overrightarrow{u}=(2;-2;1)$ và $(Oxy)$ có một vectơ pháp tuyến $\\overrightarrow{k}=(0;0;1)$ . Do đó ta có: $\\sin(AB,(Oxy))=|\\cos(\\overrightarrow{u},\\overrightarrow{k})|=\\frac{|\\overrightarrow{u}.\\overrightarrow{k}|}{|\\overrightarrow{u}|.|\\overrightarrow{k}|}=\\frac{1}{3.1}=\\frac{1}{3}$ .</p><p>Vậy $(AB,(Oxy))\\approx 19^\\circ$ .</p><p>» Chọn SAI.</p>'},
    {'id': 1253021, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'short_answer', 'difficulty': 'TH', 'question_text': 'Trong không gian $Oxyz$ cho hai đường thẳng $d_{1}: \\frac{x}{-1}=\\frac{y+1}{2}=\\frac{z}{2}, d_{2}: \\begin{cases} x=2t \\\\ y=1 \\\\ z=1-t \\end{cases}$ . Gọi $\\varphi$ là góc giữa hai đường thẳng $d_{1}, d_{2}$ . Giá trị $\\cos \\varphi$ có dạng $\\frac{a\\sqrt{c}}{b}$ . Tính giá trị biểu thức $P=b-3a+c$ ?', 'options': [], 'correct_option': '8', 'explanation': '<p><strong>Lời giải:</strong></p><p>Trả lời: 8</p><p>Ta có $\\overrightarrow{u}_{d_{1}}=(-1; 2; 2), \\overrightarrow{u}_{d_{2}}=(2; 0; -1)$</p><p>Khi đó $\\cos \\varphi =\\frac{|\\overrightarrow{u}_{d_{1}}.\\overrightarrow{u}_{d_{2}}|}{|\\overrightarrow{u}_{d_{1}}||\\overrightarrow{u}_{d_{2}}|}=\\frac{|-1.2+2.0+2.(-1)|}{\\sqrt{(-1)^{2}+2^{2}+2^{2}}.\\sqrt{2^{2}+0^{2}+(-1)^{2}}}=\\frac{4}{3\\sqrt{5}}=\\frac{4\\sqrt{5}}{15}$ .</p><p>Vậy $a=4,b=15,c=5\\Rightarrow b-3a+c=15-3.4+5=8$</p>'},
    {'id': 1253022, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'short_answer', 'difficulty': 'VDC', 'question_text': 'Trong không gian $Oxyz$ , cho đường thẳng $\\Delta:\\begin{cases} x=1+2t \\\\ y=2+t \\\\ z=-2-t \\end{cases}$ và $(P):-x+2y+2z+5=0$ . Gọi $d$ là đường thẳng đi qua điểm $A(-1;0;-1)$ cắt đường thẳng $\\Delta$ và tạo với mặt phẳng $(P)$ một góc nhỏ nhất. Vectơ chỉ phương $\\overrightarrow{u_{d}}=(a;b;c)$ . Tính tổng $a+2b-3c$ ?', 'options': [], 'correct_option': '9', 'explanation': '<p><strong>Lời giải:</strong></p><p>Trả lời: 9</p><p>Giả sử đường thẳng $d$ cắt đường thẳng $\\Delta _{1}$ tại $B$ , ta có: $B(1+2t;2+t;-2-t)\\in \\Delta _{1}$ .</p><p>Đường thẳng $d$ có VTCP là: $\\overrightarrow{AB}=(2t+2;t+2;-t-1)$ , mặt phẳng $(P)$ có VTPT $\\overrightarrow{n}=(-1;2;2)$ .</p><p>Gọi $\\varphi$ là góc giữa $d$ và $\\Delta _{2}$ , ta có: $\\sin \\varphi =\\frac{|-2t-2+2t+4-2t-2|}{3\\sqrt{6t^{2}+14t+9}}=\\frac{|2t|}{3\\sqrt{6t^{2}+14t+9}}\\ge 0$ , $\\Rightarrow d$ tạo với đường thẳng $\\Delta _{2}$ một góc $\\varphi$ nhỏ nhất khi $\\varphi =0^\\circ$ hay $\\sin \\varphi =0\\Rightarrow t=0$ .</p><p>Khi đó đường thẳng $d$ đi qua điểm $A(-1;0;-1)$ và có VTCP $\\overrightarrow{AB}=(2;2;-1)$ .</p><p>Vậy $a=2,b=2,c=-1\\Rightarrow a+2b-3c=2+2.2-3.(-1)=9$</p>'},
    {'id': 1253023, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'short_answer', 'difficulty': 'VD', 'question_text': 'Trong không gian $Oxyz$ , cho mặt phẳng $(P):ax+by+cz-1=0$ với $c<0$ đi qua 2 điểm $A(0;1;0);B(1;0;0)$ và tạo với $(Oyz)$ một góc $60^\\circ$ . Tính tổng $a+b+c$ ? (Làm tròn đến hàng phần trăm)', 'options': [], 'correct_option': '0,59', 'explanation': '<p><strong>Lời giải:</strong></p><p>Trả lời: 0,59</p><p>Mặt phẳng $(P)$ đi qua 2 điểm A, B nên ta có: $\\begin{cases} b-1=0 \\\\ a-1=0 \\end{cases}\\Rightarrow a=b=1$</p><p>Và $(P)$ tạo với $(Oyz)$ một góc $60^\\circ$ nên $\\cos((P);(Oyz))=\\frac{|a|}{\\sqrt{a^{2}+b^{2}+c^{2}}.\\sqrt{1}}=\\frac{1}{2} (∗)$</p><p>Thay $a=b=1$ vào phương trình $(∗)$ được: $\\sqrt{2+c^{2}}=2\\Rightarrow c=-\\sqrt{2}$</p><p>Khi đó: $a+b+c=2-\\sqrt{2}\\approx 0,59$</p>'},
    {'id': 1253024, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'short_answer', 'difficulty': 'VD', 'question_text': 'Cho hình chóp $S.ABCD$ có đáy là hình thang vuông tại $A$ và $B$ , thỏa mãn điều kiện, $AB=BC=a$ , $AD=2a$ , $SA$ vuông góc với mặt đáy $(ABCD)$ , $SA=a$ . Gọi $M,N$ lần lượt là trung điểm của $SB,CD$ .Tính cosin của góc giữa $MN$ và $(SAC)$ . (Làm tròn kết quả đến hàng phần trăm)', 'options': [], 'correct_option': '0,74', 'explanation': '<p><strong>Lời giải:</strong></p><p>Trả lời: 0,74</p><p>Chọn hệ trục tọa độ như hình vẽ</p><p>zSMyADNBCzSMyADNBC</p><p>z</p><p>S</p><p>M</p><p>y</p><p>A</p><p>D</p><p>N</p><p>B</p><p>C</p><p>z</p><p>S</p><p>M</p><p>y</p><p>A</p><p>D</p><p>N</p><p>B</p><p>C</p><p>Chọn đơn vị là a</p><p>Có $A(0;0;0),B(1;0;0),C(1;1;0),D(0;2;0),S(0;0;1),M(\\frac{1}{2};0;\\frac{1}{2}),N(\\frac{1}{2};\\frac{3}{2};0).$</p><p>Vecto chỉ phương của $\\overrightarrow{MN}$ là $\\overrightarrow{MN}=(0;\\frac{3}{2};\\frac{-1}{2})\\Rightarrow 2\\overrightarrow{MN}=(0;3;-1)$</p><p>Vecto pháp tuyến của $(SAC)$ là $\\overrightarrow{n}=[\\overrightarrow{AC},\\overrightarrow{AS}]=(1;-1;0)$</p><p>Vậy $\\sin(MN,(SAC))=\\frac{|3|}{\\sqrt{9+1}.\\sqrt{2}}=\\frac{3\\sqrt{5}}{10}$</p><p>Suy ra: $\\cos(MN,(SAC))=\\sqrt{1-(\\frac{3\\sqrt{5}}{10})^{2}}=\\frac{\\sqrt{55}}{10}\\approx 0,74$</p>'},
    {'id': 1253025, 'material_id': 12531, 'deferred_target': 'Bai 16 - Goc Oxyz', 'question_type': 'short_answer', 'difficulty': 'VD', 'question_text': 'Trong không gian $Oxyz$, cho điểm $A(1;2;-3)$, mặt phẳng $(P): 3x+y-z-1=0$ và mặt phẳng $(Q): x+3y+z-3=0$. Gọi $\\Delta$ là đường thẳng đi qua $A$, cắt và vuông góc với giao tuyến của $(P)$ và $(Q)$. Tính $\\sin$ của góc tạo bởi đường thẳng $\\Delta$ và mặt phẳng $(P)$ (làm tròn đến chữ số thập phân thứ hai).', 'options': [], 'correct_option': '0,94', 'explanation': '<p><strong>Lời giải:</strong></p><p>Trả lời: 0,94.</p><p>Giao tuyến $d$ của $(P)$ và $(Q)$ đi qua $M_0(0;1;0)$ và có VTCP $\\overrightarrow{u}_d=[\\overrightarrow{n}_P,\\overrightarrow{n}_Q]=[(3;1;-1),(1;3;1)]=(4;-4;8)=4(1;-1;2)$.</p><p>Phương trình tham số $d:\\begin{cases} x=t \\\\ y=1-t \\\\ z=2t \\end{cases}$. Gọi $B=\\Delta\\cap d\\Rightarrow B(t;1-t;2t)$, $\\overrightarrow{AB}=(t-1;-t-1;2t+3)$.</p><p>Vì $\\Delta\\perp d\\Leftrightarrow \\overrightarrow{AB}\\cdot(1;-1;2)=0\\Leftrightarrow (t-1)+(t+1)+2(2t+3)=0\\Leftrightarrow 6t+6=0\\Leftrightarrow t=-1\\Rightarrow B(-1;2;-2)$.</p><p>Suy ra $\\overrightarrow{AB}=(-2;0;1)$. Vậy $\\sin(\\Delta,(P))=|\\cos(\\overrightarrow{AB},\\overrightarrow{n}_P)|=\\dfrac{|-2\\cdot 3+0\\cdot 1+1\\cdot(-1)|}{\\sqrt{5}\\cdot\\sqrt{11}}=\\dfrac{7}{\\sqrt{55}}\\approx 0{,}94$.</p>'},
]


def main():
    raw = get_part1_questions() + get_part2_questions() + get_part3_questions()
    assert len(raw) == 141, f"Expected 141 questions, got {len(raw)}"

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
        r["q"] = sanitize_lr(r["q"])
        if r["t"] == "multiple_choice":
            r["o"] = [sanitize_lr(x) for x in r["o"]]
        elif r["t"] == "true_false":
            for item in r["o"]:
                item["text"] = sanitize_lr(item["text"])
        r["e"] = sanitize_lr(polish_explanation_text(r["e"]))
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
            dq["question_text"] = sanitize_lr(polish_question_text(dq["question_text"]))
            if dq["question_type"] == "multiple_choice":
                dq["options"] = [sanitize_lr(polish_option_text(x)) for x in dq["options"]]
                dq["explanation"] = sanitize_lr(polish_explanation_text(clean_mc_explanation(dq["explanation"])))
            elif dq["question_type"] == "true_false":
                for opt in dq["options"]:
                    opt["text"] = sanitize_lr(polish_option_text(opt["text"]))
                dq["explanation"] = sanitize_lr(polish_explanation_text(dq["explanation"]))
            else:
                dq["explanation"] = sanitize_lr(polish_explanation_text(dq["explanation"]))
            existing.append(dq)
            added += 1
    open(DEFERRED_PATH, "w", encoding="utf-8").write(json.dumps(existing, ensure_ascii=False, indent=4))
    print(f"Updated {DEFERRED_PATH}: added {added}, total={len(existing)} deferred questions.")


if __name__ == "__main__":
    main()
