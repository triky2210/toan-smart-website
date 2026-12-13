/**
 * TOÁN SMART - TIKZ & GRAPH VECTOR RENDERING ENGINE (js/tikz-renderer.js)
 * 
 * Cung cấp:
 * 1. Chuyển đổi mã TikZ (đồ thị hàm số, bảng biến thiên, hình học) thành SVG vector siêu nét.
 * 2. Phân tích tự động các khối \begin{tikzpicture} ... \end{tikzpicture}.
 * 3. Hỗ trợ bảng biến thiên (tkz-tab / tabular math) với các mũi tên biến thiên mượt mà.
 * 4. Cơ chế dự phòng (Fallback): Tự động hiển thị fallback_image_url khi mã TikZ lỗi hoặc chưa hoàn thiện.
 * 5. Bộ điều khiển tương tác: Nút chuyển đổi giữa 'Xem SVG Vector' và 'Xem Ảnh gốc'.
 */

(function (global) {
    'use strict';

    function escapeHtml(str) {
        if (str === undefined || str === null) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    const TikZRenderer = {
        version: '1.0.0',

        /**
         * Làm sạch mã SVG thô (AI sinh trực tiếp hoặc import): loại bỏ script/event độc hại, đảm bảo có viewBox & hiển thị responsive
         */
        sanitizeSvgCode(rawSvg) {
            if (!rawSvg) return '';
            let clean = String(rawSvg).trim()
                .replace(/^```(?:svg|xml|html)?\s*/i, '')
                .replace(/\s*```$/i, '')
                .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
                .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, (m) => m.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, ''))
                .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
                .replace(/javascript\s*:/gi, '')
                .trim();
            const svgStart = clean.search(/<svg\b/i);
            const svgEnd = clean.lastIndexOf('</svg>');
            if (svgStart >= 0 && svgEnd > svgStart) {
                clean = clean.slice(svgStart, svgEnd + 6);
            }
            if (!/^<svg\b/i.test(clean)) return '';
            clean = clean.replace(/<svg\b([^>]*)>/i, (full, attrs) => {
                let nextAttrs = attrs;
                if (!/\bxmlns\s*=/i.test(nextAttrs)) {
                    nextAttrs += ' xmlns="http://www.w3.org/2000/svg"';
                }
                let vbW = 400;
                let vbH = 300;
                const vbMatch = nextAttrs.match(/\bviewBox\s*=\s*["']\s*[\-0-9.]+\s+[\-0-9.]+\s+([0-9.]+)\s+([0-9.]+)\s*["']/i);
                const wm = nextAttrs.match(/\bwidth\s*=\s*["']?\s*([0-9.]+)/i);
                const hm = nextAttrs.match(/\bheight\s*=\s*["']?\s*([0-9.]+)/i);
                if (vbMatch) {
                    const parsedW = parseFloat(vbMatch[1]);
                    const parsedH = parseFloat(vbMatch[2]);
                    if (isFinite(parsedW) && parsedW > 0) vbW = parsedW;
                    if (isFinite(parsedH) && parsedH > 0) vbH = parsedH;
                } else {
                    if (wm && isFinite(parseFloat(wm[1]))) vbW = parseFloat(wm[1]);
                    if (hm && isFinite(parseFloat(hm[1]))) vbH = parseFloat(hm[1]);
                    nextAttrs += ` viewBox="0 0 ${vbW} ${vbH}"`;
                }
                if (!wm) {
                    nextAttrs += ` width="${Math.round(vbW)}"`;
                }
                if (!hm) {
                    nextAttrs += ` height="${Math.round(vbH)}"`;
                }
                if (!/\bstyle\s*=/i.test(nextAttrs)) {
                    nextAttrs += ' style="background: #FFFFFF; display: block; max-width: 100%; height: auto;"';
                }
                return `<svg${nextAttrs}>`;
            });
            return clean;
        },

        /**
         * Render toàn diện một khối đồ thị TikZ hoặc hình ảnh fallback
         * @param {Object} options
         * @param {string} options.tikzCode - Mã nguồn TikZ
         * @param {string} options.svgCode - Mã SVG vector trực tiếp (nếu có)
         * @param {string} options.fallbackUrl - URL ảnh gốc đã crop
         * @param {string} options.caption - Chú thích hình (tuỳ chọn)
         * @param {boolean} options.showToggle - Cho phép bật/tắt giữa TikZ và Ảnh gốc (mặc định: true)
         * @param {number|string} options.questionIndex - Chỉ số câu hỏi (để bắt sự kiện sửa hình)
         * @param {string} options.containerId - ID vùng chứa (nếu cần render vào DOM)
         * @returns {string} HTML chuỗi chứa hình vẽ vector hoặc ảnh kèm bộ điều khiển
         */
        render(options) {
            const {
                tikzCode = '',
                svgCode = '',
                fallbackUrl = '',
                caption = '',
                showToggle = true,
                preferredView = 'tikz', // 'tikz' hoặc 'image'
                questionIndex = null
            } = options || {};

            const hasSvg = !!(svgCode && svgCode.trim());
            const hasTikz = !!(tikzCode && tikzCode.trim());
            const isRawSvgInTikz = hasTikz && (/^\s*<svg\b/i.test(tikzCode) || tikzCode.includes('xmlns="http://www.w3.org/2000/svg"'));
            const hasRealTikz = hasTikz && !isRawSvgInTikz;
            const hasImage = !!(fallbackUrl && fallbackUrl.trim());

            if (!hasSvg && !hasTikz && !hasImage) {
                return '';
            }

            const uniqueId = 'tikz_graph_' + Math.random().toString(36).substring(2, 9);
            const hasQIdx = (questionIndex !== null && questionIndex !== undefined);
            const qAttr = hasQIdx ? `data-qidx="${questionIndex}"` : '';

            // Nút hành động trực tiếp: Tự Crop ảnh, AI chuyển sang TikZ, và Sửa Hình (TikZ Studio)
            const studioActionsHtml = hasQIdx ? `
                ${hasImage ? `
                    <button type="button" onclick="if(window.openImageCropperModal) window.openImageCropperModal(${questionIndex})"
                        style="padding: 4px 10px; font-size: 0.76rem; border-radius: 6px; border: 1px solid #CBD5E1; background: #FFFFFF; color: #0F172A; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 1px 2px rgba(0,0,0,0.04);"
                        title="Tự kéo khung cắt lại vùng hình vẽ từ ảnh gốc (không cần AI)">
                        <i class="fa-solid fa-crop-simple" style="color: #2563EB;"></i> Tự Crop ảnh
                    </button>
                    <button type="button" onclick="if(window.convertQuestionImageToTikz) window.convertQuestionImageToTikz(${questionIndex}, this, 'auto')"
                        style="padding: 4px 10px; font-size: 0.76rem; border-radius: 6px; border: 1px solid #C7D2FE; background: #EEF2FF; color: #4338CA; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 1px 2px rgba(0,0,0,0.04);"
                        title="Dùng AI đọc ảnh đã crop và chuyển thành mã TikZ (tốt nhất cho Bảng biến thiên & Đồ thị Oxy)">
                        <i class="fa-solid fa-wand-magic-sparkles"></i> AI ➔ TikZ (BBT/Đồ thị)
                    </button>
                    <button type="button" onclick="if(window.convertQuestionImageToTikz) window.convertQuestionImageToTikz(${questionIndex}, this, 'svg')"
                        style="padding: 4px 10px; font-size: 0.76rem; border-radius: 6px; border: 1px solid #99F6E4; background: #F0FDFA; color: #0F766E; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 1px 2px rgba(0,0,0,0.04);"
                        title="Dùng AI độ chính xác cao (2 lượt tự kiểm định) vẽ lại hình thành Vector SVG giữ nguyên màu sắc, mũi tên và tỷ lệ">
                        <i class="fa-solid fa-vector-square"></i> AI ➔ Vector SVG (Chuẩn ảnh)
                    </button>
                ` : ''}
                ${hasRealTikz ? `
                    <button type="button" onclick="if(window.openTikzStudioModal) window.openTikzStudioModal(${questionIndex})"
                        style="padding: 4px 10px; font-size: 0.76rem; border-radius: 6px; border: 1px solid #BBF7D0; background: #F0FDF4; color: #166534; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 1px 2px rgba(0,0,0,0.04);"
                        title="Mở trình sửa Form Trực Quan & Code TikZ Live Preview">
                        <i class="fa-solid fa-sliders"></i> Sửa Hình (TikZ Studio)
                    </button>
                ` : ''}
            ` : '';

            // 1. Nếu chỉ có ảnh (chưa chuyển sang TikZ/SVG)
            if (!hasSvg && !hasTikz && hasImage) {
                return `
                    <div class="math-diagram-container" id="${uniqueId}" ${qAttr} style="margin: 14px 0; text-align: center;">
                        ${studioActionsHtml ? `<div class="diagram-toolbar" style="display: flex; gap: 8px; justify-content: center; margin-bottom: 8px; flex-wrap: wrap;">${studioActionsHtml}</div>` : ''}
                        <div class="diagram-image-box" style="display: inline-block; max-width: 100%; border: 1px solid #E2E8F0; border-radius: 10px; overflow: hidden; background: #FFFFFF; padding: 8px; box-shadow: 0 2px 8px rgba(15,23,42,0.04);">
                            <img src="${escapeHtml(fallbackUrl)}" alt="${escapeHtml(caption || 'Hình vẽ minh họa')}" style="max-height: 320px; max-width: 100%; object-fit: contain; border-radius: 6px;" loading="lazy">
                            ${caption ? `<div style="font-size: 0.8rem; color: #64748B; margin-top: 4px; font-style: italic;">${escapeHtml(caption)}</div>` : ''}
                        </div>
                    </div>
                `;
            }

            // 2. Có mã SVG hoặc TikZ: tiến hành xử lý sang SVG
            let svgContent = '';
            let isRenderSuccess = true;
            let errorMessage = '';

            try {
                if (hasSvg) {
                    svgContent = this.sanitizeSvgCode(svgCode) || svgCode.trim();
                } else if (hasTikz) {
                    const trimmed = tikzCode.trim();
                    if (isRawSvgInTikz) {
                        svgContent = this.sanitizeSvgCode(trimmed) || trimmed;
                    } else {
                        svgContent = this.parseTikzToSvg(trimmed);
                    }
                }
            } catch (err) {
                isRenderSuccess = false;
                errorMessage = err.message || 'Lỗi cú pháp TikZ / SVG';
            }

            // Mặc định theo preferredView (nếu 'image' và có ảnh thì hiện ảnh đã crop trước; nếu 'tikz' thì hiện SVG/TikZ trước)
            const activeView = (preferredView === 'image' && hasImage)
                ? 'image'
                : (isRenderSuccess ? 'tikz' : (hasImage ? 'image' : 'tikz'));
            const hasVector = hasSvg || hasTikz;

            const toggleHtml = ((hasVector && hasImage && showToggle) || studioActionsHtml) ? `
                <div class="diagram-toolbar" style="display: flex; gap: 6px; justify-content: center; margin-bottom: 8px; flex-wrap: wrap;">
                    ${(hasVector && hasImage && showToggle) ? `
                        <button type="button" class="btn-diagram-toggle ${activeView === 'image' ? 'active' : ''}" data-view="image"
                            onclick="TikZRenderer.switchView('${uniqueId}', 'image', ${hasQIdx ? questionIndex : 'null'})" 
                            style="padding: 4px 10px; font-size: 0.76rem; border-radius: 6px; border: 1px solid #CBD5E1; background: ${activeView === 'image' ? '#EEF2FF' : '#FFFFFF'}; color: ${activeView === 'image' ? '#4F46E5' : '#64748B'}; font-weight: 700; cursor: pointer;">
                            <i class="fa-regular fa-image"></i> Ảnh đã Crop
                        </button>
                        <button type="button" class="btn-diagram-toggle ${activeView === 'tikz' ? 'active' : ''}" data-view="tikz"
                            onclick="TikZRenderer.switchView('${uniqueId}', 'tikz', ${hasQIdx ? questionIndex : 'null'})" 
                            style="padding: 4px 10px; font-size: 0.76rem; border-radius: 6px; border: 1px solid #CBD5E1; background: ${activeView === 'tikz' ? '#EEF2FF' : '#FFFFFF'}; color: ${activeView === 'tikz' ? '#4F46E5' : '#64748B'}; font-weight: 700; cursor: pointer;">
                            <i class="fa-solid fa-bezier-curve"></i> Vector TikZ/SVG
                        </button>
                    ` : ''}
                    ${studioActionsHtml}
                    ${!isRenderSuccess ? `
                        <span style="display: inline-flex; align-items: center; gap: 4px; font-size: 0.72rem; color: #D97706; background: #FEF3C7; padding: 2px 8px; border-radius: 6px; font-weight: 600;">
                            <i class="fa-solid fa-triangle-exclamation"></i> Lỗi biên dịch TikZ
                        </span>
                    ` : ''}
                </div>
            ` : '';

            return `
                <div class="math-diagram-container" id="${uniqueId}" ${qAttr} style="margin: 16px 0; text-align: center;">
                    ${toggleHtml}
                    <!-- View 1: TikZ / SVG Vector -->
                    <div class="diagram-tikz-view" style="display: ${activeView === 'tikz' ? 'inline-block' : 'none'}; max-width: 100%;">
                        <div class="tikz-svg-wrapper" ${qAttr} style="background: #FFFFFF; padding: 6px 12px; display: inline-block; max-width: 100%; overflow-x: auto; border: 1px solid #E2E8F0; border-radius: 8px;">
                            ${svgContent || `
                                <div style="color: #EF4444; font-size: 0.85rem; padding: 12px; background: #FEF2F2; border-radius: 8px;">
                                    <i class="fa-solid fa-circle-exclamation"></i> Không thể biên dịch đồ thị: ${escapeHtml(errorMessage)}
                                </div>
                            `}
                        </div>
                    </div>

                    <!-- View 2: Ảnh đã Crop / Ảnh gốc -->
                    ${hasImage ? `
                        <div class="diagram-image-view" style="display: ${activeView === 'image' ? 'inline-block' : 'none'}; max-width: 100%;">
                            <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 8px; display: inline-block; box-shadow: 0 2px 10px rgba(15,23,42,0.03);">
                                <img src="${escapeHtml(fallbackUrl)}" alt="Hình vẽ đề bài" style="max-height: 320px; max-width: 100%; object-fit: contain; border-radius: 6px;" loading="lazy">
                            </div>
                        </div>
                    ` : ''}

                    ${caption ? `<div style="font-size: 0.82rem; color: #64748B; margin-top: 6px; font-weight: 500;">${escapeHtml(caption)}</div>` : ''}
                </div>
            `;
        },

        /**
         * Suy đoán vị trí chèn [[HINH]] thông minh cho dữ liệu cũ chưa lưu mốc hình:
         * VD: "Cho hàm số ... như sau:\nHàm số đồng biến..." -> "... như sau:\n[[HINH]]\nHàm số đồng biến..."
         */
        inferInlineDiagramPosition(rawText) {
            if (rawText === undefined || rawText === null) return '';
            const textStr = String(rawText);
            if (!textStr.trim()) return textStr;
            if (/class=["'][^"']*ts-media\b/i.test(textStr) || /\[\[\s*HINH\s*\]\]/i.test(textStr)) {
                return textStr;
            }

            const cueCore = '(?:như\\s+(?:sau|hình\\s*vẽ(?:\\s*(?:bên|sau|dưới\\s*đây|trên))?|hình\\s*(?:bên(?:\\s*dưới)?|dưới\\s*đây|sau)|bảng\\s*(?:dưới\\s*đây|bên|sau)?|bảng\\s*biến\\s*thiên(?:\\s*(?:bên|dưới\\s*đây|sau))?|đồ\\s*thị(?:\\s*(?:bên|dưới\\s*đây|sau))?)|hình\\s*vẽ(?:\\s*(?:bên|dưới\\s*đây|sau))|bảng\\s*biến\\s*thiên\\s*(?:sau|bên|dưới\\s*đây)|đồ\\s*thị\\s*(?:sau|bên|dưới\\s*đây))';

            // 1. Có xuống dòng (\n hoặc <br>) sau cụm giới thiệu hình
            const lineBreakRe = new RegExp(`^([\\s\\S]*?${cueCore}\\s*[:\\.]?)\\s*(?:\\r?\\n|<br\\s*\\/?>)+([\\s\\S]+)$`, 'i');
            const mLine = textStr.match(lineBreakRe);
            if (mLine) {
                const afterPlain = mLine[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, '');
                if (afterPlain.length >= 6) {
                    const useBr = /<br\s*\/?>/i.test(textStr) && !/\n/.test(textStr);
                    return useBr
                        ? `${mLine[1].trim()}<br>[[HINH]]<br>${mLine[2].trim()}`
                        : `${mLine[1].trim()}\n[[HINH]]\n${mLine[2].trim()}`;
                }
            }

            // 2. Cùng một dòng, kết thúc câu giới thiệu hình bằng dấu . hoặc : rồi đến câu hỏi tiếp theo
            const sameLineRe = new RegExp(`^([\\s\\S]*?${cueCore}\\s*[\\.:])\\s+([A-ZÀ-Ỹ\\$][\\s\\S]+)$`, 'i');
            const mSame = textStr.match(sameLineRe);
            if (mSame) {
                const afterPlain = mSame[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, '');
                if (afterPlain.length >= 8) {
                    const useBr = /<br\s*\/?>/i.test(textStr) && !/\n/.test(textStr);
                    return useBr
                        ? `${mSame[1].trim()}<br>[[HINH]]<br>${mSame[2].trim()}`
                        : `${mSame[1].trim()}\n[[HINH]]\n${mSame[2].trim()}`;
                }
            }

            return textStr;
        },

        /**
         * Render nội dung câu hỏi kết hợp hình vẽ theo vị trí linh hoạt (hỗ trợ token [[HINH]])
         * - Nếu rawText có [[HINH]]: chèn hình vẽ đúng vị trí token trong đoạn văn (đầu/giữa/cuối)
         * - Nếu không có [[HINH]]: tự suy đoán nếu có câu hỏi sau hình, ngược lại nối hình vẽ bên dưới
         */
        renderQuestionWithDiagram(rawText, renderTextFn, diagramOpts = {}) {
            let textStr = rawText === undefined || rawText === null ? '' : String(rawText);
            const fmt = (typeof renderTextFn === 'function') ? renderTextFn : (s) => s;

            if (/class=["'][^"']*ts-media\b/i.test(textStr)) {
                return `<div class="q-text-seg" style="line-height: 1.65;">${fmt(textStr)}</div>`;
            }

            const diagramHtml = this.render(diagramOpts) || '';
            if (diagramHtml && !/\[\[\s*HINH\s*\]\]/i.test(textStr)) {
                textStr = this.inferInlineDiagramPosition(textStr);
            }
            const tokenRe = /\[\[\s*HINH\s*\]\]/i;

            if (tokenRe.test(textStr)) {
                const parts = textStr.split(/\[\[\s*HINH\s*\]\]/gi);
                let out = '';
                let diagramInserted = false;
                for (let i = 0; i < parts.length; i++) {
                    const cleanSeg = parts[i].replace(/^(?:\s|<br\s*\/?>|<\/?(?:p|div)[^>]*>)+|(?:\s|<br\s*\/?>|<\/?(?:p|div)[^>]*>)+$/gi, '').trim();
                    if (cleanSeg) {
                        out += `<div class="q-text-seg" style="line-height: 1.65;">${fmt(cleanSeg)}</div>`;
                    }
                    if (!diagramInserted && i < parts.length - 1) {
                        if (diagramHtml) {
                            out += `<div class="q-inline-diagram" style="margin: 8px 0; text-align: center;">${diagramHtml}</div>`;
                        }
                        diagramInserted = true;
                    }
                }
                return out;
            }

            const baseText = textStr.trim() ? `<div class="q-text-seg" style="line-height: 1.65;">${fmt(textStr)}</div>` : '';
            const trailingDiagram = diagramHtml ? `<div class="q-inline-diagram" style="margin: 8px 0; text-align: center;">${diagramHtml}</div>` : '';
            return `${baseText}${trailingDiagram}`;
        },

        /**
         * Làm sạch HTML an toàn khi hiển thị nội dung soạn thảo kiểu Docs (.ts-media, SVG, ảnh, định dạng cơ bản)
         */
        renderRichHtmlSafe(rawStr) {
            if (rawStr === undefined || rawStr === null) return '';
            const str = String(rawStr);
            if (!/<[a-z!/]/i.test(str)) {
                return escapeHtml(str).replace(/\n/g, '<br>');
            }
            let clean = str
                .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
                .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
                .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
                .replace(/javascript\s*:/gi, '');

            if (typeof document !== 'undefined' && /class=["'][^"']*ts-media\b/i.test(clean) && /data-kind=["']tikz["']/i.test(clean)) {
                try {
                    const tpl = document.createElement('template');
                    tpl.innerHTML = clean;
                    let updated = false;
                    tpl.content.querySelectorAll('figure.ts-media').forEach((fig) => {
                        if ((fig.dataset.kind || '') !== 'tikz' || !fig.dataset.tikz) return;
                        let tkz = '';
                        try { tkz = decodeURIComponent(fig.dataset.tikz); } catch (_) { tkz = fig.dataset.tikz; }
                        if (!tkz || !tkz.trim()) return;
                        const freshSvg = this.parseTikzToSvg(tkz);
                        const inner = fig.querySelector('.ts-media-inner');
                        if (inner && freshSvg) {
                            inner.innerHTML = freshSvg;
                            updated = true;
                        }
                    });
                    if (updated) clean = tpl.innerHTML;
                } catch (_) {}
            }
            return clean;
        },

        /**
         * Chuyển đổi giữa 2 chế độ xem TikZ Vector và Ảnh đã Crop trong DOM
         */
        switchView(containerId, targetView, qIdx = null) {
            const container = document.getElementById(containerId);
            if (!container) return;

            const tikzView = container.querySelector('.diagram-tikz-view');
            const imgView = container.querySelector('.diagram-image-view');
            const buttons = container.querySelectorAll('.btn-diagram-toggle');

            if (tikzView) tikzView.style.display = (targetView === 'tikz') ? 'inline-block' : 'none';
            if (imgView) imgView.style.display = (targetView === 'image') ? 'inline-block' : 'none';

            buttons.forEach(btn => {
                const isSelected = btn.getAttribute('data-view') === targetView;
                btn.style.background = isSelected ? '#EEF2FF' : '#FFFFFF';
                btn.style.color = isSelected ? '#4F46E5' : '#64748B';
                btn.classList.toggle('active', isSelected);
            });

            if (qIdx !== null && qIdx !== undefined && typeof window.setQuestionPreferredView === 'function') {
                window.setQuestionPreferredView(qIdx, targetView);
            }
        },

        /**
         * Đọc khung tọa độ khóa từ comment % @bounds: xMin,xMax,yMin,yMax
         */
        parseLockedBoundsComment(rawTikz) {
            if (!rawTikz) return null;
            const m = String(rawTikz).match(/%\s*@bounds\s*:\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)/i);
            if (!m) return null;
            const xMin = parseFloat(m[1]), xMax = parseFloat(m[2]), yMin = parseFloat(m[3]), yMax = parseFloat(m[4]);
            if ([xMin, xMax, yMin, yMax].every(isFinite) && xMax > xMin && yMax > yMin) {
                return { xMin, xMax, yMin, yMax };
            }
            return null;
        },

        /**
         * Tìm tất cả các khối node[opts]{...} trong thân lệnh \draw (hỗ trợ ngoặc nhọn lồng nhau như \frac{a}{2})
         */
        findDrawNodes(body) {
            const found = [];
            if (!body) return found;
            const re = /\bnode\s*(?:\[([^\]]*)\])?\s*\{/gi;
            let m;
            while ((m = re.exec(body)) !== null) {
                const braceOpenIdx = m.index + m[0].length - 1;
                let depth = 1;
                let i = braceOpenIdx + 1;
                while (i < body.length && depth > 0) {
                    if (body[i] === '{') depth++;
                    else if (body[i] === '}') depth--;
                    i++;
                }
                if (depth === 0) {
                    found.push({
                        start: m.index,
                        end: i,
                        opts: (m[1] || '').trim(),
                        labelRaw: body.slice(braceOpenIdx + 1, i - 1).trim()
                    });
                    re.lastIndex = i;
                }
            }
            return found;
        },

        /**
         * Loại bỏ các khoảng vị trí node trong chuỗi body trong phạm vi [sliceStart, sliceEnd)
         */
        stripNodeIntervals(body, nodes, sliceStart, sliceEnd) {
            let out = '';
            let cursor = sliceStart;
            for (const nm of nodes) {
                if (nm.end <= sliceStart || nm.start >= sliceEnd) continue;
                const s = Math.max(sliceStart, nm.start);
                const e = Math.min(sliceEnd, nm.end);
                if (s > cursor) out += body.slice(cursor, s);
                out += ' ';
                cursor = Math.max(cursor, e);
            }
            if (cursor < sliceEnd) out += body.slice(cursor, sliceEnd);
            return out;
        },

        /**
         * Phân giải tất cả các node gắn trên lệnh \draw và trả về danh sách node + chuỗi path sạch đã bỏ node
         * Xử lý chuẩn xác node[midway], node[pos=t], node gắn đỉnh trùng tên \coordinate, và node inline
         */
        resolveDrawNodesInBody(body, coords, resolvePt, trackPt, getSmartAnchor, defaultColor = '#0F172A', defaultShowDot = true) {
            const nodes = this.findDrawNodes(body);
            const cleanPath = this.stripNodeIntervals(body, nodes, 0, body.length);
            const parsedNodes = [];

            for (const nm of nodes) {
                const nOpt = nm.opts;
                const rawLbl = nm.labelRaw;
                const cleanLbl = rawLbl.replace(/[\$\\]/g, '').trim();

                const cleanBefore = this.stripNodeIntervals(body, nodes, 0, nm.start);
                const cleanAfter = this.stripNodeIntervals(body, nodes, nm.end, body.length);
                const prevMatches = [...cleanBefore.matchAll(/\(([^\)]+)\)/g)];
                const nextMatches = [...cleanAfter.matchAll(/\(([^\)]+)\)/g)];
                const prevPt = prevMatches.length > 0 ? resolvePt(prevMatches[prevMatches.length - 1][1]) : null;
                const nextPt = nextMatches.length > 0 ? resolvePt(nextMatches[0][1]) : null;

                const posM = nOpt.match(/\bpos\s*=\s*([\-+0-9.]+)/i);
                const isMidKeyword = /\b(midway|near\s+start|very\s+near\s+start|near\s+end|very\s+near\s+end)\b/i.test(nOpt) || !!posM;
                const isInlineSegment = !!(prevPt && nextPt && /--\s*$/.test(cleanBefore.trim()));
                const isMidOrPos = isMidKeyword || isInlineSegment;

                let targetPt = null;
                let showDot = defaultShowDot;

                if (isMidOrPos) {
                    let t = 0.5;
                    if (posM) {
                        const pv = parseFloat(posM[1]);
                        if (isFinite(pv)) t = Math.max(0, Math.min(1, pv));
                    } else if (/very\s+near\s+start/i.test(nOpt)) t = 0.125;
                    else if (/near\s+start/i.test(nOpt)) t = 0.25;
                    else if (/very\s+near\s+end/i.test(nOpt)) t = 0.875;
                    else if (/near\s+end/i.test(nOpt)) t = 0.75;

                    if (isInlineSegment) {
                        targetPt = {
                            x: prevPt.x + t * (nextPt.x - prevPt.x),
                            y: prevPt.y + t * (nextPt.y - prevPt.y)
                        };
                    } else if (prevMatches.length >= 2) {
                        const pA = resolvePt(prevMatches[prevMatches.length - 2][1]);
                        const pB = resolvePt(prevMatches[prevMatches.length - 1][1]);
                        if (pA && pB) {
                            targetPt = {
                                x: pA.x + t * (pB.x - pA.x),
                                y: pA.y + t * (pB.y - pA.y)
                            };
                        } else {
                            targetPt = prevPt || nextPt;
                        }
                    } else if (prevPt && nextPt) {
                        targetPt = {
                            x: prevPt.x + t * (nextPt.x - prevPt.x),
                            y: prevPt.y + t * (nextPt.y - prevPt.y)
                        };
                    } else {
                        targetPt = prevPt || nextPt;
                    }
                    showDot = false;
                } else if (cleanLbl && coords && coords[cleanLbl]) {
                    targetPt = coords[cleanLbl];
                    showDot = true;
                } else {
                    targetPt = prevPt || nextPt;
                }

                if (targetPt) {
                    if (typeof trackPt === 'function') trackPt(targetPt);
                    const hasExplicitAnchor = /\b(above|below|left|right|north|south|east|west)\b/i.test(nOpt);
                    const anchor = hasExplicitAnchor
                        ? nOpt
                        : (isMidOrPos ? (nOpt || 'below') : (typeof getSmartAnchor === 'function' ? getSmartAnchor(targetPt) : 'below'));
                    parsedNodes.push({
                        pt: targetPt,
                        anchor,
                        label: rawLbl,
                        colorOpts: nOpt,
                        fallbackColor: defaultColor,
                        showDot
                    });
                }
            }

            return { parsedNodes, cleanPath };
        },

        /**
         * Render nhãn chữ / công thức toán trong SVG:
         * - Dùng KaTeX sắc nét (qua foreignObject) cho phân số, căn thức, chỉ số dưới/mũ, vector...
         * - Dùng SVG <text> siêu nét cho nhãn đơn giản (S, A, B, r, h, 2, -\infty...)
         */
        renderMathLabelSvg(sxPt, syPt, rawText, anchorOpts = '', defaultAnchor = '', color = '#0F172A', fontSize = 15) {
            if (rawText === undefined || rawText === null) return '';
            const rawStr = String(rawText).trim();
            if (!rawStr) return '';

            const { dx, dy, textAnchor } = this.resolveAnchorOffset(anchorOpts, defaultAnchor);
            const rawInner = rawStr.replace(/^\$+/, '').replace(/\$+$/, '').trim();
            if (!rawInner) return '';

            const needsKaTeX = /\\(?:d?frac|sqrt|vec|overrightarrow|overline|widehat|tilde|lim|int|sum|prod|alpha|beta|gamma|delta|Delta|theta|varphi|omega|lambda|mu|sigma|leq|geq|neq|approx|sin|cos|tan|log|ln)\b/.test(rawInner)
                || /_(?:[A-Za-z0-9]|\{)/.test(rawInner)
                || /\^(?:[A-Za-z0-9\-]|\{)/.test(rawInner);

            if (needsKaTeX && typeof window !== 'undefined' && window.katex && typeof window.katex.renderToString === 'function') {
                try {
                    const katexHtml = window.katex.renderToString(rawInner, {
                        throwOnError: false,
                        displayMode: false
                    });
                    const foW = 220;
                    const foH = 68;
                    const justify = textAnchor === 'start' ? 'flex-start' : (textAnchor === 'end' ? 'flex-end' : 'center');
                    const fx = textAnchor === 'start' ? (sxPt + dx) : (textAnchor === 'end' ? (sxPt + dx - foW) : (sxPt + dx - foW / 2));
                    const fy = (syPt + dy - 5) - foH / 2;
                    return `<foreignObject x="${fx.toFixed(1)}" y="${fy.toFixed(1)}" width="${foW}" height="${foH}" style="overflow: visible; pointer-events: none;"><div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;display:flex;align-items:center;justify-content:${justify};color:${color};font-size:${fontSize}px;line-height:1.1;white-space:nowrap;text-shadow:-1.5px -1.5px 0 #fff,1.5px -1.5px 0 #fff,-1.5px 1.5px 0 #fff,1.5px 1.5px 0 #fff;">${katexHtml}</div></foreignObject>`;
                } catch (_) {
                    // Fallback về SVG <text> nếu KaTeX lỗi
                }
            }

            const lbl = this.formatMathSymbol(rawStr);
            if (!lbl) return '';
            const hasDiacritics = /[\u00C0-\u024F\u1E00-\u1EFF]/.test(lbl);
            const isPureNumericUnit = /^\s*[−\-+]?\d+(?:[.,]\d+)?\s*(?:mm|cm|dm|km|m|kg|g|ml|l)\s*$/i.test(lbl);
            const isMathLike = !hasDiacritics && !isPureNumericUnit && (
                rawStr.includes('$') ||
                /^[A-Za-z][0-9']*$/.test(lbl) ||
                (/[A-Za-z]/.test(lbl) && /[()'=+\-\u2212,;0-9]/.test(lbl))
            );
            const innerTspans = this.formatMathSvgTspans(lbl, { forceMath: isMathLike });
            return `<text x="${(sxPt + dx).toFixed(1)}" y="${(syPt + dy).toFixed(1)}" fill="${color}" font-size="${fontSize}" font-family="'KaTeX_Main', 'Times New Roman', serif" font-style="normal" text-anchor="${textAnchor}" style="paint-order: stroke; stroke: #FFFFFF; stroke-width: 3px;">${innerTspans}</text>`;
        },

        /**
         * Bộ phân tích cú pháp TikZ thành SVG Vector
         * Hỗ trợ:
         * 1. Bảng biến thiên (tkz-tab / \begin{tabular}) + đối tượng vẽ chồng trên hệ Oxy
         * 2. Đồ thị hàm số Oxy (trục toạ độ, hàm bậc 3, bậc 4, phân thức, parabol, điểm cực trị)
         * 3. Hình học cơ bản (các điểm, đoạn thẳng, nét đứt, elip, đường tròn, cung, góc vuông)
         */
        parseTikzToSvg(rawTikz, options = {}) {
            if (!rawTikz) return '';
            const hasLockedBounds = !!this.parseLockedBoundsComment(rawTikz);
            const rawTrim = rawTikz.trim();

            // Loại bỏ các comment LaTeX % ...
            const code = rawTrim.split('\n')
                .map(line => {
                    const idx = line.indexOf('%');
                    return idx >= 0 ? line.substring(0, idx) : line;
                })
                .join('\n')
                .trim();

            const hasBbt = code.includes('tkzTab') || code.includes('tkz-tab') || (code.includes('tabular') && (code.includes('infty') || code.includes('f\'(') || code.includes('y\'')));
            const hasOverlays = /\\(?:draw|fill|filldraw|node|coordinate|path|addplot|tkzMarkRightAngle)\b/i.test(code);

            // Nếu là Bảng biến thiên thuần (không có vẽ đè, không khóa bounds, không cần viewport Studio) -> dùng bản BBT chuẩn 580x190
            if (hasBbt && !hasOverlays && !hasLockedBounds && !options.fixedBounds && !options.returnMeta && !options.forceUnified) {
                return this.renderVariationTable(code);
            }

            // Nếu có BBT kết hợp nét vẽ chồng, hoặc có @bounds, hoặc gọi từ Studio -> render qua Unified Oxy Engine
            if (hasBbt || hasLockedBounds || options.fixedBounds || options.returnMeta || options.forceUnified) {
                return this.renderUnifiedTikz(rawTrim, options);
            }

            // Đồ thị hàm số Oxy chuẩn (chỉ khi thực sự có trục axis/Ox/Oy, tránh tự nhận nhầm hình học phẳng dùng plot)
            const hasExplicitOxyDraw = /\\draw\s*\[[^\]]*->[^\]]*\]\s*\([^;]*\)\s*--\s*\([^;]*\)\s*node\s*(?:\[[^\]]*\])?\s*\{\s*\$?\s*[xy]\s*\$?\s*\}/i.test(code);
            if (code.includes('axis') || code.includes('addplot') || hasExplicitOxyDraw) {
                return this.renderFunctionGraph(code);
            }

            // Hình học hoặc hình vẽ TikZ tổng quát (với node[midway] + KaTeX + plot/fill/rectangle đã nâng cấp)
            return this.renderUnifiedTikz(rawTrim, options);
        },

        /**
         * Trích xuất các cặp ngoặc nhọn {...} cấp ngoài cùng (hỗ trợ lồng nhau như \frac{1}{2})
         */
        extractBraceGroups(str) {
            const groups = [];
            if (!str) return groups;
            let depth = 0;
            let start = -1;
            for (let i = 0; i < str.length; i++) {
                if (str[i] === '{') {
                    if (depth === 0) start = i + 1;
                    depth++;
                } else if (str[i] === '}') {
                    depth--;
                    if (depth === 0 && start !== -1) {
                        groups.push(str.slice(start, i));
                        start = -1;
                    }
                }
            }
            return groups;
        },

        /**
         * Tách chuỗi theo dấu phẩy ở ngoài ngoặc nhọn {...}
         */
        splitTopLevelComma(str) {
            const res = [];
            if (!str) return res;
            let depth = 0;
            let cur = '';
            for (let i = 0; i < str.length; i++) {
                const ch = str[i];
                if (ch === '{') depth++;
                else if (ch === '}') depth = Math.max(0, depth - 1);
                if (ch === ',' && depth === 0) {
                    res.push(cur.trim());
                    cur = '';
                } else {
                    cur += ch;
                }
            }
            if (cur.trim() !== '' || str.trim().endsWith(',')) res.push(cur.trim());
            return res;
        },

        /**
         * Tính độ lệch (dx, dy) và text-anchor chuẩn SVG từ tùy chọn vị trí TikZ
         * Hỗ trợ: above, below, left, right, above left, above right, below left, below right, north/south/east/west, xshift, yshift
         */
        resolveAnchorOffset(anchorStr, defaultAnchor = '') {
            const a = ((anchorStr && anchorStr.trim()) ? anchorStr : defaultAnchor).toLowerCase();
            const hasAbove = /\b(above|north)\b/.test(a) || a.includes('above') || a.includes('north');
            const hasBelow = /\b(below|south)\b/.test(a) || a.includes('below') || a.includes('south');
            const hasLeft = /\b(left|west)\b/.test(a) || a.includes('left') || a.includes('west');
            const hasRight = /\b(right|east)\b/.test(a) || a.includes('right') || a.includes('east');

            let dx = 0;
            let dy = 5;
            let textAnchor = 'middle';

            if (hasAbove && (hasLeft || hasRight)) dy = -6;
            else if (hasAbove) dy = -8;
            else if (hasBelow && (hasLeft || hasRight)) dy = 15;
            else if (hasBelow) dy = 17;

            if (hasLeft && !hasRight) {
                dx = (hasAbove || hasBelow) ? -6 : -8;
                textAnchor = 'end';
            } else if (hasRight && !hasLeft) {
                dx = (hasAbove || hasBelow) ? 6 : 8;
                textAnchor = 'start';
            }

            const xsM = a.match(/xshift\s*=\s*([\-+0-9.]+)\s*(cm|mm|pt)?/);
            if (xsM) {
                const v = parseFloat(xsM[1]);
                const u = xsM[2] || 'pt';
                if (!isNaN(v)) dx += v * (u === 'cm' ? 28 : (u === 'mm' ? 2.8 : 1));
            }
            const ysM = a.match(/yshift\s*=\s*([\-+0-9.]+)\s*(cm|mm|pt)?/);
            if (ysM) {
                const v = parseFloat(ysM[1]);
                const u = ysM[2] || 'pt';
                if (!isNaN(v)) dy -= v * (u === 'cm' ? 28 : (u === 'mm' ? 2.8 : 1));
            }

            return { dx, dy, textAnchor };
        },

        /**
         * Chuẩn hóa hiển thị ký hiệu toán học:
         * Chuyển dấu trừ ASCII (-) thành dấu trừ toán học Unicode (U+2212 '−')
         * và hỗ trợ \frac{a}{b}, \sqrt{a}, \pi, \infty
         */
        formatMathSymbol(val) {
            if (val === undefined || val === null) return '';
            let s = String(val).trim().replace(/\$/g, '');
            s = s.replace(/\\(?:text|mathrm|textbf|mbox)\s*\{([^\}]*)\}/g, '$1')
                 .replace(/\\dfrac\{([^\}]*)\}\{([^\}]*)\}/g, '$1/$2')
                 .replace(/\\frac\{([^\}]*)\}\{([^\}]*)\}/g, '$1/$2')
                 .replace(/\\sqrt\{([^\}]*)\}/g, '√$1')
                 .replace(/-\\infty/g, '−∞')
                 .replace(/\+\\infty/g, '+∞')
                 .replace(/\\infty/g, '∞')
                 .replace(/\\pi\b/g, 'π')
                 .replace(/\\pm\b/g, '±')
                 .replace(/\\cdot\b/g, '·')
                 .replace(/\\degree\b|\^\s*\{\s*\\circ\s*\}|\^\s*\\circ\b/g, '°')
                 .replace(/\\qquad\b/g, '  ')
                 .replace(/\\quad\b/g, ' ')
                 .replace(/\\[ ,;:]/g, ' ')
                 .replace(/\\!/g, '')
                 .replace(/\\(?:left|right)\b/g, '');
            s = s.replace(/\{([^\}]*)\}/g, '$1');
            s = s.replace(/-/g, '−');
            return s.replace(/\s+/g, ' ').trim();
        },

        /**
         * Định dạng chuỗi toán học thành các <tspan> chuẩn LaTeX trong SVG:
         * - Chữ biến (f, x, y, g, A...) in nghiêng ('KaTeX_Math')
         * - Ngoặc (), [], số, dấu ', toán tử (+, −, =), tên hàm chuẩn (sin, cos, ln...) đứng thẳng ('KaTeX_Main')
         */
        formatMathSvgTspans(labelText, options = {}) {
            if (labelText === undefined || labelText === null) return '';
            const str = String(labelText);
            if (!str) return '';

            const forceMath = !!options.forceMath;
            const hasDiacritics = /[\u00C0-\u024F\u1E00-\u1EFF]/.test(str);
            if (!forceMath || hasDiacritics) {
                return escapeHtml(str);
            }

            const uprightFuncs = new Set(['sin', 'cos', 'tan', 'cot', 'arcsin', 'arccos', 'arctan', 'ln', 'log', 'lim', 'max', 'min', 'exp', 'det', 'deg']);
            const tokens = str.match(/[A-Za-z]+|[^A-Za-z]+/g) || [str];

            // Gom các token đứng thẳng liên tiếp để SVG gọn hơn
            const runs = [];
            tokens.forEach((tok) => {
                const isVarItalic = /^[A-Za-z]+$/.test(tok) && !uprightFuncs.has(tok.toLowerCase());
                if (runs.length > 0 && runs[runs.length - 1].italic === isVarItalic) {
                    runs[runs.length - 1].text += tok;
                } else {
                    runs.push({ italic: isVarItalic, text: tok });
                }
            });

            return runs.map((r) => {
                if (r.italic) {
                    return `<tspan font-style="italic" font-family="'KaTeX_Math', 'Times New Roman', serif">${escapeHtml(r.text)}</tspan>`;
                }
                return `<tspan font-style="normal" font-family="'KaTeX_Main', 'Times New Roman', serif">${escapeHtml(r.text)}</tspan>`;
            }).join('');
        },

        /**
         * Phân tích cấu trúc dữ liệu Bảng Biến Thiên (dùng chung cho renderVariationTable, Unified Oxy Engine và Explode)
         */
        parseVariationTableData(code) {
            let rowLabels = ['x', "y'", 'y'];
            let xPoints = ['-\\infty', '-1', '3', '+\\infty'];
            let rawRows = [];
            const initIdx = code.search(/\\?tkzTabInit/i);
            if (initIdx >= 0) {
                const initGroups = this.extractBraceGroups(code.slice(initIdx));
                if (initGroups.length >= 2) {
                    rawRows = this.splitTopLevelComma(initGroups[0]).map(r => r.split('/')[0].trim().replace(/\$/g, ''));
                    if (rawRows.length >= 3) {
                        rowLabels = [rawRows[0] || 'x', rawRows[1] || "y'", rawRows[2] || 'y'];
                    } else if (rawRows.length === 2) {
                        rowLabels = [rawRows[0] || 'x', rawRows[1] || "f'(x)"];
                    }
                    const parsed = this.splitTopLevelComma(initGroups[1]).map(s => s.trim().replace(/\$/g, '')).filter(Boolean);
                    if (parsed.length >= 2) xPoints = parsed;
                }
            }

            const hasVarCmd = /\\?tkzTabVar/i.test(code);
            const isSignTableOnly = !hasVarCmd || rawRows.length === 2;
            const numPoints = xPoints.length;

            let rawLineTokens = [];
            const lineIdx = code.search(/\\?tkzTabLine/i);
            if (lineIdx >= 0) {
                const lineGroups = this.extractBraceGroups(code.slice(lineIdx));
                if (lineGroups.length >= 1) {
                    rawLineTokens = lineGroups[0].split(',').map(s => s.trim().replace(/\$/g, ''));
                }
            }

            const intervalSigns = [];
            const pointMarkers = new Array(numPoints).fill('0');
            pointMarkers[0] = '';
            pointMarkers[numPoints - 1] = '';

            if (rawLineTokens.length >= 2 * numPoints - 1) {
                for (let i = 0; i < numPoints - 1; i++) {
                    const ptTok = rawLineTokens[i * 2] || '';
                    const sigTok = rawLineTokens[i * 2 + 1] || '';
                    if (i > 0) {
                        if (ptTok === 'd' || ptTok === '||' || ptTok === '|') pointMarkers[i] = '||';
                        else if (ptTok === 'z' || ptTok === '0') pointMarkers[i] = '0';
                        else pointMarkers[i] = ptTok || '0';
                    }
                    intervalSigns.push(sigTok || (i % 2 === 0 ? '+' : '−'));
                }
                const lastTok = rawLineTokens[2 * (numPoints - 1)] || '';
                if (lastTok === 'd' || lastTok === '||' || lastTok === '|') {
                    pointMarkers[numPoints - 1] = '||';
                }
            } else {
                const compact = rawLineTokens.filter(s => s.length > 0);
                for (let i = 0; i < numPoints - 1; i++) {
                    intervalSigns.push(compact[i * 2] || (i % 2 === 0 ? '+' : '−'));
                    if (i + 1 < numPoints - 1) {
                        const mk = compact[i * 2 + 1] || '0';
                        pointMarkers[i + 1] = (mk === 'd' || mk === '||' || mk === '|') ? '||' : mk;
                    }
                }
                const lastCompact = compact[2 * (numPoints - 1)] || '';
                if (lastCompact === 'd' || lastCompact === '||' || lastCompact === '|') {
                    pointMarkers[numPoints - 1] = '||';
                }
            }

            if (isSignTableOnly) {
                rowLabels = [rawRows[0] || 'x', rawRows[1] || "f'(x)"];
                return { rowLabels, xPoints, numPoints, intervalSigns, pointMarkers, yEntries: [], isSignTableOnly: true };
            }

            let yEntries = [];
            const varIdx = code.search(/\\?tkzTabVar/i);
            if (varIdx >= 0) {
                const varGroups = this.extractBraceGroups(code.slice(varIdx));
                const rawEntries = varGroups.length >= 1 ? this.splitTopLevelComma(varGroups[0]) : [];
                for (let entry of rawEntries) {
                    entry = entry.trim();
                    if (!entry) continue;
                    const entryClean = entry.replace(/\$/g, '').trim();
                    if (/^R(?:\s*\/.*)?$/i.test(entryClean)) {
                        yEntries.push({
                            isDoubleBar: false,
                            isPassThrough: true,
                            type: 'middle',
                            val: ''
                        });
                    } else if (/D[\+\-]|[\+\-]D|\|\|/i.test(entry)) {
                        const cleaned = entry.replace(/\|\|/g, 'D').replace(/\$/g, '');
                        const parts = cleaned.split('/').map(s => s.trim());
                        const flag = parts[0] || '-D+';
                        const leftIsTop = flag.startsWith('+');
                        const rightIsTop = flag.endsWith('+');
                        const leftVal = parts[1] || (leftIsTop ? '+\\infty' : '-\\infty');
                        const rightVal = parts[2] || (rightIsTop ? '+\\infty' : '-\\infty');
                        yEntries.push({
                            isDoubleBar: true,
                            isPassThrough: false,
                            leftType: leftIsTop ? 'top' : 'bottom',
                            rightType: rightIsTop ? 'top' : 'bottom',
                            leftVal,
                            rightVal
                        });
                    } else {
                        const slashIdx = entry.indexOf('/');
                        if (slashIdx >= 0) {
                            let part1 = entry.substring(0, slashIdx).trim().replace(/\$/g, '');
                            let part2 = entry.substring(slashIdx + 1).trim().replace(/\$/g, '');
                            let isTop = false;
                            let valStr = '';
                            if (['+', '-', '+C', '-C', 'D'].includes(part1)) {
                                isTop = part1.includes('+');
                                valStr = part2;
                            } else if (['+', '-', '+C', '-C', 'D'].includes(part2)) {
                                isTop = part2.includes('+');
                                valStr = part1;
                            } else {
                                isTop = part1.includes('+') || part2.includes('+');
                                valStr = part2.length > part1.length ? part2 : part1;
                            }
                            yEntries.push({
                                isDoubleBar: false,
                                isPassThrough: false,
                                type: isTop ? 'top' : 'bottom',
                                val: valStr
                            });
                        }
                    }
                }
            }

            if (yEntries.length === 0) {
                yEntries = [
                    { isDoubleBar: false, isPassThrough: false, type: 'bottom', val: '-\\infty' },
                    { isDoubleBar: false, isPassThrough: false, type: 'top', val: '4' },
                    { isDoubleBar: false, isPassThrough: false, type: 'bottom', val: '-2' },
                    { isDoubleBar: false, isPassThrough: false, type: 'top', val: '+\\infty' }
                ];
            }

            while (yEntries.length < numPoints) {
                const prev = yEntries[yEntries.length - 1];
                const nextType = (prev && prev.type === 'top') ? 'bottom' : 'top';
                yEntries.splice(Math.max(1, yEntries.length - 1), 0, {
                    isDoubleBar: false,
                    isPassThrough: false,
                    type: nextType,
                    val: nextType === 'bottom' ? '−2' : '4'
                });
            }

            for (let i = 1; i < numPoints - 1; i++) {
                if (yEntries[i].isDoubleBar) {
                    pointMarkers[i] = '||';
                } else if (pointMarkers[i] === '||') {
                    const leftSign = intervalSigns[i - 1] || '+';
                    const rightSign = intervalSigns[i] || '+';
                    const leftIsTop = leftSign.includes('+');
                    const rightIsTop = !(rightSign.includes('+'));
                    yEntries[i] = {
                        isDoubleBar: true,
                        isPassThrough: false,
                        leftType: leftIsTop ? 'top' : 'bottom',
                        rightType: rightIsTop ? 'top' : 'bottom',
                        leftVal: leftIsTop ? '+\\infty' : '-\\infty',
                        rightVal: rightIsTop ? '+\\infty' : '-\\infty'
                    };
                }
            }

            const activeIndices = [];
            for (let i = 0; i < numPoints; i++) {
                if (yEntries[i] && !yEntries[i].isPassThrough) activeIndices.push(i);
            }
            for (let k = 0; k < activeIndices.length - 1; k++) {
                const a = activeIndices[k];
                const b = activeIndices[k + 1];
                const segSigns = intervalSigns.slice(a, b);
                const plusCount = segSigns.filter(s => String(s).includes('+')).length;
                const minusCount = segSigns.filter(s => String(s).includes('-') || String(s).includes('−')).length;
                const isInc = plusCount >= minusCount;
                const leftNode = yEntries[a];
                const rightNode = yEntries[b];
                if (leftNode && !leftNode.isDoubleBar) leftNode.type = isInc ? 'bottom' : 'top';
                if (leftNode && leftNode.isDoubleBar) leftNode.rightType = isInc ? 'bottom' : 'top';
                if (rightNode && !rightNode.isDoubleBar) rightNode.type = isInc ? 'top' : 'bottom';
                if (rightNode && rightNode.isDoubleBar) rightNode.leftType = isInc ? 'top' : 'bottom';
            }

            return { rowLabels, xPoints, numPoints, intervalSigns, pointMarkers, yEntries, isSignTableOnly: false };
        },

        /**
         * Ước lượng bề rộng hiển thị (px) của nhãn toán học trong Bảng Biến Thiên (hỗ trợ ∞, −, +, phân số gọn)
         */
        estimateBbtLabelWidthPx(disp, fontSize = 16) {
            const s = String(disp || '').trim();
            if (!s) return 0;
            let w = 0;
            for (const ch of s) {
                if (ch === '∞') w += fontSize * 1.05;
                else if (ch === '+' || ch === '−' || ch === '-') w += fontSize * 0.72;
                else if (ch === ' ') w += fontSize * 0.30;
                else w += fontSize * 0.62;
            }
            return Math.max(fontSize * 0.65, w);
        },

        /**
         * Quy đổi Bảng Biến Thiên sang hệ tọa độ Oxy chuẩn (đơn vị cm: y từ 0 đến 3.4, x từ 0 đến width)
         * Dùng cho Unified Oxy Canvas và chuyển đổi sang nét tự do
         */
        buildVariationTableOxySpec(code) {
            const { rowLabels, xPoints, numPoints, intervalSigns, pointMarkers, yEntries, isSignTableOnly } = this.parseVariationTableData(code);
            const colStep = 2.6;
            const startX = 2.1;
            const xCoords = xPoints.map((_, i) => Number((startX + i * colStep).toFixed(2)));
            const xMin = 0;
            const xMax = Number(Math.max(9.0, xCoords[numPoints - 1] + 0.75).toFixed(2));
            const yMin = isSignTableOnly ? 1.85 : 0;
            const yMax = 3.4;

            const r = (n) => Number(n.toFixed(2));
            const lines = [
                { x1: 0, y1: 3.4, x2: xMax, y2: 3.4, strokeWidth: 1.3 },
                { x1: 1.3, y1: 3.4, x2: 1.3, y2: isSignTableOnly ? 1.85 : 0, strokeWidth: 1.3 },
                { x1: 0, y1: 2.62, x2: xMax, y2: 2.62, strokeWidth: 1.3 },
                { x1: 0, y1: 1.85, x2: xMax, y2: 1.85, strokeWidth: 1.3 }
            ];
            const arrows = [];
            const labels = [
                { x: 0.65, y: 2.98, text: `$${rowLabels[0]}$`, anchor: 'center', italic: true, fontSize: (rowLabels[0] || '').length > 5 ? 14 : 17 },
                { x: 0.65, y: 2.22, text: `$${rowLabels[1]}$`, anchor: 'center', italic: true, fontSize: (rowLabels[1] || '').length > 5 ? 14 : 17 }
            ];
            if (!isSignTableOnly) {
                labels.push({
                    x: 0.65,
                    y: 0.90,
                    text: `$${rowLabels[2]}$`,
                    anchor: 'center',
                    italic: true,
                    fontSize: (rowLabels[2] || '').length > 5 ? 14 : 17
                });
            }

            xPoints.forEach((p, i) => {
                labels.push({ x: xCoords[i], y: 2.98, text: `$${p}$`, anchor: 'center', fontSize: 16 });
            });

            for (let i = 0; i < numPoints; i++) {
                if (i > 0 && i < numPoints - 1) {
                    if (pointMarkers[i] === '||') {
                        const bx = xCoords[i];
                        const barBottom = isSignTableOnly ? 1.85 : 0;
                        lines.push({ x1: r(bx - 0.045), y1: 2.62, x2: r(bx - 0.045), y2: barBottom, strokeWidth: 1.2 });
                        lines.push({ x1: r(bx + 0.045), y1: 2.62, x2: r(bx + 0.045), y2: barBottom, strokeWidth: 1.2 });
                    } else if (pointMarkers[i]) {
                        labels.push({ x: xCoords[i], y: 2.22, text: `$${pointMarkers[i]}$`, anchor: 'center', fontSize: 16 });
                    }
                }
                if (i < numPoints - 1) {
                    const midX = r((xCoords[i] + xCoords[i + 1]) / 2);
                    labels.push({ x: midX, y: 2.22, text: `$${intervalSigns[i] || '+'}$`, anchor: 'center', bold: true, fontSize: 18 });
                }
            }

            if (!isSignTableOnly) {
                const yTop = 1.42;
                const yBot = 0.28;
                const activeIdx = [];
                for (let i = 0; i < numPoints; i++) {
                    const cur = yEntries[i];
                    if (!cur || cur.isPassThrough) continue;
                    activeIdx.push(i);
                    if (cur.isDoubleBar) {
                        const ly = cur.leftType === 'top' ? yTop : yBot;
                        const ry = cur.rightType === 'top' ? yTop : yBot;
                        if ((cur.leftVal || '').trim()) {
                            labels.push({ x: r(xCoords[i] - 0.06), y: ly, text: `$${cur.leftVal}$`, anchor: 'left', fontSize: 15 });
                        }
                        if ((cur.rightVal || '').trim()) {
                            labels.push({ x: r(xCoords[i] + 0.06), y: ry, text: `$${cur.rightVal}$`, anchor: 'right', fontSize: 15 });
                        }
                    } else if ((cur.val || '').trim()) {
                        const py = cur.type === 'top' ? yTop : yBot;
                        labels.push({ x: xCoords[i], y: py, text: `$${cur.val}$`, anchor: 'center', fontSize: 16 });
                    }
                }

                for (let k = 0; k < activeIdx.length - 1; k++) {
                    const i = activeIdx[k];
                    const j = activeIdx[k + 1];
                    const cur = yEntries[i];
                    const nxt = yEntries[j];
                    const startType = cur.isDoubleBar ? cur.rightType : cur.type;
                    const endType = nxt.isDoubleBar ? nxt.leftType : nxt.type;
                    const rawStart = (cur.isDoubleBar ? cur.rightVal : cur.val) || '';
                    const rawEnd = (nxt.isDoubleBar ? nxt.leftVal : nxt.val) || '';
                    const startDisp = rawStart.trim() ? this.formatMathSymbol(rawStart) : '';
                    const endDisp = rawEnd.trim() ? this.formatMathSymbol(rawEnd) : '';

                    const py1 = startType === 'top' ? yTop : yBot;
                    const py2 = endType === 'top' ? yTop : yBot;
                    const isUp = py2 > py1;

                    const startWUnit = startDisp ? this.estimateBbtLabelWidthPx(startDisp, 15) / 42 : 0;
                    const endWUnit = endDisp ? this.estimateBbtLabelWidthPx(endDisp, 15) / 42 : 0;
                    const leftOff = !startDisp ? 0.16 : (cur.isDoubleBar ? Math.max(0.45, 0.24 + startWUnit + 0.14) : Math.max(0.28, startWUnit / 2 + 0.16));
                    const rightOff = !endDisp ? 0.24 : (nxt.isDoubleBar ? Math.max(0.52, 0.24 + endWUnit + 0.22) : Math.max(0.32, endWUnit / 2 + 0.22));

                    const x1 = r(xCoords[i] + leftOff);
                    const y1 = r(isUp ? py1 + 0.12 : py1 - 0.08);
                    const x2 = r(xCoords[j] - rightOff);
                    const y2 = r(isUp ? py2 - 0.08 : py2 + 0.12);

                    if (x2 > x1 + 0.25) {
                        arrows.push({ x1, y1, x2, y2 });
                    }
                }
            }

            return { xMin, xMax, yMin, yMax, lines, arrows, labels };
        },

        /**
         * Phân rã khối Bảng Biến Thiên (\tkzTab...) thành các lệnh TikZ tự do (\draw, \node) trên hệ Oxy
         * Giữ nguyên toàn bộ các nét vẽ thêm (như đường cắt y=m, chú thích) nếu có.
         */
        explodeVariationTableToTikz(rawCode) {
            const spec = this.buildVariationTableOxySpec(rawCode || '');
            const out = ['\\begin{tikzpicture}'];

            spec.lines.forEach(l => {
                out.push(`  \\draw (${l.x1},${l.y1}) -- (${l.x2},${l.y2});`);
            });
            spec.arrows.forEach(a => {
                out.push(`  \\draw[->] (${a.x1},${a.y1}) -- (${a.x2},${a.y2});`);
            });
            spec.labels.forEach(lbl => {
                const posOpt = lbl.anchor === 'left' ? '[left]' : (lbl.anchor === 'right' ? '[right]' : '');
                out.push(`  \\node${posOpt} at (${lbl.x},${lbl.y}) {${lbl.text}};`);
            });

            // Bảo toàn các lệnh vẽ chồng ngoài \tkzTab*
            const cleaned = String(rawCode || '')
                .replace(/\\begin\{tikzpicture\}\s*(?:\[[^\]]*\])?/gi, '')
                .replace(/\\end\{tikzpicture\}/gi, '');
            const stmts = cleaned.split(';');
            for (const rawS of stmts) {
                const s = rawS.trim();
                if (!s) continue;
                const linesOnly = s.split('\n').filter(ln => !/\\tkzTab(Init|Line|Var)/i.test(ln) && !/^%/.test(ln.trim())).join('\n').trim();
                if (linesOnly) {
                    out.push(`  ${linesOnly};`);
                }
            }

            out.push('\\end{tikzpicture}');
            return out.join('\n');
        },

        /**
         * Render Bảng Biến Thiên (Variation Table) thành SVG Vector siêu nét
         * Hỗ trợ đầy đủ cả bảng đa thức và bảng phân thức có hai gạch dọc || (tiệm cận đứng / không xác định)
         */
        renderVariationTable(code) {
            const scaleM = code.match(/\\begin\{tikzpicture\}\s*\[[^\]]*scale\s*=\s*([0-9.]+)/i);
            const sFactor = scaleM ? Math.max(0.7, Math.min(1.4, parseFloat(scaleM[1]) || 1)) : 1;
            const { rowLabels, xPoints, numPoints, intervalSigns, pointMarkers, yEntries, isSignTableOnly } = this.parseVariationTableData(code);
            const width = 580;
            const height = isSignTableOnly ? 98 : 190;

            // Tính toán toạ độ cột phân bổ đều
            const startX = 122;
            const endX = width - 42;
            const stepX = (endX - startX) / Math.max(1, numPoints - 1);
            const xCoords = xPoints.map((_, i) => Math.round(startX + i * stepX));

            const xTexts = xPoints.map((p, i) => {
                return this.renderMathLabelSvg(xCoords[i], 30, `$${p}$`, '', '', '#000000', 17);
            }).join('');

            // Sinh dấu đạo hàm y' và hai gạch dọc || (nếu có)
            let yPrimeElements = '';
            let doubleBarLines = '';
            const doubleBarY2 = isSignTableOnly ? 88 : (height - 10);
            for (let i = 0; i < numPoints; i++) {
                if (i > 0 && i < numPoints - 1) {
                    if (pointMarkers[i] === '||') {
                        const bx = xCoords[i];
                        doubleBarLines += `
                            <line x1="${bx - 2.2}" y1="48" x2="${bx - 2.2}" y2="${doubleBarY2}" stroke="#000000" stroke-width="1.2"/>
                            <line x1="${bx + 2.2}" y1="48" x2="${bx + 2.2}" y2="${doubleBarY2}" stroke="#000000" stroke-width="1.2"/>
                        `;
                    } else if (pointMarkers[i]) {
                        yPrimeElements += this.renderMathLabelSvg(xCoords[i], 68, `$${pointMarkers[i]}$`, '', '', '#000000', 17);
                    }
                } else if (i === numPoints - 1 && pointMarkers[i] === '||') {
                    const bx = xCoords[i];
                    doubleBarLines += `
                        <line x1="${bx - 2.2}" y1="48" x2="${bx - 2.2}" y2="88" stroke="#000000" stroke-width="1.2"/>
                        <line x1="${bx + 2.2}" y1="48" x2="${bx + 2.2}" y2="88" stroke="#000000" stroke-width="1.2"/>
                    `;
                }
                if (i < numPoints - 1) {
                    const midX = Math.round((xCoords[i] + xCoords[i + 1]) / 2);
                    const sign = this.formatMathSymbol(intervalSigns[i] || '+');
                    yPrimeElements += `<text x="${midX}" y="73" fill="#000000" font-weight="bold" text-anchor="middle" font-size="19">${escapeHtml(sign)}</text>`;
                }
            }

            const tabMarkerId = `arrowTab_${Math.floor(Math.random() * 1000000)}`;

            // Sinh các mũi tên và điểm cực trị / giới hạn ở hàng y (bỏ qua nếu là bảng xét dấu 2 hàng)
            let yElements = '';
            if (!isSignTableOnly) {
                const activeIdx = [];
                for (let i = 0; i < numPoints; i++) {
                    const cur = yEntries[i];
                    if (!cur || cur.isPassThrough) continue;
                    activeIdx.push(i);
                    if (cur.isDoubleBar) {
                        const lPosY = cur.leftType === 'top' ? 112 : 172;
                        const rPosY = cur.rightType === 'top' ? 112 : 172;
                        if ((cur.leftVal || '').trim()) {
                            yElements += this.renderMathLabelSvg(xCoords[i] - 2, lPosY - 5, `$${cur.leftVal}$`, 'left', 'left', '#000000', 16);
                        }
                        if ((cur.rightVal || '').trim()) {
                            yElements += this.renderMathLabelSvg(xCoords[i] + 2, rPosY - 5, `$${cur.rightVal}$`, 'right', 'right', '#000000', 16);
                        }
                    } else if ((cur.val || '').trim()) {
                        const posY = cur.type === 'top' ? 112 : 172;
                        yElements += this.renderMathLabelSvg(xCoords[i], posY - 5, `$${cur.val}$`, '', '', '#000000', 17);
                    }
                }

                for (let k = 0; k < activeIdx.length - 1; k++) {
                    const i = activeIdx[k];
                    const j = activeIdx[k + 1];
                    const cur = yEntries[i];
                    const nxt = yEntries[j];
                    const startType = cur.isDoubleBar ? cur.rightType : cur.type;
                    const endType = nxt.isDoubleBar ? nxt.leftType : nxt.type;
                    const rawStart = (cur.isDoubleBar ? cur.rightVal : cur.val) || '';
                    const rawEnd = (nxt.isDoubleBar ? nxt.leftVal : nxt.val) || '';
                    const startDisp = rawStart.trim() ? this.formatMathSymbol(rawStart) : '';
                    const endDisp = rawEnd.trim() ? this.formatMathSymbol(rawEnd) : '';

                    const posY1 = startType === 'top' ? 112 : 172;
                    const posY2 = endType === 'top' ? 112 : 172;
                    const isUp = posY2 < posY1;

                    const startW = startDisp ? this.estimateBbtLabelWidthPx(startDisp, cur.isDoubleBar ? 16 : 17) : 0;
                    const endW = endDisp ? this.estimateBbtLabelWidthPx(endDisp, nxt.isDoubleBar ? 16 : 17) : 0;
                    let leftOffset = !startDisp ? 10 : (cur.isDoubleBar ? Math.ceil(10 + startW + 8) : Math.max(15, Math.ceil(startW / 2 + 8)));
                    let rightOffset = !endDisp ? 16 : (nxt.isDoubleBar ? Math.ceil(10 + endW + 12) : Math.max(18, Math.ceil(endW / 2 + 12)));

                    const colSpanPx = xCoords[j] - xCoords[i];
                    if (colSpanPx - leftOffset - rightOffset < 16 && colSpanPx > 32) {
                        const overflow = 16 - (colSpanPx - leftOffset - rightOffset);
                        const minLeft = !startDisp ? 8 : (cur.isDoubleBar ? Math.ceil(10 + startW + 3) : 12);
                        const minRight = !endDisp ? 12 : (nxt.isDoubleBar ? Math.ceil(10 + endW + 6) : 14);
                        const trimL = Math.min(Math.max(0, leftOffset - minLeft), Math.ceil(overflow / 2));
                        const trimR = Math.min(Math.max(0, rightOffset - minRight), overflow - trimL);
                        leftOffset -= trimL;
                        rightOffset -= trimR;
                    }

                    const x1 = xCoords[i] + leftOffset;
                    const y1 = isUp ? posY1 - 6 : posY1 + 4;
                    const x2 = xCoords[j] - rightOffset;
                    const y2 = isUp ? posY2 + 4 : posY2 - 6;

                    if (x2 > x1 + 12) {
                        yElements += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000000" stroke-width="1.3" stroke-linecap="butt" marker-end="url(#${tabMarkerId})"/>`;
                    }
                }
            }

            const row0FontSize = (rowLabels[0] || '').length > 5 ? 14 : 18;
            const row1FontSize = (rowLabels[1] || '').length > 5 ? 14 : 18;
            const row2FontSize = (rowLabels[2] || '').length > 5 ? 14 : 18;

            return `
                <svg width="${Math.round(width * sFactor)}" height="${Math.round(height * sFactor)}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" style="font-family: 'KaTeX_Main', 'Times New Roman', Cambria, serif; font-size: 18px; display: inline-block; background: #FFFFFF;">
                    <defs>
                        <marker id="${tabMarkerId}" markerWidth="12" markerHeight="10" refX="5.5" refY="5" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
                            <path d="M 0 1.2 Q 2.8 5 0 8.8 L 11 5 Z" fill="#000000"/>
                        </marker>
                    </defs>

                    <line x1="10" y1="10" x2="${width - 10}" y2="10" stroke="#000000" stroke-width="1.3"/>
                    <line x1="78" y1="10" x2="78" y2="${isSignTableOnly ? 88 : (height - 10)}" stroke="#000000" stroke-width="1.3"/>
                    <line x1="10" y1="48" x2="${width - 10}" y2="48" stroke="#000000" stroke-width="1.3"/>
                    <line x1="10" y1="88" x2="${width - 10}" y2="88" stroke="#000000" stroke-width="1.3"/>

                    <text x="44" y="35" fill="#000000" text-anchor="middle" font-family="'KaTeX_Main', 'Times New Roman', serif" font-style="normal" font-size="${row0FontSize}">${this.formatMathSvgTspans(this.formatMathSymbol(rowLabels[0]), { forceMath: true })}</text>
                    <text x="44" y="73" fill="#000000" text-anchor="middle" font-family="'KaTeX_Main', 'Times New Roman', serif" font-style="normal" font-size="${row1FontSize}">${this.formatMathSvgTspans(this.formatMathSymbol(rowLabels[1]), { forceMath: true })}</text>
                    ${isSignTableOnly ? '' : `<text x="44" y="144" fill="#000000" text-anchor="middle" font-family="'KaTeX_Main', 'Times New Roman', serif" font-style="normal" font-size="${row2FontSize}">${this.formatMathSvgTspans(this.formatMathSymbol(rowLabels[2]), { forceMath: true })}</text>`}

                    ${xTexts}
                    ${doubleBarLines}
                    ${yPrimeElements}
                    ${yElements}
                </svg>
            `;
        },

        /**
         * Đọc cặp ngoặc cân bằng (...) hoặc {...} bắt đầu tại openIdx
         */
        readBalancedDelimiter(str, openIdx, openCh = '(', closeCh = ')') {
            if (!str || openIdx < 0 || str[openIdx] !== openCh) return null;
            let pDepth = 0;
            let bDepth = 0;
            for (let i = openIdx; i < str.length; i++) {
                const ch = str[i];
                if (ch === '(') pDepth++;
                else if (ch === ')') pDepth = Math.max(0, pDepth - 1);
                else if (ch === '{') bDepth++;
                else if (ch === '}') bDepth = Math.max(0, bDepth - 1);
                if (i > openIdx && ch === closeCh && pDepth === 0 && bDepth === 0) {
                    return { inner: str.slice(openIdx + 1, i), endIdx: i + 1 };
                }
            }
            return null;
        },

        /**
         * Phân tích màu sắc TikZ (hỗ trợ cyan, white, black, blue!20, cyan!25, \definecolor, fill=..., draw=...)
         */
        parseTikzColorSpec(opts, fallback = '#0F172A', preferRole = 'any', customColors = null) {
            if (!opts || !String(opts).trim()) {
                return { color: fallback, hasTint: false, isWhite: false };
            }
            const palette = {
                red: [220, 38, 38],
                blue: [37, 99, 235],
                cyan: [6, 182, 212],
                sky: [14, 165, 233],
                teal: [20, 184, 166],
                emerald: [5, 150, 105],
                green: [5, 150, 105],
                orange: [217, 119, 6],
                amber: [217, 119, 6],
                yellow: [234, 179, 8],
                purple: [124, 58, 237],
                violet: [124, 58, 237],
                pink: [236, 72, 153],
                magenta: [236, 72, 153],
                brown: [146, 64, 14],
                gray: [100, 116, 139],
                grey: [100, 116, 139],
                slate: [100, 116, 139],
                black: [15, 23, 42],
                white: [255, 255, 255]
            };
            if (customColors && typeof customColors === 'object') {
                Object.keys(customColors).forEach((k) => {
                    palette[k.toLowerCase()] = customColors[k];
                });
            }
            const toHex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();

            const parseToken = (rawTok) => {
                const m = String(rawTok || '').trim().match(/^([a-zA-Z]+)(?:!([0-9.]+)(?:!([a-zA-Z]+))?)?$/);
                if (!m) return null;
                const c1 = palette[m[1].toLowerCase()];
                if (!c1) return null;
                if (m[2] !== undefined) {
                    const p = Math.max(0, Math.min(100, parseFloat(m[2]))) / 100;
                    const c2 = (m[3] && palette[m[3].toLowerCase()]) ? palette[m[3].toLowerCase()] : [255, 255, 255];
                    const mixed = [0, 1, 2].map(k => c1[k] * p + c2[k] * (1 - p));
                    return { color: toHex(mixed), hasTint: true, isWhite: false };
                }
                return { color: toHex(c1), hasTint: false, isWhite: m[1].toLowerCase() === 'white' };
            };

            const s = String(opts);
            if (preferRole === 'fill') {
                const fm = s.match(/\bfill\s*=\s*([^,\]]+)/i);
                if (fm) {
                    const r = parseToken(fm[1]);
                    if (r) return r;
                }
            } else if (preferRole === 'stroke') {
                const dm = s.match(/\bdraw\s*=\s*([^,\]]+)/i);
                if (dm) {
                    const r = parseToken(dm[1]);
                    if (r) return r;
                }
            }

            const parts = s.split(',');
            for (const part of parts) {
                const t = part.trim();
                if (!t || /^(?:opacity|fill\s*opacity|draw\s*opacity|line\s*width|domain|samples|scale|variable)\s*=/i.test(t)) continue;
                const eqIdx = t.indexOf('=');
                const candidate = eqIdx >= 0 ? t.slice(eqIdx + 1).trim() : t;
                if (eqIdx >= 0) {
                    const key = t.slice(0, eqIdx).trim().toLowerCase();
                    if (preferRole === 'fill' && key === 'draw') continue;
                    if (preferRole === 'stroke' && key === 'fill') continue;
                }
                const parsed = parseToken(candidate);
                if (parsed) return parsed;
            }
            return { color: fallback, hasTint: false, isWhite: false };
        },

        /**
         * Đánh giá biểu thức toán học từ mã TikZ (hỗ trợ ngoặc lồng nhau \frac, \sqrt, sin, cos, ln, exp, abs)
         */
        compileTikzExpression(rawExpr, varName = 'x') {
            if (!rawExpr) return null;
            let expr = String(rawExpr).trim();
            // Cho phép người dùng gõ tự nhiên "y = ..." hoặc "f(x) = ..."
            expr = expr.replace(/^(?:y|[fgh]\s*\(\s*x\s*\))\s*=\s*/i, '').trim();
            if (!expr) return null;
            const vEsc = String(varName || 'x').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            expr = expr.replace(/−/g, '-')
                       .replace(new RegExp(`\\\\${vEsc}\\b`, 'g'), 'x')
                       .replace(/\\x\b/g, 'x')
                       .replace(/\\cdot\b/g, '*');

            // Giải phóng các hàm LaTeX nhiều tầng ngoặc nhọn: \frac{a}{b}, \dfrac{a}{b}, \sqrt{a}
            for (let pass = 0; pass < 4; pass++) {
                expr = expr.replace(/\\d?frac\{([^\{\}]*)\}\{([^\{\}]*)\}/g, '(($1)/($2))')
                           .replace(/\\sqrt\{([^\{\}]*)\}/g, '__SQRT__($1)');
            }
            expr = expr.replace(/\{/g, '(').replace(/\}/g, ')');
            expr = expr.replace(/\\pi\b/g, '3.141592653589793');

            // Chuyển hàm lượng giác / logarit sang token tạm để không vướng nhân ẩn với chữ 'x' (như exp)
            // Hỗ trợ chuẩn TikZ: sin(... r) là radian; nếu có quy đổi độ (180/90/360) thì đổi từ độ sang radian
            expr = expr.replace(/\\?sin\s*\(([^()]*?)\s+r\s*\)/gi, '__SIN__($1)')
                       .replace(/\\?cos\s*\(([^()]*?)\s+r\s*\)/gi, '__COS__($1)')
                       .replace(/\\?tan\s*\(([^()]*?)\s+r\s*\)/gi, '__TAN__($1)')
                       .replace(/\\?sin\s*\(([^()]*(?:180|360|90)[^()]*)\)/gi, '__SIN__((($1)*3.141592653589793/180))')
                       .replace(/\\?cos\s*\(([^()]*(?:180|360|90)[^()]*)\)/gi, '__COS__((($1)*3.141592653589793/180))')
                       .replace(/\\?tan\s*\(([^()]*(?:180|360|90)[^()]*)\)/gi, '__TAN__((($1)*3.141592653589793/180))')
                       .replace(/\\?sin\s*\(/gi, '__SIN__(')
                       .replace(/\\?cos\s*\(/gi, '__COS__(')
                       .replace(/\\?tan\s*\(/gi, '__TAN__(')
                       .replace(/\\?abs\s*\(/gi, '__ABS__(')
                       .replace(/\\?(?:ln|log)\s*\(/gi, '__LOG__(')
                       .replace(/\\?exp\s*\(/gi, '__EXP__(')
                       .replace(/\\?sqrt\s*\(/gi, '__SQRT__(');

            // Đổi hằng số Euler e độc lập sang số thực (tránh đụng __EXP__)
            expr = expr.replace(/\be\b/g, '2.718281828459045');

            // Chèn dấu nhân ẩn: 3x -> 3*x, 2( -> 2*(, )( -> )*(, )x -> )*x
            expr = expr.replace(/(\d)(x|\(|__)/g, '$1*$2')
                       .replace(/(x|\))(\(|__)/g, '$1*$2')
                       .replace(/(\))(\d|x)/g, '$1*$2');

            // Lũy thừa a^b cân bằng ngoặc (hỗ trợ cả ((x-1)/2)^2 và 2^(-x))
            let powGuard = 0;
            while (expr.includes('^') && powGuard++ < 16) {
                const caretIdx = expr.indexOf('^');
                let leftStart = caretIdx - 1;
                while (leftStart >= 0 && /\s/.test(expr[leftStart])) leftStart--;
                let baseStr = '';
                if (leftStart >= 0 && expr[leftStart] === ')') {
                    let depth = 0, p = leftStart;
                    for (; p >= 0; p--) {
                        if (expr[p] === ')') depth++;
                        else if (expr[p] === '(') {
                            depth--;
                            if (depth === 0) break;
                        }
                    }
                    if (p < 0) break;
                    // Kéo theo tiền tố tên hàm nếu là __SIN__(...)
                    while (p > 0 && /[A-Za-z0-9_]/.test(expr[p - 1])) p--;
                    leftStart = p;
                    baseStr = expr.slice(leftStart, caretIdx).trim();
                } else {
                    let p = leftStart;
                    while (p >= 0 && /[a-zA-Z0-9_.]/.test(expr[p])) p--;
                    leftStart = p + 1;
                    baseStr = expr.slice(leftStart, caretIdx).trim();
                }

                let rightStart = caretIdx + 1;
                while (rightStart < expr.length && /\s/.test(expr[rightStart])) rightStart++;
                let rightEnd = rightStart;
                let expStr = '';
                if (rightStart < expr.length && expr[rightStart] === '(') {
                    const bal = this.readBalancedDelimiter(expr, rightStart, '(', ')');
                    if (!bal) break;
                    rightEnd = bal.endIdx;
                    expStr = '(' + bal.inner + ')';
                } else {
                    if (expr[rightEnd] === '-' || expr[rightEnd] === '+') rightEnd++;
                    while (rightEnd < expr.length && /[a-zA-Z0-9_.]/.test(expr[rightEnd])) rightEnd++;
                    expStr = expr.slice(rightStart, rightEnd).trim();
                }

                if (!baseStr || !expStr) break;
                expr = expr.slice(0, leftStart) + `__POW__(${baseStr},${expStr})` + expr.slice(rightEnd);
            }

            expr = expr.replace(/__POW__/g, 'Math.pow')
                       .replace(/__SQRT__/g, 'Math.sqrt')
                       .replace(/__SIN__/g, 'Math.sin')
                       .replace(/__COS__/g, 'Math.cos')
                       .replace(/__TAN__/g, 'Math.tan')
                       .replace(/__ABS__/g, 'Math.abs')
                       .replace(/__LOG__/g, 'Math.log')
                       .replace(/__EXP__/g, 'Math.exp');

            const stripped = expr.replace(/Math\.(pow|sqrt|abs|sin|cos|tan|exp|log)/g, '');
            if (!/^[0-9x+\-*/().,\s]+$/.test(stripped)) {
                return null;
            }

            try {
                const fn = new Function('x', `return (${expr});`);
                fn(0.37);
                return fn;
            } catch (e) {
                return null;
            }
        },

        /**
         * Phân tích chuỗi path TikZ phức hợp thành danh sách subpath SVG (hỗ trợ rectangle, plot[domain], parabola, arc, controls, --, |-, -|, cycle)
         */
        parseTikzPathBody(cleanPath, resolvePt, trackPt, stmtOpts = '') {
            const subpaths = [];
            let curSub = null;
            let lastPt = null;
            let pendingJoin = null;
            const s = String(cleanPath || '');
            let i = 0;

            const startOrJoin = (pt, joinKind) => {
                if (!pt || isNaN(pt.x) || isNaN(pt.y)) return;
                if (!curSub || !joinKind) {
                    curSub = { ops: [{ type: 'M', pt }], closed: false };
                    subpaths.push(curSub);
                    trackPt(pt);
                } else if (joinKind === '|-') {
                    const mid = { x: lastPt ? lastPt.x : pt.x, y: pt.y };
                    curSub.ops.push({ type: 'L', pt: mid }, { type: 'L', pt });
                    trackPt(mid);
                    trackPt(pt);
                } else if (joinKind === '-|') {
                    const mid = { x: pt.x, y: lastPt ? lastPt.y : pt.y };
                    curSub.ops.push({ type: 'L', pt: mid }, { type: 'L', pt });
                    trackPt(mid);
                    trackPt(pt);
                } else {
                    curSub.ops.push({ type: 'L', pt });
                    trackPt(pt);
                }
                lastPt = pt;
            };

            const skipWs = () => {
                while (i < s.length && /\s/.test(s[i])) i++;
            };

            while (i < s.length) {
                skipWs();
                if (i >= s.length) break;

                if (s.startsWith('--', i)) {
                    pendingJoin = '--';
                    i += 2;
                    continue;
                }
                if (s.startsWith('|-', i)) {
                    pendingJoin = '|-';
                    i += 2;
                    continue;
                }
                if (s.startsWith('-|', i)) {
                    pendingJoin = '-|';
                    i += 2;
                    continue;
                }

                const rest = s.slice(i);

                const cycM = rest.match(/^cycle\b/i);
                if (cycM) {
                    if (curSub) curSub.closed = true;
                    pendingJoin = null;
                    i += cycM[0].length;
                    continue;
                }

                const rectM = rest.match(/^rectangle\b/i);
                if (rectM) {
                    i += rectM[0].length;
                    skipWs();
                    if (s[i] === '(') {
                        const bal = this.readBalancedDelimiter(s, i, '(', ')');
                        if (bal) {
                            i = bal.endIdx;
                            const p2 = resolvePt(bal.inner);
                            const p1 = lastPt;
                            if (p1 && p2) {
                                const rOps = [
                                    { type: 'M', pt: { x: p1.x, y: p1.y } },
                                    { type: 'L', pt: { x: p2.x, y: p1.y } },
                                    { type: 'L', pt: { x: p2.x, y: p2.y } },
                                    { type: 'L', pt: { x: p1.x, y: p2.y } }
                                ];
                                if (curSub && curSub.ops.length === 1) {
                                    curSub.ops = rOps;
                                    curSub.closed = true;
                                } else {
                                    curSub = { ops: rOps, closed: true };
                                    subpaths.push(curSub);
                                }
                                trackPt(p1);
                                trackPt(p2);
                                lastPt = p2;
                                curSub = null;
                                pendingJoin = null;
                            }
                        }
                    }
                    continue;
                }

                const paraM = rest.match(/^parabola\b/i);
                if (paraM) {
                    i += paraM[0].length;
                    skipWs();
                    if (s[i] === '[') {
                        const optB = this.readBalancedDelimiter(s, i, '[', ']');
                        if (optB) i = optB.endIdx;
                        skipWs();
                    }
                    const p0 = lastPt;
                    let pBend = null;
                    if (/^bend\b/i.test(s.slice(i))) {
                        i += 4;
                        skipWs();
                        if (/^at\b/i.test(s.slice(i))) {
                            i += 2;
                            skipWs();
                        }
                        if (s[i] === '(') {
                            const bBal = this.readBalancedDelimiter(s, i, '(', ')');
                            if (bBal) {
                                i = bBal.endIdx;
                                pBend = resolvePt(bBal.inner);
                            }
                            skipWs();
                        }
                    }
                    let pEnd = null;
                    if (s[i] === '(') {
                        const eBal = this.readBalancedDelimiter(s, i, '(', ')');
                        if (eBal) {
                            i = eBal.endIdx;
                            pEnd = resolvePt(eBal.inner);
                        }
                    }
                    if (p0 && pEnd) {
                        if (!curSub) {
                            curSub = { ops: [{ type: 'M', pt: p0 }], closed: false };
                            subpaths.push(curSub);
                            trackPt(p0);
                        }
                        if (pBend) {
                            const N1 = 24;
                            for (let k = 1; k <= N1; k++) {
                                const t = k / N1;
                                const pt = { x: p0.x + t * (pBend.x - p0.x), y: pBend.y + (p0.y - pBend.y) * Math.pow(1 - t, 2) };
                                curSub.ops.push({ type: 'L', pt });
                                trackPt(pt);
                            }
                            for (let k = 1; k <= N1; k++) {
                                const t = k / N1;
                                const pt = { x: pBend.x + t * (pEnd.x - pBend.x), y: pBend.y + (pEnd.y - pBend.y) * t * t };
                                curSub.ops.push({ type: 'L', pt });
                                trackPt(pt);
                            }
                        } else {
                            const N = 30;
                            for (let k = 1; k <= N; k++) {
                                const t = k / N;
                                const pt = { x: p0.x + t * (pEnd.x - p0.x), y: p0.y + (pEnd.y - p0.y) * t * t };
                                curSub.ops.push({ type: 'L', pt });
                                trackPt(pt);
                            }
                        }
                        lastPt = pEnd;
                        pendingJoin = null;
                    }
                    continue;
                }

                const plotM = rest.match(/^plot\b/i);
                if (plotM) {
                    i += plotM[0].length;
                    skipWs();
                    let plotOpts = '';
                    if (s[i] === '[') {
                        const optB = this.readBalancedDelimiter(s, i, '[', ']');
                        if (optB) {
                            plotOpts = optB.inner;
                            i = optB.endIdx;
                        }
                        skipWs();
                    }
                    const combinedOpts = `${stmtOpts},${plotOpts}`;

                    if (/^coordinates\b/i.test(s.slice(i))) {
                        i += 11;
                        skipWs();
                        if (s[i] === '{') {
                            const cBal = this.readBalancedDelimiter(s, i, '{', '}');
                            if (cBal) {
                                i = cBal.endIdx;
                                const pts = [...cBal.inner.matchAll(/\(\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*\)/g)]
                                    .map(m => ({ x: parseFloat(m[1]), y: parseFloat(m[2]) }));
                                pts.forEach((pt, idx) => startOrJoin(pt, idx === 0 ? (pendingJoin || (curSub ? '--' : null)) : '--'));
                                pendingJoin = null;
                            }
                        }
                        continue;
                    }

                    if (s[i] === '(') {
                        const pBal = this.readBalancedDelimiter(s, i, '(', ')');
                        if (pBal) {
                            i = pBal.endIdx;
                            const parts = this.splitTopLevelComma(pBal.inner);
                            const stripOuterBraces = (v) => {
                                const tv = String(v || '').trim();
                                return (tv.startsWith('{') && tv.endsWith('}')) ? tv.slice(1, -1).trim() : tv;
                            };
                            const xRaw = parts.length >= 2 ? stripOuterBraces(parts[0]) : '\\x';
                            const yRaw = parts.length >= 2 ? stripOuterBraces(parts[1]) : stripOuterBraces(parts[0]);

                            const varM = combinedOpts.match(/variable\s*=\s*\\?([a-zA-Z]+)/i);
                            const varName = varM ? varM[1] : 'x';
                            const domM = combinedOpts.match(/domain\s*=\s*([\-+0-9.]+)\s*:\s*([\-+0-9.]+)/i);
                            const smpM = combinedOpts.match(/samples\s*=\s*(\d+)/i);
                            const d0 = domM ? parseFloat(domM[1]) : -3;
                            const d1 = domM ? parseFloat(domM[2]) : 3;
                            const samples = Math.min(180, Math.max(40, smpM ? parseInt(smpM[1], 10) : 80));

                            const isSimpleVar = new RegExp(`^\\\\?(?:${varName}|x)$`, 'i').test(xRaw);
                            const xFn = isSimpleVar ? ((t) => t) : this.compileTikzExpression(xRaw, varName);
                            const yFn = this.compileTikzExpression(yRaw, varName);

                            if (xFn && yFn && !isNaN(d0) && !isNaN(d1)) {
                                let firstConnected = false;
                                const firstJoin = pendingJoin || (curSub ? '--' : null);
                                for (let k = 0; k <= samples; k++) {
                                    const t = d0 + (d1 - d0) * (k / samples);
                                    const px = xFn(t);
                                    const py = yFn(t);
                                    if (isFinite(px) && isFinite(py)) {
                                        const pt = { x: px, y: py };
                                        startOrJoin(pt, !firstConnected ? firstJoin : '--');
                                        firstConnected = true;
                                    }
                                }
                                pendingJoin = null;
                            }
                        }
                        continue;
                    }
                    continue;
                }

                const ctrlM = rest.match(/^\.\.\s*controls\b/i);
                if (ctrlM) {
                    i += ctrlM[0].length;
                    skipWs();
                    let c1 = null, c2 = null, pEnd = null;
                    if (s[i] === '(') {
                        const b1 = this.readBalancedDelimiter(s, i, '(', ')');
                        if (b1) { i = b1.endIdx; c1 = resolvePt(b1.inner); }
                    }
                    skipWs();
                    if (/^and\b/i.test(s.slice(i))) {
                        i += 3;
                        skipWs();
                        if (s[i] === '(') {
                            const b2 = this.readBalancedDelimiter(s, i, '(', ')');
                            if (b2) { i = b2.endIdx; c2 = resolvePt(b2.inner); }
                        }
                        skipWs();
                    }
                    if (s.startsWith('..', i)) {
                        i += 2;
                        skipWs();
                    }
                    if (s[i] === '(') {
                        const be = this.readBalancedDelimiter(s, i, '(', ')');
                        if (be) { i = be.endIdx; pEnd = resolvePt(be.inner); }
                    }
                    if (c1 && pEnd) {
                        if (!curSub && lastPt) {
                            curSub = { ops: [{ type: 'M', pt: lastPt }], closed: false };
                            subpaths.push(curSub);
                        }
                        if (curSub) {
                            const cc2 = c2 || c1;
                            curSub.ops.push({ type: 'C', c1, c2: cc2, pt: pEnd });
                            trackPt(c1); trackPt(cc2); trackPt(pEnd);
                            lastPt = pEnd;
                        }
                    }
                    pendingJoin = null;
                    continue;
                }

                const arcM = rest.match(/^arc\s*(?:\(\s*([\-+0-9.]+)\s*:\s*([\-+0-9.]+)\s*:\s*([0-9.]+)(?:cm|pt)?(?:\s+and\s+([0-9.]+)(?:cm|pt)?)?\s*\)|\[([^\]]+)\])/i);
                if (arcM) {
                    i += arcM[0].length;
                    let a1Deg = 0, a2Deg = 180, rx = 1, ry = 1;
                    if (arcM[1] !== undefined) {
                        a1Deg = parseFloat(arcM[1]);
                        a2Deg = parseFloat(arcM[2]);
                        rx = parseFloat(arcM[3]);
                        ry = arcM[4] ? parseFloat(arcM[4]) : rx;
                    } else if (arcM[5]) {
                        const aOpts = arcM[5];
                        const saM = aOpts.match(/start\s*angle\s*=\s*([\-+0-9.]+)/i);
                        const eaM = aOpts.match(/end\s*angle\s*=\s*([\-+0-9.]+)/i);
                        const xrM = aOpts.match(/x\s*radius\s*=\s*([0-9.]+)/i);
                        const yrM = aOpts.match(/y\s*radius\s*=\s*([0-9.]+)/i);
                        const rrM = aOpts.match(/\bradius\s*=\s*([0-9.]+)/i);
                        if (saM) a1Deg = parseFloat(saM[1]);
                        if (eaM) a2Deg = parseFloat(eaM[1]);
                        rx = xrM ? parseFloat(xrM[1]) : (rrM ? parseFloat(rrM[1]) : 1);
                        ry = yrM ? parseFloat(yrM[1]) : rx;
                    }
                    const p0 = lastPt;
                    if (p0 && !isNaN(rx) && !isNaN(ry)) {
                        const a1 = a1Deg * Math.PI / 180;
                        const a2 = a2Deg * Math.PI / 180;
                        const cx = p0.x - rx * Math.cos(a1);
                        const cy = p0.y - ry * Math.sin(a1);
                        const endPt = { x: cx + rx * Math.cos(a2), y: cy + ry * Math.sin(a2) };
                        for (let k = 0; k <= 8; k++) {
                            const ang = a1 + (a2 - a1) * (k / 8);
                            trackPt({ x: cx + rx * Math.cos(ang), y: cy + ry * Math.sin(ang) });
                        }
                        if (!curSub) {
                            curSub = { ops: [{ type: 'M', pt: p0 }], closed: false };
                            subpaths.push(curSub);
                        }
                        curSub.ops.push({ type: 'A', rx, ry, a1, a2, pt: endPt });
                        lastPt = endPt;
                    }
                    pendingJoin = null;
                    continue;
                }

                if (s[i] === '(') {
                    const pBal = this.readBalancedDelimiter(s, i, '(', ')');
                    if (pBal) {
                        i = pBal.endIdx;
                        const pt = resolvePt(pBal.inner);
                        if (pt) {
                            startOrJoin(pt, pendingJoin);
                            pendingJoin = null;
                        }
                        continue;
                    }
                }

                i++;
            }

            return subpaths;
        },

        /**
         * Render hợp nhất mọi loại hình TikZ trên cùng một hệ quy chiếu Oxy:
         * Bảng biến thiên (+ nét vẽ đè), Đồ thị hàm số y=f(x), Đường cong Spline, Hình học phẳng/không gian, KaTeX labels.
         * @param {string} rawTikz
         * @param {Object} options - { width, height, pad, fixedBounds, hideBackground, allowEmpty, returnMeta, graphScaleBase }
         */
        renderUnifiedTikz(rawTikz, options = {}) {
            const rawStr = String(rawTikz || '').trim();
            const lockedCommentBounds = this.parseLockedBoundsComment(rawStr);
            const code = rawStr.split('\n')
                .map(line => {
                    const idx = line.indexOf('%');
                    return idx >= 0 ? line.substring(0, idx) : line;
                })
                .join('\n')
                .trim();

            let expandedCode = code;

            // Hỗ trợ \definecolor{name}{RGB|rgb|HTML}{...}
            const customColors = {};
            expandedCode = expandedCode.replace(/\\definecolor\s*\{([^\}]+)\}\s*\{([^\}]+)\}\s*\{([^\}]+)\}\s*;?/gi, (_, name, model, val) => {
                const cname = name.trim().toLowerCase();
                const cmodel = model.trim();
                const parts = val.split(',').map(v => parseFloat(v.trim()));
                if (cmodel === 'RGB' && parts.length >= 3 && parts.slice(0, 3).every(n => isFinite(n))) {
                    customColors[cname] = parts.slice(0, 3);
                } else if (cmodel === 'rgb' && parts.length >= 3 && parts.slice(0, 3).every(n => isFinite(n))) {
                    customColors[cname] = parts.slice(0, 3).map(n => Math.round(n * 255));
                } else if (/^HTML$/i.test(cmodel)) {
                    const hex = val.trim().replace(/^#/, '');
                    if (/^[0-9a-f]{6}$/i.test(hex)) {
                        customColors[cname] = [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
                    }
                }
                return '';
            });

            // Hỗ trợ \def\var{val} và \pgfmathsetmacro{\var}{val}
            const tikzMacros = {};
            expandedCode = expandedCode.replace(/\\def\s*\\([A-Za-z]+)\s*\{([^\}]*)\}\s*;?/g, (_, mName, mVal) => {
                if (mName !== 'x' && mName !== 'y') tikzMacros[mName] = mVal.trim();
                return '';
            });
            expandedCode = expandedCode.replace(/\\pgfmathsetmacro\s*\{\s*\\?([A-Za-z]+)\s*\}\s*\{([^\}]*)\}\s*;?/gi, (_, mName, mVal) => {
                if (mName !== 'x' && mName !== 'y') tikzMacros[mName] = mVal.trim();
                return '';
            });
            Object.keys(tikzMacros).sort((a, b) => b.length - a.length).forEach((mName) => {
                const mEsc = mName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                expandedCode = expandedCode.replace(new RegExp(`\\\\${mEsc}(?![A-Za-z])`, 'g'), tikzMacros[mName]);
            });

            const normalizedCode = expandedCode
                .replace(/(\\tkzMarkRightAngle(?:\[[^\]]*\])?\([^\)]+\))\s*(?!;)/gi, '$1;')
                .replace(/(\\tkzDefPoints\{[^\}]+\})\s*(?!;)/gi, '$1;')
                .replace(/(\\tkzLabelPoints(?:\[[^\]]*\])?\([^\)]+\))\s*(?!;)/gi, '$1;')
                .replace(/(\\tkzLabelPoint(?:\[[^\]]*\])?\([^\)]+\)\s*\{[^\}]*\})\s*(?!;)/gi, '$1;')
                .replace(/(\\tkzDrawPoints(?:\[[^\]]*\])?\([^\)]+\))\s*(?!;)/gi, '$1;');

            const hasBbt = /\\?tkzTab(?:Init|Line|Var)/i.test(normalizedCode);
            const isPgfAxis = /\\begin\{axis\}/i.test(normalizedCode);
            const hasPlotKeyword = /\bplot\b|\\addplot\b|\.\.\s*controls\b/i.test(normalizedCode);

            const parseColor = (opts, fallback = '#0F172A', role = 'any') => this.parseTikzColorSpec(opts, fallback, role, customColors).color;

            const parseStrokeWidth = (opts, defW = 1.5) => {
                if (!opts) return defW;
                const lwM = opts.match(/line\s*width\s*=\s*([0-9.]+)\s*(pt|mm|cm)?/i);
                if (lwM) {
                    const v = parseFloat(lwM[1]);
                    const u = (lwM[2] || 'pt').toLowerCase();
                    if (!isNaN(v)) return Math.max(0.8, Math.min(5, v * (u === 'mm' ? 2.8 : (u === 'cm' ? 28 : 1.45))));
                }
                if (/very\s+thick/i.test(opts)) return 2.6;
                if (/\bthick\b/i.test(opts)) return 2.05;
                if (/\bthin\b/i.test(opts)) return 0.95;
                return defW;
            };

            // 1. Thu thập toàn bộ tọa độ đặt tên (\coordinate, \path ... coordinate, \tkzDefPoints)
            const coords = {};
            const coordRegex1 = /\\coordinate\s*\(([^\)]+)\)\s*at\s*\(\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*\)/gi;
            let cm;
            while ((cm = coordRegex1.exec(normalizedCode)) !== null) {
                coords[cm[1].trim()] = { x: parseFloat(cm[2]), y: parseFloat(cm[3]) };
            }
            const coordRegex2 = /\\path[^;]*\(\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*\)\s*coordinate\s*\(([^\)]+)\)/gi;
            while ((cm = coordRegex2.exec(normalizedCode)) !== null) {
                coords[cm[3].trim()] = { x: parseFloat(cm[1]), y: parseFloat(cm[2]) };
            }
            const tkzPtsMatch = normalizedCode.match(/\\tkzDefPoints\{([^\}]+)\}/i);
            if (tkzPtsMatch && tkzPtsMatch[1]) {
                tkzPtsMatch[1].split(',').forEach(item => {
                    const parts = item.trim().split('/');
                    if (parts.length >= 3) {
                        const px = parseFloat(parts[0]), py = parseFloat(parts[1]), pname = parts[2].trim();
                        if (!isNaN(px) && !isNaN(py) && pname) coords[pname] = { x: px, y: py };
                    }
                });
            }

            const resolvePt = (token) => {
                if (!token) return null;
                const t = token.trim();
                const nm = t.match(/^([\-+0-9.]+)\s*,\s*([\-+0-9.]+)$/);
                if (nm) return { x: parseFloat(nm[1]), y: parseFloat(nm[2]) };
                if (coords[t]) return coords[t];
                if (t === 'O') return { x: 0, y: 0 };
                return null;
            };

            // Khung bao thực toàn cục để tính Auto-crop & Smart Anchor
            let geomMinX = Infinity, geomMinY = Infinity, geomMaxX = -Infinity, geomMaxY = -Infinity;
            const trackPt = (p, rx = 0, ry = 0) => {
                if (!p || isNaN(p.x) || isNaN(p.y)) return;
                geomMinX = Math.min(geomMinX, p.x - rx);
                geomMaxX = Math.max(geomMaxX, p.x + rx);
                geomMinY = Math.min(geomMinY, p.y - ry);
                geomMaxY = Math.max(geomMaxY, p.y + ry);
            };
            Object.values(coords).forEach(p => trackPt(p));

            let bbtSpec = null;
            if (hasBbt) {
                bbtSpec = this.buildVariationTableOxySpec(normalizedCode);
                trackPt({ x: bbtSpec.xMin, y: bbtSpec.yMin });
                trackPt({ x: bbtSpec.xMax, y: bbtSpec.yMax });
            }

            const getSmartAnchor = (pt) => {
                if (!pt || !isFinite(geomMinX) || !isFinite(geomMaxX)) return 'below';
                const cx = (geomMinX + geomMaxX) / 2;
                const cy = (geomMinY + geomMaxY) / 2;
                const spanX = Math.max(0.1, geomMaxX - geomMinX);
                const spanY = Math.max(0.1, geomMaxY - geomMinY);
                const relX = (pt.x - cx) / spanX;
                const relY = (pt.y - cy) / spanY;

                if (relY > 0.25) {
                    if (relX < -0.2) return 'above left';
                    if (relX > 0.2) return 'above right';
                    return 'above';
                }
                if (relY < -0.2) {
                    if (relX < -0.15) return 'below left';
                    if (relX > 0.15) return 'below right';
                    return 'below';
                }
                if (relX > 0.2) return 'right';
                if (relX < -0.2) return 'left';
                return 'below';
            };

            // 2. Dò trục Ox, Oy nếu có
            let axisXMin = -3.2, axisXMax = 3.5, axisYMin = -3.0, axisYMax = 3.2;
            let hasOxAxis = false, hasOyAxis = false;
            let oxLabel = 'x', oxAnchor = 'below';
            let oyLabel = 'y', oyAnchor = 'right';

            const statements = normalizedCode.split(';');
            const consumedIndices = new Set();

            // Dò trước sự xuất hiện trục Ox/Oy
            let tempHasOy = isPgfAxis;
            statements.forEach(rawStmt => {
                const s = rawStmt.replace(/\\begin\{(tikzpicture|axis)\}\s*(?:\[[^\]]*\])?/gi, '').replace(/\\end\{(tikzpicture|axis)\}/gi, '').trim();
                const oyM = s.match(/^\\draw\s*\[([^\]]*->[^\]]*)\]\s*\(\s*0(?:\.0+)?\s*,\s*([\-+0-9.]+)\s*\)\s*--\s*\(\s*0(?:\.0+)?\s*,\s*([\-+0-9.]+)\s*\)(.*)$/is);
                if (oyM && parseFloat(oyM[3]) > parseFloat(oyM[2]) && (parseFloat(oyM[2]) <= 0 && parseFloat(oyM[3]) > 0)) {
                    tempHasOy = true;
                }
            });

            statements.forEach((rawStmt, idx) => {
                const stmt = rawStmt
                    .replace(/\\begin\{(tikzpicture|axis)\}\s*(?:\[[^\]]*\])?/gi, '')
                    .replace(/\\end\{(tikzpicture|axis)\}/gi, '')
                    .trim();
                if (!stmt) return;
                const oxM = stmt.match(/^\\draw\s*\[([^\]]*->[^\]]*)\]\s*\(\s*([\-+0-9.]+)\s*,\s*0(?:\.0+)?\s*\)\s*--\s*\(\s*([\-+0-9.]+)\s*,\s*0(?:\.0+)?\s*\)(.*)$/is);
                if (oxM) {
                    const a = parseFloat(oxM[2]), b = parseFloat(oxM[3]);
                    const tail = oxM[4] || '';
                    const looksLikeAxisLabel = /node\s*(?:\[[^\]]*\])?\s*\{\$?x\$?\}/i.test(tail);
                    if (!isNaN(a) && !isNaN(b) && b > a && (looksLikeAxisLabel || hasPlotKeyword || isPgfAxis || (tempHasOy && a <= 0 && b > 0))) {
                        axisXMin = a; axisXMax = b; hasOxAxis = true;
                        consumedIndices.add(idx);
                        const nOpt = tail.match(/node\s*(?:\[([^\]]*)\])?/i);
                        if (nOpt && nOpt[1] !== undefined) oxAnchor = nOpt[1];
                        const bGroups = this.extractBraceGroups(tail);
                        oxLabel = bGroups.length > 0 ? this.formatMathSymbol(bGroups[0]) : '';
                        return;
                    }
                }
                const oyM = stmt.match(/^\\draw\s*\[([^\]]*->[^\]]*)\]\s*\(\s*0(?:\.0+)?\s*,\s*([\-+0-9.]+)\s*\)\s*--\s*\(\s*0(?:\.0+)?\s*,\s*([\-+0-9.]+)\s*\)(.*)$/is);
                if (oyM) {
                    const a = parseFloat(oyM[2]), b = parseFloat(oyM[3]);
                    const tail = oyM[4] || '';
                    const looksLikeAxisLabel = /node\s*(?:\[[^\]]*\])?\s*\{\$?y\$?\}/i.test(tail);
                    if (!isNaN(a) && !isNaN(b) && b > a && (looksLikeAxisLabel || hasPlotKeyword || isPgfAxis || hasOxAxis || (a <= 0 && b > 0))) {
                        axisYMin = a; axisYMax = b; hasOyAxis = true;
                        consumedIndices.add(idx);
                        const nOpt = tail.match(/node\s*(?:\[([^\]]*)\])?/i);
                        if (nOpt && nOpt[1] !== undefined) oyAnchor = nOpt[1];
                        const bGroups = this.extractBraceGroups(tail);
                        oyLabel = bGroups.length > 0 ? this.formatMathSymbol(bGroups[0]) : '';
                    }
                }
            });

            if (isPgfAxis) {
                hasOxAxis = true; hasOyAxis = true;
                const pgfXMin = normalizedCode.match(/xmin\s*=\s*([\-+0-9.]+)/i);
                const pgfXMax = normalizedCode.match(/xmax\s*=\s*([\-+0-9.]+)/i);
                const pgfYMin = normalizedCode.match(/ymin\s*=\s*([\-+0-9.]+)/i);
                const pgfYMax = normalizedCode.match(/ymax\s*=\s*([\-+0-9.]+)/i);
                if (pgfXMin) axisXMin = parseFloat(pgfXMin[1]);
                if (pgfXMax) axisXMax = parseFloat(pgfXMax[1]);
                if (pgfYMin) axisYMin = parseFloat(pgfYMin[1]);
                if (pgfYMax) axisYMax = parseFloat(pgfYMax[1]);
            }

            const hasAnyAxis = hasOxAxis || hasOyAxis || isPgfAxis;
            const defaultColor = hasAnyAxis ? '#000000' : '#0F172A';

            // 3. Phân tích toàn bộ các câu lệnh hình học, vạch chia, nét đứt, đồ thị, nhãn chữ
            const commands = [];
            const deferredPlots = [];
            let hasExplicitOriginNode = false;
            let explicitTickOrNodeCount = 0;

            statements.forEach((rawStmt, idx) => {
                if (consumedIndices.has(idx)) return;
                const cleanedLines = rawStmt
                    .split('\n')
                    .filter(ln => !/\\tkzTab(?:Init|Line|Var)/i.test(ln))
                    .join('\n')
                    .replace(/\\begin\{(tikzpicture|axis)\}\s*(?:\[[^\]]*\])?/gi, '')
                    .replace(/\\end\{(tikzpicture|axis)\}/gi, '')
                    .trim();
                const stmt = cleanedLines;
                if (!stmt || /^\\coordinate\b/i.test(stmt) || /^\\tkzDefPoints\b/i.test(stmt) || /^\\path[^;]*coordinate\b/i.test(stmt)) return;

                // 3A. Đồ thị hàm số trên hệ trục Ox/Oy: \draw ... plot(...) / \addplot (không nuốt \fill hay hình học phẳng ghép đoạn)
                const isSingleAxisPlot = hasAnyAxis
                    && /^\\(?:draw|addplot)\b/i.test(stmt)
                    && (/\bplot\b/i.test(stmt) || /^\\addplot\b/i.test(stmt))
                    && !/\b(?:rectangle|fill\s*=|cycle)\b/i.test(stmt)
                    && ((stmt.match(/\bplot\b/gi) || []).length <= 1);
                if (isSingleAxisPlot) {
                    const optM = stmt.match(/^\\(?:draw|addplot)\s*(?:\[([^\]]*)\])?/i);
                    const opts = (optM && optM[1]) ? optM[1] : '';
                    const isDashed = /dashed/i.test(opts);
                    const isDotted = /dotted/i.test(opts);
                    const color = parseColor(opts, '#000000', 'stroke');
                    const sw = parseStrokeWidth(opts, 1.9);

                    if (/coordinates\s*\{/i.test(stmt)) {
                        const coordIdx = stmt.search(/coordinates\s*\{/i);
                        const cGroups = this.extractBraceGroups(stmt.slice(coordIdx));
                        if (cGroups.length > 0) {
                            const cPts = [...cGroups[0].matchAll(/\(\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*\)/g)]
                                .map(m => ({ x: parseFloat(m[1]), y: parseFloat(m[2]) }));
                            if (cPts.length >= 2) {
                                cPts.forEach(p => trackPt(p));
                                deferredPlots.push({ mode: 'coords', cPts, smooth: /smooth/i.test(stmt), isDashed, isDotted, color, sw });
                            }
                        }
                        return;
                    }

                    const plotPos = stmt.search(/\bplot\b|\\addplot\b/i);
                    const exprGroups = this.extractBraceGroups(stmt.slice(plotPos));
                    let rawExpr = exprGroups.length > 0 ? exprGroups[0] : '';
                    if (exprGroups.length >= 2 && /^\\?x$/i.test(rawExpr.trim())) {
                        rawExpr = exprGroups[1];
                    }
                    const fn = this.compileTikzExpression(rawExpr);
                    if (fn) {
                        const domMatch = stmt.match(/domain\s*=\s*([\-+0-9.]+)\s*:\s*([\-+0-9.]+)/i);
                        const rawDomMin = domMatch ? parseFloat(domMatch[1]) : NaN;
                        const rawDomMax = domMatch ? parseFloat(domMatch[2]) : NaN;

                        let inlineLabel = null;
                        const rawExprPos = stmt.indexOf(rawExpr, plotPos);
                        if (rawExprPos >= 0) {
                            const restAfterPlot = stmt.slice(rawExprPos + rawExpr.length + 1);
                            const inlineNodeM = restAfterPlot.match(/node\s*(?:\[([^\]]*)\])?/i);
                            if (inlineNodeM) {
                                const nGroups = this.extractBraceGroups(restAfterPlot.slice(inlineNodeM.index));
                                if (nGroups.length > 0) {
                                    inlineLabel = { label: nGroups[0], anchor: inlineNodeM[1] || 'right' };
                                }
                            }
                        }
                        deferredPlots.push({ mode: 'fn', fn, rawDomMin, rawDomMax, isDashed, isDotted, color, sw, inlineLabel });
                    }
                    return;
                }

                // 3B. \fill / \filldraw (chấm điểm, hình chữ nhật, miền đa giác hoặc miền biên cong plot/parabola/arc)
                if (/^\\fill(?:draw)?\b/i.test(stmt)) {
                    const optM = stmt.match(/^\\fill(?:draw)?\s*(?:\[([^\]]*)\])?\s*([\s\S]*)$/i);
                    const opts = (optM && optM[1]) ? optM[1] : '';
                    const body = (optM && optM[2]) ? optM[2] : '';
                    const isStroke = /^\\filldraw/i.test(stmt);

                    const circM = body.match(/^\s*\(([^\)]+)\)\s*circle\s*(?:\[[^\]]*radius\s*=\s*([0-9.]+)\s*(pt|cm|mm)?[^\]]*\]|\(\s*([0-9.]+)\s*(pt|cm|mm)?\s*\))/i);
                    if (circM) {
                        const pt = resolvePt(circM[1]);
                        const rVal = parseFloat(circM[2] || circM[4] || '2');
                        const rUnit = (circM[3] || circM[5] || '').toLowerCase();
                        if (pt && !isNaN(rVal)) {
                            const isDot = rUnit === 'pt' || (!rUnit && rVal <= 0.3);
                            if (!isDot) trackPt(pt, rVal, rVal);
                            else trackPt(pt);
                            commands.push({ kind: 'fillCircle', pt, rVal, rUnit, isDot, color: parseColor(opts, defaultColor, 'fill'), isStroke });
                        }
                        return;
                    }

                    const opMatch = opts.match(/(?:fill\s*)?opacity\s*=\s*([0-9.]+)/i);
                    const fillSpec = this.parseTikzColorSpec(opts, '#3B82F6', 'fill', customColors);
                    const opacity = opMatch ? parseFloat(opMatch[1]) : ((fillSpec.isWhite || fillSpec.hasTint) ? 0.92 : 0.25);
                    const subpaths = this.parseTikzPathBody(body, resolvePt, trackPt, opts);
                    if (subpaths.length > 0) {
                        commands.push({
                            kind: 'svgPathFill',
                            subpaths,
                            fill: fillSpec.color,
                            opacity,
                            stroke: isStroke ? parseColor(opts, '#0F172A', 'stroke') : 'none',
                            strokeWidth: isStroke ? parseStrokeWidth(opts, 1.4) : 0
                        });
                    }
                    return;
                }

                // 3C. \draw[opts] ...
                if (/^\\draw\b/i.test(stmt)) {
                    const optM = stmt.match(/^\\draw\s*(?:\[([^\]]*)\])?\s*([\s\S]*)$/i);
                    const opts = (optM && optM[1]) ? optM[1] : '';
                    const body = (optM && optM[2]) ? optM[2] : '';
                    const dashed = /dashed/i.test(opts);
                    const dotted = /dotted/i.test(opts);
                    const hasArrowEnd = /->|<->/.test(opts);
                    const hasArrowStart = /<-|<->/.test(opts);
                    const color = parseColor(opts, dashed && hasAnyAxis ? '#334155' : defaultColor, 'stroke');
                    const strokeWidth = parseStrokeWidth(opts, hasAnyAxis ? (dashed ? 1.2 : 1.25) : 1.5);
                    const hasFillOpt = /\bfill\s*=/i.test(opts);

                    // Đường tròn: \draw (cx,cy) circle (r)
                    const circM = body.match(/^\s*\(([^\)]+)\)\s*circle\s*(?:\[[^\]]*radius\s*=\s*([0-9.]+)\s*(pt|cm|mm)?[^\]]*\]|\(\s*([0-9.]+)\s*(pt|cm|mm)?\s*\))/i);
                    if (circM) {
                        const center = resolvePt(circM[1]);
                        const r = parseFloat(circM[2] || circM[4]);
                        const unit = (circM[3] || circM[5] || '').toLowerCase();
                        if (center && !isNaN(r)) {
                            const rMath = unit === 'pt' ? (r / 28) : r;
                            trackPt(center, rMath, rMath);
                            const fillSpec = hasFillOpt ? this.parseTikzColorSpec(opts, '#3B82F6', 'fill', customColors) : null;
                            commands.push({ kind: 'circle', center, r: rMath, color, dashed, dotted, strokeWidth, fill: fillSpec ? fillSpec.color : 'none' });
                        }
                        return;
                    }

                    // Elip: \draw (cx,cy) ellipse (rx and ry)
                    const ellM = body.match(/^\s*\(([^\)]+)\)\s*ellipse\s*\(\s*([0-9.]+)(?:cm|pt)?\s+and\s+([0-9.]+)(?:cm|pt)?\s*\)/i);
                    if (ellM) {
                        const center = resolvePt(ellM[1]);
                        const rx = parseFloat(ellM[2]), ry = parseFloat(ellM[3]);
                        if (center && !isNaN(rx) && !isNaN(ry)) {
                            trackPt(center, rx, ry);
                            const fillSpec = hasFillOpt ? this.parseTikzColorSpec(opts, '#3B82F6', 'fill', customColors) : null;
                            commands.push({ kind: 'ellipse', center, rx, ry, color, dashed, dotted, strokeWidth, fill: fillSpec ? fillSpec.color : 'none' });
                        }
                        return;
                    }

                    // Cung tròn đơn: \draw (sx,sy) arc (a1:a2:rx and ry)
                    const arcM = body.match(/^\s*\(([^\)]+)\)\s*arc\s*\(\s*([\-+0-9.]+)\s*:\s*([\-+0-9.]+)\s*:\s*([0-9.]+)(?:cm|pt)?(?:\s+and\s+([0-9.]+)(?:cm|pt)?)?\s*\)\s*$/i);
                    if (arcM) {
                        const startPt = resolvePt(arcM[1]);
                        const a1 = parseFloat(arcM[2]) * Math.PI / 180;
                        const a2 = parseFloat(arcM[3]) * Math.PI / 180;
                        const rx = parseFloat(arcM[4]);
                        const ry = arcM[5] ? parseFloat(arcM[5]) : rx;
                        if (startPt && !isNaN(rx) && !isNaN(ry)) {
                            const cx = startPt.x - rx * Math.cos(a1);
                            const cy = startPt.y - ry * Math.sin(a1);
                            const endPt = { x: cx + rx * Math.cos(a2), y: cy + ry * Math.sin(a2) };
                            trackPt({ x: cx, y: cy }, rx, ry);
                            commands.push({ kind: 'arc', startPt, endPt, rx, ry, a1, a2, color, dashed, dotted, strokeWidth });
                        }
                        return;
                    }

                    // Kiểm tra vạch chia trên trục Ox/Oy khi có trục tọa độ
                    const tickBodyMatch = !dashed && hasAnyAxis ? body.match(/^\(\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*\)\s*--\s*\(\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*\)\s*(.*)$/is) : null;
                    if (tickBodyMatch) {
                        const x1 = parseFloat(tickBodyMatch[1]), y1 = parseFloat(tickBodyMatch[2]);
                        const x2 = parseFloat(tickBodyMatch[3]), y2 = parseFloat(tickBodyMatch[4]);
                        const tail = tickBodyMatch[5] || '';
                        if (Math.abs(x1 - x2) < 1e-4 && Math.abs(y1) <= 0.35 && Math.abs(y2) <= 0.35 && Math.abs(y1 - y2) > 1e-4 && y1 * y2 <= 0) {
                            explicitTickOrNodeCount++;
                            const nM = tail.match(/node\s*(?:\[([^\]]*)\])?/i);
                            const bGroups = this.extractBraceGroups(tail);
                            commands.push({
                                kind: 'tickX', x: x1, color,
                                label: bGroups.length > 0 ? bGroups[0] : '',
                                anchor: nM && nM[1] ? nM[1] : 'below'
                            });
                            return;
                        }
                        if (Math.abs(y1 - y2) < 1e-4 && Math.abs(x1) <= 0.35 && Math.abs(x2) <= 0.35 && Math.abs(x1 - x2) > 1e-4 && x1 * x2 <= 0) {
                            explicitTickOrNodeCount++;
                            const nM = tail.match(/node\s*(?:\[([^\]]*)\])?/i);
                            const bGroups = this.extractBraceGroups(tail);
                            commands.push({
                                kind: 'tickY', y: y1, color,
                                label: bGroups.length > 0 ? bGroups[0] : '',
                                anchor: nM && nM[1] ? nM[1] : 'left'
                            });
                            return;
                        }
                    }

                    // Đa giác, hình chữ nhật (rectangle), đường cong (plot/parabola/controls/arc) kèm node
                    const { parsedNodes, cleanPath } = this.resolveDrawNodesInBody(
                        body, coords, resolvePt, trackPt, getSmartAnchor, color, !hasAnyAxis
                    );

                    const subpaths = this.parseTikzPathBody(cleanPath, resolvePt, trackPt, opts);
                    if (subpaths.length > 0) {
                        if (hasFillOpt && !/\bfill\s*=\s*none\b/i.test(opts)) {
                            const opMatch = opts.match(/(?:fill\s*)?opacity\s*=\s*([0-9.]+)/i);
                            const fillSpec = this.parseTikzColorSpec(opts, '#E2E8F0', 'fill', customColors);
                            const opacity = opMatch ? parseFloat(opMatch[1]) : ((fillSpec.isWhite || fillSpec.hasTint) ? 0.92 : 0.25);
                            commands.push({
                                kind: 'svgPathFill',
                                subpaths,
                                fill: fillSpec.color,
                                opacity,
                                stroke: 'none',
                                strokeWidth: 0
                            });
                        }
                        if (!/\bdraw\s*=\s*none\b/i.test(opts)) {
                            commands.push({
                                kind: 'svgPathStroke',
                                subpaths,
                                color,
                                dashed,
                                dotted,
                                hasArrowEnd,
                                hasArrowStart,
                                strokeWidth
                            });
                        }
                    }

                    for (const pn of parsedNodes) {
                        commands.push({
                            kind: 'node', pt: pn.pt, anchor: pn.anchor,
                            label: pn.label, color: parseColor(pn.colorOpts, pn.fallbackColor),
                            showDot: pn.showDot
                        });
                    }
                    return;
                }

                // 3D. \tkzMarkRightAngle(A,B,C)
                const raM = stmt.match(/\\tkzMarkRightAngle(?:\[[^\]]*\])?\(([^,]+),([^,]+),([^\)]+)\)/i);
                if (raM) {
                    const pA = resolvePt(raM[1]), pB = resolvePt(raM[2]), pC = resolvePt(raM[3]);
                    if (pA && pB && pC) commands.push({ kind: 'rightAngle', pA, pB, pC });
                    return;
                }

                // 3E. \node[pos] at (Pt) {Label} hoặc \node at (Pt) [pos] {Label} hoặc \path (Pt) node[pos] {Label}
                const nodeM = stmt.match(/^\\node\s*(?:\[([^\]]*)\])?\s*(?:\([^\)]+\)\s*)?at\s*\(([^\)]+)\)\s*(.*)$/is) ||
                              stmt.match(/^\\path\s*\(([^\)]+)\)\s*node\s*(?:\[([^\]]*)\])?\s*(.*)$/is);
                if (nodeM) {
                    const isNodeFirst = /^\\node/i.test(stmt);
                    let nOpt = ((isNodeFirst ? nodeM[1] : nodeM[2]) || '').trim();
                    const ptTok = isNodeFirst ? nodeM[2] : nodeM[1];
                    let tailNode = nodeM[3] || '';
                    if (!nOpt && /^\s*\[([^\]]*)\]/.test(tailNode)) {
                        const tailOptM = tailNode.match(/^\s*\[([^\]]*)\]\s*([\s\S]*)$/);
                        if (tailOptM) {
                            nOpt = (tailOptM[1] || '').trim();
                            tailNode = tailOptM[2] || '';
                        }
                    }
                    const pt = resolvePt(ptTok);
                    const bGroups = this.extractBraceGroups(tailNode);
                    if (pt && bGroups.length > 0) {
                        trackPt(pt);
                        const rawLbl = bGroups[0];
                        const cleanCheck = rawLbl.replace(/\$/g, '').trim();
                        if (cleanCheck === 'O' && Math.abs(pt.x) < 1e-3 && Math.abs(pt.y) < 1e-3) {
                            hasExplicitOriginNode = true;
                        } else {
                            explicitTickOrNodeCount++;
                        }
                        const hasExplicitAnchor = /\b(above|below|left|right|north|south|east|west)\b/i.test(nOpt);
                        const anchor = hasExplicitAnchor ? nOpt : (hasAnyAxis ? nOpt : getSmartAnchor(pt));
                        const showNodeDot = hasAnyAxis ? false : (hasExplicitAnchor || Boolean(coords[ptTok.trim()]));
                        commands.push({
                            kind: 'node', pt, anchor, label: rawLbl,
                            color: parseColor(nOpt, defaultColor),
                            showDot: showNodeDot
                        });
                    }
                    return;
                }

                // 3F. \tkzLabelPoints[pos](A, B, C...)
                const tkzLblsM = stmt.match(/\\tkzLabelPoints(?:\[([^\]]*)\])?\(([^\)]+)\)/i);
                if (tkzLblsM) {
                    const nOpt = (tkzLblsM[1] || '').trim();
                    const ptNames = tkzLblsM[2].split(',').map(s => s.trim()).filter(Boolean);
                    for (const name of ptNames) {
                        const pt = resolvePt(name);
                        if (pt) {
                            trackPt(pt);
                            const hasExplicitAnchor = /\b(above|below|left|right|north|south|east|west)\b/i.test(nOpt);
                            const anchor = hasExplicitAnchor ? nOpt : getSmartAnchor(pt);
                            commands.push({ kind: 'node', pt, anchor, label: `$${name}$`, color: parseColor(nOpt, defaultColor), showDot: true });
                        }
                    }
                    return;
                }

                // 3G. \tkzLabelPoint[pos](Pt){Label}
                const tkzLblM = stmt.match(/\\tkzLabelPoint(?:\[([^\]]*)\])?\(([^\)]+)\)\s*\{([^\}]*)\}/i);
                if (tkzLblM) {
                    const nOpt = (tkzLblM[1] || '').trim();
                    const pt = resolvePt(tkzLblM[2]);
                    const rawLbl = tkzLblM[3] || tkzLblM[2];
                    if (pt) {
                        trackPt(pt);
                        const hasExplicitAnchor = /\b(above|below|left|right|north|south|east|west)\b/i.test(nOpt);
                        const anchor = hasExplicitAnchor ? nOpt : getSmartAnchor(pt);
                        commands.push({ kind: 'node', pt, anchor, label: rawLbl.startsWith('$') ? rawLbl : `$${rawLbl}$`, color: parseColor(nOpt, defaultColor), showDot: true });
                    }
                    return;
                }

                // 3H. \tkzDrawPoints(A,B,C)
                const tkzPtsM = stmt.match(/\\tkzDrawPoints(?:\[([^\]]*)\])?\(([^\)]+)\)/i);
                if (tkzPtsM) {
                    const nOpt = (tkzPtsM[1] || '').trim();
                    const ptNames = tkzPtsM[2].split(',').map(s => s.trim()).filter(Boolean);
                    for (const name of ptNames) {
                        const pt = resolvePt(name);
                        if (pt) {
                            trackPt(pt);
                            commands.push({ kind: 'fillCircle', pt, rVal: 2.2, rUnit: 'pt', isDot: true, color: parseColor(nOpt, defaultColor), isStroke: false });
                        }
                    }
                }
            });

            // Xác định vùng nhìn (Viewport bounds)
            let vXMin, vXMax, vYMin, vYMax;
            if (options.fixedBounds) {
                vXMin = options.fixedBounds.xMin;
                vXMax = options.fixedBounds.xMax;
                vYMin = options.fixedBounds.yMin;
                vYMax = options.fixedBounds.yMax;
            } else if (lockedCommentBounds) {
                vXMin = lockedCommentBounds.xMin;
                vXMax = lockedCommentBounds.xMax;
                vYMin = lockedCommentBounds.yMin;
                vYMax = lockedCommentBounds.yMax;
            } else if (hasOxAxis || hasOyAxis || hasPlotKeyword) {
                vXMin = axisXMin; vXMax = axisXMax;
                vYMin = axisYMin; vYMax = axisYMax;
                if (isFinite(geomMinX) && isFinite(geomMaxX)) {
                    vXMin = Math.min(vXMin, geomMinX);
                    vXMax = Math.max(vXMax, geomMaxX);
                    vYMin = Math.min(vYMin, geomMinY);
                    vYMax = Math.max(vYMax, geomMaxY);
                }
            } else if (isFinite(geomMinX) && isFinite(geomMaxX)) {
                vXMin = geomMinX; vXMax = geomMaxX;
                vYMin = geomMinY; vYMax = geomMaxY;
            } else {
                vXMin = -4; vXMax = 4; vYMin = -3; vYMax = 3;
            }

            const width = options.width || (hasAnyAxis ? 400 : (bbtSpec ? 560 : 400));
            const height = options.height || (hasAnyAxis ? 340 : (bbtSpec && commands.length === 0 ? 200 : 310));
            const pad = options.padding !== undefined
                ? options.padding
                : (options.fixedBounds ? 0 : (options.pad !== undefined ? options.pad : (hasAnyAxis ? 30 : (bbtSpec && commands.length === 0 ? 18 : 42))));

            const scaleM = normalizedCode.match(/\\begin\{tikzpicture\}\s*\[[^\]]*scale\s*=\s*([0-9.]+)/i);
            const scaleBase = options.graphScaleBase || (hasAnyAxis ? 0.85 : 1);
            const sFactor = (options.fixedBounds || options.returnMeta)
                ? 1
                : (scaleM ? Math.max(0.65, Math.min(1.5, (parseFloat(scaleM[1]) || scaleBase) / scaleBase)) : 1);

            const isCompletelyEmpty = !bbtSpec && !hasOxAxis && !hasOyAxis && commands.length === 0 && deferredPlots.length === 0 && !isPgfAxis;
            if (isCompletelyEmpty && !options.allowEmpty) {
                return `
                    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" style="font-family: 'KaTeX_Main', 'Times New Roman', serif; background: #FFFFFF;">
                        <rect width="${width}" height="${height}" fill="#FFFFFF"/>
                        <line x1="80" y1="220" x2="310" y2="210" stroke="#334155" stroke-dasharray="5,4" stroke-width="1.5"/>
                        <line x1="80" y1="220" x2="170" y2="265" stroke="#0F172A" stroke-width="1.8"/>
                        <line x1="170" y1="265" x2="310" y2="210" stroke="#0F172A" stroke-width="1.8"/>
                        <line x1="190" y1="40" x2="80" y2="220" stroke="#0F172A" stroke-width="1.8"/>
                        <line x1="190" y1="40" x2="170" y2="265" stroke="#0F172A" stroke-width="1.8"/>
                        <line x1="190" y1="40" x2="310" y2="210" stroke="#0F172A" stroke-width="1.8"/>
                        <line x1="190" y1="40" x2="190" y2="215" stroke="#DC2626" stroke-dasharray="4,4" stroke-width="1.4"/>
                        <rect x="182" y="207" width="8" height="8" fill="none" stroke="#DC2626" stroke-width="1.1"/>
                        <text x="190" y="28" fill="#0F172A" font-style="italic" font-size="16" text-anchor="middle">S</text>
                        <text x="66" y="225" fill="#0F172A" font-style="italic" font-size="16" text-anchor="end">A</text>
                        <text x="170" y="285" fill="#0F172A" font-style="italic" font-size="16" text-anchor="middle">B</text>
                        <text x="322" y="215" fill="#0F172A" font-style="italic" font-size="16">C</text>
                        <text x="200" y="232" fill="#DC2626" font-style="italic" font-size="14">H</text>
                    </svg>
                `;
            }

            const spanX = Math.max(0.5, vXMax - vXMin);
            const spanY = Math.max(0.5, vYMax - vYMin);
            const scaleX = (width - 2 * pad) / spanX;
            const scaleY = (height - 2 * pad) / spanY;
            const scale = Math.min(scaleX, scaleY);

            const contentW = spanX * scale;
            const contentH = spanY * scale;
            const offsetX = (width - contentW) / 2 - vXMin * scale;
            const offsetY = (height - contentH) / 2 + vYMax * scale;

            const toSvgX = (x) => offsetX + x * scale;
            const toSvgY = (y) => offsetY - y * scale;
            const fromSvgX = (sx) => (sx - offsetX) / scale;
            const fromSvgY = (sy) => (offsetY - sy) / scale;

            const uid = Math.floor(Math.random() * 1000000);
            const tabMarkerId = `arrowTab_${uid}`;
            const axisMarkerId = `axisArrow_${uid}`;
            const geomMarkerId = `geomArrow_${uid}`;
            const clipId = `plotClip_${uid}`;

            // Clip box theo đúng hai trục Ox, Oy nếu có trục đồ thị
            const clipXMin = hasOxAxis ? axisXMin : vXMin;
            const clipXMax = hasOxAxis ? axisXMax : vXMax;
            const clipYMin = hasOyAxis ? axisYMin : vYMin;
            const clipYMax = hasOyAxis ? axisYMax : vYMax;
            const plotClipX1 = toSvgX(clipXMin) + 4;
            const plotClipX2 = toSvgX(clipXMax) - 10;
            const plotClipY1 = toSvgY(clipYMax) + 10;
            const plotClipY2 = toSvgY(clipYMin) - 4;

            const isInsideClip = (sx, sy) => !(hasOxAxis || hasOyAxis) || (sx >= plotClipX1 && sx <= plotClipX2 && sy >= plotClipY1 && sy <= plotClipY2);
            const clipSegmentPoint = (pIn, pOut) => {
                let t = 1;
                if (pOut.sx < plotClipX1 && pOut.sx !== pIn.sx) t = Math.min(t, (plotClipX1 - pIn.sx) / (pOut.sx - pIn.sx));
                if (pOut.sx > plotClipX2 && pOut.sx !== pIn.sx) t = Math.min(t, (plotClipX2 - pIn.sx) / (pOut.sx - pIn.sx));
                if (pOut.sy < plotClipY1 && pOut.sy !== pIn.sy) t = Math.min(t, (plotClipY1 - pIn.sy) / (pOut.sy - pIn.sy));
                if (pOut.sy > plotClipY2 && pOut.sy !== pIn.sy) t = Math.min(t, (plotClipY2 - pIn.sy) / (pOut.sy - pIn.sy));
                t = Math.max(0, Math.min(1, t));
                return { sx: pIn.sx + t * (pOut.sx - pIn.sx), sy: pIn.sy + t * (pOut.sy - pIn.sy) };
            };

            let bbtHtml = '';
            if (bbtSpec) {
                bbtSpec.lines.forEach(l => {
                    bbtHtml += `<line x1="${toSvgX(l.x1).toFixed(1)}" y1="${toSvgY(l.y1).toFixed(1)}" x2="${toSvgX(l.x2).toFixed(1)}" y2="${toSvgY(l.y2).toFixed(1)}" stroke="#000000" stroke-width="${l.strokeWidth || 1.3}"/>\n`;
                });
                bbtSpec.arrows.forEach(a => {
                    bbtHtml += `<line x1="${toSvgX(a.x1).toFixed(1)}" y1="${toSvgY(a.y1).toFixed(1)}" x2="${toSvgX(a.x2).toFixed(1)}" y2="${toSvgY(a.y2).toFixed(1)}" stroke="#000000" stroke-width="1.3" stroke-linecap="butt" marker-end="url(#${tabMarkerId})"/>\n`;
                });
                bbtSpec.labels.forEach(lbl => {
                    const lx = toSvgX(lbl.x), ly = toSvgY(lbl.y);
                    const scaledFont = Math.max(11, Math.min(19, lbl.fontSize * Math.min(1.08, scale / 50)));
                    const anchorOpt = lbl.anchor === 'left' ? 'left' : (lbl.anchor === 'right' ? 'right' : '');
                    bbtHtml += this.renderMathLabelSvg(lx, ly, lbl.text, anchorOpt, anchorOpt, '#000000', Math.round(scaledFont)) + '\n';
                });
            }

            let fillsHtml = '';
            let axesHtml = '';
            let geomLinesHtml = '';
            let curvesHtml = '';
            let rightAnglesHtml = '';
            let ticksHtml = '';
            let dotsHtml = '';
            let nodesHtml = '';

            // Render đồ thị plot / Bézier
            deferredPlots.forEach(dp => {
                const dashAttr = dp.isDashed ? 'stroke-dasharray="5,4"' : (dp.isDotted ? 'stroke-dasharray="2,3"' : '');
                if (dp.mode === 'coords') {
                    const cPts = dp.cPts.map(p => ({ x: toSvgX(p.x), y: toSvgY(p.y) }));
                    const dPath = dp.smooth ? this.buildCatmullRomSvgPath(cPts) : ('M ' + cPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L '));
                    curvesHtml += `<path d="${dPath}" fill="none" stroke="${dp.color}" ${dashAttr} stroke-width="${dp.sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>\n`;
                } else if (dp.mode === 'bezier') {
                    let dStr = `M ${toSvgX(dp.p0.x).toFixed(1)},${toSvgY(dp.p0.y).toFixed(1)}`;
                    dp.segs.forEach(s => {
                        dStr += ` C ${toSvgX(s.c1.x).toFixed(1)},${toSvgY(s.c1.y).toFixed(1)} ${toSvgX(s.c2.x).toFixed(1)},${toSvgY(s.c2.y).toFixed(1)} ${toSvgX(s.pEnd.x).toFixed(1)},${toSvgY(s.pEnd.y).toFixed(1)}`;
                    });
                    curvesHtml += `<path d="${dStr}" fill="none" stroke="${dp.color}" ${dashAttr} stroke-width="${dp.sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>\n`;
                    (dp.extraNodes || []).forEach(pn => {
                        nodesHtml += this.renderMathLabelSvg(toSvgX(pn.pt.x), toSvgY(pn.pt.y), pn.label, pn.anchor, 'right', dp.color, 14) + '\n';
                    });
                } else if (dp.mode === 'fn') {
                    let dMin = clipXMin + 0.08, dMax = clipXMax - 0.08;
                    if (!isNaN(dp.rawDomMin) && !isNaN(dp.rawDomMax) && dp.rawDomMax > dp.rawDomMin) {
                        dMin = Math.max(vXMin - 0.2, dp.rawDomMin);
                        dMax = Math.min(vXMax + 0.2, dp.rawDomMax);
                    }
                    const segs = [];
                    let cur = [];
                    let prevPt = null;
                    const samples = 280;
                    const step = (dMax - dMin) / samples;
                    for (let i = 0; i <= samples; i++) {
                        const x = dMin + i * step;
                        const y = dp.fn(x);
                        const psx = toSvgX(x);
                        const psy = toSvgY(y);
                        const validNum = isFinite(y) && isFinite(psx) && isFinite(psy);
                        const isJump = (prevPt !== null && validNum && Math.abs(y - prevPt.y) > (clipYMax - clipYMin) * 1.4);

                        if (validNum && !isJump) {
                            const pt = { x, y, sx: psx, sy: psy };
                            const inside = isInsideClip(psx, psy);
                            if (inside) {
                                if (cur.length === 0 && prevPt && !prevPt.inside) {
                                    const edge = clipSegmentPoint(pt, prevPt);
                                    cur.push(`${edge.sx.toFixed(1)},${edge.sy.toFixed(1)}`);
                                }
                                cur.push(`${psx.toFixed(1)},${psy.toFixed(1)}`);
                            } else {
                                if (cur.length > 0 && prevPt && prevPt.inside) {
                                    const edge = clipSegmentPoint(prevPt, pt);
                                    cur.push(`${edge.sx.toFixed(1)},${edge.sy.toFixed(1)}`);
                                }
                                if (cur.length > 1) segs.push('M ' + cur.join(' L '));
                                cur = [];
                            }
                            prevPt = { ...pt, inside };
                        } else {
                            if (cur.length > 1) segs.push('M ' + cur.join(' L '));
                            cur = [];
                            prevPt = null;
                        }
                    }
                    if (cur.length > 1) segs.push('M ' + cur.join(' L '));
                    if (segs.length > 0) {
                        curvesHtml += `<path d="${segs.join(' ')}" fill="none" stroke="${dp.color}" ${dashAttr} stroke-width="${dp.sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>\n`;
                    }
                    if (dp.inlineLabel) {
                        const endY = dp.fn(dMax);
                        if (isFinite(endY)) {
                            nodesHtml += this.renderMathLabelSvg(toSvgX(dMax), toSvgY(endY), dp.inlineLabel.label, dp.inlineLabel.anchor, 'right', dp.color, 14) + '\n';
                        }
                    }
                }
            });

            if (!curvesHtml && isPgfAxis) {
                const fn = (x) => Math.pow(x, 3) - 3 * x;
                const segs = [];
                for (let x = axisXMin + 0.15; x <= axisXMax - 0.15; x += (axisXMax - axisXMin) / 160) {
                    const y = fn(x);
                    if (y >= axisYMin && y <= axisYMax) segs.push(`${toSvgX(x).toFixed(1)},${toSvgY(y).toFixed(1)}`);
                }
                if (segs.length > 1) curvesHtml = `<path d="M ${segs.join(' L ')}" fill="none" stroke="#000000" stroke-width="1.9"/>`;
            }

            // Render trục tọa độ Ox, Oy (chỉ khi thực sự có trục Ox/Oy hoặc \begin{axis})
            const originX = toSvgX(0);
            const originY = toSvgY(0);
            if (hasOxAxis || hasOyAxis || isPgfAxis) {
                if (isPgfAxis && explicitTickOrNodeCount === 0) {
                    [-2, -1, 1, 2].forEach(v => {
                        if (v > axisXMin + 0.3 && v < axisXMax - 0.3) {
                            ticksHtml += `<line x1="${toSvgX(v).toFixed(1)}" y1="${(originY - 3).toFixed(1)}" x2="${toSvgX(v).toFixed(1)}" y2="${(originY + 3).toFixed(1)}" stroke="#000000" stroke-width="1.1"/>`;
                            ticksHtml += this.renderMathLabelSvg(toSvgX(v), originY, String(v), 'below', 'below', '#000000', 13);
                        }
                        if (v > axisYMin + 0.3 && v < axisYMax - 0.3) {
                            ticksHtml += `<line x1="${(originX - 3).toFixed(1)}" y1="${toSvgY(v).toFixed(1)}" x2="${(originX + 3).toFixed(1)}" y2="${toSvgY(v).toFixed(1)}" stroke="#000000" stroke-width="1.1"/>`;
                            ticksHtml += this.renderMathLabelSvg(originX, toSvgY(v), String(v), 'left', 'left', '#000000', 13);
                        }
                    });
                }

                if (hasOxAxis || isPgfAxis) {
                    const oxX1 = toSvgX(axisXMin), oxX2 = toSvgX(axisXMax);
                    axesHtml += `<line x1="${oxX1.toFixed(1)}" y1="${originY.toFixed(1)}" x2="${oxX2.toFixed(1)}" y2="${originY.toFixed(1)}" stroke="#000000" stroke-width="1.35" stroke-linecap="butt" marker-end="url(#${axisMarkerId})"/>`;
                    if (oxLabel) {
                        axesHtml += this.renderMathLabelSvg(oxX2 - 2, originY, oxLabel, oxAnchor, 'below', '#000000', 16);
                    }
                }
                if (hasOyAxis || isPgfAxis) {
                    const oyY1 = toSvgY(axisYMin), oyY2 = toSvgY(axisYMax);
                    axesHtml += `<line x1="${originX.toFixed(1)}" y1="${oyY1.toFixed(1)}" x2="${originX.toFixed(1)}" y2="${oyY2.toFixed(1)}" stroke="#000000" stroke-width="1.35" stroke-linecap="butt" marker-end="url(#${axisMarkerId})"/>`;
                    if (oyLabel) {
                        axesHtml += this.renderMathLabelSvg(originX, oyY2 + 2, oyLabel, oyAnchor, 'right', '#000000', 16);
                    }
                }
                if (!hasExplicitOriginNode && isPgfAxis) {
                    nodesHtml += this.renderMathLabelSvg(originX, originY, 'O', 'below left', 'below left', '#000000', 15);
                }
                if (hasOxAxis || hasOyAxis) {
                    dotsHtml += `<circle cx="${originX.toFixed(1)}" cy="${originY.toFixed(1)}" r="2" fill="#000000"/>`;
                }
            }

            const buildSubpathsD = (subpaths) => {
                if (!Array.isArray(subpaths)) return '';
                return subpaths.map(sp => {
                    if (!sp || !sp.ops || sp.ops.length === 0) return '';
                    const parts = sp.ops.map(op => {
                        if (op.type === 'M') return `M ${toSvgX(op.pt.x).toFixed(1)},${toSvgY(op.pt.y).toFixed(1)}`;
                        if (op.type === 'L') return `L ${toSvgX(op.pt.x).toFixed(1)},${toSvgY(op.pt.y).toFixed(1)}`;
                        if (op.type === 'C') return `C ${toSvgX(op.c1.x).toFixed(1)},${toSvgY(op.c1.y).toFixed(1)} ${toSvgX(op.c2.x).toFixed(1)},${toSvgY(op.c2.y).toFixed(1)} ${toSvgX(op.pt.x).toFixed(1)},${toSvgY(op.pt.y).toFixed(1)}`;
                        if (op.type === 'A') {
                            const rxS = op.rx * scale, ryS = op.ry * scale;
                            const delta = op.a2 - op.a1;
                            const largeArc = Math.abs(delta) > Math.PI ? 1 : 0;
                            const sweep = delta > 0 ? 0 : 1;
                            return `A ${rxS.toFixed(1)},${ryS.toFixed(1)} 0 ${largeArc} ${sweep} ${toSvgX(op.pt.x).toFixed(1)},${toSvgY(op.pt.y).toFixed(1)}`;
                        }
                        return '';
                    }).filter(Boolean);
                    if (sp.closed) parts.push('Z');
                    return parts.join(' ');
                }).filter(Boolean).join(' ');
            };

            // Render lệnh hình học theo z-order
            commands.forEach(c => {
                if (c.kind === 'svgPathFill') {
                    const d = buildSubpathsD(c.subpaths);
                    if (d) {
                        fillsHtml += `<path d="${d}" fill="${c.fill}" fill-opacity="${c.opacity}" stroke="${c.stroke}" ${c.strokeWidth ? `stroke-width="${c.strokeWidth}"` : ''} stroke-linejoin="round"/>\n`;
                    }
                } else if (c.kind === 'svgPathStroke') {
                    const d = buildSubpathsD(c.subpaths);
                    if (d) {
                        const dashAttr = c.dashed ? 'stroke-dasharray="5,4"' : (c.dotted ? 'stroke-dasharray="2,3"' : '');
                        const mId = hasAnyAxis ? axisMarkerId : geomMarkerId;
                        const mEnd = c.hasArrowEnd ? `marker-end="url(#${mId})"` : '';
                        const mStart = c.hasArrowStart ? `marker-start="url(#${mId})"` : '';
                        const linecap = (c.hasArrowEnd || c.hasArrowStart) ? 'butt' : 'round';
                        geomLinesHtml += `<path d="${d}" fill="none" stroke="${c.color}" stroke-width="${c.strokeWidth}" ${dashAttr} ${mStart} ${mEnd} stroke-linejoin="round" stroke-linecap="${linecap}"/>\n`;
                    }
                } else if (c.kind === 'polygon') {
                    const ptsAttr = c.pts.map(p => `${toSvgX(p.x).toFixed(1)},${toSvgY(p.y).toFixed(1)}`).join(' ');
                    fillsHtml += `<polygon points="${ptsAttr}" fill="${c.fill}" fill-opacity="${c.opacity}" stroke="${c.stroke}" stroke-width="1.4"/>\n`;
                } else if (c.kind === 'polyline') {
                    const ptsList = c.isCycle ? c.pts.concat([c.pts[0]]) : c.pts;
                    const ptsAttr = ptsList.map(p => `${toSvgX(p.x).toFixed(1)},${toSvgY(p.y).toFixed(1)}`).join(' ');
                    const dashAttr = c.dashed ? 'stroke-dasharray="5,4"' : (c.dotted ? 'stroke-dasharray="2,3"' : '');
                    const mId = hasAnyAxis ? axisMarkerId : geomMarkerId;
                    const mEnd = c.hasArrowEnd ? `marker-end="url(#${mId})"` : '';
                    const mStart = c.hasArrowStart ? `marker-start="url(#${mId})"` : '';
                    const linecap = (c.hasArrowEnd || c.hasArrowStart) ? 'butt' : 'round';
                    geomLinesHtml += `<polyline points="${ptsAttr}" fill="none" stroke="${c.color}" stroke-width="${c.strokeWidth}" ${dashAttr} ${mStart} ${mEnd} stroke-linejoin="round" stroke-linecap="${linecap}"/>\n`;
                } else if (c.kind === 'circle') {
                    const dashAttr = c.dashed ? 'stroke-dasharray="5,4"' : (c.dotted ? 'stroke-dasharray="2,3"' : '');
                    geomLinesHtml += `<circle cx="${toSvgX(c.center.x).toFixed(1)}" cy="${toSvgY(c.center.y).toFixed(1)}" r="${(c.r * scale).toFixed(1)}" fill="${c.fill || 'none'}" stroke="${c.color}" stroke-width="${c.strokeWidth}" ${dashAttr}/>\n`;
                } else if (c.kind === 'ellipse') {
                    const dashAttr = c.dashed ? 'stroke-dasharray="5,4"' : (c.dotted ? 'stroke-dasharray="2,3"' : '');
                    geomLinesHtml += `<ellipse cx="${toSvgX(c.center.x).toFixed(1)}" cy="${toSvgY(c.center.y).toFixed(1)}" rx="${(c.rx * scale).toFixed(1)}" ry="${(c.ry * scale).toFixed(1)}" fill="${c.fill || 'none'}" stroke="${c.color}" stroke-width="${c.strokeWidth}" ${dashAttr}/>\n`;
                } else if (c.kind === 'arc') {
                    const rxS = c.rx * scale, ryS = c.ry * scale;
                    const delta = c.a2 - c.a1;
                    const largeArc = Math.abs(delta) > Math.PI ? 1 : 0;
                    const sweep = delta > 0 ? 0 : 1;
                    const dashAttr = c.dashed ? 'stroke-dasharray="5,4"' : (c.dotted ? 'stroke-dasharray="2,3"' : '');
                    geomLinesHtml += `<path d="M ${toSvgX(c.startPt.x).toFixed(1)},${toSvgY(c.startPt.y).toFixed(1)} A ${rxS.toFixed(1)},${ryS.toFixed(1)} 0 ${largeArc} ${sweep} ${toSvgX(c.endPt.x).toFixed(1)},${toSvgY(c.endPt.y).toFixed(1)}" fill="none" stroke="${c.color}" stroke-width="${c.strokeWidth}" ${dashAttr}/>\n`;
                } else if (c.kind === 'fillCircle') {
                    const rPx = c.rUnit === 'pt'
                        ? Math.max(1.8, c.rVal * 1.15)
                        : (c.isDot ? Math.max(2, Math.min(5, c.rVal * scale)) : c.rVal * scale);
                    dotsHtml += `<circle cx="${toSvgX(c.pt.x).toFixed(1)}" cy="${toSvgY(c.pt.y).toFixed(1)}" r="${rPx.toFixed(1)}" fill="${c.color}" ${c.isStroke ? 'stroke="#0F172A" stroke-width="1"' : ''}/>\n`;
                } else if (c.kind === 'rightAngle') {
                    const bx = toSvgX(c.pB.x), by = toSvgY(c.pB.y);
                    const ax = toSvgX(c.pA.x) - bx, ay = toSvgY(c.pA.y) - by;
                    const cx = toSvgX(c.pC.x) - bx, cy = toSvgY(c.pC.y) - by;
                    const la = Math.hypot(ax, ay) || 1, lc = Math.hypot(cx, cy) || 1;
                    const sz = Math.max(7, Math.min(12, Math.min(la, lc) * 0.25));
                    const u1x = (ax / la) * sz, u1y = (ay / la) * sz;
                    const u2x = (cx / lc) * sz, u2y = (cy / lc) * sz;
                    const d = `M ${(bx + u1x).toFixed(1)},${(by + u1y).toFixed(1)} L ${(bx + u1x + u2x).toFixed(1)},${(by + u1y + u2y).toFixed(1)} L ${(bx + u2x).toFixed(1)},${(by + u2y).toFixed(1)}`;
                    rightAnglesHtml += `<path d="${d}" fill="none" stroke="#DC2626" stroke-width="1.2"/>\n`;
                } else if (c.kind === 'tickX') {
                    const px = toSvgX(c.x);
                    ticksHtml += `<line x1="${px.toFixed(1)}" y1="${(originY - 3).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(originY + 3).toFixed(1)}" stroke="${c.color}" stroke-width="1.15"/>`;
                    if (c.label) ticksHtml += this.renderMathLabelSvg(px, originY, c.label, c.anchor, 'below', c.color, 14);
                } else if (c.kind === 'tickY') {
                    const py = toSvgY(c.y);
                    ticksHtml += `<line x1="${(originX - 3).toFixed(1)}" y1="${py.toFixed(1)}" x2="${(originX + 3).toFixed(1)}" y2="${py.toFixed(1)}" stroke="${c.color}" stroke-width="1.15"/>`;
                    if (c.label) ticksHtml += this.renderMathLabelSvg(originX, py, c.label, c.anchor, 'left', c.color, 14);
                }
            });

            // Khử trùng lặp node cùng vị trí & cùng nội dung nhãn
            const uniqueNodes = [];
            const seenNodeKeys = new Set();
            commands.filter(c => c.kind === 'node').forEach(c => {
                const cleanLbl = this.formatMathSymbol(c.label);
                const key = `${c.pt.x.toFixed(2)}_${c.pt.y.toFixed(2)}_${cleanLbl}`;
                if (!seenNodeKeys.has(key)) {
                    seenNodeKeys.add(key);
                    uniqueNodes.push(c);
                }
            });

            uniqueNodes.forEach(c => {
                const px = toSvgX(c.pt.x), py = toSvgY(c.pt.y);
                if (c.showDot !== false) {
                    dotsHtml += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.2" fill="${c.color || defaultColor}"/>\n`;
                }
                nodesHtml += this.renderMathLabelSvg(px, py, c.label, c.anchor || '', '', c.color || defaultColor, hasAnyAxis ? 15 : 16) + '\n';
            });

            const clipW = Math.max(10, plotClipX2 - plotClipX1);
            const clipH = Math.max(10, plotClipY2 - plotClipY1);
            const curvesGroup = curvesHtml
                ? ((hasOxAxis || hasOyAxis) ? `<g clip-path="url(#${clipId})">${curvesHtml}</g>` : curvesHtml)
                : '';

            const bgStyle = options.hideBackground ? 'background: transparent;' : 'background: #FFFFFF;';
            const bgRect = options.hideBackground ? '' : `<rect width="${width}" height="${height}" fill="#FFFFFF"/>`;

            const svg = `
                <svg width="${Math.round(width * sFactor)}" height="${Math.round(height * sFactor)}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" style="font-family: 'KaTeX_Main', 'Times New Roman', serif; ${bgStyle} display: inline-block; overflow: visible;">
                    <defs>
                        <marker id="${tabMarkerId}" markerWidth="12" markerHeight="10" refX="5.5" refY="5" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
                            <path d="M 0 1.2 Q 2.8 5 0 8.8 L 11 5 Z" fill="#000000"/>
                        </marker>
                        <marker id="${axisMarkerId}" markerWidth="7" markerHeight="7" refX="4.8" refY="3.5" orient="auto-start-reverse">
                            <polygon points="0 0.8, 6.5 3.5, 0 6.2, 1.3 3.5" fill="#000000"/>
                        </marker>
                        <marker id="${geomMarkerId}" markerWidth="7" markerHeight="7" refX="4.8" refY="3.5" orient="auto-start-reverse">
                            <polygon points="0 0.8, 6.5 3.5, 0 6.2, 1.3 3.5" fill="#0F172A"/>
                        </marker>
                        <clipPath id="${clipId}">
                            <rect x="${plotClipX1.toFixed(1)}" y="${plotClipY1.toFixed(1)}" width="${clipW.toFixed(1)}" height="${clipH.toFixed(1)}"/>
                        </clipPath>
                    </defs>
                    ${bgRect}
                    ${bbtHtml}
                    ${fillsHtml}
                    ${axesHtml}
                    ${geomLinesHtml}
                    ${curvesGroup}
                    ${rightAnglesHtml}
                    ${ticksHtml}
                    ${dotsHtml}
                    ${nodesHtml}
                </svg>
            `;

            if (options.returnMeta) {
                return {
                    svg,
                    bounds: { xMin: vXMin, xMax: vXMax, yMin: vYMin, yMax: vYMax },
                    transform: { width, height, pad, scale, offsetX, offsetY, toSvgX, toSvgY, fromSvgX, fromSvgY }
                };
            }
            return svg;
        },

        /**
         * Render Đồ Thị Hàm Số Oxy (ủy quyền qua Unified Oxy Engine với kích thước đồ thị chuẩn)
         */
        renderFunctionGraph(code, options = {}) {
            return this.renderUnifiedTikz(code, { width: 400, height: 340, pad: 30, graphScaleBase: 0.85, ...options });
        },

        /**
         * Render Hình Học Phẳng & Không Gian (ủy quyền qua Unified Oxy Engine với lề auto-crop chuẩn)
         */
        renderGenericGeometry(code, options = {}) {
            return this.renderUnifiedTikz(code, { width: 400, height: 310, pad: 42, graphScaleBase: 1, ...options });
        },

        /**
         * Chuẩn hóa giá trị tiệm cận đơn (chấp nhận số, chuỗi số hoặc mảng từ Form)
         */
        normalizeScalarAsymptote(v) {
            if (Array.isArray(v)) {
                if (v.length === 0) return null;
                return this.normalizeScalarAsymptote(v[0]);
            }
            if (v === '' || v === null || v === undefined || typeof v === 'boolean') return null;
            const n = Number(v);
            return isFinite(n) ? n : null;
        },

        /**
         * Gom các điểm đặc biệt từ cả chuẩn AI (key_points) và Form Studio (extrema), bảo toàn toàn bộ thuộc tính chi tiết
         */
        normalizeSpecKeyPoints(spec) {
            const raw = [
                ...(Array.isArray(spec.key_points) ? spec.key_points : []),
                ...(Array.isArray(spec.extrema) ? spec.extrema.map(p => ({ ...p, role: p.role || 'extrema' })) : [])
            ];
            const out = [];
            for (const p of raw) {
                if (!p || !isFinite(Number(p.x)) || !isFinite(Number(p.y))) continue;
                const nx = Number(p.x), ny = Number(p.y);
                if (!out.some(q => Math.abs(q.x - nx) < 1e-4 && Math.abs(q.y - ny) < 1e-4)) {
                    out.push({
                        x: nx,
                        y: ny,
                        role: p.role || 'extrema',
                        dashed: typeof p.dashed === 'boolean' ? p.dashed : undefined,
                        dashed_x: typeof p.dashed_x === 'boolean' ? p.dashed_x : undefined,
                        dashed_y: typeof p.dashed_y === 'boolean' ? p.dashed_y : undefined,
                        dot: typeof p.dot === 'boolean' ? p.dot : undefined,
                        label: (p.label || '').trim(),
                        label_anchor: (p.label_anchor || '').trim(),
                        x_label: (p.x_label || '').trim(),
                        y_label: (p.y_label || '').trim()
                    });
                }
            }
            return out;
        },

        /**
         * Chuẩn hóa danh sách vạch chia trục từ mảng số hoặc mảng đối tượng {value, label, anchor}
         */
        normalizeTickList(rawTicks) {
            if (!Array.isArray(rawTicks)) return [];
            const out = [];
            const seen = new Set();
            for (const item of rawTicks) {
                let value = NaN;
                let label = '';
                let anchor = '';
                if (item !== null && typeof item === 'object') {
                    value = Number(item.value ?? item.val ?? item.x ?? item.y);
                    label = item.label !== undefined && item.label !== null ? String(item.label).trim() : '';
                    anchor = item.anchor ? String(item.anchor).trim() : '';
                } else {
                    value = Number(item);
                }
                if (!isFinite(value) || Math.abs(value) <= 1e-4) continue;
                const rounded = Number(value.toFixed(3));
                const key = rounded.toFixed(2);
                if (seen.has(key)) continue;
                seen.add(key);
                out.push({
                    value: rounded,
                    label: label || String(rounded),
                    anchor
                });
            }
            return out.sort((a, b) => a.value - b.value);
        },

        /**
         * Chọn vị trí đặt nhãn gốc O thông minh để không đè lên đồ thị hoặc tiệm cận đi qua (0; 0)
         */
        pickSmartOriginAnchor(fnOrPts, explicitAnchor, verticalAsyms = [], obliqueAsyms = []) {
            const allowed = ['above left', 'below left', 'above right', 'below right', 'above', 'below', 'left', 'right'];
            const exp = String(explicitAnchor || '').trim().toLowerCase();
            if (allowed.includes(exp)) return exp;

            if (Array.isArray(obliqueAsyms) && obliqueAsyms.some(ob => Math.abs(ob.n) < 0.45 && ob.m >= 0)) {
                return 'below right';
            }
            if (Array.isArray(verticalAsyms) && verticalAsyms.some(xv => Math.abs(xv) < 0.05)) {
                return 'below right';
            }

            if (typeof fnOrPts === 'function') {
                try {
                    const y0 = fnOrPts(0);
                    if (typeof y0 === 'number' && isFinite(y0) && Math.abs(y0) < 0.35) {
                        const yL = fnOrPts(-0.08);
                        const yR = fnOrPts(0.08);
                        if (isFinite(yL) && isFinite(yR)) {
                            const slope = (yR - yL) / 0.16;
                            if (slope > 0.15) return 'above left';
                            if (slope < -0.15) return 'below left';
                        }
                    }
                } catch (_) {}
            } else if (Array.isArray(fnOrPts) && fnOrPts.length >= 2) {
                const pts = fnOrPts.slice().sort((a, b) => a.x - b.x);
                for (let i = 0; i < pts.length - 1; i++) {
                    const a = pts[i], b = pts[i + 1];
                    if (a.x <= 0.1 && b.x >= -0.1 && Math.abs(b.x - a.x) > 1e-4) {
                        const t = (0 - a.x) / (b.x - a.x);
                        const yEst = a.y + t * (b.y - a.y);
                        if (Math.abs(yEst) < 0.4) {
                            const slope = (b.y - a.y) / (b.x - a.x);
                            if (slope > 0.15) return 'above left';
                        }
                    }
                }
            }

            return 'below left';
        },

        /**
         * Phân tích biểu thức tiệm cận xiên (y = mx + n) từ đối tượng hoặc chuỗi
         */
        parseObliqueAsymptote(ob) {
            if (!ob) return null;
            if (typeof ob === 'object' && !Array.isArray(ob)) {
                if (isFinite(ob.m) && isFinite(ob.n) && ob.m !== null && ob.n !== null) {
                    return { m: Number(ob.m), n: Number(ob.n) };
                }
                if (ob.p1 && ob.p2 && isFinite(ob.p1.x) && isFinite(ob.p2.x) && Math.abs(ob.p2.x - ob.p1.x) > 1e-4) {
                    const m = (Number(ob.p2.y) - Number(ob.p1.y)) / (Number(ob.p2.x) - Number(ob.p1.x));
                    const n = Number(ob.p1.y) - m * Number(ob.p1.x);
                    return { m, n };
                }
            }
            if (typeof ob === 'string' && ob.trim()) {
                const cleaned = ob.replace(/^y\s*=\s*/i, '').trim();
                const fn = this.compileTikzExpression(cleaned);
                if (fn) {
                    const n = fn(0);
                    const m = fn(1) - n;
                    if (isFinite(m) && isFinite(n)) return { m, n };
                }
            }
            return null;
        },

        /**
         * Định dạng đa thức bậc <= 4 từ danh sách hệ số [{coef, pow}] thành chuỗi toán học tự nhiên sạch đẹp
         */
        formatPolynomialTerms(terms) {
            const parts = [];
            for (const t of terms) {
                const c = Math.round(t.coef * 1000) / 1000;
                if (Math.abs(c) < 1e-4) continue;
                const absC = Math.abs(c);
                const sign = c < 0 ? '-' : '+';
                let mon = '';
                if (t.pow === 0) {
                    mon = String(absC);
                } else {
                    const cStr = Math.abs(absC - 1) < 1e-4 ? '' : String(absC);
                    mon = t.pow === 1 ? `${cStr}x` : `${cStr}x^${t.pow}`;
                }
                if (parts.length === 0) {
                    parts.push(c < 0 ? `-${mon}` : mon);
                } else {
                    parts.push(`${sign} ${mon}`);
                }
            }
            return parts.length > 0 ? parts.join(' ') : '0';
        },

        /**
         * Giải chính xác biểu thức hàm số từ các điểm đặc biệt (cực trị, tiệm cận đứng/ngang/xiên)
         * @returns {{ fn: Function|null, tikzExpr: string|null, cleanFormula: string|null, oblique: {m:number,n:number}|null }}
         */
        solveGraphFunction(spec) {
            if (!spec || typeof spec !== 'object') return { fn: null, tikzExpr: null, cleanFormula: null, oblique: null };
            const type = (spec.curve_type || '').toLowerCase();
            const keyPts = this.normalizeSpecKeyPoints(spec);
            const passPts = Array.isArray(spec.pass_points) ? spec.pass_points.filter(p => p && isFinite(p.x) && isFinite(p.y)) : [];
            const allPts = keyPts.concat(passPts);
            const extrema = keyPts.filter(p => p.role === 'extrema');
            const asym = spec.asymptotes || {};
            const asymVert = this.normalizeScalarAsymptote(asym.vertical);
            const asymHoriz = this.normalizeScalarAsymptote(asym.horizontal);
            const oblique = this.parseObliqueAsymptote(asym.oblique);

            // 1. Hàm bậc 3 từ 2 điểm cực trị P1(x1,y1), P2(x2,y2)
            if (type === 'cubic' && extrema.length >= 2) {
                const p1 = extrema[0], p2 = extrema[1];
                const x1 = Number(p1.x), y1 = Number(p1.y);
                const x2 = Number(p2.x), y2 = Number(p2.y);
                if (Math.abs(x1 - x2) > 1e-4) {
                    const g = (x) => (x * x * x) / 3 - ((x1 + x2) / 2) * x * x + x1 * x2 * x;
                    const dg = g(x2) - g(x1);
                    if (Math.abs(dg) > 1e-6) {
                        const k = (y2 - y1) / dg;
                        const C = y1 - k * g(x1);
                        const a = k / 3;
                        const b = -k * (x1 + x2) / 2;
                        const c = k * x1 * x2;
                        const d = C;
                        const fn = (x) => a * x * x * x + b * x * x + c * x + d;
                        const fmtNum = (n) => Number(n.toFixed(3));
                        const tikzExpr = `${fmtNum(a)}*\\x^3 + (${fmtNum(b)})*\\x^2 + (${fmtNum(c)})*\\x + (${fmtNum(d)})`;
                        const cleanFormula = this.formatPolynomialTerms([
                            { coef: a, pow: 3 }, { coef: b, pow: 2 }, { coef: c, pow: 1 }, { coef: d, pow: 0 }
                        ]);
                        return { fn, tikzExpr, cleanFormula, oblique: null };
                    }
                }
            }

            // 2. Hàm bậc 4 trùng phương y = ax^4 + bx^2 + c
            if (type === 'quartic' && extrema.length >= 2) {
                const centerPt = extrema.find(p => Math.abs(p.x) < 1e-3) || extrema[0];
                const sidePt = extrema.find(p => Math.abs(p.x) >= 1e-3);
                if (centerPt && sidePt && Math.abs(centerPt.x) < 0.1) {
                    const y0 = Number(centerPt.y);
                    const x1 = Number(sidePt.x), y1 = Number(sidePt.y);
                    const x1Pow4 = Math.pow(x1, 4);
                    if (x1Pow4 > 1e-6) {
                        const a = (y0 - y1) / x1Pow4;
                        const b = -2 * a * x1 * x1;
                        const c = y0;
                        const fn = (x) => a * Math.pow(x, 4) + b * x * x + c;
                        const fmtNum = (n) => Number(n.toFixed(3));
                        const tikzExpr = `${fmtNum(a)}*\\x^4 + (${fmtNum(b)})*\\x^2 + (${fmtNum(c)})`;
                        const cleanFormula = this.formatPolynomialTerms([
                            { coef: a, pow: 4 }, { coef: b, pow: 2 }, { coef: c, pow: 0 }
                        ]);
                        return { fn, tikzExpr, cleanFormula, oblique: null };
                    }
                }
            }

            // 3. Parabol y = a(x - x0)^2 + y0 = ax^2 - 2ax0*x + (a*x0^2 + y0)
            if (type === 'parabola' && allPts.length >= 2) {
                const vertex = extrema[0] || allPts[0];
                const other = allPts.find(p => Math.abs(p.x - vertex.x) > 1e-3);
                if (vertex && other) {
                    const x0 = Number(vertex.x), y0 = Number(vertex.y);
                    const x1 = Number(other.x), y1 = Number(other.y);
                    const a = (y1 - y0) / Math.pow(x1 - x0, 2);
                    const fn = (x) => a * Math.pow(x - x0, 2) + y0;
                    const fmtNum = (n) => Number(n.toFixed(3));
                    const cleanFormula = this.formatPolynomialTerms([
                        { coef: a, pow: 2 }, { coef: -2 * a * x0, pow: 1 }, { coef: a * x0 * x0 + y0, pow: 0 }
                    ]);
                    return { fn, tikzExpr: `${fmtNum(a)}*(\\x - (${fmtNum(x0)}))^2 + (${fmtNum(y0)})`, cleanFormula, oblique: null };
                }
            }

            // 4. Hàm phân thức bậc 2/bậc 1 (Tiệm cận đứng x=xv + Tiệm cận xiên y=mx+n): f(x) = m*x + n + k/(x - xv)
            if ((type === 'rational_2_1' || oblique) && asymVert !== null && oblique) {
                const xv = asymVert;
                const { m, n } = oblique;
                let k = null;
                const pt = allPts.find(p => Math.abs(Number(p.x) - xv) > 0.1 && Math.abs(Number(p.y) - (m * Number(p.x) + n)) > 0.05);
                if (pt) {
                    k = (Number(pt.y) - m * Number(pt.x) - n) * (Number(pt.x) - xv);
                } else if (extrema.length > 0 && Math.abs(m) > 1e-4) {
                    const ex = Number(extrema[0].x);
                    k = m * Math.pow(ex - xv, 2);
                }
                if (k !== null && isFinite(k)) {
                    const fn = (x) => m * x + n + k / (x - xv);
                    const fmtNum = (num) => Number(num.toFixed(3));
                    const numStr = this.formatPolynomialTerms([
                        { coef: m, pow: 2 }, { coef: n - m * xv, pow: 1 }, { coef: k - n * xv, pow: 0 }
                    ]);
                    const denStr = this.formatPolynomialTerms([{ coef: 1, pow: 1 }, { coef: -xv, pow: 0 }]);
                    const cleanFormula = denStr === 'x' ? `(${numStr})/x` : `(${numStr})/(${denStr})`;
                    return { fn, tikzExpr: `${fmtNum(m)}*\\x + (${fmtNum(n)}) + (${fmtNum(k)})/(\\x - (${fmtNum(xv)}))`, cleanFormula, oblique };
                }
            }

            // 5. Hàm phân thức nhất biến y = yh + k / (x - xv)
            if (type === 'rational_1_1' && asymVert !== null && asymHoriz !== null) {
                const xv = asymVert;
                const yh = asymHoriz;
                const pt = allPts.find(p => Math.abs(Number(p.x) - xv) > 0.1 && Math.abs(Number(p.y) - yh) > 0.05);
                if (pt) {
                    const k = (Number(pt.y) - yh) * (Number(pt.x) - xv);
                    const fn = (x) => yh + k / (x - xv);
                    const fmtNum = (num) => Number(num.toFixed(3));
                    const numStr = this.formatPolynomialTerms([{ coef: yh, pow: 1 }, { coef: k - yh * xv, pow: 0 }]);
                    const denStr = this.formatPolynomialTerms([{ coef: 1, pow: 1 }, { coef: -xv, pow: 0 }]);
                    const cleanFormula = denStr === 'x' ? `(${numStr})/x` : `(${numStr})/(${denStr})`;
                    return { fn, tikzExpr: `${fmtNum(yh)} + (${fmtNum(k)})/(\\x - (${fmtNum(xv)}))`, cleanFormula, oblique: null };
                }
            }

            // 6. Nếu AI cung cấp formula_expr trực tiếp
            const rawFormula = spec.formula || spec.formula_expr;
            if (rawFormula) {
                const compiled = this.compileTikzExpression(rawFormula);
                if (compiled) {
                    const tikzExpr = String(rawFormula).replace(/\\[a-zA-Z]+|[a-zA-Z]+/g, m => m === 'x' ? '\\x' : m);
                    return { fn: compiled, tikzExpr, cleanFormula: String(rawFormula).replace(/\\x\b/g, 'x'), oblique };
                }
            }

            return { fn: null, tikzExpr: null, cleanFormula: null, oblique };
        },

        /**
         * Nội suy đường cong Centripetal Catmull-Rom (alpha = 0.5) quy đổi Cubic Bézier mượt qua tập điểm pass_points
         */
        buildCatmullRomSvgPath(svgPts) {
            if (!svgPts || svgPts.length < 2) return '';
            const pts = [svgPts[0]];
            for (let i = 1; i < svgPts.length; i++) {
                const prev = pts[pts.length - 1];
                if (Math.hypot(svgPts[i].x - prev.x, svgPts[i].y - prev.y) >= 1e-3) {
                    pts.push(svgPts[i]);
                }
            }
            if (pts.length < 2) return '';
            if (pts.length === 2) {
                return `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)},${pts[1].y.toFixed(1)}`;
            }
            const n = pts.length;
            const pPrev = { x: 2 * pts[0].x - pts[1].x, y: 2 * pts[0].y - pts[1].y };
            const pNext = { x: 2 * pts[n - 1].x - pts[n - 2].x, y: 2 * pts[n - 1].y - pts[n - 2].y };

            let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
            for (let i = 0; i < n - 1; i++) {
                const p0 = i === 0 ? pPrev : pts[i - 1];
                const p1 = pts[i];
                const p2 = pts[i + 1];
                const p3 = (i + 2 < n) ? pts[i + 2] : pNext;

                const d01 = Math.max(1e-4, Math.pow(Math.hypot(p1.x - p0.x, p1.y - p0.y), 0.5));
                const d12 = Math.max(1e-4, Math.pow(Math.hypot(p2.x - p1.x, p2.y - p1.y), 0.5));
                const d23 = Math.max(1e-4, Math.pow(Math.hypot(p3.x - p2.x, p3.y - p2.y), 0.5));

                const t0 = 0;
                const t1 = d01;
                const t2 = t1 + d12;
                const t3 = t2 + d23;

                const m1x = d12 * ((p1.x - p0.x) / (t1 - t0) - (p2.x - p0.x) / (t2 - t0) + (p2.x - p1.x) / (t2 - t1));
                const m1y = d12 * ((p1.y - p0.y) / (t1 - t0) - (p2.y - p0.y) / (t2 - t0) + (p2.y - p1.y) / (t2 - t1));
                const m2x = d12 * ((p2.x - p1.x) / (t2 - t1) - (p3.x - p1.x) / (t3 - t1) + (p3.x - p2.x) / (t3 - t2));
                const m2y = d12 * ((p2.y - p1.y) / (t2 - t1) - (p3.y - p1.y) / (t3 - t1) + (p3.y - p2.y) / (t3 - t2));

                const cp1x = p1.x + m1x / 3;
                const cp1y = p1.y + m1y / 3;
                const cp2x = p2.x - m2x / 3;
                const cp2y = p2.y - m2y / 3;

                d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
            }
            return d;
        },

        /**
         * Hệ quy chiếu tọa độ chuẩn dùng chung giữa renderFunctionGraph và kéo-thả điểm mốc trên Studio
         */
        getGraphCoordinateTransform(xMin, xMax, yMin, yMax) {
            const width = 400;
            const height = 340;
            const pad = 30;
            const scaleX = (width - 2 * pad) / Math.max(1.5, xMax - xMin);
            const scaleY = (height - 2 * pad) / Math.max(1.5, yMax - yMin);
            const scale = Math.min(scaleX, scaleY);
            const contentW = (xMax - xMin) * scale;
            const contentH = (yMax - yMin) * scale;
            const offsetX = (width - contentW) / 2 - xMin * scale;
            const offsetY = (height - contentH) / 2 + yMax * scale;
            return {
                width, height, pad, scale, offsetX, offsetY,
                toSvgX: (x) => offsetX + x * scale,
                toSvgY: (y) => offsetY - y * scale,
                fromSvgX: (sx) => (sx - offsetX) / scale,
                fromSvgY: (sy) => (offsetY - sy) / scale
            };
        },

        snapMathValue(v, tol = 0.018) {
            if (!isFinite(v)) return v;
            for (const denom of [1, 2, 4]) {
                const cand = Math.round(v * denom) / denom;
                if (Math.abs(v - cand) <= tol) return Number(cand.toFixed(4));
            }
            return Number(v.toFixed(2));
        },

        /**
         * Tự động khảo sát hàm số y = f(x) bất kỳ:
         * Phát hiện TCĐ, TCN, TCX, Điểm cực trị (CĐ/CT) và tự tính khung nhìn chuẩn SGK
         */
        analyzeFormulaGraph(rawFormula) {
            const cleanInput = String(rawFormula || '').trim().replace(/^(?:y|[fgh]\s*\(\s*x\s*\))\s*=\s*/i, '').trim();
            const fn = this.compileTikzExpression(cleanInput);
            if (!fn) {
                return { valid: false, error: 'Công thức chưa hợp lệ' };
            }

            const tikzExpr = cleanInput
                .replace(/−/g, '-')
                .replace(/\\[a-zA-Z]+|[a-zA-Z]+/g, m => m === 'x' ? '\\x' : m);

            const evalSafe = (x) => {
                try {
                    const y = fn(x);
                    return (typeof y === 'number' && !isNaN(y)) ? y : NaN;
                } catch (_) {
                    return NaN;
                }
            };

            // 1. Tự động phát hiện Tiệm cận đứng (TCĐ) trong [-11, 11]
            const vertical = [];
            const addVert = (xv) => {
                const s = this.snapMathValue(xv, 0.025);
                if (Math.abs(s) <= 10.5 && !vertical.some(v => Math.abs(v - s) < 0.15)) {
                    vertical.push(s);
                }
            };

            const scanStep = 0.025;
            for (let x = -11; x < 11; x += scanStep) {
                const x1 = x, x2 = x + scanStep;
                const y1 = evalSafe(x1), y2 = evalSafe(x2);

                // Tiệm cận 1 phía (như ln(x - a) tại x = a)
                if (isNaN(y1) !== isNaN(y2)) {
                    let lo = x1, hi = x2;
                    const leftValid = !isNaN(y1);
                    for (let it = 0; it < 24; it++) {
                        const mid = 0.5 * (lo + hi);
                        const ym = evalSafe(mid);
                        if (!isNaN(ym) === leftValid) lo = mid;
                        else hi = mid;
                    }
                    const boundary = 0.5 * (lo + hi);
                    const probeX = leftValid ? boundary - 1e-5 : boundary + 1e-5;
                    const probeY = evalSafe(probeX);
                    if (isFinite(probeY) && Math.abs(probeY) > 9) {
                        addVert(boundary);
                    }
                    continue;
                }

                if (!isFinite(y1) || !isFinite(y2)) {
                    const mid = 0.5 * (x1 + x2);
                    if (Math.abs(evalSafe(mid - 0.01)) > 18 || Math.abs(evalSafe(mid + 0.01)) > 18) {
                        addVert(mid);
                    }
                    continue;
                }

                // Tiệm cận 2 phía: 1/f(x) đổi dấu và |f| bùng nổ gần nghiệm mẫu
                const g1 = 1 / y1, g2 = 1 / y2;
                if (g1 * g2 <= 0 && (Math.abs(y1) > 4 || Math.abs(y2) > 4)) {
                    let a = x1, b = x2, ga = g1;
                    for (let it = 0; it < 26; it++) {
                        const mid = 0.5 * (a + b);
                        const ym = evalSafe(mid);
                        if (!isFinite(ym) || Math.abs(ym) > 1e8) { a = b = mid; break; }
                        const gm = 1 / ym;
                        if (ga * gm <= 0) b = mid;
                        else { a = mid; ga = gm; }
                    }
                    const pole = 0.5 * (a + b);
                    const nearL = evalSafe(pole - 1e-3), nearR = evalSafe(pole + 1e-3);
                    if ((isFinite(nearL) && Math.abs(nearL) > 25) || (isFinite(nearR) && Math.abs(nearR) > 25) || !isFinite(evalSafe(pole))) {
                        addVert(pole);
                    }
                }
            }
            vertical.sort((a, b) => a - b);

            // 2. Tự động phát hiện Tiệm cận ngang (TCN) & Tiệm cận xiên (TCX) khi x -> +∞ và x -> -∞
            const horizontal = [];
            const oblique = [];
            for (const dir of [1, -1]) {
                let X1 = 800 * dir, X2 = 2400 * dir, X3 = 801.73 * dir;
                let y1 = evalSafe(X1), y2 = evalSafe(X2), y3 = evalSafe(X3);
                if (!isFinite(y1) || !isFinite(y2) || !isFinite(y3)) {
                    X1 = 25 * dir; X2 = 55 * dir; X3 = 26.37 * dir;
                    y1 = evalSafe(X1); y2 = evalSafe(X2); y3 = evalSafe(X3);
                }
                if (isFinite(y1) && isFinite(y2) && isFinite(y3)) {
                    const mRaw = (y2 - y1) / (X2 - X1);
                    if (Math.abs(mRaw) <= 20) {
                        const mSnap = this.snapMathValue(mRaw, 0.015);
                        const r1 = y1 - mSnap * X1;
                        const r2 = y2 - mSnap * X2;
                        const r3 = y3 - mSnap * X3;
                        if (Math.abs(r2 - r1) < 0.045 && Math.abs(r3 - r1) < 0.045 && Math.abs(r2) <= 40) {
                            const nSnap = this.snapMathValue(r2, 0.018);
                            if (Math.abs(mSnap) < 1e-4) {
                                if (!horizontal.some(h => Math.abs(h - nSnap) < 0.05)) horizontal.push(nSnap);
                            } else {
                                if (!oblique.some(o => Math.abs(o.m - mSnap) < 0.05 && Math.abs(o.n - nSnap) < 0.05)) {
                                    const text = this.formatPolynomialTerms([{ coef: mSnap, pow: 1 }, { coef: nSnap, pow: 0 }]);
                                    oblique.push({ m: mSnap, n: nSnap, text });
                                }
                            }
                        }
                    }
                }
            }

            // 3. Tự động phát hiện Điểm cực trị (CĐ / CT) trong [-10, 10]
            const extrema = [];
            const hDeriv = 1e-4;
            const deriv = (x) => (evalSafe(x + hDeriv) - evalSafe(x - hDeriv)) / (2 * hDeriv);
            const nearVert = (x) => vertical.some(xv => Math.abs(x - xv) < 0.12);

            for (let x = -9.5; x < 9.5; x += 0.05) {
                const x1 = x, x2 = x + 0.05;
                if (nearVert(x1) || nearVert(x2) || nearVert(0.5 * (x1 + x2))) continue;
                const d1 = deriv(x1), d2 = deriv(x2);
                if (!isFinite(d1) || !isFinite(d2) || Math.abs(d1) > 80 || Math.abs(d2) > 80) continue;

                if (d1 * d2 <= 0 && (Math.abs(d1) > 1e-7 || Math.abs(d2) > 1e-7)) {
                    let a = x1, b = x2, da = d1;
                    for (let it = 0; it < 26; it++) {
                        const mid = 0.5 * (a + b);
                        const dm = deriv(mid);
                        if (!isFinite(dm)) break;
                        if (da * dm <= 0) b = mid;
                        else { a = mid; da = dm; }
                    }
                    const xm = 0.5 * (a + b);
                    const ym = evalSafe(xm);
                    const yL = evalSafe(xm - 0.03), yR = evalSafe(xm + 0.03);
                    if (!isFinite(ym) || !isFinite(yL) || !isFinite(yR) || Math.abs(ym) > 28) continue;
                    const isMax = ym >= yL - 1e-7 && ym >= yR - 1e-7 && (ym > yL + 1e-6 || ym > yR + 1e-6);
                    const isMin = ym <= yL + 1e-7 && ym <= yR + 1e-7 && (ym < yL - 1e-6 || ym < yR - 1e-6);
                    if ((isMax || isMin) && extrema.length < 6) {
                        const xe = this.snapMathValue(xm, 0.02);
                        const ye = this.snapMathValue(evalSafe(xe), 0.02);
                        if (isFinite(ye) && !extrema.some(e => Math.abs(e.x - xe) < 0.15)) {
                            extrema.push({ x: xe, y: ye, kind: isMax ? 'max' : 'min' });
                        }
                    }
                }
            }

            // 4. Tự động căn khung nhìn (auto_bounds) đẹp cân đối chuẩn SGK
            const xInterest = [0, ...vertical, ...extrema.map(e => e.x)];
            const yInterest = [0, ...horizontal, ...extrema.map(e => e.y)];
            oblique.forEach(ob => {
                vertical.forEach(xv => yInterest.push(ob.m * xv + ob.n));
                if (vertical.length === 0) yInterest.push(ob.n);
            });

            if (extrema.length === 0) {
                const anchors = vertical.length > 0 ? [vertical[0] - 1.5, vertical[0] + 1.5] : [-1.5, 0, 1.5];
                anchors.forEach(ax => {
                    xInterest.push(ax);
                    const ay = evalSafe(ax);
                    if (isFinite(ay) && Math.abs(ay) <= 12) yInterest.push(ay);
                });
            }

            const rawMinX = Math.min(...xInterest), rawMaxX = Math.max(...xInterest);
            const rawMinY = Math.min(...yInterest), rawMaxY = Math.max(...yInterest);
            const padX = Math.max(2.0, (rawMaxX - rawMinX) * 0.42);
            const padY = Math.max(2.2, (rawMaxY - rawMinY) * 0.42);

            const roundHalfFloor = (v) => Math.floor(v * 2) / 2;
            const roundHalfCeil = (v) => Math.ceil(v * 2) / 2;
            const xMin = Math.max(-12, Math.min(-2.5, roundHalfFloor(rawMinX - padX)));
            const xMax = Math.min(12, Math.max(2.5, roundHalfCeil(rawMaxX + padX)));
            const yMin = Math.max(-14, Math.min(-2.5, roundHalfFloor(rawMinY - padY)));
            const yMax = Math.min(14, Math.max(2.5, roundHalfCeil(rawMaxY + padY)));

            return {
                valid: true,
                clean_formula: cleanInput,
                tikz_expr: tikzExpr,
                fn,
                vertical,
                horizontal,
                oblique,
                extrema,
                auto_bounds: { xMin, xMax, yMin, yMax }
            };
        },

        /**
         * Chế độ 1: Sinh TikZ + SVG chuẩn SGK trực tiếp từ phương trình hàm số y = f(x)
         */
        renderFormulaGraph(cfg) {
            const analysis = this.analyzeFormulaGraph(cfg.formula || '');
            if (!analysis.valid) return analysis;

            const showAsym = cfg.show_asymptotes !== false;
            const showDashed = cfg.show_extrema_dashed !== false;
            const useAutoBounds = cfg.auto_bounds !== false;
            const defaultShowDot = (typeof cfg.show_dots === 'boolean') ? cfg.show_dots : true;

            const rawPassPts = Array.isArray(cfg.pass_points)
                ? cfg.pass_points.filter(p => p && isFinite(Number(p.x)) && isFinite(Number(p.y))).map(p => ({
                    x: Number(p.x),
                    y: Number(p.y),
                    role: p.role || 'pass',
                    dashed: typeof p.dashed === 'boolean' ? p.dashed : undefined,
                    dashed_x: typeof p.dashed_x === 'boolean' ? p.dashed_x : undefined,
                    dashed_y: typeof p.dashed_y === 'boolean' ? p.dashed_y : undefined,
                    dot: typeof p.dot === 'boolean' ? p.dot : undefined,
                    label: (p.label || '').trim(),
                    label_anchor: (p.label_anchor || '').trim(),
                    x_label: (p.x_label || '').trim(),
                    y_label: (p.y_label || '').trim()
                }))
                : [];
            const specPoints = [...this.normalizeSpecKeyPoints(cfg), ...rawPassPts];
            const normXTicks = this.normalizeTickList(cfg.x_ticks);
            const normYTicks = this.normalizeTickList(cfg.y_ticks);
            const dashedSegments = Array.isArray(cfg.dashed_segments) ? cfg.dashed_segments : [];
            const extraLabels = Array.isArray(cfg.extra_labels) ? cfg.extra_labels : [];

            let xMin = useAutoBounds ? analysis.auto_bounds.xMin : (isFinite(Number(cfg.xmin)) ? Number(cfg.xmin) : analysis.auto_bounds.xMin);
            let xMax = useAutoBounds ? analysis.auto_bounds.xMax : (isFinite(Number(cfg.xmax)) ? Number(cfg.xmax) : analysis.auto_bounds.xMax);
            let yMin = useAutoBounds ? analysis.auto_bounds.yMin : (isFinite(Number(cfg.ymin)) ? Number(cfg.ymin) : analysis.auto_bounds.yMin);
            let yMax = useAutoBounds ? analysis.auto_bounds.yMax : (isFinite(Number(cfg.ymax)) ? Number(cfg.ymax) : analysis.auto_bounds.yMax);

            if (useAutoBounds) {
                const extraX = [
                    ...specPoints.map(p => p.x),
                    ...normXTicks.map(t => t.value),
                    ...dashedSegments.flatMap(s => [Number(s?.x1), Number(s?.x2)]).filter(isFinite),
                    ...extraLabels.map(l => Number(l?.x)).filter(isFinite)
                ];
                const extraY = [
                    ...specPoints.map(p => p.y),
                    ...normYTicks.map(t => t.value),
                    ...dashedSegments.flatMap(s => [Number(s?.y1), Number(s?.y2)]).filter(isFinite),
                    ...extraLabels.map(l => Number(l?.y)).filter(isFinite)
                ];
                if (extraX.length > 0) {
                    xMin = Math.max(-14, Math.min(xMin, Math.floor((Math.min(...extraX) - 1.1) * 2) / 2));
                    xMax = Math.min(14, Math.max(xMax, Math.ceil((Math.max(...extraX) + 1.1) * 2) / 2));
                }
                if (extraY.length > 0) {
                    yMin = Math.max(-16, Math.min(yMin, Math.floor((Math.min(...extraY) - 1.1) * 2) / 2));
                    yMax = Math.min(16, Math.max(yMax, Math.ceil((Math.max(...extraY) + 1.1) * 2) / 2));
                }
            }

            const inBounds = (x, y) => x > xMin + 0.12 && x < xMax - 0.12 && y > yMin + 0.12 && y < yMax - 0.12;
            const visibleExtrema = analysis.extrema.filter(e => inBounds(e.x, e.y));

            const originAnchor = this.pickSmartOriginAnchor(
                analysis.fn,
                cfg.origin_anchor,
                showAsym ? analysis.vertical : [],
                showAsym ? analysis.oblique : []
            );

            // Đường tiệm cận
            let asymTikz = '';
            if (showAsym) {
                analysis.vertical.forEach(xv => {
                    if (Math.abs(xv) > 1e-3 && xv > xMin + 0.1 && xv < xMax - 0.1) {
                        asymTikz += `\\draw[dashed] (${xv},${yMin.toFixed(1)}) -- (${xv},${yMax.toFixed(1)});\n`;
                    }
                });
                analysis.horizontal.forEach(yh => {
                    if (Math.abs(yh) > 1e-3 && yh > yMin + 0.1 && yh < yMax - 0.1) {
                        asymTikz += `\\draw[dashed] (${xMin.toFixed(1)},${yh}) -- (${xMax.toFixed(1)},${yh});\n`;
                    }
                });
                analysis.oblique.forEach(ob => {
                    const obPts = [];
                    for (let x = xMin + 0.15; x <= xMax - 0.15; x += (xMax - xMin) / 80) {
                        const y = ob.m * x + ob.n;
                        if (y >= yMin + 0.15 && y <= yMax - 0.15) obPts.push({ x, y });
                    }
                    if (obPts.length >= 2) {
                        const p1 = obPts[0], p2 = obPts[obPts.length - 1];
                        asymTikz += `\\draw[dashed] (${p1.x.toFixed(1)},${p1.y.toFixed(1)}) -- (${p2.x.toFixed(1)},${p2.y.toFixed(1)});\n`;
                    }
                });
            }

            // Hợp nhất đường gióng nét đứt, chấm điểm & nhãn điểm giữa cực trị giải tích và specPoints
            let dashedTikz = '';
            let dotsTikz = '';
            let extraNodesTikz = '';
            const usedSpecIdx = new Set();
            const activeDashedPts = [];

            const emitPointDetails = (px, py, opts) => {
                const needDashedX = typeof opts.dashed_x === 'boolean'
                    ? opts.dashed_x
                    : (typeof opts.dashed === 'boolean' ? opts.dashed : opts.fallbackDashed);
                const needDashedY = typeof opts.dashed_y === 'boolean'
                    ? opts.dashed_y
                    : (typeof opts.dashed === 'boolean' ? opts.dashed : opts.fallbackDashed);

                if (needDashedX && needDashedY && Math.abs(px) > 1e-3 && Math.abs(py) > 1e-3) {
                    dashedTikz += `\\draw[dashed] (${px},0) -- (${px},${py}) -- (0,${py});\n`;
                    activeDashedPts.push({ x: px, y: py, dx: true, dy: true });
                } else {
                    if (needDashedX && Math.abs(px) > 1e-3 && Math.abs(py) > 1e-3) {
                        dashedTikz += `\\draw[dashed] (${px},0) -- (${px},${py});\n`;
                        activeDashedPts.push({ x: px, y: py, dx: true, dy: false });
                    }
                    if (needDashedY && Math.abs(px) > 1e-3 && Math.abs(py) > 1e-3) {
                        dashedTikz += `\\draw[dashed] (0,${py}) -- (${px},${py});\n`;
                        activeDashedPts.push({ x: px, y: py, dx: false, dy: true });
                    }
                }

                const needDot = typeof opts.dot === 'boolean' ? opts.dot : opts.fallbackDot;
                if (needDot) {
                    dotsTikz += `\\fill (${px},${py}) circle (1.8pt);\n`;
                }
                if (opts.label) {
                    const cleanL = opts.label.replace(/\$/g, '');
                    extraNodesTikz += `\\node[${opts.label_anchor || 'above right'}] at (${px},${py}) {$${cleanL}$};\n`;
                }
            };

            visibleExtrema.forEach(e => {
                let matched = null;
                let matchedIdx = -1;
                let bestDist = 0.35;
                specPoints.forEach((sp, idx) => {
                    if (usedSpecIdx.has(idx)) return;
                    const d = Math.hypot(sp.x - e.x, sp.y - e.y);
                    if (d < bestDist) {
                        bestDist = d;
                        matched = sp;
                        matchedIdx = idx;
                    }
                });
                if (matchedIdx >= 0) usedSpecIdx.add(matchedIdx);
                emitPointDetails(e.x, e.y, {
                    dashed: matched ? matched.dashed : undefined,
                    dashed_x: matched ? matched.dashed_x : undefined,
                    dashed_y: matched ? matched.dashed_y : undefined,
                    fallbackDashed: showDashed,
                    dot: matched ? matched.dot : undefined,
                    fallbackDot: defaultShowDot,
                    label: matched ? matched.label : '',
                    label_anchor: matched ? matched.label_anchor : ''
                });
            });

            specPoints.forEach((sp, idx) => {
                if (usedSpecIdx.has(idx) || !inBounds(sp.x, sp.y)) return;
                const onAxis = Math.abs(sp.x) <= 1e-3 || Math.abs(sp.y) <= 1e-3;
                emitPointDetails(sp.x, sp.y, {
                    dashed: onAxis ? false : sp.dashed,
                    dashed_x: onAxis ? false : sp.dashed_x,
                    dashed_y: onAxis ? false : sp.dashed_y,
                    fallbackDashed: false,
                    dot: sp.dot,
                    fallbackDot: false,
                    label: sp.label,
                    label_anchor: sp.label_anchor
                });
            });

            dashedSegments.forEach(seg => {
                const x1 = Number(seg?.x1), y1 = Number(seg?.y1), x2 = Number(seg?.x2), y2 = Number(seg?.y2);
                if (!isFinite(x1) || !isFinite(y1) || !isFinite(x2) || !isFinite(y2)) return;
                const lbl = seg.label ? ` node[${seg.anchor || 'midway'}] {$${String(seg.label).replace(/\$/g, '')}$}` : '';
                dashedTikz += `\\draw[dashed] (${x1},${y1}) -- (${x2},${y2})${lbl};\n`;
            });

            extraLabels.forEach(item => {
                const lx = Number(item?.x), ly = Number(item?.y);
                const text = String(item?.text || '').trim().replace(/\$/g, '');
                if (!isFinite(lx) || !isFinite(ly) || !text) return;
                extraNodesTikz += `\\node[${item.anchor || 'above right'}] at (${lx},${ly}) {$${text}$};\n`;
            });

            // Vạch chia trục: ưu tiên x_ticks/y_ticks + x_label/y_label từ ảnh gốc, né đường gióng
            const xTickMap = new Map();
            const yTickMap = new Map();
            const upsertTick = (map, val, label, anchor) => {
                if (!isFinite(val) || Math.abs(val) <= 1e-4) return;
                const key = Number(val).toFixed(2);
                const prev = map.get(key);
                map.set(key, {
                    value: Number(Number(val).toFixed(3)),
                    label: label || (prev ? prev.label : String(Number(Number(val).toFixed(3)))),
                    anchor: anchor || (prev ? prev.anchor : '')
                });
            };

            if (normXTicks.length > 0) {
                normXTicks.forEach(t => upsertTick(xTickMap, t.value, t.label, t.anchor));
            } else {
                const candX = [
                    ...visibleExtrema.map(e => e.x),
                    ...(showAsym ? analysis.vertical : []),
                    ...activeDashedPts.filter(p => p.dx).map(p => p.x)
                ].filter(v => Math.abs(v) > 1e-3 && v > xMin + 0.25 && v < xMax - 0.25);
                candX.forEach(vx => upsertTick(xTickMap, vx, '', ''));
            }
            specPoints.forEach(sp => {
                if (sp.x_label && Math.abs(sp.x) > 1e-3 && sp.x > xMin + 0.15 && sp.x < xMax - 0.15) {
                    upsertTick(xTickMap, sp.x, sp.x_label, '');
                }
            });

            if (normYTicks.length > 0) {
                normYTicks.forEach(t => upsertTick(yTickMap, t.value, t.label, t.anchor));
            } else {
                const candY = [
                    ...visibleExtrema.map(e => e.y),
                    ...(showAsym ? analysis.horizontal : []),
                    ...activeDashedPts.filter(p => p.dy).map(p => p.y)
                ].filter(v => Math.abs(v) > 1e-3 && v > yMin + 0.25 && v < yMax - 0.25);
                candY.forEach(vy => upsertTick(yTickMap, vy, '', ''));
            }
            specPoints.forEach(sp => {
                if (sp.y_label && Math.abs(sp.y) > 1e-3 && sp.y > yMin + 0.15 && sp.y < yMax - 0.15) {
                    upsertTick(yTickMap, sp.y, sp.y_label, '');
                }
            });

            const xTicksList = [...xTickMap.values()].sort((a, b) => a.value - b.value);
            const yTicksList = [...yTickMap.values()].sort((a, b) => a.value - b.value);

            let ticksTikz = '';
            xTicksList.forEach(tk => {
                const vx = tk.value;
                if (vx <= xMin + 0.1 || vx >= xMax - 0.1) return;
                const hasDown = activeDashedPts.some(p => p.dx && Math.abs(p.x - vx) < 0.08 && p.y < -0.05) ||
                                dashedSegments.some(s => Math.abs(Number(s?.x1) - vx) < 0.08 && Math.abs(Number(s?.x2) - vx) < 0.08 && Math.min(Number(s?.y1), Number(s?.y2)) < -0.05);
                const anchor = tk.anchor || (hasDown ? 'above' : 'below');
                const cleanLbl = String(tk.label || vx).replace(/\$/g, '');
                ticksTikz += `\\draw (${vx},0.1) -- (${vx},-0.1) node[${anchor}] {$${cleanLbl}$};\n`;
            });
            yTicksList.forEach(tk => {
                const vy = tk.value;
                if (vy <= yMin + 0.1 || vy >= yMax - 0.1) return;
                const hasLeft = activeDashedPts.some(p => p.dy && Math.abs(p.y - vy) < 0.08 && p.x < -0.05) ||
                                dashedSegments.some(s => Math.abs(Number(s?.y1) - vy) < 0.08 && Math.abs(Number(s?.y2) - vy) < 0.08 && Math.min(Number(s?.x1), Number(s?.x2)) < -0.05);
                const anchor = tk.anchor || (hasLeft ? 'right' : 'left');
                const cleanLbl = String(tk.label || vy).replace(/\$/g, '');
                ticksTikz += `\\draw (0.1,${vy}) -- (-0.1,${vy}) node[${anchor}] {$${cleanLbl}$};\n`;
            });

            // Tách khoảng vẽ hàm số qua từng tiệm cận đứng và vùng xác định (vd: ln(x))
            const cuts = [xMin + 0.12, ...analysis.vertical.filter(v => v > xMin + 0.15 && v < xMax - 0.15), xMax - 0.12];
            let tikzPlot = '';
            const rawLabel = (cfg.curve_label || '').trim().replace(/\$/g, '');

            for (let i = 0; i < cuts.length - 1; i++) {
                let a = i === 0 ? cuts[i] : cuts[i] + 0.05;
                let b = i === cuts.length - 2 ? cuts[i + 1] : cuts[i + 1] - 0.05;
                if (b - a < 0.08) continue;

                // Thu hẹp miền nếu hàm không xác định (như sqrt, ln)
                let validMin = null, validMax = null;
                const N = 80;
                for (let k = 0; k <= N; k++) {
                    const xk = a + (b - a) * (k / N);
                    const yk = analysis.fn(xk);
                    if (typeof yk === 'number' && isFinite(yk)) {
                        if (validMin === null) validMin = xk;
                        validMax = xk;
                    }
                }
                if (validMin !== null && validMax !== null && validMax - validMin >= 0.05) {
                    const isLast = (i === cuts.length - 2);
                    const lblTail = (isLast && rawLabel) ? ` node[right] {$${rawLabel}$}` : '';
                    tikzPlot += `\\draw[line width=1.1pt,smooth,domain=${validMin.toFixed(2)}:${validMax.toFixed(2)},samples=120] plot (\\x, {${analysis.tikz_expr}})${lblTail};\n`;
                }
            }

            const tikzCode = `\\begin{tikzpicture}[scale=0.85,>=stealth]
\\draw[->] (${xMin.toFixed(1)},0) -- (${xMax.toFixed(1)},0) node[below] {$x$};
\\draw[->] (0,${yMin.toFixed(1)}) -- (0,${yMax.toFixed(1)}) node[right] {$y$};
\\node[${originAnchor}] at (0,0) {$O$};
${ticksTikz}${asymTikz}${dashedTikz}${tikzPlot}${dotsTikz}${extraNodesTikz}\\end{tikzpicture}`;

            const svgCode = this.renderFunctionGraph(tikzCode);
            return {
                valid: true,
                tikz_code: tikzCode,
                svg_code: svgCode,
                analysis,
                bounds: { xMin, xMax, yMin, yMax },
                transform: this.getGraphCoordinateTransform(xMin, xMax, yMin, yMax)
            };
        },

        /**
         * Chế độ 2: Vẽ Đường Cong Minh Họa Không Có Phương Trình (Hermite Cubic Bézier chuẩn SGK)
         * Ép tiếp tuyến nằm ngang y'=0 tại mọi điểm cực trị để uốn đỉnh phẳng tròn trịa, không vọt lố
         */
        renderSplineGraph(cfg) {
            const rawPts = Array.isArray(cfg.points) ? cfg.points : [];
            const defaultShowDot = (typeof cfg.show_dots === 'boolean') ? cfg.show_dots : true;
            const normXTicks = this.normalizeTickList(cfg.x_ticks);
            const normYTicks = this.normalizeTickList(cfg.y_ticks);
            const dashedSegments = Array.isArray(cfg.dashed_segments) ? cfg.dashed_segments : [];
            const extraLabels = Array.isArray(cfg.extra_labels) ? cfg.extra_labels : [];

            const sortedPts = rawPts
                .filter(p => p && isFinite(Number(p.x)) && isFinite(Number(p.y)))
                .map(p => ({
                    x: Number(Number(p.x).toFixed(2)),
                    y: Number(Number(p.y).toFixed(2)),
                    role: p.role || 'extrema',
                    dashed: p.dashed !== false,
                    dashed_x: typeof p.dashed_x === 'boolean' ? p.dashed_x : undefined,
                    dashed_y: typeof p.dashed_y === 'boolean' ? p.dashed_y : undefined,
                    dot: typeof p.dot === 'boolean' ? p.dot : undefined,
                    label: (p.label || '').trim(),
                    label_anchor: (p.label_anchor || '').trim(),
                    x_label: (p.x_label || '').trim(),
                    y_label: (p.y_label || '').trim()
                }))
                .sort((a, b) => a.x - b.x);

            // Đảm bảo hoành độ tăng ngặt để luôn là đồ thị hàm số y = f(x)
            for (let i = 1; i < sortedPts.length; i++) {
                if (sortedPts[i].x <= sortedPts[i - 1].x + 0.12) {
                    sortedPts[i].x = Number((sortedPts[i - 1].x + 0.15).toFixed(2));
                }
            }

            const leftTail = cfg.left_tail || 'down';   // 'down' | 'up' | 'none'
            const rightTail = cfg.right_tail || 'up';   // 'up' | 'down' | 'none'
            const useAutoBounds = cfg.auto_bounds !== false;

            const xs = [0, ...sortedPts.map(p => p.x), ...normXTicks.map(t => t.value)];
            const ys = [0, ...sortedPts.map(p => p.y), ...normYTicks.map(t => t.value)];
            const padXLeft = leftTail === 'none' ? 1.2 : 1.8;
            const padXRight = rightTail === 'none' ? 1.3 : 1.9;
            const padYBottom = (leftTail === 'down' || rightTail === 'down') ? 2.0 : 1.4;
            const padYTop = (leftTail === 'up' || rightTail === 'up') ? 2.0 : 1.4;

            const autoXMin = Math.min(-2.0, Math.floor((Math.min(...xs) - padXLeft) * 2) / 2);
            const autoXMax = Math.max(2.5, Math.ceil((Math.max(...xs) + padXRight) * 2) / 2);
            const autoYMin = Math.min(-2.0, Math.floor((Math.min(...ys) - padYBottom) * 2) / 2);
            const autoYMax = Math.max(2.5, Math.ceil((Math.max(...ys) + padYTop) * 2) / 2);

            const xMin = useAutoBounds ? autoXMin : (isFinite(Number(cfg.xmin)) ? Number(cfg.xmin) : autoXMin);
            const xMax = useAutoBounds ? autoXMax : (isFinite(Number(cfg.xmax)) ? Number(cfg.xmax) : autoXMax);
            const yMin = useAutoBounds ? autoYMin : (isFinite(Number(cfg.ymin)) ? Number(cfg.ymin) : autoYMin);
            const yMax = useAutoBounds ? autoYMax : (isFinite(Number(cfg.ymax)) ? Number(cfg.ymax) : autoYMax);

            const originAnchor = this.pickSmartOriginAnchor(sortedPts, cfg.origin_anchor);

            // Tính đạo hàm tiếp tuyến Hermite tại các điểm mốc
            const m = sortedPts.length;
            let tikzCurve = '';

            if (m >= 2) {
                const deltas = [];
                const hs = [];
                for (let i = 0; i < m - 1; i++) {
                    const h = sortedPts[i + 1].x - sortedPts[i].x;
                    hs.push(h);
                    deltas.push((sortedPts[i + 1].y - sortedPts[i].y) / h);
                }

                const slopes = new Array(m).fill(0);
                slopes[0] = sortedPts[0].role === 'extrema' ? 0 : deltas[0];
                slopes[m - 1] = sortedPts[m - 1].role === 'extrema' ? 0 : deltas[m - 2];

                for (let i = 1; i < m - 1; i++) {
                    if (sortedPts[i].role === 'extrema' || deltas[i - 1] * deltas[i] <= 0) {
                        slopes[i] = 0;
                    } else {
                        const w1 = 2 * hs[i] + hs[i - 1];
                        const w2 = hs[i] + 2 * hs[i - 1];
                        slopes[i] = (w1 + w2) / (w1 / deltas[i - 1] + w2 / deltas[i]);
                    }
                }

                // Ghép thêm nhánh đuôi trái / phải kéo ra vô cực (nếu chọn)
                const chainPts = sortedPts.map((p, idx) => ({ x: p.x, y: p.y, s: slopes[idx] }));
                if (leftTail === 'down' || leftTail === 'up') {
                    const p0 = chainPts[0];
                    const yTarget = leftTail === 'down' ? Math.min(yMin + 0.25, p0.y - 1.6) : Math.max(yMax - 0.25, p0.y + 1.6);
                    const dx = Math.max(0.75, Math.min(1.4, Math.abs(p0.y - yTarget) * 0.35));
                    const xTarget = Math.max(xMin + 0.2, p0.x - dx);
                    if (p0.x - xTarget > 0.15) {
                        const sec = (p0.y - yTarget) / (p0.x - xTarget);
                        chainPts.unshift({ x: xTarget, y: yTarget, s: 1.85 * sec });
                    }
                }
                if (rightTail === 'up' || rightTail === 'down') {
                    const pn = chainPts[chainPts.length - 1];
                    const yTarget = rightTail === 'up' ? Math.max(yMax - 0.25, pn.y + 1.6) : Math.min(yMin + 0.25, pn.y - 1.6);
                    const dx = Math.max(0.75, Math.min(1.4, Math.abs(yTarget - pn.y) * 0.35));
                    const xTarget = Math.min(xMax - 0.2, pn.x + dx);
                    if (xTarget - pn.x > 0.15) {
                        const sec = (yTarget - pn.y) / (xTarget - pn.x);
                        chainPts.push({ x: xTarget, y: yTarget, s: 1.85 * sec });
                    }
                }

                // Chuyển từng đoạn Hermite sang Cubic Bézier chuẩn xác
                let bezierStr = `(${chainPts[0].x.toFixed(2)},${chainPts[0].y.toFixed(2)})`;
                for (let i = 0; i < chainPts.length - 1; i++) {
                    const A = chainPts[i], B = chainPts[i + 1];
                    const h = B.x - A.x;
                    const c1x = A.x + h / 3;
                    const c1y = A.y + (h * A.s) / 3;
                    const c2x = B.x - h / 3;
                    const c2y = B.y - (h * B.s) / 3;
                    bezierStr += ` .. controls (${c1x.toFixed(2)},${c1y.toFixed(2)}) and (${c2x.toFixed(2)},${c2y.toFixed(2)}) .. (${B.x.toFixed(2)},${B.y.toFixed(2)})`;
                }

                const rawCurveLbl = (cfg.curve_label || '').trim().replace(/\$/g, '');
                const lblTail = rawCurveLbl ? ` node[right] {$${rawCurveLbl}$}` : '';
                tikzCurve = `\\draw[line width=1.1pt] ${bezierStr}${lblTail};\n`;
            }

            // Đường gióng nét đứt, chấm điểm & nhãn vạch chia trục
            let dashedTikz = '';
            let dotsTikz = '';
            let extraNodesTikz = '';
            let ticksTikz = '';
            const usedXTick = new Set();
            const usedYTick = new Set();
            const activeDashedPts = [];

            sortedPts.forEach((p, idx) => {
                const isEnd = (idx === 0 && leftTail === 'none') || (idx === m - 1 && rightTail === 'none') || p.role === 'endpoint';
                const needDx = typeof p.dashed_x === 'boolean' ? p.dashed_x : p.dashed;
                const needDy = typeof p.dashed_y === 'boolean' ? p.dashed_y : p.dashed;

                if (needDx && needDy && Math.abs(p.x) > 1e-3 && Math.abs(p.y) > 1e-3) {
                    dashedTikz += `\\draw[dashed] (${p.x},0) -- (${p.x},${p.y}) -- (0,${p.y});\n`;
                    activeDashedPts.push({ x: p.x, y: p.y, dx: true, dy: true });
                } else {
                    if (needDx && Math.abs(p.x) > 1e-3 && Math.abs(p.y) > 1e-3) {
                        dashedTikz += `\\draw[dashed] (${p.x},0) -- (${p.x},${p.y});\n`;
                        activeDashedPts.push({ x: p.x, y: p.y, dx: true, dy: false });
                    }
                    if (needDy && Math.abs(p.x) > 1e-3 && Math.abs(p.y) > 1e-3) {
                        dashedTikz += `\\draw[dashed] (0,${p.y}) -- (${p.x},${p.y});\n`;
                        activeDashedPts.push({ x: p.x, y: p.y, dx: false, dy: true });
                    }
                }

                const shouldDot = (typeof p.dot === 'boolean')
                    ? p.dot
                    : (defaultShowDot && (p.role === 'extrema' || isEnd || p.dashed));
                if (shouldDot) {
                    dotsTikz += `\\fill (${p.x},${p.y}) circle (1.8pt);\n`;
                }
                if (p.label) {
                    extraNodesTikz += `\\node[${p.label_anchor || 'above right'}] at (${p.x},${p.y}) {$${p.label.replace(/\$/g, '')}$};\n`;
                }

                // Tự động ghi vạch số hoặc nhãn chữ (a, b) cho điểm mốc có gióng hoặc nằm trên trục
                const explicitXTick = normXTicks.find(t => Math.abs(t.value - p.x) < 0.08);
                if ((needDx || p.x_label || Math.abs(p.y) < 1e-3) && Math.abs(p.x) > 1e-3) {
                    const keyX = p.x.toFixed(2);
                    if (!usedXTick.has(keyX)) {
                        usedXTick.add(keyX);
                        const lblX = p.x_label || (explicitXTick ? explicitXTick.label : String(p.x));
                        const posX = (explicitXTick && explicitXTick.anchor) || ((needDx && p.y < -0.05) ? 'above' : 'below');
                        ticksTikz += `\\draw (${p.x},0.1) -- (${p.x},-0.1) node[${posX}] {$${lblX.replace(/\$/g, '')}$};\n`;
                    }
                }
                const explicitYTick = normYTicks.find(t => Math.abs(t.value - p.y) < 0.08);
                if ((needDy || p.y_label || Math.abs(p.x) < 1e-3) && Math.abs(p.y) > 1e-3) {
                    const keyY = p.y.toFixed(2);
                    if (!usedYTick.has(keyY)) {
                        usedYTick.add(keyY);
                        const lblY = p.y_label || (explicitYTick ? explicitYTick.label : String(p.y));
                        const posY = (explicitYTick && explicitYTick.anchor) || ((needDy && p.x < -0.05) ? 'right' : 'left');
                        ticksTikz += `\\draw (0.1,${p.y}) -- (-0.1,${p.y}) node[${posY}] {$${lblY.replace(/\$/g, '')}$};\n`;
                    }
                }
            });

            normXTicks.forEach(tk => {
                const keyX = tk.value.toFixed(2);
                if (!usedXTick.has(keyX) && tk.value > xMin + 0.1 && tk.value < xMax - 0.1) {
                    usedXTick.add(keyX);
                    const hasDown = activeDashedPts.some(p => p.dx && Math.abs(p.x - tk.value) < 0.08 && p.y < -0.05);
                    const anchor = tk.anchor || (hasDown ? 'above' : 'below');
                    ticksTikz += `\\draw (${tk.value},0.1) -- (${tk.value},-0.1) node[${anchor}] {$${tk.label.replace(/\$/g, '')}$};\n`;
                }
            });
            normYTicks.forEach(tk => {
                const keyY = tk.value.toFixed(2);
                if (!usedYTick.has(keyY) && tk.value > yMin + 0.1 && tk.value < yMax - 0.1) {
                    usedYTick.add(keyY);
                    const hasLeft = activeDashedPts.some(p => p.dy && Math.abs(p.y - tk.value) < 0.08 && p.x < -0.05);
                    const anchor = tk.anchor || (hasLeft ? 'right' : 'left');
                    ticksTikz += `\\draw (0.1,${tk.value}) -- (-0.1,${tk.value}) node[${anchor}] {$${tk.label.replace(/\$/g, '')}$};\n`;
                }
            });

            dashedSegments.forEach(seg => {
                const x1 = Number(seg?.x1), y1 = Number(seg?.y1), x2 = Number(seg?.x2), y2 = Number(seg?.y2);
                if (!isFinite(x1) || !isFinite(y1) || !isFinite(x2) || !isFinite(y2)) return;
                const lbl = seg.label ? ` node[${seg.anchor || 'midway'}] {$${String(seg.label).replace(/\$/g, '')}$}` : '';
                dashedTikz += `\\draw[dashed] (${x1},${y1}) -- (${x2},${y2})${lbl};\n`;
            });
            extraLabels.forEach(item => {
                const lx = Number(item?.x), ly = Number(item?.y);
                const text = String(item?.text || '').trim().replace(/\$/g, '');
                if (!isFinite(lx) || !isFinite(ly) || !text) return;
                extraNodesTikz += `\\node[${item.anchor || 'above right'}] at (${lx},${ly}) {$${text}$};\n`;
            });

            const tikzCode = `\\begin{tikzpicture}[scale=0.85,>=stealth]
\\draw[->] (${xMin.toFixed(1)},0) -- (${xMax.toFixed(1)},0) node[below] {$x$};
\\draw[->] (0,${yMin.toFixed(1)}) -- (0,${yMax.toFixed(1)}) node[right] {$y$};
\\node[${originAnchor}] at (0,0) {$O$};
${ticksTikz}${dashedTikz}${tikzCurve}${dotsTikz}${extraNodesTikz}\\end{tikzpicture}`;

            const svgCode = this.renderFunctionGraph(tikzCode);
            return {
                valid: true,
                tikz_code: tikzCode,
                svg_code: svgCode,
                points: sortedPts,
                bounds: { xMin, xMax, yMin, yMax },
                transform: this.getGraphCoordinateTransform(xMin, xMax, yMin, yMax)
            };
        },

        /**
         * Bộ điều phối tổng quát từ graph_spec (AI Vision hoặc Studio Form):
         * - Nếu khớp hàm chuẩn -> giải ra công thức sạch & dùng Chế độ 1 (renderFormulaGraph)
         * - Nếu là đường cong minh họa tự do -> dùng Chế độ 2 (renderSplineGraph Hermite Bézier)
         */
        renderGraphFromSpec(spec) {
            if (!spec || typeof spec !== 'object') return { svg_code: '', tikz_code: '' };

            const detailExtras = {
                key_points: spec.key_points,
                pass_points: spec.pass_points,
                dashed_segments: spec.dashed_segments,
                extra_labels: spec.extra_labels,
                origin_anchor: spec.origin_anchor,
                show_dots: spec.show_dots === true,
                x_ticks: spec.x_ticks,
                y_ticks: spec.y_ticks,
                curve_label: spec.curve_label || ''
            };

            // 1. Nếu đã ở định dạng Chế độ 1 tường minh (có spec.formula)
            if (spec.graph_mode === 'formula' && spec.formula) {
                const res = this.renderFormulaGraph({ ...spec, ...detailExtras });
                if (res && res.valid) return { svg_code: res.svg_code, tikz_code: res.tikz_code };
            }

            // 2. Nếu đã ở định dạng Chế độ 2 tường minh (Đường cong minh họa qua điểm mốc)
            if (spec.graph_mode === 'spline' || (spec.curve_type || '').toLowerCase() === 'generic_spline') {
                const rawPts = Array.isArray(spec.spline_points) && spec.spline_points.length >= 2
                    ? spec.spline_points
                    : (Array.isArray(spec.points) && spec.points.length >= 2 ? spec.points : this.normalizeSpecKeyPoints(spec).concat(spec.pass_points || []));
                const dedup = [];
                rawPts.forEach(p => {
                    if (!p || !isFinite(Number(p.x)) || !isFinite(Number(p.y))) return;
                    const nx = Number(p.x), ny = Number(p.y);
                    if (!dedup.some(q => Math.abs(q.x - nx) < 0.12)) {
                        dedup.push({
                            x: nx,
                            y: ny,
                            role: p.role === 'intercept' ? 'pass' : (p.role || 'extrema'),
                            dashed: typeof p.dashed === 'boolean' ? p.dashed : (Math.abs(nx) > 1e-3 && Math.abs(ny) > 1e-3),
                            dashed_x: typeof p.dashed_x === 'boolean' ? p.dashed_x : undefined,
                            dashed_y: typeof p.dashed_y === 'boolean' ? p.dashed_y : undefined,
                            dot: typeof p.dot === 'boolean' ? p.dot : undefined,
                            label: (p.label || '').trim(),
                            label_anchor: (p.label_anchor || '').trim(),
                            x_label: p.x_label || '',
                            y_label: p.y_label || ''
                        });
                    }
                });
                spec.graph_mode = 'spline';
                spec.points = dedup;
                const res = this.renderSplineGraph({
                    ...spec,
                    ...detailExtras,
                    points: dedup,
                    left_tail: spec.left_tail || 'down',
                    right_tail: spec.right_tail || 'up'
                });
                return { svg_code: res.svg_code, tikz_code: res.tikz_code };
            }

            // 3. Từ AI Vision cho hàm chuẩn -> giải ra phương trình sạch rồi chuyển sang Chế độ 1
            const solved = this.solveGraphFunction(spec);
            if (solved && solved.cleanFormula) {
                spec.graph_mode = 'formula';
                spec.formula = solved.cleanFormula;
                const res = this.renderFormulaGraph({
                    ...detailExtras,
                    formula: solved.cleanFormula,
                    show_asymptotes: spec.show_asymptotes !== false,
                    show_extrema_dashed: spec.show_extrema_dashed !== false,
                    auto_bounds: spec.lock_bounds ? false : true,
                    xmin: Array.isArray(spec.x_range) ? spec.x_range[0] : spec.xmin,
                    xmax: Array.isArray(spec.x_range) ? spec.x_range[1] : spec.xmax,
                    ymin: Array.isArray(spec.y_range) ? spec.y_range[0] : spec.ymin,
                    ymax: Array.isArray(spec.y_range) ? spec.y_range[1] : spec.ymax
                });
                if (res && res.valid) return { svg_code: res.svg_code, tikz_code: res.tikz_code };
            }

            // 4. Dự phòng nếu AI báo hàm nhưng thiếu điểm giải -> chuyển mượt sang Chế độ 2 Hermite Spline
            const fallbackPts = this.normalizeSpecKeyPoints(spec).concat(spec.pass_points || []);
            spec.graph_mode = 'spline';
            spec.points = fallbackPts;
            const res = this.renderSplineGraph({
                ...detailExtras,
                points: fallbackPts,
                left_tail: spec.left_tail || 'down',
                right_tail: spec.right_tail || 'up'
            });
            return { svg_code: res.svg_code, tikz_code: res.tikz_code };
        }
    };

    // Đăng ký toàn cục & CSS hiển thị chung cho khối .ts-media
    if (typeof document !== 'undefined' && !document.getElementById('tsMediaGlobalStyles')) {
        const st = document.createElement('style');
        st.id = 'tsMediaGlobalStyles';
        st.textContent = `
            figure.ts-media { display: block; max-width: 100%; border-radius: 10px; box-sizing: border-box; }
            figure.ts-media .ts-media-inner { display: block; width: 100%; }
            figure.ts-media .ts-media-inner svg,
            figure.ts-media .ts-media-inner img { width: 100%; max-width: 100%; height: auto !important; display: block; border-radius: 8px; }
            figure.ts-media .ts-media-caption { font-size: 0.8rem; color: #64748B; text-align: center; margin-top: 4px; font-style: italic; }
        `;
        document.head.appendChild(st);
    }

    global.TikZRenderer = TikZRenderer;

})(typeof window !== 'undefined' ? window : this);
