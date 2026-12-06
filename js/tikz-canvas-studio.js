/**
 * TOÁN SMART - UNIFIED LIVE TIKZ OXY CANVAS STUDIO (js/tikz-canvas-studio.js)
 *
 * Cung cấp studio vẽ và chỉnh sửa đồng bộ 2 chiều (TikZ Code <-> Canvas Oxy tương tác):
 * 1. Bộ phân tích TikZ AST & Phát hiện xung đột (Khóa Đỏ khi lỗi cú pháp, Cảnh báo Vàng + Bảo toàn lệnh lạ).
 * 2. Kéo-thả liên kết kiểu GeoGebra (kéo đỉnh kéo theo cạnh/góc vuông/nhãn, kéo thân hình, tay nắm bán kính r/rx/ry, kéo nhãn đổi anchor).
 * 3. Hệ trục Oxy & Lưới trợ giúp tách biệt hoàn toàn với Trục Oxy thật xuất cho học sinh; hỗ trợ Zoom/Pan, Snap 0.5/0.25/0.1, Undo/Redo.
 * 4. Tích hợp 3 Khối Thông Minh: Đồ thị y=f(x), Đường cong Spline qua điểm mốc, Bảng biến thiên (kèm Phân rã nét tự do).
 */

(function (global) {
    'use strict';

    const DEFAULT_VIEWPORT = { centerX: 2.0, centerY: 1.5, pxPerUnit: 56 };
    const SNAP_TOLERANCE_PX = 11;
    const POINT_MATCH_TOL = 0.025;

    function fmtNum(n) {
        if (!isFinite(n)) return '0';
        const rounded = Math.round(n * 1000) / 1000;
        const val = Math.abs(rounded) < 1e-6 ? 0 : rounded;
        return Number(val.toFixed(3)).toString();
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function makeId(prefix = 'obj') {
        return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
    }

    function colorToTikzOpt(hex) {
        switch ((hex || '').toUpperCase()) {
            case '#DC2626': return 'red';
            case '#2563EB': return 'blue';
            case '#059669': return 'green';
            case '#D97706': return 'orange';
            case '#7C3AED': return 'purple';
            case '#64748B': return 'gray';
            default: return '';
        }
    }

    function parseColorHex(opts, fallback = '#0F172A') {
        if (!opts) return fallback;
        if (/\bred\b/i.test(opts)) return '#DC2626';
        if (/\bblue\b/i.test(opts)) return '#2563EB';
        if (/\b(green|teal|emerald)\b/i.test(opts)) return '#059669';
        if (/\b(orange|amber)\b/i.test(opts)) return '#D97706';
        if (/\b(purple|violet)\b/i.test(opts)) return '#7C3AED';
        if (/\b(gray|slate)\b/i.test(opts)) return '#64748B';
        return fallback;
    }

    function parseStrokeWidth(opts, defW = 1.5) {
        if (!opts) return defW;
        const lwM = opts.match(/line\s*width\s*=\s*([0-9.]+)\s*(pt|mm|cm)?/i);
        if (lwM) {
            const v = parseFloat(lwM[1]);
            const u = (lwM[2] || 'pt').toLowerCase();
            if (!isNaN(v)) return Math.max(0.8, Math.min(5, Number((v * (u === 'mm' ? 2.8 : (u === 'cm' ? 28 : 1.45))).toFixed(2))));
        }
        if (/very\s+thick/i.test(opts)) return 2.6;
        if (/\bthick\b/i.test(opts)) return 2.1;
        if (/\bthin\b/i.test(opts)) return 1.0;
        return defW;
    }

    function strokeWidthToTikzOpt(sw, defaultSw = 1.5) {
        if (!sw || Math.abs(sw - defaultSw) < 0.12) return '';
        if (sw >= 2.4) return 'very thick';
        if (sw >= 1.9) return 'thick';
        if (sw <= 1.1) return 'thin';
        return `line width=${(sw / 1.45).toFixed(1)}pt`;
    }

    function extractAnchorFromOpts(opts) {
        if (!opts) return '';
        const list = ['above left', 'above right', 'below left', 'below right', 'above', 'below', 'left', 'right', 'north west', 'north east', 'south west', 'south east', 'north', 'south', 'east', 'west'];
        const low = opts.toLowerCase();
        for (const a of list) {
            if (low.includes(a)) return a;
        }
        return '';
    }

    const COLOR_PALETTE = [
        { hex: '#0F172A', label: 'Đen' },
        { hex: '#2563EB', label: 'Xanh dương' },
        { hex: '#DC2626', label: 'Đỏ' },
        { hex: '#059669', label: 'Xanh lá' },
        { hex: '#D97706', label: 'Cam' },
        { hex: '#7C3AED', label: 'Tím' }
    ];

    const ANCHOR_DIRS = [
        { id: 'above left', icon: '↖' },
        { id: 'above', icon: '↑' },
        { id: 'above right', icon: '↗' },
        { id: 'left', icon: '←' },
        { id: '', icon: '•' },
        { id: 'right', icon: '→' },
        { id: 'below left', icon: '↙' },
        { id: 'below', icon: '↓' },
        { id: 'below right', icon: '↘' }
    ];

    const TikZCanvasStudio = {
        scene: null,
        syncState: 'synced', // 'synced' | 'warning_preserved' | 'error_locked'
        lastGoodTikz: '',
        syntaxErrors: [],
        preservedWarnings: [],
        activeTool: 'select', // 'select' | 'point' | 'segment' | 'arrow' | 'polygon' | 'circle' | 'ellipse' | 'text'
        drawDefaults: { dashed: false, dotted: false, color: '#0F172A', strokeWidth: 1.5 },
        selectedId: null,
        snapStep: 0.5, // 0.5 | 0
        showEditorGrid: true,
        showCodePane: true,
        studentPreviewMode: false,
        viewport: { ...DEFAULT_VIEWPORT },
        history: [],
        historyIndex: -1,
        rightTab: 'code',
        splitCodeMode: false,
        activeSmartBlock: 'formula',
        activeKindHint: 'geometry',
        activeGraphSpec: null,

        setDrawDefault(prop, val) {
            this.drawDefaults[prop] = val;
            this.renderInspector();
        },

        setDrawDefaultDash(mode) {
            this.drawDefaults.dashed = mode === 'dashed';
            this.drawDefaults.dotted = mode === 'dotted';
            this.renderInspector();
        },

        // Trạng thái tương tác con trỏ
        hoverMathPt: null,
        snappedVertex: null,
        drawingState: null, // dùng cho segment/arrow/polygon/circle/ellipse đang vẽ dở
        isDragging: false,
        _isSyncingFromCanvas: false,
        _listenersBound: false,
        _resizeObserver: null,

        /* ======================================================================
           1. KIỂM TRA CÚ PHÁP & PHÂN TÍCH AST 2 CHIỀU (TIKZ <-> SCENE)
           ====================================================================== */

        validateTikzSyntax(rawCode) {
            const errors = [];
            const code = String(rawCode || '');
            if (!code.trim()) return errors;

            const hasBegin = /\\begin\{tikzpicture\}/i.test(code);
            const hasEnd = /\\end\{tikzpicture\}/i.test(code);
            if (hasBegin && !hasEnd) {
                errors.push({ line: code.split('\n').length, message: 'Thiếu thẻ đóng \\end{tikzpicture}.' });
            } else if (!hasBegin && hasEnd) {
                errors.push({ line: 1, message: 'Thiếu thẻ mở \\begin{tikzpicture}.' });
            }

            // Kiểm tra cân bằng ngoặc {}, (), [] theo từng dòng
            const lines = code.split('\n');
            let braceDepth = 0, parenDepth = 0, bracketDepth = 0;
            let lastOpenBraceLine = 1, lastOpenParenLine = 1;

            // Kiểm tra lệnh vẽ thiếu dấu ;
            let openStmtCmd = null;
            let openStmtLine = 0;
            const stmtStarterRe = /^\\(draw|filldraw|fill|node|coordinate|path|clip)\b/;

            for (let li = 0; li < lines.length; li++) {
                const rawLn = lines[li];
                const commentIdx = rawLn.indexOf('%');
                const ln = commentIdx >= 0 ? rawLn.slice(0, commentIdx) : rawLn;
                const trimmed = ln.trim();
                if (!trimmed) continue;

                // Kiểm tra dấu ngoặc (tránh nhầm \{ \} hay \$ trong chuỗi)
                for (let ci = 0; ci < ln.length; ci++) {
                    const ch = ln[ci];
                    if (ch === '\\' && ci + 1 < ln.length) {
                        ci++;
                        continue;
                    }
                    if (ch === '{') {
                        if (braceDepth === 0) lastOpenBraceLine = li + 1;
                        braceDepth++;
                    } else if (ch === '}') {
                        braceDepth--;
                        if (braceDepth < 0) {
                            errors.push({ line: li + 1, message: `Dư dấu đóng ngoặc nhọn '}' tại dòng ${li + 1}.` });
                            braceDepth = 0;
                        }
                    } else if (ch === '(') {
                        if (parenDepth === 0) lastOpenParenLine = li + 1;
                        parenDepth++;
                    } else if (ch === ')') {
                        parenDepth--;
                        if (parenDepth < 0) {
                            errors.push({ line: li + 1, message: `Dư dấu đóng ngoặc đơn ')' tại dòng ${li + 1}.` });
                            parenDepth = 0;
                        }
                    } else if (ch === '[') {
                        bracketDepth++;
                    } else if (ch === ']') {
                        bracketDepth--;
                        if (bracketDepth < 0) {
                            errors.push({ line: li + 1, message: `Dư dấu đóng ngoặc vuông ']' tại dòng ${li + 1}.` });
                            bracketDepth = 0;
                        }
                    }
                }

                // Kiểm tra thiếu dấu ; kết thúc câu lệnh
                if (braceDepth === 0 && parenDepth === 0) {
                    if (openStmtCmd && (stmtStarterRe.test(trimmed) || /\\end\{tikzpicture\}/i.test(trimmed) || /^\\tkz(Tab|Mark|Def|Label|Draw)/i.test(trimmed))) {
                        errors.push({
                            line: openStmtLine,
                            message: `Lệnh \\${openStmtCmd} ở dòng ${openStmtLine} có thể đang thiếu dấu chấm phẩy ';' kết thúc.`
                        });
                        openStmtCmd = null;
                    }
                    const starterM = trimmed.match(stmtStarterRe);
                    if (starterM) {
                        openStmtCmd = starterM[1];
                        openStmtLine = li + 1;
                    }
                    if (trimmed.includes(';')) {
                        openStmtCmd = null;
                    }
                }
            }

            if (openStmtCmd) {
                errors.push({
                    line: openStmtLine,
                    message: `Lệnh \\${openStmtCmd} ở dòng ${openStmtLine} thiếu dấu chấm phẩy ';' kết thúc.`
                });
            }
            if (braceDepth > 0) {
                errors.push({ line: lastOpenBraceLine, message: `Ngoặc nhọn '{' mở ở dòng ${lastOpenBraceLine} chưa được đóng '}' đủ.` });
            }
            if (parenDepth > 0) {
                errors.push({ line: lastOpenParenLine, message: `Ngoặc đơn '(' mở ở dòng ${lastOpenParenLine} chưa được đóng ')' đủ.` });
            }
            if (bracketDepth > 0) {
                errors.push({ line: lines.length, message: `Còn ngoặc vuông '[' chưa đóng ']'.` });
            }

            return errors;
        },

        splitStatementsWithLineNumbers(rawCode) {
            const out = [];
            const lines = String(rawCode || '').split('\n');
            let buf = '';
            let startLine = 1;
            let bDepth = 0;

            const flushBuf = () => {
                if (buf.trim()) out.push({ text: buf.trim(), lineNumber: startLine });
                buf = '';
            };

            for (let i = 0; i < lines.length; i++) {
                const rawLine = lines[i];
                const commentIdx = rawLine.indexOf('%');
                const codePart = commentIdx >= 0 ? rawLine.slice(0, commentIdx) : rawLine;
                if (!codePart.trim()) continue;

                const trimmed = codePart.trim();
                if (!buf.trim() && bDepth === 0 && /^\\tkz(TabInit|TabLine|TabVar|MarkRightAngle|DefPoints|LabelPoints|LabelPoint|DrawPoints)/i.test(trimmed) && !trimmed.includes(';')) {
                    out.push({ text: trimmed, lineNumber: i + 1 });
                    continue;
                }

                if (!buf.trim()) startLine = i + 1;

                for (let ci = 0; ci < codePart.length; ci++) {
                    const ch = codePart[ci];
                    if (ch === '\\' && ci + 1 < codePart.length) {
                        buf += ch + codePart[ci + 1];
                        ci++;
                        continue;
                    }
                    if (ch === '{') bDepth++;
                    else if (ch === '}') bDepth = Math.max(0, bDepth - 1);

                    if (ch === ';' && bDepth === 0) {
                        flushBuf();
                        startLine = i + 1;
                    } else {
                        buf += ch;
                    }
                }
                if (buf) buf += '\n';

                // Nếu là lệnh khối không kết thúc bằng ';' (như \foreach ... {}, \begin{scope}, \end{scope}, \usetikzlibrary{...})
                const curTrim = buf.trim();
                if (bDepth === 0 && curTrim && (
                    /^\\(?:begin|end)\{(?:tikzpicture|scope|axis)\}/i.test(curTrim) ||
                    /^\\(?:foreach|usetikzlibrary|tikzset|pgfplotsset)\b/i.test(curTrim)
                )) {
                    flushBuf();
                }
            }
            flushBuf();
            return out;
        },

        parseTikzToScene(rawCode) {
            const errors = this.validateTikzSyntax(rawCode);
            if (errors.length > 0) {
                return { status: 'error', errors, warnings: [], scene: null };
            }

            const R = global.TikZRenderer;
            const lockedBounds = R && R.parseLockedBoundsComment ? R.parseLockedBoundsComment(rawCode) : null;
            const envMatch = rawCode.match(/\\begin\{tikzpicture\}\s*(?:\[([^\]]*)\])?/i);
            const envOpts = envMatch && envMatch[1] ? envMatch[1].trim() : '';

            const scene = {
                envOpts,
                lockedBounds,
                showAxes: false,
                axes: {
                    xMin: -3.5, xMax: 3.5, yMin: -3.5, yMax: 3.5,
                    xLabel: '$x$', yLabel: '$y$', xAnchor: 'below', yAnchor: 'right',
                    showOrigin: true, originAnchor: 'below left'
                },
                coordinates: [], // [{ id, name, x, y }]
                coordMap: {},    // name -> coord obj
                objects: [],     // mọi đối tượng chỉnh sửa được
                preservedRawLines: [] // { lineNumber, code, reason }
            };

            const rawStmts = this.splitStatementsWithLineNumbers(rawCode);
            const hasPlotInCode = /\bplot\b|\\addplot\b|\.\.\s*controls\b/i.test(rawCode);
            const isPgfAxis = /\\begin\{axis\}/i.test(rawCode);

            // Kiểm tra trước trục Oy để phân biệt chính xác trục Ox với mũi tên ngang hình học
            let hasOyCandidate = isPgfAxis;
            for (const item of rawStmts) {
                const s = item.text.replace(/\\begin\{(tikzpicture|axis)\}\s*(?:\[[^\]]*\])?/gi, '').replace(/\\end\{(tikzpicture|axis)\}/gi, '').trim();
                const oyM = s.match(/^\\draw\s*\[([^\]]*->[^\]]*)\]\s*\(\s*0(?:\.0+)?\s*,\s*([\-+0-9.]+)\s*\)\s*--\s*\(\s*0(?:\.0+)?\s*,\s*([\-+0-9.]+)\s*\)(.*)$/is);
                if (oyM && parseFloat(oyM[3]) > parseFloat(oyM[2]) && parseFloat(oyM[2]) <= 0 && parseFloat(oyM[3]) > 0) {
                    hasOyCandidate = true;
                }
            }

            const addCoordinate = (name, x, y) => {
                const clean = String(name || '').trim();
                if (!clean || isNaN(x) || isNaN(y)) return;
                if (scene.coordMap[clean]) {
                    scene.coordMap[clean].x = x;
                    scene.coordMap[clean].y = y;
                } else {
                    const obj = { id: makeId('coord'), name: clean, x, y };
                    scene.coordinates.push(obj);
                    scene.coordMap[clean] = obj;
                }
            };

            const resolvePt = (token) => {
                if (!token) return null;
                const t = token.trim();
                const nm = t.match(/^([\-+0-9.]+)\s*,\s*([\-+0-9.]+)$/);
                if (nm) return { ref: null, x: parseFloat(nm[1]), y: parseFloat(nm[2]) };
                if (scene.coordMap[t]) return { ref: t, x: scene.coordMap[t].x, y: scene.coordMap[t].y };
                if (t === 'O') return { ref: null, x: 0, y: 0 };
                return null;
            };

            // Pass 1: Khai báo tọa độ trước để câu lệnh nào cũng giải được tên điểm
            const bbtLines = [];
            const consumedIndices = new Set();

            rawStmts.forEach((item, idx) => {
                let s = item.text
                    .replace(/\\begin\{tikzpicture\}\s*(?:\[[^\]]*\])?/gi, '')
                    .replace(/\\end\{tikzpicture\}/gi, '')
                    .trim();
                if (!s) {
                    consumedIndices.add(idx);
                    return;
                }

                // Tách riêng dòng tkzTab trong trường hợp không có xuống dòng giữa câu lệnh
                if (/\\tkzTab(?:Init|Line|Var)/i.test(s)) {
                    const lines = s.split('\n');
                    const nonTab = [];
                    lines.forEach(ln => {
                        if (/\\tkzTab(?:Init|Line|Var)/i.test(ln)) bbtLines.push(ln.trim());
                        else if (ln.trim()) nonTab.push(ln);
                    });
                    if (nonTab.length === 0) {
                        consumedIndices.add(idx);
                        return;
                    }
                    s = nonTab.join('\n').trim();
                    item.text = s;
                }

                const c1 = s.match(/^\\coordinate\s*\(([^\)]+)\)\s*at\s*\(\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*\)$/i);
                if (c1) {
                    addCoordinate(c1[1], parseFloat(c1[2]), parseFloat(c1[3]));
                    consumedIndices.add(idx);
                    return;
                }
                const c2 = s.match(/^\\path[^;]*\(\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*\)\s*coordinate\s*\(([^\)]+)\)$/i);
                if (c2) {
                    addCoordinate(c2[3], parseFloat(c2[1]), parseFloat(c2[2]));
                    consumedIndices.add(idx);
                    return;
                }
                const tkzDef = s.match(/^\\tkzDefPoints\{([^\}]+)\}$/i);
                if (tkzDef) {
                    tkzDef[1].split(',').forEach(entry => {
                        const parts = entry.trim().split('/');
                        if (parts.length >= 3) {
                            addCoordinate(parts[2], parseFloat(parts[0]), parseFloat(parts[1]));
                        }
                    });
                    consumedIndices.add(idx);
                }
            });

            // Khối BBT nếu có
            if (bbtLines.length > 0 && R && typeof R.parseVariationTableData === 'function') {
                const bbtRaw = bbtLines.join('\n');
                const parsedBbt = R.parseVariationTableData(bbtRaw);
                const initCmd = bbtLines.find(l => /\\tkzTabInit/i.test(l)) || '';
                const lineCmd = bbtLines.find(l => /\\tkzTabLine/i.test(l)) || '';
                const varCmd = bbtLines.find(l => /\\tkzTabVar/i.test(l)) || '';
                const initGroups = R.extractBraceGroups(initCmd);
                const lineGroups = R.extractBraceGroups(lineCmd);
                const varGroups = R.extractBraceGroups(varCmd);

                scene.objects.push({
                    id: makeId('bbt'),
                    type: 'bbt',
                    rowLabels: parsedBbt.rowLabels,
                    xValuesRaw: initGroups[1] ? initGroups[1].trim() : parsedBbt.xPoints.map(x => `$${x}$`).join(', '),
                    dValuesRaw: lineGroups[0] ? lineGroups[0].trim().replace(/^,\s*/, '').replace(/\s*,$/, '').trim() : '',
                    yValuesRaw: varGroups[0] ? varGroups[0].trim() : '',
                    rawBlock: bbtRaw
                });
            }

            // Pass 2: Phân tích trục, đối tượng hình học, hàm số, nhãn chữ
            rawStmts.forEach((item, idx) => {
                if (consumedIndices.has(idx)) return;
                const stmt = item.text
                    .replace(/\\begin\{tikzpicture\}\s*(?:\[[^\]]*\])?/gi, '')
                    .replace(/\\end\{tikzpicture\}/gi, '')
                    .trim();
                if (!stmt) return;

                // Bảo toàn môi trường lạ như foreach, scope, pgfplots axis, clip, shade
                if (/^\\(foreach|clip|shade|usetikzlibrary|tikzset|pgfplotsset|draw\s+plot|begin\{scope\}|end\{scope\}|begin\{axis\}|end\{axis\})/i.test(stmt) && !/\bplot\b/i.test(stmt)) {
                    scene.preservedRawLines.push({ lineNumber: item.lineNumber, code: stmt, reason: 'Lệnh TikZ nâng cao được giữ nguyên' });
                    return;
                }

                // Kiểm tra trục Ox / Oy
                const oxM = stmt.match(/^\\draw\s*\[([^\]]*->[^\]]*)\]\s*\(\s*([\-+0-9.]+)\s*,\s*0(?:\.0+)?\s*\)\s*--\s*\(\s*([\-+0-9.]+)\s*,\s*0(?:\.0+)?\s*\)(.*)$/is);
                if (oxM) {
                    const a = parseFloat(oxM[2]), b = parseFloat(oxM[3]);
                    const tail = oxM[4] || '';
                    const looksAxis = /node\s*(?:\[[^\]]*\])?\s*\{\$?x\$?\}/i.test(tail);
                    if (!isNaN(a) && !isNaN(b) && b > a && (looksAxis || hasPlotInCode || (hasOyCandidate && a <= 0 && b > 0))) {
                        scene.showAxes = true;
                        scene.axes.xMin = a;
                        scene.axes.xMax = b;
                        const nOpt = tail.match(/node\s*(?:\[([^\]]*)\])?/i);
                        scene.axes.xAnchor = nOpt && nOpt[1] ? nOpt[1] : 'below';
                        const bG = R ? R.extractBraceGroups(tail) : [];
                        scene.axes.xLabel = bG.length > 0 ? `$${bG[0].replace(/\$/g, '')}$` : '';
                        return;
                    }
                }
                const oyM = stmt.match(/^\\draw\s*\[([^\]]*->[^\]]*)\]\s*\(\s*0(?:\.0+)?\s*,\s*([\-+0-9.]+)\s*\)\s*--\s*\(\s*0(?:\.0+)?\s*,\s*([\-+0-9.]+)\s*\)(.*)$/is);
                if (oyM) {
                    const a = parseFloat(oyM[2]), b = parseFloat(oyM[3]);
                    const tail = oyM[4] || '';
                    const looksAxis = /node\s*(?:\[[^\]]*\])?\s*\{\$?y\$?\}/i.test(tail);
                    if (!isNaN(a) && !isNaN(b) && b > a && (looksAxis || hasPlotInCode || (scene.showAxes && a <= 0 && b > 0))) {
                        scene.showAxes = true;
                        scene.axes.yMin = a;
                        scene.axes.yMax = b;
                        const nOpt = tail.match(/node\s*(?:\[([^\]]*)\])?/i);
                        scene.axes.yAnchor = nOpt && nOpt[1] ? nOpt[1] : 'right';
                        const bG = R ? R.extractBraceGroups(tail) : [];
                        scene.axes.yLabel = bG.length > 0 ? `$${bG[0].replace(/\$/g, '')}$` : '';
                        return;
                    }
                }

                // plot(...) hoặc \addplot hoặc coordinates
                if (/\bplot\b|\\addplot\b/i.test(stmt)) {
                    const optM = stmt.match(/^\\(?:draw|addplot)\s*(?:\[([^\]]*)\])?/i);
                    const opts = (optM && optM[1]) ? optM[1] : '';
                    if (/coordinates\s*\{/i.test(stmt)) {
                        const coordIdx = stmt.search(/coordinates\s*\{/i);
                        const cGroups = R ? R.extractBraceGroups(stmt.slice(coordIdx)) : [];
                        if (cGroups.length > 0) {
                            const cPts = [...cGroups[0].matchAll(/\(\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*\)/g)]
                                .map(m => ({ x: parseFloat(m[1]), y: parseFloat(m[2]) }));
                            scene.objects.push({
                                id: makeId('plot'),
                                type: 'coordPlot',
                                optsRaw: opts,
                                pts: cPts,
                                smooth: /smooth/i.test(opts + stmt),
                                color: parseColorHex(opts, '#000000'),
                                strokeWidth: parseStrokeWidth(opts, 1.9),
                                dashed: /dashed/i.test(opts)
                            });
                            return;
                        }
                    }
                    const plotPos = stmt.search(/\bplot\b|\\addplot\b/i);
                    const exprGroups = R ? R.extractBraceGroups(stmt.slice(plotPos)) : [];
                    if (exprGroups.length > 0) {
                        const rawExpr = exprGroups[0];
                        const domMatch = stmt.match(/domain\s*=\s*([\-+0-9.]+)\s*:\s*([\-+0-9.]+)/i);
                        const samplesMatch = stmt.match(/samples\s*=\s*([0-9]+)/i);
                        const tailIdx = stmt.indexOf(rawExpr, plotPos);
                        let inlineLabel = '', inlineAnchor = 'right';
                        if (tailIdx >= 0) {
                            const rest = stmt.slice(tailIdx + rawExpr.length + 1);
                            const nM = rest.match(/node\s*(?:\[([^\]]*)\])?/i);
                            const bG = nM && R ? R.extractBraceGroups(rest.slice(nM.index)) : [];
                            if (bG.length > 0) {
                                inlineLabel = bG[0];
                                inlineAnchor = nM[1] || 'right';
                            }
                        }
                        scene.objects.push({
                            id: makeId('fn'),
                            type: 'formulaPlot',
                            expr: rawExpr,
                            domainMin: domMatch ? parseFloat(domMatch[1]) : null,
                            domainMax: domMatch ? parseFloat(domMatch[2]) : null,
                            samples: samplesMatch ? parseInt(samplesMatch[1], 10) : 120,
                            color: parseColorHex(opts, '#000000'),
                            strokeWidth: parseStrokeWidth(opts, 1.9),
                            dashed: /dashed/i.test(opts),
                            dotted: /dotted/i.test(opts),
                            optsRaw: opts,
                            inlineLabel,
                            inlineAnchor
                        });
                        return;
                    }
                }

                // \fill / \filldraw
                if (/^\\fill(?:draw)?\b/i.test(stmt)) {
                    const optM = stmt.match(/^\\fill(?:draw)?\s*(?:\[([^\]]*)\])?\s*([\s\S]*)$/i);
                    const opts = optM && optM[1] ? optM[1] : '';
                    const body = optM && optM[2] ? optM[2] : '';
                    const isStroke = /^\\filldraw/i.test(stmt);

                    const circM = body.match(/\(([^\)]+)\)\s*circle\s*(?:\[[^\]]*radius\s*=\s*([0-9.]+)\s*(pt|cm|mm)?[^\]]*\]|\(\s*([0-9.]+)\s*(pt|cm|mm)?\s*\))/i);
                    if (circM) {
                        const cp = resolvePt(circM[1]);
                        const rVal = parseFloat(circM[2] || circM[4] || '1.8');
                        const rUnit = (circM[3] || circM[5] || 'pt').toLowerCase();
                        if (cp && !isNaN(rVal)) {
                            scene.objects.push({
                                id: makeId('dot'),
                                type: 'fillCircle',
                                centerRef: cp.ref,
                                cx: cp.x, cy: cp.y,
                                rVal, rUnit,
                                color: parseColorHex(opts, '#000000'),
                                isStroke
                            });
                            return;
                        }
                    }

                    const opMatch = opts.match(/opacity\s*=\s*([0-9.]+)/i);
                    const polyPts = [...body.matchAll(/\(([^\)]+)\)/g)].map(m => resolvePt(m[1])).filter(Boolean);
                    if (polyPts.length >= 3) {
                        scene.objects.push({
                            id: makeId('poly'),
                            type: 'polygon',
                            pts: polyPts,
                            fill: parseColorHex(opts, '#3B82F6'),
                            opacity: opMatch ? parseFloat(opMatch[1]) : 0.18,
                            isStroke
                        });
                        return;
                    }
                }

                // \draw[...]
                if (/^\\draw\b/i.test(stmt)) {
                    const optM = stmt.match(/^\\draw\s*(?:\[([^\]]*)\])?\s*([\s\S]*)$/i);
                    const opts = (optM && optM[1]) ? optM[1] : '';
                    const body = (optM && optM[2]) ? optM[2] : '';
                    const dashed = /dashed/i.test(opts);
                    const dotted = /dotted/i.test(opts);
                    const arrow = /<->/.test(opts) ? 'both' : (/->/.test(opts) ? 'end' : (/<-/.test(opts) ? 'start' : 'none'));
                    const color = parseColorHex(opts, '#0F172A');
                    const strokeWidth = parseStrokeWidth(opts, 1.5);

                    // Đường tròn
                    const circM = body.match(/^\(([^\)]+)\)\s*circle\s*(?:\[[^\]]*radius\s*=\s*([0-9.]+)\s*(pt|cm|mm)?[^\]]*\]|\(\s*([0-9.]+)\s*(pt|cm|mm)?\s*\))$/i);
                    if (circM) {
                        const cp = resolvePt(circM[1]);
                        const rRaw = parseFloat(circM[2] || circM[4]);
                        const unit = (circM[3] || circM[5] || '').toLowerCase();
                        if (cp && !isNaN(rRaw)) {
                            const r = unit === 'pt' ? (rRaw / 28) : rRaw;
                            scene.objects.push({
                                id: makeId('cir'),
                                type: 'circle',
                                centerRef: cp.ref,
                                cx: cp.x, cy: cp.y,
                                r, unit: unit === 'cm' ? 'cm' : '',
                                dashed, dotted, color, strokeWidth
                            });
                            return;
                        }
                    }

                    // Elip
                    const ellM = body.match(/^\(([^\)]+)\)\s*ellipse\s*\(\s*([0-9.]+)(cm|pt)?\s+and\s+([0-9.]+)(cm|pt)?\s*\)$/i);
                    if (ellM) {
                        const cp = resolvePt(ellM[1]);
                        const rx = parseFloat(ellM[2]), ry = parseFloat(ellM[4]);
                        const unit = (ellM[3] || ellM[5] || 'cm').toLowerCase();
                        if (cp && !isNaN(rx) && !isNaN(ry)) {
                            scene.objects.push({
                                id: makeId('ell'),
                                type: 'ellipse',
                                centerRef: cp.ref,
                                cx: cp.x, cy: cp.y,
                                rx, ry, unit: unit === 'cm' ? 'cm' : '',
                                dashed, dotted, color, strokeWidth
                            });
                            return;
                        }
                    }

                    // Cung tròn
                    const arcM = body.match(/^\(([^\)]+)\)\s*arc\s*\(\s*([\-+0-9.]+)\s*:\s*([\-+0-9.]+)\s*:\s*([0-9.]+)(?:cm|pt)?(?:\s+and\s+([0-9.]+)(?:cm|pt)?)?\s*\)$/i);
                    if (arcM) {
                        const sp = resolvePt(arcM[1]);
                        const a1Deg = parseFloat(arcM[2]), a2Deg = parseFloat(arcM[3]);
                        const rx = parseFloat(arcM[4]), ry = arcM[5] ? parseFloat(arcM[5]) : rx;
                        if (sp && !isNaN(rx) && !isNaN(ry)) {
                            const cx = sp.x - rx * Math.cos(a1Deg * Math.PI / 180);
                            const cy = sp.y - ry * Math.sin(a1Deg * Math.PI / 180);
                            scene.objects.push({
                                id: makeId('arc'),
                                type: 'arc',
                                startRef: sp.ref,
                                sx: sp.x, sy: sp.y,
                                cx, cy, rx, ry, a1: a1Deg, a2: a2Deg,
                                dashed, dotted, color, strokeWidth
                            });
                            return;
                        }
                    }

                    // Đường cong Bézier
                    if (/\.\.\s*controls\b/i.test(body)) {
                        const nodes = R ? R.findDrawNodes(body) : [];
                        const cleanPath = R ? R.stripNodeIntervals(body, nodes, 0, body.length) : body;
                        const ctrlParts = cleanPath.split(/\.\.\s*controls\b/i);
                        const startPts = [...ctrlParts[0].matchAll(/\(([^\)]+)\)/g)].map(m => resolvePt(m[1])).filter(Boolean);
                        if (startPts.length >= 1) {
                            const p0 = startPts[startPts.length - 1];
                            const segs = [];
                            for (let k = 1; k < ctrlParts.length; k++) {
                                const segPts = [...ctrlParts[k].matchAll(/\(([^\)]+)\)/g)].map(m => resolvePt(m[1])).filter(Boolean);
                                if (segPts.length >= 3) segs.push({ c1: segPts[0], c2: segPts[1], pEnd: segPts[2] });
                                else if (segPts.length === 2) segs.push({ c1: segPts[0], c2: segPts[0], pEnd: segPts[1] });
                            }
                            if (segs.length > 0) {
                                scene.objects.push({
                                    id: makeId('bez'),
                                    type: 'bezier',
                                    p0, segs,
                                    dashed, dotted, color, strokeWidth,
                                    optsRaw: opts,
                                    label: nodes[0] ? nodes[0].labelRaw : '',
                                    labelAnchor: nodes[0] ? (nodes[0].opts || 'right') : 'right'
                                });
                                return;
                            }
                        }
                    }

                    // Vạch chia trục Ox / Oy
                    if (scene.showAxes && !dashed && arrow === 'none') {
                        const tickM = body.match(/^\(\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*\)\s*--\s*\(\s*([\-+0-9.]+)\s*,\s*([\-+0-9.]+)\s*\)\s*(.*)$/is);
                        if (tickM) {
                            const x1 = parseFloat(tickM[1]), y1 = parseFloat(tickM[2]), x2 = parseFloat(tickM[3]), y2 = parseFloat(tickM[4]);
                            const tail = tickM[5] || '';
                            const nM = tail.match(/node\s*(?:\[([^\]]*)\])?/i);
                            const bG = R ? R.extractBraceGroups(tail) : [];
                            if (Math.abs(x1 - x2) < 1e-4 && Math.abs(y1) <= 0.35 && Math.abs(y2) <= 0.35 && y1 * y2 <= 0) {
                                scene.objects.push({
                                    id: makeId('tick'), type: 'tick', axis: 'x', val: x1, halfSize: Math.abs(y1 - y2) / 2,
                                    label: bG[0] || '', anchor: nM && nM[1] ? nM[1] : 'below', color
                                });
                                return;
                            }
                            if (Math.abs(y1 - y2) < 1e-4 && Math.abs(x1) <= 0.35 && Math.abs(x2) <= 0.35 && x1 * x2 <= 0) {
                                scene.objects.push({
                                    id: makeId('tick'), type: 'tick', axis: 'y', val: y1, halfSize: Math.abs(x1 - x2) / 2,
                                    label: bG[0] || '', anchor: nM && nM[1] ? nM[1] : 'left', color
                                });
                                return;
                            }
                        }
                    }

                    // Các chuỗi đoạn thẳng / đa giác + các node gắn trên đường vẽ
                    const dummyTrack = () => {};
                    const resolvedInfo = R
                        ? R.resolveDrawNodesInBody(body, scene.coordMap, resolvePt, dummyTrack, () => '', color, true)
                        : { parsedNodes: [], cleanPath: body };
                    const subChains = resolvedInfo.cleanPath.replace(/\)\s+(?=\()/g, ') ||| ').split('|||');
                    const createdPolys = [];
                    for (const chain of subChains) {
                        const isCycle = /--\s*cycle/i.test(chain);
                        const ptTokens = [...chain.matchAll(/\(([^\)]+)\)/g)].map(m => resolvePt(m[1])).filter(Boolean);
                        if (ptTokens.length >= 2) {
                            const polyObj = {
                                id: makeId('line'),
                                type: 'polyline',
                                pts: ptTokens,
                                isCycle,
                                dashed, dotted, arrow, color, strokeWidth,
                                label: '',
                                labelMode: 'midway',
                                labelPosVal: 0.5,
                                labelAnchor: 'below'
                            };
                            scene.objects.push(polyObj);
                            createdPolys.push(polyObj);
                        }
                    }

                    // Khử trùng lặp nhãn đỉnh tại cùng một tọa độ
                    const pushUniqueTextNode = (txtObj) => {
                        const clean = (txtObj.label || '').replace(/[\$\\]/g, '').trim();
                        const exists = scene.objects.some(o =>
                            o.type === 'text' &&
                            (o.label || '').replace(/[\$\\]/g, '').trim() === clean &&
                            Math.hypot(o.x - txtObj.x, o.y - txtObj.y) < POINT_MATCH_TOL
                        );
                        if (!exists) scene.objects.push(txtObj);
                    };

                    // Phân loại node tìm thấy: node[midway/pos=] gắn trực tiếp vào polyline vừa vẽ; node đỉnh -> text node độc lập gắn với tọa độ đỉnh
                    const rawNodes = R ? R.findDrawNodes(body) : [];
                    rawNodes.forEach((nm, nIdx) => {
                        const pn = resolvedInfo.parsedNodes[nIdx];
                        if (!pn) return;
                        const nOpt = nm.opts || '';
                        const posM = nOpt.match(/\bpos\s*=\s*([\-+0-9.]+)/i);
                        const isMid = /\b(midway|near\s+start|near\s+end)\b/i.test(nOpt) || !!posM || (!pn.showDot);

                        if (isMid && createdPolys.length > 0 && !createdPolys[createdPolys.length - 1].label) {
                            const targetPoly = createdPolys[createdPolys.length - 1];
                            targetPoly.label = nm.labelRaw;
                            targetPoly.labelMode = posM ? 'pos' : 'midway';
                            targetPoly.labelPosVal = posM ? parseFloat(posM[1]) : 0.5;
                            targetPoly.labelAnchor = extractAnchorFromOpts(nOpt) || 'below';
                            if (parseColorHex(nOpt, '') !== '') targetPoly.labelColor = parseColorHex(nOpt, color);
                        } else {
                            const cleanLbl = nm.labelRaw.replace(/[\$\\]/g, '').trim();
                            const refName = (cleanLbl && scene.coordMap[cleanLbl]) ? cleanLbl : null;
                            pushUniqueTextNode({
                                id: makeId('txt'),
                                type: 'text',
                                ptRef: refName,
                                x: pn.pt.x,
                                y: pn.pt.y,
                                label: nm.labelRaw,
                                anchor: extractAnchorFromOpts(nOpt),
                                color: parseColorHex(nOpt, color),
                                showDot: pn.showDot !== false
                            });
                        }
                    });
                    if (createdPolys.length > 0 || rawNodes.length > 0) return;
                }

                // \tkzMarkRightAngle(A,B,C)
                const raM = stmt.match(/^\\tkzMarkRightAngle(?:\[[^\]]*\])?\(([^,]+),([^,]+),([^\)]+)\)$/i);
                if (raM) {
                    const pA = resolvePt(raM[1]), pB = resolvePt(raM[2]), pC = resolvePt(raM[3]);
                    if (pA && pB && pC) {
                        scene.objects.push({ id: makeId('ra'), type: 'rightAngle', pA, pB, pC });
                        return;
                    }
                }

                // \node[pos] at (Pt) {Label}
                const nodeM = stmt.match(/^\\node\s*(?:\[([^\]]*)\])?\s*(?:\([^\)]+\)\s*)?at\s*\(([^\)]+)\)\s*(.*)$/is) ||
                              stmt.match(/^\\path\s*\(([^\)]+)\)\s*node\s*(?:\[([^\]]*)\])?\s*(.*)$/is);
                if (nodeM) {
                    const isNodeFirst = /^\\node/i.test(stmt);
                    const nOpt = (isNodeFirst ? nodeM[1] : nodeM[2]) || '';
                    const ptTok = isNodeFirst ? nodeM[2] : nodeM[1];
                    const pt = resolvePt(ptTok);
                    const bG = R ? R.extractBraceGroups(nodeM[3] || '') : [];
                    if (pt && bG.length > 0) {
                        const rawLbl = bG[0];
                        const cleanLbl = rawLbl.replace(/\$/g, '').trim();
                        if (scene.showAxes && cleanLbl === 'O' && Math.abs(pt.x) < 1e-3 && Math.abs(pt.y) < 1e-3) {
                            scene.axes.showOrigin = true;
                            scene.axes.originAnchor = extractAnchorFromOpts(nOpt) || 'below left';
                            return;
                        }
                        scene.objects.push({
                            id: makeId('txt'),
                            type: 'text',
                            ptRef: pt.ref,
                            x: pt.x,
                            y: pt.y,
                            label: rawLbl,
                            anchor: extractAnchorFromOpts(nOpt),
                            xshift: (nOpt.match(/xshift\s*=\s*[^\s,\]]+/i) || [''])[0],
                            yshift: (nOpt.match(/yshift\s*=\s*[^\s,\]]+/i) || [''])[0],
                            color: parseColorHex(nOpt, scene.showAxes ? '#000000' : '#0F172A'),
                            showDot: !scene.showAxes
                        });
                        return;
                    }
                }

                // \tkzLabelPoints / \tkzLabelPoint / \tkzDrawPoints
                const tkzLblsM = stmt.match(/^\\tkzLabelPoints(?:\[([^\]]*)\])?\(([^\)]+)\)$/i);
                if (tkzLblsM) {
                    const nOpt = tkzLblsM[1] || '';
                    tkzLblsM[2].split(',').map(s => s.trim()).filter(Boolean).forEach(name => {
                        const pt = resolvePt(name);
                        if (pt) {
                            scene.objects.push({
                                id: makeId('txt'), type: 'text', ptRef: pt.ref, x: pt.x, y: pt.y,
                                label: `$${name}$`, anchor: extractAnchorFromOpts(nOpt), color: parseColorHex(nOpt, '#0F172A'), showDot: true
                            });
                        }
                    });
                    return;
                }
                const tkzLblM = stmt.match(/^\\tkzLabelPoint(?:\[([^\]]*)\])?\(([^\)]+)\)\s*\{([^\}]*)\}$/i);
                if (tkzLblM) {
                    const nOpt = tkzLblM[1] || '';
                    const pt = resolvePt(tkzLblM[2]);
                    if (pt) {
                        const lbl = tkzLblM[3] || tkzLblM[2];
                        scene.objects.push({
                            id: makeId('txt'), type: 'text', ptRef: pt.ref, x: pt.x, y: pt.y,
                            label: lbl.startsWith('$') ? lbl : `$${lbl}$`, anchor: extractAnchorFromOpts(nOpt), color: parseColorHex(nOpt, '#0F172A'), showDot: true
                        });
                        return;
                    }
                }
                if (/^\\tkzDrawPoints/i.test(stmt)) return;

                // Bất kỳ lệnh TikZ nào chưa nhận diện được -> Khóa bảo toàn vào preservedRawLines để cảnh báo vàng & không làm mất code
                scene.preservedRawLines.push({
                    lineNumber: item.lineNumber,
                    code: stmt,
                    reason: 'Lệnh TikZ đặc biệt được bảo toàn nguyên vẹn'
                });
            });

            return {
                status: scene.preservedRawLines.length > 0 ? 'warning' : 'ok',
                errors: [],
                warnings: scene.preservedRawLines,
                scene
            };
        },

        serializeSceneToTikz(scene) {
            if (!scene) return '';
            const lines = [];

            if (scene.lockedBounds) {
                const b = scene.lockedBounds;
                lines.push(`% @bounds: ${fmtNum(b.xMin)},${fmtNum(b.xMax)},${fmtNum(b.yMin)},${fmtNum(b.yMax)}`);
            }

            const envHeader = scene.envOpts
                ? `\\begin{tikzpicture}[${scene.envOpts}]`
                : `\\begin{tikzpicture}`;
            lines.push(envHeader);

            // 1. Tọa độ \coordinate
            scene.coordinates.forEach(c => {
                lines.push(`  \\coordinate (${c.name}) at (${fmtNum(c.x)},${fmtNum(c.y)});`);
            });

            // 2. Khối BBT nếu có
            const bbtObj = scene.objects.find(o => o.type === 'bbt');
            if (bbtObj) {
                const wrap = (s) => {
                    const v = String(s || '').trim();
                    return v ? (v.startsWith('$') ? v : `$${v}$`) : '$x$';
                };
                const rl = bbtObj.rowLabels || ['x', "y'", 'y'];
                const dRaw = (bbtObj.dValuesRaw || '+, 0, -, 0, +').trim().replace(/^,\s*/, '').replace(/\s*,$/, '');
                lines.push(`  \\tkzTabInit{${wrap(rl[0])} / 1, ${wrap(rl[1])} / 1, ${wrap(rl[2])} / 2}{${bbtObj.xValuesRaw || '$-\\infty$, $-1$, $3$, $+\\infty$'}}`);
                lines.push(`  \\tkzTabLine{, ${dRaw}, }`);
                lines.push(`  \\tkzTabVar{${bbtObj.yValuesRaw || '-/ $-\\infty$, +/ $4$, -/ $-2$, +/ $+\\infty$'}}`);
            }

            // 3. Hệ trục Oxy in thật
            if (scene.showAxes && scene.axes) {
                const ax = scene.axes;
                const xLbl = ax.xLabel ? ` node[${ax.xAnchor || 'below'}] {${ax.xLabel}}` : '';
                const yLbl = ax.yLabel ? ` node[${ax.yAnchor || 'right'}] {${ax.yLabel}}` : '';
                lines.push(`  \\draw[->] (${fmtNum(ax.xMin)},0) -- (${fmtNum(ax.xMax)},0)${xLbl};`);
                lines.push(`  \\draw[->] (0,${fmtNum(ax.yMin)}) -- (0,${fmtNum(ax.yMax)})${yLbl};`);
                if (ax.showOrigin !== false) {
                    lines.push(`  \\node[${ax.originAnchor || 'below left'}] at (0,0) {$O$};`);
                }
            }

            const fmtPt = (p) => {
                if (p.ref && scene.coordMap[p.ref]) return `(${p.ref})`;
                return `(${fmtNum(p.x)},${fmtNum(p.y)})`;
            };

            const buildOpts = (parts) => {
                const clean = parts.filter(Boolean);
                return clean.length ? `[${clean.join(',')}]` : '';
            };

            // 4. Các đối tượng hình học & đồ thị
            scene.objects.forEach(o => {
                if (o.type === 'bbt') return;

                if (o.type === 'tick') {
                    const hs = o.halfSize || 0.1;
                    const cOpt = colorToTikzOpt(o.color);
                    const opts = cOpt ? `[${cOpt}]` : '';
                    const lbl = o.label ? ` node[${o.anchor || (o.axis === 'x' ? 'below' : 'left')}] {${o.label}}` : '';
                    if (o.axis === 'x') {
                        lines.push(`  \\draw${opts} (${fmtNum(o.val)},${fmtNum(hs)}) -- (${fmtNum(o.val)},${fmtNum(-hs)})${lbl};`);
                    } else {
                        lines.push(`  \\draw${opts} (${fmtNum(hs)},${fmtNum(o.val)}) -- (${fmtNum(-hs)},${fmtNum(o.val)})${lbl};`);
                    }
                    return;
                }

                if (o.type === 'polygon') {
                    const opts = buildOpts([colorToTikzOpt(o.fill), `opacity=${fmtNum(o.opacity ?? 0.18)}`]);
                    const cmd = o.isStroke ? '\\filldraw' : '\\fill';
                    const ptsStr = o.pts.map(fmtPt).join(' -- ') + ' -- cycle';
                    lines.push(`  ${cmd}${opts} ${ptsStr};`);
                    return;
                }

                if (o.type === 'fillCircle') {
                    const opts = buildOpts([colorToTikzOpt(o.color)]);
                    const cmd = o.isStroke ? '\\filldraw' : '\\fill';
                    const center = o.centerRef && scene.coordMap[o.centerRef] ? `(${o.centerRef})` : `(${fmtNum(o.cx)},${fmtNum(o.cy)})`;
                    lines.push(`  ${cmd}${opts} ${center} circle (${fmtNum(o.rVal)}${o.rUnit || 'pt'});`);
                    return;
                }

                if (o.type === 'polyline') {
                    const arrowOpt = o.arrow === 'both' ? '<->' : (o.arrow === 'end' ? '->' : (o.arrow === 'start' ? '<-' : ''));
                    const styleOpt = o.dashed ? 'dashed' : (o.dotted ? 'dotted' : '');
                    const opts = buildOpts([arrowOpt, styleOpt, colorToTikzOpt(o.color), strokeWidthToTikzOpt(o.strokeWidth, 1.5)]);
                    const pathStr = o.pts.map(fmtPt).join(' -- ') + (o.isCycle ? ' -- cycle' : '');
                    let nodeTail = '';
                    if (o.label && o.label.trim()) {
                        const nOpts = [];
                        if (o.labelMode === 'pos') nOpts.push(`pos=${fmtNum(o.labelPosVal ?? 0.5)}`);
                        else if (o.labelMode !== 'end') nOpts.push('midway');
                        if (o.labelAnchor) nOpts.push(o.labelAnchor);
                        if (o.labelColor && colorToTikzOpt(o.labelColor)) nOpts.push(colorToTikzOpt(o.labelColor));
                        const nOptStr = nOpts.length ? `[${nOpts.join(',')}]` : '';
                        nodeTail = ` node${nOptStr} {${o.label.trim()}}`;
                    }
                    lines.push(`  \\draw${opts} ${pathStr}${nodeTail};`);
                    return;
                }

                if (o.type === 'circle') {
                    const styleOpt = o.dashed ? 'dashed' : (o.dotted ? 'dotted' : '');
                    const opts = buildOpts([styleOpt, colorToTikzOpt(o.color), strokeWidthToTikzOpt(o.strokeWidth, 1.5)]);
                    const center = o.centerRef && scene.coordMap[o.centerRef] ? `(${o.centerRef})` : `(${fmtNum(o.cx)},${fmtNum(o.cy)})`;
                    lines.push(`  \\draw${opts} ${center} circle (${fmtNum(o.r)}${o.unit || ''});`);
                    return;
                }

                if (o.type === 'ellipse') {
                    const styleOpt = o.dashed ? 'dashed' : (o.dotted ? 'dotted' : '');
                    const opts = buildOpts([styleOpt, colorToTikzOpt(o.color), strokeWidthToTikzOpt(o.strokeWidth, 1.5)]);
                    const center = o.centerRef && scene.coordMap[o.centerRef] ? `(${o.centerRef})` : `(${fmtNum(o.cx)},${fmtNum(o.cy)})`;
                    const u = o.unit || 'cm';
                    lines.push(`  \\draw${opts} ${center} ellipse (${fmtNum(o.rx)}${u} and ${fmtNum(o.ry)}${u});`);
                    return;
                }

                if (o.type === 'arc') {
                    const styleOpt = o.dashed ? 'dashed' : (o.dotted ? 'dotted' : '');
                    const opts = buildOpts([styleOpt, colorToTikzOpt(o.color), strokeWidthToTikzOpt(o.strokeWidth, 1.5)]);
                    const sx = o.cx + o.rx * Math.cos(o.a1 * Math.PI / 180);
                    const sy = o.cy + o.ry * Math.sin(o.a1 * Math.PI / 180);
                    const rxStr = Math.abs(o.rx - o.ry) < 1e-4 ? fmtNum(o.rx) : `${fmtNum(o.rx)} and ${fmtNum(o.ry)}`;
                    lines.push(`  \\draw${opts} (${fmtNum(sx)},${fmtNum(sy)}) arc (${fmtNum(o.a1)}:${fmtNum(o.a2)}:${rxStr});`);
                    return;
                }

                if (o.type === 'formulaPlot') {
                    const optsBracketed = o.optsRaw
                        ? `[${o.optsRaw.replace(/^\[|\]$/g, '')}]`
                        : buildOpts([
                            strokeWidthToTikzOpt(o.strokeWidth, 1.9) || 'line width=1.1pt',
                            'smooth',
                            o.dashed ? 'dashed' : (o.dotted ? 'dotted' : ''),
                            colorToTikzOpt(o.color),
                            (o.domainMin !== null && o.domainMax !== null) ? `domain=${fmtNum(o.domainMin)}:${fmtNum(o.domainMax)}` : '',
                            `samples=${o.samples || 120}`
                        ]);
                    const nTail = o.inlineLabel ? ` node[${o.inlineAnchor || 'right'}] {${o.inlineLabel}}` : '';
                    lines.push(`  \\draw${optsBracketed} plot (\\x, {${o.expr}})${nTail};`);
                    return;
                }

                if (o.type === 'bezier') {
                    const optsBracketed = o.optsRaw
                        ? `[${o.optsRaw.replace(/^\[|\]$/g, '')}]`
                        : buildOpts([
                            strokeWidthToTikzOpt(o.strokeWidth, 1.9) || 'line width=1.15pt',
                            'smooth',
                            o.dashed ? 'dashed' : (o.dotted ? 'dotted' : ''),
                            colorToTikzOpt(o.color)
                        ]);
                    const pStr = [`(${fmtNum(o.p0.x)},${fmtNum(o.p0.y)})`];
                    o.segs.forEach(s => {
                        pStr.push(`.. controls (${fmtNum(s.c1.x)},${fmtNum(s.c1.y)}) and (${fmtNum(s.c2.x)},${fmtNum(s.c2.y)}) .. (${fmtNum(s.pEnd.x)},${fmtNum(s.pEnd.y)})`);
                    });
                    const nTail = o.label ? ` node[${o.labelAnchor || 'right'}] {${o.label}}` : '';
                    lines.push(`  \\draw${optsBracketed} ${pStr.join(' ')}${nTail};`);
                    return;
                }

                if (o.type === 'coordPlot') {
                    const styleOpt = o.dashed ? 'dashed' : (o.dotted ? 'dotted' : '');
                    const optsBracketed = o.optsRaw
                        ? `[${o.optsRaw.replace(/^\[|\]$/g, '')}]`
                        : buildOpts([
                            o.smooth ? 'smooth' : '',
                            styleOpt,
                            strokeWidthToTikzOpt(o.strokeWidth, 1.5),
                            colorToTikzOpt(o.color)
                        ]);
                    const ptsStr = o.pts.map(p => `(${fmtNum(p.x)},${fmtNum(p.y)})`).join(' ');
                    lines.push(`  \\draw${optsBracketed} plot coordinates {${ptsStr}};`);
                    return;
                }

                if (o.type === 'rightAngle') {
                    lines.push(`  \\tkzMarkRightAngle(${fmtPt(o.pA)},${fmtPt(o.pB)},${fmtPt(o.pC)})`);
                    return;
                }

                if (o.type === 'text') {
                    const opts = buildOpts([o.anchor || '', o.xshift || '', o.yshift || '', colorToTikzOpt(o.color)]);
                    const atPt = o.ptRef && scene.coordMap[o.ptRef] ? `(${o.ptRef})` : `(${fmtNum(o.x)},${fmtNum(o.y)})`;
                    lines.push(`  \\node${opts} at ${atPt} {${o.label}};`);
                }
            });

            // 5. Các lệnh bảo toàn từ AI/tay
            scene.preservedRawLines.forEach(p => {
                lines.push(`  ${p.code}${p.code.trim().endsWith(';') || p.code.trim().endsWith('}') ? '' : ';'}`);
            });

            lines.push('\\end{tikzpicture}');
            return lines.join('\n');
        },

        /* ======================================================================
           2. KHỞI TẠO & MỞ STUDIO, UNDO / REDO, ĐỒNG BỘ 2 CHIỀU
           ====================================================================== */

        open({ tikzCode, graphSpec, refImageUrl, kindHint }) {
            this.activeKindHint = kindHint || 'geometry';
            this.activeGraphSpec = graphSpec ? JSON.parse(JSON.stringify(graphSpec)) : null;
            this.selectedId = null;
            this.drawingState = null;
            this.activeTool = 'select';
            this.studentPreviewMode = false;
            this.showEditorGrid = true;
            this.showCodePane = true;
            this.snapStep = 0.5;
            this.rightTab = 'code';
            this.history = [];
            this.historyIndex = -1;
            this.refOverlay = {
                url: refImageUrl || '',
                enabled: false,
                opacity: 0.35,
                scale: 1,
                offsetX: 0,
                offsetY: 0,
                moveMode: false
            };

            const codePane = document.getElementById('tikzCodePane');
            if (codePane) codePane.style.display = 'flex';

            const textarea = document.getElementById('tikzStudioTextarea');
            if (textarea) textarea.value = tikzCode || '';

            this.syncFromCodeText(tikzCode || '', { pushHistory: true, fitViewport: true });
            this.updateToolButtonsUi();
            this.updateHeaderControlsUi();
            this.renderInspector();
            this.bindCanvasEventsOnce();
            requestAnimationFrame(() => {
                this.fitViewportToScene();
                this.renderCanvas();
            });
        },

        syncFromCodeText(rawCode, { pushHistory = true, fitViewport = false } = {}) {
            const parsed = this.parseTikzToScene(rawCode);
            if (parsed.status === 'error') {
                this.syncState = 'error_locked';
                this.syntaxErrors = parsed.errors;
                this.preservedWarnings = [];
                this.renderConflictBanner();
                this.renderCanvas();
                this.updateStatusBadge();
                return false;
            }

            this.scene = parsed.scene;
            this.syntaxErrors = [];
            this.preservedWarnings = parsed.warnings || [];
            this.syncState = parsed.status === 'warning' ? 'warning_preserved' : 'synced';
            this.lastGoodTikz = rawCode;

            // Đảm bảo selectedId còn hợp lệ
            if (this.selectedId && !this.scene.objects.some(o => o.id === this.selectedId) && !this.scene.coordinates.some(c => c.id === this.selectedId)) {
                this.selectedId = null;
            }

            if (pushHistory) {
                this.pushHistorySnapshot(rawCode);
            }
            if (fitViewport) {
                this.fitViewportToScene();
            }

            // Đồng bộ ngược lại form của Khối Thông Minh tương ứng
            this.syncSmartBlockInputsFromScene();

            this.renderConflictBanner();
            this.updateHeaderControlsUi();
            this.renderCanvas();
            this.renderInspector();
            this.updateStatusBadge();
            return true;
        },

        commitSceneChange({ pushHistory = true, clearGraphSpec = true } = {}) {
            if (this.syncState === 'error_locked' || !this.scene) return;
            if (clearGraphSpec) {
                // Nếu chỉnh trực tiếp trên Canvas, cập nhật DOM code từ scene
            }
            const nextCode = this.serializeSceneToTikz(this.scene);
            this.lastGoodTikz = nextCode;

            this._isSyncingFromCanvas = true;
            const textarea = document.getElementById('tikzStudioTextarea');
            if (textarea) textarea.value = nextCode;
            this._isSyncingFromCanvas = false;

            if (pushHistory) {
                this.pushHistorySnapshot(nextCode);
            }

            this.updateHeaderControlsUi();
            this.renderCanvas();
            this.renderInspector();
            this.updateStatusBadge();
        },

        pushHistorySnapshot(codeStr) {
            const clean = String(codeStr || '');
            if (this.historyIndex >= 0 && this.history[this.historyIndex] === clean) return;
            this.history = this.history.slice(0, this.historyIndex + 1);
            this.history.push(clean);
            if (this.history.length > 60) {
                this.history.shift();
            }
            this.historyIndex = this.history.length - 1;
            this.updateUndoRedoButtons();
        },

        undo() {
            if (this.historyIndex <= 0) return;
            this.historyIndex--;
            const target = this.history[this.historyIndex];
            const textarea = document.getElementById('tikzStudioTextarea');
            if (textarea) textarea.value = target;
            this.syncFromCodeText(target, { pushHistory: false, fitViewport: false });
            this.updateUndoRedoButtons();
        },

        redo() {
            if (this.historyIndex >= this.history.length - 1) return;
            this.historyIndex++;
            const target = this.history[this.historyIndex];
            const textarea = document.getElementById('tikzStudioTextarea');
            if (textarea) textarea.value = target;
            this.syncFromCodeText(target, { pushHistory: false, fitViewport: false });
            this.updateUndoRedoButtons();
        },

        restoreLastGoodCode() {
            if (!this.lastGoodTikz) return;
            const textarea = document.getElementById('tikzStudioTextarea');
            if (textarea) textarea.value = this.lastGoodTikz;
            this.syncFromCodeText(this.lastGoodTikz, { pushHistory: false, fitViewport: false });
        },

        updateUndoRedoButtons() {
            const btnUndo = document.getElementById('btnCanvasUndo');
            const btnRedo = document.getElementById('btnCanvasRedo');
            if (btnUndo) btnUndo.disabled = this.historyIndex <= 0;
            if (btnRedo) btnRedo.disabled = this.historyIndex >= this.history.length - 1;
        },

        /* ======================================================================
           3. HỆ QUY CHIẾU CANVAS OXY, LƯỚI TRỢ GIÚP & ZOOM / PAN
           ====================================================================== */

        getStageDimensions() {
            const stage = document.getElementById('tikzCanvasStage');
            if (!stage) return { width: 580, height: 430 };
            const w = Math.max(360, stage.clientWidth || 580);
            const h = Math.max(300, stage.clientHeight || 430);
            return { width: w, height: h };
        },

        getCanvasBounds() {
            const { width, height } = this.getStageDimensions();
            const halfW = (width / 2) / this.viewport.pxPerUnit;
            const halfH = (height / 2) / this.viewport.pxPerUnit;
            return {
                width, height,
                xMin: this.viewport.centerX - halfW,
                xMax: this.viewport.centerX + halfW,
                yMin: this.viewport.centerY - halfH,
                yMax: this.viewport.centerY + halfH
            };
        },

        getSceneBoundingBox() {
            if (!this.scene) return { xMin: -3, xMax: 4, yMin: -3, yMax: 4 };
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            const track = (x, y, rx = 0, ry = 0) => {
                if (!isFinite(x) || !isFinite(y)) return;
                minX = Math.min(minX, x - rx);
                maxX = Math.max(maxX, x + rx);
                minY = Math.min(minY, y - ry);
                maxY = Math.max(maxY, y + ry);
            };
            this.scene.coordinates.forEach(c => track(c.x, c.y));
            if (this.scene.showAxes && this.scene.axes) {
                track(this.scene.axes.xMin, 0);
                track(this.scene.axes.xMax, 0);
                track(0, this.scene.axes.yMin);
                track(0, this.scene.axes.yMax);
            }
            this.scene.objects.forEach(o => {
                if (o.type === 'bbt' && global.TikZRenderer && typeof global.TikZRenderer.buildVariationTableOxySpec === 'function') {
                    const spec = global.TikZRenderer.buildVariationTableOxySpec(this.serializeSceneToTikz({ ...this.scene, objects: [o] }));
                    track(spec.xMin, spec.yMin);
                    track(spec.xMax, spec.yMax);
                } else if (o.type === 'polyline' || o.type === 'polygon') {
                    o.pts.forEach(p => track(p.x, p.y));
                } else if (o.type === 'circle') {
                    track(o.cx, o.cy, o.r, o.r);
                } else if (o.type === 'ellipse' || o.type === 'arc') {
                    track(o.cx, o.cy, o.rx, o.ry);
                } else if (o.type === 'text' || o.type === 'fillCircle') {
                    track(o.x ?? o.cx, o.y ?? o.cy);
                } else if (o.type === 'bezier') {
                    track(o.p0.x, o.p0.y);
                    o.segs.forEach(s => { track(s.c1.x, s.c1.y); track(s.c2.x, s.c2.y); track(s.pEnd.x, s.pEnd.y); });
                }
            });
            if (!isFinite(minX)) {
                return { xMin: -3, xMax: 4, yMin: -2.5, yMax: 3.5 };
            }
            if (Math.abs(maxX - minX) < 1) { minX -= 2; maxX += 2; }
            if (Math.abs(maxY - minY) < 1) { minY -= 2; maxY += 2; }
            return { xMin: minX, xMax: maxX, yMin: minY, yMax: maxY };
        },

        fitViewportToScene() {
            const { width, height } = this.getStageDimensions();
            const box = (this.scene && this.scene.lockedBounds) ? this.scene.lockedBounds : this.getSceneBoundingBox();
            const spanX = Math.max(2, box.xMax - box.xMin);
            const spanY = Math.max(2, box.yMax - box.yMin);
            const padFactor = 0.78;
            const pxPerUnit = Math.max(20, Math.min(160, Math.min((width * padFactor) / spanX, (height * padFactor) / spanY)));
            this.viewport = {
                centerX: (box.xMin + box.xMax) / 2,
                centerY: (box.yMin + box.yMax) / 2,
                pxPerUnit
            };
            this.renderCanvas();
        },

        zoomBy(factor, pivotSvgPt = null) {
            const { width, height } = this.getStageDimensions();
            const oldPpu = this.viewport.pxPerUnit;
            const newPpu = Math.max(16, Math.min(220, oldPpu * factor));
            if (pivotSvgPt) {
                const mathX = this.viewport.centerX + (pivotSvgPt.x - width / 2) / oldPpu;
                const mathY = this.viewport.centerY - (pivotSvgPt.y - height / 2) / oldPpu;
                this.viewport.centerX = mathX - (pivotSvgPt.x - width / 2) / newPpu;
                this.viewport.centerY = mathY + (pivotSvgPt.y - height / 2) / newPpu;
            }
            this.viewport.pxPerUnit = newPpu;
            this.renderCanvas();
        },

        svgToMath(sx, sy) {
            const { width, height } = this.getStageDimensions();
            const ppu = this.viewport.pxPerUnit;
            return {
                x: this.viewport.centerX + (sx - width / 2) / ppu,
                y: this.viewport.centerY - (sy - height / 2) / ppu
            };
        },

        mathToSvg(mx, my) {
            const { width, height } = this.getStageDimensions();
            const ppu = this.viewport.pxPerUnit;
            return {
                sx: width / 2 + (mx - this.viewport.centerX) * ppu,
                sy: height / 2 - (my - this.viewport.centerY) * ppu
            };
        },

        snapPoint(mx, my, { ignoreCoordRef = null, ignoreObjId = null, ignorePt = null } = {}) {
            // 1. Ưu tiên bắt dính vào Đỉnh / Điểm mút có sẵn
            const allTargets = this.collectAllVertices({ ignoreCoordRef, ignoreObjId, ignorePt });
            const ppu = this.viewport.pxPerUnit;
            let nearest = null;
            let bestDist = SNAP_TOLERANCE_PX;
            for (const v of allTargets) {
                const pSvg = this.mathToSvg(mx, my);
                const vSvg = this.mathToSvg(v.x, v.y);
                const d = Math.hypot(pSvg.sx - vSvg.sx, pSvg.sy - vSvg.sy);
                if (d < bestDist) {
                    bestDist = d;
                    nearest = v;
                }
            }
            if (nearest) {
                return { x: nearest.x, y: nearest.y, snappedVertex: nearest };
            }

            // 2. Bắt dính vào lưới bước snapStep
            if (this.snapStep > 0) {
                const inv = 1 / this.snapStep;
                return {
                    x: Number((Math.round(mx * inv) / inv).toFixed(3)),
                    y: Number((Math.round(my * inv) / inv).toFixed(3)),
                    snappedVertex: null
                };
            }
            return { x: Number(mx.toFixed(2)), y: Number(my.toFixed(2)), snappedVertex: null };
        },

        collectAllVertices({ ignoreCoordRef = null, ignoreObjId = null, ignorePt = null } = {}) {
            if (!this.scene) return [];
            const pts = [];
            const shouldSkipPt = (x, y) => ignorePt && Math.hypot(x - ignorePt.x, y - ignorePt.y) < POINT_MATCH_TOL;

            this.scene.coordinates.forEach(c => {
                if (ignoreCoordRef && c.name === ignoreCoordRef) return;
                if (shouldSkipPt(c.x, c.y)) return;
                pts.push({ x: c.x, y: c.y, ref: c.name });
            });
            this.scene.objects.forEach(o => {
                if (ignoreObjId && o.id === ignoreObjId) return;
                if (o.type === 'polyline' || o.type === 'polygon') {
                    o.pts.forEach(p => {
                        if (!p.ref && !shouldSkipPt(p.x, p.y) && !pts.some(q => Math.hypot(q.x - p.x, q.y - p.y) < POINT_MATCH_TOL)) {
                            pts.push({ x: p.x, y: p.y, ref: null });
                        }
                    });
                } else if ((o.type === 'circle' || o.type === 'ellipse') && !o.centerRef) {
                    if (!shouldSkipPt(o.cx, o.cy) && !pts.some(q => Math.hypot(q.x - o.cx, q.y - o.cy) < POINT_MATCH_TOL)) {
                        pts.push({ x: o.cx, y: o.cy, ref: null });
                    }
                }
            });
            return pts;
        },

        renderGridLayerSvg(bounds) {
            if (!this.showEditorGrid || this.studentPreviewMode) return '';
            const { width, height, xMin, xMax, yMin, yMax } = bounds;
            const ppu = this.viewport.pxPerUnit;

            const step = ppu >= 70 ? 0.5 : (ppu <= 25 ? 2 : 1);
            const minorStep = step / 2;

            const parts = [];
            // Lưới phụ mờ
            const startXMin = Math.floor(xMin / minorStep) * minorStep;
            for (let gx = startXMin; gx <= xMax; gx += minorStep) {
                const { sx } = this.mathToSvg(gx, 0);
                const isMajor = Math.abs(Math.round(gx) - gx) < 1e-4;
                parts.push(`<line x1="${sx.toFixed(1)}" y1="0" x2="${sx.toFixed(1)}" y2="${height}" stroke="${isMajor ? '#CBD5E1' : '#F1F5F9'}" stroke-width="${isMajor ? 1 : 0.75}"/>`);
            }
            const startYMin = Math.floor(yMin / minorStep) * minorStep;
            for (let gy = startYMin; gy <= yMax; gy += minorStep) {
                const { sy } = this.mathToSvg(0, gy);
                const isMajor = Math.abs(Math.round(gy) - gy) < 1e-4;
                parts.push(`<line x1="0" y1="${sy.toFixed(1)}" x2="${width}" y2="${sy.toFixed(1)}" stroke="${isMajor ? '#CBD5E1' : '#F1F5F9'}" stroke-width="${isMajor ? 1 : 0.75}"/>`);
            }

            // Trục Oxy trợ giúp mờ (chỉ hiện trong Editor)
            const origin = this.mathToSvg(0, 0);
            if (origin.sy >= -20 && origin.sy <= height + 20) {
                parts.push(`<line x1="0" y1="${origin.sy.toFixed(1)}" x2="${width}" y2="${origin.sy.toFixed(1)}" stroke="#93C5FD" stroke-width="1.35" stroke-dasharray="4,2"/>`);
                parts.push(`<text x="${width - 14}" y="${Math.max(14, Math.min(height - 6, origin.sy - 5)).toFixed(1)}" fill="#3B82F6" font-size="11" font-weight="700">x</text>`);
            }
            if (origin.sx >= -20 && origin.sx <= width + 20) {
                parts.push(`<line x1="${origin.sx.toFixed(1)}" y1="0" x2="${origin.sx.toFixed(1)}" y2="${height}" stroke="#FCA5A5" stroke-width="1.35" stroke-dasharray="4,2"/>`);
                parts.push(`<text x="${Math.max(8, Math.min(width - 16, origin.sx + 6)).toFixed(1)}" y="14" fill="#EF4444" font-size="11" font-weight="700">y</text>`);
            }

            // Nhãn số nguyên dọc theo trục hoặc mép
            const labelY = Math.max(12, Math.min(height - 6, origin.sy + 13));
            const labelX = Math.max(6, Math.min(width - 20, origin.sx - 12));
            const intStartX = Math.ceil(xMin);
            for (let ix = intStartX; ix <= Math.floor(xMax); ix++) {
                if (ix === 0) continue;
                const { sx } = this.mathToSvg(ix, 0);
                parts.push(`<text x="${sx.toFixed(1)}" y="${labelY.toFixed(1)}" fill="#94A3B8" font-size="10" text-anchor="middle" style="pointer-events:none; user-select:none;">${ix}</text>`);
            }
            const intStartY = Math.ceil(yMin);
            for (let iy = intStartY; iy <= Math.floor(yMax); iy++) {
                if (iy === 0) continue;
                const { sy } = this.mathToSvg(0, iy);
                parts.push(`<text x="${labelX.toFixed(1)}" y="${(sy + 3).toFixed(1)}" fill="#94A3B8" font-size="10" text-anchor="end" style="pointer-events:none; user-select:none;">${iy}</text>`);
            }

            return `<g class="editor-grid-layer" style="pointer-events:none;">${parts.join('')}</g>`;
        },

        /* ======================================================================
           4. RENDER CANVAS TỔNG HỢP + LỚP TƯƠNG TÁC (HANDLES)
           ====================================================================== */

        renderCanvas() {
            const stage = document.getElementById('tikzCanvasStage');
            if (!stage) return;

            const currentCode = document.getElementById('tikzStudioTextarea')?.value || '';
            const R = global.TikZRenderer;

            // Chế độ xem trước y hệt học sinh (tắt lưới, tắt handles, auto-crop)
            if (this.studentPreviewMode) {
                const studentSvg = (R && R.parseTikzToSvg) ? R.parseTikzToSvg(currentCode) : '';
                stage.innerHTML = `
                    <div style="width:100%; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:18px; background:#E2E8F0; overflow:auto;">
                        <div style="background:#FFFFFF; padding:18px 22px; border-radius:12px; border:1px solid #CBD5E1; box-shadow:0 8px 24px rgba(15,23,42,0.08);">
                            ${studentSvg || '<span style="color:#64748B;font-size:0.85rem;">(Hình trống)</span>'}
                        </div>
                        <div style="margin-top:8px; font-size:0.74rem; color:#475569; font-weight:700;">
                            Chế độ Xem như học sinh (Đang ẩn lưới Oxy &amp; tay nắm chỉnh sửa)
                        </div>
                    </div>
                `;
                return;
            }

            const bounds = this.getCanvasBounds();
            const gridHtml = this.renderGridLayerSvg(bounds);

            let artworkInner = '';
            const codeToRender = this.syncState === 'error_locked' ? this.lastGoodTikz : currentCode;
            if (R && typeof R.renderUnifiedTikz === 'function') {
                const meta = R.renderUnifiedTikz(codeToRender, {
                    width: bounds.width,
                    height: bounds.height,
                    fixedBounds: bounds,
                    padding: 0,
                    hideBackground: true,
                    allowEmpty: true,
                    returnMeta: true
                });
                if (meta && meta.svg) {
                    artworkInner = meta.svg;
                }
            }

            // Trích xuất thẻ <svg> con hoặc ghép layer trực tiếp
            const overlayHtml = this.renderInteractionOverlaySvg(bounds);
            const ro = this.refOverlay || {};
            const refLayerStyle = (ro.url && ro.enabled)
                ? 'position:absolute; inset:0; pointer-events:none; overflow:hidden; display:flex; align-items:center; justify-content:center;'
                : 'display:none; position:absolute; inset:0; pointer-events:none; overflow:hidden; align-items:center; justify-content:center;';
            const refImgTag = ro.url
                ? `<img id="tikzRefOverlayImg" src="${escapeHtml(ro.url)}" alt="Ảnh nền tham chiếu" style="max-width:82%; max-height:82%; object-fit:contain; opacity:${ro.opacity ?? 0.35}; transform:translate(${(ro.offsetX || 0).toFixed(1)}px, ${(ro.offsetY || 0).toFixed(1)}px) scale(${ro.scale ?? 1}); transform-origin:center center; user-select:none; pointer-events:none;" />`
                : '';
            const cursorStyle = (ro.enabled && ro.moveMode)
                ? 'grab'
                : (this.activeTool === 'select' ? 'default' : 'crosshair');

            stage.innerHTML = `
                <div style="position:relative; width:100%; height:100%; overflow:hidden; background:#FFFFFF;">
                    <div id="tikzRefOverlayLayer" style="${refLayerStyle}">
                        ${refImgTag}
                    </div>
                    <svg id="tikzInteractiveGridSvg" width="${bounds.width}" height="${bounds.height}" viewBox="0 0 ${bounds.width} ${bounds.height}" style="position:absolute; inset:0; pointer-events:none;">
                        ${gridHtml}
                    </svg>
                    <div id="tikzArtworkWrapper" style="position:absolute; inset:0; pointer-events:none;">
                        ${artworkInner}
                    </div>
                    <svg id="tikzInteractiveOverlaySvg" width="${bounds.width}" height="${bounds.height}" viewBox="0 0 ${bounds.width} ${bounds.height}" style="position:absolute; inset:0; touch-action:none; user-select:none; cursor:${cursorStyle};">
                        ${overlayHtml}
                    </svg>
                </div>
            `;
        },

        renderInteractionOverlaySvg(bounds) {
            if (!this.scene || this.syncState === 'error_locked') return '';
            const out = [];
            const selId = this.selectedId;

            // 1. Highlight hình đang được chọn & hiển thị vùng bấm hit-target trong suốt cho mọi đối tượng
            this.scene.objects.forEach(o => {
                const isSel = o.id === selId;
                if (o.type === 'polyline' || o.type === 'polygon') {
                    const ptsList = o.isCycle ? o.pts.concat([o.pts[0]]) : o.pts;
                    const ptsStr = ptsList.map(p => {
                        const s = this.mathToSvg(p.x, p.y);
                        return `${s.sx.toFixed(1)},${s.sy.toFixed(1)}`;
                    }).join(' ');
                    if (isSel) {
                        out.push(`<polyline points="${ptsStr}" fill="none" stroke="#3B82F6" stroke-opacity="0.38" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;"/>`);
                    }
                    // Hit area
                    out.push(`<polyline data-role="object" data-obj-id="${o.id}" points="${ptsStr}" fill="none" stroke="transparent" stroke-width="14" style="cursor:move;"/>`);

                    // Nếu có nhãn trên đoạn (midway/pos), vẽ tay nắm nhãn kéo được
                    if (o.label && o.pts.length >= 2) {
                        const pA = o.pts[o.pts.length - 2], pB = o.pts[o.pts.length - 1];
                        const t = o.labelMode === 'end' ? 1 : (o.labelMode === 'pos' ? (o.labelPosVal ?? 0.5) : 0.5);
                        const mx = pA.x + t * (pB.x - pA.x);
                        const my = pA.y + t * (pB.y - pA.y);
                        const ms = this.mathToSvg(mx, my);
                        const off = global.TikZRenderer ? global.TikZRenderer.resolveAnchorOffset(o.labelAnchor || 'below', 'below') : { dx: 0, dy: 14 };
                        const hx = ms.sx + off.dx, hy = ms.sy + off.dy - 4;
                        if (isSel) {
                            out.push(`<line x1="${ms.sx.toFixed(1)}" y1="${ms.sy.toFixed(1)}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#7C3AED" stroke-dasharray="3,2" stroke-width="1.2" style="pointer-events:none;"/>`);
                        }
                        out.push(`<rect data-role="poly-label" data-obj-id="${o.id}" x="${(hx - 12).toFixed(1)}" y="${(hy - 10).toFixed(1)}" width="24" height="20" rx="5" fill="${isSel ? '#7C3AED' : 'transparent'}" fill-opacity="${isSel ? '0.18' : '0'}" stroke="${isSel ? '#7C3AED' : 'transparent'}" stroke-width="1.2" style="cursor:grab;"/>`);
                    }
                } else if (o.type === 'circle') {
                    const cs = this.mathToSvg(o.cx, o.cy);
                    const rPx = o.r * this.viewport.pxPerUnit;
                    if (isSel) {
                        out.push(`<circle cx="${cs.sx.toFixed(1)}" cy="${cs.sy.toFixed(1)}" r="${rPx.toFixed(1)}" fill="none" stroke="#3B82F6" stroke-opacity="0.35" stroke-width="7" style="pointer-events:none;"/>`);
                    }
                    out.push(`<circle data-role="object" data-obj-id="${o.id}" cx="${cs.sx.toFixed(1)}" cy="${cs.sy.toFixed(1)}" r="${rPx.toFixed(1)}" fill="none" stroke="transparent" stroke-width="14" style="cursor:move;"/>`);

                    // Tay nắm chỉnh bán kính r (chỉ hiện khi hover hoặc đang chọn)
                    if (isSel || this.activeTool === 'select') {
                        const rHandle = this.mathToSvg(o.cx + o.r, o.cy);
                        out.push(`<rect class="tikz-vertex-handle${isSel ? ' is-active' : ''}" data-role="radius-r" data-obj-id="${o.id}" x="${(rHandle.sx - 5).toFixed(1)}" y="${(rHandle.sy - 5).toFixed(1)}" width="10" height="10" rx="2" fill="#F59E0B" stroke="#FFFFFF" stroke-width="1.5" style="cursor:ew-resize;"/>`);
                    }
                } else if (o.type === 'ellipse') {
                    const cs = this.mathToSvg(o.cx, o.cy);
                    const rxPx = o.rx * this.viewport.pxPerUnit;
                    const ryPx = o.ry * this.viewport.pxPerUnit;
                    if (isSel) {
                        out.push(`<ellipse cx="${cs.sx.toFixed(1)}" cy="${cs.sy.toFixed(1)}" rx="${rxPx.toFixed(1)}" ry="${ryPx.toFixed(1)}" fill="none" stroke="#3B82F6" stroke-opacity="0.35" stroke-width="7" style="pointer-events:none;"/>`);
                    }
                    out.push(`<ellipse data-role="object" data-obj-id="${o.id}" cx="${cs.sx.toFixed(1)}" cy="${cs.sy.toFixed(1)}" rx="${rxPx.toFixed(1)}" ry="${ryPx.toFixed(1)}" fill="none" stroke="transparent" stroke-width="14" style="cursor:move;"/>`);

                    // Tay nắm bán trục rx và ry (chỉ hiện khi hover hoặc đang chọn)
                    const rxH = this.mathToSvg(o.cx + o.rx, o.cy);
                    const ryH = this.mathToSvg(o.cx, o.cy + o.ry);
                    out.push(`<rect class="tikz-vertex-handle${isSel ? ' is-active' : ''}" data-role="radius-rx" data-obj-id="${o.id}" x="${(rxH.sx - 5).toFixed(1)}" y="${(rxH.sy - 5).toFixed(1)}" width="10" height="10" rx="2" fill="#F59E0B" stroke="#FFFFFF" stroke-width="1.5" style="cursor:ew-resize;"/>`);
                    out.push(`<rect class="tikz-vertex-handle${isSel ? ' is-active' : ''}" data-role="radius-ry" data-obj-id="${o.id}" x="${(ryH.sx - 5).toFixed(1)}" y="${(ryH.sy - 5).toFixed(1)}" width="10" height="10" rx="2" fill="#F59E0B" stroke="#FFFFFF" stroke-width="1.5" style="cursor:ns-resize;"/>`);
                } else if (o.type === 'arc') {
                    const cs = this.mathToSvg(o.cx, o.cy);
                    out.push(`<circle data-role="object" data-obj-id="${o.id}" cx="${cs.sx.toFixed(1)}" cy="${cs.sy.toFixed(1)}" r="10" fill="${isSel ? '#3B82F6' : '#94A3B8'}" fill-opacity="0.25" stroke="${isSel ? '#2563EB' : '#64748B'}" stroke-width="1.5" style="cursor:move;"/>`);
                } else if (o.type === 'text') {
                    const ps = this.mathToSvg(o.x, o.y);
                    const off = global.TikZRenderer ? global.TikZRenderer.resolveAnchorOffset(o.anchor || '', '') : { dx: 0, dy: 5 };
                    const hx = ps.sx + off.dx, hy = ps.sy + off.dy - 4;
                    if (isSel) {
                        out.push(`<line x1="${ps.sx.toFixed(1)}" y1="${ps.sy.toFixed(1)}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#7C3AED" stroke-dasharray="3,2" stroke-width="1.2" style="pointer-events:none;"/>`);
                    }
                    out.push(`<rect data-role="text-label" data-obj-id="${o.id}" x="${(hx - 13).toFixed(1)}" y="${(hy - 11).toFixed(1)}" width="26" height="22" rx="6" fill="${isSel ? '#7C3AED' : '#6366F1'}" fill-opacity="${isSel ? '0.24' : '0.07'}" stroke="${isSel ? '#7C3AED' : 'transparent'}" stroke-width="1.5" style="cursor:grab;"/>`);
                } else if (o.type === 'formulaPlot') {
                    const R = global.TikZRenderer;
                    const fn = R && typeof R.compileTikzExpression === 'function' ? R.compileTikzExpression(o.expr) : null;
                    if (fn) {
                        const dMin = o.domainMin !== null && isFinite(o.domainMin) ? o.domainMin : bounds.xMin;
                        const dMax = o.domainMax !== null && isFinite(o.domainMax) ? o.domainMax : bounds.xMax;
                        const steps = Math.max(40, Math.min(180, o.samples || 100));
                        const dxStep = (dMax - dMin) / steps;
                        const ySpan = Math.max(2, bounds.yMax - bounds.yMin);
                        const yLimMin = bounds.yMin - 2;
                        const yLimMax = bounds.yMax + 2;
                        const segs = [];
                        let curSeg = [];
                        let prevY = null;
                        for (let i = 0; i <= steps; i++) {
                            const xv = dMin + i * dxStep;
                            let yv;
                            try { yv = fn(xv); } catch (_) { yv = NaN; }
                            const ok = typeof yv === 'number' && isFinite(yv) && yv >= yLimMin && yv <= yLimMax;
                            const jump = ok && prevY !== null && Math.abs(yv - prevY) > ySpan * 0.85;
                            if (!ok || jump) {
                                if (curSeg.length >= 2) segs.push(curSeg);
                                curSeg = [];
                            }
                            if (ok) {
                                const s = this.mathToSvg(xv, yv);
                                curSeg.push(`${s.sx.toFixed(1)},${s.sy.toFixed(1)}`);
                                prevY = yv;
                            } else {
                                prevY = null;
                            }
                        }
                        if (curSeg.length >= 2) segs.push(curSeg);

                        segs.forEach((ptList) => {
                            const pStr = ptList.join(' ');
                            if (isSel) {
                                out.push(`<polyline points="${pStr}" fill="none" stroke="#3B82F6" stroke-opacity="0.38" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;"/>`);
                            }
                            out.push(`<polyline data-role="object" data-obj-id="${o.id}" points="${pStr}" fill="none" stroke="transparent" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" style="cursor:pointer;"/>`);
                        });
                    }
                } else if (o.type === 'bezier' && o.p0 && Array.isArray(o.segs) && o.segs.length > 0) {
                    const p0s = this.mathToSvg(o.p0.x, o.p0.y);
                    let dStr = `M ${p0s.sx.toFixed(1)},${p0s.sy.toFixed(1)}`;
                    o.segs.forEach((seg) => {
                        const c1s = this.mathToSvg(seg.c1.x, seg.c1.y);
                        const c2s = this.mathToSvg(seg.c2.x, seg.c2.y);
                        const es = this.mathToSvg(seg.pEnd.x, seg.pEnd.y);
                        dStr += ` C ${c1s.sx.toFixed(1)},${c1s.sy.toFixed(1)} ${c2s.sx.toFixed(1)},${c2s.sy.toFixed(1)} ${es.sx.toFixed(1)},${es.sy.toFixed(1)}`;
                    });
                    if (isSel) {
                        out.push(`<path d="${dStr}" fill="none" stroke="#3B82F6" stroke-opacity="0.38" stroke-width="8" stroke-linecap="round" style="pointer-events:none;"/>`);
                    }
                    out.push(`<path data-role="object" data-obj-id="${o.id}" d="${dStr}" fill="none" stroke="transparent" stroke-width="14" stroke-linecap="round" style="cursor:move;"/>`);
                } else if (o.type === 'coordPlot' && Array.isArray(o.pts) && o.pts.length >= 2) {
                    const ptsStr = o.pts.map(p => {
                        const s = this.mathToSvg(p.x, p.y);
                        return `${s.sx.toFixed(1)},${s.sy.toFixed(1)}`;
                    }).join(' ');
                    if (isSel) {
                        out.push(`<polyline points="${ptsStr}" fill="none" stroke="#3B82F6" stroke-opacity="0.38" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;"/>`);
                    }
                    out.push(`<polyline data-role="object" data-obj-id="${o.id}" points="${ptsStr}" fill="none" stroke="transparent" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" style="cursor:move;"/>`);
                }
            });

            // 2. Nút đỉnh GeoGebra (chỉ hiện màu xanh khi hover vào điểm hoặc khi đang chọn đỉnh/hình)
            const drawnVertices = [];
            this.scene.coordinates.forEach(c => {
                const s = this.mathToSvg(c.x, c.y);
                const isSel = c.id === selId;
                drawnVertices.push({ x: c.x, y: c.y });
                out.push(`<circle class="tikz-vertex-handle${isSel ? ' is-active' : ''}" data-role="vertex" data-coord-id="${c.id}" data-coord-name="${escapeHtml(c.name)}" data-vx="${c.x}" data-vy="${c.y}" cx="${s.sx.toFixed(1)}" cy="${s.sy.toFixed(1)}" r="6.5" fill="#2563EB" stroke="#FFFFFF" stroke-width="2" style="cursor:grab;"/>`);
            });
            this.scene.objects.forEach(o => {
                const isObjSel = o.id === selId;
                if (o.type === 'polyline' || o.type === 'polygon') {
                    o.pts.forEach((p, pIdx) => {
                        if (p.ref || drawnVertices.some(v => Math.hypot(v.x - p.x, v.y - p.y) < POINT_MATCH_TOL)) return;
                        drawnVertices.push({ x: p.x, y: p.y });
                        const s = this.mathToSvg(p.x, p.y);
                        out.push(`<circle class="tikz-vertex-handle${isObjSel ? ' is-active' : ''}" data-role="vertex" data-obj-id="${o.id}" data-pt-idx="${pIdx}" data-vx="${p.x}" data-vy="${p.y}" cx="${s.sx.toFixed(1)}" cy="${s.sy.toFixed(1)}" r="6.5" fill="#0EA5E9" stroke="#FFFFFF" stroke-width="1.6" style="cursor:grab;"/>`);
                    });
                } else if ((o.type === 'circle' || o.type === 'ellipse') && !o.centerRef) {
                    if (!drawnVertices.some(v => Math.hypot(v.x - o.cx, v.y - o.cy) < POINT_MATCH_TOL)) {
                        drawnVertices.push({ x: o.cx, y: o.cy });
                        const s = this.mathToSvg(o.cx, o.cy);
                        out.push(`<circle class="tikz-vertex-handle${isObjSel ? ' is-active' : ''}" data-role="vertex" data-obj-id="${o.id}" data-center="1" data-vx="${o.cx}" data-vy="${o.cy}" cx="${s.sx.toFixed(1)}" cy="${s.sy.toFixed(1)}" r="6.5" fill="#0EA5E9" stroke="#FFFFFF" stroke-width="1.6" style="cursor:grab;"/>`);
                    }
                }
            });

            // 3. Tay nắm điểm mốc của Khối Spline nếu đang mở Smart Block Spline
            if (this.rightTab === 'smart' && this.activeSmartBlock === 'spline' && typeof global.splinePointsState !== 'undefined' && Array.isArray(global.splinePointsState)) {
                global.splinePointsState.forEach((pt, idx) => {
                    const s = this.mathToSvg(pt.x, pt.y);
                    const col = pt.role === 'extrema' ? '#2563EB' : (pt.role === 'endpoint' ? '#D97706' : '#10B981');
                    out.push(`<circle data-role="spline-pt" data-spline-idx="${idx}" cx="${s.sx.toFixed(1)}" cy="${s.sy.toFixed(1)}" r="10" fill="${col}" fill-opacity="0.18" style="cursor:grab;"/>`);
                    out.push(`<circle data-role="spline-pt" data-spline-idx="${idx}" cx="${s.sx.toFixed(1)}" cy="${s.sy.toFixed(1)}" r="5.8" fill="${col}" stroke="#FFFFFF" stroke-width="2" style="cursor:grab;"/>`);
                });
            }

            // 4. Xem trước hình đang vẽ (segment/arrow/polygon/circle/ellipse) & vòng bắt dính Vertex Snap
            if (this.drawingState) {
                const ds = this.drawingState;
                const cur = this.hoverMathPt || ds.startPt;
                const p1 = this.mathToSvg(ds.startPt.x, ds.startPt.y);
                const p2 = this.mathToSvg(cur.x, cur.y);
                if (ds.tool === 'segment' || ds.tool === 'arrow') {
                    out.push(`<line x1="${p1.sx.toFixed(1)}" y1="${p1.sy.toFixed(1)}" x2="${p2.sx.toFixed(1)}" y2="${p2.sy.toFixed(1)}" stroke="#2563EB" stroke-width="2" stroke-dasharray="5,3" style="pointer-events:none;"/>`);
                } else if (ds.tool === 'polygon' && ds.pts && ds.pts.length > 0) {
                    const svgPts = ds.pts.map(pt => this.mathToSvg(pt.x, pt.y));
                    const dStr = svgPts.map(s => `${s.sx.toFixed(1)},${s.sy.toFixed(1)}`).join(' ') + ` ${p2.sx.toFixed(1)},${p2.sy.toFixed(1)}`;
                    out.push(`<polyline points="${dStr}" fill="none" stroke="#2563EB" stroke-width="2" stroke-dasharray="5,3" style="pointer-events:none;"/>`);
                    svgPts.forEach((s, i) => {
                        out.push(`<circle cx="${s.sx.toFixed(1)}" cy="${s.sy.toFixed(1)}" r="${i === 0 ? 7 : 4}" fill="${i === 0 ? '#10B981' : '#2563EB'}" stroke="#FFFFFF" stroke-width="1.5" style="pointer-events:none;"/>`);
                    });
                } else if (ds.tool === 'circle') {
                    const r = Math.max(0.2, Math.hypot(cur.x - ds.startPt.x, cur.y - ds.startPt.y));
                    out.push(`<circle cx="${p1.sx.toFixed(1)}" cy="${p1.sy.toFixed(1)}" r="${(r * this.viewport.pxPerUnit).toFixed(1)}" fill="#3B82F6" fill-opacity="0.08" stroke="#2563EB" stroke-width="2" stroke-dasharray="5,3" style="pointer-events:none;"/>`);
                } else if (ds.tool === 'ellipse') {
                    const rx = Math.max(0.2, Math.abs(cur.x - ds.startPt.x));
                    const ry = Math.max(0.2, Math.abs(cur.y - ds.startPt.y));
                    out.push(`<ellipse cx="${p1.sx.toFixed(1)}" cy="${p1.sy.toFixed(1)}" rx="${(rx * this.viewport.pxPerUnit).toFixed(1)}" ry="${(ry * this.viewport.pxPerUnit).toFixed(1)}" fill="#3B82F6" fill-opacity="0.08" stroke="#2563EB" stroke-width="2" stroke-dasharray="5,3" style="pointer-events:none;"/>`);
                }
            }

            if (this.snappedVertex) {
                const vs = this.mathToSvg(this.snappedVertex.x, this.snappedVertex.y);
                out.push(`<circle cx="${vs.sx.toFixed(1)}" cy="${vs.sy.toFixed(1)}" r="10" fill="none" stroke="#10B981" stroke-width="2" style="pointer-events:none;"/>`);
            }

            return out.join('\n');
        },

        /* ======================================================================
           5. XỬ LÝ SỰ KIỆN CHUỘT, KÉO-THẢ LIÊN KẾT GEOGEBRA & CÔNG CỤ VẼ
           ====================================================================== */

        bindCanvasEventsOnce() {
            if (this._listenersBound) return;
            this._listenersBound = true;

            const stage = document.getElementById('tikzCanvasStage');
            if (!stage) return;

            if (typeof ResizeObserver !== 'undefined' && !this._resizeObserver) {
                this._resizeObserver = new ResizeObserver(() => {
                    if (document.getElementById('tikzStudioModal')?.classList.contains('active')) {
                        this.renderCanvas();
                    }
                });
                this._resizeObserver.observe(stage);
            }

            stage.addEventListener('wheel', (e) => {
                e.preventDefault();
                const rect = stage.getBoundingClientRect();
                const factor = e.deltaY < 0 ? 1.12 : 0.89;
                this.zoomBy(factor, { x: e.clientX - rect.left, y: e.clientY - rect.top });
            }, { passive: false });

            stage.addEventListener('mousemove', (e) => {
                if (this.isDragging || this.studentPreviewMode) return;
                const rect = stage.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;
                const rawM = this.svgToMath(sx, sy);
                const snapped = this.snapPoint(rawM.x, rawM.y);
                this.hoverMathPt = { x: snapped.x, y: snapped.y };
                this.snappedVertex = snapped.snappedVertex;
                this.updateCoordHud(snapped.x, snapped.y);

                if (this.drawingState) {
                    this.renderCanvas();
                } else {
                    // Chỉ cập nhật snap indicator nhẹ nhàng nếu công cụ vẽ đang bật
                    if (this.activeTool !== 'select') this.renderCanvas();
                }
            });

            stage.addEventListener('mouseleave', () => {
                this.hoverMathPt = null;
                this.snappedVertex = null;
                this.updateCoordHud(null, null);
            });

            stage.addEventListener('dblclick', (e) => {
                if (this.drawingState && this.drawingState.tool === 'polygon') {
                    this.finishPolygonTool(false);
                }
            });

            stage.addEventListener('pointerdown', (e) => this.handleCanvasPointerDown(e));

            global.addEventListener('keydown', (e) => {
                const modal = document.getElementById('tikzStudioModal');
                if (!modal || !modal.classList.contains('active')) return;
                const tag = (document.activeElement?.tagName || '').toUpperCase();
                const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !inField) {
                    e.preventDefault();
                    if (e.shiftKey) this.redo();
                    else this.undo();
                    return;
                }
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !inField) {
                    e.preventDefault();
                    this.redo();
                    return;
                }
                if (inField) return;

                if (e.key === 'Delete' || e.key === 'Backspace') {
                    if (this.selectedId) {
                        e.preventDefault();
                        this.deleteSelected();
                    }
                } else if (e.key === 'Escape') {
                    if (this.refOverlay && this.refOverlay.moveMode) {
                        this.setRefOverlayMoveMode(false);
                        return;
                    }
                    if (this.drawingState) {
                        if (this.drawingState.tool === 'polygon' && this.drawingState.pts.length >= 2) {
                            this.finishPolygonTool(false);
                        } else {
                            this.drawingState = null;
                            this.renderCanvas();
                        }
                    } else {
                        this.setTool('select');
                        this.selectedId = null;
                        this.renderCanvas();
                        this.renderInspector();
                    }
                } else if (e.key === 'Enter' && this.drawingState && this.drawingState.tool === 'polygon') {
                    this.finishPolygonTool(false);
                }
            });
        },

        handleCanvasPointerDown(e) {
            if (this.studentPreviewMode) return;
            if (this.refOverlay && this.refOverlay.enabled && this.refOverlay.moveMode) {
                this.startRefOverlayDrag(e);
                return;
            }
            const stage = document.getElementById('tikzCanvasStage');
            if (!stage) return;

            const rect = stage.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;

            // Nút chuột giữa hoặc giữ Space -> Pan Canvas
            if (e.button === 1 || e.shiftKey && this.activeTool === 'select' && e.target.id === 'tikzInteractiveOverlaySvg') {
                this.startPanDrag(e);
                return;
            }

            if (this.syncState === 'error_locked') {
                return;
            }

            const target = e.target;
            const role = target?.dataset?.role;

            // 1. Khi công cụ là Select: ưu tiên kéo Handles / Đối tượng / Pan nền trống
            if (this.activeTool === 'select') {
                if (role === 'spline-pt') {
                    this.startSplinePointDrag(e, parseInt(target.dataset.splineIdx, 10));
                    return;
                }
                if (role === 'vertex') {
                    this.startVertexDrag(e, target.dataset);
                    return;
                }
                if (role === 'radius-r' || role === 'radius-rx' || role === 'radius-ry') {
                    this.startRadiusDrag(e, target.dataset.objId, role);
                    return;
                }
                if (role === 'text-label' || role === 'poly-label') {
                    this.startLabelDrag(e, target.dataset.objId, role);
                    return;
                }
                if (role === 'object') {
                    this.startObjectBodyDrag(e, target.dataset.objId);
                    return;
                }
                // Click vùng trống -> Bỏ chọn & cho phép kéo Pan màn hình
                this.selectedId = null;
                this.renderInspector();
                this.startPanDrag(e);
                return;
            }

            // 2. Các công cụ vẽ tạo mới đối tượng trên hệ Oxy
            const rawM = this.svgToMath(sx, sy);
            const snapped = this.snapPoint(rawM.x, rawM.y);

            if (this.activeTool === 'point') {
                this.createPointAt(snapped.x, snapped.y);
                return;
            }
            if (this.activeTool === 'text') {
                this.createTextAt(snapped.x, snapped.y);
                return;
            }
            if (this.activeTool === 'segment' || this.activeTool === 'arrow') {
                if (!this.drawingState) {
                    this.drawingState = {
                        tool: this.activeTool,
                        startPt: snapped.snappedVertex ? { ...snapped.snappedVertex } : { ref: null, x: snapped.x, y: snapped.y }
                    };
                    this.renderCanvas();
                } else {
                    const p1 = this.drawingState.startPt;
                    const p2 = snapped.snappedVertex ? { ...snapped.snappedVertex } : { ref: null, x: snapped.x, y: snapped.y };
                    if (Math.hypot(p2.x - p1.x, p2.y - p1.y) > 0.05) {
                        const newObj = {
                            id: makeId('line'),
                            type: 'polyline',
                            pts: [p1, p2],
                            isCycle: false,
                            dashed: !!this.drawDefaults.dashed,
                            dotted: !!this.drawDefaults.dotted,
                            arrow: this.activeTool === 'arrow' ? 'end' : 'none',
                            color: this.drawDefaults.color || '#0F172A',
                            strokeWidth: Number(this.drawDefaults.strokeWidth) || 1.5,
                            label: '',
                            labelMode: 'midway',
                            labelPosVal: 0.5,
                            labelAnchor: 'below'
                        };
                        this.scene.objects.push(newObj);
                        this.selectedId = newObj.id;
                        this.drawingState = null;
                        this.commitSceneChange();
                    }
                }
                return;
            }
            if (this.activeTool === 'polygon') {
                const pt = snapped.snappedVertex ? { ...snapped.snappedVertex } : { ref: null, x: snapped.x, y: snapped.y };
                if (!this.drawingState) {
                    this.drawingState = { tool: 'polygon', startPt: pt, pts: [pt] };
                } else {
                    const first = this.drawingState.pts[0];
                    if (this.drawingState.pts.length >= 3 && Math.hypot(pt.x - first.x, pt.y - first.y) < 0.25) {
                        this.finishPolygonTool(true);
                        return;
                    }
                    this.drawingState.pts.push(pt);
                    this.drawingState.startPt = pt;
                }
                this.renderCanvas();
                return;
            }
            if (this.activeTool === 'circle' || this.activeTool === 'ellipse') {
                const pt = snapped.snappedVertex ? { ...snapped.snappedVertex } : { ref: null, x: snapped.x, y: snapped.y };
                if (!this.drawingState) {
                    this.drawingState = { tool: this.activeTool, startPt: pt };
                    this.renderCanvas();
                } else {
                    const c = this.drawingState.startPt;
                    if (this.activeTool === 'circle') {
                        const r = Math.max(0.3, Number(Math.hypot(pt.x - c.x, pt.y - c.y).toFixed(2)));
                        const newCir = {
                            id: makeId('cir'), type: 'circle', centerRef: c.ref, cx: c.x, cy: c.y,
                            r, unit: '',
                            dashed: !!this.drawDefaults.dashed,
                            dotted: !!this.drawDefaults.dotted,
                            color: this.drawDefaults.color || '#0F172A',
                            strokeWidth: Number(this.drawDefaults.strokeWidth) || 1.5
                        };
                        this.scene.objects.push(newCir);
                        this.selectedId = newCir.id;
                    } else {
                        const rx = Math.max(0.3, Number(Math.abs(pt.x - c.x).toFixed(2)));
                        const ry = Math.max(0.2, Number(Math.abs(pt.y - c.y).toFixed(2)));
                        const newEll = {
                            id: makeId('ell'), type: 'ellipse', centerRef: c.ref, cx: c.x, cy: c.y,
                            rx, ry, unit: 'cm',
                            dashed: !!this.drawDefaults.dashed,
                            dotted: !!this.drawDefaults.dotted,
                            color: this.drawDefaults.color || '#0F172A',
                            strokeWidth: Number(this.drawDefaults.strokeWidth) || 1.5
                        };
                        this.scene.objects.push(newEll);
                        this.selectedId = newEll.id;
                    }
                    this.drawingState = null;
                    this.commitSceneChange();
                }
            }
        },

        finishPolygonTool(isCycle) {
            if (!this.drawingState || !this.drawingState.pts || this.drawingState.pts.length < 2) {
                this.drawingState = null;
                this.renderCanvas();
                return;
            }
            const newPoly = {
                id: makeId('line'),
                type: 'polyline',
                pts: this.drawingState.pts,
                isCycle: !!isCycle,
                dashed: !!this.drawDefaults.dashed,
                dotted: !!this.drawDefaults.dotted,
                arrow: 'none',
                color: this.drawDefaults.color || '#0F172A',
                strokeWidth: Number(this.drawDefaults.strokeWidth) || 1.5,
                label: '',
                labelMode: 'midway',
                labelPosVal: 0.5,
                labelAnchor: 'below'
            };
            this.scene.objects.push(newPoly);
            this.selectedId = newPoly.id;
            this.drawingState = null;
            this.commitSceneChange();
        },

        createPointAt(x, y) {
            const alphabet = ['A', 'B', 'C', 'D', 'S', 'M', 'N', 'P', 'Q', 'H', 'K', 'E', 'F', 'I', 'O'];
            const used = new Set(this.scene.coordinates.map(c => c.name));
            let name = alphabet.find(ch => !used.has(ch));
            if (!name) {
                let idx = 1;
                while (used.has(`P${idx}`)) idx++;
                name = `P${idx}`;
            }
            const coord = { id: makeId('coord'), name, x, y };
            this.scene.coordinates.push(coord);
            this.scene.coordMap[name] = coord;

            const lblNode = {
                id: makeId('txt'), type: 'text', ptRef: name, x, y,
                label: `$${name}$`, anchor: 'above', color: '#0F172A', showDot: true
            };
            this.scene.objects.push(lblNode);
            this.selectedId = lblNode.id;
            this.commitSceneChange();
        },

        createTextAt(x, y) {
            const newTxt = {
                id: makeId('txt'), type: 'text', ptRef: null, x, y,
                label: '$M$', anchor: '', color: '#0F172A', showDot: false
            };
            this.scene.objects.push(newTxt);
            this.selectedId = newTxt.id;
            this.commitSceneChange();
            setTimeout(() => {
                const inp = document.getElementById('inspLabelInput');
                if (inp) { inp.focus(); inp.select(); }
            }, 30);
        },

        startPanDrag(e) {
            e.preventDefault();
            this.isDragging = true;
            const startX = e.clientX, startY = e.clientY;
            const origCx = this.viewport.centerX, origCy = this.viewport.centerY;
            const ppu = this.viewport.pxPerUnit;

            const onMove = (ev) => {
                const dx = ev.clientX - startX;
                const dy = ev.clientY - startY;
                this.viewport.centerX = origCx - dx / ppu;
                this.viewport.centerY = origCy + dy / ppu;
                this.renderCanvas();
            };
            const onUp = () => {
                this.isDragging = false;
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                this.renderCanvas();
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
        },

        startRefOverlayDrag(e) {
            if (!this.refOverlay) return;
            e.preventDefault();
            e.stopPropagation();
            this.isDragging = true;
            const startX = e.clientX, startY = e.clientY;
            const origOx = this.refOverlay.offsetX || 0;
            const origOy = this.refOverlay.offsetY || 0;
            const overlaySvg = document.getElementById('tikzInteractiveOverlaySvg');
            if (overlaySvg) overlaySvg.style.cursor = 'grabbing';

            const onMove = (ev) => {
                this.refOverlay.offsetX = origOx + (ev.clientX - startX);
                this.refOverlay.offsetY = origOy + (ev.clientY - startY);
                this.updateRefOverlayDom();
            };
            const onUp = () => {
                this.isDragging = false;
                if (overlaySvg) overlaySvg.style.cursor = (this.refOverlay.enabled && this.refOverlay.moveMode) ? 'grab' : 'default';
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
        },

        updateRefOverlayDom() {
            const ro = this.refOverlay || {};
            const layer = document.getElementById('tikzRefOverlayLayer');
            const img = document.getElementById('tikzRefOverlayImg');
            if (layer) {
                layer.style.display = (ro.url && ro.enabled) ? 'flex' : 'none';
            }
            if (img) {
                img.style.opacity = String(ro.opacity ?? 0.35);
                img.style.transform = `translate(${(ro.offsetX || 0).toFixed(1)}px, ${(ro.offsetY || 0).toFixed(1)}px) scale(${ro.scale ?? 1})`;
            }
            const overlaySvg = document.getElementById('tikzInteractiveOverlaySvg');
            if (overlaySvg) {
                overlaySvg.style.cursor = (ro.enabled && ro.moveMode)
                    ? 'grab'
                    : (this.activeTool === 'select' ? 'default' : 'crosshair');
            }
        },

        setRefOverlayEnabled(enabled) {
            if (!this.refOverlay) this.refOverlay = { url: '', enabled: false, opacity: 0.35, scale: 1, offsetX: 0, offsetY: 0, moveMode: false };
            this.refOverlay.enabled = Boolean(enabled);
            if (!this.refOverlay.enabled) this.refOverlay.moveMode = false;
            this.updateRefOverlayDom();
        },

        setRefOverlayOpacity(val) {
            if (!this.refOverlay) return;
            const num = parseFloat(val);
            if (isFinite(num)) {
                this.refOverlay.opacity = Math.max(0.05, Math.min(0.95, num));
                this.updateRefOverlayDom();
            }
        },

        setRefOverlayScale(val) {
            if (!this.refOverlay) return;
            const num = parseFloat(val);
            if (isFinite(num)) {
                this.refOverlay.scale = Math.max(0.3, Math.min(2.5, num));
                this.updateRefOverlayDom();
            }
        },

        setRefOverlayMoveMode(moveMode) {
            if (!this.refOverlay) return;
            this.refOverlay.moveMode = Boolean(moveMode) && Boolean(this.refOverlay.enabled);
            this.updateRefOverlayDom();
            if (typeof global.syncTikzRefOverlayUi === 'function') {
                global.syncTikzRefOverlayUi();
            }
        },

        resetRefOverlay() {
            if (!this.refOverlay) return;
            this.refOverlay.opacity = 0.35;
            this.refOverlay.scale = 1;
            this.refOverlay.offsetX = 0;
            this.refOverlay.offsetY = 0;
            this.refOverlay.moveMode = false;
            this.updateRefOverlayDom();
            if (typeof global.syncTikzRefOverlayUi === 'function') {
                global.syncTikzRefOverlayUi();
            }
        },

        startVertexDrag(e, dataset) {
            e.preventDefault();
            e.stopPropagation();
            this.isDragging = true;

            const coordId = dataset.coordId || null;
            const coordName = dataset.coordName || null;
            const origX = parseFloat(dataset.vx);
            const origY = parseFloat(dataset.vy);
            const singleObjId = dataset.objId || null;
            const singlePtIdx = dataset.ptIdx !== undefined ? parseInt(dataset.ptIdx, 10) : null;
            const detachSingle = e.altKey;

            if (coordId) this.selectedId = coordId;
            else if (singleObjId) this.selectedId = singleObjId;

            // Thu thập mọi liên kết đi kèm (GeoGebra linked dragging)
            let curX = origX, curY = origY;
            const linkedPolyPts = [];
            const linkedCenters = [];
            const linkedTexts = [];
            const linkedRightAngles = [];
            const linkedBezierPts = [];

            if (detachSingle && singleObjId) {
                const o = this.scene.objects.find(item => item.id === singleObjId);
                if (o && (o.type === 'polyline' || o.type === 'polygon') && singlePtIdx !== null) {
                    o.pts[singlePtIdx].ref = null;
                    linkedPolyPts.push(o.pts[singlePtIdx]);
                } else if (o && (o.type === 'circle' || o.type === 'ellipse')) {
                    o.centerRef = null;
                    linkedCenters.push(o);
                }
            } else {
                this.scene.objects.forEach(o => {
                    if (o.type === 'polyline' || o.type === 'polygon') {
                        o.pts.forEach(p => {
                            if ((coordName && p.ref === coordName) || (!p.ref && Math.hypot(p.x - origX, p.y - origY) < POINT_MATCH_TOL)) {
                                linkedPolyPts.push(p);
                            }
                        });
                    } else if (o.type === 'circle' || o.type === 'ellipse' || o.type === 'fillCircle') {
                        if ((coordName && o.centerRef === coordName) || (!o.centerRef && Math.hypot(o.cx - origX, o.cy - origY) < POINT_MATCH_TOL)) {
                            linkedCenters.push(o);
                        }
                    } else if (o.type === 'text') {
                        if ((coordName && o.ptRef === coordName) || (!o.ptRef && Math.hypot(o.x - origX, o.y - origY) < POINT_MATCH_TOL)) {
                            linkedTexts.push(o);
                        }
                    } else if (o.type === 'rightAngle') {
                        ['pA', 'pB', 'pC'].forEach(k => {
                            const p = o[k];
                            if ((coordName && p.ref === coordName) || (!p.ref && Math.hypot(p.x - origX, p.y - origY) < POINT_MATCH_TOL)) {
                                linkedRightAngles.push(p);
                            }
                        });
                    } else if (o.type === 'bezier') {
                        if (Math.hypot(o.p0.x - origX, o.p0.y - origY) < POINT_MATCH_TOL) linkedBezierPts.push(o.p0);
                        o.segs.forEach(s => {
                            if (Math.hypot(s.pEnd.x - origX, s.pEnd.y - origY) < POINT_MATCH_TOL) linkedBezierPts.push(s.pEnd);
                        });
                    }
                });
            }

            const stage = document.getElementById('tikzCanvasStage');
            const onMove = (ev) => {
                if (!stage) return;
                const rect = stage.getBoundingClientRect();
                const rawM = this.svgToMath(ev.clientX - rect.left, ev.clientY - rect.top);
                const snapped = this.snapPoint(rawM.x, rawM.y, {
                    ignoreCoordRef: coordName,
                    ignoreObjId: singleObjId,
                    ignorePt: detachSingle ? null : { x: curX, y: curY }
                });
                curX = snapped.x;
                curY = snapped.y;
                this.snappedVertex = snapped.snappedVertex;
                this.updateCoordHud(curX, curY);

                if (coordName && this.scene.coordMap[coordName]) {
                    this.scene.coordMap[coordName].x = curX;
                    this.scene.coordMap[coordName].y = curY;
                }
                linkedPolyPts.forEach(p => { p.x = curX; p.y = curY; });
                linkedCenters.forEach(o => { o.cx = curX; o.cy = curY; });
                linkedTexts.forEach(t => { t.x = curX; t.y = curY; });
                linkedRightAngles.forEach(p => { p.x = curX; p.y = curY; });
                linkedBezierPts.forEach(p => { p.x = curX; p.y = curY; });

                this.commitSceneChange({ pushHistory: false });
            };

            const onUp = () => {
                this.isDragging = false;
                this.snappedVertex = null;
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                this.commitSceneChange({ pushHistory: true });
            };

            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
        },


        startObjectBodyDrag(e, objId) {
            e.preventDefault();
            e.stopPropagation();
            const obj = this.scene.objects.find(o => o.id === objId);
            if (!obj) return;

            this.selectedId = objId;
            this.renderCanvas();
            this.renderInspector();

            if (obj.type === 'formulaPlot') {
                return;
            }

            this.isDragging = true;

            const stage = document.getElementById('tikzCanvasStage');
            const rect = stage.getBoundingClientRect();
            const startM = this.svgToMath(e.clientX - rect.left, e.clientY - rect.top);

            const snapOrigin = {
                cx: obj.cx, cy: obj.cy,
                pts: obj.pts ? obj.pts.map(p => ({ ...p })) : null,
                bezier: obj.type === 'bezier' && obj.p0 ? {
                    p0: { ...obj.p0 },
                    segs: (obj.segs || []).map(s => ({ c1: { ...s.c1 }, c2: { ...s.c2 }, pEnd: { ...s.pEnd } }))
                } : null
            };
            const movedCoordSet = new Set();
            let didMove = false;

            const onMove = (ev) => {
                const r = stage.getBoundingClientRect();
                const curM = this.svgToMath(ev.clientX - r.left, ev.clientY - r.top);
                let dx = curM.x - startM.x;
                let dy = curM.y - startM.y;
                if (this.snapStep > 0) {
                    const inv = 1 / this.snapStep;
                    dx = Math.round(dx * inv) / inv;
                    dy = Math.round(dy * inv) / inv;
                }
                if (Math.abs(dx) < 1e-4 && Math.abs(dy) < 1e-4 && !didMove) return;
                didMove = true;

                if (obj.type === 'circle' || obj.type === 'ellipse' || obj.type === 'arc') {
                    obj.cx = Number((snapOrigin.cx + dx).toFixed(3));
                    obj.cy = Number((snapOrigin.cy + dy).toFixed(3));
                    if (obj.centerRef && this.scene.coordMap[obj.centerRef]) {
                        this.scene.coordMap[obj.centerRef].x = obj.cx;
                        this.scene.coordMap[obj.centerRef].y = obj.cy;
                    }
                } else if ((obj.type === 'polyline' || obj.type === 'polygon' || obj.type === 'coordPlot') && snapOrigin.pts) {
                    movedCoordSet.clear();
                    obj.pts.forEach((p, idx) => {
                        const base = snapOrigin.pts[idx];
                        p.x = Number((base.x + dx).toFixed(3));
                        p.y = Number((base.y + dy).toFixed(3));
                        if (p.ref && this.scene.coordMap[p.ref] && !movedCoordSet.has(p.ref)) {
                            movedCoordSet.add(p.ref);
                            this.scene.coordMap[p.ref].x = p.x;
                            this.scene.coordMap[p.ref].y = p.y;
                            this.syncCoordsRefEverywhere(p.ref, p.x, p.y, obj.id);
                        }
                    });
                } else if (obj.type === 'bezier' && snapOrigin.bezier) {
                    obj.p0.x = Number((snapOrigin.bezier.p0.x + dx).toFixed(3));
                    obj.p0.y = Number((snapOrigin.bezier.p0.y + dy).toFixed(3));
                    obj.segs.forEach((s, idx) => {
                        const bs = snapOrigin.bezier.segs[idx];
                        if (!bs) return;
                        s.c1.x = Number((bs.c1.x + dx).toFixed(3));
                        s.c1.y = Number((bs.c1.y + dy).toFixed(3));
                        s.c2.x = Number((bs.c2.x + dx).toFixed(3));
                        s.c2.y = Number((bs.c2.y + dy).toFixed(3));
                        s.pEnd.x = Number((bs.pEnd.x + dx).toFixed(3));
                        s.pEnd.y = Number((bs.pEnd.y + dy).toFixed(3));
                    });
                }

                this.commitSceneChange({ pushHistory: false });
            };

            const onUp = () => {
                this.isDragging = false;
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                if (didMove) {
                    this.commitSceneChange({ pushHistory: true });
                }
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
        },


        syncCoordsRefEverywhere(refName, x, y, skipObjId = null) {
            this.scene.objects.forEach(o => {
                if (skipObjId && o.id === skipObjId) return;
                if (o.pts) o.pts.forEach(p => { if (p.ref === refName) { p.x = x; p.y = y; } });
                if (o.centerRef === refName) { o.cx = x; o.cy = y; }
                if (o.ptRef === refName) { o.x = x; o.y = y; }
                if (o.type === 'rightAngle') {
                    ['pA', 'pB', 'pC'].forEach(k => { if (o[k].ref === refName) { o[k].x = x; o[k].y = y; } });
                }
            });
        },

        startRadiusDrag(e, objId, role) {
            e.preventDefault();
            e.stopPropagation();
            const obj = this.scene.objects.find(o => o.id === objId);
            if (!obj) return;
            this.selectedId = objId;
            this.isDragging = true;

            const stage = document.getElementById('tikzCanvasStage');
            const onMove = (ev) => {
                const rect = stage.getBoundingClientRect();
                const rawM = this.svgToMath(ev.clientX - rect.left, ev.clientY - rect.top);
                const sn = this.snapPoint(rawM.x, rawM.y, { ignoreObjId: objId });
                if (role === 'radius-r') {
                    obj.r = Math.max(0.2, Number(Math.hypot(sn.x - obj.cx, sn.y - obj.cy).toFixed(2)));
                } else if (role === 'radius-rx') {
                    obj.rx = Math.max(0.2, Number(Math.abs(sn.x - obj.cx).toFixed(2)));
                } else if (role === 'radius-ry') {
                    obj.ry = Math.max(0.15, Number(Math.abs(sn.y - obj.cy).toFixed(2)));
                }
                this.updateCoordHud(sn.x, sn.y);
                this.commitSceneChange({ pushHistory: false });
            };
            const onUp = () => {
                this.isDragging = false;
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                this.commitSceneChange({ pushHistory: true });
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
        },


        startLabelDrag(e, objId, role) {
            e.preventDefault();
            e.stopPropagation();
            const obj = this.scene.objects.find(o => o.id === objId);
            if (!obj) return;
            this.selectedId = objId;
            this.isDragging = true;

            const stage = document.getElementById('tikzCanvasStage');

            const angleToAnchor = (dx, dy) => {
                const deg = Math.atan2(dy, dx) * 180 / Math.PI;
                if (deg >= -22.5 && deg < 22.5) return 'right';
                if (deg >= 22.5 && deg < 67.5) return 'above right';
                if (deg >= 67.5 && deg < 112.5) return 'above';
                if (deg >= 112.5 && deg < 157.5) return 'above left';
                if (deg >= 157.5 || deg < -157.5) return 'left';
                if (deg >= -157.5 && deg < -112.5) return 'below left';
                if (deg >= -112.5 && deg < -67.5) return 'below';
                return 'below right';
            };

            const onMove = (ev) => {
                const rect = stage.getBoundingClientRect();
                const m = this.svgToMath(ev.clientX - rect.left, ev.clientY - rect.top);
                if (role === 'poly-label' && obj.pts && obj.pts.length >= 2) {
                    const pA = obj.pts[obj.pts.length - 2], pB = obj.pts[obj.pts.length - 1];
                    const midX = (pA.x + pB.x) / 2, midY = (pA.y + pB.y) / 2;
                    obj.labelAnchor = angleToAnchor(m.x - midX, m.y - midY);
                } else if (role === 'text-label') {
                    // Nếu gắn với đỉnh (ptRef) và kéo gần đỉnh -> xoay anchor quanh đỉnh; nếu không có ptRef hoặc giữ Shift -> di chuyển tự do tọa độ
                    if (obj.ptRef && !ev.shiftKey && Math.hypot(m.x - obj.x, m.y - obj.y) < 1.1) {
                        obj.anchor = angleToAnchor(m.x - obj.x, m.y - obj.y);
                    } else {
                        const sn = this.snapPoint(m.x, m.y);
                        if (obj.ptRef) obj.ptRef = null;
                        obj.x = sn.x;
                        obj.y = sn.y;
                    }
                }
                this.commitSceneChange({ pushHistory: false });
            };

            const onUp = () => {
                this.isDragging = false;
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                this.commitSceneChange({ pushHistory: true });
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
        },


        startSplinePointDrag(e, idx) {
            if (typeof global.splinePointsState === 'undefined' || !global.splinePointsState[idx]) return;
            e.preventDefault();
            e.stopPropagation();
            this.isDragging = true;

            const stage = document.getElementById('tikzCanvasStage');
            const bounds = this.getCanvasBounds();

            const onMove = (ev) => {
                const rect = stage.getBoundingClientRect();
                const m = this.svgToMath(ev.clientX - rect.left, ev.clientY - rect.top);
                const sn = this.snapPoint(m.x, m.y);
                const pts = global.splinePointsState;
                const minAllowedX = idx > 0 ? pts[idx - 1].x + 0.2 : bounds.xMin + 0.2;
                const maxAllowedX = idx < pts.length - 1 ? pts[idx + 1].x - 0.2 : bounds.xMax - 0.2;
                pts[idx].x = Number(Math.max(minAllowedX, Math.min(maxAllowedX, sn.x)).toFixed(2));
                pts[idx].y = Number(sn.y.toFixed(2));

                const rowEl = document.querySelector(`[data-spline-row="${idx}"]`);
                if (rowEl) {
                    const xI = rowEl.querySelector('[data-field="x"]');
                    const yI = rowEl.querySelector('[data-field="y"]');
                    if (xI) xI.value = pts[idx].x;
                    if (yI) yI.value = pts[idx].y;
                }
                if (typeof global.syncSplineFormToTikz === 'function') {
                    global.syncSplineFormToTikz(true);
                }
            };

            const onUp = () => {
                this.isDragging = false;
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                if (typeof global.syncSplineFormToTikz === 'function') {
                    global.syncSplineFormToTikz(false);
                }
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
        },


        /* ======================================================================
           6. INSPECTOR PANEL, CONFLICT BANNER, SMART BLOCKS & UI ĐIỀU KHIỂN
           ====================================================================== */

        setTool(toolName) {
            this.activeTool = toolName || 'select';
            this.drawingState = null;
            this.updateToolButtonsUi();
            this.renderCanvas();
            this.renderInspector();
            this.updateCoordHud(this.hoverMathPt?.x ?? null, this.hoverMathPt?.y ?? null);
        },

        switchRightTab(tab) {
            this.rightTab = tab || 'code';
            if (tab === 'code') {
                const ta = document.getElementById('tikzStudioTextarea');
                if (ta) ta.focus();
            }
        },

        toggleSplitCodeView() {
            // Đã tinh gọn: Code TikZ luôn mở sẵn bên phải
        },

        openSmartBlock() {
            // Đã tinh gọn: dùng nút Mẫu + trên thanh công cụ bên trái
        },

        syncSmartBlockInputsFromScene() {
            if (!this.scene) return;
            const bbt = this.scene.objects.find(o => o.type === 'bbt');
            if (bbt) {
                const lx = document.getElementById('bbtRowXLabel');
                const ld = document.getElementById('bbtRowDLabel');
                const ly = document.getElementById('bbtRowYLabel');
                const xv = document.getElementById('bbtXValues');
                const dv = document.getElementById('bbtDValues');
                const yv = document.getElementById('bbtYValues');
                if (lx) lx.value = bbt.rowLabels[0] || 'x';
                if (ld) ld.value = bbt.rowLabels[1] || "y'";
                if (ly) ly.value = bbt.rowLabels[2] || 'y';
                if (xv) xv.value = bbt.xValuesRaw || '';
                if (dv) dv.value = bbt.dValuesRaw || '';
                if (yv) yv.value = bbt.yValuesRaw || '';
            }
        },

        explodeBbtInStudio() {
            const current = document.getElementById('tikzStudioTextarea')?.value || '';
            const R = global.TikZRenderer;
            if (!R || typeof R.explodeVariationTableToTikz !== 'function') return;
            if (!/\\tkzTab/i.test(current)) {
                alert('Hình hiện tại chưa chứa khối Bảng biến thiên \\tkzTab để phân rã.');
                return;
            }
            const exploded = R.explodeVariationTableToTikz(current);
            const textarea = document.getElementById('tikzStudioTextarea');
            if (textarea) textarea.value = exploded;
            this.syncFromCodeText(exploded, { pushHistory: true, fitViewport: true });
            this.switchRightTab('inspector');
        },

        toggleEditorGrid() {
            this.showEditorGrid = !this.showEditorGrid;
            this.snapStep = this.showEditorGrid ? 0.5 : 0;
            this.updateHeaderControlsUi();
            this.renderCanvas();
        },

        toggleRealAxes() {
            if (!this.scene) return;
            this.scene.showAxes = !this.scene.showAxes;
            if (this.scene.showAxes && !this.scene.axes) {
                this.scene.axes = { xMin: -3.5, xMax: 3.5, yMin: -3.5, yMax: 3.5, xLabel: '$x$', yLabel: '$y$', xAnchor: 'below', yAnchor: 'right', showOrigin: true, originAnchor: 'below left' };
            }
            this.commitSceneChange({ pushHistory: true });
        },

        toggleStudentPreview() {
            this.studentPreviewMode = !this.studentPreviewMode;
            this.updateHeaderControlsUi();
            this.renderCanvas();
        },

        toggleCodePane(forceState) {
            this.showCodePane = typeof forceState === 'boolean' ? forceState : !this.showCodePane;
            const pane = document.getElementById('tikzCodePane');
            if (pane) pane.style.display = this.showCodePane ? 'flex' : 'none';
            this.updateHeaderControlsUi();
            requestAnimationFrame(() => this.renderCanvas());
        },

        setSnapStep(val) {
            this.snapStep = parseFloat(val) || 0;
        },

        updateHeaderControlsUi() {
            const gridBtn = document.getElementById('btnToggleEditorGrid');
            if (gridBtn) {
                gridBtn.style.background = this.showEditorGrid ? '#1E40AF' : '#1E293B';
                gridBtn.style.borderColor = this.showEditorGrid ? '#3B82F6' : '#334155';
            }
            const axesBtn = document.getElementById('btnToggleRealAxes');
            if (axesBtn && this.scene) {
                axesBtn.style.background = this.scene.showAxes ? '#047857' : '#1E293B';
                axesBtn.style.borderColor = this.scene.showAxes ? '#10B981' : '#334155';
            }
            const stuBtn = document.getElementById('btnToggleStudentView');
            if (stuBtn) {
                stuBtn.style.background = this.studentPreviewMode ? '#7C3AED' : '#1E293B';
                stuBtn.style.borderColor = this.studentPreviewMode ? '#A78BFA' : '#334155';
            }
            const codeBtn = document.getElementById('btnToggleCodePane');
            if (codeBtn) {
                codeBtn.style.background = this.showCodePane ? '#1E40AF' : '#1E293B';
                codeBtn.style.borderColor = this.showCodePane ? '#3B82F6' : '#334155';
            }
            const snapSel = document.getElementById('canvasSnapSelect');
            if (snapSel) snapSel.value = String(this.snapStep);
        },

        updateToolButtonsUi() {
            document.querySelectorAll('[data-canvas-tool]').forEach(btn => {
                const isActive = btn.dataset.canvasTool === this.activeTool;
                btn.style.background = isActive ? '#2563EB' : '#FFFFFF';
                btn.style.color = isActive ? '#FFFFFF' : '#334155';
                btn.style.borderColor = isActive ? '#1D4ED8' : '#E2E8F0';
                btn.style.boxShadow = isActive ? '0 2px 6px rgba(37,99,235,0.28)' : 'none';
            });
        },

        updateCoordHud(x, y) {
            const hud = document.getElementById('tikzCanvasCoordHud');
            if (!hud) return;
            const toolHints = {
                select: 'Chọn đối tượng hoặc kéo đỉnh / tay nắm • Cuộn để Zoom • Kéo nền trống để Pan',
                point: 'Bấm lên Canvas để đặt Điểm mới',
                segment: this.drawingState ? 'Bấm điểm cuối để nối Đoạn thẳng' : 'Bấm điểm đầu Đoạn thẳng',
                arrow: this.drawingState ? 'Bấm điểm cuối để vẽ Mũi tên' : 'Bấm điểm gốc Mũi tên',
                polygon: this.drawingState ? 'Bấm tiếp đỉnh (chạm đỉnh đầu để khép kín, Double-click để kết thúc)' : 'Bấm đỉnh đầu tiên của Đa giác / Đường gấp khúc',
                circle: this.drawingState ? 'Bấm xác định bán kính r' : 'Bấm chọn tâm Đường tròn',
                ellipse: this.drawingState ? 'Kéo/bấm xác định bán trục rx, ry' : 'Bấm chọn tâm Hình Elip',
                text: 'Bấm vị trí cần đặt Chữ / Công thức Toán'
            };
            const coordText = (x !== null && y !== null)
                ? `<span style="font-family:Consolas,monospace;font-weight:800;color:#0F172A;">(${fmtNum(x)}; ${fmtNum(y)})</span>`
                : '<span style="color:#64748B;">(—; —)</span>';
            const snapBadge = this.snappedVertex
                ? `<span style="background:#D1FAE5;color:#065F46;padding:1px 6px;border-radius:4px;font-weight:700;font-size:0.7rem;">Bắt đỉnh${this.snappedVertex.ref ? ' ' + escapeHtml(this.snappedVertex.ref) : ''}</span>`
                : '';
            const hint = this.syncState === 'error_locked'
                ? '<span style="color:#DC2626;font-weight:700;">Canvas đang tạm khóa do lỗi cú pháp Code TikZ</span>'
                : (toolHints[this.activeTool] || '');
            hud.innerHTML = `${coordText} ${snapBadge} <span style="color:#64748B;">| ${hint}</span>`;
        },

        renderConflictBanner() {
            const bar = document.getElementById('tikzSyncConflictBar');
            if (!bar) return;

            if (this.syncState === 'error_locked') {
                const err = this.syntaxErrors[0] || { line: 1, message: 'Lỗi cú pháp TikZ.' };
                bar.style.display = 'flex';
                bar.style.background = '#FEF2F2';
                bar.style.borderBottomColor = '#FECACA';
                bar.style.color = '#991B1B';
                bar.innerHTML = `
                    <div style="display:flex;align-items:center;gap:8px;flex:1;">
                        <i class="fa-solid fa-circle-exclamation" style="color:#DC2626;font-size:1rem;"></i>
                        <span><b>Xung đột đồng bộ (Dòng ${err.line}):</b> ${escapeHtml(err.message)} — Canvas tạm khóa để không làm hỏng code của bạn.</span>
                    </div>
                    <div style="display:flex;gap:6px;flex-shrink:0;">
                        <button type="button" onclick="TikZCanvasStudio.focusErrorLine(${err.line})" style="padding:4px 10px;border-radius:6px;border:1px solid #FCA5A5;background:#FFFFFF;color:#991B1B;font-size:0.74rem;font-weight:700;cursor:pointer;">Sửa trong Code</button>
                        <button type="button" onclick="TikZCanvasStudio.restoreLastGoodCode()" style="padding:4px 10px;border-radius:6px;border:none;background:#DC2626;color:#FFFFFF;font-size:0.74rem;font-weight:700;cursor:pointer;">Khôi phục bản đồng bộ gần nhất</button>
                    </div>
                `;
                return;
            }

            if (this.syncState === 'warning_preserved' && this.preservedWarnings.length > 0) {
                const previewLine = this.preservedWarnings[0].code.slice(0, 55);
                bar.style.display = 'flex';
                bar.style.background = '#FFFBEB';
                bar.style.borderBottomColor = '#FDE68A';
                bar.style.color = '#92400E';
                bar.innerHTML = `
                    <div style="display:flex;align-items:center;gap:8px;flex:1;">
                        <i class="fa-solid fa-triangle-exclamation" style="color:#D97706;"></i>
                        <span><b>Bảo toàn ${this.preservedWarnings.length} lệnh TikZ nâng cao</b> (VD: <code>${escapeHtml(previewLine)}...</code>). Bạn vẫn kéo-thả các đối tượng khác bình thường mà không bị mất code.</span>
                    </div>
                    <button type="button" onclick="TikZCanvasStudio.focusErrorLine(1)" style="padding:4px 10px;border-radius:6px;border:1px solid #FCD34D;background:#FFFFFF;color:#92400E;font-size:0.74rem;font-weight:700;cursor:pointer;">Sửa trong Code</button>
                `;
                return;
            }

            bar.style.display = 'none';
            bar.innerHTML = '';
        },

        focusErrorLine(lineNum) {
            this.toggleCodePane(true);
            const ta = document.getElementById('tikzStudioTextarea');
            if (!ta) return;
            ta.focus();
            const lines = ta.value.split('\n');
            let pos = 0;
            for (let i = 0; i < Math.min(lineNum - 1, lines.length); i++) {
                pos += lines[i].length + 1;
            }
            ta.setSelectionRange(pos, pos + (lines[lineNum - 1]?.length || 0));
        },

        updateStatusBadge() {
            const statusEl = document.getElementById('tikzStudioPreviewStatus');
            const badge = document.getElementById('tikzStudioKindBadge');
            const len = (document.getElementById('tikzStudioTextarea')?.value || '').length;

            if (statusEl) {
                if (this.syncState === 'error_locked') {
                    statusEl.style.color = '#DC2626';
                    statusEl.textContent = 'Lỗi cú pháp — Đang khóa Canvas';
                } else if (this.syncState === 'warning_preserved') {
                    statusEl.style.color = '#D97706';
                    statusEl.textContent = `Đồng bộ + Bảo toàn (${len} ký tự)`;
                } else {
                    statusEl.style.color = '#059669';
                    statusEl.textContent = `Đồng bộ 2 chiều OK (${len} ký tự)`;
                }
            }
            if (badge && this.scene) {
                const hasBbt = this.scene.objects.some(o => o.type === 'bbt');
                const hasPlot = this.scene.objects.some(o => o.type === 'formulaPlot' || o.type === 'bezier');
                badge.textContent = hasBbt ? 'BBT + OXY' : (hasPlot || this.scene.showAxes ? 'ĐỒ THỊ OXY' : 'HÌNH HỌC OXY');
            }
        },

        deleteSelected() {
            if (!this.scene || !this.selectedId) return;
            const objIdx = this.scene.objects.findIndex(o => o.id === this.selectedId);
            if (objIdx >= 0) {
                this.scene.objects.splice(objIdx, 1);
                this.selectedId = null;
                this.commitSceneChange({ pushHistory: true });
                return;
            }
            const cIdx = this.scene.coordinates.findIndex(c => c.id === this.selectedId);
            if (cIdx >= 0) {
                const coord = this.scene.coordinates[cIdx];
                // Chuyển các cạnh gắn với tọa độ này về số thực cố định trước khi xóa coord
                this.scene.objects.forEach(o => {
                    if (o.pts) o.pts.forEach(p => { if (p.ref === coord.name) p.ref = null; });
                    if (o.centerRef === coord.name) o.centerRef = null;
                    if (o.ptRef === coord.name) o.ptRef = null;
                });
                delete this.scene.coordMap[coord.name];
                this.scene.coordinates.splice(cIdx, 1);
                this.selectedId = null;
                this.commitSceneChange({ pushHistory: true });
            }
        },

        splitEllipseHalfDashed(objId) {
            const idx = this.scene.objects.findIndex(o => o.id === objId);
            if (idx < 0) return;
            const ell = this.scene.objects[idx];
            if (ell.type !== 'ellipse') return;

            const arcBack = {
                id: makeId('arc'), type: 'arc',
                cx: ell.cx, cy: ell.cy, rx: ell.rx, ry: ell.ry, a1: 0, a2: 180,
                dashed: true, dotted: false, color: ell.color, strokeWidth: ell.strokeWidth
            };
            const arcFront = {
                id: makeId('arc'), type: 'arc',
                cx: ell.cx, cy: ell.cy, rx: ell.rx, ry: ell.ry, a1: 180, a2: 360,
                dashed: false, dotted: false, color: ell.color, strokeWidth: ell.strokeWidth
            };
            this.scene.objects.splice(idx, 1, arcBack, arcFront);
            this.selectedId = arcFront.id;
            this.commitSceneChange({ pushHistory: true });
        },

        renderInspector() {
            const bar = document.getElementById('tikzCompactPropBar');
            if (!bar || !this.scene) return;

            // Giữ nguyên focus khi người dùng đang gõ trực tiếp trong ô nhãn của thanh thuộc tính
            if (document.activeElement && document.activeElement.id === 'inspLabelInput') {
                return;
            }

            const obj = this.scene.objects.find(o => o.id === this.selectedId);
            const coord = !obj ? this.scene.coordinates.find(c => c.id === this.selectedId) : null;

            const renderDashBtns = (curMode, handlerName) => {
                const modes = [
                    { id: 'solid', label: 'Liền' },
                    { id: 'dashed', label: 'Đứt' },
                    { id: 'dotted', label: 'Chấm' }
                ];
                return `<div style="display:inline-flex;border:1px solid #CBD5E1;border-radius:7px;overflow:hidden;background:#FFFFFF;">` +
                    modes.map((m, idx) => {
                        const active = curMode === m.id;
                        return `<button type="button" data-dash-mode="${m.id}" onclick="TikZCanvasStudio.${handlerName}('${m.id}')" style="padding:4px 8px;border:none;${idx > 0 ? 'border-left:1px solid #CBD5E1;' : ''}background:${active ? '#2563EB' : '#FFFFFF'};color:${active ? '#FFFFFF' : '#334155'};font-size:0.72rem;font-weight:700;cursor:pointer;">${m.label}</button>`;
                    }).join('') + `</div>`;
            };

            const renderColorDots = (activeHex, handlerCall) => {
                const cur = String(activeHex || '#0F172A').toUpperCase();
                return `<div style="display:inline-flex;align-items:center;gap:4px;">` +
                    COLOR_PALETTE.map(c => {
                        const isAct = cur === c.hex;
                        return `<button type="button" data-prop-color="${c.hex}" onclick="${handlerCall.replace('__HEX__', c.hex)}" title="${c.label}" style="width:18px;height:18px;border-radius:50%;background:${c.hex};border:2px solid ${isAct ? '#38BDF8' : '#FFFFFF'};box-shadow:0 0 0 1px ${isAct ? '#2563EB' : '#CBD5E1'};cursor:pointer;padding:0;"></button>`;
                    }).join('') + `</div>`;
            };

            const renderStrokeSelect = (curSw, onchangeExpr) => {
                const sw = Number(curSw) || 1.5;
                return `<select onchange="${onchangeExpr}" title="Độ dày nét" style="padding:3px 6px;border:1px solid #CBD5E1;border-radius:6px;font-size:0.72rem;font-weight:700;background:#FFFFFF;color:#334155;">
                    <option value="1.0" ${sw <= 1.1 ? 'selected' : ''}>Mảnh</option>
                    <option value="1.5" ${sw > 1.1 && sw < 1.9 ? 'selected' : ''}>Chuẩn</option>
                    <option value="2.1" ${sw >= 1.9 ? 'selected' : ''}>Đậm</option>
                </select>`;
            };

            // 1. Đang chọn một đối tượng hoặc đỉnh cụ thể
            if (coord) {
                bar.style.display = 'flex';
                bar.innerHTML = `
                    <span style="font-size:0.74rem;font-weight:800;color:#1D4ED8;"><i class="fa-solid fa-location-dot"></i> Đỉnh ${escapeHtml(coord.name)}</span>
                    <label style="display:inline-flex;align-items:center;gap:4px;font-size:0.72rem;font-weight:700;color:#475569;">x=<input type="number" step="0.25" value="${fmtNum(coord.x)}" onchange="TikZCanvasStudio.updateCoordField('${coord.id}','x',this.value)" style="width:58px;padding:3px 5px;border:1px solid #CBD5E1;border-radius:6px;font-size:0.74rem;"></label>
                    <label style="display:inline-flex;align-items:center;gap:4px;font-size:0.72rem;font-weight:700;color:#475569;">y=<input type="number" step="0.25" value="${fmtNum(coord.y)}" onchange="TikZCanvasStudio.updateCoordField('${coord.id}','y',this.value)" style="width:58px;padding:3px 5px;border:1px solid #CBD5E1;border-radius:6px;font-size:0.74rem;"></label>
                    <div style="margin-left:auto;display:flex;gap:5px;align-items:center;">
                        <button type="button" onclick="TikZCanvasStudio.deleteSelected()" style="padding:4px 9px;border-radius:6px;border:1px solid #FECACA;background:#FEF2F2;color:#DC2626;font-size:0.72rem;font-weight:700;cursor:pointer;"><i class="fa-solid fa-trash"></i> Xóa</button>
                        <button type="button" onclick="TikZCanvasStudio.selectItem(null)" title="Bỏ chọn" style="padding:4px 7px;border-radius:6px;border:1px solid #CBD5E1;background:#FFFFFF;color:#475569;font-size:0.72rem;cursor:pointer;"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                `;
                return;
            }

            if (obj) {
                const hasStyle = ['polyline', 'circle', 'ellipse', 'arc', 'bezier', 'formulaPlot', 'coordPlot'].includes(obj.type);
                const hasLabel = ['text', 'polyline', 'bezier', 'formulaPlot'].includes(obj.type);
                const dashMode = obj.dashed ? 'dashed' : (obj.dotted ? 'dotted' : 'solid');
                const curLblVal = obj.type === 'formulaPlot' ? (obj.inlineLabel || '') : (obj.label || '');
                const curAnchorVal = (obj.type === 'text' ? obj.anchor : (obj.type === 'formulaPlot' ? obj.inlineAnchor : obj.labelAnchor)) || '';
                const anchorOpts = ANCHOR_DIRS.map(d =>
                    `<option value="${d.id}" ${curAnchorVal.trim().toLowerCase() === d.id ? 'selected' : ''}>${d.icon} ${d.id || 'Giữa'}</option>`
                ).join('');

                bar.style.display = 'flex';
                bar.innerHTML = `
                    <span style="font-size:0.73rem;font-weight:800;color:#0F172A;"><i class="fa-solid fa-sliders" style="color:#2563EB;"></i> Đang chọn:</span>
                    ${hasStyle ? renderDashBtns(dashMode, 'updateSelectedDash') : ''}
                    ${hasStyle ? renderColorDots(obj.color, "TikZCanvasStudio.updateSelectedProp('color','__HEX__')") : ''}
                    ${hasStyle ? renderStrokeSelect(obj.strokeWidth, "TikZCanvasStudio.updateSelectedNumber('strokeWidth',this.value)") : ''}
                    ${obj.type === 'polyline' ? `
                        <select onchange="TikZCanvasStudio.updateSelectedProp('arrow',this.value)" title="Mũi tên" style="padding:3px 6px;border:1px solid #CBD5E1;border-radius:6px;font-size:0.72rem;font-weight:700;background:#FFFFFF;color:#334155;">
                            <option value="none" ${obj.arrow === 'none' ? 'selected' : ''}>Thường</option>
                            <option value="end" ${obj.arrow === 'end' ? 'selected' : ''}>Mũi tên →</option>
                            <option value="both" ${obj.arrow === 'both' ? 'selected' : ''}>2 đầu ↔</option>
                        </select>
                        <label style="display:inline-flex;align-items:center;gap:4px;font-size:0.72rem;font-weight:700;color:#334155;cursor:pointer;"><input type="checkbox" ${obj.isCycle ? 'checked' : ''} onchange="TikZCanvasStudio.updateSelectedProp('isCycle',this.checked)"> Khép kín</label>
                    ` : ''}
                    ${obj.type === 'ellipse' ? `
                        <button type="button" onclick="TikZCanvasStudio.splitEllipseHalfDashed('${obj.id}')" style="padding:4px 8px;border-radius:6px;border:1px solid #DDD6FE;background:#F5F3FF;color:#5B21B6;font-size:0.71rem;font-weight:700;cursor:pointer;">Nửa đứt 3D</button>
                    ` : ''}
                    ${hasLabel ? `
                        <input id="inspLabelInput" type="text" value="${escapeHtml(curLblVal)}" oninput="TikZCanvasStudio.updateSelectedLabel(this.value)" placeholder="Nhãn / $LaTeX$" style="width:128px;padding:4px 7px;border:1px solid #93C5FD;border-radius:6px;font-size:0.75rem;font-family:Consolas,monospace;background:#FFFFFF;">
                        <select onchange="TikZCanvasStudio.updateSelectedAnchor(this.value)" title="Vị trí nhãn" style="padding:3px 5px;border:1px solid #CBD5E1;border-radius:6px;font-size:0.71rem;background:#FFFFFF;color:#334155;">${anchorOpts}</select>
                    ` : ''}
                    <div style="margin-left:auto;display:flex;gap:5px;align-items:center;">
                        <button type="button" onclick="TikZCanvasStudio.deleteSelected()" style="padding:4px 9px;border-radius:6px;border:1px solid #FECACA;background:#FEF2F2;color:#DC2626;font-size:0.72rem;font-weight:700;cursor:pointer;"><i class="fa-solid fa-trash"></i> Xóa</button>
                        <button type="button" onclick="TikZCanvasStudio.selectItem(null)" title="Bỏ chọn" style="padding:4px 7px;border-radius:6px;border:1px solid #CBD5E1;background:#FFFFFF;color:#475569;font-size:0.72rem;cursor:pointer;"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                `;
                return;
            }

            // 2. Chưa chọn gì nhưng đang bật công cụ vẽ nét -> hiện bộ chọn nét vẽ trước
            const strokeTools = {
                segment: 'Đoạn thẳng',
                arrow: 'Mũi tên',
                polygon: 'Đa giác',
                circle: 'Đường tròn',
                ellipse: 'Elip'
            };
            if (strokeTools[this.activeTool]) {
                const curMode = this.drawDefaults.dashed ? 'dashed' : (this.drawDefaults.dotted ? 'dotted' : 'solid');
                bar.style.display = 'flex';
                bar.innerHTML = `
                    <span style="font-size:0.73rem;font-weight:800;color:#1D4ED8;"><i class="fa-solid fa-pen-ruler"></i> Vẽ ${strokeTools[this.activeTool]}:</span>
                    ${renderDashBtns(curMode, 'setDrawDefaultDash')}
                    ${renderColorDots(this.drawDefaults.color, "TikZCanvasStudio.setDrawDefault('color','__HEX__')")}
                    ${renderStrokeSelect(this.drawDefaults.strokeWidth, "TikZCanvasStudio.setDrawDefault('strokeWidth',Number(this.value))")}
                `;
                return;
            }

            // 3. Công cụ Chọn và chưa chọn gì -> ẩn để Canvas rộng tối đa
            bar.style.display = 'none';
            bar.innerHTML = '';
        },

        selectItem(id) {
            this.selectedId = id;
            this.renderCanvas();
            this.renderInspector();
        },

        updateCoordField(coordId, axis, val) {
            const c = this.scene?.coordinates.find(item => item.id === coordId);
            const num = parseFloat(val);
            if (!c || !isFinite(num)) return;
            c[axis] = num;
            this.syncCoordsRefEverywhere(c.name, c.x, c.y);
            this.commitSceneChange({ pushHistory: true });
        },

        updateSelectedProp(prop, val) {
            const obj = this.scene?.objects.find(o => o.id === this.selectedId);
            if (!obj) return;
            obj[prop] = val;
            if ((prop === 'color' || prop === 'strokeWidth' || prop === 'dashed' || prop === 'dotted') && obj.optsRaw) {
                obj.optsRaw = '';
            }
            this.commitSceneChange({ pushHistory: true });
        },

        updateSelectedNumber(prop, val) {
            const obj = this.scene?.objects.find(o => o.id === this.selectedId);
            const num = parseFloat(val);
            if (!obj || !isFinite(num)) return;
            obj[prop] = num;
            if (prop === 'strokeWidth' && obj.optsRaw) obj.optsRaw = '';
            if ((prop === 'cx' || prop === 'cy') && obj.centerRef && this.scene.coordMap[obj.centerRef]) {
                this.scene.coordMap[obj.centerRef][prop === 'cx' ? 'x' : 'y'] = num;
                this.syncCoordsRefEverywhere(obj.centerRef, obj.cx, obj.cy, obj.id);
            }
            this.commitSceneChange({ pushHistory: true });
        },

        updateSelectedDash(mode) {
            const obj = this.scene?.objects.find(o => o.id === this.selectedId);
            if (!obj) return;
            obj.dashed = mode === 'dashed';
            obj.dotted = mode === 'dotted';
            if (obj.optsRaw) obj.optsRaw = '';
            this.commitSceneChange({ pushHistory: true });
        },

        updateSelectedAnchor(dir) {
            const obj = this.scene?.objects.find(o => o.id === this.selectedId);
            if (!obj) return;
            if (obj.type === 'text') obj.anchor = dir;
            else if (obj.type === 'formulaPlot') obj.inlineAnchor = dir || 'right';
            else obj.labelAnchor = dir;
            this.commitSceneChange({ pushHistory: true });
        },

        updateSelectedLabel(val) {
            const obj = this.scene?.objects.find(o => o.id === this.selectedId);
            if (!obj) return;
            if (obj.type === 'formulaPlot') obj.inlineLabel = val;
            else obj.label = val;
            this.commitSceneChange({ pushHistory: false });
        },

        insertMathToken(tok) {
            const inp = document.getElementById('inspLabelInput');
            if (!inp) return;
            const cur = inp.value || '';
            let next = cur;
            if (cur.endsWith('$') && cur.length > 1) {
                next = cur.slice(0, -1) + tok + '$';
            } else if (!cur.includes('$')) {
                next = `$${cur}${tok}$`;
            } else {
                next = cur + tok;
            }
            inp.value = next;
            this.updateSelectedLabel(next);
        },

        onToggleLockedBounds(isLocked) {
            if (!this.scene) return;
            if (isLocked) {
                const b = this.getSceneBoundingBox();
                this.scene.lockedBounds = {
                    xMin: Number((b.xMin - 0.5).toFixed(1)),
                    xMax: Number((b.xMax + 0.5).toFixed(1)),
                    yMin: Number((b.yMin - 0.5).toFixed(1)),
                    yMax: Number((b.yMax + 0.5).toFixed(1))
                };
            } else {
                this.scene.lockedBounds = null;
            }
            this.commitSceneChange({ pushHistory: true });
        },

        updateLockedBound(key, val) {
            if (!this.scene?.lockedBounds) return;
            const num = parseFloat(val);
            if (!isFinite(num)) return;
            this.scene.lockedBounds[key] = num;
            this.commitSceneChange({ pushHistory: true });
        },

        lockBoundsToCurrentViewport() {
            if (!this.scene) return;
            const b = this.getCanvasBounds();
            this.scene.lockedBounds = {
                xMin: Number(b.xMin.toFixed(1)),
                xMax: Number(b.xMax.toFixed(1)),
                yMin: Number(b.yMin.toFixed(1)),
                yMax: Number(b.yMax.toFixed(1))
            };
            this.commitSceneChange({ pushHistory: true });
        },

        /**
         * Hợp nhất mã TikZ mới sinh từ Khối Thông Minh (BBT hoặc Đồ thị y=f(x) / Spline) vào Scene hiện tại
         * mà không làm mất các chú thích / đường vẽ người dùng vẽ chồng thêm.
         */
        mergeSmartBlockCode(newBlockCode, blockType) {
            const ta = document.getElementById('tikzStudioTextarea');
            if (blockType === 'bbt' && this.scene && this.syncState !== 'error_locked') {
                const parsedBlock = this.parseTikzToScene(newBlockCode);
                if (parsedBlock.scene) {
                    const newBbt = parsedBlock.scene.objects.find(o => o.type === 'bbt');
                    const oldIdx = this.scene.objects.findIndex(o => o.type === 'bbt');
                    if (newBbt) {
                        if (oldIdx >= 0) this.scene.objects[oldIdx] = newBbt;
                        else this.scene.objects.unshift(newBbt);
                        this.commitSceneChange({ pushHistory: false });
                        return;
                    }
                }
            }
            // Bảo toàn @bounds nếu người dùng đã khóa khung nhìn
            let finalCode = newBlockCode;
            if (this.scene?.lockedBounds && !/%\s*@bounds\s*:/i.test(finalCode)) {
                const b = this.scene.lockedBounds;
                finalCode = `% @bounds: ${fmtNum(b.xMin)},${fmtNum(b.xMax)},${fmtNum(b.yMin)},${fmtNum(b.yMax)}\n${finalCode}`;
            }
            if (ta) ta.value = finalCode;
            this.syncFromCodeText(finalCode, { pushHistory: false, fitViewport: !this.isDragging });
        }
    };

    global.TikZCanvasStudio = TikZCanvasStudio;

})(typeof window !== 'undefined' ? window : this);
