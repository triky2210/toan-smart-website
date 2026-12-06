# -*- coding: utf-8 -*-
"""
Xây dựng dữ liệu Chuyên đề 17 (Hàm số liên tục - Toán 11) theo cấu trúc 4 tầng:
Dạng (17.1..17.6) -> Chùm câu hỏi -> Question Family -> Master / Biến thể.
Xuất file nén Compact + Hydrate: js/nhch11-cd17-data.js
"""

import json
import re
from scripts.latex_polish import polish_latex

RAW_JSON = r'C:\Users\Duong\.gemini\antigravity\brain\a8345e95-c8a1-427f-abc6-56b69e411b4f\scratch\cd17_docx_raw.json'
OUT_JS = 'js/nhch11-cd17-data.js'

M_META = {
    11531: {'lesson_id': 1153, 'topic_id': 111701, 'topic_code': '17.1'},
    11532: {'lesson_id': 1153, 'topic_id': 111702, 'topic_code': '17.2'},
    11533: {'lesson_id': 1153, 'topic_id': 111703, 'topic_code': '17.3'},
    11534: {'lesson_id': 1153, 'topic_id': 111704, 'topic_code': '17.4'},
    11535: {'lesson_id': 1153, 'topic_id': 111705, 'topic_code': '17.5'},
    11536: {'lesson_id': 1153, 'topic_id': 111706, 'topic_code': '17.6'},
}

CLUSTERS = {
    '17_1_theory_domain': ('Nhận diện tính liên tục & tập liên tục của hàm sơ cấp', 'Xác định điểm gián đoạn hoặc khoảng liên tục dựa vào tập xác định.'),
    '17_1_check_point': ('Xét tính liên tục của hàm phân nhánh tại điểm x_0', 'Tính lim_{x->x_0} f(x) và so sánh với f(x_0).'),
    '17_2_1param_poly': ('Tìm 1 tham số để hàm số liên tục (đa thức / phân nhánh)', 'Giải phương trình lim_{x->x_0} f(x) = f(x_0) tìm 1 tham số.'),
    '17_2_1param_root': ('Tìm 1 tham số để hàm số liên tục (khử 0/0 chứa căn)', 'Nhân liên hợp khử 0/0 rồi cân bằng với f(x_0).'),
    '17_3_multi_param': ('Tìm nhiều tham số để hàm số liên tục tại 1 hoặc nhiều điểm', 'Ép tử bằng 0 hoặc giải hệ điều kiện liên tục tại các mốc chuyển nhánh.'),
    '17_3_tf_mix': ('Câu hỏi Đúng/Sai tổng hợp về hàm số liên tục', 'Đánh giá 4 mệnh đề về tính liên tục tại điểm, trên khoảng và tìm tham số.'),
    '17_4_cont_inf': ('Hàm số liên tục kết hợp điều kiện giới hạn tại vô cực (+-oo)', 'Kết hợp đồng thời liên tục tại điểm chuyển nhánh và lim_{x->+-oo} f(x).'),
    '17_5_roots_ivt': ('Chứng minh phương trình có nghiệm & đếm số nghiệm', 'Áp dụng định lý giá trị trung gian f(a).f(b) < 0 trên các khoảng liên tục.'),
    '17_6_real_piecewise': ('Bài toán thực tiễn về hàm số phân nhánh liên tục', 'Mô hình vận tốc, nhiệt độ, bảng giá bậc thang liên tục tại mốc chuyển bậc.'),
}


def clean_text(s: str) -> str:
    s = re.sub(r'\[IMG:[^\]]+\]\s*', '', s).strip()
    s = re.sub(r'^\.\s*', '', s)
    s = s.replace(r'\begin{align}', r'\begin{aligned}').replace(r'\end{align}', r'\end{aligned}')
    s = s.replace(r'\dfrac', r'\frac')
    s = s.replace('_{}khi_{}', r'\text{ khi }').replace('_{}khix=', r'\text{ khi } x=')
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

    if sec == 'DS':
        return 11533, '17_3_tf_mix', 'VD', None, ''

    if any(k in low for k in ['có nghiệm', 'số nghiệm', 'giao điểm', 'f(a)=b', 'f(a).f(b)', 'phương trình']):
        return 11535, '17_5_roots_ivt', 'VD', None, ''

    has_param = any(k in low for k in ['tìm m', 'tìm a', 'tìm p', 'tham số', 'tìm $m$', 'tìm $a$', 'tìm $p$', 'giá trị của $m$', 'giá trị của $a$', 'cho $a$ , $b$', 'a, b', 'm, n', 'a+b', 'm+n'])
    if has_param:
        if any(k in low for k in ['a, b', 'a; b', 'm, n', 'm; n', 'a+b', 'm+n', '3 nhánh', '-5\\le x\\le 10', 'ax^{2}+bx', 'ax^{2}+1']):
            return 11533, '17_3_multi_param', 'VD', None, ''
        if '\\sqrt' in low:
            return 11532, '17_2_1param_root', 'TH', 'fam_17_2_root' if sec == 'TN' else None, 'Tìm 1 tham số liên tục (chứa căn)'
        return 11532, '17_2_1param_poly', 'TH', 'fam_17_2_poly' if sec == 'TN' else None, 'Tìm 1 tham số liên tục (đa thức/phân nhánh)'

    if '\\begin{cases}' in low or 'x\\ne' in low or 'x<' in low or 'x>' in low:
        return 11531, '17_1_check_point', 'NB', 'fam_17_1_check' if sec == 'TN' else None, 'Xét tính liên tục tại 1 điểm'
    return 11531, '17_1_theory_domain', 'NB', None, ''


def tens_supplements():
    """6 câu VD/VDC chọn lọc từ TENS EE1 & EE2 đã xác minh toán học 100%."""
    return [
        {
            'm': 11534, 'cl': '17_4_cont_inf', 't': 'multiple_choice', 'd': 'VDC',
            'q': 'Cho hàm số $f(x) = \\begin{cases} \\frac{x^2+ax+b}{x-1} & \\text{khi } x \\ne 1 \\\\ 4 & \\text{khi } x = 1 \\end{cases}$ liên tục trên $\\mathbb{R}$ và $\\lim_{x\\to +\\infty}(f(x)-x)=3$. Tính giá trị $a + b$.',
            'o': ['A. $-1$', 'B. $1$', 'C. $5$', 'D. $-5$'], 'a': 0,
            'e': '<p><strong>Lời giải:</strong></p><p>Ta có $f(x)-x = \\frac{(a+1)x+b}{x-1} \\to a+1 = 3 \\Rightarrow a=2$.</p><p>Để hàm số liên tục tại $x=1$ thì tử $x^2+2x+b$ có nghiệm $x=1 \\Rightarrow 1+2+b=0 \\Rightarrow b=-3$ (khi đó $\\lim_{x\\to 1} f(x) = 1+3=4=f(1)$).</p><p>Vậy $a+b = 2+(-3) = -1$. Chọn A.</p>',
        },
        {
            'm': 11534, 'cl': '17_4_cont_inf', 't': 'short_answer', 'd': 'VDC',
            'q': 'Cho hàm số $f(x) = \\begin{cases} \\frac{ax^2+bx+c}{x^2+1} & \\text{khi } x > 1 \\\\ 2x+1 & \\text{khi } x \\le 1 \\end{cases}$ liên tục trên $\\mathbb{R}$, $\\lim_{x\\to +\\infty} f(x) = 4$ và $\\lim_{x\\to +\\infty} x(f(x)-4) = 2$. Tính giá trị $a + b + c$.',
            'o': [], 'a': '6',
            'e': '<p><strong>Lời giải:</strong></p><p>Từ $\\lim_{x\\to +\\infty} f(x)=4 \\Rightarrow a=4$.</p><p>Từ $\\lim_{x\\to +\\infty} x\\cdot \\frac{bx+c-4}{x^2+1} = b = 2$.</p><p>Liên tục tại $x=1$: $\\frac{4+2+c}{2} = 2(1)+1 = 3 \\Rightarrow c=0$. Vậy $a+b+c = 4+2+0 = 6$.</p>',
        },
        {
            'm': 11534, 'cl': '17_4_cont_inf', 't': 'short_answer', 'd': 'VDC',
            'q': 'Cho hàm số $f(x) = \\begin{cases} \\sqrt{x^2+ax+9}-x & \\text{khi } x \\ge 2 \\\\ \\frac{x^2-4}{x-2}+b & \\text{khi } x < 2 \\end{cases}$ liên tục tại $x=2$ và $\\lim_{x\\to +\\infty} f(x) = 3$. Tính giá trị $2a + b$.',
            'o': [], 'a': '11',
            'e': '<p><strong>Lời giải:</strong></p><p>Ta có $\\lim_{x\\to +\\infty}(\\sqrt{x^2+ax+9}-x) = \\frac{a}{2} = 3 \\Rightarrow a=6$.</p><p>Liên tục tại $x=2$: $f(2) = \\sqrt{4+12+9}-2 = 5-2 = 3$, và $\\lim_{x\\to 2^-} f(x) = 4+b = 3 \\Rightarrow b=-1$.</p><p>Vậy $2a+b = 12-1 = 11$.</p>',
        },
        {
            'm': 11536, 'cl': '17_6_real_piecewise', 't': 'short_answer', 'd': 'VD',
            'q': 'Vận tốc $v(t)$ (m/s) của một vật chuyển động theo thời gian $t$ (giây) được cho bởi $v(t) = \\begin{cases} 2t^2+3 & \\text{khi } 0 \\le t \\le 4 \\\\ at+15 & \\text{khi } t > 4 \\end{cases}$. Tìm $a$ để hàm vận tốc liên tục tại $t=4$.',
            'o': [], 'a': '5',
            'e': '<p><strong>Lời giải:</strong></p><p>Liên tục tại $t=4$: $2\\cdot 4^2 + 3 = 4a + 15 \\Leftrightarrow 35 = 4a + 15 \\Leftrightarrow a = 5$.</p>',
        },
        {
            'm': 11536, 'cl': '17_6_real_piecewise', 't': 'short_answer', 'd': 'VD',
            'q': 'Nhiệt độ $T(t)$ ($^\\circ\\text{C}$) của một lò nung theo thời gian $t$ (phút) là $T(t) = \\begin{cases} 20+15t & \\text{khi } 0 \\le t \\le 6 \\\\ \\frac{mt+10}{t-4} & \\text{khi } t > 6 \\end{cases}$. Tìm $m$ để hàm nhiệt độ liên tục tại $t=6$.',
            'o': [], 'a': '35',
            'e': '<p><strong>Lời giải:</strong></p><p>Liên tục tại $t=6$: $20+15\\cdot 6 = \\frac{6m+10}{6-4} \\Leftrightarrow 110 = \\frac{6m+10}{2} \\Leftrightarrow 6m+10=220 \\Leftrightarrow m=35$.</p>',
        },
        {
            'm': 11536, 'cl': '17_6_real_piecewise', 't': 'short_answer', 'd': 'VD',
            'q': 'Giá cước taxi $C(x)$ (nghìn đồng) theo quãng đường $x$ (km) được tính bởi $C(x) = \\begin{cases} 15x & \\text{khi } 0 < x \\le 2 \\\\ a+12(x-2) & \\text{khi } 2 < x \\le 10 \\\\ b+10(x-10) & \\text{khi } x > 10 \\end{cases}$. Tìm $a + b$ để hàm giá cước liên tục trên $(0; +\\infty)$.',
            'o': [], 'a': '156',
            'e': '<p><strong>Lời giải:</strong></p><p>Liên tục tại $x=2$: $15\\cdot 2 = a \\Rightarrow a=30$.</p><p>Liên tục tại $x=10$: $30+12(10-2) = b \\Rightarrow b=126$. Vậy $a+b = 30+126 = 156$.</p>',
        },
    ]


def main():
    with open(RAW_JSON, encoding='utf-8') as f:
        raw_qs = json.load(f)['questions']

    seen_norms = set()
    kept = []
    skipped = 0

    ordered = [q for q in raw_qs if q['source'] == 'TTT_B3_P2'] + [q for q in raw_qs if q['source'] == 'NBV_B3_P2']
    for q in ordered:
        if q.get('images'):
            skipped += 1
            continue
        qt = clean_text(q['question_text'])
        nk = norm_key(qt)
        if len(nk) < 8 or nk in seen_norms:
            skipped += 1
            continue
        if '?' in qt and ('trên ?' in qt or 'tại ?' in qt):
            skipped += 1
            continue
        if 'liên tục trên khi và chỉ khi' in qt.lower() or 'hàm số liên tục tại $x=2$ .' in qt.lower():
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
            stripped = [re.sub(r'^[A-D]\.\s*', '', o).strip() for o in opts]
            if len(set(stripped)) < 4:
                skipped += 1
                continue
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
        if 'đạo hàm' in all_txt.lower():
            skipped += 1
            continue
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
        kept.append({
            'm': sup['m'], 'cl': sup['cl'], 'fk': None, 'ft': '',
            't': sup['t'], 'd': sup['d'],
            'q': polish_latex(sup['q']),
            'o': [polish_latex(x) for x in sup['o']],
            'a': sup['a'],
            'e': polish_latex(sup['e']),
        })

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
        RAW.append({
            'id': mid, 'm': m, 'cl': it['cl'], 'fm': fam_id_key,
            't': it['t'], 'd': it['d'], 'q': it['q'], 'o': it['o'], 'a': it['a'], 'e': it['e'],
            'vc': v_count, 'is_m': True, 'fid': mid
        })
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
        "// Auto-generated by scripts/build_cd17_data.py — Toán 11 CĐ 17 (Hàm số liên tục)\n"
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
        "            topic_id: meta.topic_id, topic_code: meta.topic_code, chuyen_de_id: 1117,\n"
        "            question_type: r.t, difficulty: r.d, question_text: r.q, options: r.o,\n"
        "            correct_option: r.a, explanation: r.e, skill_tag: 'Dạng ' + meta.topic_code, ...(r.so === false ? { shuffle_options: false } : {}),\n"
        "            cluster_key: r.cl, cluster_title: cl[0], cluster_description: cl[1],\n"
        "            family_key: r.fm || (meta.topic_code + '|Q' + r.id), family_title: fm[0], family_description: fm[1]\n"
        "        };\n"
        "        if (r.is_m) {\n"
        "            MODULES[r.m].masters.push(obj);\n"
        "        } else {\n"
        "            if (!MODULES[r.m].variants[r.fid]) MODULES[r.m].variants[r.fid] = [];\n"
        "            MODULES[r.m].variants[r.fid].push(obj);\n"
        "        }\n"
        "    });\n"
        "    global.NHCH11_CD17_MODULES = MODULES;\n"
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
