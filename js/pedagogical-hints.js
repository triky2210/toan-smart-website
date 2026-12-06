// ==============================================================================
// TOÁN SMART - PEDAGOGICAL HINTS & METHOD MODULE (js/pedagogical-hints.js)
// Quản lý phần "Phương pháp giải / Gợi ý sư phạm" tối đa 3 nấc mở khóa dần:
//   - Chuẩn hóa dữ liệu (0..3 nấc) và đồng bộ pedagogical_hints <-> source_metadata
//   - Kế thừa linh hoạt giữa Master Question và Biến thể trong Question Family
//   - Phát hiện lộ đáp án (no-spoiler guard) cho cả 3 dạng: MC, Đúng/Sai, TLN
//   - AI (Gemini) tạo gợi ý sư phạm theo độ khó NB/TH/VD/VDC
// ==============================================================================

(function (global) {
    'use strict';

    const MAX_HINTS = 3;
    const DEFAULT_STEP_TITLES = [
        'Định hướng & Phương pháp giải',
        'Công thức / Bước khởi đầu',
        'Lưu ý bẫy & Mẹo kiểm tra'
    ];

    function escHtml(str) {
        if (str === undefined || str === null) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function stripHtmlToPlain(raw) {
        if (!raw) return '';
        let s = String(raw);
        s = s.replace(/<img[^>]*src=["']data:image\/[^"']*["'][^>]*>/gi, ' [Hình minh họa] ');
        s = s.replace(/<figure[^>]*class=["'][^"']*ts-media[^"']*["'][^>]*>[\s\S]*?<\/figure>/gi, ' [Hình minh họa] ');
        s = s.replace(/<span[^>]*class=["'][^"']*ts-math[^"']*["'][^>]*data-latex=["']([^"']*)["'][^>]*>[\s\S]*?<\/span>/gi, (_, enc) => {
            try { return ' $' + decodeURIComponent(enc) + '$ '; } catch (_) { return ' '; }
        });
        s = s.replace(/<br\s*\/?>/gi, '\n');
        s = s.replace(/<\/(p|div|li|h[1-6])>/gi, '\n');
        s = s.replace(/<[^>]+>/g, ' ');
        s = s.replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/gi, '&')
            .replace(/&lt;/gi, '<')
            .replace(/&gt;/gi, '>')
            .replace(/&quot;/gi, '"')
            .replace(/&#39;/gi, "'");
        return s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    }

    function normalizeHints(source) {
        let rawList = null;

        if (Array.isArray(source)) {
            rawList = source;
        } else if (typeof source === 'string') {
            const trimmed = source.trim();
            if (trimmed.startsWith('[')) {
                try {
                    const parsed = JSON.parse(trimmed);
                    if (Array.isArray(parsed)) rawList = parsed;
                } catch (_) {
                    rawList = null;
                }
            }
        } else if (source && typeof source === 'object') {
            if (Array.isArray(source.pedagogical_hints)) {
                rawList = source.pedagogical_hints;
            } else if (typeof source.pedagogical_hints === 'string' && source.pedagogical_hints.trim().startsWith('[')) {
                try {
                    const parsed = JSON.parse(source.pedagogical_hints);
                    if (Array.isArray(parsed)) rawList = parsed;
                } catch (_) {}
            }
            if ((!rawList || rawList.length === 0) && source.source_metadata && typeof source.source_metadata === 'object') {
                const metaHints = source.source_metadata.pedagogical_hints;
                if (Array.isArray(metaHints)) {
                    rawList = metaHints;
                } else if (typeof metaHints === 'string' && metaHints.trim().startsWith('[')) {
                    try {
                        const parsed = JSON.parse(metaHints);
                        if (Array.isArray(parsed)) rawList = parsed;
                    } catch (_) {}
                }
            }
        }

        if (!Array.isArray(rawList)) return [];

        const normalized = [];
        for (let i = 0; i < rawList.length && normalized.length < MAX_HINTS; i++) {
            const item = rawList[i];
            let title = '';
            let content = '';
            if (typeof item === 'string') {
                content = item.trim();
            } else if (item && typeof item === 'object') {
                title = String(item.title || item.heading || item.label || '').trim();
                content = String(item.content || item.text || item.body || item.hint || '').trim();
            }
            const plainCheck = stripHtmlToPlain(content);
            if (!plainCheck && !/<(img|figure|svg)/i.test(content)) continue;
            const idx = normalized.length;
            normalized.push({
                title: title || DEFAULT_STEP_TITLES[idx] || `Gợi ý bước ${idx + 1}`,
                content
            });
        }

        return normalized;
    }

    function findMasterInCollection(masterId, masterOrList) {
        if (!masterId) return null;
        const mIdStr = String(masterId);

        if (masterOrList) {
            if (Array.isArray(masterOrList)) {
                const found = masterOrList.find(q => q && String(q.id) === mIdStr);
                if (found) return found;
            } else if (masterOrList instanceof Map) {
                const found = masterOrList.get(mIdStr) || masterOrList.get(Number(masterId));
                if (found) return found;
            } else if (typeof masterOrList === 'object') {
                if (masterOrList.id !== undefined && String(masterOrList.id) === mIdStr) {
                    return masterOrList;
                }
                if (masterOrList[mIdStr] && typeof masterOrList[mIdStr] === 'object') {
                    return masterOrList[mIdStr];
                }
            }
        }

        // Tìm thêm trong localStorage (db_questions, toan_smart_custom_questions, toansmart_mq_*)
        try {
            if (global.localStorage) {
                const staticKeys = ['db_questions', 'toan_smart_custom_questions'];
                for (let k = 0; k < staticKeys.length; k++) {
                    const raw = global.localStorage.getItem(staticKeys[k]);
                    if (!raw) continue;
                    const arr = JSON.parse(raw);
                    if (Array.isArray(arr)) {
                        const found = arr.find(q => q && String(q.id) === mIdStr);
                        if (found && normalizeHints(found).length > 0) return found;
                    }
                }
                for (let i = 0; i < global.localStorage.length; i++) {
                    const key = global.localStorage.key(i);
                    if (!key || !key.startsWith('toansmart_mq_')) continue;
                    const arr = JSON.parse(global.localStorage.getItem(key) || '[]');
                    if (Array.isArray(arr)) {
                        const found = arr.find(q => q && String(q.id) === mIdStr);
                        if (found && normalizeHints(found).length > 0) return found;
                    }
                }
            }
        } catch (_) {}

        // Tìm trong QuestionBankSeed nếu có
        try {
            if (global.QuestionBankSeed && Array.isArray(global.QuestionBankSeed.questions)) {
                const found = global.QuestionBankSeed.questions.find(q => q && String(q.id) === mIdStr);
                if (found && normalizeHints(found).length > 0) return found;
            }
        } catch (_) {}

        return null;
    }

    function resolveEffectiveHints(question, masterOrList) {
        if (!question || typeof question !== 'object') {
            return { hints: [], isInherited: false, sourceMasterId: null };
        }

        const own = normalizeHints(question);
        if (own.length > 0) {
            return { hints: own, isInherited: false, sourceMasterId: null };
        }

        const famId = question.family_id;
        if (famId && String(famId) !== String(question.id)) {
            const master = findMasterInCollection(famId, masterOrList);
            if (master) {
                const masterHints = normalizeHints(master);
                if (masterHints.length > 0) {
                    return {
                        hints: masterHints,
                        isInherited: true,
                        sourceMasterId: String(master.id || famId)
                    };
                }
            }
        }

        return { hints: [], isInherited: false, sourceMasterId: null };
    }

    function attachHintsToQuestion(targetObj, hints) {
        if (!targetObj || typeof targetObj !== 'object') return [];
        const normalized = normalizeHints(hints);
        targetObj.pedagogical_hints = normalized;
        if (!targetObj.source_metadata || typeof targetObj.source_metadata !== 'object') {
            targetObj.source_metadata = {};
        } else {
            targetObj.source_metadata = { ...targetObj.source_metadata };
        }
        targetObj.source_metadata.pedagogical_hints = normalized;
        return normalized;
    }

    function escapeRegex(str) {
        return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function checkSpoilerWarnings(hints, question) {
        const list = normalizeHints(hints);
        const warnings = [];
        const qType = (question && question.question_type) || 'multiple_choice';
        const shortAns = question && question.question_type === 'short_answer'
            ? String((question.options && question.options[0]) || question.correct_option || '').trim()
            : '';

        list.forEach((h, idx) => {
            const plain = stripHtmlToPlain(h.content);
            if (!plain) return;

            if (/\b(?:chọn|khoanh|kết\s*luận|suy\s*ra\s*đáp\s*án)\s*(?:đáp\s*án|phương\s*án|câu)?\s*[A-D]\b/i.test(plain)
                || /\b(?:đáp\s*án|phương\s*án)\s*(?:đúng\s*)?(?:là|:)\s*[A-D]\b/i.test(plain)) {
                warnings.push(`Nấc ${idx + 1} có dấu hiệu nhắc trực tiếp đáp án chữ cái (A/B/C/D).`);
            }

            if (qType === 'true_false' && /\b(?:mệnh\s*đề|ý|câu)\s*[a-d]\s*(?:là\s*)?(?:đúng|sai)\b/i.test(plain)) {
                warnings.push(`Nấc ${idx + 1} có dấu hiệu kết luận Đúng/Sai cho mệnh đề cụ thể.`);
            }

            if (shortAns && shortAns.length >= 1 && shortAns.length <= 24) {
                const reAns = new RegExp(`(?:đáp\\s*số|kết\\s*quả\\s*cuối\\s*cùng|đáp\\s*án)\\s*(?:là|:|=)\\s*${escapeRegex(shortAns)}(?:\\b|\\s|$|\\.|,)`, 'i');
                if (reAns.test(plain)) {
                    warnings.push(`Nấc ${idx + 1} có dấu hiệu lộ giá trị đáp số cuối (${shortAns}).`);
                }
            }
        });

        return warnings;
    }

    function sanitizeNoSpoilerText(content, question) {
        if (!content) return '';
        let out = String(content).trim();
        out = out.replace(/[\s\.;]*(?:Vậy\s+)?(?:ta\s+)?(?:chọn|khoanh)\s+(?:đáp\s*án|phương\s*án)\s*[A-D]\s*[\.\!]?\s*$/i, '').trim();
        out = out.replace(/[\s\.;]*(?:Đáp\s*án\s*(?:đúng\s*)?(?:là|:)\s*[A-D])\s*[\.\!]?\s*$/i, '').trim();
        if (question && question.question_type === 'short_answer') {
            const ans = String((question.options && question.options[0]) || question.correct_option || '').trim();
            if (ans && ans.length <= 24) {
                const tailRe = new RegExp(`[\\s\\.;]*(?:Đáp\\s*số|Kết\\s*quả)\\s*(?:là|:|=)\\s*${escapeRegex(ans)}\\s*[\\.\\!]?\\s*$`, 'i');
                out = out.replace(tailRe, '').trim();
            }
        }
        return out;
    }

    function renderHintContentHtml(rawContent) {
        if (!rawContent) return '';
        if (global.TikZRenderer && typeof global.TikZRenderer.renderRichHtmlSafe === 'function') {
            return global.TikZRenderer.renderRichHtmlSafe(rawContent);
        }
        return escHtml(rawContent).replace(/\n/g, '<br>');
    }

    function renderHintsHtml(hints, options = {}) {
        const list = normalizeHints(hints);
        if (list.length === 0) return '';
        const limit = typeof options.revealedCount === 'number'
            ? Math.max(0, Math.min(list.length, options.revealedCount))
            : list.length;
        const visible = list.slice(0, limit);
        if (visible.length === 0) return '';

        const compact = !!options.compact;
        return visible.map((h, idx) => `
            <div class="ph-step-item" style="background:#FFFFFF; border:1px solid #FDE68A; border-left:4px solid #F59E0B; border-radius:9px; padding:${compact ? '8px 11px' : '11px 14px'}; margin-bottom:${idx < visible.length - 1 ? '8px' : '0'};">
                <div style="display:flex; align-items:center; gap:7px; margin-bottom:4px; flex-wrap:wrap;">
                    <span style="background:#FEF3C7; color:#92400E; border:1px solid #FCD34D; font-size:0.72rem; font-weight:800; padding:2px 8px; border-radius:999px;">Nấc ${idx + 1}/${list.length}</span>
                    <strong style="font-size:${compact ? '0.82rem' : '0.88rem'}; color:#78350F;">${escHtml(h.title || DEFAULT_STEP_TITLES[idx] || `Gợi ý ${idx + 1}`)}</strong>
                </div>
                <div class="math-render" style="font-size:${compact ? '0.84rem' : '0.92rem'}; line-height:1.6; color:#1E293B; word-break:break-word;">
                    ${renderHintContentHtml(h.content)}
                </div>
            </div>
        `).join('');
    }

    function repairLatexControlChars(str) {
        if (!str) return '';
        return String(str)
            .replace(/\x08([A-Za-z])/g, '\\b$1')
            .replace(/\x0c([A-Za-z])/g, '\\f$1')
            .replace(/\t(kz|ext|imes|an|heta|au|o\b|riangle|ikz)/gi, '\\t$1')
            .replace(/\r(ight|ho)/gi, '\\r$1');
    }

    function repairAndParseJsonText(candidate) {
        try {
            return JSON.parse(candidate);
        } catch (_) {}

        let out = '';
        let inStr = false;
        const latexNRe = /^n(?:ode|eq|abla|u|i|ot|ewcommand)\b/;
        for (let i = 0; i < candidate.length; i++) {
            const ch = candidate[i];
            if (!inStr) {
                if (ch === '"') {
                    inStr = true;
                    out += ch;
                } else if (ch === ',') {
                    let j = i + 1;
                    while (j < candidate.length && /\s/.test(candidate[j])) j++;
                    if (candidate[j] === '}' || candidate[j] === ']') continue;
                    out += ch;
                } else {
                    out += ch;
                }
                continue;
            }
            if (ch === '"') {
                inStr = false;
                out += ch;
            } else if (ch === '\n') {
                out += '\\n';
            } else if (ch === '\r') {
                out += '\\r';
            } else if (ch === '\t') {
                out += '\\t';
            } else if (ch === '\\') {
                const next = candidate[i + 1];
                if (next === undefined) continue;
                if (next === '"' || next === '\\' || next === '/') {
                    out += '\\' + next;
                    i++;
                } else if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(candidate.slice(i + 2, i + 6))) {
                    out += candidate.slice(i, i + 6);
                    i += 5;
                } else if (next === 'b' || next === 'f' || next === 't' || next === 'r') {
                    const after = candidate[i + 2] || '';
                    out += (/[A-Za-z]/.test(after) ? '\\\\' : '\\') + next;
                    i++;
                } else if (next === 'n') {
                    out += (latexNRe.test(candidate.slice(i + 1)) ? '\\\\n' : '\\n');
                    i++;
                } else {
                    out += '\\\\' + next;
                    i++;
                }
            } else {
                out += ch;
            }
        }
        return JSON.parse(out);
    }

    function parseJsonFromGeminiResponse(rawText) {
        if (!rawText) throw new Error('Gemini trả về nội dung rỗng.');
        let cleaned = String(rawText).trim();
        const fencedMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
        if (fencedMatch) cleaned = fencedMatch[1].trim();
        try {
            return repairAndParseJsonText(cleaned);
        } catch (_) {
            const firstBrace = cleaned.indexOf('{');
            const lastBrace = cleaned.lastIndexOf('}');
            if (firstBrace !== -1 && lastBrace > firstBrace) {
                return repairAndParseJsonText(cleaned.slice(firstBrace, lastBrace + 1));
            }
            const firstBracket = cleaned.indexOf('[');
            const lastBracket = cleaned.lastIndexOf(']');
            if (firstBracket !== -1 && lastBracket > firstBracket) {
                return { hints: repairAndParseJsonText(cleaned.slice(firstBracket, lastBracket + 1)) };
            }
            throw new Error('Không thể phân tích JSON gợi ý từ phản hồi AI.');
        }
    }

    function buildPedagogicalPrompt(question) {
        const qType = (question && question.question_type) || 'multiple_choice';
        const diff = (question && question.difficulty) || 'TH';
        const qText = stripHtmlToPlain(question && (question.question_text || question.question) || '');
        const expText = stripHtmlToPlain(question && question.explanation || '');
        const hasTikz = Boolean(question && question.tikz_code && question.tikz_code.trim());
        const hasImg = Boolean(question && question.fallback_image_url);

        let optionsBlock = '';
        const opts = Array.isArray(question && question.options) ? question.options : [];
        if (qType === 'multiple_choice' && opts.length > 0) {
            const letters = ['A', 'B', 'C', 'D'];
            optionsBlock = 'CÁC PHƯƠNG ÁN TRẮC NGHIỆM (CHỈ ĐỂ AI HIỂU NGỮ CẢNH, TUYỆT ĐỐI KHÔNG NÊU CHỮ CÁI ĐÁP ÁN):\n'
                + opts.map((o, i) => `${letters[i] || (i + 1)}. ${stripHtmlToPlain(typeof o === 'object' ? o.text : o)}`).join('\n');
        } else if (qType === 'true_false' && opts.length > 0) {
            const labels = ['a', 'b', 'c', 'd'];
            optionsBlock = 'CÁC MỆNH ĐỀ ĐÚNG/SAI (TUYỆT ĐỐI KHÔNG KẾT LUẬN MỆNH ĐỀ NÀO ĐÚNG HAY SAI):\n'
                + opts.map((o, i) => `${labels[i] || (i + 1)}) ${stripHtmlToPlain(typeof o === 'object' ? o.text : o)}`).join('\n');
        } else if (qType === 'short_answer') {
            optionsBlock = 'DẠNG CÂU HỎI: Trả lời ngắn (điền số). TUYỆT ĐỐI KHÔNG NÊU CON SỐ ĐÁP ÁN CUỐI CÙNG.';
        }

        const stepGuidance = diff === 'NB'
            ? 'Câu mức Nhận biết (NB): tạo 1 hoặc 2 nấc thật gọn nhẹ (nhắc khái niệm/dấu hiệu nhận biết + cách đọc nhanh).'
            : (diff === 'TH'
                ? 'Câu mức Thông hiểu (TH): tạo 2 nấc (Nấc 1: định hướng phương pháp; Nấc 2: công thức/bước biến đổi đầu tiên).'
                : 'Câu mức Vận dụng / Vận dụng cao (VD/VDC): tạo 3 nấc mở dần (Nấc 1: nhận diện dạng & chiến lược; Nấc 2: công thức then chốt / ẩn phụ; Nấc 3: nút thắt cuối & bẫy thường gặp).');

        return `Bạn là giáo viên Toán THPT dày dạn kinh nghiệm theo chuẩn sư phạm GDPT 2025 Việt Nam.
Hãy soạn bộ "Phương pháp giải / Gợi ý mở khóa từng nấc" để giúp học sinh tự tìm ra lời giải khi vừa làm sai.

THÔNG TIN CÂU HỎI:
- Dạng bài: ${qType}
- Độ khó: ${diff}
- Đề bài: ${qText || '(Xem hình vẽ đính kèm)'}
${hasTikz ? '- Có hình vẽ / bảng biến thiên TikZ đính kèm.\n' : ''}${hasImg ? '- Có ảnh minh họa đính kèm.\n' : ''}${optionsBlock ? optionsBlock + '\n' : ''}${expText ? `- Lời giải tham khảo (CHỈ DÀNH CHO GIÁO VIÊN, KHÔNG CHÉP NGUYÊN VĂN ĐÁP ÁN): ${expText}\n` : ''}
YÊU CẦU SƯ PHẠM BẮT BUỘC:
1. ${stepGuidance}
2. Số nấc từ 1 đến 3. Mỗi nấc gồm "title" (ngắn gọn 3-7 từ) và "content" (súc tích 1-3 câu, trình bày công thức toán trong $...$).
3. QUY TẮC CẤM LỘ ĐÁP ÁN (TUYỆT ĐỐI TUÂN THỦ):
   - KHÔNG được ghi "Chọn A/B/C/D", "Đáp án đúng là...", hoặc chỉ ra đáp án đúng thuộc phương án nào.
   - Với Đúng/Sai: KHÔNG kết luận mệnh đề a/b/c/d là Đúng hay Sai; chỉ gợi ý cách kiểm tra từng tính chất.
   - Với Trả lời ngắn: KHÔNG ghi giá trị số kết quả cuối cùng; dừng ở bước thiết lập biểu thức/phương trình để học sinh tự tính bước cuối.
4. Viết tiếng Việt tự nhiên, khích lệ tư duy tự lực. Chỉ dùng ký hiệu LaTeX tiêu chuẩn trong $...$ (ví dụ $y'$, $\\Delta$, $(-\\infty; 1)$).

Trả về DUY NHẤT JSON hợp lệ dạng:
{
  "hints": [
    { "title": "...", "content": "..." }
  ]
}`;
    }

    async function generateHintsWithAI(question, options = {}) {
        let apiKey = (global.GeminiKeyManager && typeof global.GeminiKeyManager.getApiKey === 'function')
            ? global.GeminiKeyManager.getApiKey()
            : (global.localStorage ? (global.localStorage.getItem('toan_smart_gemini_api_key') || '') : '');

        if ((!apiKey || apiKey.trim().length < 15) && options.interactive !== false) {
            if (global.GeminiKeyManager && typeof global.GeminiKeyManager.ensureKey === 'function') {
                apiKey = await global.GeminiKeyManager.ensureKey({
                    reason: 'Cần Google Gemini API Key để AI tự động soạn Phương pháp giải / Gợi ý sư phạm.'
                });
            }
        }

        if (!apiKey || apiKey.trim().length < 15) {
            const err = new Error('Chưa có Google Gemini API Key.');
            err.code = 'MISSING_KEY';
            throw err;
        }

        const defaultModels = [
            'gemini-flash-lite-latest',
            'gemini-2.5-flash',
            'gemini-flash-latest',
            'gemini-3.1-flash-lite',
            'gemini-3-flash-preview'
        ];
        const candidateModels = (global.GeminiKeyManager && typeof global.GeminiKeyManager.getCandidateModels === 'function')
            ? global.GeminiKeyManager.getCandidateModels(defaultModels)
            : defaultModels;

        const prompt = buildPedagogicalPrompt(question);
        const body = {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                response_mime_type: 'application/json',
                temperature: 0.25
            }
        };

        let lastError = null;
        for (let i = 0; i < candidateModels.length; i++) {
            const model = candidateModels[i];
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 30000);
            try {
                const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`;
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body),
                    signal: controller.signal
                });
                clearTimeout(timeoutId);

                if (!response.ok) {
                    const errData = await response.json().catch(() => ({}));
                    const errMsg = errData.error?.message || `HTTP ${response.status}`;

                    if (response.status === 400 || response.status === 403 || errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED')) {
                        const err = new Error('Gemini API Key không hợp lệ hoặc chưa bật dịch vụ Gemini API.');
                        err.code = 'INVALID_KEY';
                        throw err;
                    }
                    if (response.status === 429 || errMsg.includes('RESOURCE_EXHAUSTED')) {
                        lastError = new Error('Gemini API đang chạm giới hạn lượt gọi (429). Vui lòng đợi ít giây rồi thử lại.');
                        lastError.code = 'QUOTA_EXCEEDED';
                        await new Promise(r => setTimeout(r, 600));
                        continue;
                    }
                    if (response.status === 404 || response.status === 503) {
                        lastError = new Error(`Model ${model} không khả dụng (${response.status}).`);
                        await new Promise(r => setTimeout(r, 400));
                        continue;
                    }
                    lastError = new Error(errMsg);
                    continue;
                }

                const data = await response.json();
                const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
                const parsed = parseJsonFromGeminiResponse(rawText);
                const rawHints = Array.isArray(parsed) ? parsed : (parsed.hints || []);
                const sanitized = normalizeHints(rawHints).map(h => ({
                    title: repairLatexControlChars(h.title),
                    content: sanitizeNoSpoilerText(repairLatexControlChars(h.content), question)
                }));
                const finalHints = normalizeHints(sanitized);
                const warnings = checkSpoilerWarnings(finalHints, question);
                return {
                    hints: finalHints,
                    warnings,
                    model
                };
            } catch (err) {
                clearTimeout(timeoutId);
                if (err.code === 'INVALID_KEY') throw err;
                lastError = err;
                if (err.name === 'AbortError') {
                    lastError = new Error('Yêu cầu AI quá thời gian phản hồi (30s).');
                }
            }
        }

        throw lastError || new Error('Không thể gọi Gemini AI tạo gợi ý.');
    }

    global.PedagogicalHints = {
        MAX_HINTS,
        DEFAULT_STEP_TITLES,
        normalizeHints,
        resolveEffectiveHints,
        attachHintsToQuestion,
        checkSpoilerWarnings,
        renderHintsHtml,
        renderHintContentHtml,
        generateHintsWithAI,
        stripHtmlToPlain
    };
})(window);
