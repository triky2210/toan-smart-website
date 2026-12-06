# -*- coding: utf-8 -*-
r"""
Bộ chuẩn hóa LaTeX chuẩn SGK Việt Nam cho NHCH Toán 11:
1. Sửa ngoặc vuông "hoặc" lỗi [ ... \\ ... \right. -> \left[\begin{aligned} ... \end{aligned}\right.
2. Chuẩn hóa \begin{cases}...\end{cases} (bỏ \begin{matrix} thừa, tách chữ khi/neu).
3. Hàm lượng giác & logarit đứng chuẩn: sinx -> \sin x, cos3x -> \cos 3x, lnx -> \ln x.
4. Phân số cấp 1 -> \dfrac, phân số lồng bên trong -> giữ \frac.
5. Giới hạn \lim\limits_ tường minh.
6. Số thập phân kiểu Việt Nam: 3,15 -> 3{,}15.
7. Dấu nhân chấm trần -> \cdot: 3.2^{n}, 1.2, (2n-1).(2n+1).
8. Ngoặc tự co giãn \left( ... \right) quanh \dfrac.
"""

import re


def _find_brace_group(s: str, start_idx: int):
    if start_idx >= len(s) or s[start_idx] != '{':
        return None, start_idx
    depth = 0
    for i in range(start_idx, len(s)):
        if s[i] == '{' and (i == 0 or s[i - 1] != '\\'):
            depth += 1
        elif s[i] == '}' and (i == 0 or s[i - 1] != '\\'):
            depth -= 1
            if depth == 0:
                return s[start_idx + 1:i], i + 1
    return None, start_idx


def _upgrade_frac_depth(s: str, depth: int = 0) -> str:
    out = []
    i = 0
    n = len(s)
    while i < n:
        if s.startswith(r'\dfrac{', i) or s.startswith(r'\frac{', i):
            cmd_len = 6 if s.startswith(r'\dfrac{', i) else 5
            p = i + cmd_len
            num, p1 = _find_brace_group(s, p)
            if num is not None:
                while p1 < n and s[p1] == ' ':
                    p1 += 1
                den, p2 = _find_brace_group(s, p1)
                if den is not None:
                    cmd = r'\dfrac' if depth == 0 else r'\frac'
                    out.append(f'{cmd}{{{_upgrade_frac_depth(num, depth + 1)}}}{{{_upgrade_frac_depth(den, depth + 1)}}}')
                    i = p2
                    continue
        out.append(s[i])
        i += 1
    return ''.join(out)


def _auto_left_right_dfrac(s: str) -> str:
    """Bọc \left( ... \right) hoặc \left[ ... \right] quanh cặp ngoặc chứa \dfrac."""
    out = []
    i = 0
    n = len(s)
    stack = []  # list of (open_char, out_idx, is_plain_paren_or_bracket)
    while i < n:
        ch = s[i]
        if ch in ('(', '['):
            prev = s[max(0, i - 6):i]
            has_left = prev.endswith(r'\left')
            is_sqrt_opt = (ch == '[' and s[max(0, i - 5):i] == r'\sqrt')
            stack.append((ch, len(out), not has_left and not is_sqrt_opt))
            out.append(ch)
        elif ch in (')', ']'):
            expected = '(' if ch == ')' else '['
            if stack and stack[-1][0] == expected:
                _, open_idx, can_wrap = stack.pop()
                if can_wrap:
                    inner = ''.join(out[open_idx + 1:])
                    if r'\dfrac{' in inner:
                        out[open_idx] = r'\left' + expected
                        out.append(r'\right' + ch)
                        i += 1
                        continue
            out.append(ch)
        else:
            out.append(ch)
        i += 1
    res = ''.join(out)
    if len(re.findall(r'\\left\b', res)) != len(re.findall(r'\\right\b', res)):
        return s
    return res


def _polish_cases_block(m):
    inner = m.group(1)
    inner = inner.replace(r'\begin{matrix}', '').replace(r'\end{matrix}', '')
    lines = inner.split(r'\\')
    new_lines = []
    for ln in lines:
        ln = re.sub(r',\s*(?=(?:khi|neu)\b)', ' ', ln)
        if '&' in ln:
            ln = re.sub(r'(?<!\\text\{)(?<![a-zA-Z\\])(?:khi|neu)\s*', r'\\text{khi } ', ln)
        else:
            ln = re.sub(r'(?<!\\text\{)(?<![a-zA-Z\\])(?:khi|neu)\s*', r' & \\text{khi } ', ln)
        new_lines.append(ln.strip())
    return r'\begin{cases} ' + r' \\ '.join(new_lines) + r' \end{cases}'


def _polish_math_block(mb: str) -> str:
    # Bảo vệ \text{...}
    text_holders = []
    def _save_text(m):
        text_holders.append(m.group(0))
        return f'__TEXT_HOLDER_{len(text_holders) - 1}__'

    s = re.sub(r'\\text\{[^{}]*\}', _save_text, mb)

    # 3. Hàm lượng giác & logarit đứng chuẩn
    def _fix_trig(m):
        fn = m.group(1)
        nxt = m.group(2)
        if nxt in ('(', '^', '_', ''):
            return f'\\{fn}{nxt}'
        return f'\\{fn} {nxt}'

    s = re.sub(r'(?<![\\a-zA-Z])(sin|cos|tan|cot|log|ln)([a-zA-Z0-9(\\_^])', _fix_trig, s)

    # 4. Phân số cấp 1 -> \dfrac, phân số lồng -> \frac
    s = _upgrade_frac_depth(s, 0)

    # 5. Giới hạn \lim\limits_
    s = re.sub(r'\\lim(?!\\limits)\s*_', r'\\lim\\limits_', s)

    # 6. Số thập phân kiểu Việt Nam: 3,15 -> 3{,}15
    s = re.sub(r'(\d),(\d)', r'\1{,}\2', s)

    # 7. Dấu nhân chấm trần -> \cdot
    s = re.sub(r'(\d)\.(?=\d+(?:\^|\()|\(|\\[a-zA-Z])', r'\1\\cdot ', s)
    s = re.sub(r'\)\.\(', r')\\cdot (', s)
    # Tích mẫu sai phân dạng 1.2, 2.3, 10.15.20 (tránh ... và cuối câu)
    s = re.sub(r'(?<!\.)(\d)\.(\d+)(?=\s*(?:\)|\}|\+|\\cdot|$))', r'\1\\cdot \2', s)
    s = re.sub(r'(?<!\.)(\d)\.(\d+)(?=\\cdot )', r'\1\\cdot \2', s)

    # 8. Ngoặc tự co giãn \left( ... \right) quanh \dfrac
    s = _auto_left_right_dfrac(s)

    # Khôi phục \text{...}
    for idx, val in enumerate(text_holders):
        s = s.replace(f'__TEXT_HOLDER_{idx}__', val)
    return s


def polish_latex(s: str) -> str:
    # 0. Sửa lỗi \setminus bị giải mã thành \\ trước \left\{ hoặc \{
    s = re.sub(
        r'\\{2,}left\\\{(.*?)\\right\\\}',
        lambda m: r'\setminus\{' + m.group(1).strip() + r'\}',
        s,
    )
    # 1. Sửa ngoặc vuông "hoặc" lỗi [ ... \\ ... \right.
    s = re.sub(
        r'\[([^\[\]$]*\\\\[^\[\]$]*)\\right\.',
        lambda m: r'\left[\begin{aligned} ' + m.group(1).strip() + r' \end{aligned}\right.',
        s,
    )
    # 2. Chuẩn hóa \begin{cases}...\end{cases}
    s = re.sub(r'\\begin\{cases\}(.*?)\\end\{cases\}', _polish_cases_block, s, flags=re.DOTALL)
    # 3..8. Chuẩn hóa bên trong từng khối $...$
    s = re.sub(r'\$([^$]+)\$', lambda m: f'${_polish_math_block(m.group(1))}$', s)
    return s


_RE_MC_HEAD_PREFIX = re.compile(
    r'^(?:<p>\s*<strong>\s*Lời giải(?:\s+chi tiết)?:?\s*</strong>\s*</p>\s*)?'
    r'(?:<p>\s*(?:<strong>)?\s*(?:Chọn|Đáp án(?:\s+đúng)?(?:\s+là)?)\s*:?\s*[A-D]\.?\s*(?:</strong>)?\s*</p>\s*'
    r'|(?:Chọn|Đáp án(?:\s+đúng)?(?:\s+là)?)\s*:?\s*[A-D]\.?\s*(?:\n|<br\s*/?>)+)',
    re.IGNORECASE,
)

_RE_MC_TAIL_P = re.compile(
    r'<p>\s*(?:Vậy\s+|Suy ra\s+|Do đó\s+|Từ đó\s+)?(?:ta\s+)?'
    r'(?:chọn|đáp án(?:\s+đúng)?\s+là)\s+(?:đáp án\s+|phương án\s+)?'
    r'(?:<strong>)?[A-D](?:</strong>)?\.?\s*</p>\s*$',
    re.IGNORECASE,
)

_RE_MC_TAIL_INLINE = re.compile(
    r'\s*(?:Chọn\s+(?:đáp án\s+|phương án\s+)?(?:<strong>)?[A-D](?:</strong>)?\.?'
    r'|\(Đáp án\s+[A-D]\)\.?'
    r'|Đáp án(?:\s+đúng)?\s+là\s+(?:<strong>)?[A-D](?:</strong>)?\.?)\s*(?=</p>\s*$|$)',
    re.IGNORECASE,
)


def clean_mc_explanation(exp: str) -> str:
    """Xóa dòng/cụm 'Chọn A/B/C/D' thừa ở đầu hoặc cuối lời giải trắc nghiệm 4 phương án."""
    if not exp:
        return exp
    s = exp.strip()
    # Giữ lại tiêu đề Lời giải chi tiết nếu có ở đầu, chỉ xóa dòng Chọn X ngay sau nó
    m_hdr = re.match(r'^(<p>\s*<strong>\s*Lời giải(?:\s+chi tiết)?:?\s*</strong>\s*</p>\s*)', s, re.IGNORECASE)
    hdr = ''
    if m_hdr:
        hdr = m_hdr.group(1)
        s = s[len(hdr):].lstrip()

    s = re.sub(
        r'^(?:<p>\s*(?:<strong>)?\s*(?:Chọn|Đáp án(?:\s+đúng)?(?:\s+là)?)\s*:?\s*[A-D]\.?\s*(?:</strong>)?\s*</p>\s*'
        r'|(?:Chọn|Đáp án(?:\s+đúng)?(?:\s+là)?)\s*:?\s*[A-D]\.?\s*(?:\n|<br\s*/?>)+)',
        '',
        s,
        flags=re.IGNORECASE,
    ).lstrip()

    s = _RE_MC_TAIL_P.sub('', s).rstrip()
    s = _RE_MC_TAIL_INLINE.sub('', s).rstrip()
    return (hdr + s).strip()


_RE_OPT_REF_BODY = re.compile(
    r'(?:'
    r'(?:đáp án|phương án|lựa chọn|câu)\s*(?:đúng\s*(?:là)?\s*|sai\s*(?:là)?\s*)?(?:<[^>]+>\s*)*\b([ABCD])\b'
    r'|\b([ABCD])\s+(?:đúng|sai)\b'
    r')',
    re.IGNORECASE,
)


def explanation_refs_option_letters(exp: str) -> bool:
    """Trả về True nếu thân lời giải (ngoài $...$) còn nhắc trực tiếp nhãn A/B/C/D."""
    if not exp:
        return False
    # Loại bỏ nội dung toán học trong $...$ để không nhầm tên điểm hình học A, B, C, D
    plain = re.sub(r'\$[^$]+\$', ' ', exp)
    return bool(_RE_OPT_REF_BODY.search(plain))


_RE_NEG_SAI = re.compile(
    r'(?<!<strong>)(?<![a-zA-ZÀ-ỹ])'
    r'(?!(?:công|sai\s+phân|sai\s+số|sai\s+khác))'
    r'\b(sai)\b(?=\s*(?:\?|\.|,|trong|khi|với|ở|nếu|trên|$))(?!</strong>)',
    re.IGNORECASE,
)

_RE_NEG_KHONG = re.compile(
    r'(?<!<strong>)(?<![a-zA-ZÀ-ỹ])\b(không)\b(?!</strong>)'
    r'(?=\s+(?:đúng|phải|liên tục|tồn tại|thuộc|có|bằng|chứa|thỏa mãn)\b)',
    re.IGNORECASE,
)

_RE_INTERROGATIVE = re.compile(
    r'(?:nào\s+sau\s+đây|nào\s+dưới\s+đây|bao\s+nhiêu|mấy|là\s+gì|bằng\s+bao\s+nhiêu'
    r'|mệnh\s+đề\s+nào|khẳng\s+định\s+nào|hàm\s+số\s+nào|dãy\s+số\s+nào'
    r'|giới\s+hạn\s+nào|phát\s+biểu\s+nào|kết\s+quả\s+nào|khoảng\s+nào|giá\s+trị\s+nào)',
    re.IGNORECASE,
)


def polish_question_text(q: str, q_type: str = 'multiple_choice') -> str:
    """Chuẩn hóa dấu câu, văn phong SGK KNTT/Đề BGD và in đậm từ phủ định trong câu hỏi."""
    if not q:
        return q
    # 0. Đưa dấu . hoặc ? nằm cuối bên trong $...$ ra ngoài
    q = re.sub(r'([.?])\$\s*$', r'$\1', q.strip())
    holders = []

    def _save(m):
        holders.append(m.group(0))
        return f'__Q_HOLDER_{len(holders) - 1}__'

    # Bảo vệ $...$ và <strong>...</strong>
    s = re.sub(r'\$[^$]+\$|<strong>.*?</strong>', _save, q, flags=re.DOTALL)

    # 1. Dọn khoảng trắng thừa trước dấu câu (trừ trước ...)
    s = re.sub(r'\s+([.,?!:])(?!\.\.)', r'\1', s)

    # 2. Sửa lỗi viết tắt "khi $m=?$" / "khi m = ?"
    for idx, val in enumerate(holders):
        if re.fullmatch(r'\$\s*([a-zA-Z])\s*=\s*\?\s*\$', val):
            var = re.findall(r'[a-zA-Z]', val)[0]
            holders[idx] = f'${var}$'
            s = s.replace(f'__Q_HOLDER_{idx}__', f'__Q_HOLDER_{idx}__ bằng bao nhiêu?')
    s = re.sub(r'\b([a-zA-Z])\s*=\s*\?', r'$\1$ bằng bao nhiêu?', s)

    # 3. Chuẩn dấu kết câu dẫn (SGK KNTT + Đề BGD)
    # 3a. Câu dẫn lửng kết thúc bằng "là / bằng / thuộc" -> bỏ . ? :
    s = re.sub(
        r'(\b(?:có\s+giá\s+trị\s+bằng|có\s+giá\s+trị\s+là|nhận\s+giá\s+trị\s+là|là|bằng|thuộc))\s*[\?\.:]\s*$',
        r'\1',
        s.rstrip(),
        flags=re.IGNORECASE,
    )
    # 3b. Câu hỏi nghi vấn -> bắt buộc kết thúc bằng ?
    if _RE_INTERROGATIVE.search(s) and not s.rstrip().endswith('?') and not s.rstrip().endswith('[[HINH]]'):
        s = re.sub(r'[\.:]?\s*$', '?', s.rstrip())
    # 3c. Câu mệnh lệnh (không phải câu dẫn lửng, không nghi vấn) thiếu dấu câu cuối -> thêm .
    elif not re.search(r'(?:là|bằng|thuộc)$', s.rstrip(), re.IGNORECASE):
        if not re.search(r'[\.\?!:]$', s.rstrip()) and not s.rstrip().endswith('[[HINH]]'):
            s = s.rstrip() + '.'

    # 4. In đậm từ phủ định đảo chiều
    s = _RE_NEG_SAI.sub(lambda m: f'<strong>{m.group(1)}</strong>', s)
    s = _RE_NEG_KHONG.sub(lambda m: f'<strong>{m.group(1)}</strong>', s)

    for idx, val in enumerate(holders):
        s = s.replace(f'__Q_HOLDER_{idx}__', val)
    # 5. Thu gọn dấu câu kép (.. -> ., ?? -> ?, .? -> ?, ?. -> ?)
    s = re.sub(r'(?<!\.)\.\.(?!\.)', '.', s)
    s = re.sub(r'\?\?+', '?', s)
    s = re.sub(r'!!+', '!', s)
    s = re.sub(r'\.\?|\?\.', '?', s)
    return s.strip()


def polish_option_text(opt: str, q_type: str = 'multiple_choice') -> str:
    """Chuẩn hóa dấu chấm cuối mỗi phương án A/B/C/D hoặc ý a/b/c/d."""
    if not opt:
        return opt
    s = opt.strip()
    # Dọn khoảng trắng thừa trước dấu câu ngoài $...$
    s = re.sub(r'\s+([.,;])(?![^$]*\$)', r'\1', s)
    # Chuyển dấu chấm nằm cuối bên trong $...$ ra ngoài: "$-1.$" -> "$-1$."
    s = re.sub(r'\.\$$', '$.', s)
    if not s.endswith('.'):
        s += '.'
    return s


def polish_explanation_text(exp: str) -> str:
    """Chuẩn hóa HDG: bỏ trích SGK lười, sửa LaTeX, dọn khoảng trắng, thêm dấu '.' cuối đoạn."""
    if not exp:
        return exp
    plain = re.sub(r'<[^>]+>', ' ', exp)
    plain_no_hdr = re.sub(r'^\s*Lời giải(?:\s+chi tiết)?:?\s*', '', plain, flags=re.IGNORECASE).strip()
    if len(plain_no_hdr) < 120 and re.search(r'(?:sgk|sách giáo khoa|trang\s+\d+)', plain_no_hdr, re.IGNORECASE):
        return ''

    s = polish_latex(exp.strip())
    # Bảo vệ $...$ khi dọn khoảng trắng trước dấu câu
    holders = []
    def _save(m):
        holders.append(m.group(0))
        return f'__E_HOLDER_{len(holders) - 1}__'

    s = re.sub(r'\$[^$]+\$', _save, s)
    s = re.sub(r'\s+([.,?!:;])(?!\.\.)', r'\1', s)
    for idx, val in enumerate(holders):
        s = s.replace(f'__E_HOLDER_{idx}__', val)

    # Đưa dấu . cuối trong $...$ ra ngoài trước </p> hoặc cuối chuỗi
    s = re.sub(r'\.\$(?=\s*(?:</p>|$))', '$.', s)
    s = re.sub(r'(?<!\.)\.\.(?!\.)', '.', s)
    s = re.sub(r'\?\?+', '?', s)

    def _fix_p(m):
        inner = m.group(1).strip()
        if not inner or re.match(r'^<strong>\s*Lời giải', inner, re.IGNORECASE):
            return f'<p>{inner}</p>'
        if not re.search(r'[\.\?!:;]$', inner):
            inner += '.'
        return f'<p>{inner}</p>'

    s = re.sub(r'<p>(.*?)</p>', _fix_p, s, flags=re.DOTALL)
    return s.strip()



