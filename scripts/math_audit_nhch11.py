# -*- coding: utf-8 -*-
"""
Bộ kiểm định kiến thức toán & nội dung tự động cho NHCH Toán 11 (js/nhch11-cd*-data.js).
"""

import json
import os
import re
import sys

from latex_polish import (
    _RE_INTERROGATIVE,
    _RE_NEG_KHONG,
    _RE_NEG_SAI,
    explanation_refs_option_letters,
)

KATEX_WHITELIST = {
    'lim', 'frac', 'sqrt', 'infty', 'to', 'pm', 'mp', 'le', 'ge', 'ne', 'cdot',
    'times', 'approx', 'Rightarrow', 'Leftrightarrow', 'in', 'notin', 'forall',
    'exists', 'cap', 'cup', 'sum', 'prod', 'int', 'dots', 'cdots', 'pi', 'alpha',
    'beta', 'gamma', 'delta', 'varepsilon', 'theta', 'lambda', 'varphi', 'Omega',
    'Delta', 'mathbb', 'text', 'left', 'right', 'begin', 'end', 'overline',
    'underline', 'overrightarrow', 'widehat', 'vec', 'hat', 'tilde', 'dot', 'ddot',
    'lfloor', 'rfloor', 'lceil', 'rceil', 'langle', 'rangle', 'sin', 'cos', 'tan',
    'cot', 'log', 'ln', 'quad', 'qquad', 'space', 'displaystyle', 'xrightarrow',
    'bigcup', 'bigcap', 'not', 'subset', 'supset', 'mid', 'parallel', 'perp',
    'angle', 'triangle', 'circ', 'prime', 'ldots', 'vdots', 'ddots', 'mathbf',
    'mathrm', 'mathcal', 'operatorname', 'cases', 'aligned', 'matrix', 'pmatrix',
    'bmatrix', 'vmatrix', 'array', 'hline', 'mu', 'neq', 'dfrac', 'tfrac',
    'underset', 'mathop', 'limits',
}


def check_braces_in_math(tex: str) -> bool:
    s = tex.replace(r'\{', '').replace(r'\}', '')
    bal = 0
    for ch in s:
        if ch == '{':
            bal += 1
        elif ch == '}':
            bal -= 1
            if bal < 0:
                return False
    return bal == 0


def audit_file(js_path: str):
    with open(js_path, encoding='utf-8') as f:
        s = f.read()
    m_meta = re.search(r'const M_META = (\{.*?\});\n', s, re.DOTALL)
    m_raw = re.search(r'const RAW = (\[.*?\]);\n', s, re.DOTALL)
    meta = json.loads(m_meta.group(1))
    raw = json.loads(m_raw.group(1))

    flags = []
    counts = {}
    master_diff = {r['id']: r['d'] for r in raw if r.get('is_m')}

    def add_flag(r, code, detail):
        counts[code] = counts.get(code, 0) + 1
        tc = meta[str(r['m'])]['topic_code']
        flags.append((r['id'], tc, code, detail, r['q'][:90], str(r['a']), r['e'][:120]))

    for r in raw:
        qt, exp, opts, ans, typ = r['q'], r['e'], r['o'], r['a'], r['t']
        if not r.get('is_m') and r.get('fid') in master_diff and r['d'] != master_diff[r['fid']]:
            add_flag(r, 'FAMILY_DIFF_MISMATCH', f"variant d={r['d']} != master d={master_diff[r['fid']]}")
        tc = meta[str(r['m'])]['topic_code']
        all_txt = qt + ' ' + exp + ' ' + ' '.join(x['text'] if isinstance(x, dict) else x for x in opts)

        # 1. Đối soát đáp án <-> Lời giải
        if typ == 'multiple_choice':
            m_chon = re.findall(r'Chọn\s*:?\s*([A-D])\b', exp)
            m_ans = m_chon if m_chon else re.findall(r'Đáp án\s*:?\s*([A-D])\b', exp)
            if m_ans:
                exp_letter = m_ans[-1]
                cur_letter = ['A', 'B', 'C', 'D'][ans] if isinstance(ans, int) and 0 <= ans <= 3 else '?'
                if exp_letter != cur_letter:
                    add_flag(r, 'ANS_MISMATCH_EXP', f'a={cur_letter} vs exp=Chọn {exp_letter}')
            if re.match(r'^(?:<p>\s*<strong>\s*Lời giải(?:\s+chi tiết)?:?\s*</strong>\s*</p>\s*)?(?:<p>\s*(?:<strong>)?)?\s*Chọn\s*:?\s*[A-D]\b', exp.strip(), re.IGNORECASE):
                add_flag(r, 'STRAY_CHON_HEADER', 'vẫn còn dòng Chọn A/B/C/D ở đầu lời giải')
            if explanation_refs_option_letters(exp) and r.get('so') is not False:
                add_flag(r, 'UNFLAGGED_OPT_REF', 'thân lời giải nhắc nhãn A/B/C/D nhưng thiếu so=false')
        elif typ == 'true_false':
            chunks = re.split(r'(?=\([a-d]\)\s)', exp, flags=re.IGNORECASE)
            for ch in chunks:
                mi = re.match(r'^\(([a-d])\)\s', ch.strip(), flags=re.IGNORECASE)
                if mi:
                    idx = ord(mi.group(1).lower()) - ord('a')
                    mv = re.search(r'Chọn\s+(ĐÚNG|SAI)', ch, flags=re.IGNORECASE)
                    if mv and 0 <= idx < 4:
                        expected_bool = 1 if mv.group(1).lower() == 'đúng' else 0
                        if ans[idx] != expected_bool:
                            add_flag(r, 'TF_MISMATCH_EXP', f'ý ({mi.group(1)}) ans={ans[idx]} vs exp={mv.group(1)}')
        elif typ == 'short_answer':
            a_norm = str(ans).strip().replace(',', '.')
            e_norm = exp.replace('{,}', '.').replace(',', '.')
            if a_norm not in e_norm and str(ans).strip() not in exp:
                add_flag(r, 'SA_NOT_IN_EXP', f'a={ans} không thấy trong lời giải')

        # 2. Nháp / mơ hồ / lạc phạm vi
        low_all = all_txt.lower()
        for pat in ('kiểm tra lại', 'hoặc chọn', 'todo', '???', 'của là:', 'bởi: với', 'là: .', 'bằng: .'):
            if pat in low_all:
                add_flag(r, 'DRAFT_OR_GAP', f'chứa "{pat}"')
                break
        if 'đạo hàm' in low_all or (str(r['m']).startswith('1151') and ('x\\to' in low_txt(qt) or 'x \\to' in low_txt(qt))):
            add_flag(r, 'OUT_OF_SCOPE', 'đạo hàm hoặc x-> trong CĐ 15')

        # 3. Điều kiện =0 & trùng phương án
        if re.search(r'\\frac\{[^}]+\}\{[a-zA-Z]\}\s*\(\s*[a-zA-Z]\s*=\s*0\s*\)', all_txt):
            add_flag(r, 'COND_EQ_ZERO', 'điều kiện mẫu (a=0) thay vì !=0')
        if typ == 'multiple_choice' and len(opts) == 4:
            stripped = [re.sub(r'^[A-D]\.\s*', '', o).strip() for o in opts]
            if len(set(stripped)) < 4:
                add_flag(r, 'DUP_OPTIONS', f'trùng phương án: {stripped}')

        # 3b. Chuẩn diễn đạt câu hỏi & phương án (SGK KNTT + Đề BGD)
        for o in opts:
            ot = (o['text'] if isinstance(o, dict) else o).strip()
            if ot and not ot.endswith('.'):
                add_flag(r, 'OPT_NO_DOT', f'phương án thiếu dấu chấm cuối: {ot[:50]}')
                break
        qt_plain = re.sub(r'\$[^$]+\$|<strong>.*?</strong>', 'X', qt, flags=re.DOTALL)
        if re.search(r'\s+([.,?!:])(?!\.\.)', qt_plain):
            add_flag(r, 'Q_SPACE_PUNCT', 'dư khoảng trắng trước dấu câu')
        if re.search(r'=\s*\?', qt):
            add_flag(r, 'Q_COLLOQUIAL_QMARK', 'viết tắt dạng m = ?')
        if re.search(r'(\b(?:là|bằng|thuộc))\s*[\?\.:]\s*$', qt_plain.rstrip(), re.IGNORECASE):
            add_flag(r, 'Q_INCOMPLETE_PUNCT', 'câu dẫn lửng còn dấu . ? : ở cuối')
        if _RE_INTERROGATIVE.search(qt_plain) and not qt.rstrip().endswith('?') and not qt.rstrip().endswith('[[HINH]]'):
            add_flag(r, 'Q_MISSING_QMARK', 'câu hỏi nghi vấn thiếu dấu ?')
        if _RE_NEG_SAI.search(qt_plain) or _RE_NEG_KHONG.search(qt_plain):
            add_flag(r, 'Q_UNBOLD_NEGATION', 'từ phủ định chưa in đậm <strong>')

        # 3c. Dấu câu kép, lỗi \setminus, trích SGK lười & dấu chấm HDG
        if re.search(r'(?<!\.)\.\.(?!\.)|\?\?|!!|\.\$\.|\?\$\?', qt + ' ' + exp):
            add_flag(r, 'DOUBLE_PUNCT', 'thừa dấu câu kép (.. / ??)')
        if re.search(r'\\\\(?:left|\\\{)', all_txt):
            add_flag(r, 'BAD_SETMINUS', 'lỗi \\\\left\\{ mất \\setminus')
        if re.search(r'(?:sgk|sách giáo khoa|trang\s+\d+)', exp, re.IGNORECASE):
            add_flag(r, 'SGK_LAZY_REF', 'HDG trích dẫn theo SGK')
        for pm in re.finditer(r'<p>(.*?)</p>', exp, re.DOTALL):
            inner = pm.group(1).strip()
            if not inner or inner.startswith('<strong>Lời giải'):
                continue
            if not re.search(r'[\.\?!:;]$', inner):
                add_flag(r, 'EXP_NO_DOT', 'đoạn HDG thiếu dấu . cuối')
                break
        exp_plain = re.sub(r'\$[^$]+\$', 'X', exp)
        if re.search(r'\s+([.,?!:;])(?!\.\.)', exp_plain):
            add_flag(r, 'EXP_SPACE_PUNCT', 'HDG dư khoảng trắng trước dấu câu')

        # 4. Cân bằng {}, \left/\right, whitelist KaTeX & chuẩn hóa hình thức
        math_blocks = re.findall(r'\$([^$]+)\$', all_txt)
        for mb in math_blocks:
            if len(re.findall(r'\\left\b', mb)) != len(re.findall(r'\\right\b', mb)):
                add_flag(r, 'UNMATCHED_LEFT_RIGHT', mb[:60])
                break
            if not check_braces_in_math(mb):
                add_flag(r, 'UNBALANCED_BRACES', mb[:60])
                break
            mb_no_text = re.sub(r'\\text\{[^{}]*\}', '', mb)
            if re.search(r'(?<![\\a-zA-Z])(?:sin|cos|tan|cot|log|ln)(?=[a-zA-Z0-9(\\_^])', mb_no_text):
                add_flag(r, 'RAW_TRIG_LOG', mb[:60])
                break
            if re.search(r'\d,\d', mb_no_text):
                add_flag(r, 'RAW_COMMA_DECIMAL', mb[:60])
                break
            if re.search(r'\\lim(?!\\limits)_', mb_no_text):
                add_flag(r, 'RAW_LIM_NO_LIMITS', mb[:60])
                break
            cmds = re.findall(r'\\([a-zA-Z]+)', mb)
            unknown = [c for c in cmds if c not in KATEX_WHITELIST]
            if unknown:
                add_flag(r, 'UNKNOWN_LATEX_CMD', f'{unknown[:3]} trong {mb[:50]}')
                break

    return len(raw), counts, flags


def low_txt(s: str) -> str:
    return s.lower()


if __name__ == '__main__':
    paths = sys.argv[1:] or ['js/nhch11-cd15-data.js', 'js/nhch11-cd16-data.js']
    out_path = r'C:\Users\Duong\.gemini\antigravity\brain\a8345e95-c8a1-427f-abc6-56b69e411b4f\scratch\math_audit_cd15_16.txt'
    lines = []
    for p in paths:
        total, counts, flags = audit_file(p)
        print(f'=== {p} | total={total} | flags={sum(counts.values())} | {counts} ===')
        lines.append(f'=== {p} | total={total} | flags={sum(counts.values())} | {counts} ===')
        for fid, tc, code, detail, q, a, e in flags:
            lines.append(f'  [{fid} | {tc} | {code}] {detail}\n    Q: {q}\n    A: {a}\n    E: {e}')
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))
    print('Report written to:', out_path)
