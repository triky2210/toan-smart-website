# -*- coding: utf-8 -*-
"""
Xây dựng dữ liệu Chuyên đề 15 (Giới hạn của dãy số - Toán 11) theo cấu trúc 4 tầng:
Dạng (15.1..15.7) -> Chùm câu hỏi -> Question Family -> Master / Biến thể.
Xuất file nén Compact + Hydrate: js/nhch11-cd15-data.js
"""

import io
import json
import os
import re
import zipfile
from PIL import Image
from scripts.latex_polish import polish_latex

RAW_JSON = r'C:\Users\Duong\.gemini\antigravity\brain\a8345e95-c8a1-427f-abc6-56b69e411b4f\scratch\cd15_docx_raw.json'
TTT_DOCX = r'c:\Users\Duong\OneDrive\chuyên đề\Lớp 11\TOÁN TỪ TÂM LỚP 11\CHƯƠNG 3-GIỚI HẠN_HÀM SỐ LIÊN TỤC\C3-B1-GIỚI HẠN DÃY SỐ-P2.docx'
NBV_DOCX = r'c:\Users\Duong\OneDrive\chuyên đề\Lớp 11\Tài liệu tự học lớp 11 môn Toán năm 2022 - NBV (Bản word)\ĐS -Chương 4. Giới hạn\Bài 1. Giới hạn dãy số - đáp án p2.docx'
OUT_JS = 'js/nhch11-cd15-data.js'
IMG_DIR = 'assets/images/nhch11'

M_META = {
    11511: {'lesson_id': 1151, 'topic_id': 111501, 'topic_code': '15.1'},
    11512: {'lesson_id': 1151, 'topic_id': 111502, 'topic_code': '15.2'},
    11513: {'lesson_id': 1151, 'topic_id': 111503, 'topic_code': '15.3'},
    11514: {'lesson_id': 1151, 'topic_id': 111504, 'topic_code': '15.4'},
    11515: {'lesson_id': 1151, 'topic_id': 111505, 'topic_code': '15.5'},
    11516: {'lesson_id': 1151, 'topic_id': 111506, 'topic_code': '15.6'},
    11517: {'lesson_id': 1151, 'topic_id': 111507, 'topic_code': '15.7'},
}

CLUSTERS = {
    '15_1_theory': ('Lý thuyết & quy tắc giới hạn dãy số', 'Nhận biết giới hạn đặc biệt và quy tắc tổng, hiệu, tích, thương của dãy số.'),
    '15_1_zero': ('Nhận diện dãy số có giới hạn 0 hoặc khác 0', 'Kiểm tra điều kiện q^n -> 0 (|q|<1) hoặc bậc tử < bậc mẫu.'),
    '15_1_ops': ('Tính giới hạn bằng quy tắc cơ bản', 'Áp dụng trực tiếp giới hạn cho trước để tính giới hạn biểu thức.'),

    '15_2_rat_lt': ('Phân thức hữu tỉ bậc tử < bậc mẫu', 'Chia cả tử và mẫu cho lũy thừa bậc cao nhất của n, giới hạn bằng 0.'),
    '15_2_rat_eq': ('Phân thức hữu tỉ bậc tử = bậc mẫu', 'Lấy tỉ số hệ số bậc cao nhất của tử và mẫu.'),
    '15_2_exp_ratio': ('Phân thức chứa lũy thừa a^n', 'Chia cả tử và mẫu cho lũy thừa có cơ số lớn nhất.'),
    '15_2_exp_inf': ('Giới hạn lũy thừa đơn & hiệu hai lũy thừa', 'Đưa cơ số lớn nhất ra ngoài làm nhân tử chung.'),

    '15_3_inf_poly': ('Giới hạn vô cực của đa thức & phân thức', 'Bậc tử > bậc mẫu hoặc đa thức khi n -> +oo.'),
    '15_3_sqrt_ratio': ('Phân thức chứa căn thức dạng oo/oo', 'Đưa n bậc cao nhất ra ngoài căn rồi rút gọn.'),
    '15_3_conj2': ('Nhân liên hợp căn bậc 2 dạng oo - oo', 'Nhân biểu thức liên hợp A - B = (A^2 - B^2)/(A + B).'),
    '15_3_tln_step': ('Biến đổi khử vô định (Trả lời ngắn)', 'Tìm hệ số trung gian sau khi chia bậc cao nhất hoặc nhân liên hợp.'),

    '15_4_csn_sum': ('Tổng cấp số nhân lùi vô hạn', 'Áp dụng công thức S = u_1 / (1 - q) với |q| < 1.'),
    '15_4_decimal': ('Đổi số thập phân vô hạn tuần hoàn ra phân số', 'Tách phần thập phân tuần hoàn thành cấp số nhân lùi vô hạn.'),

    '15_5_polygon': ('Dãy hình vuông, tam giác lồng nhau vô hạn', 'Thiết lập công bội diện tích hoặc chu vi theo tỷ lệ đồng dạng.'),
    '15_5_polyline_circle': ('Đường gấp khúc, hình tròn & tô màu vô hạn', 'Tính tổng độ dài hoặc diện tích hình học lặp vô hạn.'),

    '15_6_bounce_stack': ('Quả bóng nảy & mô hình xếp chồng vô hạn', 'Tổng quãng đường nảy 2 chiều hoặc tổng kích thước khối xếp chồng.'),
    '15_6_saturation': ('Nồng độ thuốc, tái chế & tăng trưởng bão hòa', 'Mô hình thực tế tiến tới trạng thái bão hòa khi n -> +oo.'),

    '15_7_param': ('Giới hạn dãy số chứa tham số & Đúng/Sai', 'Tìm tham số thỏa mãn giới hạn cho trước hoặc xét 4 mệnh đề.'),
    '15_7_cbrt_mix': ('Liên hợp căn bậc 3 & ghép căn bậc 2 - bậc 3', 'Thêm bớt hạng tử bậc nhất hoặc nhân liên hợp bậc 3.'),
    '15_7_sum_squeeze': ('Tổng sai phân, tích rút gọn & định lý kẹp', 'Rút gọn tổng dạng 1/(k(k+1)) hoặc đánh giá kẹp.'),
    '15_7_recurrence': ('Dãy truy hồi & bài toán nâng cao tổng hợp', 'Tìm công thức tổng quát hoặc giới hạn dãy truy hồi.'),
}


def extract_webp(docx_path: str, media_rel: str, out_name: str) -> str:
    os.makedirs(IMG_DIR, exist_ok=True)
    out_path = os.path.join(IMG_DIR, out_name)
    zip_entry = 'word/' + media_rel if not media_rel.startswith('word/') else media_rel
    with zipfile.ZipFile(docx_path, 'r') as z:
        if zip_entry in z.namelist():
            im = Image.open(io.BytesIO(z.read(zip_entry)))
            im.save(out_path, 'WEBP', quality=88)
            return f'{IMG_DIR}/{out_name}'
    return ''


def is_latex_balanced(s: str) -> bool:
    if s.count('$') % 2 != 0:
        return False
    if '_{}' in s or '^{}' in s or r'\frac{}{}' in s:
        return False
    return True


def clean_text(s: str) -> str:
    s = re.sub(r'\[IMG:[^\]]+\]\s*', '', s).strip()
    s = re.sub(r'^\.\s*', '', s)
    s = s.replace(r'\begin{align}', r'\begin{aligned}').replace(r'\end{align}', r'\end{aligned}')
    s = s.replace(r'\dfrac', r'\frac')
    s = re.sub(r'(\\frac\{[^}]+\}\{[a-zA-Z]\}\s*)\(\s*([a-zA-Z])\s*=\s*0\s*\)', r'\1(\2\\ne 0)', s)
    s = polish_latex(s)
    s = re.sub(r'\s{2,}', ' ', s)
    return s


def fmt_explanation(exp: str) -> str:
    exp = clean_text(exp)
    lines = [ln.strip() for ln in exp.split('\n') if ln.strip()]
    if not lines:
        return ''
    return '<p><strong>Lời giải:</strong></p>' + ''.join(f'<p>{ln}</p>' for ln in lines)


def norm_key(s: str) -> str:
    return re.sub(r'[^a-z0-9]', '', s.lower())


def classify_question(q_text: str, section: str, exp: str):
    """Trả về (material_id, cluster_key, difficulty, family_key_base, family_title)."""
    low = q_text.lower()

    # 1. Bài toán thực tế (15.6)
    if any(k in low for k in ['quả bóng', 'tháp nghiêng', 'khối cầu', 'ông an', 'lương khởi điểm', 'bóng chuyền']):
        if 'ông an' in low or 'lương' in low:
            return 11516, '15_6_saturation', 'VD', None, ''
        return 11516, '15_6_bounce_stack', 'VD', None, ''

    # 2. Hình học vô hạn (15.5)
    if any(k in low for k in ['hình vuông', 'tam giác trung bình', 'đường gấp khúc', 'nửa đường tròn']):
        return 11515, '15_5_polygon', 'VD', None, ''

    # 3. Đúng/Sai (chủ yếu 15.7 hoặc 15.6)
    if section == 'DS':
        return 11517, '15_7_param', 'VDC', None, ''

    # 4. Tổng sai phân / tích rút gọn / truy hồi / kẹp / căn bậc 3 (15.7)
    if 'sqrt[3]' in low or 'cặp số nguyên' in low or 'u_{n+1}' in low or 'u_{n-1}' in low or 'f(n)=' in low or 'c_{' in low:
        if 'sqrt[3]' in low:
            return 11517, '15_7_cbrt_mix', 'VDC', 'fam_15_7_cbrt' if section == 'TN' else None, 'Liên hợp căn bậc 3 & ghép căn'
        if 'u_{n' in low:
            return 11517, '15_7_recurrence', 'VDC', None, ''
        return 11517, '15_7_sum_squeeze', 'VDC', None, ''

    if any(k in low for k in ['1.2', '1.3', '1+2+', '1^{2}+2^{2}', '1+3+5+', '10.15.20', '4.16', '|u_{n}-']):
        return 11517, '15_7_sum_squeeze', 'VDC', None, ''

    if 'tham số' in low or ('a' in low and ('=' in low) and ('a^{2}' in low or 'a-a' in low or 'nguyên' in low)):
        return 11517, '15_7_param', 'VDC', None, ''

    # 5. Cấp số nhân lùi vô hạn & số thập phân (15.4)
    if 'thập phân vô hạn tuần hoàn' in low:
        return 11514, '15_4_decimal', 'TH', 'fam_15_4_dec' if section == 'TN' else None, 'Đổi số thập phân vô hạn tuần hoàn'
    if 'cấp số nhân lùi vô hạn' in low or 'tổng vô hạn' in low or ('tổng' in low and ('\\frac{1}{2}' in low or '\\frac{1}{3}' in low or '3^{n}' in low or '2^{n}' in low)):
        return 11514, '15_4_csn_sum', 'TH', 'fam_15_4_csn' if section == 'TN' else None, 'Tính tổng cấp số nhân lùi vô hạn'

    # 6. Lý thuyết & quy tắc cơ bản (15.1)
    if any(k in low for k in ['mệnh đề nào', 'phát biểu nào', 'khẳng định nào', 'có bao nhiêu khẳng định']):
        return 11511, '15_1_theory', 'NB', None, ''
    if 'có giới hạn bằng $0$' in low or 'có giới hạn khác $0$' in low or 'giới hạn bằng $0$' in low:
        return 11511, '15_1_zero', 'NB', None, ''
    if 'cho hai dãy số' in low or 'cấp số cộng' in low:
        return 11511, '15_1_ops', 'NB', None, ''

    # 7. Căn thức & vô cực (15.3)
    if section == 'TLN' and ('=\\lim' in low or 'a;b' in low or 'a;b;c' in low):
        return 11513, '15_3_tln_step', 'TH', None, ''
    if '\\sqrt' in low:
        if '-' in low and '\\frac' not in low:
            return 11513, '15_3_conj2', 'TH', 'fam_15_3_conj2' if section == 'TN' else None, 'Nhân liên hợp căn bậc 2 dạng oo - oo'
        return 11513, '15_3_sqrt_ratio', 'TH', 'fam_15_3_sqrt_ratio' if section == 'TN' else None, 'Phân thức chứa căn thức dạng oo/oo'

    # 8. Lũy thừa a^n (15.2)
    if '^{n' in low:
        if '\\frac' in low:
            return 11512, '15_2_exp_ratio', 'TH', 'fam_15_2_exp_ratio' if section == 'TN' else None, 'Giới hạn phân thức lũy thừa a^n'
        return 11512, '15_2_exp_inf', 'TH', None, ''

    # 9. Phân thức đa thức (15.2 & 15.3)
    if 'n^{3}-2n' in low or '-2n^{2019}' in low or '(2-3n)^{4}' in low or '-2+3n-2n^{3}' in low:
        return 11513, '15_3_inf_poly', 'TH', None, ''
    if '\\frac' in low:
        if any(p in low for p in ['n^{2}', 'n^{3}', 'n^{4}', 'n^{5}', 'n^{6}']):
            # Kiểm tra nhanh bậc tử < bậc mẫu hay =
            if any(x in low for x in ['\\frac{1}{', 'n^{3}+3}', 'n^{6}+5n^{5}', '2n^{2}+3n+1}', '2018}{n}']):
                return 11512, '15_2_rat_lt', 'TH', 'fam_15_2_rat_lt' if section == 'TN' else None, 'Phân thức bậc tử < bậc mẫu'
            return 11512, '15_2_rat_eq', 'TH', 'fam_15_2_rat_eq_hi' if section == 'TN' else None, 'Phân thức bậc tử = bậc mẫu (bậc >= 2)'
        return 11512, '15_2_rat_eq', 'TH', 'fam_15_2_rat_eq_1' if section == 'TN' else None, 'Phân thức bậc nhất trên bậc nhất'

    return 11511, '15_1_theory', 'NB', None, ''


def tens_supplements(pisa_webp: str):
    """Các câu VD/VDC đặc sắc từ TENS TE1 & EE1 + TikZ vector sắc nét."""
    tikz_sq_nested = (
        "\\begin{tikzpicture}[scale=1.1]\n"
        "\\draw[thick] (0,0) rectangle (3,3);\n"
        "\\draw[thick, blue!70!black] (1.5,0) -- (3,1.5) -- (1.5,3) -- (0,1.5) -- cycle;\n"
        "\\draw[thick, red!70!black] (0.75,0.75) rectangle (2.25,2.25);\n"
        "\\node[below left] at (0,0) {$A$};\\node[below right] at (3,0) {$B$};\n"
        "\\node[above right] at (3,3) {$C$};\\node[above left] at (0,3) {$D$};\n"
        "\\end{tikzpicture}"
    )
    tikz_zigzag = (
        "\\begin{tikzpicture}[scale=1.0]\n"
        "\\coordinate (A) at (0,0);\\coordinate (C) at (4,0);\\coordinate (B) at (0,2.31);\n"
        "\\draw[thick] (A) -- (B) -- (C) -- cycle;\n"
        "\\draw[thick, blue!75!black] (A) -- (1.0,1.73) -- (1.0,0) -- (1.75,1.3) -- (1.75,0);\n"
        "\\node[below left] at (A) {$A$};\\node[above left] at (B) {$B$};\\node[below right] at (C) {$C$};\n"
        "\\node[above] at (0.3,1.8) {$30^\\circ$};\n"
        "\\end{tikzpicture}"
    )
    tikz_tri_mid = (
        "\\begin{tikzpicture}[scale=1.0]\n"
        "\\coordinate (A) at (0,0);\\coordinate (B) at (3.6,0);\\coordinate (C) at (1.3,2.8);\n"
        "\\draw[thick] (A) -- (B) -- (C) -- cycle;\n"
        "\\draw[thick, blue!70!black] (1.8,0) -- (2.45,1.4) -- (0.65,1.4) -- cycle;\n"
        "\\draw[thick, red!70!black] (1.55,1.4) -- (1.225,0.7) -- (2.125,0.7) -- cycle;\n"
        "\\node[below left] at (A) {$A$};\\node[below right] at (B) {$B$};\\node[above] at (C) {$C$};\n"
        "\\end{tikzpicture}"
    )
    tikz_pisa = (
        "\\begin{tikzpicture}[scale=0.9]\n"
        "\\draw[thick] (-0.5,0) -- (4.5,0);\n"
        "\\draw[thick, fill=gray!20] (0,0) -- (0.5,3.2) -- (1.0,3.2) -- (0.5,0) -- cycle;\n"
        "\\draw[dashed, blue!75!black] (1.3,3.2) -- (1.3,0);\n"
        "\\draw[thick, red!70!black] (1.3,0) .. controls (1.6,1.1) and (1.9,1.1) .. (2.2,0);\n"
        "\\draw[thick, red!70!black] (2.2,0) .. controls (2.35,0.4) and (2.5,0.4) .. (2.65,0);\n"
        "\\fill[red!70!black] (1.3,3.2) circle (2pt);\n"
        "\\node[right] at (1.35,2.0) {$h=55{,}8\\text{ m}$};\n"
        "\\end{tikzpicture}"
    )
    return [
        {
            'm': 11515, 'cl': '15_5_polyline_circle', 't': 'multiple_choice', 'd': 'VD',
            'q': 'Cho tam giác $ABC$ vuông tại $A$, $\\widehat{B}=30^\\circ$, $AB=a$. Từ $A$ kẻ $AA_1 \\perp BC$, từ $A_1$ kẻ $A_1A_2 \\perp AB$, từ $A_2$ kẻ $A_2A_3 \\perp BC$, cứ tiếp tục vô hạn. Tổng độ dài đường gấp khúc $AA_1A_2A_3\\dots$ bằng:',
            'o': ['A. $a\\sqrt{3}$', 'B. $2a$', 'C. $a(2+\\sqrt{3})$', 'D. $\\frac{a\\sqrt{3}}{2}$'],
            'a': 'C',
            'e': '<p><strong>Lời giải:</strong></p><p>Ta có $AA_1 = AB\\sin 30^\\circ = \\frac{a}{2}$, $\\widehat{BAA_1}=60^\\circ$ nên $A_1A_2 = AA_1\\cos 30^\\circ = AA_1\\frac{\\sqrt{3}}{2}$, tương tự $A_2A_3 = A_1A_2\\frac{\\sqrt{3}}{2}$.</p><p>Tổng độ dài là $S = \\frac{a/2}{1 - \\sqrt{3}/2} = \\frac{a}{2 - \\sqrt{3}} = a(2+\\sqrt{3})$. Chọn C.</p>',
            'tikz': tikz_zigzag,
        },
        {
            'm': 11515, 'cl': '15_5_polygon', 't': 'multiple_choice', 'd': 'VD',
            'q': 'Cho hình vuông $C_1$ có cạnh bằng $a$. Chia mỗi cạnh của $C_1$ thành ba phần bằng nhau và nối các điểm chia thích hợp để tạo thành hình vuông $C_2$ nằm trong $C_1$ (xoay góc). Tiếp tục quá trình này vô hạn, tổng diện tích các hình vuông $C_1, C_2, C_3, \\dots$ là $\\frac{9a^2}{4}$. Công bội của cấp số nhân diện tích là:',
            'o': ['A. $\\frac{5}{9}$', 'B. $\\frac{4}{9}$', 'C. $\\frac{1}{3}$', 'D. $\\frac{2}{3}$'],
            'a': 'A',
            'e': '<p><strong>Lời giải:</strong></p><p>Cạnh hình vuông $C_2$ là $\\sqrt{(\\frac{a}{3})^2 + (\\frac{2a}{3})^2} = \\frac{\\sqrt{5}}{3}a$, nên $S_2 = \\frac{5}{9}S_1$.</p><p>Tổng $S = \\frac{a^2}{1 - 5/9} = \\frac{9a^2}{4}$. Chọn A.</p>',
            'tikz': tikz_sq_nested,
        },
        {
            'm': 11515, 'cl': '15_5_polygon', 't': 'multiple_choice', 'd': 'VD',
            'q': 'Cho tam giác $ABC$ có diện tích $S$. Gọi $A_1B_1C_1$ là tam giác trung bình của $\\triangle ABC$, $A_2B_2C_2$ là tam giác trung bình của $\\triangle A_1B_1C_1$, cứ tiếp tục vô hạn. Tổng diện tích $S + S_1 + S_2 + \\dots$ bằng:',
            'o': ['A. $\\frac{4}{3}S$', 'B. $2S$', 'C. $\\frac{3}{2}S$', 'D. $\\frac{5}{4}S$'],
            'a': 'A',
            'e': '<p><strong>Lời giải:</strong></p><p>Tam giác trung bình đồng dạng tỉ số $\\frac{1}{2}$ nên diện tích giảm $\\frac{1}{4}$ lần.</p><p>Tổng $T = \\frac{S}{1 - 1/4} = \\frac{4}{3}S$. Chọn A.</p>',
            'tikz': tikz_tri_mid,
        },
        {
            'm': 11516, 'cl': '15_6_saturation', 't': 'short_answer', 'd': 'VD',
            'q': 'Một bệnh nhân mỗi ngày uống một viên thuốc chứa $150\\text{ mg}$ hoạt chất. Sau mỗi ngày, cơ thể đào thải $95\\%$ lượng thuốc (còn tồn dư $5\\%$). Nếu uống thuốc đều đặn trong thời gian rất dài, lượng hoạt chất tối đa trong cơ thể ngay sau khi uống đạt bao nhiêu $\\text{mg}$? (Làm tròn đến hàng phần mười).',
            'o': [],
            'a': '157,9',
            'e': '<p><strong>Lời giải:</strong></p><p>Lượng thuốc sau $n$ ngày là $u_n = 150(1 + 0{,}05 + 0{,}05^2 + \\dots + 0{,}05^{n-1})$.</p><p>Khi $n \\to +\\infty$, $\\lim u_n = \\frac{150}{1 - 0{,}05} = \\frac{150}{0{,}95} \\approx 157{,}9\\text{ mg}$.</p>',
        },
        {
            'm': 11516, 'cl': '15_6_saturation', 't': 'short_answer', 'd': 'VD',
            'q': 'Một nhà máy có bể chứa ban đầu $100\\text{ m}^3$ nước sạch. Sau mỗi chu kỳ sản xuất, $80\\%$ lượng nước được lọc tái sử dụng cho chu kỳ tiếp theo. Tổng lượng nước mà nhà máy sử dụng được qua vô số chu kỳ là bao nhiêu $\\text{m}^3$?',
            'o': [],
            'a': '500',
            'e': '<p><strong>Lời giải:</strong></p><p>Tổng lượng nước sử dụng lập thành cấp số nhân lùi vô hạn với $u_1 = 100$, $q = 0{,}8$.</p><p>$S = \\frac{100}{1 - 0{,}8} = 500\\text{ m}^3$.</p>',
        },
    ]


def main():
    with open(RAW_JSON, encoding='utf-8') as f:
        raw_qs = json.load(f)['questions']

    # Trích xuất ảnh thật sang WebP
    sq_webp = extract_webp(TTT_DOCX, 'media/image826.png', 'ref-15-sq-nested.webp')
    lattice_webp = extract_webp(TTT_DOCX, 'media/image538.jpeg', 'ref-15-lattice.webp')
    pisa_webp = extract_webp(NBV_DOCX, 'media/image1037.jpeg', 'ref-15-pisa.webp')

    seen_norms = set()
    kept = []
    skipped = 0

    # Ưu tiên TTT_B1_P2 trước rồi mới tới NBV_B1_P2
    ordered = [q for q in raw_qs if q['source'] == 'TTT_B1_P2'] + [q for q in raw_qs if q['source'] == 'NBV_B1_P2']

    for q in ordered:
        qt = clean_text(q['question_text'])
        nk = norm_key(qt)
        if len(nk) < 8 or nk in seen_norms:
            skipped += 1
            continue
        # Lọc câu lạc sang CĐ 16 (x -> +-oo)
        if 'x\\to' in qt or 'x \\to' in qt:
            skipped += 1
            continue
        # Kiểm tra đáp án & phương án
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
        elif sec == 'DS':
            opts_raw = [re.sub(r'^\(?[a-d]\)\s*', '', clean_text(o)) for o in q.get('options', [])]
            ds_ans = q.get('ds_answers')
            if len(opts_raw) != 4 or not ds_ans or len(ds_ans) != 4:
                skipped += 1
                continue
            opts = [{'text': f'{chr(97+i)}) {opts_raw[i]}', 'is_correct': bool(ds_ans[i])} for i in range(4)]
        else:  # TLN
            opts = []
            if not ans:
                skipped += 1
                continue

        exp = fmt_explanation(q.get('explanation', ''))
        if r'\lim \frac{2n^{2}-3}{n^{6}+5n^{5}}' in qt:
            ans = 'B'
            exp = exp.replace('Chọn D', 'Chọn B')
        all_txt = qt + ' ' + exp + ' ' + ' '.join(o['text'] if isinstance(o, dict) else o for o in opts)
        if not is_latex_balanced(all_txt):
            skipped += 1
            continue

        seen_norms.add(nk)
        m_id, cl_key, diff, fam_key, fam_title = classify_question(qt, sec, exp)
        item = {
            'm': m_id,
            'cl': cl_key,
            'fk': fam_key,
            'ft': fam_title,
            't': 'multiple_choice' if sec == 'TN' else ('true_false' if sec == 'DS' else 'short_answer'),
            'd': diff,
            'q': qt,
            'o': opts,
            'a': ans,
            'e': exp,
        }
        if q['source'] == 'TTT_B1_P2' and q['num'] == 72 and sq_webp:
            item['img'] = sq_webp
            item['tikz'] = (
                "\\begin{tikzpicture}[scale=1.1]\n"
                "\\draw[thick] (0,0) rectangle (3,3);\n"
                "\\draw[thick, blue!70!black] (1.5,0) -- (3,1.5) -- (1.5,3) -- (0,1.5) -- cycle;\n"
                "\\draw[thick, red!70!black] (0.75,0.75) rectangle (2.25,2.25);\n"
                "\\node[below left] at (0,0) {$A$};\\node[below right] at (3,0) {$B$};\n"
                "\\node[above right] at (3,3) {$C$};\\node[above left] at (0,3) {$D$};\n"
                "\\end{tikzpicture}"
            )
        elif q['source'] == 'NBV_B1_P2' and q['num'] == 124 and pisa_webp:
            item['img'] = pisa_webp
            item['tikz'] = (
                "\\begin{tikzpicture}[scale=0.9]\n"
                "\\draw[thick] (-0.5,0) -- (4.5,0);\n"
                "\\draw[thick, fill=gray!20] (0,0) -- (0.5,3.2) -- (1.0,3.2) -- (0.5,0) -- cycle;\n"
                "\\draw[dashed, blue!75!black] (1.3,3.2) -- (1.3,0);\n"
                "\\draw[thick, red!70!black] (1.3,0) .. controls (1.6,1.1) and (1.9,1.1) .. (2.2,0);\n"
                "\\draw[thick, red!70!black] (2.2,0) .. controls (2.35,0.4) and (2.5,0.4) .. (2.65,0);\n"
                "\\fill[red!70!black] (1.3,3.2) circle (2pt);\n"
                "\\node[right] at (1.35,2.0) {$h=55{,}8\\text{ m}$};\n"
                "\\end{tikzpicture}"
            )
        elif q['source'] == 'TTT_B1_P2' and q['num'] == 54 and lattice_webp:
            item['img'] = lattice_webp
        kept.append(item)

    # Thêm các câu TENS VD/VDC bổ sung
    for sup in tens_supplements(pisa_webp):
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
        if sup.get('img'):
            sup_item['img'] = sup['img']
        kept.append(sup_item)

    # Gom Family & cấp ID chuẩn
    FAMILIES = {}
    grouped = {}  # (m, fk) -> list of items
    standalone = []
    for it in kept:
        if it['fk']:
            grouped.setdefault((it['m'], it['fk']), []).append(it)
        else:
            standalone.append(it)

    # Đánh ID theo từng material_id
    mat_seq = {m: 0 for m in M_META}
    RAW = []

    def normalize_ans(it):
        t = it['t']
        a = it['a']
        if t == 'multiple_choice':
            if isinstance(a, int):
                return a
            return {'A': 0, 'B': 1, 'C': 2, 'D': 3}[str(a).strip().upper()]
        if t == 'true_false':
            return [1 if o.get('is_correct') else 0 for o in it['o']]
        return str(a).strip()

    def add_master(it, fam_id_key, v_count):
        m = it['m']
        mat_seq[m] += 1
        mid = m * 100 + mat_seq[m]
        rec = {
            'id': mid, 'm': m, 'cl': it['cl'], 'fm': fam_id_key,
            't': it['t'], 'd': it['d'], 'q': it['q'], 'o': it['o'], 'a': normalize_ans(it), 'e': it['e'],
            'vc': v_count, 'is_m': True, 'fid': mid
        }
        if it.get('tikz'):
            rec['tikz'] = it['tikz']
        if it.get('img'):
            rec['img'] = it['img']
        RAW.append(rec)
        return mid

    for (m, fk), items in grouped.items():
        FAMILIES[fk] = (items[0]['ft'], f"Bộ câu hỏi chuẩn thay số: {items[0]['ft']}.")
        master_id = add_master(items[0], fk, len(items) - 1)
        for v_idx, var_it in enumerate(items[1:], 1):
            rec = {
                'id': master_id * 100 + v_idx, 'm': m, 'cl': var_it['cl'], 'fm': fk,
                't': var_it['t'], 'd': var_it['d'], 'q': var_it['q'], 'o': var_it['o'], 'a': normalize_ans(var_it), 'e': var_it['e'],
                'vc': 0, 'is_m': False, 'fid': master_id
            }
            RAW.append(rec)

    for it in standalone:
        add_master(it, '', 0)

    # Ghi file js/nhch11-cd15-data.js theo chuẩn Compact + Hydrate
    js_content = (
        "// Auto-generated by scripts/build_cd15_data.py — Toán 11 CĐ 15 (Giới hạn dãy số)\n"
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
        "            topic_id: meta.topic_id, topic_code: meta.topic_code, chuyen_de_id: 1115,\n"
        "            question_type: r.t, difficulty: r.d, question_text: r.q, options: r.o,\n"
        "            correct_option: r.a, explanation: r.e, skill_tag: 'Dạng ' + meta.topic_code, ...(r.so === false ? { shuffle_options: false } : {}),\n"
        "            cluster_key: r.cl, cluster_title: cl[0], cluster_description: cl[1],\n"
        "            family_key: r.fm || (meta.topic_code + '|Q' + r.id), family_title: fm[0], family_description: fm[1]\n"
        "        };\n"
        "        if (r.tikz) { obj.tikz_code = r.tikz; obj.preferred_diagram_view = 'tikz'; }\n"
        "        if (r.img) { obj.fallback_image_url = r.img; }\n"
        "        if (r.is_m) {\n"
        "            MODULES[r.m].masters.push(obj);\n"
        "        } else {\n"
        "            if (!MODULES[r.m].variants[r.fid]) MODULES[r.m].variants[r.fid] = [];\n"
        "            MODULES[r.m].variants[r.fid].push(obj);\n"
        "        }\n"
        "    });\n"
        "    global.NHCH11_CD15_MODULES = MODULES;\n"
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
