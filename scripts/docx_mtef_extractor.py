# -*- coding: utf-8 -*-
"""
Bộ trích xuất câu hỏi từ file .docx có công thức MathType (OLE2 MTEF v5) -> LaTeX.
Không phụ thuộc thư viện ngoài (chỉ dùng stdlib Python).
"""

import json
import os
import re
import struct
import sys
import unicodedata
import xml.etree.ElementTree as ET
import zipfile


# =============================================================================
# 1. OLE2 COMPOUND FILE BINARY READER
# =============================================================================
def read_ole_stream(data: bytes, stream_name: str):
    """Đọc 1 stream (ví dụ 'Equation Native') từ OLE2 CFB binary."""
    if len(data) < 512 or data[:8] != b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1':
        return None
    sec_shift = struct.unpack_from('<H', data, 30)[0]
    mini_shift = struct.unpack_from('<H', data, 32)[0]
    sec_size = 1 << sec_shift
    mini_size = 1 << mini_shift
    dir_start = struct.unpack_from('<i', data, 48)[0]
    mini_cutoff = struct.unpack_from('<I', data, 56)[0]
    minifat_start = struct.unpack_from('<i', data, 60)[0]
    difat = [struct.unpack_from('<i', data, 76 + 4 * i)[0] for i in range(109)]

    fat = []
    for s in difat:
        if s < 0:
            break
        off = (s + 1) * sec_size
        if off + sec_size <= len(data):
            fat.extend(struct.unpack_from(f'<{sec_size // 4}i', data, off))

    def read_chain(start: int, size_limit=None) -> bytes:
        out = bytearray()
        s = start
        seen = set()
        while 0 <= s < len(fat) and s not in seen:
            seen.add(s)
            off = (s + 1) * sec_size
            out.extend(data[off:off + sec_size])
            s = fat[s]
        return bytes(out[:size_limit]) if size_limit is not None else bytes(out)

    dir_bytes = read_chain(dir_start)
    entries = []
    for i in range(0, len(dir_bytes), 128):
        e = dir_bytes[i:i + 128]
        if len(e) < 128:
            break
        nlen = struct.unpack_from('<H', e, 64)[0]
        if nlen < 2 or nlen > 64:
            continue
        name = e[:nlen - 2].decode('utf-16le', errors='ignore')
        etype = e[66]
        s_start = struct.unpack_from('<i', e, 116)[0]
        s_size = struct.unpack_from('<I', e, 120)[0]
        entries.append((name, etype, s_start, s_size))

    roots = [e for e in entries if e[1] == 5]
    if not roots:
        return None
    root = roots[0]
    mini_stream = read_chain(root[2], root[3]) if root[2] >= 0 else b''
    minifat = []
    if minifat_start >= 0:
        mf_bytes = read_chain(minifat_start)
        minifat = list(struct.unpack_from(f'<{len(mf_bytes) // 4}i', mf_bytes, 0))

    for name, etype, s_start, s_size in entries:
        if name == stream_name:
            if s_size < mini_cutoff:
                out = bytearray()
                s = s_start
                seen = set()
                while 0 <= s < len(minifat) and s not in seen:
                    seen.add(s)
                    out.extend(mini_stream[s * mini_size:(s + 1) * mini_size])
                    s = minifat[s]
                return bytes(out[:s_size])
            return read_chain(s_start, s_size)
    return None


# =============================================================================
# 2. MTEF v5 DECODER -> LATEX
# =============================================================================
MTCODE_MAP = {
    0x221E: r'\infty',
    0x2212: '-',
    0x002D: '-',
    0x00D7: r'\times ',
    0x00B7: r'\cdot ',
    0x22C5: r'\cdot ',
    0x2264: r'\le ',
    0x2265: r'\ge ',
    0x2260: r'\ne ',
    0x2248: r'\approx ',
    0x2192: r'\to ',
    0x21D2: r'\Rightarrow ',
    0x21D4: r'\Leftrightarrow ',
    0x00B1: r'\pm ',
    0x2213: r'\mp ',
    0x2208: r'\in ',
    0x2209: r'\notin ',
    0x2200: r'\forall ',
    0x2203: r'\exists ',
    0x2229: r'\cap ',
    0x222A: r'\cup ',
    0x2211: r'\sum',
    0x220F: r'\prod',
    0x222B: r'\int',
    0x2026: r'\dots',
    0x22EF: r'\cdots',
    0x03C0: r'\pi ',
    0x03B1: r'\alpha ',
    0x03B2: r'\beta ',
    0x03B3: r'\gamma ',
    0x03B4: r'\delta ',
    0x03B5: r'\varepsilon ',
    0x03F5: r'\varepsilon ',
    0x03B8: r'\theta ',
    0x03BB: r'\lambda ',
    0x03BC: r'\mu ',
    0x03C6: r'\varphi ',
    0x03D5: r'\varphi ',
    0x03A9: r'\Omega ',
    0x0394: r'\Delta ',
    0x211D: r'\mathbb{R}',
    0x2115: r'\mathbb{N}',
    0x2124: r'\mathbb{Z}',
    0x211A: r'\mathbb{Q}',
    0x00A0: ' ',
    0x2009: ' ',
    0x200A: ' ',
    0x2002: ' ',
    0x2003: ' ',
}

EMBELL_MAP = {
    2: (r'\dot{', '}'),
    3: (r'\ddot{', '}'),
    5: (r'\tilde{', '}'),
    6: (r'\hat{', '}'),
    8: ('', "'"),
    9: ('', "''"),
    11: (r'\overline{', '}'),
    17: (r'\vec{', '}'),
}


class MTEF5Decoder:
    def __init__(self, data: bytes, unknown_selectors=None):
        self.data = data
        self.pos = 0
        self.unknown_selectors = unknown_selectors if unknown_selectors is not None else set()

    def u8(self) -> int:
        v = self.data[self.pos]
        self.pos += 1
        return v

    def s8(self) -> int:
        v = struct.unpack_from('<b', self.data, self.pos)[0]
        self.pos += 1
        return v

    def u16(self) -> int:
        v = struct.unpack_from('<H', self.data, self.pos)[0]
        self.pos += 2
        return v

    def s16(self) -> int:
        v = struct.unpack_from('<h', self.data, self.pos)[0]
        self.pos += 2
        return v

    def cstr(self) -> str:
        start = self.pos
        while self.pos < len(self.data) and self.data[self.pos] != 0:
            self.pos += 1
        s = self.data[start:self.pos].decode('latin1', errors='ignore')
        if self.pos < len(self.data):
            self.pos += 1
        return s

    def skip_nudge(self):
        dx = self.s8()
        dy = self.s8()
        if dx == -128 and dy == -128:
            self.pos += 4

    def skip_ruler(self):
        n_stops = self.u8()
        for _ in range(n_stops):
            self.u8()
            self.u16()

    def skip_dim_array(self, count: int):
        """Đọc đúng `count` chuỗi dimension mã hóa theo nibble stream (kết thúc mỗi chuỗi bằng 0x0F)."""
        found = 0
        while found < count and self.pos < len(self.data):
            b = self.u8()
            if ((b >> 4) & 0x0F) == 0x0F:
                found += 1
                if found >= count:
                    break
            if (b & 0x0F) == 0x0F:
                found += 1

    def decode(self) -> str:
        if len(self.data) < 7 or self.data[0] != 5:
            return ''
        # Header v5: version(1), platform(1), product(1), prod_ver(1), prod_subver(1), app_key(cstr), eq_options(1)
        self.pos = 5
        self.cstr()
        self.u8()
        parts = self.read_record_list()
        return self.cleanup_latex(''.join(parts))

    def read_record_list(self) -> list:
        out = []
        while self.pos < len(self.data):
            rtype = self.u8()
            if rtype == 0:  # END
                break
            elif rtype == 1:  # LINE
                flags = self.u8()
                if flags & 0x80:
                    self.skip_nudge()
                if flags & 0x04:
                    self.u16()
                if flags & 0x02:
                    self.skip_ruler()
                if not (flags & 0x01):  # not xfNULL
                    out.append(''.join(self.read_record_list()))
            elif rtype == 2:  # CHAR
                flags = self.u8()
                if flags & 0x80:
                    self.skip_nudge()
                _typeface = self.s8()
                mtcode = 0
                if not (flags & 0x10):  # not xfENC_NO_MTCODE
                    mtcode = self.u16()
                if flags & 0x04:  # xfENC_CHAR_8
                    ch8 = self.u8()
                    if mtcode == 0:
                        mtcode = ch8
                if flags & 0x08:  # xfENC_CHAR_16
                    ch16 = self.u16()
                    if mtcode == 0:
                        mtcode = ch16
                ch_str = self.map_mtcode(mtcode)
                if flags & 0x01:  # xfEMBELL
                    emb_list = self.read_embell_list()
                    for emb in emb_list:
                        if emb in (19, 20) and ch_str.strip() == '=':
                            ch_str = r'\ne '
                        elif emb in EMBELL_MAP:
                            pre, suf = EMBELL_MAP[emb]
                            ch_str = f'{pre}{ch_str}{suf}'
                out.append(ch_str)
            elif rtype == 3:  # TMPL
                flags = self.u8()
                if flags & 0x80:
                    self.skip_nudge()
                selector = self.u8()
                var_lo = self.u8()
                variation = var_lo
                if var_lo & 0x80:
                    var_hi = self.u8()
                    variation = (var_lo & 0x7F) | (var_hi << 7)
                _options = self.u8()
                slots = self.read_record_list_slots()
                out.append(self.format_template(selector, variation, slots))
            elif rtype == 4:  # PILE
                flags = self.u8()
                if flags & 0x80:
                    self.skip_nudge()
                if flags & 0x02:
                    self.skip_ruler()
                _halign = self.u8()
                _valign = self.u8()
                lines = self.read_record_list_slots()
                out.append(r' \\ '.join(lines))
            elif rtype == 5:  # MATRIX
                flags = self.u8()
                if flags & 0x80:
                    self.skip_nudge()
                _valign = self.u8()
                _h_just = self.u8()
                _v_just = self.u8()
                rows = self.u8()
                cols = self.u8()
                row_bytes = (rows + 1 + 3) // 4
                col_bytes = (cols + 1 + 3) // 4
                self.pos += row_bytes + col_bytes
                cells = self.read_record_list_slots()
                if cells:
                    mat_rows = []
                    for r in range(rows):
                        row_cells = cells[r * cols:(r + 1) * cols]
                        mat_rows.append(' & '.join(row_cells))
                    out.append(r'\begin{matrix} ' + r' \\ '.join(mat_rows) + r' \end{matrix}')
            elif rtype == 6:  # EMBELL (standalone)
                flags = self.u8()
                if flags & 0x80:
                    self.skip_nudge()
                self.u8()
            elif rtype == 7:  # RULER
                self.skip_ruler()
            elif rtype == 8:  # FONT_STYLE_DEF
                self.u8()   # font_def_index
                self.u8()   # char_style
            elif rtype == 9:  # SIZE
                lsize = self.u8()
                if lsize == 101:
                    self.s16()
                elif lsize == 100:
                    self.u8()
                    self.s16()
                else:
                    self.s8()
            elif rtype in (10, 11, 12, 13, 14):  # FULL, SUB, SUB2, SYM, SUBSYM
                pass
            elif rtype == 15:  # COLOR
                self.u8()
            elif rtype == 16:  # COLOR_DEF
                opts = self.u8()
                if opts & 0x01:
                    self.pos += 8
                else:
                    self.pos += 6
                if opts & 0x04:
                    self.cstr()
            elif rtype == 16:  # COLOR_DEF
                opts = self.u8()
                if opts & 0x01:  # CMYK
                    self.pos += 8
                else:  # RGB
                    self.pos += 6
                if opts & 0x04:  # xfCOLOR_NAME
                    self.cstr()
            elif rtype == 17:  # FONT_DEF
                self.u8()  # enc_def_index
                self.cstr()
            elif rtype == 18:  # EQN_PREFS
                _opts = self.u8()
                sizes_cnt = self.u8()
                self.skip_dim_array(sizes_cnt)
                spaces_cnt = self.u8()
                self.skip_dim_array(spaces_cnt)
                styles_cnt = self.u8()
                for _ in range(styles_cnt):
                    f_idx = self.u8()
                    if f_idx != 0:
                        self.u8()
            elif rtype == 19:  # ENCODING_DEF
                self.cstr()
            elif rtype == 20:  # FUTURE
                pass
            else:
                break
        return out

    def read_embell_list(self) -> list:
        embs = []
        while self.pos < len(self.data):
            rtype = self.u8()
            if rtype == 0:
                break
            if rtype == 6:
                flags = self.u8()
                if flags & 0x80:
                    self.skip_nudge()
                embs.append(self.u8())
            else:
                break
        return embs

    def read_record_list_slots(self) -> list:
        slots = []
        while self.pos < len(self.data):
            rtype = self.u8()
            if rtype == 0:
                break
            elif rtype == 1:  # LINE
                flags = self.u8()
                if flags & 0x80:
                    self.skip_nudge()
                if flags & 0x04:
                    self.u16()
                if flags & 0x02:
                    self.skip_ruler()
                if flags & 0x01:
                    slots.append('')
                else:
                    slots.append(''.join(self.read_record_list()))
            elif rtype == 4:  # PILE inside slot
                flags = self.u8()
                if flags & 0x80:
                    self.skip_nudge()
                if flags & 0x02:
                    self.skip_ruler()
                self.u8()
                self.u8()
                lines = self.read_record_list_slots()
                slots.append(r' \\ '.join(lines))
            elif rtype == 9:  # SIZE
                lsize = self.u8()
                if lsize == 101:
                    self.s16()
                elif lsize == 100:
                    self.u8()
                    self.s16()
                else:
                    self.s8()
            elif rtype in (10, 11, 12, 13, 14, 20):  # FULL, SUB, SUB2, SYM, SUBSYM, FUTURE
                continue
            elif rtype == 15:  # COLOR
                self.u8()
            elif rtype == 16:  # COLOR_DEF
                opts = self.u8()
                if opts & 0x01:
                    self.pos += 8
                else:
                    self.pos += 6
                if opts & 0x04:
                    self.cstr()
            elif rtype == 2:  # CHAR inside template slot
                self.pos -= 1
                res = self.read_record_list()
                slots.append(''.join(res))
                break
            else:
                self.pos -= 1
                res = self.read_record_list()
                slots.append(''.join(res))
                break
        return slots

    @staticmethod
    def map_mtcode(code: int) -> str:
        if code in MTCODE_MAP:
            return MTCODE_MAP[code]
        if 0xEF00 <= code <= 0xEF0F:
            return ' '
        if 0x20 <= code <= 0x7E:
            return chr(code)
        if code == 0:
            return ''
        return chr(code) if code < 0x110000 else ''

    def format_template(self, selector: int, variation: int, slots: list) -> str:
        s0 = slots[0] if len(slots) > 0 else ''
        s1 = slots[1] if len(slots) > 1 else ''
        s2 = slots[2] if len(slots) > 2 else ''

        # Fences: 0=angle, 1=paren, 2=brace, 3=bracket, 4=bar, 5=dbar, 6=floor, 7=ceil
        fences = {
            0: (r'\langle ', r'\rangle '),
            1: ('(', ')'),
            2: (r'\left\{ ', r'\right\} '),
            3: ('[', ']'),
            4: ('|', '|'),
            5: (r'\|', r'\|'),
            6: (r'\lfloor ', r'\rfloor '),
            7: (r'\lceil ', r'\rceil '),
        }
        if selector in fences:
            l_ch, r_ch = fences[selector]
            has_l = (variation & 0x01) or (variation == 0)
            has_r = (variation & 0x02) or (variation == 0)
            if selector == 2 and has_l and not has_r:
                return r'\begin{cases} ' + s0 + r' \end{cases}'
            if selector == 3 and has_l and not has_r:
                return r'\left[\begin{aligned} ' + s0 + r' \end{aligned}\right.'
            if not s0.strip():
                return ''
            left = l_ch if has_l else r'\left. '
            right = r_ch if has_r else r'\right. '
            return f'{left}{s0}{right}'

        if selector == 10:  # tmROOT
            if s1.strip():
                return f'\\sqrt[{s1.strip()}]{{{s0}}}'
            return f'\\sqrt{{{s0}}}'
        if selector == 11:  # tmFRACT
            return f'\\frac{{{s0}}}{{{s1}}}'
        if selector == 12:
            return f'\\underline{{{s0}}}'
        if selector == 13:
            return f'\\overline{{{s0}}}'
        if selector == 14:
            return f'\\xrightarrow{{{s0}}}'
        if selector in (15, 16, 17, 19, 20):
            op_map = {15: r'\int', 16: r'\sum', 17: r'\prod', 19: r'\bigcup', 20: r'\bigcap'}
            op = op_map[selector]
            sub = f'_{{{s1.strip()}}}' if s1.strip() else ''
            sup = f'^{{{s2.strip()}}}' if s2.strip() else ''
            return f'{op}{sub}{sup} {s0}'
        if selector == 27:  # tmSUB
            sub = s0 if s0.strip() else s1
            return f'_{{{sub}}}'
        if selector == 28:  # tmSUP
            sup = s1 if (not s0.strip() and s1.strip()) else s0
            return f'^{{{sup}}}'
        if selector == 29:  # tmSUBSUP
            return f'_{{{s0}}}^{{{s1}}}'
        if selector in (30, 31):  # tmVEC
            return f'\\overrightarrow{{{s0}}}'
        if selector == 33:
            return f'\\widehat{{{s0}}}'
        if selector in (23, 38):  # tmLIM
            sub = s1.strip()
            sup = s2.strip()
            base = s0.strip()
            if 'lim' in base.replace(' ', '').lower():
                res = f'\\lim_{{{sub}}}' if sub else r'\lim'
            else:
                res = f'{base}_{{{sub}}}' if sub else base
            if sup:
                res += f'^{{{sup}}}'
            return res + ' '

        self.unknown_selectors.add(selector)
        return ''.join(slots)

    @staticmethod
    def cleanup_latex(tex: str) -> str:
        tex = re.sub(r'\s+', ' ', tex).strip()
        for fn in ('lim', 'sin', 'cos', 'tan', 'cot', 'log', 'ln'):
            spaced = r'\s*'.join(list(fn))
            tex = re.sub(rf'(?<![\\a-zA-Z]){spaced}(?![a-zA-Z])', f'\\\\{fn} ', tex)
        tex = re.sub(r'(?<![\\a-zA-Z])lim(?=\s*[_({\\a-zA-Z0-9])', r'\\lim ', tex)
        tex = tex.replace(r'\\lim', r'\lim')
        tex = re.sub(r'\\(lim|sin|cos|tan|cot|log|ln)\s+_', r'\\\1_', tex)
        tex = re.sub(r'\\(lim|sin|cos|tan|cot|log|ln)\s+\(', r'\\\1(', tex)
        tex = re.sub(r'\s+([.,;:\)\]])', r'\1', tex)
        tex = re.sub(r'([\(\[])\s+', r'\1', tex)
        return tex.strip()


def decode_mtef5(mtef_bytes: bytes, unknown_selectors=None) -> str:
    try:
        return MTEF5Decoder(mtef_bytes, unknown_selectors).decode()
    except Exception:
        return ''


# =============================================================================
# 3. DOCX QUESTION EXTRACTOR
# =============================================================================
NS_W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'


def extract_docx_questions(docx_path: str, source_tag: str):
    unknown_selectors = set()
    ole_total = 0
    ole_ok = 0
    ole_samples = []

    with zipfile.ZipFile(docx_path, 'r') as z:
        rels_xml = z.read('word/_rels/document.xml.rels').decode('utf-8', errors='ignore')
        rels_root = ET.fromstring(rels_xml)
        rel_map = {r.attrib.get('Id'): r.attrib.get('Target') for r in rels_root}

        ole_tex_map = {}
        for rId, target in rel_map.items():
            if 'embeddings/oleObject' in (target or ''):
                ole_total += 1
                tpath = 'word/' + target if not target.startswith('word/') else target
                if tpath in z.namelist():
                    eq = read_ole_stream(z.read(tpath), 'Equation Native')
                    if eq and len(eq) > 4:
                        hdr_len = struct.unpack_from('<H', eq, 0)[0]
                        tex = decode_mtef5(eq[hdr_len:], unknown_selectors)
                        if tex:
                            ole_ok += 1
                            ole_tex_map[rId] = f'${tex}$'
                            if len(ole_samples) < 12:
                                ole_samples.append(tex)

        doc_root = ET.fromstring(z.read('word/document.xml'))
        lines = []
        for p in doc_root.iter(f'{{{NS_W}}}p'):
            pPr = p.find(f'{{{NS_W}}}pPr')
            numPr = pPr.find(f'{{{NS_W}}}numPr') if pPr is not None else None
            has_numpr = numPr is not None
            num_id = None
            if numPr is not None:
                nid_el = numPr.find(f'{{{NS_W}}}numId')
                if nid_el is not None:
                    num_id = nid_el.attrib.get(f'{{{NS_W}}}val')
            parts = []
            imgs = []
            marked_ans = []
            for r in p.findall(f'.//{{{NS_W}}}r'):
                rPr = r.find(f'{{{NS_W}}}rPr')
                is_marked = False
                if rPr is not None:
                    u_el = rPr.find(f'{{{NS_W}}}u')
                    if u_el is not None and u_el.attrib.get(f'{{{NS_W}}}val', 'single') != 'none':
                        is_marked = True
                    c_el = rPr.find(f'{{{NS_W}}}color')
                    if c_el is not None:
                        cval = (c_el.attrib.get(f'{{{NS_W}}}val') or '').upper()
                        if cval and cval not in ('000000', 'AUTO'):
                            is_marked = True
                r_txt = ''.join(t.text or '' for t in r.findall(f'{{{NS_W}}}t'))
                if is_marked and r_txt:
                    m_lbl = re.match(r'^\s*([A-D])\s*\.', r_txt)
                    if m_lbl:
                        marked_ans.append(m_lbl.group(1))
            for elem in p.iter():
                tag = elem.tag
                if tag.endswith('}t'):
                    if elem.text:
                        parts.append(elem.text)
                elif tag.endswith('}tab'):
                    parts.append(' ')
                elif tag.endswith('}OLEObject'):
                    rId = elem.attrib.get(f'{{{NS_R}}}id')
                    if rId and rId in ole_tex_map:
                        parts.append(' ' + ole_tex_map[rId] + ' ')
                elif tag.endswith('}blip'):
                    rId = elem.attrib.get(f'{{{NS_R}}}embed')
                    if rId and rId in rel_map:
                        tgt = rel_map[rId]
                        if not tgt.lower().endswith('.wmf'):
                            imgs.append(tgt)
            txt = unicodedata.normalize('NFC', re.sub(r'[ \t]+', ' ', ''.join(parts)).strip())
            txt = re.sub(r'\$\s+\$', ' ', txt)
            if imgs:
                txt = (' '.join(f'[IMG:{im}]' for im in imgs) + ' ' + txt).strip()
            if txt:
                lines.append((txt, has_numpr, num_id, marked_ans))

    # Tách câu hỏi theo 'Câu <số>:' hoặc 'Câu <số>.'
    questions = []
    section = 'TN'
    cur = None

    def flush_cur():
        if not cur:
            return
        body = '\n'.join(cur['raw_lines']).strip()
        # Tách Lời giải
        exp = ''
        m_exp = re.split(r'\n?\s*Lời giải\s*:?\s*\n?', body, maxsplit=1, flags=re.IGNORECASE)
        if len(m_exp) == 2:
            body, exp = m_exp[0].strip(), m_exp[1].strip()

        # Tìm đáp án 'Chọn X' hoặc 'Đáp án: ...'
        ans = ''
        if cur['section'] == 'TN':
            m_ans = re.search(r'(?:Chọn|Đáp án)\s*:?\s*([A-D])\b', exp or body)
            if m_ans:
                ans = m_ans.group(1)
            elif cur.get('marked_ans'):
                ans = cur['marked_ans'][0]
        elif cur['section'] == 'DS':
            ds_ans = [None, None, None, None]
            chunks = re.split(r'(?=\([a-d]\)\s)', exp, flags=re.IGNORECASE)
            for ch in chunks:
                m_item = re.match(r'^\(([a-d])\)\s', ch.strip(), flags=re.IGNORECASE)
                if m_item:
                    idx = ord(m_item.group(1).lower()) - ord('a')
                    m_val = re.search(r'Chọn\s+(ĐÚNG|SAI)', ch, flags=re.IGNORECASE)
                    if m_val and 0 <= idx < 4:
                        ds_ans[idx] = (m_val.group(1).lower() == 'đúng')
            if all(v is not None for v in ds_ans):
                ans = '-'.join('Đ' if v else 'S' for v in ds_ans)
                cur['ds_answers'] = ds_ans
        elif cur['section'] == 'TLN':
            m_tln = re.search(r'(?:Trả lời|Đáp số|Đáp án)\s*:?\s*([^\n]+)', exp or body, flags=re.IGNORECASE)
            if m_tln:
                ans = m_tln.group(1).strip()

        # Tách options A. B. C. D. hoặc a) b) c) d) / (a) (b) (c) (d)
        opts = []
        q_text = body
        if cur['section'] == 'TN':
            m_opt = re.search(r'(?:^|\n|\s)(A\.\s+)', body)
            if m_opt:
                q_text = body[:m_opt.start()].strip()
                opt_block = body[m_opt.start():].strip()
                raw_opts = re.split(r'(?=(?:^|\s)[A-D]\.\s)', opt_block)
                opts = [o.strip() for o in raw_opts if re.match(r'^[A-D]\.\s', o.strip())]
        elif cur['section'] == 'DS':
            clean_body = re.sub(r'\n?(?:Mệnh đề|Đúng|Sai)\s*(?=\n|$)', '', body)
            m_opt = re.search(r'(?:^|\n|\s)(?:\(?a\)\s+)', clean_body)
            if m_opt:
                q_text = clean_body[:m_opt.start()].strip()
                opt_block = clean_body[m_opt.start():].strip()
                raw_opts = re.split(r'(?=(?:^|\n|\s)\(?[a-d]\)\s)', opt_block)
                opts = [o.strip() for o in raw_opts if re.match(r'^\(?[a-d]\)\s', o.strip())]

        imgs = re.findall(r'\[IMG:([^\]]+)\]', body + ' ' + exp)
        questions.append({
            'source': source_tag,
            'num': cur['num'],
            'section': cur['section'],
            'question_text': q_text,
            'options': opts,
            'correct_answer': ans,
            'ds_answers': cur.get('ds_answers'),
            'explanation': exp,
            'images': imgs,
        })

    auto_num = 0
    seen_exp = False
    section_q_num_id = {}
    for line, has_numpr, num_id, marked_ans in lines:
        if re.search(r'Trả lời đúng\s*/?\s*sai|Câu hỏi\s*–?\s*Trả lời đúng/sai', line, re.IGNORECASE):
            section = 'DS'
            continue
        if re.search(r'Trả lời ngắn|Câu hỏi\s*–?\s*Trả lời ngắn', line, re.IGNORECASE):
            section = 'TLN'
            continue
        if re.search(r'Trả lời trắc nghiệm|PHẦN 2\.\s*BÀI TẬP TRẮC NGHIỆM', line, re.IGNORECASE):
            section = 'TN'
            continue

        m_q = re.match(r'^Câu\s+(\d+)\s*[:.]\s*(.*)$', line)
        is_opt_or_meta = bool(re.match(r'^(?:[A-D]\.|\(?[a-d]\)|Lời giải|Chọn\s+[A-D]|Đáp án|Trả lời|\([IVX]+\)|Mệnh đề|Đúng|Sai)', line, re.IGNORECASE))
        can_open_numpr = (cur is None) or seen_exp or (num_id and section_q_num_id.get(section) == num_id)
        if m_q:
            flush_cur()
            seen_exp = False
            cur = {
                'num': int(m_q.group(1)),
                'section': section,
                'raw_lines': [m_q.group(2).strip()] if m_q.group(2).strip() else [],
                'marked_ans': list(marked_ans),
            }
        elif has_numpr and not is_opt_or_meta and len(line) > 12 and can_open_numpr:
            flush_cur()
            seen_exp = False
            auto_num += 1
            if num_id and section not in section_q_num_id:
                section_q_num_id[section] = num_id
            cur = {
                'num': auto_num,
                'section': section,
                'raw_lines': [line],
                'marked_ans': list(marked_ans),
            }
        elif cur is not None:
            if re.match(r'^Lời giải\b', line, re.IGNORECASE):
                seen_exp = True
            cur['raw_lines'].append(line)
            if marked_ans:
                cur['marked_ans'].extend(marked_ans)

    flush_cur()
    stats = {
        'source': source_tag,
        'ole_total': ole_total,
        'ole_ok': ole_ok,
        'ole_pct': round(100.0 * ole_ok / ole_total, 2) if ole_total else 100.0,
        'unknown_selectors': sorted(unknown_selectors),
        'ole_samples': ole_samples,
        'total_questions': len(questions),
        'by_section': {
            'TN': sum(1 for q in questions if q['section'] == 'TN'),
            'DS': sum(1 for q in questions if q['section'] == 'DS'),
            'TLN': sum(1 for q in questions if q['section'] == 'TLN'),
        },
        'with_answer': sum(1 for q in questions if q['correct_answer']),
        'with_explanation': sum(1 for q in questions if q['explanation']),
    }
    return questions, stats


if __name__ == '__main__':
    sources = [
        (r'c:\Users\Duong\OneDrive\chuyên đề\Lớp 11\TOÁN TỪ TÂM LỚP 11\CHƯƠNG 3-GIỚI HẠN_HÀM SỐ LIÊN TỤC\C3-B1-GIỚI HẠN DÃY SỐ-P2.docx', 'TTT_B1_P2'),
        (r'c:\Users\Duong\OneDrive\chuyên đề\Lớp 11\Tài liệu tự học lớp 11 môn Toán năm 2022 - NBV (Bản word)\ĐS -Chương 4. Giới hạn\Bài 1. Giới hạn dãy số - đáp án p2.docx', 'NBV_B1_P2'),
    ]
    all_q = []
    all_stats = []
    for path, tag in sources:
        qs, st = extract_docx_questions(path, tag)
        all_q.extend(qs)
        all_stats.append(st)

    out_dir = r'C:\Users\Duong\.gemini\antigravity\brain\a8345e95-c8a1-427f-abc6-56b69e411b4f\scratch'
    os.makedirs(out_dir, exist_ok=True)
    raw_path = os.path.join(out_dir, 'cd15_docx_raw.json')
    sum_path = os.path.join(out_dir, 'cd15_summary.txt')

    with open(raw_path, 'w', encoding='utf-8') as f:
        json.dump({'stats': all_stats, 'questions': all_q}, f, ensure_ascii=False, indent=2)

    with open(sum_path, 'w', encoding='utf-8') as f:
        for st in all_stats:
            f.write(f"=== {st['source']} ===\n")
            f.write(f"OLE: {st['ole_ok']}/{st['ole_total']} ({st['ole_pct']}%) | unknown_selectors: {st['unknown_selectors']}\n")
            f.write(f"Questions: {st['total_questions']} {st['by_section']} | ans={st['with_answer']} | exp={st['with_explanation']}\n")
            f.write("Samples:\n")
            for s in st['ole_samples'][:6]:
                f.write(f"  - {s}\n")
        f.write("\n=== SUMMARY 1-LINE PER QUESTION ===\n")
        for idx, q in enumerate(all_q, 1):
            snippet = re.sub(r'\s+', ' ', q['question_text'])[:110]
            img_flag = f" [IMG:{len(q['images'])}]" if q['images'] else ""
            f.write(f"{idx:03d} | {q['source']} | C{q['num']} | {q['section']} | ans={q['correct_answer'] or '-'}{img_flag} | {snippet}\n")

    print(json.dumps(all_stats, ensure_ascii=False, indent=2))
