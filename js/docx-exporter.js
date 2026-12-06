// Toán Smart - Client-side Word (.docx) Exporter with Native Word Equations (OMML)
(function (global) {
    'use strict';

    const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const M_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/math';
    const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const WP_NS = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';
    const A_NS = 'http://schemas.openxmlformats.org/drawingml/2006/main';
    const PIC_NS = 'http://schemas.openxmlformats.org/drawingml/2006/picture';

    function escXml(s) {
        return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
    }

    function decodeHtmlEntities(s) {
        return String(s ?? '')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/gi, '&')
            .replace(/&lt;/gi, '<')
            .replace(/&gt;/gi, '>')
            .replace(/&quot;/gi, '"')
            .replace(/&#39;/gi, "'")
            .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
            .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
    }

    // -------------------------------------------------------------------------
    // 1. MathML -> Word OMML (<m:oMath>)
    // -------------------------------------------------------------------------
    const NORMAL_FUNCS = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'log', 'ln', 'lg', 'lim', 'limsup', 'liminf', 'max', 'min', 'sup', 'inf', 'det', 'gcd', 'lcm', 'exp', 'arg', 'deg', 'mod']);
    const NARY_OPS = new Set(['∫', '∬', '∭', '∮', '∑', '∏', '∐', '⋃', '⋂', '⋁', '⋀']);
    const LIM_FUNCS = new Set(['lim', 'max', 'min', 'sup', 'inf', 'limsup', 'liminf']);
    const ACCENT_MAP = { '\u00AF': 'bar', '\u203E': 'bar', '\u2212': 'bar', '-': 'bar', '\u2192': 'vec', '\u20D7': 'vec', '^': 'hat', '\u02C6': 'hat', '~': 'tilde', '\u02DC': 'tilde', '\u02D9': 'dot', '\u00A8': 'ddot' };

    function parseXmlDoc(xmlStr) {
        if (typeof DOMParser !== 'undefined') {
            return new DOMParser().parseFromString(xmlStr, 'text/xml');
        }
        return null;
    }

    function childElements(node) {
        const out = [];
        if (!node || !node.childNodes) return out;
        for (let i = 0; i < node.childNodes.length; i++) {
            const c = node.childNodes[i];
            if (c.nodeType === 1) out.push(c);
        }
        return out;
    }

    function textOf(node) {
        return node ? (node.textContent || '') : '';
    }

    function ommlRun(text, isNormal) {
        if (!text) return '';
        const rPr = isNormal ? '<m:rPr><m:nor/></m:rPr>' : '';
        return `<m:r>${rPr}<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math" w:cs="Cambria Math"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr><m:t xml:space="preserve">${escXml(text)}</m:t></m:r>`;
    }

    function wrapOmmlArg(tag, innerXml) {
        return `<${tag}>${innerXml || ommlRun('', false)}</${tag}>`;
    }

    function isDelimiterPair(first, last) {
        if (!first || !last || first === last) return null;
        if (first.tagName?.toLowerCase() !== 'mo' || last.tagName?.toLowerCase() !== 'mo') return null;
        const b = textOf(first).trim();
        const e = textOf(last).trim();
        const pairs = { '(': ')', '[': ']', '{': '}', '|': '|', '‖': '‖', '⟨': '⟩', '⌊': '⌋', '⌈': '⌉' };
        if (pairs[b] === e) return { beg: b, end: e };
        if (b === '{' && (e === '' || e === '.')) return { beg: '{', end: '' };
        return null;
    }

    function mathmlNodeToOmml(node) {
        if (!node) return '';
        if (node.nodeType === 3) {
            const t = node.nodeValue || '';
            return t.trim() ? ommlRun(t, false) : '';
        }
        if (node.nodeType !== 1) return '';
        const tag = (node.localName || node.tagName || '').toLowerCase();

        if (tag === 'annotation' || tag === 'annotation-xml') return '';

        if (tag === 'math' || tag === 'semantics') {
            const kids = childElements(node).filter(k => (k.localName || k.tagName || '').toLowerCase() !== 'annotation');
            return kids.map(mathmlNodeToOmml).join('');
        }

        if (tag === 'mi') {
            const t = textOf(node);
            const mv = node.getAttribute('mathvariant') || '';
            const isNorm = mv === 'normal' || NORMAL_FUNCS.has(t.trim()) || t.trim().length > 1;
            return ommlRun(t, isNorm);
        }

        if (tag === 'mn' || tag === 'mo') {
            return ommlRun(textOf(node), false);
        }

        if (tag === 'mtext') {
            return ommlRun(textOf(node), true);
        }

        if (tag === 'mspace') {
            return ommlRun(' ', true);
        }

        if (tag === 'mstyle' || tag === 'mpadded' || tag === 'mphantom') {
            return childElements(node).map(mathmlNodeToOmml).join('');
        }

        if (tag === 'mrow') {
            const kids = childElements(node);
            if (!kids.length) return '';
            // Check for delimiter pair (e.g. (x+1), {cases}, [a;b])
            if (kids.length >= 2) {
                const pair = isDelimiterPair(kids[0], kids[kids.length - 1]);
                if (pair) {
                    const inner = kids.slice(1, -1).map(mathmlNodeToOmml).join('');
                    return `<m:d><m:dPr><m:begChr m:val="${escXml(pair.beg)}"/><m:endChr m:val="${escXml(pair.end)}"/></m:dPr>${wrapOmmlArg('m:e', inner)}</m:d>`;
                }
                // KaTeX cases: <mo>{</mo><mtable>...</mtable>
                if (kids[0].tagName?.toLowerCase() === 'mo' && textOf(kids[0]).trim() === '{' && kids.some(k => (k.localName || k.tagName || '').toLowerCase() === 'mtable')) {
                    const inner = kids.slice(1).map(mathmlNodeToOmml).join('');
                    return `<m:d><m:dPr><m:begChr m:val="{"/><m:endChr m:val=""/></m:dPr>${wrapOmmlArg('m:e', inner)}</m:d>`;
                }
            }
            return kids.map(mathmlNodeToOmml).join('');
        }

        if (tag === 'mfrac') {
            const kids = childElements(node);
            const num = mathmlNodeToOmml(kids[0]);
            const den = mathmlNodeToOmml(kids[1]);
            const lt = node.getAttribute('linethickness');
            const fPr = lt === '0' || lt === '0px' ? '<m:fPr><m:type m:val="noBar"/></m:fPr>' : '';
            return `<m:f>${fPr}${wrapOmmlArg('m:num', num)}${wrapOmmlArg('m:den', den)}</m:f>`;
        }

        if (tag === 'msqrt') {
            const inner = childElements(node).map(mathmlNodeToOmml).join('');
            return `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/>${wrapOmmlArg('m:e', inner)}</m:rad>`;
        }

        if (tag === 'mroot') {
            const kids = childElements(node);
            const base = mathmlNodeToOmml(kids[0]);
            const deg = mathmlNodeToOmml(kids[1]);
            return `<m:rad>${wrapOmmlArg('m:deg', deg)}${wrapOmmlArg('m:e', base)}</m:rad>`;
        }

        if (tag === 'msup') {
            const kids = childElements(node);
            return `<m:sSup>${wrapOmmlArg('m:e', mathmlNodeToOmml(kids[0]))}${wrapOmmlArg('m:sup', mathmlNodeToOmml(kids[1]))}</m:sSup>`;
        }

        if (tag === 'msub') {
            const kids = childElements(node);
            return `<m:sSub>${wrapOmmlArg('m:e', mathmlNodeToOmml(kids[0]))}${wrapOmmlArg('m:sub', mathmlNodeToOmml(kids[1]))}</m:sSub>`;
        }

        if (tag === 'msubsup') {
            const kids = childElements(node);
            const baseTxt = textOf(kids[0]).trim();
            if (NARY_OPS.has(baseTxt)) {
                return `<m:nary><m:naryPr><m:chr m:val="${escXml(baseTxt)}"/><m:limLoc m:val="subSup"/></m:naryPr>${wrapOmmlArg('m:sub', mathmlNodeToOmml(kids[1]))}${wrapOmmlArg('m:sup', mathmlNodeToOmml(kids[2]))}<m:e/></m:nary>`;
            }
            return `<m:sSubSup>${wrapOmmlArg('m:e', mathmlNodeToOmml(kids[0]))}${wrapOmmlArg('m:sub', mathmlNodeToOmml(kids[1]))}${wrapOmmlArg('m:sup', mathmlNodeToOmml(kids[2]))}</m:sSubSup>`;
        }

        if (tag === 'munder') {
            const kids = childElements(node);
            const baseTxt = textOf(kids[0]).trim();
            const sub = mathmlNodeToOmml(kids[1]);
            if (NARY_OPS.has(baseTxt)) {
                return `<m:nary><m:naryPr><m:chr m:val="${escXml(baseTxt)}"/><m:limLoc m:val="undOvr"/><m:supHide m:val="1"/></m:naryPr>${wrapOmmlArg('m:sub', sub)}<m:sup/><m:e/></m:nary>`;
            }
            return `<m:limLow>${wrapOmmlArg('m:e', mathmlNodeToOmml(kids[0]))}${wrapOmmlArg('m:lim', sub)}</m:limLow>`;
        }

        if (tag === 'mover') {
            const kids = childElements(node);
            const base = mathmlNodeToOmml(kids[0]);
            const overTxt = textOf(kids[1]).trim();
            const kind = ACCENT_MAP[overTxt];
            if (kind === 'bar') {
                return `<m:bar><m:barPr><m:pos m:val="top"/></m:barPr>${wrapOmmlArg('m:e', base)}</m:bar>`;
            }
            if (overTxt && overTxt.length <= 2) {
                const chr = kind === 'vec' ? '→' : (kind === 'hat' ? '^' : overTxt);
                return `<m:acc><m:accPr><m:chr m:val="${escXml(chr)}"/></m:accPr>${wrapOmmlArg('m:e', base)}</m:acc>`;
            }
            return `<m:limUpp>${wrapOmmlArg('m:e', base)}${wrapOmmlArg('m:lim', mathmlNodeToOmml(kids[1]))}</m:limUpp>`;
        }

        if (tag === 'munderover') {
            const kids = childElements(node);
            const baseTxt = textOf(kids[0]).trim();
            if (NARY_OPS.has(baseTxt)) {
                return `<m:nary><m:naryPr><m:chr m:val="${escXml(baseTxt)}"/><m:limLoc m:val="undOvr"/></m:naryPr>${wrapOmmlArg('m:sub', mathmlNodeToOmml(kids[1]))}${wrapOmmlArg('m:sup', mathmlNodeToOmml(kids[2]))}<m:e/></m:nary>`;
            }
            const low = `<m:limLow>${wrapOmmlArg('m:e', mathmlNodeToOmml(kids[0]))}${wrapOmmlArg('m:lim', mathmlNodeToOmml(kids[1]))}</m:limLow>`;
            return `<m:limUpp>${wrapOmmlArg('m:e', low)}${wrapOmmlArg('m:lim', mathmlNodeToOmml(kids[2]))}</m:limUpp>`;
        }

        if (tag === 'mtable') {
            const rows = childElements(node).filter(r => (r.localName || r.tagName || '').toLowerCase() === 'mtr');
            const mrXml = rows.map(r => {
                const cells = childElements(r).filter(c => (c.localName || c.tagName || '').toLowerCase() === 'mtd');
                return `<m:mr>${cells.map(c => wrapOmmlArg('m:e', childElements(c).map(mathmlNodeToOmml).join(''))).join('')}</m:mr>`;
            }).join('');
            return `<m:m>${mrXml}</m:m>`;
        }

        if (tag === 'mfenced') {
            const open = node.getAttribute('open') ?? '(';
            const close = node.getAttribute('close') ?? ')';
            const inner = childElements(node).map(mathmlNodeToOmml).join('');
            return `<m:d><m:dPr><m:begChr m:val="${escXml(open)}"/><m:endChr m:val="${escXml(close)}"/></m:dPr>${wrapOmmlArg('m:e', inner)}</m:d>`;
        }

        return childElements(node).map(mathmlNodeToOmml).join('');
    }

    function mathmlToOmml(mathmlStr, isDisplay) {
        const doc = parseXmlDoc(mathmlStr);
        if (!doc || !doc.documentElement) return '';
        const body = mathmlNodeToOmml(doc.documentElement);
        if (!body) return '';
        const oMath = `<m:oMath>${body}</m:oMath>`;
        return isDisplay ? `<m:oMathPara>${oMath}</m:oMathPara>` : oMath;
    }

    function latexToOmml(tex, isDisplay) {
        const cleanTex = String(tex || '').trim();
        if (!cleanTex) return '';
        if (typeof katex !== 'undefined' && typeof katex.renderToString === 'function') {
            try {
                const mathml = katex.renderToString(cleanTex, { output: 'mathml', throwOnError: false, strict: false });
                const omml = mathmlToOmml(mathml, isDisplay);
                if (omml) return omml;
            } catch (e) {
                console.warn('KaTeX->OMML fallback:', e);
            }
        }
        return `<m:oMath>${ommlRun(cleanTex, true)}</m:oMath>`;
    }

    // -------------------------------------------------------------------------
    // 2. SVG / Image -> PNG Bytes for Word Media
    // -------------------------------------------------------------------------
    function base64ToUint8(b64) {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes;
    }

    async function svgMarkupToPng(svgMarkup) {
        try {
            const tmp = document.createElement('div');
            tmp.innerHTML = svgMarkup.trim();
            const svgEl = tmp.querySelector('svg');
            if (!svgEl) return null;
            if (!svgEl.getAttribute('xmlns')) svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

            let w = parseFloat(svgEl.getAttribute('width')) || 0;
            let h = parseFloat(svgEl.getAttribute('height')) || 0;
            const vb = (svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
            if ((!w || !h) && vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
                w = w || vb[2];
                h = h || vb[3];
            }
            w = Math.max(80, Math.min(1200, w || 360));
            h = Math.max(60, Math.min(1000, h || 240));
            svgEl.setAttribute('width', String(w));
            svgEl.setAttribute('height', String(h));

            const serialized = new XMLSerializer().serializeToString(svgEl);
            const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            try {
                const img = await loadImage(url);
                const scale = 3; // ~300 DPI crispness
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(w * scale);
                canvas.height = Math.round(h * scale);
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const pngDataUrl = canvas.toDataURL('image/png');
                return { bytes: base64ToUint8(pngDataUrl.split(',')[1]), widthPx: w, heightPx: h };
            } finally {
                URL.revokeObjectURL(url);
            }
        } catch (e) {
            console.warn('svgMarkupToPng error:', e);
            return null;
        }
    }

    function loadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
        });
    }

    async function imgSrcToPng(src) {
        try {
            const img = await loadImage(src);
            const w = img.naturalWidth || img.width || 320;
            const h = img.naturalHeight || img.height || 200;
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            const pngDataUrl = canvas.toDataURL('image/png');
            return { bytes: base64ToUint8(pngDataUrl.split(',')[1]), widthPx: w, heightPx: h };
        } catch (e) {
            console.warn('imgSrcToPng error:', src, e);
            return null;
        }
    }

    function buildDrawingRunXml(rId, docPrId, widthPx, heightPx) {
        // Max width 14.5 cm (5220000 EMU), max height 7.5 cm (2700000 EMU)
        const EMU_PER_PX = 9525;
        let cx = Math.round(widthPx * EMU_PER_PX);
        let cy = Math.round(heightPx * EMU_PER_PX);
        const maxCx = 5220000;
        const maxCy = 2700000;
        const ratio = Math.min(1, maxCx / cx, maxCy / cy);
        cx = Math.round(cx * ratio);
        cy = Math.round(cy * ratio);
        return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${docPrId}" name="Picture ${docPrId}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="image${docPrId}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    }

    // -------------------------------------------------------------------------
    // 3. Rich Text + LaTeX -> WordprocessingML Runs & Paragraphs
    // -------------------------------------------------------------------------
    function makeTextRun(text, fmt) {
        if (!text) return '';
        const f = fmt || {};
        let rPr = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';
        if (f.bold) rPr += '<w:b/>';
        if (f.italic) rPr += '<w:i/>';
        if (f.underline) rPr += '<w:u w:val="single"/>';
        if (f.color) rPr += `<w:color w:val="${f.color}"/>`;
        if (f.sz) rPr += `<w:sz w:val="${f.sz}"/><w:szCs w:val="${f.sz}"/>`;
        if (f.vertAlign) rPr += `<w:vertAlign w:val="${f.vertAlign}"/>`;
        return `<w:r><w:rPr>${rPr}</w:rPr><w:t xml:space="preserve">${escXml(text)}</w:t></w:r>`;
    }

    function splitTextAndLatex(text, fmt) {
        const s = String(text || '');
        if (!s) return '';
        // Match $$...$$, \[...\], $...$, \(...\)
        const re = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$(?:\\.|[^$\n])+?\$|\\\([\s\S]+?\\\))/g;
        let out = '';
        let last = 0;
        let m;
        while ((m = re.exec(s)) !== null) {
            if (m.index > last) {
                out += makeTextRun(s.slice(last, m.index), fmt);
            }
            const raw = m[0];
            let tex = raw;
            let isDisplay = false;
            if (raw.startsWith('$$')) { tex = raw.slice(2, -2); isDisplay = true; }
            else if (raw.startsWith('\\[')) { tex = raw.slice(2, -2); isDisplay = true; }
            else if (raw.startsWith('\\(')) { tex = raw.slice(2, -2); }
            else if (raw.startsWith('$')) { tex = raw.slice(1, -1); }
            out += latexToOmml(tex, false); // keep inline inside paragraph
            last = re.lastIndex;
        }
        if (last < s.length) {
            out += makeTextRun(s.slice(last), fmt);
        }
        return out;
    }

    function inlineHtmlToRuns(html, baseFmt) {
        const cleaned = String(html || '')
            .replace(/\r\n/g, '\n')
            .replace(/<br\s*\/?>/gi, '\n');

        // Tokenize HTML tags vs text
        const tagRe = /(<\/?(?:b|strong|i|em|u|sup|sub|span|p|div)\b[^>]*>)/gi;
        const parts = cleaned.split(tagRe);
        const fmtStack = [Object.assign({}, baseFmt || {})];
        let out = '';

        for (const part of parts) {
            if (!part) continue;
            if (part.startsWith('<')) {
                const lower = part.toLowerCase();
                if (lower.startsWith('</')) {
                    if (fmtStack.length > 1) fmtStack.pop();
                } else {
                    const top = Object.assign({}, fmtStack[fmtStack.length - 1]);
                    if (/^<(?:b|strong)\b/.test(lower)) top.bold = true;
                    else if (/^<(?:i|em)\b/.test(lower)) top.italic = true;
                    else if (/^<u\b/.test(lower)) top.underline = true;
                    else if (/^<sup\b/.test(lower)) top.vertAlign = 'superscript';
                    else if (/^<sub\b/.test(lower)) top.vertAlign = 'subscript';
                    fmtStack.push(top);
                }
            } else {
                const text = decodeHtmlEntities(part.replace(/<[^>]+>/g, ''));
                const lines = text.split('\n');
                const curFmt = fmtStack[fmtStack.length - 1];
                lines.forEach((line, idx) => {
                    if (idx > 0) out += '<w:r><w:br/></w:r>';
                    if (line) out += splitTextAndLatex(line, curFmt);
                });
            }
        }
        return out;
    }

    async function htmlTableToWordTable(tableHtml) {
        const wrap = document.createElement('div');
        wrap.innerHTML = tableHtml;
        const tbl = wrap.querySelector('table');
        if (!tbl) return '';
        const trs = Array.from(tbl.querySelectorAll('tr'));
        if (!trs.length) return '';

        const rowsXml = trs.map(tr => {
            const cells = Array.from(tr.children).filter(c => c.tagName === 'TD' || c.tagName === 'TH');
            const cellsXml = cells.map(td => {
                const isTh = td.tagName === 'TH';
                const runs = inlineHtmlToRuns(td.innerHTML, { bold: isTh });
                return `<w:tc><w:tcPr><w:tcMar><w:top w:w="60" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="0"/></w:pPr>${runs || makeTextRun('', {})}</w:p></w:tc>`;
            }).join('');
            return `<w:tr>${cellsXml}</w:tr>`;
        }).join('');

        return `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:jc w:val="center"/><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="94A3B8"/><w:left w:val="single" w:sz="4" w:space="0" w:color="94A3B8"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="94A3B8"/><w:right w:val="single" w:sz="4" w:space="0" w:color="94A3B8"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/></w:tblBorders></w:tblPr>${rowsXml}</w:tbl>`;
    }

    async function richHtmlToDocxBlocks(rawHtml, leadRunsXml, mediaCtx, onProgress) {
        const html = String(rawHtml || '').trim();
        const blocks = [];
        // Split out <table...>...</table>, <svg...>... </svg>, <img ...>, <figure...>... </figure>
        const blockRe = /(<figure\b[^>]*>[\s\S]*?<\/figure>|<table\b[^>]*>[\s\S]*?<\/table>|<svg\b[^>]*>[\s\S]*?<\/svg>|<img\b[^>]*\/?>)/gi;
        const segments = html.split(blockRe);
        let usedLead = false;

        for (const seg of segments) {
            if (!seg || !seg.trim()) continue;
            const lower = seg.trim().toLowerCase();

            if (lower.startsWith('<table')) {
                if (!usedLead && leadRunsXml) {
                    blocks.push(`<w:p><w:pPr><w:spacing w:before="80" w:after="60"/></w:pPr>${leadRunsXml}</w:p>`);
                    usedLead = true;
                }
                blocks.push(await htmlTableToWordTable(seg));
                continue;
            }

            if (lower.startsWith('<svg') || lower.startsWith('<img') || lower.startsWith('<figure')) {
                if (!usedLead && leadRunsXml) {
                    blocks.push(`<w:p><w:pPr><w:spacing w:before="80" w:after="60"/></w:pPr>${leadRunsXml}</w:p>`);
                    usedLead = true;
                }
                let png = null;
                const svgMatch = seg.match(/<svg\b[\s\S]*?<\/svg>/i);
                const imgMatch = seg.match(/<img\b[^>]*src=["']([^"']+)["'][^>]*>/i);
                if (svgMatch) png = await svgMarkupToPng(svgMatch[0]);
                else if (imgMatch) png = await imgSrcToPng(imgMatch[1]);
                if (png && mediaCtx) {
                    const rId = mediaCtx.addPng(png.bytes);
                    blocks.push(`<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="60" w:after="60"/></w:pPr>${buildDrawingRunXml(rId, mediaCtx.nextDocPrId(), png.widthPx, png.heightPx)}</w:p>`);
                    if (onProgress) onProgress();
                }
                continue;
            }

            // Text / inline HTML: split by <p> or <div> blocks if present
            const paras = seg.split(/<\/?(?:p|div)\b[^>]*>/gi).map(p => p.trim()).filter(Boolean);
            for (const p of paras) {
                const runs = inlineHtmlToRuns(p, {});
                if (!runs && usedLead) continue;
                const prefix = !usedLead && leadRunsXml ? leadRunsXml : '';
                usedLead = true;
                blocks.push(`<w:p><w:pPr><w:spacing w:before="60" w:after="60" w:line="276" w:lineRule="auto"/></w:pPr>${prefix}${runs}</w:p>`);
            }
        }

        if (!usedLead && leadRunsXml) {
            blocks.push(`<w:p><w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr>${leadRunsXml}</w:p>`);
        }
        return blocks.join('');
    }

    // -------------------------------------------------------------------------
    // 4. Question Normalization & Options Table (4 / 2 / 1 cols)
    // -------------------------------------------------------------------------
    function estimateOptionVisualLength(rawOpt) {
        const raw = (typeof rawOpt === 'object' && rawOpt !== null) ? (rawOpt.text || '') : String(rawOpt || '');
        let s = raw.replace(/^#?\s*([A-D])[\.\:\)]\s*/i, '').trim().replace(/<[^>]+>/g, ' ');
        s = s.replace(/\\d?frac\s*\{([^\{\}]*)\}\s*\{([^\{\}]*)\}/g, (_, a, b) => 'x'.repeat(Math.max(a.length, b.length) + 2))
             .replace(/\\sqrt(?:\[[^\]]*\])?\s*\{([^\{\}]*)\}/g, (_, a) => 'x'.repeat(a.length + 2))
             .replace(/\\[a-zA-Z]+/g, 'x')
             .replace(/[\$\{\}\\]/g, '')
             .replace(/\s+/g, ' ').trim();
        return s.length;
    }

    function chooseOptionsCols(options) {
        if (!Array.isArray(options) || !options.length) return 1;
        let maxLen = 0;
        for (const opt of options) {
            const raw = (typeof opt === 'object' && opt !== null) ? (opt.text || '') : String(opt || '');
            if (/<(?:img|svg|figure|table|br|p|div)\b/i.test(raw) || /\n/.test(raw) || /\$\$/.test(raw) || /\\begin\{/.test(raw)) return 1;
            const len = estimateOptionVisualLength(raw);
            if (len > maxLen) maxLen = len;
        }
        if (maxLen <= 12) return 4;
        if (maxLen <= 44) return 2;
        return 1;
    }

    function normalizeQuestion(q) {
        let opts = q.options;
        if (typeof opts === 'string') {
            try { opts = JSON.parse(opts); } catch (_) { opts = []; }
        }
        if (!Array.isArray(opts)) opts = [];
        const qType = q.question_type || 'multiple_choice';
        return {
            id: q.id,
            type: qType,
            text: q.question || q.question_text || '',
            options: opts,
            correctOption: q.correct_option,
            explanation: q.explanation || '',
            tikzCode: q.tikz_code || '',
            svgCode: q.svg_code || '',
            fallbackUrl: q.fallback_image_url || ''
        };
    }

    function getCorrectMcIndex(nq) {
        if (typeof nq.correctOption === 'number') return nq.correctOption;
        const s = String(nq.correctOption ?? '').trim().toUpperCase();
        const map = { A: 0, B: 1, C: 2, D: 3, '0': 0, '1': 1, '2': 2, '3': 3 };
        if (map[s] !== undefined) return map[s];
        const idx = nq.options.findIndex(o => typeof o === 'object' && o && (o.is_correct === true || o.is_correct === 'true'));
        return idx >= 0 ? idx : -1;
    }

    function getCorrectTfArray(nq) {
        return nq.options.map((it, idx) => {
            if (typeof it === 'object' && it && it.is_correct !== undefined) return it.is_correct === true || it.is_correct === 'true';
            if (Array.isArray(nq.correctOption)) return nq.correctOption[idx] === 1 || nq.correctOption[idx] === true;
            return false;
        });
    }

    function getShortAnswerText(nq) {
        if (nq.options && nq.options[0] !== undefined && nq.options[0] !== '') {
            return typeof nq.options[0] === 'object' ? (nq.options[0].text || '') : String(nq.options[0]);
        }
        return nq.correctOption !== undefined && nq.correctOption !== null ? String(nq.correctOption) : '';
    }

    function buildBorderlessOptionsTable(nq, highlightCorrect, highlightStyle) {
        const cols = chooseOptionsCols(nq.options);
        const correctIdx = highlightCorrect ? getCorrectMcIndex(nq) : -1;
        const letters = ['A', 'B', 'C', 'D'];
        // Total content width on A4 (11906 - 2040 = 9866 dxa)
        const totalW = 9860;
        const colW = Math.floor(totalW / cols);

        const cells = nq.options.slice(0, 4).map((opt, idx) => {
            const raw = (typeof opt === 'object' && opt !== null) ? (opt.text || '') : String(opt || '');
            const clean = raw.replace(/^#?\s*([A-D])[\.\:\)]\s*/i, '').trim();
            const isCorr = idx === correctIdx;
            const lblFmt = isCorr
                ? (highlightStyle === 'underline' ? { bold: true, underline: true } : { bold: true, color: 'DC2626' })
                : { bold: true };
            const runs = makeTextRun(letters[idx] + '. ', lblFmt) + inlineHtmlToRuns(clean, isCorr && highlightStyle === 'red' ? { color: 'DC2626' } : {});
            return `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/><w:tcMar><w:top w:w="30" w:type="dxa"/><w:bottom w:w="30" w:type="dxa"/><w:left w:w="60" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:before="20" w:after="20"/></w:pPr>${runs}</w:p></w:tc>`;
        });

        const rows = [];
        for (let i = 0; i < cells.length; i += cols) {
            const slice = cells.slice(i, i + cols);
            while (slice.length < cols) slice.push(`<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/></w:tcPr><w:p/></w:tc>`);
            rows.push(`<w:tr>${slice.join('')}</w:tr>`);
        }

        const gridCols = Array.from({ length: cols }, () => `<w:gridCol w:w="${colW}"/>`).join('');
        return `<w:tbl><w:tblPr><w:tblW w:w="${totalW}" w:type="dxa"/><w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders></w:tblPr><w:tblGrid>${gridCols}</w:tblGrid>${rows.join('')}</w:tbl>`;
    }

    // -------------------------------------------------------------------------
    // 5. OOXML Document Builder & JSZip Packaging
    // -------------------------------------------------------------------------
    function buildStylesXml() {
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="${W_NS}">
  <w:docDefaults>
    <w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault>
    <w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
</w:styles>`;
    }

    function buildContentTypesXml(mediaCount) {
        const pngDefault = mediaCount > 0 ? '<Default Extension="png" ContentType="image/png"/>' : '';
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  ${pngDefault}
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;
    }

    function buildRootRelsXml() {
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
    }

    function buildDocRelsXml(mediaList) {
        const mediaRels = mediaList.map(m =>
            `<Relationship Id="${m.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.filename}"/>`
        ).join('');
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  ${mediaRels}
</Relationships>`;
    }

    function buildAnswerKeyXml(items) {
        if (!items.length) return '';
        let xml = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
        xml += `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="80" w:after="120"/></w:pPr>${makeTextRun('BẢNG ĐÁP ÁN', { bold: true, sz: 26 })}</w:p>`;

        const mc = items.filter(x => x.nq.type === 'multiple_choice');
        const tf = items.filter(x => x.nq.type === 'true_false');
        const sa = items.filter(x => x.nq.type === 'short_answer');
        const letters = ['A', 'B', 'C', 'D'];

        if (mc.length) {
            xml += `<w:p><w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr>${makeTextRun('Trắc nghiệm nhiều phương án:', { bold: true })}</w:p>`;
            const cols = Math.min(10, mc.length);
            const colW = Math.floor(9860 / cols);
            const rows = [];
            for (let i = 0; i < mc.length; i += cols) {
                const slice = mc.slice(i, i + cols);
                const hdr = slice.map(x => `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/><w:shd w:val="clear" w:fill="EEF2FF"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="20" w:after="20"/></w:pPr>${makeTextRun('Câu ' + x.num, { bold: true, sz: 20 })}</w:p></w:tc>`).join('');
                const ans = slice.map(x => {
                    const idx = getCorrectMcIndex(x.nq);
                    return `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="20" w:after="20"/></w:pPr>${makeTextRun(idx >= 0 ? letters[idx] : '—', { bold: true, color: 'DC2626', sz: 22 })}</w:p></w:tc>`;
                }).join('');
                rows.push(`<w:tr>${hdr}</w:tr><w:tr>${ans}</w:tr>`);
            }
            xml += `<w:tbl><w:tblPr><w:tblW w:w="9860" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="94A3B8"/><w:left w:val="single" w:sz="4" w:color="94A3B8"/><w:bottom w:val="single" w:sz="4" w:color="94A3B8"/><w:right w:val="single" w:sz="4" w:color="94A3B8"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders></w:tblPr>${rows.join('')}</w:tbl>`;
        }

        if (tf.length) {
            xml += `<w:p><w:pPr><w:spacing w:before="100" w:after="60"/></w:pPr>${makeTextRun('Trắc nghiệm đúng sai:', { bold: true })}</w:p>`;
            tf.forEach(x => {
                const arr = getCorrectTfArray(x.nq);
                const lbls = ['a', 'b', 'c', 'd'];
                const txt = arr.map((v, i) => `${lbls[i]}) ${v ? 'Đúng' : 'Sai'}`).join('   |   ');
                xml += `<w:p><w:pPr><w:spacing w:before="20" w:after="20"/></w:pPr>${makeTextRun(`Câu ${x.num}: `, { bold: true })}${makeTextRun(txt, { color: 'DC2626' })}</w:p>`;
            });
        }

        if (sa.length) {
            xml += `<w:p><w:pPr><w:spacing w:before="100" w:after="60"/></w:pPr>${makeTextRun('Trả lời ngắn:', { bold: true })}</w:p>`;
            sa.forEach(x => {
                const val = getShortAnswerText(x.nq);
                xml += `<w:p><w:pPr><w:spacing w:before="20" w:after="20"/></w:pPr>${makeTextRun(`Câu ${x.num}: `, { bold: true })}${splitTextAndLatex(val || '—', { bold: true, color: 'DC2626' })}</w:p>`;
            });
        }
        return xml;
    }

    async function exportQuestionsToDocx(rawQuestions, opts) {
        if (typeof JSZip === 'undefined') throw new Error('Thiếu thư viện JSZip (js/jszip.min.js).');
        const options = Object.assign({
            title: 'ĐỀ LUYỆN TẬP TOÁN',
            subtitle: '',
            duration: '',
            includeStudentInfo: true,
            mode: 'exam_with_key', // 'exam_only' | 'exam_with_key' | 'exam_with_solutions'
            groupByType: true,
            highlightStyle: 'red'  // 'red' | 'underline'
        }, opts || {});

        const mediaList = [];
        let docPrCounter = 1;
        const mediaCtx = {
            addPng(bytes) {
                const idx = mediaList.length + 1;
                const filename = `image${idx}.png`;
                const rId = `rId${10 + idx}`;
                mediaList.push({ rId, filename, bytes });
                return rId;
            },
            nextDocPrId() { return docPrCounter++; }
        };

        const normalized = (rawQuestions || []).map(normalizeQuestion);
        let orderedGroups = [];
        if (options.groupByType) {
            const mc = normalized.filter(q => q.type === 'multiple_choice');
            const tf = normalized.filter(q => q.type === 'true_false');
            const sa = normalized.filter(q => q.type === 'short_answer');
            if (mc.length) orderedGroups.push({ heading: 'PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn.', list: mc });
            if (tf.length) orderedGroups.push({ heading: 'PHẦN II. Câu trắc nghiệm đúng sai.', list: tf });
            if (sa.length) orderedGroups.push({ heading: 'PHẦN III. Câu trắc nghiệm trả lời ngắn.', list: sa });
        } else {
            orderedGroups.push({ heading: '', list: normalized });
        }

        let bodyXml = '';
        if (options.subtitle) {
            bodyXml += `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="40"/></w:pPr>${makeTextRun(options.subtitle, { bold: true, sz: 24 })}</w:p>`;
        }
        bodyXml += `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="40" w:after="40"/></w:pPr>${makeTextRun(options.title || 'ĐỀ LUYỆN TẬP TOÁN', { bold: true, sz: 28 })}</w:p>`;
        if (options.duration) {
            bodyXml += `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="60"/></w:pPr>${makeTextRun('Thời gian làm bài: ' + options.duration, { italic: true, sz: 22 })}</w:p>`;
        }
        if (options.includeStudentInfo) {
            bodyXml += `<w:p><w:pPr><w:spacing w:before="40" w:after="120"/></w:pPr>${makeTextRun('Họ và tên học sinh: ........................................................................   Lớp: ...................', {})}</w:p>`;
        }

        const keyItems = [];
        let qNum = 1;
        const showSolutions = options.mode === 'exam_with_solutions';

        for (const grp of orderedGroups) {
            if (grp.heading) {
                bodyXml += `<w:p><w:pPr><w:spacing w:before="140" w:after="80"/></w:pPr>${makeTextRun(grp.heading, { bold: true, sz: 24 })}</w:p>`;
            }
            for (const nq of grp.list) {
                const curNum = qNum++;
                keyItems.push({ num: curNum, nq });

                const lead = makeTextRun(`Câu ${curNum}. `, { bold: true });
                bodyXml += await richHtmlToDocxBlocks(nq.text, lead, mediaCtx, options.onProgress);

                // Nếu câu có tikz_code/svg_code/fallbackUrl riêng (chưa nhúng trong text)
                const hasInlineMedia = /<(?:svg|img|figure)\b/i.test(nq.text);
                if (!hasInlineMedia && (nq.tikzCode || nq.svgCode || nq.fallbackUrl)) {
                    let diagHtml = '';
                    if (nq.svgCode) diagHtml = nq.svgCode;
                    else if (typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.render === 'function') {
                        diagHtml = TikZRenderer.render({ tikzCode: nq.tikzCode, svgCode: nq.svgCode, fallbackUrl: nq.fallbackUrl, showToggle: false });
                    } else if (nq.fallbackUrl) {
                        diagHtml = `<img src="${nq.fallbackUrl}">`;
                    }
                    if (diagHtml) {
                        bodyXml += await richHtmlToDocxBlocks(diagHtml, '', mediaCtx, options.onProgress);
                    }
                }

                if (nq.type === 'multiple_choice' && nq.options.length) {
                    bodyXml += buildBorderlessOptionsTable(nq, showSolutions, options.highlightStyle);
                } else if (nq.type === 'true_false' && nq.options.length) {
                    const lbls = ['a', 'b', 'c', 'd'];
                    const tfCorrect = getCorrectTfArray(nq);
                    for (let i = 0; i < nq.options.length; i++) {
                        const raw = typeof nq.options[i] === 'object' ? (nq.options[i].text || '') : String(nq.options[i] || '');
                        const clean = raw.replace(/^[a-d][\.\)]\s*/i, '').trim();
                        const corrTag = showSolutions ? makeTextRun(` (${tfCorrect[i] ? 'Đúng' : 'Sai'})`, { bold: true, color: 'DC2626' }) : '';
                        bodyXml += `<w:p><w:pPr><w:ind w:left="360"/><w:spacing w:before="20" w:after="20"/></w:pPr>${makeTextRun(`${lbls[i]}) `, { bold: true })}${inlineHtmlToRuns(clean, {})}${corrTag}</w:p>`;
                    }
                } else if (nq.type === 'short_answer' && showSolutions) {
                    const ans = getShortAnswerText(nq);
                    bodyXml += `<w:p><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr>${makeTextRun('Đáp số: ', { bold: true, color: 'DC2626' })}${splitTextAndLatex(ans || '—', { bold: true, color: 'DC2626' })}</w:p>`;
                }

                if (showSolutions && nq.explanation) {
                    bodyXml += await richHtmlToDocxBlocks(nq.explanation, makeTextRun('Lời giải: ', { bold: true, italic: true }), mediaCtx, options.onProgress);
                }
            }
        }

        if (options.mode === 'exam_with_key' || options.mode === 'exam_with_solutions') {
            bodyXml += buildAnswerKeyXml(keyItems);
        }

        const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="${W_NS}" xmlns:m="${M_NS}" xmlns:r="${R_NS}" xmlns:wp="${WP_NS}" xmlns:a="${A_NS}" xmlns:pic="${PIC_NS}">
  <w:body>
    ${bodyXml}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="850" w:right="1020" w:bottom="850" w:left="1020" w:header="425" w:footer="425" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

        const zip = new JSZip();
        zip.file('[Content_Types].xml', buildContentTypesXml(mediaList.length));
        zip.folder('_rels').file('.rels', buildRootRelsXml());
        const word = zip.folder('word');
        word.file('document.xml', documentXml);
        word.file('styles.xml', buildStylesXml());
        word.folder('_rels').file('document.xml.rels', buildDocRelsXml(mediaList));
        if (mediaList.length) {
            const media = word.folder('media');
            mediaList.forEach(m => media.file(m.filename, m.bytes));
        }

        const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        if (typeof document !== 'undefined') {
            const safeName = (options.title || 'de-thi-toan').replace(/[\\/:*?"<>|]+/g, '_').trim().slice(0, 80) || 'de-thi-toan';
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `${safeName}.docx`;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        }
        return { blob, mediaCount: mediaList.length, questionCount: normalized.length, documentXml };
    }

    // -------------------------------------------------------------------------
    // 6. Lazy-Mounted Export Configuration Modal
    // -------------------------------------------------------------------------
    let modalQuestions = [];

    function ensureModalMounted() {
        if (typeof document === 'undefined' || document.getElementById('docxExportModal')) return;
        const html = `
        <div id="docxExportModal" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.5);z-index:9999;align-items:center;justify-content:center;padding:16px;font-family:'Be Vietnam Pro',sans-serif;">
            <div style="background:#fff;border-radius:14px;width:100%;max-width:500px;padding:20px;box-shadow:0 20px 50px rgba(15,23,42,0.2);max-height:92vh;overflow-y:auto;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                    <h3 style="margin:0;font-size:1.05rem;font-weight:800;color:#0F172A;"><i class="fa-solid fa-file-word" style="color:#2563EB;margin-right:6px;"></i> Xuất đề ra file Word (.docx)</h3>
                    <button type="button" id="docxExpClose" style="border:none;background:none;font-size:1.25rem;cursor:pointer;color:#64748B;">&times;</button>
                </div>
                <div id="docxExpCount" style="font-size:0.8rem;font-weight:700;color:#4338CA;background:#EEF2FF;padding:5px 10px;border-radius:8px;margin-bottom:12px;"></div>

                <label style="display:block;font-size:0.78rem;font-weight:700;color:#475569;margin-bottom:4px;">Tiêu đề đề thi</label>
                <input id="docxExpTitle" type="text" style="width:100%;padding:7px 10px;border:1px solid #CBD5E1;border-radius:8px;font-size:0.85rem;box-sizing:border-box;margin-bottom:10px;">

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
                    <div>
                        <label style="display:block;font-size:0.78rem;font-weight:700;color:#475569;margin-bottom:4px;">Đơn vị / Phụ đề</label>
                        <input id="docxExpSubtitle" type="text" placeholder="VD: TRUNG TÂM TOÁN SMART" style="width:100%;padding:7px 10px;border:1px solid #CBD5E1;border-radius:8px;font-size:0.82rem;box-sizing:border-box;">
                    </div>
                    <div>
                        <label style="display:block;font-size:0.78rem;font-weight:700;color:#475569;margin-bottom:4px;">Thời gian làm bài</label>
                        <input id="docxExpDuration" type="text" placeholder="VD: 45 phút" style="width:100%;padding:7px 10px;border:1px solid #CBD5E1;border-radius:8px;font-size:0.82rem;box-sizing:border-box;">
                    </div>
                </div>

                <label style="display:block;font-size:0.78rem;font-weight:700;color:#475569;margin-bottom:5px;">Nội dung xuất</label>
                <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:10px;font-size:0.82rem;">
                    <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="radio" name="docxExpMode" value="exam_only"> Chỉ đề thi (phát học sinh)</label>
                    <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="radio" name="docxExpMode" value="exam_with_key" checked> Đề thi + Bảng đáp án cuối trang</label>
                    <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="radio" name="docxExpMode" value="exam_with_solutions"> Đề thi + Lời giải chi tiết + Đáp án</label>
                </div>

                <div id="docxExpHighlightWrap" style="display:none;margin-bottom:10px;padding:7px 10px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;font-size:0.8rem;">
                    <span style="font-weight:700;color:#475569;margin-right:8px;">Đánh dấu đáp án đúng:</span>
                    <label style="margin-right:10px;cursor:pointer;"><input type="radio" name="docxExpHighlight" value="red" checked> Tô đỏ đậm</label>
                    <label style="cursor:pointer;"><input type="radio" name="docxExpHighlight" value="underline"> Gạch chân</label>
                </div>

                <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;font-size:0.81rem;color:#334155;">
                    <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="docxExpGroup" checked> Tự động chia Phần I – II – III chuẩn Bộ GD 2025</label>
                    <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="docxExpStudentLine" checked> Thêm dòng Họ tên học sinh &amp; Lớp</label>
                </div>

                <div id="docxExpStatus" style="display:none;font-size:0.8rem;color:#4338CA;margin-bottom:10px;font-weight:600;"></div>

                <div style="display:flex;justify-content:flex-end;gap:8px;">
                    <button type="button" id="docxExpCancel" style="padding:7px 14px;border-radius:8px;border:1px solid #CBD5E1;background:#fff;font-weight:700;font-size:0.82rem;cursor:pointer;">Hủy</button>
                    <button type="button" id="docxExpRun" style="padding:7px 16px;border-radius:8px;border:none;background:#4F46E5;color:#fff;font-weight:700;font-size:0.82rem;cursor:pointer;"><i class="fa-solid fa-download" style="margin-right:5px;"></i> Xuất file Word (.docx)</button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);

        const close = () => { document.getElementById('docxExportModal').style.display = 'none'; };
        document.getElementById('docxExpClose').onclick = close;
        document.getElementById('docxExpCancel').onclick = close;
        document.querySelectorAll('input[name="docxExpMode"]').forEach(r => {
            r.onchange = () => {
                const m = document.querySelector('input[name="docxExpMode"]:checked')?.value;
                document.getElementById('docxExpHighlightWrap').style.display = m === 'exam_with_solutions' ? 'block' : 'none';
            };
        });
        document.getElementById('docxExpRun').onclick = async () => {
            const btn = document.getElementById('docxExpRun');
            const st = document.getElementById('docxExpStatus');
            btn.disabled = true;
            st.style.display = 'block';
            st.textContent = 'Đang chuyển công thức & hình vẽ sang Word...';
            try {
                await exportQuestionsToDocx(modalQuestions, {
                    title: document.getElementById('docxExpTitle').value.trim() || 'Đề luyện tập Toán',
                    subtitle: document.getElementById('docxExpSubtitle').value.trim(),
                    duration: document.getElementById('docxExpDuration').value.trim(),
                    includeStudentInfo: document.getElementById('docxExpStudentLine').checked,
                    groupByType: document.getElementById('docxExpGroup').checked,
                    mode: document.querySelector('input[name="docxExpMode"]:checked')?.value || 'exam_with_key',
                    highlightStyle: document.querySelector('input[name="docxExpHighlight"]:checked')?.value || 'red'
                });
                close();
            } catch (e) {
                alert('Lỗi xuất file Word: ' + (e.message || e));
            } finally {
                btn.disabled = false;
                st.style.display = 'none';
            }
        };
    }

    function openExportModal(questions, defaults) {
        if (!Array.isArray(questions) || !questions.length) {
            alert('Chưa có câu hỏi nào được chọn để xuất Word!');
            return;
        }
        ensureModalMounted();
        modalQuestions = questions;
        document.getElementById('docxExpCount').textContent = `Đã chọn ${questions.length} câu hỏi · Khổ A4, Times New Roman 12pt, Equation chuẩn Word`;
        document.getElementById('docxExpTitle').value = (defaults && defaults.title) || 'Đề luyện tập Toán';
        document.getElementById('docxExpStatus').style.display = 'none';
        document.getElementById('docxExportModal').style.display = 'flex';
    }

    const DocxExporter = { openExportModal, exportQuestionsToDocx, latexToOmml, mathmlToOmml };
    global.DocxExporter = DocxExporter;
    if (typeof module !== 'undefined' && module.exports) module.exports = DocxExporter;
})(typeof window !== 'undefined' ? window : globalThis);
