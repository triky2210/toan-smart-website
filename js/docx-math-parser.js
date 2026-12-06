/**
 * docx-math-parser.js
 * Bộ giải mã file Word (.docx) chuyên dụng cho đề thi Toán học - Toán Smart
 * Hỗ trợ:
 * - Trích xuất ảnh sơ đồ, đồ thị nhúng trong file (.png, .jpg, .jpeg, .gif, .wmf)
 * - Chuyển đổi Equation Office Math (OMML) sang KaTeX LaTeX (\frac, \sqrt, \int, \vec, ...)
 * - Nhận diện định dạng gạch chân <u> để xác định đáp án đúng
 * - Nhận diện ký tự '#' để cố định vị trí phương án khi xáo trộn đề
 * - Phân loại 3 dạng câu hỏi chuẩn Bộ GD&ĐT:
 *   1. multiple_choice (Trắc nghiệm 4 lựa chọn)
 *   2. true_false (Trắc nghiệm Đúng/Sai 4 ý a, b, c, d)
 *   3. short_answer (Trắc nghiệm trả lời ngắn [[đáp án]])
 * - Nhận diện mức độ nhận thức: [NB], [TH], [VD], [VDC] (mặc định NB)
 * - Hỗ trợ trường Dạng bài / Chuyên đề (skill_tag)
 */

(function (global) {
    'use strict';

    const DocxMathParser = {};

    // 1. CHUYỂN ĐỔI OFFICE MATH (OMML) SANG LATEX
    function ommlToLatex(node) {
        if (!node) return '';
        let result = '';
        const children = node.childNodes;

        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            if (child.nodeType === 3) { // Text node
                result += child.nodeValue;
                continue;
            }
            if (child.nodeType !== 1) continue;

            const localName = child.localName || child.nodeName.split(':').pop();

            switch (localName) {
                case 'f': { // Phân số
                    const num = findSubNode(child, 'num');
                    const den = findSubNode(child, 'den');
                    result += `\\frac{${ommlToLatex(num)}}{${ommlToLatex(den)}}`;
                    break;
                }
                case 'rad': { // Căn thức
                    const deg = findSubNode(child, 'deg');
                    const e = findSubNode(child, 'e');
                    const degText = ommlToLatex(deg).trim();
                    if (degText) {
                        result += `\\sqrt[${degText}]{${ommlToLatex(e)}}`;
                    } else {
                        result += `\\sqrt{${ommlToLatex(e)}}`;
                    }
                    break;
                }
                case 'sSup': { // Số mũ
                    const e = findSubNode(child, 'e');
                    const sup = findSubNode(child, 'sup');
                    result += `{${ommlToLatex(e)}}^{${ommlToLatex(sup)}}`;
                    break;
                }
                case 'sSub': { // Chỉ số dưới
                    const e = findSubNode(child, 'e');
                    const sub = findSubNode(child, 'sub');
                    result += `{${ommlToLatex(e)}}_{${ommlToLatex(sub)}}`;
                    break;
                }
                case 'sSubSup': { // Chỉ số trên và dưới đồng thời
                    const e = findSubNode(child, 'e');
                    const sub = findSubNode(child, 'sub');
                    const sup = findSubNode(child, 'sup');
                    result += `{${ommlToLatex(e)}}_{${ommlToLatex(sub)}}^{${ommlToLatex(sup)}}`;
                    break;
                }
                case 'd': { // Dấu ngoặc, dấu trị tuyệt đối, ngoặc nhọn
                    const dPr = findSubNode(child, 'dPr');
                    let begChr = '(';
                    let endChr = ')';
                    if (dPr) {
                        const begNode = findSubNode(dPr, 'begChr');
                        if (begNode) begChr = begNode.getAttribute('m:val') || begNode.getAttribute('val') || '(';
                        const endNode = findSubNode(dPr, 'endChr');
                        if (endNode) endChr = endNode.getAttribute('m:val') || endNode.getAttribute('val') || ')';
                    }
                    let leftDelim = begChr;
                    let rightDelim = endChr;
                    if (begChr === '{') leftDelim = '\\{';
                    if (endChr === '}') rightDelim = '\\}';
                    if (!begChr) leftDelim = '.';
                    if (!endChr) rightDelim = '.';

                    const eNodes = getSubNodes(child, 'e');
                    const inner = eNodes.map(en => ommlToLatex(en)).join('; ');
                    result += `\\left${leftDelim} ${inner} \\right${rightDelim}`;
                    break;
                }
                case 'nary': { // Tích phân, Tổng sigma
                    const naryPr = findSubNode(child, 'naryPr');
                    let chr = '∫';
                    if (naryPr) {
                        const chrNode = findSubNode(naryPr, 'chr');
                        if (chrNode) chr = chrNode.getAttribute('m:val') || chrNode.getAttribute('val') || '∫';
                    }
                    const sub = findSubNode(child, 'sub');
                    const sup = findSubNode(child, 'sup');
                    const e = findSubNode(child, 'e');

                    let op = '\\int';
                    if (chr === '∑' || chr === 'Σ') op = '\\sum';
                    else if (chr === '∏' || chr === 'Π') op = '\\prod';

                    const subText = ommlToLatex(sub).trim();
                    const supText = ommlToLatex(sup).trim();
                    let opFull = op;
                    if (subText) opFull += `_{${subText}}`;
                    if (supText) opFull += `^{${supText}}`;
                    result += `${opFull} {${ommlToLatex(e)}}`;
                    break;
                }
                case 'limLow': { // Giới hạn lim
                    const lim = findSubNode(child, 'lim');
                    const e = findSubNode(child, 'e');
                    result += `\\lim_{${ommlToLatex(lim)}} {${ommlToLatex(e)}}`;
                    break;
                }
                case 'acc': { // Vectơ, mũ, gạch đầu
                    const accPr = findSubNode(child, 'accPr');
                    let chr = '→';
                    if (accPr) {
                        const chrNode = findSubNode(accPr, 'chr');
                        if (chrNode) chr = chrNode.getAttribute('m:val') || chrNode.getAttribute('val') || '→';
                    }
                    const e = findSubNode(child, 'e');
                    if (chr === '→' || chr === '⃗') {
                        result += `\\vec{${ommlToLatex(e)}}`;
                    } else if (chr === '^' || chr === '̂') {
                        result += `\\hat{${ommlToLatex(e)}}`;
                    } else if (chr === '¯' || chr === '̄') {
                        result += `\\overline{${ommlToLatex(e)}}`;
                    } else {
                        result += `\\vec{${ommlToLatex(e)}}`;
                    }
                    break;
                }
                case 'bar': { // Gạch ngang trên đầu
                    const e = findSubNode(child, 'e');
                    result += `\\overline{${ommlToLatex(e)}}`;
                    break;
                }
                case 'box':
                case 'e':
                case 'num':
                case 'den':
                case 'sup':
                case 'sub':
                case 'lim':
                case 'r': {
                    result += ommlToLatex(child);
                    break;
                }
                case 't': { // Text trong công thức
                    let text = child.textContent || '';
                    text = text.replace(/≤/g, ' \\le ')
                               .replace(/≥/g, ' \\ge ')
                               .replace(/≠/g, ' \\ne ')
                               .replace(/±/g, ' \\pm ')
                               .replace(/∈/g, ' \\in ')
                               .replace(/∉/g, ' \\notin ')
                               .replace(/⊂/g, ' \\subset ')
                               .replace(/∪/g, ' \\cup ')
                               .replace(/∩/g, ' \\cap ')
                               .replace(/∞/g, ' \\infty ')
                               .replace(/→/g, ' \\to ')
                               .replace(/⇒/g, ' \\Rightarrow ')
                               .replace(/⇔/g, ' \\Leftrightarrow ')
                               .replace(/⊥/g, ' \\perp ')
                               .replace(/[Δ∆]/g, ' \\Delta ')
                               .replace(/π/g, ' \\pi ')
                               .replace(/α/g, ' \\alpha ')
                               .replace(/β/g, ' \\beta ')
                               .replace(/γ/g, ' \\gamma ')
                               .replace(/θ/g, ' \\theta ')
                               .replace(/λ/g, ' \\lambda ')
                               .replace(/[•·]/g, ' \\cdot ')
                               .replace(/×/g, ' \\times ');
                    result += text;
                    break;
                }
                default: {
                    result += ommlToLatex(child);
                    break;
                }
            }
        }
        return result;
    }

    function findSubNode(parent, name) {
        if (!parent) return null;
        for (let i = 0; i < parent.childNodes.length; i++) {
            const child = parent.childNodes[i];
            if (child.nodeType === 1) {
                const local = child.localName || child.nodeName.split(':').pop();
                if (local === name) return child;
            }
        }
        return null;
    }

    function getSubNodes(parent, name) {
        if (!parent) return [];
        const res = [];
        for (let i = 0; i < parent.childNodes.length; i++) {
            const child = parent.childNodes[i];
            if (child.nodeType === 1) {
                const local = child.localName || child.nodeName.split(':').pop();
                if (local === name) res.push(child);
            }
        }
        return res;
    }

    // 1B. TRÍCH XUẤT CÔNG THỨC LATEX TỪ FILE WMF NHÚNG CỦA MATHTYPE (TeX Input Language\0)
    function extractLatexFromWmfBytes(uint8Array) {
        if (!uint8Array || uint8Array.length < 24) return null;
        const marker = [84, 101, 88, 32, 73, 110, 112, 117, 116, 32, 76, 97, 110, 103, 117, 97, 103, 101, 0];
        let foundIdx = -1;
        for (let i = 0; i <= uint8Array.length - marker.length; i++) {
            let match = true;
            for (let k = 0; k < marker.length; k++) {
                if (uint8Array[i + k] !== marker[k]) {
                    match = false;
                    break;
                }
            }
            if (match) {
                foundIdx = i + marker.length;
                break;
            }
        }
        if (foundIdx === -1) return null;

        let endIdx = foundIdx;
        while (endIdx < uint8Array.length && uint8Array[endIdx] !== 0) {
            endIdx++;
        }
        if (endIdx <= foundIdx) return null;

        const slice = uint8Array.subarray(foundIdx, endIdx);
        let decoded = '';
        try {
            if (typeof TextDecoder !== 'undefined') {
                decoded = new TextDecoder('utf-8', { fatal: false }).decode(slice);
            } else {
                for (let i = 0; i < slice.length; i++) decoded += String.fromCharCode(slice[i]);
            }
        } catch (e) {
            for (let i = 0; i < slice.length; i++) decoded += String.fromCharCode(slice[i]);
        }
        let tex = decoded.replace(/[\r\n]+/g, ' ').trim();
        if (tex.startsWith('$') && tex.endsWith('$') && tex.length >= 2) {
            tex = tex.slice(1, -1).trim();
        }
        return tex || null;
    }

    // 2. PARSE FILE .DOCX BẰNG JSZip
    DocxMathParser.parseFile = async function (file) {
        if (!window.JSZip) {
            throw new Error("Thư viện JSZip chưa được tải. Vui lòng kiểm tra kết nối mạng hoặc CDN JSZip.");
        }

        const zip = await JSZip.loadAsync(file);

        // Đọc relationships để map rId -> ảnh / WMF MathType trong word/media/
        const relsMap = {};
        const relsFile = zip.file("word/_rels/document.xml.rels");
        if (relsFile) {
            const relsXmlText = await relsFile.async("text");
            const parser = new DOMParser();
            const relsDoc = parser.parseFromString(relsXmlText, "text/xml");
            const relNodes = relsDoc.getElementsByTagName("Relationship");
            for (let i = 0; i < relNodes.length; i++) {
                const rId = relNodes[i].getAttribute("Id");
                const target = relNodes[i].getAttribute("Target");
                relsMap[rId] = target;
            }
        }

        // Tải các ảnh media trong file zip và trích xuất TeX từ ảnh WMF MathType
        const imageMap = {};
        const wmfLatexMap = {};
        for (const rId in relsMap) {
            const rawTarget = relsMap[rId];
            if (!rawTarget) continue;
            const normTarget = rawTarget.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
            const mediaIdx = normTarget.indexOf('media/');
            if (mediaIdx !== -1) {
                const fullPath = normTarget.startsWith('word/') ? normTarget : ('word/' + normTarget.slice(mediaIdx));
                const imgFile = zip.file(fullPath);
                if (imgFile) {
                    const ext = fullPath.split('.').pop().toLowerCase();
                    if (ext === 'wmf') {
                        const bytes = await imgFile.async("uint8array");
                        const tex = extractLatexFromWmfBytes(bytes);
                        if (tex) {
                            wmfLatexMap[rId] = tex;
                        }
                        continue;
                    }
                    let mime = "image/png";
                    if (ext === "jpg" || ext === "jpeg") mime = "image/jpeg";
                    else if (ext === "gif") mime = "image/gif";
                    else if (ext === "svg") mime = "image/svg+xml";
                    else if (ext === "webp") mime = "image/webp";
                    else if (ext === "bmp") mime = "image/bmp";

                    const base64 = await imgFile.async("base64");
                    imageMap[rId] = `data:${mime};base64,${base64}`;
                }
            }
        }

        // Đọc document.xml
        const docFile = zip.file("word/document.xml");
        if (!docFile) {
            throw new Error("File Word không hợp lệ hoặc không tìm thấy word/document.xml.");
        }

        const docXmlText = await docFile.async("text");
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(docXmlText, "text/xml");

        // Duyệt toàn bộ khối văn bản trong body
        const bodyNode = xmlDoc.getElementsByTagName("w:body")[0] || xmlDoc.querySelector("body");
        if (!bodyNode) {
            throw new Error("Không tìm thấy nội dung văn bản (w:body) trong file Word.");
        }

        const htmlBlocks = [];
        for (let i = 0; i < bodyNode.childNodes.length; i++) {
            const node = bodyNode.childNodes[i];
            if (node.nodeType !== 1) continue;
            const nodeName = node.localName || node.nodeName.split(':').pop();

            if (nodeName === 'p') {
                const pHTML = parseParagraph(node, imageMap, wmfLatexMap);
                if (pHTML && pHTML.trim()) {
                    htmlBlocks.push(pHTML.trim());
                }
            } else if (nodeName === 'tbl') {
                const tblHTML = parseTable(node, imageMap, false, wmfLatexMap);
                if (tblHTML) {
                    htmlBlocks.push(tblHTML);
                }
            }
        }

        // Phân tích danh sách các khối HTML thành danh sách câu hỏi cấu trúc 3 phần
        return parseHtmlBlocksToQuestions(htmlBlocks);
    };

    // 3. PARSE PARAGRAPH <w:p>
    function parseParagraph(pNode, imageMap, wmfLatexMap) {
        let pHtml = '';
        const appendChunk = (chunk) => {
            if (!chunk) return;
            if (pHtml.endsWith('$') && chunk.startsWith('$')) {
                pHtml += ' ';
            }
            pHtml += chunk;
        };

        for (let i = 0; i < pNode.childNodes.length; i++) {
            const child = pNode.childNodes[i];
            if (child.nodeType !== 1) continue;
            const localName = child.localName || child.nodeName.split(':').pop();

            if (localName === 'r') { // Text run
                const rHtml = parseRun(child, imageMap, wmfLatexMap);
                appendChunk(rHtml);
            } else if (localName === 'oMath' || localName === 'oMathPara') { // Word Equation
                const latex = ommlToLatex(child).trim();
                if (latex) {
                    appendChunk(` $${latex}$ `);
                }
            } else if (localName === 'hyperlink') { // Liên kết
                for (let j = 0; j < child.childNodes.length; j++) {
                    const hChild = child.childNodes[j];
                    if (hChild.nodeType === 1 && (hChild.localName || hChild.nodeName.split(':').pop()) === 'r') {
                        appendChunk(parseRun(hChild, imageMap, wmfLatexMap));
                    }
                }
            } else if (localName === 'drawing' || localName === 'pict' || localName === 'object') { // Ảnh hoặc OLE ngoài run
                appendChunk(extractImageFromNode(child, imageMap, wmfLatexMap));
            } else if (localName === 'AlternateContent') {
                const choice = findSubNode(child, 'Choice');
                const fallback = findSubNode(child, 'Fallback');
                const targetBranch = choice || fallback;
                if (targetBranch) {
                    const innerImg = extractImageFromNode(targetBranch, imageMap, wmfLatexMap);
                    if (innerImg) {
                        appendChunk(innerImg);
                    } else {
                        for (let j = 0; j < targetBranch.childNodes.length; j++) {
                            const bChild = targetBranch.childNodes[j];
                            if (bChild.nodeType === 1 && (bChild.localName || bChild.nodeName.split(':').pop()) === 'r') {
                                appendChunk(parseRun(bChild, imageMap, wmfLatexMap));
                            }
                        }
                    }
                }
            }
        }

        return pHtml;
    }

    // 4. PARSE RUN <w:r> (Xử lý chữ gạch chân, MathType OLE WMF và ảnh)
    function parseRun(rNode, imageMap, wmfLatexMap) {
        let rHtml = '';
        let isUnderlined = false;

        const rPr = findSubNode(rNode, 'rPr');
        if (rPr) {
            const uNode = findSubNode(rPr, 'u');
            if (uNode) {
                const uVal = uNode.getAttribute('w:val') || uNode.getAttribute('val');
                if (uVal !== 'none') {
                    isUnderlined = true;
                }
            }
        }

        const appendRunChunk = (chunk) => {
            if (!chunk) return;
            if (rHtml.endsWith('$') && chunk.startsWith('$')) {
                rHtml += ' ';
            }
            rHtml += chunk;
        };

        for (let i = 0; i < rNode.childNodes.length; i++) {
            const child = rNode.childNodes[i];
            if (child.nodeType !== 1) continue;
            const local = child.localName || child.nodeName.split(':').pop();

            if (local === 't') { // Chữ bình thường
                appendRunChunk(child.textContent);
            } else if (local === 'tab') {
                rHtml += '\t';
            } else if (local === 'br') {
                rHtml += '<br/>';
            } else if (local === 'drawing' || local === 'pict' || local === 'object') { // Ảnh hoặc công thức MathType OLE
                appendRunChunk(extractImageFromNode(child, imageMap, wmfLatexMap));
            } else if (local === 'AlternateContent') {
                const choice = findSubNode(child, 'Choice');
                const fallback = findSubNode(child, 'Fallback');
                const imgFromChoice = choice ? extractImageFromNode(choice, imageMap, wmfLatexMap) : '';
                const imgFromFallback = (!imgFromChoice && fallback) ? extractImageFromNode(fallback, imageMap, wmfLatexMap) : '';
                appendRunChunk(imgFromChoice || imgFromFallback);
            }
        }

        if (isUnderlined && rHtml.trim()) {
            return `<u>${rHtml}</u>`;
        }
        return rHtml;
    }

    // 5. TRÍCH XUẤT ẢNH TỪ DRAWING, PICT HOẶC MATHTYPE OBJECT
    function extractImageFromNode(node, imageMap, wmfLatexMap) {
        // Ưu tiên kiểm tra WMF MathType TeX Input Language nếu có v:imagedata
        const vImgNodes = node.getElementsByTagNameNS ? node.getElementsByTagNameNS('*', 'imagedata') : node.querySelectorAll('imagedata');
        if (vImgNodes && vImgNodes.length > 0) {
            for (let i = 0; i < vImgNodes.length; i++) {
                const rId = vImgNodes[i].getAttribute('r:id') || vImgNodes[i].getAttribute('id');
                if (rId && wmfLatexMap && wmfLatexMap[rId]) {
                    return `$${wmfLatexMap[rId]}$`;
                }
            }
        }

        // Tìm thẻ a:blip (ảnh raster chuẩn PNG/JPG...)
        const blipNodes = node.getElementsByTagNameNS ? node.getElementsByTagNameNS('*', 'blip') : node.querySelectorAll('blip');
        if (blipNodes && blipNodes.length > 0) {
            for (let i = 0; i < blipNodes.length; i++) {
                const rEmbed = blipNodes[i].getAttribute('r:embed') || blipNodes[i].getAttribute('embed');
                if (rEmbed && imageMap[rEmbed]) {
                    return `<img src="${imageMap[rEmbed]}" class="q-inline-img" style="max-width: 100%; max-height: 380px; display: block; margin: 12px auto; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.06);">`;
                }
            }
        }

        if (vImgNodes && vImgNodes.length > 0) {
            for (let i = 0; i < vImgNodes.length; i++) {
                const rId = vImgNodes[i].getAttribute('r:id') || vImgNodes[i].getAttribute('id');
                if (rId && imageMap[rId]) {
                    return `<img src="${imageMap[rId]}" class="q-inline-img" style="max-width: 100%; max-height: 380px; display: block; margin: 12px auto; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.06);">`;
                }
            }
        }
        return '';
    }

    // 6. PARSE BẢNG BIỂU <w:tbl> SANG HTML TABLE (HỖ TRỢ BẢNG LỒNG NHAU, SIDE-BY-SIDE VÀ BẢNG DỮ LIỆU)
    function hasDescendantTable(tblNode) {
        if (!tblNode) return false;
        const allElements = tblNode.getElementsByTagName ? tblNode.getElementsByTagName('*') : tblNode.querySelectorAll('*');
        for (let i = 0; i < allElements.length; i++) {
            const el = allElements[i];
            if (el === tblNode) continue;
            const local = el.localName || el.nodeName.split(':').pop();
            if (local === 'tbl') return true;
        }
        return false;
    }

    function isTableExplicitlyBorderless(tblNode) {
        const tblPr = findSubNode(tblNode, 'tblPr');
        if (!tblPr) return false;
        const tblBorders = findSubNode(tblPr, 'tblBorders');
        if (!tblBorders) return false;
        const borderTags = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'];
        let foundAny = false;
        let allNone = true;
        for (let i = 0; i < borderTags.length; i++) {
            const b = findSubNode(tblBorders, borderTags[i]);
            if (b) {
                foundAny = true;
                const val = b.getAttribute('w:val') || b.getAttribute('val');
                if (val && val !== 'none' && val !== 'nil') {
                    allNone = false;
                    break;
                }
            }
        }
        return foundAny && allNone;
    }

    function parseTable(tblNode, imageMap, isNested = false, wmfLatexMap = null) {
        if (!tblNode) return '';

        // Kiểm tra xem bảng có chứa bảng con (nested layout) hoặc được thiết lập không viền không
        const isLayout = hasDescendantTable(tblNode) || isTableExplicitlyBorderless(tblNode);

        // Nếu là bảng dàn trang (không viền hoặc bảng lồng nhau), trả về văn bản từng ô theo dòng để không làm hỏng regex tách A/B/C/D và tránh rò thẻ <table> vào UI
        if (isLayout && !isNested) {
            const layoutRows = [];
            const trLayoutNodes = getSubNodes(tblNode, 'tr');
            trLayoutNodes.forEach(tr => {
                const rowCells = [];
                getSubNodes(tr, 'tc').forEach(tc => {
                    const parts = [];
                    for (let i = 0; i < tc.childNodes.length; i++) {
                        const ch = tc.childNodes[i];
                        if (ch.nodeType !== 1) continue;
                        const loc = ch.localName || ch.nodeName.split(':').pop();
                        if (loc === 'p') {
                            const ph = parseParagraph(ch, imageMap, wmfLatexMap);
                            if (ph && ph.trim()) parts.push(ph.trim());
                        } else if (loc === 'tbl') {
                            const sub = parseTable(ch, imageMap, true, wmfLatexMap);
                            if (sub && sub.trim()) parts.push(sub.trim());
                        }
                    }
                    if (parts.length > 0) rowCells.push(parts.join('\n'));
                });
                if (rowCells.length > 0) layoutRows.push(rowCells.join('\t'));
            });
            return layoutRows.join('\n');
        }

        const tableStyle = isLayout
            ? 'border-collapse: collapse; margin: 14px auto; border: none; width: auto; max-width: 100%; background: transparent;'
            : 'border-collapse: collapse; margin: 10px auto; border: 1.5px solid #CBD5E1; text-align: center; font-size: 0.92rem; width: auto; max-width: 100%; box-shadow: 0 1px 3px rgba(0,0,0,0.03); border-radius: 6px;';

        const baseTdStyle = isLayout
            ? 'border: none; padding: 4px 16px; vertical-align: top; background: transparent; text-align: center;'
            : 'border: 1px solid #CBD5E1; padding: 6px 14px; background: #FFFFFF; vertical-align: middle; text-align: center; color: #334155;';

        const headerTdStyle = isLayout
            ? 'border: none; padding: 4px 16px; vertical-align: top; background: transparent; text-align: center; font-weight: 600;'
            : 'border: 1px solid #CBD5E1; padding: 7px 14px; background: #F1F5F9; font-weight: 600; color: #1E293B; vertical-align: middle; text-align: center;';

        let tableHTML = `<table class="q-inline-table" style="${tableStyle}">`;
        const trNodes = getSubNodes(tblNode, 'tr');

        trNodes.forEach((tr, rowIndex) => {
            tableHTML += '<tr>';
            const tcNodes = getSubNodes(tr, 'tc');

            tcNodes.forEach(tc => {
                // Kiểm tra thuộc tính gộp cột (colspan)
                let colspanAttr = '';
                const tcPr = findSubNode(tc, 'tcPr');
                if (tcPr) {
                    const gridSpan = findSubNode(tcPr, 'gridSpan');
                    if (gridSpan) {
                        const spanVal = gridSpan.getAttribute('w:val') || gridSpan.getAttribute('val');
                        if (spanVal && parseInt(spanVal) > 1) {
                            colspanAttr = ` colspan="${parseInt(spanVal)}"`;
                        }
                    }
                }

                // Duyệt qua tất cả các con theo thứ tự: văn bản/công thức (<w:p>) và bảng lồng (<w:tbl>)
                const cellParts = [];
                for (let i = 0; i < tc.childNodes.length; i++) {
                    const child = tc.childNodes[i];
                    if (child.nodeType !== 1) continue;
                    const local = child.localName || child.nodeName.split(':').pop();

                    if (local === 'p') {
                        const pHTML = parseParagraph(child, imageMap, wmfLatexMap);
                        if (pHTML && pHTML.trim()) {
                            cellParts.push(pHTML.trim());
                        }
                    } else if (local === 'tbl') {
                        const tblHTML = parseTable(child, imageMap, true, wmfLatexMap);
                        if (tblHTML) {
                            cellParts.push(tblHTML);
                        }
                    }
                }

                const cellContent = cellParts.join('<br/>').trim();

                let tdStyle = baseTdStyle;
                if (rowIndex === 0) {
                    tdStyle = headerTdStyle;
                }

                tableHTML += `<td style="${tdStyle}"${colspanAttr}>${cellContent}</td>`;
            });
            tableHTML += '</tr>';
        });

        tableHTML += '</table>';

        if (!isNested) {
            return `<div class="table-responsive" style="overflow-x: auto; margin: 12px 0; text-align: center;">${tableHTML}</div>`;
        }
        return tableHTML;
    }

    // 7. PHÂN TÍCH CÁC KHỐI HTML THÀNH DANH SÁCH CÂU HỎI
    function parseHtmlBlocksToQuestions(blocks) {
        let currentSection = 'multiple_choice';
        const questions = [];
        let currentQ = null;

        for (let i = 0; i < blocks.length; i++) {
            const rawBlock = blocks[i];
            const cleanText = rawBlock.replace(/<[^>]*>/g, '').trim();

            // 7.1 Kiểm tra tiêu đề phân đoạn (Phần 1, Phần 2, Phần 3)
            if (/Phần\s*(1|I)\b|Trắc\s*nghiệm\s*nhiều\s*lựa\s*chọn/i.test(cleanText)) {
                currentSection = 'multiple_choice';
                continue;
            }
            if (/Phần\s*(2|II)\b|Trắc\s*nghiệm\s*đúng\s*[\/\-]?\s*sai/i.test(cleanText)) {
                currentSection = 'true_false';
                continue;
            }
            if (/Phần\s*(3|III)\b|Trắc\s*nghiệm\s*trả\s*lời\s*ngắn/i.test(cleanText)) {
                currentSection = 'short_answer';
                continue;
            }

            // 7.2 Kiểm tra bắt đầu câu hỏi mới: "Câu X.", "Câu X:", "Câu X -"
            const qHeaderMatch = rawBlock.match(/^(?:<[^>]+>)*\s*Câu\s*(\d+)[\.\:\-]\s*([\s\S]*)/i);
            if (qHeaderMatch) {
                if (currentQ) {
                    finalizeQuestion(currentQ);
                    questions.push(currentQ);
                }

                let remainingHTML = qHeaderMatch[2].replace(/^(?:<\/[^>]+>\s*)+/, '').trim();
                let diff = 'NB';
                let skillTag = '';

                // Bóc tách nhãn độ khó [NB], [TH], [VD], [VDC]
                const diffMatch = remainingHTML.match(/\[(NB|TH|VD|VDC)\]/i);
                if (diffMatch) {
                    diff = diffMatch[1].toUpperCase();
                    remainingHTML = remainingHTML.replace(diffMatch[0], '').trim();
                }

                // Bóc tách nhãn Dạng bài / Chuyên đề nếu có: [Dạng: ...] hoặc [Chuyên đề: ...]
                const skillMatch = remainingHTML.match(/\[(?:Dạng|Chuyên đề|Kỹ năng)\s*[\:\=]\s*([^\]]+)\]/i);
                if (skillMatch) {
                    skillTag = skillMatch[1].trim();
                    remainingHTML = remainingHTML.replace(skillMatch[0], '').trim();
                }

                currentQ = {
                    number: parseInt(qHeaderMatch[1]),
                    type: currentSection,
                    difficulty: diff,
                    skill_tag: skillTag,
                    contentBlocks: [],
                    rawOptionsText: '',
                    options: [],
                    correct_option: null, // multiple_choice index 0..3
                    sub_items: [], // true_false items [{ label, text, is_correct, is_pinned }]
                    short_answer: '', // short_answer string
                    explanation: '',
                    is_pinned: false
                };

                if (remainingHTML) {
                    const inlineExpSplit = splitBlockAtExplanation(remainingHTML);
                    if (inlineExpSplit) {
                        if (inlineExpSplit.before && inlineExpSplit.before.trim()) {
                            currentQ.contentBlocks.push(inlineExpSplit.before.trim());
                        }
                        if (inlineExpSplit.explanation && inlineExpSplit.explanation.trim()) {
                            currentQ.explanation = inlineExpSplit.explanation.trim();
                        }
                        currentQ._isExplanationActive = true;
                    } else {
                        currentQ.contentBlocks.push(remainingHTML);
                    }
                }
                continue;
            }

            if (!currentQ) continue;

            // 7.3 Kiểm tra nếu khối này chứa lời giải chi tiết (Hướng dẫn giải, Lời giải, HDG)
            const expSplit = splitBlockAtExplanation(rawBlock);
            if (expSplit) {
                // Nếu trước từ khóa có nội dung, đưa vào contentBlocks
                if (expSplit.before && expSplit.before.trim()) {
                    currentQ.contentBlocks.push(expSplit.before.trim());
                }
                // Nội dung lời giải
                if (expSplit.explanation && expSplit.explanation.trim()) {
                    currentQ.explanation = (currentQ.explanation ? currentQ.explanation + '<br/>' : '') + expSplit.explanation.trim();
                }
                currentQ._isExplanationActive = true;
                continue;
            }

            // Nếu câu hỏi đã phát hiện lời giải thì gom các khối sau vào lời giải
            if (currentQ._isExplanationActive || currentQ.explanation) {
                currentQ.explanation = (currentQ.explanation ? currentQ.explanation + '<br/>' : '') + rawBlock;
                continue;
            }

            // 7.4 Tích lũy các khối nội dung của câu hỏi
            currentQ.contentBlocks.push(rawBlock);
        }

        if (currentQ) {
            finalizeQuestion(currentQ);
            questions.push(currentQ);
        }

        // Thống kê tổng hợp kết quả
        const stats = {
            total: questions.length,
            multiple_choice: questions.filter(q => q.type === 'multiple_choice').length,
            true_false: questions.filter(q => q.type === 'true_false').length,
            short_answer: questions.filter(q => q.type === 'short_answer').length,
            with_explanation: questions.filter(q => !!(q.explanation && q.explanation.trim())).length
        };

        return {
            questions: questions,
            stats: stats
        };
    }

    // ========================================================
    // BỘ NHẬN DIỆN VÀ TÁCH HƯỚNG DẪN GIẢI / LỜI GIẢI / HDG
    // ========================================================
    // Nhận diện linh hoạt các từ khóa: Hướng dẫn giải, Lời giải, HDG (và các biến thể như chi tiết)
    // Hỗ trợ cả khi đứng riêng một đoạn hoặc nằm ngay sau phương án trắc nghiệm
    const EXP_KEYWORD_REGEX = /(?:^|[\r\n\t]|<br\s*\/?>|[\.\)\;\]\s]\s*)(?:<(?:p|b|strong|u|em|span|div)[^>]*>|\s)*\b(H(?:ướng\s*dẫn\s*giải|D\s*G|ướng\s*dẫn)|L(?:ời\s*giải|G))(?:\s*chi\s*tiết)?\b(?:<\/(?:p|b|strong|u|em|span|div)>|\s)*(?:[\:\.\-\–\—]|\s*$|\s*(?=<br|<\/p|<\/div|$))/i;

    function splitBlockAtExplanation(text) {
        if (!text) return null;
        const clean = text.replace(/<[^>]*>/g, ' ').trim();
        // Kiểm tra nhanh sự xuất hiện của từ khóa
        if (!/\b(?:H(?:ướng\s*dẫn\s*giải|D\s*G|ướng\s*dẫn)|L(?:ời\s*giải|G))\b/i.test(clean)) {
            return null;
        }

        const match = text.match(EXP_KEYWORD_REGEX);
        if (!match) return null;

        const matchIndex = match.index;
        const matchLength = match[0].length;

        // Nội dung trước từ khóa
        let before = text.substring(0, matchIndex).trim();
        // Nội dung lời giải sau từ khóa
        let after = text.substring(matchIndex + matchLength).trim();

        // Dọn dẹp thẻ đóng mở mồ côi ở đầu lời giải nếu có
        after = after.replace(/^(?:<\/(?:b|strong|u|em|span|p|div)>|\s)*[\:\.\-\–\—\s]*/i, '').trim();

        return {
            before: before,
            explanation: after
        };
    }

    function cleanExplanationContent(exp) {
        if (!exp) return '';
        let s = exp.trim();
        s = s.replace(/^(?:<(?:p|b|strong|u|em|span|div)[^>]*>|\s)*\b(?:H(?:ướng\s*dẫn\s*giải|D\s*G|ướng\s*dẫn)|L(?:ời\s*giải|G))(?:\s*chi\s*tiết)?\b(?:<\/(?:p|b|strong|u|em|span|div)>|\s)*[\:\.\-\–\—\s]*/i, '');
        s = s.replace(/^(?:<br\s*\/?>|\s)+/i, '').replace(/(?:<br\s*\/?>|\s)+$/i, '');
        return s.trim();
    }

    // 8. HOÀN THIỆN & PHÂN TÁCH PHƯƠNG ÁN / ĐÁP ÁN CHO TỪNG CÂU HỎI
    function finalizeQuestion(q) {
        const fullContent = q.contentBlocks.join('\n');
        let questionAndOptionsContent = fullContent;

        // Dự phòng: nếu fullContent còn chứa từ khóa hướng dẫn giải (chưa được tách ở cấp block)
        const expFallback = splitBlockAtExplanation(fullContent);
        if (expFallback) {
            questionAndOptionsContent = expFallback.before;
            if (expFallback.explanation && expFallback.explanation.trim()) {
                q.explanation = (q.explanation ? q.explanation + '<br/>' : '') + expFallback.explanation.trim();
            }
        }

        if (q.type === 'multiple_choice') {
            // Tách các phương án A, B, C, D
            const optResult = extractMultipleChoiceOptions(questionAndOptionsContent);
            if (optResult && optResult.options.length >= 2) {
                q.question_text = optResult.questionText.trim();

                // Kiểm tra xem phương án cuối cùng có bị dính lời giải không
                const lastOpt = optResult.options[optResult.options.length - 1];
                if (lastOpt) {
                    const lastOptExp = splitBlockAtExplanation(lastOpt.text);
                    if (lastOptExp) {
                        lastOpt.text = lastOptExp.before.trim();
                        if (lastOptExp.explanation && lastOptExp.explanation.trim()) {
                            q.explanation = (q.explanation ? q.explanation + '<br/>' : '') + lastOptExp.explanation.trim();
                        }
                    }
                }

                q.options = optResult.options.map(o => o.text);
                q.options_meta = optResult.options;
                
                // Xác định đáp án đúng (từ thẻ <u>)
                const correctIdx = optResult.options.findIndex(o => o.is_correct);
                q.correct_option = correctIdx !== -1 ? correctIdx : 0;
            } else {
                q.question_text = questionAndOptionsContent.trim();
                q.options = ["Phương án A", "Phương án B", "Phương án C", "Phương án D"];
                q.correct_option = 0;
            }
        } else if (q.type === 'true_false') {
            // Tách 4 ý a), b), c), d)
            const tfResult = extractTrueFalseItems(questionAndOptionsContent);
            if (tfResult && tfResult.items.length >= 2) {
                q.question_text = tfResult.questionText.trim();

                // Kiểm tra xem ý cuối cùng có bị dính lời giải không
                const lastItem = tfResult.items[tfResult.items.length - 1];
                if (lastItem) {
                    const lastItemExp = splitBlockAtExplanation(lastItem.text);
                    if (lastItemExp) {
                        lastItem.text = lastItemExp.before.trim();
                        if (lastItemExp.explanation && lastItemExp.explanation.trim()) {
                            q.explanation = (q.explanation ? q.explanation + '<br/>' : '') + lastItemExp.explanation.trim();
                        }
                    }
                }

                q.sub_items = tfResult.items;
                q.options = tfResult.items.map(it => it.text);
                q.correct_option = null;
            } else {
                q.question_text = questionAndOptionsContent.trim();
                q.sub_items = [];
            }
        } else if (q.type === 'short_answer') {
            // Nhận diện đáp án ngắn trong [[...]]
            const ansMatch = questionAndOptionsContent.match(/\[\[(.*?)\]\]/);
            if (ansMatch) {
                q.short_answer = ansMatch[1].trim();
                // Xóa cụm "Trả lời: [[...]]" hoặc "Đáp án: [[...]]" ra khỏi đề bài
                q.question_text = questionAndOptionsContent.replace(/(?:Trả\s*lời|Đáp\s*án)?\s*[\:\=]?\s*\[\[.*?\]\]/gi, '').trim();
            } else {
                q.question_text = questionAndOptionsContent.trim();
                q.short_answer = '';
            }
            q.options = [];
            q.correct_option = q.short_answer;
        }

        // Chuẩn hóa và làm sạch KaTeX / LaTeX inline
        q.question_text = formatMathText(q.question_text);
        if (q.options) {
            q.options = q.options.map(opt => formatMathText(opt));
        }
        if (q.sub_items) {
            q.sub_items.forEach(it => {
                it.text = formatMathText(it.text);
            });
        }
        if (q.explanation) {
            q.explanation = cleanExplanationContent(q.explanation);
            q.explanation = formatMathText(q.explanation);
        }
        delete q._isExplanationActive;
    }

    // 9. BÓC TÁCH PHƯƠNG ÁN TRẮC NGHIỆM (A, B, C, D)
    function extractMultipleChoiceOptions(text) {
        const markerRegex = /(?:^|[\r\n\t]|\s{2,}|<br\s*\/?>|\s(?=#?<?u?[^>]*>?[A-D]\s*(?:<\/u>)?\s*[\.\:\)]))\s*(#?)\s*(<u[^>]*>)?\s*([A-D])\s*(?:<\/u>)?\s*[\.\:\)]\s*(?:<\/u>)?\s*/gi;
        let match;
        const markers = [];
        while ((match = markerRegex.exec(text)) !== null) {
            markers.push({
                index: match.index,
                length: match[0].length,
                isPinned: match[1] === '#' || match[0].includes('#'),
                hasUnderline: !!match[2] || match[0].includes('<u'),
                letter: match[3].toUpperCase()
            });
        }

        if (markers.length < 2) return null;

        let questionText = text.substring(0, markers[0].index);
        const options = [];

        for (let i = 0; i < markers.length; i++) {
            const cur = markers[i];
            const next = markers[i + 1];
            const start = cur.index + cur.length;
            const end = next ? next.index : text.length;
            let optText = text.substring(start, end).trim();

            let isCorrect = cur.hasUnderline || /<u[^>]*>/i.test(optText);
            optText = optText.replace(/<\/?u[^>]*>/gi, '').trim();

            let isPinned = cur.isPinned;
            if (optText.startsWith('#')) {
                isPinned = true;
                optText = optText.substring(1).trim();
            }

            options.push({
                letter: cur.letter,
                text: optText,
                is_correct: isCorrect,
                is_pinned: isPinned
            });
        }

        // Nếu chỉ có 1 phương án (thường là D, như Câu 4 "như hình bên") bị dính ảnh minh họa của đề bài ngay phía sau,
        // tách thẻ <img> đó trả lại về phần nội dung đề bài.
        const optsWithImg = options.filter(o => /<img\b[^>]*class=["']q-inline-img["'][^>]*>/i.test(o.text));
        if (optsWithImg.length === 1) {
            const targetOpt = optsWithImg[0];
            const textWithoutImgs = targetOpt.text.replace(/<img\b[^>]*class=["']q-inline-img["'][^>]*>/gi, '').trim();
            if (textWithoutImgs.length > 0) {
                const imgs = targetOpt.text.match(/<img\b[^>]*class=["']q-inline-img["'][^>]*>/gi) || [];
                targetOpt.text = textWithoutImgs;
                questionText = questionText.trim() + '\n' + imgs.join('\n');
            }
        }

        return {
            questionText: questionText,
            options: options
        };
    }

    // 10. BÓC TÁCH MỆNH ĐỀ ĐÚNG/SAI (a, b, c, d)
    function extractTrueFalseItems(text) {
        const markerRegex = /(?:^|[\r\n\t]|\s{2,}|<br\s*\/?>|\s(?=#?<?u?[^>]*>?[a-d]\s*(?:<\/u>)?\s*[\)\.\:]))\s*(#?)\s*(<u[^>]*>)?\s*([a-d])\s*(?:<\/u>)?\s*[\)\.\:]\s*(?:<\/u>)?\s*(#?)\s*/gi;
        let match;
        const markers = [];
        while ((match = markerRegex.exec(text)) !== null) {
            markers.push({
                index: match.index,
                length: match[0].length,
                isPinned: match[1] === '#' || match[4] === '#' || match[0].includes('#'),
                hasUnderline: !!match[2] || match[0].includes('<u'),
                letter: match[3].toLowerCase()
            });
        }

        if (markers.length < 2) return null;

        const questionText = text.substring(0, markers[0].index);
        const items = [];

        for (let i = 0; i < markers.length; i++) {
            const cur = markers[i];
            const next = markers[i + 1];
            const start = cur.index + cur.length;
            const end = next ? next.index : text.length;
            let itemText = text.substring(start, end).trim();

            let isCorrect = cur.hasUnderline || /<u[^>]*>/i.test(itemText);
            if (/\[(Đ|Đúng)\]/i.test(itemText)) {
                isCorrect = true;
                itemText = itemText.replace(/\[(Đ|Đúng)\]/gi, '').trim();
            } else if (/\[(S|Sai)\]/i.test(itemText)) {
                isCorrect = false;
                itemText = itemText.replace(/\[(S|Sai)\]/gi, '').trim();
            }

            itemText = itemText.replace(/<\/?u[^>]*>/gi, '').trim();

            let isPinned = cur.isPinned;
            if (itemText.startsWith('#')) {
                isPinned = true;
                itemText = itemText.substring(1).trim();
            }

            items.push({
                label: cur.letter,
                text: itemText,
                is_correct: isCorrect,
                is_pinned: isPinned
            });
        }

        return {
            questionText: questionText,
            items: items
        };
    }

    // 11. CHUẨN HÓA KÝ HIỆU TOÁN & LATEX
    function formatMathText(str) {
        if (!str) return '';
        // Chuẩn hóa khoảng trắng và gộp các thẻ span rỗng
        let s = str.replace(/&nbsp;/g, ' ');
        // Chuẩn hóa dấu phẩy trong số thập phân và các khoảng toán nếu cần
        return s.trim();
    }

    // 12. CHUẨN HÓA ĐÁP ÁN TRẢ LỜI NGẮN (Hỗ trợ cả dấu chấm '.' và phẩy ',')
    DocxMathParser.normalizeShortAnswer = function (ans) {
        if (ans === undefined || ans === null) return '';
        let s = String(ans).trim();
        // Thay thế dấu chấm thành dấu phẩy chuẩn của Việt Nam để đối sánh
        s = s.replace(/\s+/g, '');
        return s;
    };

    DocxMathParser.isShortAnswerMatch = function (userInput, expectedKey) {
        const u = DocxMathParser.normalizeShortAnswer(userInput).replace(/\./g, ',');
        const e = DocxMathParser.normalizeShortAnswer(expectedKey).replace(/\./g, ',');
        return u === e;
    };

    // Xuất ra toàn cục
    global.DocxMathParser = DocxMathParser;

})(typeof window !== 'undefined' ? window : this);
