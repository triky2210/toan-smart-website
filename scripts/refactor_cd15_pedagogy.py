# -*- coding: utf-8 -*-
"""
Chuẩn hóa sư phạm toàn diện Bài 15: Giới hạn của dãy số (js/nhch11-cd15-data.js).
"""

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

PATH = "js/nhch11-cd15-data.js"
REMOVE_IDS = {
    1151140,   # trùng #1151118
    1151146,   # trùng #1151120, lỗi \[...\]
    1151144,   # trùng #1151708
    1151148,   # trùng #1151121
    1151121,   # 4 bài cồng kềnh gộp trong 1 câu TN
    1151207,   # trùng #1151709
    115130106, # trùng #1151301
    1151711,   # Olympiad Gauss circle + tích phân vượt cấp + sai đáp án
    1151727,   # đề hỏng mất công thức S_n, lẫn rác
    1151734,   # lũy thừa 2018 cồng kềnh đánh đố
}


def hint3(h1: str, h2: str, h3: str) -> list:
    return [
        {"title": "Định hướng & Phương pháp giải", "content": polish_latex(h1)},
        {"title": "Công thức / Bước khởi đầu", "content": polish_latex(h2)},
        {"title": "Lưu ý bẫy & Mẹo kiểm tra", "content": polish_latex(h3)},
    ]


NEW_CLUSTERS = {
    "15_1_theory": [
        "Lý thuyết & giới hạn đặc biệt của dãy số",
        "Nhận biết định nghĩa, giới hạn cơ bản $\\lim \\dfrac{1}{n^k} = 0$, $\\lim q^n = 0$ ($|q|<1$) và quy tắc tính giới hạn",
        hint3(
            "Nhớ chính xác định nghĩa giới hạn hữu hạn, giới hạn vô cực và các giới hạn đặc biệt của dãy số.",
            "Ghi nhớ: $\\lim \\dfrac{1}{n^k}=0$ ($k\\in\\mathbb{N}^*$), $\\lim q^n = 0$ khi $|q|<1$, và $\\lim q^n = +\\infty$ khi $q > 1$.",
            "Kiểm tra kỹ điều kiện dấu của mẫu số hoặc điều kiện $|q|<1$ vs $q>1$ trước khi kết luận."
        ),
    ],
    "15_1_zero": [
        "Nhận diện dãy số có giới hạn $0$ hoặc khác $0$",
        "Kiểm tra điều kiện $q^n \\to 0$ ($|q|<1$) hoặc so sánh bậc tử và bậc mẫu",
        hint3(
            "Ước lượng bậc cao nhất của tử và mẫu hoặc cơ số của lũy thừa khi $n \\to +\\infty$.",
            "Nếu bậc tử nhỏ hơn bậc mẫu thì giới hạn bằng $0$; nếu bậc tử bằng bậc mẫu thì giới hạn bằng tỉ số hệ số bậc cao nhất.",
            "Chú ý các dãy có $\\dfrac{\\sin n}{\\sqrt{n}}$: vì $|\\sin n| \\le 1$ nên giới hạn cũng bằng $0$."
        ),
    ],
    "15_1_ops": [
        "Tính giới hạn bằng quy tắc tổng, hiệu, tích, thương",
        "Áp dụng trực tiếp quy tắc giới hạn hoặc chuyển từ công thức cấp số cộng",
        hint3(
            "Áp dụng các định lí về giới hạn hữu hạn của tổng, hiệu, tích, thương các dãy số hội tụ.",
            "Nếu biết $\\lim u_n = a$ và $\\lim v_n = b$ thì $\\lim(cu_n + dv_n) = ca + db$, $\\lim(u_n v_n) = ab$.",
            "Nếu đề cho cấp số cộng $(u_n)$, viết công thức số hạng tổng quát $u_n = u_1 + (n-1)d$ trước khi tính giới hạn."
        ),
    ],
    "15_2_rat_lt": [
        "Phân thức hữu tỉ có bậc tử nhỏ hơn bậc mẫu",
        "Chia cả tử và mẫu cho lũy thừa bậc cao nhất của $n$, giới hạn bằng $0$",
        hint3(
            "Nhận diện bậc của đa thức tử nhỏ hơn bậc của đa thức mẫu khi $n \\to +\\infty$.",
            "Chia cả tử và mẫu cho $n^k$ với $k$ là bậc của mẫu số.",
            "Mọi số hạng dạng $\\dfrac{c}{n^m}$ ($m \\ge 1$) đều tiến về $0$, nên giới hạn thu được bằng $0$."
        ),
    ],
    "15_2_rat_eq": [
        "Phân thức hữu tỉ có bậc tử bằng bậc mẫu",
        "Chia cả tử và mẫu cho $n^k$ bậc cao nhất, lấy tỉ số hệ số bậc cao nhất",
        hint3(
            "Xác định bậc cao nhất $k$ của $n$ ở cả tử và mẫu (kể cả khi viết dưới dạng tích các nhân tử).",
            "Chia cả tử và mẫu cho $n^k$ rồi sử dụng $\\lim \\dfrac{c}{n^m} = 0$.",
            "Chú ý dấu của hệ số bậc cao nhất khi nhân tử có dạng $(a - bn)^p$."
        ),
    ],
    "15_2_exp_ratio": [
        "Phân thức chứa lũy thừa $a^n$",
        "Chia cả tử và mẫu cho lũy thừa có cơ số lớn nhất",
        hint3(
            "Xác định cơ số dương lớn nhất trong các lũy thừa xuất hiện ở tử và mẫu.",
            "Đưa về cùng số mũ $n$ (ví dụ $a^{n+1} = a\\cdot a^n$) rồi chia cả tử và mẫu cho lũy thừa có cơ số lớn nhất.",
            "Áp dụng $\\lim q^n = 0$ với $|q| < 1$ để rút gọn nhanh."
        ),
    ],
    "15_2_exp_inf": [
        "Giới hạn hiệu hai lũy thừa",
        "Đặt lũy thừa có cơ số lớn nhất làm nhân tử chung",
        hint3(
            "So sánh các cơ số của lũy thừa khi $n \\to +\\infty$.",
            "Đặt $a^n$ với $a$ là cơ số lớn nhất ra ngoài làm nhân tử chung.",
            "Xác định đúng dấu của biểu thức trong ngoặc để kết luận $+\\infty$ hay $-\\infty$."
        ),
    ],
    "15_3_inf_poly": [
        "Giới hạn vô cực của đa thức và phân thức (bậc tử > bậc mẫu)",
        "Đặt $n^k$ bậc cao nhất ra ngoài để xét dấu giới hạn vô cực",
        hint3(
            "Khi bậc tử lớn hơn bậc mẫu hoặc là đa thức bậc $k \\ge 1$, giới hạn sẽ là $+\\infty$ hoặc $-\\infty$.",
            "Đặt $n^k$ ra ngoài làm nhân tử chung (với đa thức) hoặc chia tử và mẫu cho bậc của mẫu.",
            "Kiểm tra kỹ dấu của hệ số bậc cao nhất để không nhầm giữa $+\\infty$ và $-\\infty$."
        ),
    ],
    "15_3_sqrt_ratio": [
        "Phân thức chứa căn thức dạng $\\dfrac{\\infty}{\\infty}$",
        "Đưa $n$ bậc cao nhất ra ngoài căn thức rồi rút gọn",
        hint3(
            "Xác định bậc của $n$ bên trong và bên ngoài dấu căn (vì $n \\to +\\infty$ nên $\\sqrt{n^2} = n$).",
            "Chia cả tử và mẫu cho lũy thừa bậc cao nhất tương ứng của $n$.",
            "Nếu trong căn có tổng cấp số cộng, rút gọn tổng đó thành đa thức theo $n$ trước khi lấy căn."
        ),
    ],
    "15_3_conj2": [
        "Nhân liên hợp căn bậc 2 dạng $\\infty - \\infty$",
        "Nhân biểu thức liên hợp $A - B = \\dfrac{A^2 - B^2}{A + B}$ để khử vô định",
        hint3(
            "Kiểm tra xem hai hạng tử có triệt tiêu bậc cao nhất hay không; nếu triệt tiêu mới cần nhân liên hợp.",
            "Áp dụng hằng đẳng thức $\\sqrt{A} - \\sqrt{B} = \\dfrac{A - B}{\\sqrt{A} + \\sqrt{B}}$ rồi chia tử và mẫu cho $n$.",
            "Nếu hai căn có hệ số bậc cao nhất khác nhau thì không cần nhân liên hợp, chỉ cần đặt $n$ ra ngoài."
        ),
    ],
    "15_3_tln_step": [
        "Biến đổi khử vô định từng bước (Trả lời ngắn)",
        "Thực hiện nhân liên hợp hoặc chia bậc cao nhất để xác định các hệ số trung gian",
        hint3(
            "Thực hiện đúng phép biến đổi đại số tương đương mà đề bài gợi ý (nhân liên hợp hoặc đặt nhân tử chung).",
            "Đối chiếu từng hệ số $a, b, c$ ở tử và mẫu sau khi rút gọn với biểu thức mục tiêu của đề.",
            "Kiểm tra kỹ dấu cộng/trừ trước khi tính giá trị biểu thức cuối cùng."
        ),
    ],
    "15_4_csn_sum": [
        "Tổng cấp số nhân lùi vô hạn",
        "Áp dụng công thức $S = \\dfrac{u_1}{1 - q}$ với $|q| < 1$",
        hint3(
            "Xác định số hạng đầu $u_1$ và công bội $q$ của cấp số nhân lùi vô hạn.",
            "Kiểm tra điều kiện $|q| < 1$ rồi thay vào công thức $S = \\dfrac{u_1}{1 - q}$.",
            "Chú ý dấu của công bội $q$ nếu tổng đan dấu (ví dụ $q < 0$ thì $1 - q = 1 + |q|$)."
        ),
    ],
    "15_4_decimal": [
        "Đổi số thập phân vô hạn tuần hoàn ra phân số",
        "Tách phần thập phân tuần hoàn thành tổng cấp số nhân lùi vô hạn",
        hint3(
            "Tách phần nguyên và phần không tuần hoàn ra riêng, viết phần lặp vô hạn thành tổng cấp số nhân lùi vô hạn.",
            "Tìm $u_1$ của chu kì lặp đầu tiên và công bội $q = 10^{-k}$ (với $k$ là số chữ số trong chu kì).",
            "Tính tổng $\\dfrac{u_1}{1-q}$, cộng lại phần nguyên rồi rút gọn thành phân số tối giản."
        ),
    ],
    "15_5_polygon": [
        "Dãy hình vuông, tam giác lồng nhau vô hạn",
        "Thiết lập công bội diện tích hoặc chu vi theo tỉ lệ đồng dạng",
        hint3(
            "Tìm mối liên hệ cạnh (hoặc diện tích) giữa hai hình liên tiếp bằng định lí Pythagore hoặc tam giác đồng dạng.",
            "Xác định công bội $q = \\dfrac{S_2}{S_1}$ (hoặc $\\dfrac{C_2}{C_1}$) với $0 < q < 1$.",
            "Áp dụng công thức tổng cấp số nhân lùi vô hạn $S = \\dfrac{u_1}{1 - q}$."
        ),
    ],
    "15_5_polyline_circle": [
        "Đường gấp khúc vô hạn",
        "Tìm tỉ số độ dài hai đoạn liên tiếp bằng lượng giác trong tam giác vuông",
        hint3(
            "Tính độ dài đoạn đầu tiên $AA_1$ và biểu diễn $A_1A_2$ theo $AA_1$ dựa vào góc nhọn của tam giác vuông.",
            "Nhận ra các đoạn thẳng tạo thành cấp số nhân lùi vô hạn với công bội $q = \\cos\\alpha$ hoặc $\\sin\\alpha$.",
            "Thay vào công thức $S = \\dfrac{u_1}{1 - q}$ và trục căn thức ở mẫu nếu cần."
        ),
    ],
    "15_6_bounce_stack": [
        "Quả bóng nảy & mô hình xếp chồng vô hạn",
        "Tách riêng quãng đường rơi ban đầu và tổng quãng đường nảy lên - rơi xuống 2 chiều",
        hint3(
            "Mô hình hóa từng lần nảy hoặc từng tầng khối cầu thành một cấp số nhân lùi vô hạn.",
            "Với bài toán bóng nảy: tổng quãng đường bằng $h_0 + 2\\cdot \\dfrac{h_1}{1 - q}$ (vì từ lần nảy thứ nhất đều có 1 lượt lên và 1 lượt xuống).",
            "Với mô hình khối cầu xếp chồng: chiều cao mỗi khối cầu là đường kính $2R_k$, không phải bán kính $R_k$."
        ),
    ],
    "15_6_saturation": [
        "Nồng độ thuốc, tái chế & tăng trưởng bão hòa",
        "Thiết lập dãy số tích lũy và lấy giới hạn khi $n \\to +\\infty$",
        hint3(
            "Đọc kỹ đề bài để phân biệt lượng tồn dư theo chu kì và tổng lượng tích lũy vô hạn.",
            "Biểu diễn đại lượng sau $n$ chu kì dưới dạng tổng cấp số nhân lùi vô hạn rồi cho $n \\to +\\infty$.",
            "Chú ý đơn vị tính (mg, $\\text{m}^3$, đồng) và yêu cầu làm tròn của đề bài."
        ),
    ],
    "15_7_sum_squeeze": [
        "Tổng sai phân, tích rút gọn & định lí kẹp",
        "Phân tích số hạng tổng quát về dạng hiệu hai phân thức liên tiếp hoặc dùng đánh giá kẹp",
        hint3(
            "Nhận diện dạng tổng các phân thức có mẫu là tích hai nhân tử liên tiếp hoặc tổng lũy thừa.",
            "Dùng công thức tách $\\dfrac{1}{k(k+1)} = \\dfrac{1}{k} - \\dfrac{1}{k+1}$ hoặc $\\sum_{k=1}^n k^2 = \\dfrac{n(n+1)(2n+1)}{6}$ để rút gọn.",
            "Với bất đẳng thức $|u_n - L| < v_n$ mà $\\lim v_n = 0$ thì suy ra ngay $\\lim u_n = L$."
        ),
    ],
    "15_7_param": [
        "Giới hạn dãy số chứa tham số & Đúng/Sai tổng hợp",
        "Tính giới hạn theo tham số trước rồi giải phương trình, bất phương trình hoặc xét từng mệnh đề",
        hint3(
            "Xem tham số $a, m$ như hằng số, tính giới hạn của dãy số theo tham số đó.",
            "Lưu ý điều kiện để biểu thức vô định $\\infty - \\infty$ có giới hạn hữu hạn (triệt tiêu bậc cao nhất).",
            "Với câu Đúng/Sai, kiểm tra độc lập từng mệnh đề a), b), c), d) sau khi tìm được công thức giới hạn."
        ),
    ],
    "15_7_cbrt_mix": [
        "Liên hợp căn bậc 3 & ghép căn bậc 2 - bậc 3",
        "Thêm bớt hạng tử bậc nhất rồi áp dụng liên hợp bậc 2 và bậc 3",
        hint3(
            "Khi có hiệu căn bậc 2 và căn bậc 3 triệt tiêu bậc cao nhất, cần thêm bớt một đa thức trung gian.",
            "Tách thành hai giới hạn: một giới hạn dùng $\\sqrt{A} - B = \\dfrac{A - B^2}{\\sqrt{A}+B}$ và một giới hạn dùng $\\sqrt[3]{C} - D = \\dfrac{C - D^3}{\\sqrt[3]{C^2}+D\\sqrt[3]{C}+D^2}$.",
            "Kiểm tra kỹ dấu khi nhóm hạng tử thêm bớt."
        ),
    ],
    "15_7_recurrence": [
        "Dãy truy hồi & hệ giới hạn",
        "Đặt dãy phụ $v_n = u_n - c$ đưa về cấp số nhân hoặc chuyển qua giới hạn hai vế",
        hint3(
            "Với dãy $u_{n+1} = a u_n + b$ ($a \\ne 1$), tìm hằng số $c = ac + b$ để đặt $v_n = u_n - c$.",
            "Chứng minh $(v_n)$ là cấp số nhân công bội $a$, từ đó suy ra công thức tổng quát của $u_n$.",
            "Nếu đề đã cho tồn tại giới hạn hữu hạn, có thể chuyển qua giới hạn hai vế $\\lim u_{n+1} = \\lim u_n = L$."
        ),
    ],
}


def main():
    txt = open(PATH, encoding="utf-8").read()
    m_raw = re.search(r"const RAW = (\[.*?\]);\s*\n", txt, re.S)
    raw = json.loads(m_raw.group(1))

    # 1. Remove duplicates / bad questions
    raw = [r for r in raw if r["id"] not in REMOVE_IDS]

    # 2. Specific content & answer fixes
    for r in raw:
        qid = r["id"]
        if qid == 1151106:
            r["a"] = 1
        elif qid == 115130101:
            r["a"] = 2
            r["e"] = (
                "<p><strong>Lời giải:</strong></p>"
                "<p>Ta có $1+5+\\dots+(4n-3)$ là tổng của $n$ số hạng đầu của cấp số cộng có $u_1=1$, $d=4$ nên:</p>"
                "<p>$1+5+\\dots+(4n-3)=\\dfrac{n[2\\cdot 1+(n-1)\\cdot 4]}{2}=2n^2-n$.</p>"
                "<p>Do đó $\\lim \\dfrac{\\sqrt{1+5+\\dots+(4n-3)}}{2n-1}=\\lim \\dfrac{\\sqrt{2n^2-n}}{2n-1}=\\lim \\dfrac{\\sqrt{2-\\frac{1}{n}}}{2-\\frac{1}{n}}=\\dfrac{\\sqrt{2}}{2}$.</p>"
            )
        elif qid == 1151731:
            r["a"] = 1
            r["d"] = "VD"
        elif qid == 1151714:
            r["a"] = [0, 0, 1, 0]
            r["o"][2]["is_correct"] = True
            r["q"] = "Đặt $I=\\lim(\\sqrt{n^{2}+a^{2}n}-\\sqrt{n^{2}+(a+2)n+1})$. Khi đó:"
            r["e"] = (
                "<p><strong>Lời giải:</strong></p>"
                "<p>Ta có $I=\\lim \\dfrac{(a^{2}-a-2)n-1}{\\sqrt{n^{2}+a^{2}n}+\\sqrt{n^{2}+(a+2)n+1}}=\\lim \\dfrac{a^{2}-a-2-\\frac{1}{n}}{\\sqrt{1+\\frac{a^{2}}{n}}+\\sqrt{1+\\frac{a+2}{n}+\\frac{1}{n^{2}}}}=\\dfrac{a^{2}-a-2}{2}$.</p>"
                "<p>(a) Mệnh đề viết sai mẫu số biểu thức liên hợp.</p><p>» Chọn SAI.</p>"
                "<p>(b) Khi $I=0\\Leftrightarrow a^{2}-a-2=0\\Leftrightarrow \\left[\\begin{aligned} a=-1 \\\\ a=2 \\end{aligned}\\right.$ (có 2 giá trị $a$ thỏa mãn).</p><p>» Chọn SAI.</p>"
                "<p>(c) Tổng các giá trị $a$ tìm được là $-1+2=1$.</p><p>» Chọn ĐÚNG.</p>"
                "<p>(d) Khi $I=1\\Leftrightarrow \\dfrac{a^{2}-a-2}{2}=1\\Leftrightarrow a^{2}-a-4=0\\Leftrightarrow a=\\dfrac{1\\pm\\sqrt{17}}{2}$ (không có giá trị nguyên nào).</p><p>» Chọn SAI.</p>"
            )
        elif qid == 1151715:
            r["q"] = "Biết $\\lim(\\sqrt{n^{2}-8n}-n+a^{2})=0$. Khi đó:"
            r["d"] = "VD"
            r["e"] = (
                "<p><strong>Lời giải:</strong></p>"
                "<p>Ta có $\\lim(\\sqrt{n^{2}-8n}-n+a^{2})=\\lim \\dfrac{(2a^{2}-8)n-a^{4}}{\\sqrt{n^{2}-8n}+n-a^{2}}=\\lim \\dfrac{2a^{2}-8-\\frac{a^{4}}{n}}{\\sqrt{1-\\frac{8}{n}}+1-\\frac{a^{2}}{n}}=a^{2}-4$.</p>"
                "<p>Theo giả thiết $a^{2}-4=0\\Leftrightarrow a=\\pm 2$.</p>"
                "<p>(a) Có 2 giá trị $a$ thỏa mãn là $a\\in\\{-2;2\\}$.</p><p>» Chọn SAI.</p>"
                "<p>(b) Tổng các giá trị $a$ tìm được bằng $-2+2=0$.</p><p>» Chọn ĐÚNG.</p>"
                "<p>(c) Chỉ có 1 giá trị nguyên âm là $a=-2$.</p><p>» Chọn SAI.</p>"
                "<p>(d) Tích các giá trị $a$ tìm được bằng $(-2)\\cdot 2=-4$.</p><p>» Chọn ĐÚNG.</p>"
            )
        elif qid == 115140201:
            r["q"] = "Tìm dạng hữu tỉ của số thập phân vô hạn tuần hoàn $P=2{,}13131313\\dots$."
            r["e"] = (
                "<p><strong>Lời giải:</strong></p>"
                "<p>Ta có $P=2+\\dfrac{13}{100}+\\dfrac{13}{100^{2}}+\\dots=2+\\dfrac{\\frac{13}{100}}{1-\\frac{1}{100}}=2+\\dfrac{13}{99}=\\dfrac{211}{99}$.</p>"
            )
        elif qid == 1151124:
            r["e"] = "<p><strong>Lời giải:</strong></p><p>Theo định nghĩa giới hạn hữu hạn của dãy số, ta nói dãy số $(u_n)$ có giới hạn là số $a$ khi $n\\to +\\infty$ nếu $\\lim\\limits_{n\\to +\\infty}(u_n-a)=0$.</p>"
        elif qid == 1151129:
            r["e"] = "<p><strong>Lời giải:</strong></p><p>Áp dụng giới hạn đặc biệt $\\lim \\dfrac{c}{n}=0$ với $c=2018$, ta có $\\lim \\dfrac{2018}{n}=0$.</p>"
        elif qid == 1151201:
            r["e"] = "<p><strong>Lời giải:</strong></p><p>Áp dụng giới hạn đặc biệt $\\lim q^n=+\\infty$ với $q=2>1$, ta có $\\lim\\limits_{n\\to +\\infty} 2^n=+\\infty$.</p>"
        elif qid == 1151202:
            r["e"] = "<p><strong>Lời giải:</strong></p><p>Ta có $\\lim \\dfrac{100^{n+1}+3\\cdot 99^{n}}{10^{2n}-2\\cdot 98^{n+1}}=\\lim \\dfrac{100\\cdot 100^{n}+3\\cdot 99^{n}}{100^{n}-2\\cdot 98\\cdot 98^{n}}=\\lim \\dfrac{100+3\\cdot\\left(\\frac{99}{100}\\right)^{n}}{1-196\\cdot\\left(\\frac{98}{100}\\right)^{n}}=100$.</p>"
        elif qid == 1151301:
            r["e"] = (
                "<p><strong>Lời giải:</strong></p>"
                "<p>Ta có $T=\\lim(\\sqrt{16^{n+1}+4^{n}}-\\sqrt{16^{n+1}+3^{n}})=\\lim \\dfrac{4^{n}-3^{n}}{\\sqrt{16^{n+1}+4^{n}}+\\sqrt{16^{n+1}+3^{n}}}$.</p>"
                "<p>$=\\lim \\dfrac{1-\\left(\\frac{3}{4}\\right)^{n}}{\\sqrt{16+\\left(\\frac{1}{4}\\right)^{n}}+\\sqrt{16+\\left(\\frac{3}{4}\\right)^{n}}}=\\dfrac{1}{4+4}=\\dfrac{1}{8}$.</p>"
            )
        elif qid == 1151147:
            r["e"] = r["e"].replace("<p>Vậy Chọn A.</p>", "")
        elif qid == 1151708:
            r["q"] = r["q"].replace("Gọi $S=", "Gọi $S_n=")
            r["e"] = r["e"].replace("$d=-\\dfrac{1}{5}$", "$q=-\\dfrac{1}{5}$")
        elif qid == 1151732:
            r["e"] = r["e"].replace("\\[", "$").replace("\\]", "$")
        elif qid == 1151105:
            r["q"] = "Tìm $I=\\lim \\dfrac{7n^{2}-2n^{3}+1}{3n^{3}+2n^{2}+1}$."
        elif qid == 1151713:
            r["q"] = "Cho dãy số $(u_{n})$ với $u_{n}=\\dfrac{4n^{2}+n+2}{an^{2}+5}$."
        elif qid == 1151107:
            r["q"] = "Tính giới hạn $L=\\lim \\dfrac{2n+1}{2+n-n^{2}}$."
        elif qid == 1151308:
            r["q"] = "Tính $\\lim(-2n^{2019}+3n^{2018}+4)$."
        elif qid == 1151602:
            r["q"] = r["q"].replace("quảng đường", "quãng đường").replace("không máy nữa", "không nảy nữa")
            r["e"] = r["e"].replace("quảng đường", "quãng đường")
        elif qid == 1151603:
            r["q"] = r["q"].replace("$4%$", "$4\\%$")
        elif qid == 1151702:
            r["q"] = r["q"].replace("nếu $q>1$?", "nếu $q>1$.")

    # 3. Add 2 basic NB questions for 15.1 (15_1_ops)
    raw.extend([
        {
            "id": 1151149, "m": 11511, "cl": "15_1_ops", "fm": "", "t": "multiple_choice", "d": "NB",
            "q": "Cho hai dãy số $(u_{n})$, $(v_{n})$ thỏa mãn $\\lim u_{n}=3$ và $\\lim v_{n}=-2$. Giá trị của $\\lim(2u_{n}-3v_{n})$ bằng",
            "o": ["A. $0$.", "B. $12$.", "C. $-12$.", "D. $6$."],
            "a": 1,
            "e": "<p><strong>Lời giải:</strong></p><p>Áp dụng quy tắc tính giới hạn: $\\lim(2u_{n}-3v_{n})=2\\lim u_{n}-3\\lim v_{n}=2\\cdot 3-3\\cdot(-2)=12$.</p>",
            "vc": 0, "is_m": True, "fid": 1151149,
        },
        {
            "id": 1151150, "m": 11511, "cl": "15_1_ops", "fm": "", "t": "multiple_choice", "d": "NB",
            "q": "Cho hai dãy số $(u_{n})$, $(v_{n})$ thỏa mãn $\\lim u_{n}=4$ và $\\lim v_{n}=-3$. Giá trị của $\\lim(u_{n}\\cdot v_{n})$ bằng",
            "o": ["A. $1$.", "B. $-12$.", "C. $12$.", "D. $-1$."],
            "a": 1,
            "e": "<p><strong>Lời giải:</strong></p><p>Áp dụng quy tắc tính giới hạn của tích: $\\lim(u_{n}\\cdot v_{n})=\\lim u_{n}\\cdot \\lim v_{n}=4\\cdot(-3)=-12$.</p>",
            "vc": 0, "is_m": True, "fid": 1151150,
        },
    ])

    # 4. Re-route modules (m), clusters (cl), difficulties (d)
    RAT_LT = {1151103, 1151104, 1151106, 1151107, 1151126, 1151127, 1151128}
    RAT_EQ = {1151105, 1151109, 1151110, 1151112, 1151113, 1151114, 1151115, 1151117, 1151131, 1151132, 1151133, 1151134, 1151135, 1151136, 1151137, 1151138, 1151139}
    EXP_RATIO = {1151143, 1151202, 1151204, 1151206}
    SUM_SQUEEZE = {1151118, 1151122, 1151123, 1151130, 1151141}

    DIFF_OVERRIDE = {
        1151702: "TH",
        1151708: "TH",
        1151147: "VD",
        1151705: "TH",
        1151713: "TH",
        1151718: "TH",
        1151719: "TH",
        1151720: "TH",
        1151721: "TH",
        1151704: "VD",
        1151728: "VD",
        1151717: "VD",
        1151709: "VD",
        1151723: "VD",
        1151725: "VD",
        1151722: "VD",
    }

    for r in raw:
        qid = r["id"]
        if qid in {1151201, 1151205, 1151702}:
            r["m"] = 11511
            r["cl"] = "15_1_theory"
        elif qid in RAT_LT:
            r["m"] = 11512
            r["cl"] = "15_2_rat_lt"
        elif qid in RAT_EQ:
            r["m"] = 11512
            r["cl"] = "15_2_rat_eq"
        elif qid in EXP_RATIO:
            r["m"] = 11512
            r["cl"] = "15_2_exp_ratio"
        elif qid == 1151203:
            r["m"] = 11512
            r["cl"] = "15_2_exp_inf"
        elif qid in {1151119, 1151147}:
            r["m"] = 11513
            r["cl"] = "15_3_conj2"
        elif qid == 115130101:
            r["m"] = 11513
            r["cl"] = "15_3_sqrt_ratio"
        elif qid in {1151305, 1151708}:
            r["m"] = 11514
            r["cl"] = "15_4_csn_sum"
        elif qid in SUM_SQUEEZE:
            r["m"] = 11517
            r["cl"] = "15_7_sum_squeeze"
        elif qid == 1151145:
            r["m"] = 11517
            r["cl"] = "15_7_recurrence"

        if qid in DIFF_OVERRIDE:
            r["d"] = DIFF_OVERRIDE[qid]

    # 5. Polish text, options, explanations, and shuffle_options
    for r in raw:
        r["q"] = polish_question_text(r["q"])
        if r["t"] == "multiple_choice":
            r["o"] = [polish_option_text(x) for x in r["o"]]
            r["e"] = clean_mc_explanation(r["e"])
            if explanation_refs_option_letters(r["e"]):
                r["so"] = False
            else:
                r.pop("so", None)
        elif r["t"] == "true_false":
            for item in r["o"]:
                item["text"] = polish_option_text(item["text"])
        r["e"] = polish_explanation_text(r["e"])

    # 6. Ultra-fine Family grouping
    def get_fm(r):
        cl = r["cl"]
        qt = r["q"]
        t = r["t"]
        d = r["d"]
        if cl == "15_2_rat_lt":
            if "2n+5" in qt or "5n+3" in qt or "2n+7" in qt or "5n+2" in qt:
                return ("fam_15_2_rat_lt_deg1", "Phân thức hữu tỉ bậc 0/1", "Tính giới hạn $\\lim \\dfrac{c}{an+b} = 0$.")
            return ("", "", "")
        if cl == "15_2_rat_eq":
            if d == "NB" and ("n^{4}" in qt or "n^{3}" in qt or "n^{5}" in qt):
                return ("fam_15_2_rat_eq_hi", "Phân thức hữu tỉ bậc $\\ge 3$ (NB)", "Chia cả tử và mẫu cho lũy thừa bậc cao nhất của $n$.")
            if d == "NB" and ("n^{2}" in qt):
                return ("fam_15_2_rat_eq_deg2", "Phân thức hữu tỉ bậc 2 (NB)", "Chia cả tử và mẫu cho $n^2$.")
            if d == "NB":
                return ("fam_15_2_rat_eq_deg1", "Phân thức hữu tỉ bậc 1 (NB)", "Chia cả tử và mẫu cho $n$.")
            return ("", "", "")
        if cl == "15_3_conj2" and t == "multiple_choice":
            if "16^{n+1}" in qt:
                return ("fam_15_3_conj_exp", "Nhân liên hợp chứa lũy thừa", "Nhân liên hợp biểu thức $\\sqrt{a^n + b^n} - \\sqrt{a^n + c^n}$.")
            if "\\sqrt{n}(" in qt:
                return ("fam_15_3_conj_sqrtn", "Nhân liên hợp $\\sqrt{n}(\\sqrt{n+a}-\\sqrt{n+b})$", "Nhân liên hợp rồi chia cả tử và mẫu cho $\\sqrt{n}$.")
            if "9n^{2}" in qt and "4n^{2}" in qt:
                return ("", "", "")
            if d == "TH":
                return ("fam_15_3_conj_poly", "Nhân liên hợp $\\sqrt{n^2+bn+c}-n$", "Nhân liên hợp khử $n^2$ rồi chia cho $n$.")
        if cl == "15_4_csn_sum" and t == "multiple_choice":
            return ("fam_15_4_csn", "Tính tổng cấp số nhân lùi vô hạn", "Áp dụng công thức $S = \\dfrac{u_1}{1-q}$ với $|q|<1$.")
        if cl == "15_4_decimal" and t == "multiple_choice":
            return ("fam_15_4_dec", "Đổi số thập phân vô hạn tuần hoàn (TN)", "Tách phần lặp thành cấp số nhân lùi vô hạn.")
        if cl == "15_7_cbrt_mix" and t == "multiple_choice":
            if "\\sqrt{n" in qt and "\\sqrt[3]" in qt:
                return ("fam_15_7_cbrt_sqrt", "Ghép căn bậc 2 và căn bậc 3", "Thêm bớt hạng tử bậc nhất rồi nhân liên hợp từng phần.")
            return ("fam_15_7_cbrt_only", "Nhân liên hợp căn bậc 3", "Áp dụng hằng đẳng thức $A^3 - B^3$ để khử căn bậc 3.")
        return ("", "", "")

    fam_dict = {}
    groups = defaultdict(list)
    for r in raw:
        fk, ft, fd = get_fm(r)
        if fk:
            fk_full = f"{fk}_{r['d']}"
            r["fm"] = fk_full
            fam_dict[fk_full] = [ft, fd]
            groups[(r["m"], r["cl"], r["t"], r["d"], fk_full)].append(r)
        else:
            r["fm"] = ""
            r["fid"] = r["id"]
            r["is_m"] = True
            r["vc"] = 0

    for key, items in groups.items():
        items.sort(key=lambda x: x["id"])
        master = items[0]
        master["is_m"] = True
        master["fid"] = master["id"]
        master["vc"] = len(items) - 1
        for v in items[1:]:
            v["is_m"] = False
            v["fid"] = master["id"]
            v["vc"] = 0

    # 7. Rebuild file
    m_meta = re.search(r"const M_META = (\{.*?\});", txt).group(1)
    header = "// Auto-generated by scripts/refactor_cd15_pedagogy.py — Toán 11 CĐ 15 (Giới hạn dãy số)\n(function(global) {\n    'use strict';\n"
    footer = """
    const MODULES = {};
    Object.keys(M_META).forEach(m => { MODULES[m] = { masters: [], variants: {} }; });
    RAW.forEach(r => {
        const meta = M_META[r.m];
        const cl = CLUSTERS[r.cl] || ['Tổng hợp', '', []];
        const fm = r.fm && FAMILIES[r.fm] ? FAMILIES[r.fm] : [r.q.slice(0, 48) + '...', cl[1]];
        const obj = {
            id: r.id, family_id: r.fid, is_master: r.is_m, variant_count: r.vc,
            material_id: r.m, course_id: 1100, chapter_id: 1105, lesson_id: meta.lesson_id,
            topic_id: meta.topic_id, topic_code: meta.topic_code, chuyen_de_id: 1115,
            question_type: r.t, difficulty: r.d, question_text: r.q, options: r.o,
            correct_option: r.a, explanation: r.e, skill_tag: 'Dạng ' + meta.topic_code,
            pedagogical_hints: (cl && cl[2]) ? cl[2] : [],
            ...(r.so === false ? { shuffle_options: false } : {}),
            cluster_key: r.cl, cluster_title: cl[0], cluster_description: cl[1],
            family_key: r.fm || (meta.topic_code + '|Q' + r.id), family_title: fm[0], family_description: fm[1]
        };
        if (r.tikz) { obj.tikz_code = r.tikz; obj.preferred_diagram_view = 'tikz'; }
        if (r.img) { obj.fallback_image_url = r.img; }
        if (r.is_m) {
            MODULES[r.m].masters.push(obj);
        } else {
            if (!MODULES[r.m].variants[r.fid]) MODULES[r.m].variants[r.fid] = [];
            MODULES[r.m].variants[r.fid].push(obj);
        }
    });
    global.NHCH11_CD15_MODULES = MODULES;
})(typeof window !== 'undefined' ? window : this);
"""
    new_txt = (
        header
        + f"    const M_META = {m_meta};\n"
        + f"    const CLUSTERS = {json.dumps(NEW_CLUSTERS, ensure_ascii=False)};\n"
        + f"    const FAMILIES = {json.dumps(fam_dict, ensure_ascii=False)};\n"
        + f"    const RAW = {json.dumps(raw, ensure_ascii=False)};\n"
        + footer
    )
    open(PATH, "w", encoding="utf-8").write(new_txt)
    print(f"Refactored {PATH}: {len(raw)} questions, {len(fam_dict)} families.")


if __name__ == "__main__":
    main()
