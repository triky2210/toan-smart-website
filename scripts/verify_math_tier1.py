# -*- coding: utf-8 -*-
"""
Tầng 1: Bộ giải lại giới hạn bằng số (0 token) cho 389 câu Chương 5 Toán 11.
Đối chiếu trực tiếp kết quả tính số với đáp án đang lưu trong js/nhch11-cd*-data.js.
"""

import json
import math
import re


def cbrt(v: float) -> float:
    return math.copysign(abs(v) ** (1.0 / 3.0), v)


def find_brace_group(s: str, start_idx: int):
    if start_idx >= len(s) or s[start_idx] != '{':
        return None, start_idx
    depth = 0
    for i in range(start_idx, len(s)):
        if s[i] == '{':
            depth += 1
        elif s[i] == '}':
            depth -= 1
            if depth == 0:
                return s[start_idx + 1:i], i + 1
    return None, start_idx


def replace_cmd_2arg(s: str, cmd: str, fmt) -> str:
    idx = 0
    while True:
        pos = s.find(cmd, idx)
        if pos == -1:
            break
        p = pos + len(cmd)
        while p < len(s) and s[p] == ' ':
            p += 1
        a1, p1 = find_brace_group(s, p)
        if a1 is None:
            idx = pos + len(cmd)
            continue
        while p1 < len(s) and s[p1] == ' ':
            p1 += 1
        a2, p2 = find_brace_group(s, p1)
        if a2 is None:
            idx = pos + len(cmd)
            continue
        rep = fmt(a1, a2)
        s = s[:pos] + rep + s[p2:]
        idx = pos + len(rep)
    return s


def replace_cmd_1arg(s: str, cmd: str, fmt) -> str:
    idx = 0
    while True:
        pos = s.find(cmd, idx)
        if pos == -1:
            break
        p = pos + len(cmd)
        while p < len(s) and s[p] == ' ':
            p += 1
        a1, p1 = find_brace_group(s, p)
        if a1 is None:
            idx = pos + len(cmd)
            continue
        rep = fmt(a1)
        s = s[:pos] + rep + s[p1:]
        idx = pos + len(rep)
    return s


def latex_to_py(tex: str) -> str:
    s = tex.strip()
    s = s.replace(r'\dfrac', r'\frac').replace(r'\tfrac', r'\frac')
    s = s.replace(r'\left(', '(').replace(r'\right)', ')')
    s = s.replace(r'\left[', '[').replace(r'\right]', ']')
    s = s.replace(r'\cdot', '*').replace(r'\times', '*')
    s = s.replace(r'\pi', 'math.pi')
    s = s.replace(r'\sin', 'math.sin').replace(r'\cos', 'math.cos').replace(r'\tan', 'math.tan')
    s = re.sub(r'(\d),(\d)', r'\1.\2', s)
    s = re.sub(r'(\d)\{,\}(\d)', r'\1.\2', s)
    # Dấu chấm nhân dạng 3.2^{n} hoặc 3.(...)
    s = re.sub(r'(\d)\.(?=\d*\^|\(|[a-zA-Z])', r'\1*', s)
    s = re.sub(r'\\sqrt\[3\]\s*\{', r'__CBRT__{', s)
    s = replace_cmd_2arg(s, r'\frac', lambda a, b: f'(({a})/({b}))')
    s = replace_cmd_1arg(s, '__CBRT__', lambda a: f'cbrt({a})')
    s = replace_cmd_1arg(s, r'\sqrt', lambda a: f'math.sqrt({a})')
    s = replace_cmd_1arg(s, '^', lambda a: f'**({a})')
    s = re.sub(r'\^([0-9a-zA-Z])', r'**(\1)', s)
    s = re.sub(r'\|([^|]+)\|', r'abs(\1)', s)
    s = s.replace('{', '(').replace('}', ')')
    # Nhân ẩn an toàn
    s = re.sub(r'(\d)([nx\(])', r'\1*\2', s)
    s = re.sub(r'([nx\)])(\()', r'\1*\2', s)
    s = re.sub(r'\)([nx\d])', r')*\1', s)
    s = re.sub(r'\bm\*ath\.', 'math.', s)
    s = re.sub(r'\bc\*brt', 'cbrt', s)
    s = re.sub(r'\ba\*bs', 'abs', s)
    return s


def safe_eval(py_expr: str, var_name: str, val: float):
    env = {'__builtins__': {}, 'math': math, 'cbrt': cbrt, 'abs': abs, var_name: val}
    return eval(py_expr, env, {})


def eval_limit(py_expr: str, var_name: str, target: str):
    try:
        if target == '+inf':
            pts = (25.0, 35.0) if f'**({var_name}' in py_expr or f'**{var_name}' in py_expr else (1e4, 1e5)
            v1, v2 = safe_eval(py_expr, var_name, pts[0]), safe_eval(py_expr, var_name, pts[1])
        elif target == '-inf':
            pts = (-25.0, -35.0) if f'**({var_name}' in py_expr or f'**{var_name}' in py_expr else (-1e4, -1e5)
            v1, v2 = safe_eval(py_expr, var_name, pts[0]), safe_eval(py_expr, var_name, pts[1])
        elif target.endswith('+'):
            x0 = float(target[:-1])
            v1, v2 = safe_eval(py_expr, var_name, x0 + 1e-5), safe_eval(py_expr, var_name, x0 + 1e-6)
        elif target.endswith('-'):
            x0 = float(target[:-1])
            v1, v2 = safe_eval(py_expr, var_name, x0 - 1e-5), safe_eval(py_expr, var_name, x0 - 1e-6)
        else:
            x0 = float(target)
            vp = safe_eval(py_expr, var_name, x0 + 1e-5)
            vm = safe_eval(py_expr, var_name, x0 - 1e-5)
            if abs(vp) > 1e4 and abs(vm) > 1e4 and (vp * vm < 0):
                return 'dne'
            v1, v2 = safe_eval(py_expr, var_name, x0 + 1e-4), (vp + vm) / 2.0

        if abs(v2) > 1e5 and abs(v2) > abs(v1) * 1.4:
            return '+inf' if v2 > 0 else '-inf'
        if abs(v2 - v1) <= 1e-2 * max(1.0, abs(v2)):
            return v2
        return None
    except Exception:
        return None


def has_param_var(expr: str) -> bool:
    stripped = re.sub(r'\\[a-zA-Z]+', '', expr)
    return bool(re.search(r'(?<![a-zA-Z])[abmk](?![a-zA-Z])', stripped))


def parse_answer_value(ans_str: str):
    s = ans_str.replace('$', '').strip()
    s = re.sub(r'^[A-D]\.\s*', '', s).strip()
    s = re.sub(r'^[LITPKABma]\s*=\s*', '', s).strip().rstrip('.').strip()
    if s in (r'+\infty', r'\infty', '+oo'):
        return '+inf'
    if s in (r'-\infty', '-oo'):
        return '-inf'
    try:
        py = latex_to_py(s)
        return float(eval(py, {'__builtins__': {}, 'math': math, 'cbrt': cbrt, 'abs': abs}, {}))
    except Exception:
        return None


def values_match(v_calc, v_ans) -> bool:
    if isinstance(v_calc, str) or isinstance(v_ans, str):
        return v_calc == v_ans
    return abs(v_calc - v_ans) <= 0.02 * max(1.0, abs(v_calc))


def extract_target_and_expr(q_text: str, cd_num: int):
    if '...' in q_text or r'\dots' in q_text or 'u_{' in q_text or 'f(' in q_text:
        return None, None, None
    if cd_num == 15:
        m = re.search(r'\\lim(?:\\limits)?(?:_\{n\\to\s*\+\\infty\})?\s*([^\$]+)\$', q_text)
        if not m:
            return None, None, None
        expr = m.group(1).strip().rstrip('.,;')
        if has_param_var(expr):
            return None, None, None
        return 'n', '+inf', expr
    if cd_num == 16:
        m = re.search(r'\\lim(?:\\limits)?_\{x\\to\s*([^}]+)\}\s*([^\$]+)\$', q_text)
        if not m:
            return None, None, None
        tgt_raw = re.sub(r'\s+', '', m.group(1))
        expr = m.group(2).strip().rstrip('.,;')
        if has_param_var(expr):
            return None, None, None
        if tgt_raw in (r'+\infty', r'\infty'):
            tgt = '+inf'
        elif tgt_raw == r'-\infty':
            tgt = '-inf'
        elif tgt_raw.endswith('^{+}'):
            tgt = tgt_raw[:-4] + '+'
        elif tgt_raw.endswith('^{-}'):
            tgt = tgt_raw[:-4] + '-'
        else:
            tgt = tgt_raw
        return 'x', tgt, expr
    if cd_num == 17:
        cleaned = q_text.replace(r'\begin{matrix}', '').replace(r'\end{matrix}', '').replace('&', ' ')
        m = re.search(r'\\begin\{cases\}\s*([^\n\\]+?)\s*(?:khi|,)\s*x(?:\\ne|>|<)\s*([^\s\\]+)\s*\\\\\s*([ma])\s*(?:khi|,)\s*x', cleaned)
        if m:
            expr, x0 = m.group(1).strip().rstrip('.,;'), m.group(2).strip().rstrip('.,;')
            if not has_param_var(expr):
                return 'x', x0, expr
    return None, None, None


def verify_file(js_path: str, cd_num: int):
    with open(js_path, encoding='utf-8') as f:
        s = f.read()
    raw = json.loads(re.search(r'const RAW = (\[.*?\]);\n', s, re.DOTALL).group(1))
    stats = {'total': len(raw), 'checked': 0, 'ok': 0, 'suspect': 0, 'skipped': 0}
    suspects = []
    for r in raw:
        if r['t'] == 'true_false':
            stats['skipped'] += 1
            continue
        var_name, tgt, expr = extract_target_and_expr(r['q'], cd_num)
        if not expr:
            stats['skipped'] += 1
            continue
        v_calc = eval_limit(latex_to_py(expr), var_name, tgt)
        if v_calc is None or v_calc == 'dne':
            stats['skipped'] += 1
            continue
        ans_str = r['o'][r['a']] if r['t'] == 'multiple_choice' else str(r['a'])
        v_ans = parse_answer_value(ans_str)
        if v_ans is None:
            stats['skipped'] += 1
            continue
        stats['checked'] += 1
        if values_match(v_calc, v_ans):
            stats['ok'] += 1
        else:
            stats['suspect'] += 1
            other_match = None
            if r['t'] == 'multiple_choice':
                for idx, opt in enumerate(r['o']):
                    ov = parse_answer_value(opt)
                    if ov is not None and values_match(v_calc, ov):
                        other_match = ['A', 'B', 'C', 'D'][idx]
            suspects.append((r['id'], v_calc, ans_str, other_match, r['q'][:95]))
    return stats, suspects


if __name__ == '__main__':
    out_path = r'C:\Users\Duong\.gemini\antigravity\brain\a8345e95-c8a1-427f-abc6-56b69e411b4f\scratch\tier1_math_suspects.txt'
    all_lines = []
    for path, cd in [('js/nhch11-cd15-data.js', 15), ('js/nhch11-cd16-data.js', 16), ('js/nhch11-cd17-data.js', 17)]:
        st, susp = verify_file(path, cd)
        print(f'CĐ {cd}: {st}')
        all_lines.append(f'=== CĐ {cd}: {st} ===')
        for sid, vc, astr, om, q in susp:
            line = f'  [{sid}] calc={vc} | stored="{astr}" | match_opt={om} | Q={q}'
            all_lines.append(line)
            print(line)
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(all_lines))
