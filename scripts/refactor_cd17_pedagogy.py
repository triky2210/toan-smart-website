# -*- coding: utf-8 -*-
"""
Chuẩn hóa sư phạm toàn diện Bài 17: Hàm số liên tục (js/nhch11-cd17-data.js).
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

PATH = "js/nhch11-cd17-data.js"
REMOVE_IDS = {115320119, 115320112, 1153208, 115320205, 1153302}


def hint3(h1: str, h2: str, h3: str) -> list:
    return [
        {"title": "Định hướng & Phương pháp giải", "content": polish_latex(h1)},
        {"title": "Công thức / Bước khởi đầu", "content": polish_latex(h2)},
        {"title": "Lưu ý bẫy & Mẹo kiểm tra", "content": polish_latex(h3)},
    ]


NEW_CLUSTERS = {
    "17_1_theory_domain": [
        "Nhận diện tính liên tục & tập liên tục của hàm sơ cấp",
        "Hàm đa thức, phân thức hữu tỉ, lượng giác, căn thức liên tục trên tập xác định",
        hint3(
            "Dựa vào định nghĩa hàm số liên tục tại điểm, trên đoạn $[a; b]$ và tính liên tục của hàm sơ cấp trên từng khoảng xác định.",
            "Hàm đa thức liên tục trên $\\mathbb{R}$; hàm phân thức hữu tỉ và hàm căn thức liên tục trên tập xác định của chúng.",
            "Kiểm tra kỹ điều kiện mẫu số khác $0$ hoặc biểu thức dưới dấu căn không âm trước khi kết luận."
        ),
    ],
    "17_1_check_point": [
        "Xét tính liên tục của hàm phân nhánh tại điểm $x_0$",
        "Tính $f(x_0)$, giới hạn trái và giới hạn phải để kết luận liên tục tại $x_0$",
        hint3(
            "Để xét tính liên tục của hàm phân nhánh tại $x_0$, cần tính đồng thời $f(x_0)$ và $\\lim\\limits_{x\\to x_0} f(x)$.",
            "Nếu hàm cho theo hai phía $x > x_0$ và $x < x_0$, tính riêng $\\lim\\limits_{x\\to x_0^{+}} f(x)$ và $\\lim\\limits_{x\\to x_0^{-}} f(x)$.",
            "Hàm số chỉ liên tục tại $x_0$ khi cả ba giá trị $\\lim\\limits_{x\\to x_0^{+}} f(x)$, $\\lim\\limits_{x\\to x_0^{-}} f(x)$ và $f(x_0)$ tồn tại hữu hạn và bằng nhau."
        ),
    ],
    "17_1_tf_check": [
        "Đúng/Sai tổng hợp: Xét tính liên tục của hàm số không tham số",
        "Đánh giá độc lập từng mệnh đề về giá trị tại điểm, giới hạn một bên và tập liên tục",
        hint3(
            "Xử lý độc lập từng mệnh đề a), b), c), d) theo đúng định nghĩa hàm số liên tục tại điểm.",
            "Tính riêng giá trị $f(x_0)$, $\\lim\\limits_{x\\to x_0^+} f(x)$ và $\\lim\\limits_{x\\to x_0^-} f(x)$ rồi đối chiếu.",
            "Chú ý dấu $\\ge$ hay $\\le$ ở nhánh để lấy đúng công thức tính $f(x_0)$."
        ),
    ],
    "17_2_1param_poly": [
        "Tìm 1 tham số để hàm số liên tục (đa thức / phân thức)",
        "Khử dạng vô định $0/0$ bằng phân tích nhân tử rồi giải phương trình theo tham số",
        hint3(
            "Áp dụng điều kiện liên tục tại điểm nối $x_0$: $\\lim\\limits_{x\\to x_0} f(x) = f(x_0)$ (hoặc $\\lim\\limits_{x\\to x_0^+} f(x) = \\lim\\limits_{x\\to x_0^-} f(x) = f(x_0)$).",
            "Phân tích tử và mẫu thành nhân tử chứa $(x - x_0)$ để rút gọn dạng vô định $\\frac{0}{0}$ trước khi thay $x = x_0$.",
            "Nếu đề yêu cầu liên tục trên $\\mathbb{R}$, cần chỉ rõ hàm đã liên tục trên các khoảng còn lại nên chỉ cần xét tại điểm nối $x_0$."
        ),
    ],
    "17_2_1param_root": [
        "Tìm 1 tham số để hàm số liên tục (chứa căn / liên hợp)",
        "Nhân liên hợp khử dạng vô định $0/0$ chứa căn bậc hai, bậc ba rồi tìm tham số",
        hint3(
            "Thiết lập phương trình $\\lim\\limits_{x\\to x_0} f(x) = f(x_0)$ (hoặc giới hạn một bên nếu chia hai phía).",
            "Nhân cả tử và mẫu với biểu thức liên hợp để xuất hiện nhân tử chung $(x - x_0)$ và rút gọn.",
            "Chú ý kiểm tra điều kiện dấu của tham số hoặc số nghiệm nếu phương trình thu được là bậc hai theo $m$."
        ),
    ],
    "17_2_tf_1param": [
        "Đúng/Sai tổng hợp: Hàm số liên tục chứa 1 tham số",
        "Kiểm tra từng ý giới hạn một bên, điều kiện liên tục và hệ quả của tham số",
        hint3(
            "Tính lần lượt giới hạn trái, giới hạn phải tại điểm nối theo tham số và kiểm tra từng mệnh đề.",
            "Khử dạng $\\frac{0}{0}$ ở từng nhánh (chú ý dấu giá trị tuyệt đối khi $x < x_0$ hoặc $x > x_0$).",
            "Ở ý cuối, giải điều kiện liên tục tìm $a$ rồi mới thay vào bất phương trình/biểu thức để kết luận."
        ),
    ],
    "17_3_multi_param": [
        "Tìm nhiều tham số để hàm số liên tục tại 1 hoặc nhiều điểm",
        "Giải hệ phương trình điều kiện liên tục tại các điểm nối hoặc khử mẫu bậc cao",
        hint3(
            "Xác định tất cả các điểm nối hoặc điểm làm mẫu bằng $0$ cần xét tính liên tục.",
            "Nếu có nhiều điểm nối $x_1, x_2$, lập hệ phương trình từ $\\lim\\limits_{x\\to x_i^+} f(x)=\\lim\\limits_{x\\to x_i^-} f(x)=f(x_i)$. Nếu có căn ở dạng $\\frac{0}{0}$ cần tử bằng $0$ tại $x_0$.",
            "Kiểm tra kỹ điều kiện để nghiệm $a, b$ thỏa mãn đồng thời mọi nhánh."
        ),
    ],
    "17_3_tf_mix": [
        "Đúng/Sai tổng hợp: Hàm số liên tục chứa nhiều tham số",
        "Đánh giá từng ý về giá trị hàm, điều kiện khử vô định và quan hệ giữa các tham số",
        hint3(
            "Xét độc lập từng ý: bắt đầu từ tính $f(x_0)$ và điều kiện để tồn tại giới hạn hữu hạn tại $x_0$.",
            "Với phân thức dạng $\\frac{0}{0}$ có tham số trên tử, cho tử thức nhận $x_0$ làm nghiệm để rút gọn rồi giải tiếp $\\lim = f(x_0)$.",
            "Cẩn thận dấu của các hệ số khi chuyển vế giải hệ phương trình hai ẩn."
        ),
    ],
    "17_4_cont_inf": [
        "Hàm số liên tục kết hợp điều kiện giới hạn tại vô cực",
        "Khai thác điều kiện $\\lim\\limits_{x\\to \\pm\\infty}$ để tìm tham số bậc cao trước khi xét liên tục tại điểm",
        hint3(
            "Kết hợp hai nhóm điều kiện: giới hạn tại vô cực ($x \\to +\\infty$) và điều kiện liên tục tại điểm nối $x_0$.",
            "Xử lý giới hạn tại $+\\infty$ trước để xác định các hệ số bậc cao, sau đó dùng $\\lim\\limits_{x\\to x_0} f(x) = f(x_0)$ tìm tham số còn lại.",
            "Nếu có dạng $\\sqrt{x^2+ax+b}-x$ khi $x\\to +\\infty$, nhớ nhân liên hợp."
        ),
    ],
    "17_5_theory_ivt": [
        "Lý thuyết Định lí giá trị trung gian",
        "Nhận diện điều kiện liên tục trên đoạn $[a; b]$ và $f(a)\\cdot f(b) < 0$",
        hint3(
            "Nhớ chính xác phát biểu Định lí giá trị trung gian trong SGK: cần đủ cả tính liên tục trên đoạn $[a; b]$ và $f(a)\\cdot f(b) < 0$.",
            "Nếu hàm chỉ liên tục trên khoảng mở $(a; b)$ hoặc $f(a)\\cdot f(b) > 0$ thì chưa đủ điều kiện kết luận.",
            "Phân biệt kỹ chiều suy ra (điều kiện đủ) với chiều ngược lại."
        ),
    ],
    "17_5_roots_ivt": [
        "Chứng minh phương trình có nghiệm & đếm số nghiệm",
        "Chọn các mốc $a, b$ thích hợp để kiểm tra $f(a)\\cdot f(b) < 0$ trên từng khoảng",
        hint3(
            "Đưa phương trình về dạng $f(x) = 0$ với $f(x)$ là hàm đa thức/liên tục trên $\\mathbb{R}$.",
            "Tính giá trị $f(x)$ tại các mốc nguyên hoặc hai đầu mút khoảng để tìm cặp trái dấu $f(a)\\cdot f(b) < 0$.",
            "Với phương trình bậc $n$, tổng số nghiệm tối đa là $n$; tìm đủ $n$ khoảng đổi dấu sẽ suy ra có đúng $n$ nghiệm."
        ),
    ],
    "17_6_real_piecewise": [
        "Bài toán thực tiễn về hàm số phân nhánh liên tục",
        "Thiết lập điều kiện liên tục tại các mốc chuyển giai đoạn thực tế",
        hint3(
            "Xác định các mốc thời gian hoặc quãng đường chuyển công thức trong hàm phân nhánh.",
            "Tại mỗi mốc chuyển $t_0$, cho giá trị hai nhánh bằng nhau: $\\lim\\limits_{t\\to t_0^+} f(t) = \\lim\\limits_{t\\to t_0^-} f(t) = f(t_0)$.",
            "Kiểm tra lại đơn vị và ý nghĩa thực tế của tham số vừa tìm được."
        ),
    ],
}


def compute_fine_family(r: dict) -> tuple[str, str]:
    rid = r["id"]
    m = r["m"]
    cl = r["cl"]
    t = r["t"]
    d = r["d"]
    qt = r["q"]
    low = qt.lower()

    if m == 11532 and cl == "17_2_1param_poly" and t == "multiple_choice" and d == "TH":
        if "x\\ne" in qt or "x \\ne" in qt:
            if "trên $\\mathbb{r}$" in low or "trên \\mathbb{r}" in low:
                return f"17.2|POLY|ne_bac2_tren_R__{t}_{d}", ("Liên tục trên R: phân thức bậc 2 (x != x0)", "Xét tính liên tục tại điểm nối để hàm số liên tục trên R")
            if "x^{3}" in qt:
                return f"17.2|POLY|ne_bac3__{t}_{d}", ("Tìm 1 tham số: rút gọn phân thức bậc 3", "Phân tích tử bậc 3 theo nhân tử (x - x0)")
            if "\\dfrac" not in qt:
                return f"17.2|POLY|ne_da_thuc__{t}_{d}", ("Tìm 1 tham số: hàm đa thức nhánh x != x0", "Thay trực tiếp x0 vào đa thức rồi cho bằng f(x0)")
            if "x-1" in qt and "x^{2}-x" in qt:
                return f"17.2|POLY|ne_bac2_don_gian__{t}_{d}", ("Tìm 1 tham số: rút gọn phân thức bậc 2", "Phân tích tử mẫu và khử nhân tử chung (x - x0)")
            return f"17.2|POLY|ne_bac2_tai_diem__{t}_{d}", ("Tìm 1 tham số: rút gọn phân thức bậc 2 tại điểm", "Khử dạng 0/0 bằng phân tích tam thức bậc hai")
        else:
            if "trên $\\mathbb{r}$" in low or "trên \\mathbb{r}" in low:
                return f"17.2|POLY|mot_ben_tren_R__{t}_{d}", ("Liên tục trên R: hàm phân nhánh 1 bên", "Xét giới hạn trái, phải và f(x0) tại điểm nối")
            return f"17.2|POLY|mot_ben_tai_diem__{t}_{d}", ("Tìm 1 tham số: hàm phân nhánh 1 bên tại điểm", "Cho giới hạn trái bằng giới hạn phải bằng f(x0)")

    if m == 11532 and cl == "17_2_1param_root":
        if "\\sqrt[3]" in qt:
            return f"17.2|ROOT|lien_hop_bac3__{t}_{d}", ("Tìm 1 tham số: liên hợp căn bậc 3", "Dùng hằng đẳng thức a^3 - b^3 khử dạng 0/0")
        if "m^{2}" in qt:
            if "\\dfrac" not in qt:
                return f"17.2|ROOT|can_khong_vo_dinh_m2__{t}_{d}", ("Tìm tham số bậc 2: nhánh chứa căn không vô định", "Cho hai giới hạn một bên bằng nhau và giải PT bậc 2 theo m")
            return f"17.2|ROOT|lien_hop_bac2_m2__{t}_{d}", ("Tìm tham số bậc 2: nhân liên hợp căn bậc 2", "Nhân liên hợp khử 0/0 rồi giải PT bậc 2 theo m")
        if "trên $\\mathbb{r}$" in low or "trên \\mathbb{r}" in low:
            return f"17.2|ROOT|lien_hop_bac2_mot_ben_R__{t}_{d}", ("Liên tục trên R: nhân liên hợp nhánh 1 bên", "Tính giới hạn 1 bên bằng nhân liên hợp rồi cho bằng nhánh còn lại")
        return f"17.2|ROOT|lien_hop_bac2_1param__{t}_{d}", ("Tìm 1 tham số: nhân liên hợp căn bậc 2", "Nhân liên hợp khử 0/0 chứa căn bậc 2 để tìm tham số")

    if m == 11531 and cl == "17_1_check_point":
        return f"17.1|POINT|Q{rid}__{t}_{d}", (r.get("q", "")[:45], "Xét tính liên tục của hàm phân nhánh tại điểm")

    return f"{m}|{cl}|Q{rid}__{t}_{d}", ("Bài toán hàm số liên tục", "Giải theo phương pháp chuẩn của chùm")


def main():
    s = open(PATH, encoding="utf-8").read()
    m_meta = re.search(r"const M_META = (\{.*?\});\n", s, re.DOTALL)
    m_raw = re.search(r"(const RAW = )(\[.*?\])(;\n)", s, re.DOTALL)
    meta = json.loads(m_meta.group(1))
    raw = json.loads(m_raw.group(2))

    cleaned = []
    for r in raw:
        rid = r["id"]
        if rid in REMOVE_IDS:
            continue

        # 1. Sửa nội dung, đáp án & LaTeX
        if rid == 1153201:
            r["m"] = 11535
            r["cl"] = "17_5_theory_ivt"
            r["d"] = "TH"
            r["a"] = 2  # C
        elif rid == 1153207:
            r["q"] = r["q"].replace(r"x\ne -2", r"x\ne 2").replace(r"x=-2", r"x=2")
        elif rid == 1153309:
            r["o"][0] = {"text": r"a) $f(-5)=12$; $f(10)=27$.", "is_correct": True}
            r["o"][2] = {"text": r"c) $b>0$.", "is_correct": False}
            r["e"] = (
                "<p><strong>Lời giải:</strong></p>"
                "<p>Với $x<-5$ ta có $f(x)=x^{2}+ax+b$, là hàm đa thức nên liên tục trên $(-\\infty;-5)$.</p>"
                "<p>Với $-5<x<10$ ta có $f(x)=x+17$, là hàm đa thức nên liên tục trên $(-5;10)$.</p>"
                "<p>Với $x>10$ ta có $f(x)=ax+b+10$, là hàm đa thức nên liên tục trên $(10;+\\infty)$.</p>"
                "<p>(a) $f(-5)=-5+17=12$; $f(10)=10+17=27$. Chọn ĐÚNG.</p>"
                "<p>Để hàm số liên tục trên $\\mathbb{R}$ thì hàm số phải liên tục tại $x=-5$ và $x=10$.</p>"
                "<p>$\\lim\\limits_{x\\to -5^{-}} f(x) = -5a+b+25$, $\\lim\\limits_{x\\to -5^{+}} f(x)=12$; "
                "$\\lim\\limits_{x\\to 10^{-}} f(x)=27$, $\\lim\\limits_{x\\to 10^{+}} f(x)=10a+b+10$.</p>"
                "<p>Suy ra $\\begin{cases} -5a+b+25=12 \\\\ 10a+b+10=27 \\end{cases} \\Leftrightarrow \\begin{cases} -5a+b=-13 \\\\ 10a+b=17 \\end{cases} \\Leftrightarrow \\begin{cases} a=2 \\\\ b=-3 \\end{cases} \\Rightarrow a+b=-1$.</p>"
                "<p>(b) $a=2>0$. Chọn ĐÚNG.</p>"
                "<p>(c) $b=-3<0$. Chọn SAI.</p>"
                "<p>(d) $a+b=-1 \\ne 2$. Chọn SAI.</p>"
            )
        elif rid == 1153303:
            r["e"] = (
                r["e"]
                .replace("f(x)=x+7", "f(x)=x+17")
                .replace("f(10)=17", "f(10)=27")
                .replace("5a+b+25=12", "-5a+b+25=12")
            )
        elif rid == 115320109:
            r["e"] = r["e"].replace("2a+1=3 a=1", r"\Leftrightarrow 2+a=3 \Leftrightarrow a=1")
        elif rid == 1153103:
            r["e"] = r["e"].replace("x^{3}-1", "x^{3}-x")
        elif rid == 1153109:
            r["e"] = r["e"].replace("\uf700", "")
        elif rid == 115310107:
            r["e"] = r["e"].replace("2^{^{-}}", "2^{-}")
        elif rid == 1153312:
            r["o"][2]["text"] = r["o"][2]["text"].replace("điểm điểm", "điểm")
        elif rid == 115320115:
            r["q"] = r["q"].replace(r"\text{ & \text{khi } }", r" & \text{khi } ")
        elif rid == 115320113:
            r["q"] = r["q"].replace(r"& & \text{khi } &", r"& \text{khi }")
            r["e"] = r["e"].replace("==y(-1)", "=y(-1)")
        elif rid == 115320105:
            r["q"] = r["q"].replace(".$.", "$.")
            r["o"][3] = r["o"][3].replace(".$.", "$.")
        elif rid == 1153113:
            r["q"] = r["q"].replace("khi và chỉ khi.", "khi và chỉ khi")
        elif rid == 115310112:
            r["q"] = r["q"].replace("x_{0}=1 khi.", "x_{0}=1 khi")
        elif rid in (115320118, 115320204, 115320207):
            r["q"] = re.sub(r"\?\s*$", ".", r["q"])
        elif rid == 115320108:
            r["q"] = r["q"].replace("tham số m để", "tham số $m$ để").replace("tại x=2.", "tại $x=2$.")
        elif rid == 115310108:
            r["q"] = r["q"].replace("của a để", "của $a$ để")
            r["e"] = r["e"].replace("bất kỳ a.", "bất kỳ $a$.")
        elif rid == 115310110:
            r["e"] = r["e"].replace("tại x=-1 ta", "tại $x=-1$ ta")
        elif rid == 1153501:
            r["o"][3] = r["o"][3].replace("2017", "5")
            r["e"] = r["e"].replace("2017", "5").replace("-4 f(0).f(1)<0", "-4 < 0")

        # Chuẩn hóa \cdot thay cho . trong tích f(a).f(b)
        r["q"] = re.sub(r"f\(([^)]+)\)\.f\(([^)]+)\)", r"f(\1)\\cdot f(\2)", r["q"])
        r["e"] = re.sub(r"f\(([^)]+)\)\.f\(([^)]+)\)", r"f(\1)\\cdot f(\2)", r["e"])
        r["o"] = [
            {**o, "text": re.sub(r"f\(([^)]+)\)\.f\(([^)]+)\)", r"f(\1)\\cdot f(\2)", o["text"])} if isinstance(o, dict)
            else re.sub(r"f\(([^)]+)\)\.f\(([^)]+)\)", r"f(\1)\\cdot f(\2)", o)
            for o in r.get("o", [])
        ]

        # 2. Chuyển đúng Dạng, Chùm & Mức độ
        if rid in (1153113, 1153114):
            r["m"] = 11531
            r["cl"] = "17_1_theory_domain"
            r["d"] = "NB"
        elif rid in (1153115, 1153304, 1153311, 1153312):
            r["m"] = 11531
            r["cl"] = "17_1_tf_check"
            r["d"] = "TH"
        elif rid in (115310104, 115310106):
            r["m"] = 11532
            r["cl"] = "17_2_1param_poly"
            r["d"] = "TH"
        elif rid == 115310103:
            r["m"] = 11532
            r["cl"] = "17_2_1param_poly"
            r["d"] = "VD"
        elif rid in (115310102, 115310105, 115310108, 115310112):
            r["m"] = 11532
            r["cl"] = "17_2_1param_root"
            r["d"] = "VD"
        elif rid == 115310113:
            r["m"] = 11532
            r["cl"] = "17_2_1param_root"
            r["d"] = "VDC"
        elif rid in (1153305, 1153307):
            r["m"] = 11532
            r["cl"] = "17_2_tf_1param"
            r["d"] = "VD"
        elif rid in (115310110, 115310111):
            r["m"] = 11533
            r["cl"] = "17_3_multi_param"
            r["d"] = "TH"
        elif rid == 115310114:
            r["m"] = 11533
            r["cl"] = "17_3_multi_param"
            r["d"] = "VD"
        elif rid in (1153108, 1153505):
            r["m"] = 11535
            r["cl"] = "17_5_theory_ivt"
            r["d"] = "NB" if rid == 1153108 else "TH"
        elif rid in (1153601, 1153602):
            r["d"] = "TH"
        elif rid == 1153603:
            r["d"] = "VD"

        # Polish chuẩn văn phong & LaTeX
        r["q"] = polish_question_text(polish_latex(r["q"]), r["t"])
        r["e"] = polish_explanation_text(
            clean_mc_explanation(r["e"]) if r["t"] == "multiple_choice" else r["e"]
        )
        if r["t"] == "multiple_choice" and explanation_refs_option_letters(r["e"]):
            r["so"] = False
        else:
            r.pop("so", None)
        r["o"] = [
            {**o, "text": polish_option_text(polish_latex(o["text"]), r["t"])} if isinstance(o, dict)
            else polish_option_text(polish_latex(o), r["t"])
            for o in r.get("o", [])
        ]

        assert r["cl"] in NEW_CLUSTERS, f"Unknown cluster {r['cl']} for {rid}"
        cleaned.append(r)

    # 3. Chia lại Family siêu mịn & cập nhật FAMILIES map
    new_families = {}
    fam_groups = defaultdict(list)
    for r in cleaned:
        fk, f_meta = compute_fine_family(r)
        r["fm"] = fk
        new_families[fk] = list(f_meta)
        fam_groups[(r["m"], r["cl"], r["t"], r["d"], fk)].append(r)

    for _, grp in fam_groups.items():
        grp.sort(key=lambda x: (0 if x.get("is_m") else 1, x["id"]))
        m = grp[0]
        m["is_m"] = True
        m["fid"] = m["id"]
        m["vc"] = len(grp) - 1
        for v in grp[1:]:
            v["is_m"] = False
            v["fid"] = m["id"]
            v.pop("vc", None)

    # 4. Ghi lại CLUSTERS, FAMILIES, RAW và thêm pedagogical_hints vào hydrator
    cl_str = json.dumps(NEW_CLUSTERS, ensure_ascii=False)
    fam_str = json.dumps(new_families, ensure_ascii=False)
    raw_str = json.dumps(cleaned, ensure_ascii=False)

    s = re.sub(r"(const CLUSTERS = )\{.*?\}(;\n)", lambda m: m.group(1) + cl_str + m.group(2), s, flags=re.DOTALL)
    s = re.sub(r"(const FAMILIES = )\{.*?\}(;\n)", lambda m: m.group(1) + fam_str + m.group(2), s, flags=re.DOTALL)
    s = re.sub(r"(const RAW = )\[.*?\](;\n)", lambda m: m.group(1) + raw_str + m.group(2), s, flags=re.DOTALL)
    if "pedagogical_hints:" not in s:
        s = s.replace(
            "cluster_key: r.cl, cluster_title: cl[0], cluster_description: cl[1],",
            "cluster_key: r.cl, cluster_title: cl[0], cluster_description: cl[1], pedagogical_hints: cl[2] || [],",
        )

    open(PATH, "w", encoding="utf-8").write(s)
    print(f"DONE_CD17: total={len(cleaned)}, masters={sum(1 for x in cleaned if x['is_m'])}, clusters={len(NEW_CLUSTERS)}")


if __name__ == "__main__":
    main()
