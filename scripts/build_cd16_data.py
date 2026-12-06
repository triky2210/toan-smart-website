# -*- coding: utf-8 -*-
"""
Xây dựng dữ liệu Chuyên đề 16 (Giới hạn của hàm số - Toán 11) theo cấu trúc 4 tầng:
Dạng (16.1..16.9) -> Chùm câu hỏi -> Question Family -> Master / Biến thể.
Xuất file nén Compact + Hydrate: js/nhch11-cd16-data.js
"""

import json
import os
import re
from scripts.latex_polish import polish_latex

RAW_JSON = r'C:\Users\Duong\.gemini\antigravity\brain\a8345e95-c8a1-427f-abc6-56b69e411b4f\scratch\cd16_docx_raw.json'
OUT_JS = 'js/nhch11-cd16-data.js'

M_META = {
    11521: {'lesson_id': 1152, 'topic_id': 111601, 'topic_code': '16.1'},
    11522: {'lesson_id': 1152, 'topic_id': 111602, 'topic_code': '16.2'},
    11523: {'lesson_id': 1152, 'topic_id': 111603, 'topic_code': '16.3'},
    11524: {'lesson_id': 1152, 'topic_id': 111604, 'topic_code': '16.4'},
    11525: {'lesson_id': 1152, 'topic_id': 111605, 'topic_code': '16.5'},
    11526: {'lesson_id': 1152, 'topic_id': 111606, 'topic_code': '16.6'},
    11527: {'lesson_id': 1152, 'topic_id': 111607, 'topic_code': '16.7'},
    11528: {'lesson_id': 1152, 'topic_id': 111608, 'topic_code': '16.8'},
    11529: {'lesson_id': 1152, 'topic_id': 111609, 'topic_code': '16.9'},
}

CLUSTERS = {
    '16_1_rules': ('Quy tắc & thay trực tiếp giới hạn tại một điểm', 'Áp dụng quy tắc tổng, hiệu, tích, thương hoặc thay trực tiếp x_0.'),
    '16_1_poly_00': ('Khử dạng vô định 0/0 đa thức', 'Phân tích nhân tử (x - x_0) ở tử và mẫu để rút gọn.'),

    '16_2_sqrt_00': ('Khử dạng 0/0 chứa căn bậc 2', 'Nhân biểu thức liên hợp căn bậc 2 để làm xuất hiện nhân tử (x - x_0).'),
    '16_2_cbrt_00': ('Khử dạng 0/0 chứa căn bậc 3', 'Áp dụng hằng đẳng thức a^3 - b^3 để khử căn bậc 3.'),

    '16_3_rat_inf': ('Giới hạn phân thức hữu tỉ tại vô cực', 'Chia cả tử và mẫu cho x^k bậc cao nhất khi x -> +-oo.'),
    '16_3_sqrt_inf': ('Giới hạn hàm chứa căn thức tại vô cực', 'Đưa |x| ra ngoài căn (chú ý dấu âm khi x -> -oo).'),
    '16_3_conj_inf': ('Nhân liên hợp dạng oo - oo tại vô cực', 'Nhân liên hợp khi hệ số bậc cao nhất triệt tiêu nhau.'),

    '16_4_one_sided': ('Giới hạn một bên & vô cực tại một điểm', 'Xét dấu mẫu thức khi x -> x_0^+ hoặc x -> x_0^-.'),
    '16_4_piecewise_abs': ('Giới hạn hàm phân nhánh & chứa trị tuyệt đối', 'Phá dấu |x - x_0| hoặc chọn nhánh phù hợp theo x -> x_0^+, x_0^-.'),
    '16_4_graph': ('Đọc giới hạn từ đồ thị hàm số', 'Quan sát nhánh đồ thị khi x -> x_0^+, x_0^- và x -> +-oo.'),

    '16_5_multi_root': ('Khử vô định ghép nhiều căn khác bậc', 'Thêm bớt hằng số hoặc hạng tử bậc nhất để tách căn bậc 2 và bậc 3.'),
    '16_5_tf_mix': ('Câu hỏi Đúng/Sai tổng hợp giới hạn hàm số', 'Đánh giá 4 mệnh đề về giới hạn tại điểm và tại vô cực.'),

    '16_6_param_00_poly': ('Giới hạn 0/0 đa thức chứa tham số', 'Ép tử bằng 0 tại x_0 và rút gọn (kể cả nghiệm bội bậc 2-3).'),
    '16_6_param_00_root': ('Giới hạn 0/0 chứa căn thức & tham số', 'Ép tử bằng 0 tại x_0 rồi nhân liên hợp tìm hệ số.'),

    '16_7_param_inf_sqrt': ('Giới hạn vô cực oo - oo chứa tham số (căn bậc 2)', 'Đồng nhất hệ số bậc cao nhất, chú ý dấu khi x -> -oo.'),
    '16_7_param_inf_mix': ('Giới hạn vô cực chứa tham số (ghép căn bậc 2 & bậc 3)', 'Tách thêm bớt hạng tử bậc nhất đồng nhất đồng thời nhiều tham số.'),

    '16_8_implicit_direct': ('Giới hạn hàm ẩn từ giả thiết trực tiếp', 'Áp dụng quy tắc giới hạn từ lim f(x) = L hoặc +-oo.'),
    '16_8_implicit_00': ('Giới hạn hàm ẩn từ giả thiết dạng 0/0', 'Tách f(x) - a = (x - x_0)g(x) hoặc thêm bớt hằng số kết hợp liên hợp.'),

    '16_9_saturation_rate': ('Bài toán thực tế: bão hòa & tốc độ thay đổi tức thời', 'Tính lim khi t -> +oo hoặc lim (s(t)-s(t_0))/(t-t_0).'),
    '16_9_geom_real': ('Mô hình hình học thực tế về giới hạn hàm số', 'Thiết lập hàm số hình học và tính giới hạn khi góc/kích thước tiến tới mốc.'),
}


def clean_text(s: str) -> str:
    s = re.sub(r'\[IMG:[^\]]+\]\s*', '', s).strip()
    s = re.sub(r'^\.\s*', '', s)
    s = s.replace(r'\begin{align}', r'\begin{aligned}').replace(r'\end{align}', r'\end{aligned}')
    s = s.replace(r'\dfrac', r'\frac')
    s = polish_latex(s)
    s = re.sub(r'\s{2,}', ' ', s)
    return s


def fmt_explanation(exp: str) -> str:
    exp = clean_text(exp)
    lines = [ln.strip() for ln in exp.split('\n') if ln.strip()]
    if not lines:
        return ''
    return '<p><strong>Lời giải:</strong></p>' + ''.join(f'<p>{ln}</p>' for ln in lines)


def is_latex_balanced(s: str) -> bool:
    if s.count('$') % 2 != 0:
        return False
    if '_{}' in s or '^{}' in s or r'\frac{}{}' in s:
        return False
    return True


def norm_key(s: str) -> str:
    return re.sub(r'[^a-z0-9]', '', s.lower())


def classify_question(qt: str, sec: str):
    low = qt.lower()

    # 1. Thực tế (16.9)
    if any(k in low for k in ['nồng độ', 'muối', 'bể', 'dân số', 'vận tốc', 'chiều dài', 'tốc độ', 'g/l']):
        return 11529, '16_9_saturation_rate', 'VD', None, ''

    # 2. Đúng/Sai (16.5)
    if sec == 'DS':
        return 11525, '16_5_tf_mix', 'VD', None, ''

    # 3. Chứa tham số (16.6 / 16.7)
    has_param = any(k in low for k in ['tham số', 'a, b', 'a; b', 'a+b', 'a-b', 'a^{2}+b', 'giá trị của a', 'giá trị của m'])
    is_inf = ('\\infty' in low)
    if has_param and not is_inf:
        if '\\sqrt' in low:
            return 11526, '16_6_param_00_root', 'VD', None, ''
        return 11526, '16_6_param_00_poly', 'VD', None, ''
    if has_param and is_inf:
        if 'sqrt[3]' in low:
            return 11527, '16_7_param_inf_mix', 'VDC', None, ''
        return 11527, '16_7_param_inf_sqrt', 'VDC', None, ''

    # 4. Giới hạn một bên & vô cực tại 1 điểm (16.4)
    if '^{+}' in low or '^{-}' in low or 'một bên' in low or 'bên phải' in low or 'bên trái' in low or '|' in low or '\\begin{cases}' in low:
        if '\\begin{cases}' in low or '|' in low:
            return 11524, '16_4_piecewise_abs', 'TH', None, ''
        return 11524, '16_4_one_sided', 'TH', 'fam_16_4_one' if sec == 'TN' else None, 'Giới hạn một bên & vô cực tại 1 điểm'

    # 5. Giới hạn tại vô cực (16.3)
    if is_inf:
        if '\\sqrt' in low:
            if '-' in low and '\\frac' not in low:
                return 11523, '16_3_conj_inf', 'TH', 'fam_16_3_conj' if sec == 'TN' else None, 'Nhân liên hợp oo - oo tại vô cực'
            return 11523, '16_3_sqrt_inf', 'TH', 'fam_16_3_sqrt' if sec == 'TN' else None, 'Hàm chứa căn thức tại vô cực'
        return 11523, '16_3_rat_inf', 'TH', 'fam_16_3_rat' if sec == 'TN' else None, 'Phân thức hữu tỉ tại vô cực'

    # 6. Khử 0/0 chứa căn (16.2 & 16.5)
    if '\\sqrt' in low:
        if 'sqrt[3]' in low and ('\\sqrt{' in low or '\\sqrt ' in low):
            return 11525, '16_5_multi_root', 'VD', None, ''
        if 'sqrt[3]' in low:
            return 11522, '16_2_cbrt_00', 'TH', 'fam_16_2_cbrt' if sec == 'TN' else None, 'Khử 0/0 chứa căn bậc 3'
        return 11522, '16_2_sqrt_00', 'TH', 'fam_16_2_sqrt' if sec == 'TN' else None, 'Khử 0/0 chứa căn bậc 2'

    # 7. Cơ bản tại 1 điểm & khử 0/0 đa thức (16.1)
    if '\\frac' in low and any(p in low for p in ['x^{2}', 'x^{3}', 'x^{4}']):
        return 11521, '16_1_poly_00', 'NB', 'fam_16_1_poly00' if sec == 'TN' else None, 'Khử dạng vô định 0/0 đa thức'
    return 11521, '16_1_rules', 'NB', None, ''


def tens_supplements():
    """Các câu VD/VDC chọn lọc từ TENS TE2, EE1, EE2, EE3 đã kiểm tra chính xác đáp án."""
    tikz_graph_16_4 = (
        "\\begin{tikzpicture}[scale=0.85]\n"
        "\\draw[->, thick] (-2.5,0) -- (3.5,0) node[right] {$x$};\n"
        "\\draw[->, thick] (0,-1.5) -- (0,3.5) node[above] {$y$};\n"
        "\\draw[dashed] (1,-1.5) -- (1,3.2);\n"
        "\\draw[thick, blue!75!black] (-2.2,0.5) -- (1,2);\n"
        "\\draw[thick, blue!75!black] (1,1) -- (3.2,2.1);\n"
        "\\fill[blue!75!black] (1,2) circle (2.2pt);\n"
        "\\draw[fill=white, thick, blue!75!black] (1,1) circle (2.2pt);\n"
        "\\node[below right] at (1,0) {$1$};\\node[left] at (0,2) {$2$};\\node[left] at (0,1) {$1$};\n"
        "\\end{tikzpicture}"
    )
    tikz_pool_16_9 = (
        "\\begin{tikzpicture}[scale=0.9]\n"
        "\\draw[thick] (0,0) -- (4,0) -- (4,2) -- (0,2) -- cycle;\n"
        "\\draw[thick, blue!75!black] (0,0) -- (3.2,2);\n"
        "\\draw[dashed] (3.2,0) -- (3.2,2);\n"
        "\\node[below] at (2,0) {$b$};\\node[left] at (0,1) {$a$};\n"
        "\\node[above right] at (0.6,0.1) {$\\alpha$};\n"
        "\\end{tikzpicture}"
    )
    return [
        # 16.4 Đồ thị hàm số
        {
            'm': 11524, 'cl': '16_4_graph', 't': 'multiple_choice', 'd': 'TH',
            'q': 'Cho hàm số $y=f(x)$ có đồ thị như hình vẽ bên. Giá trị của $\\lim_{x\\to 1^{-}} f(x) + \\lim_{x\\to 1^{+}} f(x)$ bằng:',
            'o': ['A. $3$', 'B. $2$', 'C. $1$', 'D. $4$'], 'a': 0,
            'e': '<p><strong>Lời giải:</strong></p><p>Từ đồ thị: khi $x\\to 1^-$ thì $f(x)\\to 2$; khi $x\\to 1^+$ thì $f(x)\\to 1$. Vậy tổng bằng $2+1=3$. Chọn A.</p>',
            'tikz': tikz_graph_16_4,
        },
        # 16.5 Ghép nhiều căn
        {
            'm': 11525, 'cl': '16_5_multi_root', 't': 'multiple_choice', 'd': 'VD',
            'q': 'Tính giới hạn $L = \\lim_{x\\to 1}\\frac{\\sqrt{2x-1}-\\sqrt[3]{3x-2}}{x-1}$.',
            'o': ['A. $L=0$', 'B. $L=1$', 'C. $L=\\frac{1}{2}$', 'D. $L=-1$'], 'a': 0,
            'e': '<p><strong>Lời giải:</strong></p><p>Thêm bớt $1$: $\\frac{(\\sqrt{2x-1}-1)-(\\sqrt[3]{3x-2}-1)}{x-1} = \\frac{2}{\\sqrt{2x-1}+1} - \\frac{3}{\\sqrt[3]{(3x-2)^2}+\\sqrt[3]{3x-2}+1} \\to \\frac{2}{2} - \\frac{3}{3} = 0$. Chọn A.</p>',
        },
        {
            'm': 11525, 'cl': '16_5_multi_root', 't': 'multiple_choice', 'd': 'VD',
            'q': 'Tính giới hạn $L = \\lim_{x\\to 1}\\frac{\\sqrt{x+3}-\\sqrt[3]{7x+1}}{x-1}$.',
            'o': ['A. $-\\frac{1}{3}$', 'B. $\\frac{1}{3}$', 'C. $\\frac{5}{6}$', 'D. $-\\frac{5}{6}$'], 'a': 0,
            'e': '<p><strong>Lời giải:</strong></p><p>Thêm bớt $2$: $\\frac{(\\sqrt{x+3}-2)-(\\sqrt[3]{7x+1}-2)}{x-1} = \\frac{1}{\\sqrt{x+3}+2} - \\frac{7}{\\sqrt[3]{(7x+1)^2}+2\\sqrt[3]{7x+1}+4} \\to \\frac{1}{4} - \\frac{7}{12} = -\\frac{1}{3}$. Chọn A.</p>',
        },
        # 16.6 Tham số 0/0
        {
            'm': 11526, 'cl': '16_6_param_00_poly', 't': 'short_answer', 'd': 'VD',
            'q': 'Biết $\\lim_{x\\to -1}\\frac{ax^2+4x+b}{x^3-3x-2} = c$ (với $c$ hữu hạn). Tính giá trị $a + b$.',
            'o': [], 'a': '4',
            'e': '<p><strong>Lời giải:</strong></p><p>Mẫu $x^3-3x-2 = (x+1)^2(x-2)$ có nghiệm kép $x=-1$, nên tử $ax^2+4x+b$ phải chia hết cho $(x+1)^2$.</p><p>Suy ra $a=2, b=2 \\Rightarrow a+b=4$.</p>',
        },
        {
            'm': 11526, 'cl': '16_6_param_00_root', 't': 'short_answer', 'd': 'VD',
            'q': 'Cho $\\lim_{x\\to 0}\\frac{(x^2+2025)\\sqrt[3]{1+ax}-2025\\sqrt{1+bx}}{x} = 6075$ và $a+b=12$. Tính giá trị $a\\cdot b$.',
            'o': [], 'a': '27',
            'e': '<p><strong>Lời giải:</strong></p><p>Thêm bớt $2025$: giới hạn bằng $2025\\left(\\frac{a}{3} - \\frac{b}{2}\\right) = 6075 \\Rightarrow \\frac{a}{3} - \\frac{b}{2} = 3$.</p><p>Kết hợp $a+b=12 \\Rightarrow a=9, b=3 \\Rightarrow a\\cdot b=27$.</p>',
        },
        # 16.7 Tham số vô cực
        {
            'm': 11527, 'cl': '16_7_param_inf_sqrt', 't': 'multiple_choice', 'd': 'VDC',
            'q': 'Biết $\\lim_{x\\to -\\infty}(\\sqrt{4x^2+ax+1}+bx-3) = 5$. Giá trị của $a + b$ bằng:',
            'o': ['A. $-30$', 'B. $34$', 'C. $-34$', 'D. $30$'], 'a': 0,
            'e': '<p><strong>Lời giải:</strong></p><p>Khi $x\\to -\\infty$, $\\sqrt{4x^2+ax+1} \\approx -2x$, nên để giới hạn hữu hạn thì $b=2$.</p><p>Khi đó $\\lim_{x\\to -\\infty}\\frac{ax+1}{\\sqrt{4x^2+ax+1}-2x} - 3 = \\frac{a}{-4} - 3 = 5 \\Rightarrow a=-32$. Vậy $a+b=-30$. Chọn A.</p>',
        },
        {
            'm': 11527, 'cl': '16_7_param_inf_mix', 't': 'short_answer', 'd': 'VDC',
            'q': 'Biết $\\lim_{x\\to +\\infty}(\\sqrt[3]{ax^3+3x^2+1}+\\sqrt{x^2+bx+1}-2x-4) = 0$. Tính giá trị $a + b$.',
            'o': [], 'a': '7',
            'e': '<p><strong>Lời giải:</strong></p><p>Hệ số bậc nhất theo $x$ phải triệt tiêu: $\\sqrt[3]{a}+1-2=0 \\Rightarrow a=1$.</p><p>Tách $\\lim_{x\\to +\\infty}[(\\sqrt[3]{x^3+3x^2+1}-x)+(\\sqrt{x^2+bx+1}-x)-4] = \\frac{3}{3} + \\frac{b}{2} - 4 = 0 \\Rightarrow \\frac{b}{2} = 3 \\Rightarrow b = 6$.</p><p>Vậy $a + b = 1 + 6 = 7$.</p>',
        },
        # 16.8 Giới hạn hàm ẩn (EE3)
        {
            'm': 11528, 'cl': '16_8_implicit_direct', 't': 'multiple_choice', 'd': 'VDC',
            'q': 'Cho $\\lim_{x\\to 2} f(x) = 3$. Giá trị của $\\lim_{x\\to 2}\\frac{2f(x)-1}{f(x)+1}$ bằng:',
            'o': ['A. $\\frac{5}{4}$', 'B. $\\frac{4}{5}$', 'C. $2$', 'D. $\\frac{3}{4}$'], 'a': 0,
            'e': '<p><strong>Lời giải:</strong></p><p>Thay trực tiếp $\\lim_{x\\to 2} f(x)=3$ vào biểu thức được $\\frac{2\\cdot 3 - 1}{3 + 1} = \\frac{5}{4}$. Chọn A.</p>',
        },
        {
            'm': 11528, 'cl': '16_8_implicit_00', 't': 'multiple_choice', 'd': 'VDC',
            'q': 'Cho hàm số $f(x)$ thỏa mãn $\\lim_{x\\to 1}\\frac{f(x)-2}{x-1} = 3$. Tính $\\lim_{x\\to 1}\\frac{\\sqrt{f(x)+2}-2}{x-1}$.',
            'o': ['A. $\\frac{3}{4}$', 'B. $\\frac{3}{2}$', 'C. $3$', 'D. $\\frac{1}{4}$'], 'a': 0,
            'e': '<p><strong>Lời giải:</strong></p><p>Ta có $\\frac{\\sqrt{f(x)+2}-2}{x-1} = \\frac{f(x)-2}{(x-1)(\\sqrt{f(x)+2}+2)} \\to \\frac{3}{\\sqrt{2+2}+2} = \\frac{3}{4}$. Chọn A.</p>',
        },
        {
            'm': 11528, 'cl': '16_8_implicit_00', 't': 'multiple_choice', 'd': 'VDC',
            'q': 'Cho hàm số $f(x)$ thỏa mãn $\\lim_{x\\to 1}\\frac{f(x)-2}{x-1} = 6$. Tính $\\lim_{x\\to 1}\\frac{\\sqrt[3]{f(x)+6}-2}{x-1}$.',
            'o': ['A. $\\frac{1}{2}$', 'B. $2$', 'C. $\\frac{3}{2}$', 'D. $\\frac{1}{6}$'], 'a': 0,
            'e': '<p><strong>Lời giải:</strong></p><p>Ta có $\\frac{\\sqrt[3]{f(x)+6}-2}{x-1} = \\frac{f(x)-2}{(x-1)(\\sqrt[3]{(f(x)+6)^2}+2\\sqrt[3]{f(x)+6}+4)} \\to \\frac{6}{4+4+4} = \\frac{1}{2}$. Chọn A.</p>',
        },
        {
            'm': 11528, 'cl': '16_8_implicit_00', 't': 'multiple_choice', 'd': 'VDC',
            'q': 'Cho $\\lim_{x\\to 1}\\frac{f(x)-2}{x-1} = 3$. Giá trị của $\\lim_{x\\to 1}\\frac{[f(x)]^2-4}{x^2-1}$ bằng:',
            'o': ['A. $6$', 'B. $3$', 'C. $12$', 'D. $\\frac{3}{2}$'], 'a': 0,
            'e': '<p><strong>Lời giải:</strong></p><p>$\\frac{(f(x)-2)(f(x)+2)}{(x-1)(x+1)} \\to 3 \\cdot \\frac{2+2}{1+1} = 6$. Chọn A.</p>',
        },
        {
            'm': 11528, 'cl': '16_8_implicit_00', 't': 'short_answer', 'd': 'VDC',
            'q': 'Cho $\\lim_{x\\to 1}\\frac{f(x)-2}{x-1} = 5$. Tính giá trị $\\lim_{x\\to 1}\\frac{(x^2+x)f(x)-4}{x-1}$.',
            'o': [], 'a': '16',
            'e': '<p><strong>Lời giải:</strong></p><p>Tách $(x^2+x)f(x)-4 = (x^2+x)(f(x)-2) + 2(x^2+x-2) = (x^2+x)(f(x)-2) + 2(x-1)(x+2)$.</p><p>Chia cho $(x-1)$ và cho $x\\to 1$: $(1+1)\\cdot 5 + 2(1+2) = 10 + 6 = 16$.</p>',
        },
        # 16.9 Thực tế (TE2 & EE1)
        {
            'm': 11529, 'cl': '16_9_saturation_rate', 't': 'short_answer', 'd': 'VD',
            'q': 'Dân số của một thị trấn sau $t$ năm kể từ năm 2020 được ước tính bởi công thức $f(t) = \\frac{27t+10}{t+5}$ (nghìn người). Khi $t \\to +\\infty$, dân số thị trấn tiến gần tới ngưỡng tối đa là bao nhiêu nghìn người?',
            'o': [], 'a': '27',
            'e': '<p><strong>Lời giải:</strong></p><p>$\\lim_{t\\to +\\infty} f(t) = \\lim_{t\\to +\\infty} \\frac{27 + 10/t}{1 + 5/t} = 27$ (nghìn người).</p>',
        },
        {
            'm': 11529, 'cl': '16_9_saturation_rate', 't': 'short_answer', 'd': 'VD',
            'q': 'Một vật rơi tự do theo phương trình $s(t) = 4{,}9t^2$ (mét). Vận tốc tức thời của vật tại thời điểm $t_0 = 3\\text{ s}$ bằng $\\lim_{t\\to 3}\\frac{s(t)-s(3)}{t-3}$ là bao nhiêu $\\text{m/s}$?',
            'o': [], 'a': '29,4',
            'e': '<p><strong>Lời giải:</strong></p><p>$\\lim_{t\\to 3}\\frac{4{,}9(t^2-9)}{t-3} = \\lim_{t\\to 3} 4{,}9(t+3) = 4{,}9 \\cdot 6 = 29{,}4\\text{ m/s}$.</p>',
        },
        {
            'm': 11529, 'cl': '16_9_geom_real', 't': 'multiple_choice', 'd': 'VD',
            'q': 'Một bể bơi hình chữ nhật có kích thước $a \\times b$ ($a < b$). Một người bơi từ góc bể theo góc $\\alpha$ so với cạnh dài, diện tích phần tam giác tạo bởi đường bơi và hai cạnh bể là $S(\\alpha) = \\frac{1}{2}b^2\\tan\\alpha$ khi $\\alpha$ nhỏ. Khi $\\alpha \\to 0^+$, giá trị $\\lim_{\\alpha\\to 0^+} S(\\alpha)$ bằng:',
            'o': ['A. $0$', 'B. $\\frac{1}{2}ab$', 'C. $ab$', 'D. $+\\infty$'], 'a': 0,
            'e': '<p><strong>Lời giải:</strong></p><p>Khi $\\alpha \\to 0^+$ thì $\\tan\\alpha \\to 0$, nên $\\lim_{\\alpha\\to 0^+} S(\\alpha) = 0$. Chọn A.</p>',
            'tikz': tikz_pool_16_9,
        },
    ]


def main():
    with open(RAW_JSON, encoding='utf-8') as f:
        raw_qs = json.load(f)['questions']

    seen_norms = set()
    kept = []
    skipped = 0

    ordered = [q for q in raw_qs if q['source'] == 'TTT_B2_P2'] + [q for q in raw_qs if q['source'] == 'NBV_B2_P2']
    for q in ordered:
        qt = clean_text(q['question_text'])
        nk = norm_key(qt)
        if len(nk) < 8 or nk in seen_norms:
            skipped += 1
            continue
        sec = q['section']
        ans = (q.get('correct_answer') or '').strip()
        if sec == 'TN':
            opts = [clean_text(o) for o in q.get('options', [])]
            if len(opts) != 4 or ans not in ('A', 'B', 'C', 'D'):
                skipped += 1
                continue
            if any(re.match(r'^[A-D]\.\s*\.?$', o) for o in opts):
                skipped += 1
                continue
            if re.sub(r'^[A-D]\.\s*', '', opts[0]).strip() == re.sub(r'^[A-D]\.\s*', '', opts[3]).strip() and r'-\infty' in opts[0]:
                opts[0] = r'A. $+\infty$'
            norm_a = {'A': 0, 'B': 1, 'C': 2, 'D': 3}[ans]
        elif sec == 'DS':
            opts_raw = [re.sub(r'^\(?[a-d]\)\s*', '', clean_text(o)) for o in q.get('options', [])]
            ds_ans = q.get('ds_answers')
            if len(opts_raw) != 4 or not ds_ans or len(ds_ans) != 4:
                skipped += 1
                continue
            opts = [{'text': f'{chr(97+i)}) {opts_raw[i]}', 'is_correct': bool(ds_ans[i])} for i in range(4)]
            norm_a = [1 if ds_ans[i] else 0 for i in range(4)]
        else:
            opts = []
            if not ans:
                skipped += 1
                continue
            norm_a = ans

        exp = fmt_explanation(q.get('explanation', ''))
        all_txt = qt + ' ' + exp + ' ' + ' '.join(o['text'] if isinstance(o, dict) else o for o in opts)
        if not is_latex_balanced(all_txt):
            skipped += 1
            continue

        seen_norms.add(nk)
        m_id, cl_key, diff, fam_key, fam_title = classify_question(qt, sec)
        kept.append({
            'm': m_id, 'cl': cl_key, 'fk': fam_key, 'ft': fam_title,
            't': 'multiple_choice' if sec == 'TN' else ('true_false' if sec == 'DS' else 'short_answer'),
            'd': diff, 'q': qt, 'o': opts, 'a': norm_a, 'e': exp,
        })

    for sup in tens_supplements():
        sup_item = {
            'm': sup['m'], 'cl': sup['cl'], 'fk': None, 'ft': '',
            't': sup['t'], 'd': sup['d'],
            'q': polish_latex(sup['q']),
            'o': [polish_latex(x) for x in sup['o']],
            'a': sup['a'],
            'e': polish_latex(sup['e']),
        }
        if sup.get('tikz'):
            sup_item['tikz'] = sup['tikz']
        kept.append(sup_item)

    FAMILIES = {}
    grouped = {}
    standalone = []
    for it in kept:
        if it['fk']:
            grouped.setdefault((it['m'], it['fk']), []).append(it)
        else:
            standalone.append(it)

    mat_seq = {m: 0 for m in M_META}
    RAW = []

    def add_master(it, fam_id_key, v_count):
        m = it['m']
        mat_seq[m] += 1
        mid = m * 100 + mat_seq[m]
        rec = {
            'id': mid, 'm': m, 'cl': it['cl'], 'fm': fam_id_key,
            't': it['t'], 'd': it['d'], 'q': it['q'], 'o': it['o'], 'a': it['a'], 'e': it['e'],
            'vc': v_count, 'is_m': True, 'fid': mid
        }
        if it.get('tikz'):
            rec['tikz'] = it['tikz']
        RAW.append(rec)
        return mid

    for (m, fk), items in grouped.items():
        FAMILIES[fk] = (items[0]['ft'], f"Bộ câu hỏi chuẩn thay số: {items[0]['ft']}.")
        master_id = add_master(items[0], fk, len(items) - 1)
        for v_idx, var_it in enumerate(items[1:], 1):
            RAW.append({
                'id': master_id * 100 + v_idx, 'm': m, 'cl': var_it['cl'], 'fm': fk,
                't': var_it['t'], 'd': var_it['d'], 'q': var_it['q'], 'o': var_it['o'], 'a': var_it['a'], 'e': var_it['e'],
                'vc': 0, 'is_m': False, 'fid': master_id
            })

    for it in standalone:
        add_master(it, '', 0)

    js_content = (
        "// Auto-generated by scripts/build_cd16_data.py — Toán 11 CĐ 16 (Giới hạn hàm số)\n"
        "(function(global) {\n"
        "    'use strict';\n"
        f"    const M_META = {json.dumps(M_META, ensure_ascii=False)};\n"
        f"    const CLUSTERS = {json.dumps(CLUSTERS, ensure_ascii=False)};\n"
        f"    const FAMILIES = {json.dumps(FAMILIES, ensure_ascii=False)};\n"
        f"    const RAW = {json.dumps(RAW, ensure_ascii=False)};\n\n"
        "    const MODULES = {};\n"
        "    Object.keys(M_META).forEach(m => { MODULES[m] = { masters: [], variants: {} }; });\n"
        "    RAW.forEach(r => {\n"
        "        const meta = M_META[r.m];\n"
        "        const cl = CLUSTERS[r.cl] || ['Tổng hợp', ''];\n"
        "        const fm = r.fm && FAMILIES[r.fm] ? FAMILIES[r.fm] : [r.q.slice(0, 48) + '...', cl[1]];\n"
        "        const obj = {\n"
        "            id: r.id, family_id: r.fid, is_master: r.is_m, variant_count: r.vc,\n"
        "            material_id: r.m, course_id: 1100, chapter_id: 1105, lesson_id: meta.lesson_id,\n"
        "            topic_id: meta.topic_id, topic_code: meta.topic_code, chuyen_de_id: 1116,\n"
        "            question_type: r.t, difficulty: r.d, question_text: r.q, options: r.o,\n"
        "            correct_option: r.a, explanation: r.e, skill_tag: 'Dạng ' + meta.topic_code, ...(r.so === false ? { shuffle_options: false } : {}),\n"
        "            cluster_key: r.cl, cluster_title: cl[0], cluster_description: cl[1],\n"
        "            family_key: r.fm || (meta.topic_code + '|Q' + r.id), family_title: fm[0], family_description: fm[1]\n"
        "        };\n"
        "        if (r.tikz) { obj.tikz_code = r.tikz; obj.preferred_diagram_view = 'tikz'; }\n"
        "        if (r.is_m) {\n"
        "            MODULES[r.m].masters.push(obj);\n"
        "        } else {\n"
        "            if (!MODULES[r.m].variants[r.fid]) MODULES[r.m].variants[r.fid] = [];\n"
        "            MODULES[r.m].variants[r.fid].push(obj);\n"
        "        }\n"
        "    });\n"
        "    global.NHCH11_CD16_MODULES = MODULES;\n"
        "})(typeof window !== 'undefined' ? window : this);\n"
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(js_content)

    masters_cnt = sum(1 for r in RAW if r['is_m'])
    vars_cnt = sum(1 for r in RAW if not r['is_m'])
    print(f"DONE: {OUT_JS} | masters={masters_cnt}, variants={vars_cnt}, total={len(RAW)}, skipped={skipped}")
    for m in sorted(M_META):
        mc = sum(1 for r in RAW if r['m'] == m and r['is_m'])
        vc = sum(1 for r in RAW if r['m'] == m and not r['is_m'])
        print(f"  {M_META[m]['topic_code']} (mat {m}): {mc} masters, {vc} variants")


if __name__ == '__main__':
    main()
