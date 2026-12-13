# -*- coding: utf-8 -*-
"""
Chuẩn hóa sư phạm toàn diện Bài 16: Giới hạn của hàm số (js/nhch11-cd16-data.js).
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

PATH = "js/nhch11-cd16-data.js"
REMOVE_IDS = {
    1152122,   # hỏi BBT nhưng thiếu hình BBT
    1152503,   # rác OCR + thiếu hình đồ thị + lời giải lệch -1 vs 1
    1152116,   # giới hạn lượng giác đặc biệt ngoài chuẩn SGK KNTT Toán 11
    1152131,   # giới hạn lượng giác đặc biệt ngoài chuẩn SGK KNTT Toán 11
    1152612,   # căn bậc 7 đánh đố + 2 lời giải mâu thuẫn
    115230206, # trùng #115230202 + lọt lời giải vào đáp án D
    1152608,   # trùng #1152610
    115240110, # trùng #115240104
    115240111, # trùng #115240109
}


def hint3(h1: str, h2: str, h3: str) -> list:
    return [
        {"title": "Định hướng & Phương pháp giải", "content": polish_latex(h1)},
        {"title": "Công thức / Bước khởi đầu", "content": polish_latex(h2)},
        {"title": "Lưu ý bẫy & Mẹo kiểm tra", "content": polish_latex(h3)},
    ]


NEW_CLUSTERS = {
    "16_1_rules": [
        "Quy tắc & thay trực tiếp giới hạn tại một điểm",
        "Áp dụng quy tắc tổng, hiệu, tích, thương hoặc thay trực tiếp $x_0$ khi hàm xác định",
        hint3(
            "Thử thay trực tiếp $x = x_0$ vào biểu thức để kiểm tra xem có rơi vào dạng vô định hay không.",
            "Nếu mẫu số tại $x_0$ khác $0$ (và căn thức xác định), kết quả chính là $f(x_0)$.",
            "Với hàm có dấu giá trị tuyệt đối $|A(x)|$ tại điểm không làm $A(x)=0$, thay trực tiếp $x_0$ để phá dấu trị tuyệt đối."
        ),
    ],
    "16_1_poly_00": [
        "Khử dạng vô định $\\dfrac{0}{0}$ đa thức",
        "Phân tích nhân tử $(x - x_0)$ ở tử và mẫu để rút gọn",
        hint3(
            "Nhận diện dạng vô định $\\dfrac{0}{0}$ khi thay $x = x_0$ làm cả tử và mẫu bằng $0$.",
            "Phân tích tử và mẫu thành nhân tử chứa $(x - x_0)$ bằng hằng đẳng thức hoặc chia đa thức/Hoocner.",
            "Rút gọn nhân tử $(x - x_0)$ rồi mới thay $x = x_0$ vào biểu thức còn lại."
        ),
    ],
    "16_2_sqrt_00": [
        "Khử dạng $\\dfrac{0}{0}$ chứa căn bậc 2",
        "Nhân biểu thức liên hợp căn bậc 2 để làm xuất hiện nhân tử $(x - x_0)$",
        hint3(
            "Thay $x = x_0$ thấy dạng $\\dfrac{0}{0}$ và biểu thức có chứa căn bậc 2.",
            "Nhân cả tử và mẫu với biểu thức liên hợp $\\sqrt{A} + B$ (hoặc $\\sqrt{A} + \\sqrt{C}$) để khử căn.",
            "Nếu có nhiều căn bậc 2 cộng/trừ nhau, tách bằng cách thêm bớt giá trị của từng căn tại $x_0$."
        ),
    ],
    "16_2_cbrt_00": [
        "Khử dạng $\\dfrac{0}{0}$ chứa căn bậc 3",
        "Áp dụng hằng đẳng thức $a^3 - b^3$ để khử căn bậc 3",
        hint3(
            "Nhận diện dạng $\\dfrac{0}{0}$ chứa căn bậc 3 $\\sqrt[3]{A} - b$.",
            "Nhân tử và mẫu với lượng liên hợp $\\sqrt[3]{A^2} + b\\sqrt[3]{A} + b^2$ để đưa về $A - b^3$.",
            "Chú ý tính đúng giá trị biểu thức liên hợp tại $x = x_0$ (thường bằng $3b^2$)."
        ),
    ],
    "16_3_rat_inf": [
        "Giới hạn đa thức và phân thức hữu tỉ tại vô cực",
        "Chia cả tử và mẫu cho $x^k$ bậc cao nhất khi $x \\to \\pm\\infty$",
        hint3(
            "So sánh bậc của tử thức và mẫu thức khi $x \\to +\\infty$ hoặc $x \\to -\\infty$.",
            "Chia cả tử và mẫu cho $x^k$ bậc cao nhất (với đa thức thì đặt $x^k$ ra ngoài làm nhân tử chung).",
            "Khi kết quả là vô cực, kiểm tra kỹ dấu của $x^k$ khi $x \\to -\\infty$ ($k$ lẻ thì $x^k \\to -\\infty$, $k$ chẵn thì $x^k \\to +\\infty$)."
        ),
    ],
    "16_3_sqrt_inf": [
        "Giới hạn hàm chứa căn thức tại vô cực",
        "Đưa $|x|$ ra ngoài căn bậc 2 (chú ý dấu âm khi $x \\to -\\infty$)",
        hint3(
            "Khi đưa $x^2$ ra ngoài căn bậc 2 phải viết $\\sqrt{x^2} = |x|$.",
            "Nếu $x \\to +\\infty$ thì $|x| = x$; nếu $x \\to -\\infty$ thì $|x| = -x$.",
            "Sau khi rút gọn $x$ ở tử và mẫu, áp dụng $\\lim\\limits_{x\\to\\pm\\infty} \\dfrac{c}{x^m} = 0$."
        ),
    ],
    "16_3_conj_inf": [
        "Nhân liên hợp dạng $\\infty - \\infty$ tại vô cực",
        "Nhân liên hợp khi hệ số bậc cao nhất triệt tiêu nhau",
        hint3(
            "Kiểm tra xem hai hạng tử có triệt tiêu bậc cao nhất hay không; nếu không triệt tiêu thì chỉ cần đặt $|x|$ ra ngoài.",
            "Nếu triệt tiêu, nhân lượng liên hợp để đưa về phân thức rồi chia cả tử và mẫu cho $x$ (nhớ $|x| = -x$ nếu $x \\to -\\infty$).",
            "Cẩn thận dấu của mẫu liên hợp khi $x \\to -\\infty$ (ví dụ $\\sqrt{x^2+ax} - x = -x\\sqrt{1+\\frac{a}{x}} - x$)."
        ),
    ],
    "16_4_one_sided": [
        "Giới hạn một bên & giới hạn vô cực tại một điểm",
        "Xét dấu tử thức và mẫu thức khi $x \\to x_0^+$ hoặc $x \\to x_0^-$",
        hint3(
            "Thay $x_0$ vào tử và mẫu: nếu tử tiến tới $L \\ne 0$ và mẫu tiến tới $0$ thì giới hạn là $+\\infty$ hoặc $-\\infty$.",
            "Xác định dấu của mẫu thức trên miền $x > x_0$ (khi $x \\to x_0^+$) hoặc $x < x_0$ (khi $x \\to x_0^-$).",
            "Kết hợp dấu của tử và dấu của mẫu để kết luận $+\\infty$ hay $-\\infty$."
        ),
    ],
    "16_4_piecewise_abs": [
        "Giới hạn hàm phân nhánh & chứa trị tuyệt đối tại một điểm",
        "Phá dấu $|x - x_0|$ hoặc chọn nhánh phù hợp theo $x \\to x_0^+$, $x \\to x_0^-$",
        hint3(
            "Với hàm phân nhánh hoặc chứa trị tuyệt đối, cần xét riêng giới hạn phải ($x \\to x_0^+$) và giới hạn trái ($x \\to x_0^-$).",
            "Chọn đúng nhánh công thức tương ứng với $x > x_0$ hoặc $x < x_0$.",
            "Hàm số có giới hạn tại $x_0$ khi và chỉ khi $\\lim\\limits_{x\\to x_0^+} f(x) = \\lim\\limits_{x\\to x_0^-} f(x)$ (hữu hạn)."
        ),
    ],
    "16_4_graph": [
        "Đọc giới hạn từ đồ thị hàm số",
        "Quan sát nhánh đồ thị khi $x \\to x_0^+$, $x \\to x_0^-$ và $x \\to \\pm\\infty$",
        hint3(
            "Xác định điểm $x_0$ trên trục hoành và lần theo đường cong đồ thị ở bên trái và bên phải $x_0$.",
            "Chiếu lên trục tung để đọc giá trị giới hạn trái $\\lim\\limits_{x\\to x_0^-} f(x)$ và giới hạn phải $\\lim\\limits_{x\\to x_0^+} f(x)$.",
            "Chú ý phân biệt giá trị $f(x_0)$ (điểm tô đậm) với giới hạn khi $x \\to x_0$."
        ),
    ],
    "16_5_multi_root": [
        "Khử vô định ghép nhiều căn khác bậc",
        "Thêm bớt hằng số hoặc hạng tử bậc nhất để tách căn bậc 2 và bậc 3",
        hint3(
            "Thay $x = x_0$ vào từng căn thức để tìm hằng số cần thêm bớt.",
            "Tách biểu thức thành tổng hai phân thức dạng $\\dfrac{0}{0}$: một phân thức chỉ chứa căn bậc 2, một phân thức chỉ chứa căn bậc 3.",
            "Nhân liên hợp riêng từng phân thức rồi cộng kết quả."
        ),
    ],
    "16_5_tf_mix": [
        "Đúng/Sai tổng hợp giới hạn hàm số",
        "Đánh giá độc lập 4 mệnh đề về giới hạn tại điểm và tại vô cực",
        hint3(
            "Tính công thức giới hạn $L$ theo các tham số $a, b, c$ ở phần giả thiết trước.",
            "Khi $x \\to -\\infty$, đặc biệt chú ý $\\sqrt{x^2} = -x$ để không sai dấu hệ số.",
            "Đối chiếu kết quả $L$ vừa tìm được với từng mệnh đề a), b), c), d)."
        ),
    ],
    "16_6_param_00_poly": [
        "Giới hạn $\\dfrac{0}{0}$ đa thức chứa tham số",
        "Ép tử bằng $0$ tại $x_0$ để rút gọn $(x - x_0)$ rồi giải điều kiện giới hạn",
        hint3(
            "Để giới hạn phân thức có mẫu bằng $0$ tại $x_0$ tồn tại hữu hạn, tử thức bắt buộc phải nhận $x_0$ làm nghiệm.",
            "Thay $x = x_0$ vào tử thức cho bằng $0$ để biểu diễn một tham số theo tham số còn lại (hoặc tìm ngay tham số).",
            "Rút gọn nhân tử chung $(x - x_0)$ rồi tính giới hạn và giải phương trình tìm tham số."
        ),
    ],
    "16_6_param_00_root": [
        "Giới hạn $\\dfrac{0}{0}$ chứa căn thức & tham số",
        "Ép tử bằng $0$ tại $x_0$ rồi nhân liên hợp (hoặc thêm bớt) để tìm tham số",
        hint3(
            "Từ điều kiện giới hạn hữu hạn khi mẫu tiến tới $0$, suy ra tử thức cũng phải tiến tới $0$ tại $x_0$.",
            "Biểu diễn tham số từ điều kiện tử bằng $0$, sau đó nhân liên hợp để khử $(x - x_0)$.",
            "Nếu mẫu có nghiệm bội $(x - x_0)^2$, tử sau khi rút gọn 1 lần vẫn phải có nghiệm $x_0$."
        ),
    ],
    "16_7_param_inf_sqrt": [
        "Giới hạn vô cực chứa tham số (phân thức & căn bậc 2)",
        "Đồng nhất hệ số bậc cao nhất, đặc biệt chú ý dấu khi $x \\to -\\infty$",
        hint3(
            "Với dạng $\\infty - \\infty$ có kết quả hữu hạn, hệ số bậc cao nhất bắt buộc phải triệt tiêu.",
            "Khi $x \\to -\\infty$, nhớ $\\sqrt{a^2 x^2 + \\dots} = -|a|x$ (nếu $a > 0$ thì bằng $-ax$).",
            "Sau khi triệt tiêu bậc cao nhất, nhân liên hợp để tính giới hạn theo tham số còn lại."
        ),
    ],
    "16_7_param_inf_mix": [
        "Giới hạn vô cực chứa tham số (ghép căn bậc 2 & bậc 3)",
        "Tách thêm bớt hạng tử bậc nhất để đồng nhất đồng thời nhiều tham số",
        hint3(
            "Cân bằng hệ số bậc nhất theo $x$ của căn bậc 2, căn bậc 3 và phần đa thức.",
            "Thêm bớt hạng tử dạng $mx$ cho từng căn để đưa về tổng các giới hạn hữu hạn.",
            "Áp dụng liên hợp bậc 2 và bậc 3 cho từng phần rồi giải phương trình tìm tham số."
        ),
    ],
    "16_8_implicit_direct": [
        "Giới hạn hàm ẩn từ giả thiết trực tiếp",
        "Áp dụng quy tắc giới hạn trực tiếp từ $\\lim f(x) = L$",
        hint3(
            "Áp dụng các định lí về giới hạn của tổng, hiệu, tích, thương.",
            "Thay trực tiếp giá trị $\\lim\\limits_{x\\to x_0} f(x) = L$ vào biểu thức cần tính.",
            "Kiểm tra điều kiện mẫu số khác $0$ tại giá trị giới hạn."
        ),
    ],
    "16_8_implicit_00": [
        "Giới hạn hàm ẩn từ giả thiết dạng $\\dfrac{0}{0}$",
        "Suy ra $f(x_0) = a$ rồi tách nhân tử $\\dfrac{f(x)-a}{x-x_0}$ kết hợp liên hợp",
        hint3(
            "Từ $\\lim\\limits_{x\\to x_0} \\dfrac{f(x) - a}{x - x_0} = k$ (hữu hạn) và $f$ là đa thức (hoặc hàm liên tục), suy ra $f(x_0) = a$.",
            "Nhân liên hợp hoặc thêm bớt để làm xuất hiện cụm $\\dfrac{f(x) - a}{x - x_0}$ trong biểu thức cần tính.",
            "Thay $\\lim\\limits_{x\\to x_0} \\dfrac{f(x) - a}{x - x_0} = k$ và $\\lim\\limits_{x\\to x_0} f(x) = a$ vào phần còn lại."
        ),
    ],
    "16_9_saturation_rate": [
        "Bài toán thực tế: trạng thái bão hòa & tốc độ tức thời",
        "Tính $\\lim\\limits_{t\\to +\\infty} f(t)$ (bão hòa) hoặc $\\lim\\limits_{t\\to t_0} \\dfrac{s(t)-s(t_0)}{t-t_0}$ (vận tốc tức thời)",
        hint3(
            "Đọc kỹ đại lượng cần tìm: ngưỡng tối đa khi thời gian rất dài ($t \\to +\\infty$) hay tốc độ tại thời điểm $t_0$.",
            "Với ngưỡng bão hòa: chia cả tử và mẫu cho $t$. Với vận tốc tức thời: rút gọn nhân tử $(t - t_0)$.",
            "Kiểm tra đơn vị của kết quả (nghìn người, m/s, g/l) trước khi điền đáp số."
        ),
    ],
    "16_9_geom_real": [
        "Mô hình hình học thực tế về giới hạn hàm số",
        "Thiết lập hàm số hình học và tính giới hạn khi kích thước/góc tiến tới mốc",
        hint3(
            "Đọc kỹ công thức hàm số mô tả đại lượng hình học mà đề bài đã cho.",
            "Xác định giá trị giới hạn cơ bản của biến (ví dụ $\\tan\\alpha \\to 0$ khi $\\alpha \\to 0^+$, hoặc $\\dfrac{a}{\\sqrt{4+a^2}} \\to 1$ khi $a \\to +\\infty$).",
            "Kiểm tra ý nghĩa hình học của kết quả giới hạn để đối chiếu."
        ),
    ],
}


def main():
    txt = open(PATH, encoding="utf-8").read()
    m_raw = re.search(r"const RAW = (\[.*?\]);\s*\n", txt, re.S)
    raw = json.loads(m_raw.group(1))

    # 1. Remove broken / out-of-scope / duplicate questions
    raw = [r for r in raw if r["id"] not in REMOVE_IDS]

    # 2. Specific content, answer & leak fixes
    for r in raw:
        qid = r["id"]
        if qid == 1152114:
            r["q"] = "Tính giới hạn $L=\\lim\\limits_{x\\to -1} \\dfrac{x^{2}-x-2}{3x^{2}+8x+5}$."
        elif qid == 115220206:
            r["a"] = 0
            r["d"] = "TH"
            r["q"] = "Biết $\\lim\\limits_{x\\to 3} \\dfrac{\\sqrt{x+1}-2}{x-3}=\\dfrac{a}{b^{2}}$ ($\\dfrac{a}{b}$ là phân số tối giản). Tính $\\sqrt{a}+b+2018$."
        elif qid == 115230121:
            r["a"] = 0
            r["q"] = "Tính giới hạn $\\lim\\limits_{x\\to +\\infty} \\dfrac{\\sin x}{x}$."
        elif qid == 1152407:
            r["a"] = 3
            r["e"] = (
                "<p><strong>Lời giải:</strong></p>"
                "<p>Ta có $\\lim\\limits_{x\\to 1^{-}} f(x)=\\lim\\limits_{x\\to 1^{-}} \\dfrac{2-\\sqrt{x+3}}{x^{2}-1}=\\lim\\limits_{x\\to 1^{-}} \\dfrac{4-x-3}{(x-1)(x+1)(2+\\sqrt{x+3})}=\\lim\\limits_{x\\to 1^{-}} \\dfrac{-1}{(x+1)(2+\\sqrt{x+3})}=-\\dfrac{1}{8}$.</p>"
            )
        elif qid == 1152506:
            r["q"] = "Cho $a$, $b$ là các số thực khác $0$. Biết giới hạn $L=\\lim\\limits_{x\\to -\\infty} \\dfrac{\\sqrt{x^{2}-3x}+ax}{bx-1}$. Khi đó:"
            r["o"][3]["text"] = "d) $L=1$ khi $a-b=1$."
            r["o"][2]["is_correct"] = False
            r["a"] = [1, 0, 0, 1]
            r["e"] = (
                "<p><strong>Lời giải:</strong></p>"
                "<p>Ta có $L=\\lim\\limits_{x\\to -\\infty} \\dfrac{\\sqrt{x^{2}-3x}+ax}{bx-1}=\\lim\\limits_{x\\to -\\infty} \\dfrac{(1-a^{2})-\\frac{3}{x}}{(b-\\frac{1}{x})(-\\sqrt{1-\\frac{3}{x}}-a)}=\\dfrac{a-1}{b}$.</p>"
                "<p>(a) $L=3$ khi $\\dfrac{a-1}{b}=3$.</p><p>» Chọn ĐÚNG.</p>"
                "<p>(b) $L=6$ khi $\\dfrac{a-1}{b}=6\\ne 4$.</p><p>» Chọn SAI.</p>"
                "<p>(c) Khi $L=2$ thì $\\dfrac{a-1}{b}=2\\Leftrightarrow a-2b=1$ (nên $a+2b=1$ sai).</p><p>» Chọn SAI.</p>"
                "<p>(d) Khi $L=1$ thì $\\dfrac{a-1}{b}=1\\Leftrightarrow a-b=1$.</p><p>» Chọn ĐÚNG.</p>"
            )
        elif qid == 1152710:
            r["a"] = 1
        elif qid == 1152606:
            r["q"] = "Cho hàm số $f(x)=\\begin{cases} \\dfrac{1}{x-2}-\\dfrac{12}{x^{3}-8} & \\text{khi } x>2 \\\\ x+\\dfrac{m^{2}}{2}-2m & \\text{khi } x\\le 2 \\end{cases}$. Với giá trị nào của tham số $m$ thì hàm số có giới hạn tại $x=2$?"
            r["e"] = (
                "<p><strong>Lời giải:</strong></p>"
                "<p>Ta có: $\\lim\\limits_{x\\to 2^{+}} f(x)=\\lim\\limits_{x\\to 2^{+}} \\left(\\dfrac{1}{x-2}-\\dfrac{12}{x^{3}-8}\\right)=\\lim\\limits_{x\\to 2^{+}} \\dfrac{x^{2}+2x-8}{(x-2)(x^{2}+2x+4)}=\\lim\\limits_{x\\to 2^{+}} \\dfrac{x+4}{x^{2}+2x+4}=\\dfrac{1}{2}$.</p>"
                "<p>$\\lim\\limits_{x\\to 2^{-}} f(x)=\\lim\\limits_{x\\to 2^{-}} \\left(x+\\dfrac{m^{2}}{2}-2m\\right)=\\dfrac{m^{2}}{2}-2m+2$.</p>"
                "<p>Hàm số có giới hạn tại $x=2$ khi và chỉ khi $\\dfrac{m^{2}}{2}-2m+2=\\dfrac{1}{2}\\Leftrightarrow \\dfrac{m^{2}}{2}-2m+\\dfrac{3}{2}=0\\Leftrightarrow \\left[\\begin{aligned} m=3 \\\\ m=1 \\end{aligned}\\right.$.</p>"
            )
        elif qid == 115220213:
            r["o"] = ["A. $24$.", "B. $I=+\\infty$.", "C. $I=2$.", "D. $I=0$."]
            r["e"] = (
                "<p><strong>Lời giải:</strong></p>"
                "<p>Vì $\\lim\\limits_{x\\to 1} \\dfrac{f(x)-16}{x-1}=24$ hữu hạn nên $f(1)=16$.</p>"
                "<p>Ta có $I=\\lim\\limits_{x\\to 1} \\dfrac{f(x)-16}{(x-1)(\\sqrt{2f(x)+4}+6)}=\\dfrac{1}{12}\\lim\\limits_{x\\to 1} \\dfrac{f(x)-16}{x-1}=2$.</p>"
            )
        elif qid == 115230112:
            r["o"] = ["A. $-\\infty$.", "B. $1$.", "C. $+\\infty$.", "D. $0$."]
            r["e"] = "<p><strong>Lời giải:</strong></p><p>Ta có $\\lim\\limits_{x\\to -\\infty} \\dfrac{x}{x^{2}+1}=\\lim\\limits_{x\\to -\\infty} \\dfrac{\\frac{1}{x}}{1+\\frac{1}{x^{2}}}=0$.</p>"
        elif qid == 1152304:
            r["a"] = "12"
            r["e"] = (
                "<p><strong>Lời giải:</strong></p>"
                "<p>Trả lời: 12.</p>"
                "<p>$\\lim\\limits_{x\\to -\\infty} \\dfrac{(3+2x^{2})^{5}\\cdot (3x^{3}-4)^{2}}{(5-x^{3})^{2}\\cdot (1-2x^{2})^{3}}=\\lim\\limits_{x\\to -\\infty} x^{4}\\cdot \\dfrac{(\\frac{3}{x^{2}}+2)^{5}\\cdot (3-\\frac{4}{x^{3}})^{2}}{(\\frac{5}{x^{3}}-1)^{2}\\cdot (\\frac{1}{x^{2}}-2)^{3}}$.</p>"
                "<p>Suy ra $a=2, b=3, c=1, d=2 \\Rightarrow P=a\\cdot b\\cdot c\\cdot d=12$.</p>"
            )
        elif qid == 1152204:
            r["q"] = r["q"].replace("độ dài $AH$", "độ dài $OH$")
        elif qid == 1152501:
            r["e"] = r["e"].replace("\\left\\left[\\begin{aligned} \\begin{aligned} x=2 \\\\ x=1 \\end{aligned} \\end{aligned}\\right$", "\\left[\\begin{aligned} x=2 \\\\ x=1 \\end{aligned}\\right.")
        elif qid == 115240108:
            r["e"] = r["e"].replace("\\lim\\limits_{x\\to a^{-}} (1-a)=0", "\\lim\\limits_{x\\to a^{-}} (x-a)=0")
        elif qid == 1152130:
            r["e"] = "<p><strong>Lời giải:</strong></p><p>$\\lim\\limits_{x\\to 1} \\dfrac{x^{4}-3x^{2}+2}{x^{3}+2x-3}=\\lim\\limits_{x\\to 1} \\dfrac{(x-1)(x+1)(x^{2}-2)}{(x-1)(x^{2}+x+3)}=\\lim\\limits_{x\\to 1} \\dfrac{(x+1)(x^{2}-2)}{x^{2}+x+3}=-\\dfrac{2}{5}$.</p>"
        elif qid == 1152112:
            r["e"] = r["e"].replace(")+x-1} \\lim", ")+x-1} = \\lim")
        elif qid == 1152113:
            r["q"] = "Biết $\\lim\\limits_{x\\to 3} \\dfrac{x^{2}+bx+c}{x-3}=8$ ($b, c\\in \\mathbb{R}$). Tính $P=b+c$."
        elif qid == 1152124:
            r["q"] = "Tính giới hạn $A=\\lim\\limits_{x\\to 1} \\dfrac{x^{3}-1}{x-1}$."
        elif qid == 115220207:
            r["q"] = "Cho $\\lim\\limits_{x\\to 4} \\dfrac{f(x)-2018}{x-4}=2019$. Tính $\\lim\\limits_{x\\to 4} \\dfrac{1009[f(x)-2018]}{(\\sqrt{x}-2)(\\sqrt{2019f(x)+2019}+2019)}$."
        elif qid == 115220208:
            r["q"] = "Tính $\\lim\\limits_{x\\to -2} \\dfrac{x^{2}-2x-8}{\\sqrt{2x+5}-1}$."
        elif qid == 115230105:
            r["q"] = "Giới hạn nào sau đây có kết quả bằng $+\\infty$?"
        elif qid == 1152408:
            r["q"] = "Tìm $a$ để hàm số $f(x)=\\begin{cases} x^{2}+ax+1 & \\text{khi } x>2 \\\\ 2x^{2}-x+1 & \\text{khi } x\\le 2 \\end{cases}$ có giới hạn tại $x=2$."
        elif qid == 1152602:
            r["q"] = "Cho giới hạn $\\lim\\limits_{x\\to 2} \\dfrac{x^{2}-3x+2}{x^{2}-4}=\\dfrac{a}{b}$ trong đó $\\dfrac{a}{b}$ là phân số tối giản. Tính $S=a^{2}+b^{2}$."
        elif qid == 1152701:
            r["q"] = "Tìm tất cả các giá trị thực của tham số $m$ thỏa mãn $\\lim\\limits_{x \\to -\\infty} \\dfrac{m x^{2}-7x+5}{2x^{2}+8x-1}=-4$."
        elif qid == 115220211:
            r["q"] = "Tính $I=\\lim\\limits_{x\\to 1} \\dfrac{2x-\\sqrt{x+3}}{x^{2}-1}$."
        elif qid == 115230109:
            r["q"] = "Tính $\\lim\\limits_{x\\to +\\infty} \\dfrac{x+\\sin x}{x}$."
        elif qid == 1152302:
            r["q"] = "Tính $\\lim\\limits_{x\\to -\\infty} (\\sqrt{2x^{2}+x}+x)$."
        elif qid == 115230208:
            r["q"] = "Tính $\\lim\\limits_{x\\to -\\infty} \\dfrac{2x-3}{\\sqrt{x^{2}+1}-x}$."
        elif qid == 1152601:
            r["q"] = "Gọi $a,b$ là các giá trị để hàm số $f(x)=\\begin{cases} \\dfrac{x^{2}+ax+b}{x^{2}-4} & \\text{khi } x<-2 \\\\ x+1 & \\text{khi } x\\ge -2 \\end{cases}$ có giới hạn hữu hạn khi $x$ dần tới $-2$. Tính $3a-b$."

    # 3. Re-route modules (m), clusters (cl), difficulties (d)
    POLY_00 = {1152109, 1152110, 1152111, 1152112, 1152114, 1152124, 1152125, 1152126, 1152127, 1152128, 1152129, 1152130, 115220210, 1152602, 1152603}
    DIFF_OVERRIDE = {
        115220101: "VD",
        115230201: "TH",
        115230219: "TH",
        1152701: "TH",
        1152901: "VD",
        1152904: "VD",
        1152602: "TH",
        1152603: "TH",
    }

    for r in raw:
        qid = r["id"]
        if qid in {1152401, 1152405, 1152406}:
            r["m"] = 11521
            r["cl"] = "16_1_rules"
        elif qid in POLY_00:
            r["m"] = 11521
            r["cl"] = "16_1_poly_00"
        elif qid in {1152610, 1152611}:
            r["m"] = 11522
            r["cl"] = "16_2_sqrt_00"
        elif qid in {1152132, 1152133, 1152705, 1152710}:
            r["m"] = 11523
            r["cl"] = "16_3_conj_inf"
        elif qid in {1152707, 1152708}:
            r["m"] = 11523
            r["cl"] = "16_3_rat_inf"
        elif qid in {1152107, 1152108, 1152123, 115230105, 1152301, 115230101}:
            r["m"] = 11524
            r["cl"] = "16_4_one_sided"
        elif qid == 1152706:
            r["m"] = 11525
            r["cl"] = "16_5_multi_root"
        elif qid in {1152113, 1152115, 1152408}:
            r["m"] = 11526
            r["cl"] = "16_6_param_00_poly"
        elif qid in {115230201, 115230219, 115230211, 115230204, 115230216, 1152303}:
            r["m"] = 11527
            r["cl"] = "16_7_param_inf_sqrt"
        elif qid in {115220213, 115220207, 1152201, 115220102}:
            r["m"] = 11528
            r["cl"] = "16_8_implicit_00"
        elif qid == 1152204:
            r["m"] = 11529
            r["cl"] = "16_9_geom_real"

        if qid in DIFF_OVERRIDE:
            r["d"] = DIFF_OVERRIDE[qid]

    # 4. Polish text, options, explanations, and shuffle_options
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

    # 5. Ultra-fine Family grouping
    def get_fm(r):
        cl = r["cl"]
        qt = r["q"]
        t = r["t"]
        d = r["d"]
        if cl == "16_2_sqrt_00" and t == "multiple_choice":
            if "\\dfrac{\\sqrt{" in qt and "\\sqrt{" in qt.split("\\dfrac{")[1].split("}{")[1] if "\\dfrac{" in qt and "}{" in qt else False:
                return ("fam_16_2_sqrt_both", "Khử $\\frac{0}{0}$ căn bậc 2 ở cả tử và mẫu", "Nhân cả tử và mẫu với hai biểu thức liên hợp.")
            return ("fam_16_2_sqrt", "Khử $\\frac{0}{0}$ chứa căn bậc 2", "Nhân biểu thức liên hợp căn bậc 2 để rút gọn $(x-x_0)$.")
        if cl == "16_2_cbrt_00" and t == "multiple_choice":
            return ("fam_16_2_cbrt", "Khử $\\frac{0}{0}$ chứa căn bậc 3", "Áp dụng hằng đẳng thức $a^3-b^3$ để khử căn bậc 3.")
        if cl == "16_3_rat_inf" and t == "multiple_choice":
            if "\\sin x" in qt:
                return ("fam_16_3_trig_squeeze", "Giới hạn kẹp lượng giác tại vô cực", "Sử dụng $|\\sin x| \\le 1$ để suy ra $\\lim \\dfrac{\\sin x}{x} = 0$.")
            if "x\\to -\\infty" in qt or "x \\to -\\infty" in qt:
                return ("fam_16_3_rat_neg", "Phân thức hữu tỉ khi $x\\to -\\infty$", "Chia cả tử và mẫu cho $x^k$ bậc cao nhất khi $x\\to -\\infty$.")
            return ("fam_16_3_rat_pos", "Phân thức hữu tỉ khi $x\\to +\\infty$", "Chia cả tử và mẫu cho $x^k$ bậc cao nhất khi $x\\to +\\infty$.")
        if cl == "16_3_sqrt_inf" and t == "multiple_choice":
            if "x\\to -\\infty" in qt:
                return ("fam_16_3_sqrt_neg", "Hàm chứa căn thức khi $x\\to -\\infty$", "Đưa $|x|=-x$ ra ngoài căn rồi rút gọn.")
            return ("fam_16_3_sqrt_pos", "Hàm chứa căn thức khi $x\\to +\\infty$", "Đưa $|x|=x$ ra ngoài căn rồi rút gọn.")
        if cl == "16_3_conj_inf" and t == "multiple_choice":
            if "x\\to -\\infty" in qt:
                return ("fam_16_3_conj_neg", "Nhân liên hợp $\\infty-\\infty$ khi $x\\to -\\infty$", "Nhân liên hợp rồi chia cho $x$ (nhớ $|x|=-x$).")
            return ("fam_16_3_conj_pos", "Nhân liên hợp $\\infty-\\infty$ khi $x\\to +\\infty$", "Nhân liên hợp rồi chia cho $x$.")
        if cl == "16_4_one_sided" and t == "multiple_choice":
            if "^{+}" in qt:
                return ("fam_16_4_one_plus", "Giới hạn phải $x\\to x_0^+$", "Xét dấu mẫu thức khi $x > x_0$.")
            if "^{-}" in qt:
                return ("fam_16_4_one_minus", "Giới hạn trái $x\\to x_0^-$", "Xét dấu mẫu thức khi $x < x_0$.")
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

    # 6. Rebuild file
    m_meta = re.search(r"const M_META = (\{.*?\});", txt).group(1)
    header = "// Auto-generated by scripts/refactor_cd16_pedagogy.py — Toán 11 CĐ 16 (Giới hạn hàm số)\n(function(global) {\n    'use strict';\n"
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
            topic_id: meta.topic_id, topic_code: meta.topic_code, chuyen_de_id: 1116,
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
    global.NHCH11_CD16_MODULES = MODULES;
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
