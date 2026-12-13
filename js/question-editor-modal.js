// ============================================================================
// TOÁN SMART - SHARED DOCS-STYLE QUESTION EDITOR MODAL (SINGLE SOURCE OF TRUTH)
// Dùng chung cho Import Studio & Quản Lý Học Liệu (Master + Biến thể)
// Tính năng:
//  - Trình soạn thảo trực quan Docs (WYSIWYG) cho Đề bài, Phương án & Lời giải
//  - 1 thanh công cụ chung dính đầu modal + Ctrl+V dán ảnh + chèn nhiều hình/TikZ
//  - Click 1 lần vào hình -> khung chọn + tay nắm kéo resize + thanh nổi nhanh
//  - Click đúp vào hình -> Hộp Thuộc tính Hình ảnh (+ TikZ Studio / AI->Vector)
//  - Click nút "Công thức" hoặc gõ nhanh $...$ -> chip KaTeX; Click đúp -> MathLive
//  - Nút "Xem như học sinh" -> Modal làm thử tương tác giống 100% học sinh thấy
// ============================================================================

(function (global) {
    'use strict';

    let workingDraft = null;
    let activeOptions = {};
    let activeDocEditorEl = null;
    let savedRange = null;
    let selectedMediaEl = null;
    let editingMediaEl = null;
    let editingMathChip = null;
    let mathFallbackTargetEl = null;
    let studentPreviewState = { selected: null, checked: false, draft: null };
    const MEDIA_CLIPBOARD_MARKER = '__TOANSMART_MEDIA_FIG__';
    let copiedMediaHtml = null;
    let copiedMediaIsCut = false;
    let copiedMediaAt = 0;
    let mediaClipboardStatus = 'none'; // 'none' | 'pending' | 'ok' | 'failed'
    let suppressNextMediaClick = false;
    let toastTimerId = null;

    function escHtml(str) {
        if (str === undefined || str === null) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function encodeAttr(str) {
        if (!str) return '';
        try { return encodeURIComponent(String(str)); } catch (_) { return ''; }
    }

    function decodeAttr(str) {
        if (!str) return '';
        try { return decodeURIComponent(String(str)); } catch (_) { return String(str); }
    }

    function stripOptionPrefix(text, type = 'multiple_choice') {
        const s = String(text || '').trim();
        if (type === 'true_false') {
            return s.replace(/^[a-d1-4][\.\)\:]\s*/i, '').trim();
        }
        return s.replace(/^[A-D][\.\)\:]\s*/i, '').trim();
    }

    function cloneQuestion(q) {
        if (!q) {
            return {
                question_type: 'multiple_choice',
                difficulty: 'NB',
                question_text: '',
                options: ['', '', '', ''],
                correct_option: 0,
                explanation: '',
                pedagogical_hints: [],
                source_metadata: {},
                tikz_code: '',
                svg_code: '',
                fallback_image_url: ''
            };
        }
        const copy = JSON.parse(JSON.stringify(q));
        if (global.PedagogicalHints && typeof global.PedagogicalHints.normalizeHints === 'function') {
            copy.pedagogical_hints = global.PedagogicalHints.normalizeHints(copy);
        } else if (!Array.isArray(copy.pedagogical_hints)) {
            copy.pedagogical_hints = [];
        }
        return copy;
    }

    const SHARED_CSS = `
        #editModal { display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.52); backdrop-filter: blur(5px); z-index: 1055; align-items: center; justify-content: center; padding: 12px; opacity: 0; pointer-events: none; transition: opacity 0.2s ease; }
        #editModal.active { display: flex; opacity: 1; pointer-events: all; }
        #editModal .qe-modal-shell { background: #FFFFFF; border-radius: 18px; width: 100%; max-width: 920px; max-height: 94vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.38); border: 1px solid #E2E8F0; }
        .qe-modal-header { display: flex; justify-content: space-between; align-items: center; padding: 11px 18px; border-bottom: 1px solid #E2E8F0; background: #FFFFFF; flex-shrink: 0; }
        .qe-meta-strip { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 18px; background: #F8FAFC; border-bottom: 1px solid #E2E8F0; flex-wrap: wrap; flex-shrink: 0; }
        .qe-sticky-toolbar { display: flex; align-items: center; gap: 3px; padding: 6px 14px; background: #FFFFFF; border-bottom: 1px solid #CBD5E1; flex-wrap: nowrap; overflow-x: auto; flex-shrink: 0; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04); z-index: 15; }
        .qe-tb-btn { min-width: 28px; height: 28px; padding: 0 6px; border-radius: 7px; border: 1px solid transparent; background: transparent; color: #334155; font-size: 0.78rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px; transition: all 0.12s; white-space: nowrap; flex-shrink: 0; }
        .qe-tb-btn:hover { background: #F1F5F9; border-color: #CBD5E1; color: #0F172A; }
        .qe-tb-btn.accent-math { background: #EEF2FF; border-color: #C7D2FE; color: #4338CA; }
        .qe-tb-btn.accent-math:hover { background: #E0E7FF; }
        .qe-tb-btn.accent-img { background: #F0F9FF; border-color: #BAE6FD; color: #0369A1; }
        .qe-tb-btn.accent-img:hover { background: #E0F2FE; }
        .qe-tb-btn.accent-tikz { background: #F0FDF4; border-color: #BBF7D0; color: #166534; }
        .qe-tb-btn.accent-tikz:hover { background: #DCFCE7; }
        .qe-tb-btn.accent-crop { background: #FEF3C7; border-color: #FDE68A; color: #92400E; }
        .qe-tb-sep { width: 1px; height: 20px; background: #CBD5E1; margin: 0 3px; flex-shrink: 0; }
        .qe-modal-scroll { flex: 1; overflow-y: auto; padding: 14px 18px; background: #F8FAFC; }
        .qe-section-lbl { font-size: 0.8rem; font-weight: 800; color: #334155; margin-bottom: 5px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .qe-doc-editor { background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 11px; padding: 11px 14px; font-size: 0.94rem; line-height: 1.7; color: #0F172A; outline: none; transition: border-color 0.15s, box-shadow 0.15s; min-height: 115px; word-break: break-word; }
        .qe-doc-editor:focus { border-color: #4F46E5; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.12); }
        .qe-doc-editor.qe-doc-mini { min-height: 44px; padding: 7px 10px; font-size: 0.88rem; line-height: 1.5; flex: 1; border-radius: 8px; }
        .qe-doc-editor.qe-doc-exp { min-height: 82px; font-size: 0.9rem; }
        .qe-doc-editor.qe-doc-hint { min-height: 54px; padding: 8px 11px; font-size: 0.88rem; line-height: 1.55; border-color: #FDE68A; }
        .qe-doc-editor.qe-doc-hint:focus { border-color: #D97706; box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.14); }
        .qe-hints-box { background: #FFFBEB; border: 1.5px solid #FDE68A; border-radius: 12px; padding: 11px 13px; }
        .qe-hint-card { background: #FFFFFF; border: 1px solid #FCD34D; border-left: 4px solid #F59E0B; border-radius: 10px; padding: 9px 10px; }
        .qe-hint-card-head { display: flex; align-items: center; gap: 7px; margin-bottom: 6px; }
        .qe-hint-step-pill { background: #FEF3C7; color: #92400E; border: 1px solid #FCD34D; font-size: 0.72rem; font-weight: 800; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
        .qe-hint-title { flex: 1; padding: 4px 8px; border: 1px solid #E2E8F0; border-radius: 7px; font-size: 0.82rem; font-weight: 700; color: #1E293B; background: #F8FAFC; }
        .qe-hint-title:focus { outline: none; border-color: #F59E0B; background: #FFFFFF; }
        .qe-hint-inherited-banner { background: #EEF2FF; border: 1px dashed #818CF8; border-radius: 9px; padding: 8px 11px; margin-bottom: 8px; font-size: 0.8rem; color: #312E81; }
        .qe-hint-warning { background: #FEF2F2; border: 1px solid #FCA5A5; border-radius: 9px; padding: 7px 11px; margin-bottom: 8px; font-size: 0.78rem; color: #991B1B; font-weight: 600; }
        .qe-doc-editor:empty::before { content: attr(data-placeholder); color: #94A3B8; font-style: italic; pointer-events: none; }
        .qe-doc-editor figure.ts-media { position: relative; cursor: grab; border: 2px solid transparent; padding: 4px; transition: border-color 0.15s, box-shadow 0.15s, opacity 0.15s; user-select: none; background: #FFFFFF; outline: none; }
        .qe-doc-editor figure.ts-media:hover { border-color: #A5B4FC; }
        .qe-doc-editor figure.ts-media.is-selected { border-color: #4F46E5 !important; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.16); }
        .qe-doc-editor figure.ts-media.is-dragging { opacity: 0.35; cursor: grabbing; }
        #qeMediaDropLine { display: none; position: fixed; height: 3px; background: #4F46E5; border-radius: 999px; pointer-events: none; z-index: 1068; box-shadow: 0 0 8px rgba(79, 70, 229, 0.55); }
        #qeMediaDropLine::before, #qeMediaDropLine::after { content: ''; position: absolute; top: 50%; transform: translateY(-50%); width: 9px; height: 9px; border-radius: 50%; background: #4F46E5; border: 2px solid #FFFFFF; }
        #qeMediaDropLine::before { left: -4px; }
        #qeMediaDropLine::after { right: -4px; }
        #qeMediaDragGhost { display: none; position: fixed; z-index: 1069; pointer-events: none; background: #0F172A; color: #FFFFFF; padding: 5px 11px; border-radius: 999px; font-size: 0.76rem; font-weight: 700; box-shadow: 0 8px 20px rgba(15, 23, 42, 0.35); align-items: center; gap: 6px; white-space: nowrap; }
        #qeMediaToast { display: none; position: fixed; bottom: 26px; left: 50%; transform: translateX(-50%); z-index: 1090; background: #0F172A; color: #FFFFFF; padding: 7px 14px; border-radius: 999px; font-size: 0.78rem; font-weight: 700; box-shadow: 0 10px 24px rgba(15, 23, 42, 0.3); pointer-events: none; }
        .ts-resize-handle { position: absolute; width: 12px; height: 12px; background: #4F46E5; border: 2px solid #FFFFFF; border-radius: 3px; box-shadow: 0 1px 4px rgba(15, 23, 42, 0.35); z-index: 6; }
        .ts-resize-handle.se { right: -6px; bottom: -6px; cursor: nwse-resize; }
        .ts-resize-handle.sw { left: -6px; bottom: -6px; cursor: nesw-resize; }
        .ts-resize-handle.e { right: -6px; top: 50%; transform: translateY(-50%); cursor: ew-resize; }
        .ts-width-badge { position: absolute; bottom: 6px; left: 50%; transform: translateX(-50%); background: rgba(15, 23, 42, 0.82); color: #FFFFFF; font-size: 0.68rem; font-weight: 700; padding: 1px 7px; border-radius: 999px; pointer-events: none; z-index: 7; white-space: nowrap; }
        .qe-doc-editor span.ts-math { display: inline-flex; align-items: center; padding: 1px 5px; margin: 0 1px; border-radius: 5px; background: #F8FAFC; border: 1px solid #E2E8F0; cursor: pointer; vertical-align: middle; user-select: none; transition: background 0.12s, border-color 0.12s; }
        .qe-doc-editor span.ts-math:hover { background: #EEF2FF; border-color: #818CF8; }
        #qeMediaQuickBar { display: none; position: fixed; z-index: 1060; background: #0F172A; color: #FFFFFF; padding: 4px 6px; border-radius: 10px; box-shadow: 0 10px 25px rgba(15, 23, 42, 0.35); align-items: center; gap: 3px; border: 1px solid #334155; }
        #qeMediaQuickBar.active { display: flex; }
        .qe-qb-btn { border: none; background: transparent; color: #E2E8F0; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
        .qe-qb-btn:hover { background: #1E293B; color: #FFFFFF; }
        .qe-qb-btn.ai { background: #4F46E5; color: #FFFFFF; }
        .qe-qb-btn.ai:hover { background: #4338CA; }
        .qe-qb-btn.danger { color: #FCA5A5; }
        .qe-qb-btn.danger:hover { background: #7F1D1D; color: #FFFFFF; }
        .qb-radio-label { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; font-size: 0.8rem; padding: 3px 6px; border-radius: 7px; border: 1px solid transparent; transition: all 0.15s; white-space: nowrap; }
        .qb-radio-label:hover { background: #E2E8F0; }
        .qb-radio-label input[type="radio"] { accent-color: #4F46E5; margin: 0; cursor: pointer; }
        .qe-diff-badge { padding: 2px 8px; border-radius: 6px; font-size: 0.74rem; font-weight: 800; letter-spacing: 0.02em; display: inline-block; }
        .qe-diff-badge.diff-nb { background: #D1FAE5; color: #065F46; }
        .qe-diff-badge.diff-th { background: #DBEAFE; color: #1E40AF; }
        .qe-diff-badge.diff-vd { background: #FEF3C7; color: #92400E; }
        .qe-diff-badge.diff-vdc { background: #FEE2E2; color: #991B1B; }
        .qe-modal-footer { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 11px 18px; border-top: 1px solid #E2E8F0; background: #FFFFFF; flex-shrink: 0; flex-wrap: wrap; }
        #qeStudentPreviewModal { display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.56); backdrop-filter: blur(4px); z-index: 1070; align-items: center; justify-content: center; padding: 16px; }
        #qeStudentPreviewModal.active { display: flex; }
        #qeStudentPreviewModal .qe-sp-card { background: #FFFFFF; border-radius: 18px; width: 100%; max-width: 780px; max-height: 90vh; overflow-y: auto; padding: 22px 24px; box-shadow: 0 25px 50px rgba(15, 23, 42, 0.4); border: 1px solid #E2E8F0; }
        #qeSpOptionsBody { container-type: inline-size; }
        .qe-sp-mc-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; align-items: stretch; }
        @container (min-width: 360px) { .qe-sp-mc-grid.layout-4col { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @container (min-width: 500px) { .qe-sp-mc-grid.layout-2col { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @container (min-width: 540px) { .qe-sp-mc-grid.layout-media { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @container (min-width: 600px) { .qe-sp-mc-grid.layout-4col { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
        #qeMediaPropsModal { display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); backdrop-filter: blur(3px); z-index: 1075; align-items: center; justify-content: center; padding: 16px; isolation: isolate; }
        #qeMediaPropsModal.active { display: flex; }
        #qeMediaPropsModal .qe-mp-card { background: #FFFFFF; border-radius: 16px; width: 100%; max-width: 540px; max-height: 90vh; overflow-y: auto; padding: 20px; box-shadow: 0 24px 48px rgba(15, 23, 42, 0.38); border: 1px solid #CBD5E1; position: relative; z-index: 2; }
        #qeMathInsertModal { display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); backdrop-filter: blur(3px); z-index: 1080; align-items: center; justify-content: center; padding: 16px; isolation: isolate; }
        #qeMathInsertModal.active { display: flex; }
        #qeMathInsertModal .qe-math-card { background: #FFFFFF; border-radius: 16px; padding: 20px; width: 100%; max-width: 520px; box-shadow: 0 20px 40px rgba(15, 23, 42, 0.35); border: 1px solid #CBD5E1; position: relative; z-index: 2; }
        #qeMathInsertModal math-field { width: 100%; min-height: 54px; padding: 8px 12px; border: 1.5px solid #93C5FD; border-radius: 10px; font-size: 1.15rem; background: #F8FAFC; display: block; }
        math-field { position: relative; z-index: 0 !important; contain: layout style; }
    `;

    const MODAL_HTML = `
    <div class="admin-modal" id="editModal">
        <div class="qe-modal-shell">
            <!-- Header -->
            <div class="qe-modal-header">
                <h3 id="qeModalTitle" style="margin: 0; font-size: 1.08rem; font-weight: 800; color: #1E293B; display: flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-pen-to-square" style="color: #4F46E5;"></i> Chỉnh Sửa Câu Hỏi
                </h3>
                <button type="button" onclick="closeEditModal()" style="border: none; background: #F1F5F9; font-size: 1.05rem; cursor: pointer; color: #64748B; width: 30px; height: 30px; border-radius: 8px; display:flex; align-items:center; justify-content:center;" title="Đóng"><i class="fa-solid fa-xmark"></i></button>
            </div>

            <form id="editQuestionForm" onsubmit="event.preventDefault(); saveEditModal();" style="display:flex; flex-direction:column; flex:1; overflow:hidden; margin:0;">
                <!-- Hàng 1: Định dạng & Mức độ -->
                <div class="qe-meta-strip">
                    <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 240px;">
                        <label style="font-weight: 700; font-size: 0.82rem; color: #475569; white-space: nowrap; margin: 0;">Định dạng:</label>
                        <select id="editQuestionType" class="form-control" onchange="onEditQuestionTypeChange()" style="flex: 1; max-width: 300px; padding: 5px 10px; border: 1px solid #CBD5E1; border-radius: 8px; font-weight: 600; font-size: 0.84rem; background: #FFFFFF;">
                            <option value="multiple_choice">Trắc nghiệm (A, B, C, D)</option>
                            <option value="true_false">Đúng / Sai (4 ý a, b, c, d)</option>
                            <option value="short_answer">Trả lời ngắn (Điền số)</option>
                        </select>
                    </div>

                    <div style="display: flex; align-items: center; gap: 4px; flex-wrap: nowrap;">
                        <span style="font-weight: 700; font-size: 0.82rem; color: #475569; margin-right: 2px;">Mức độ:</span>
                        <label class="qb-radio-label" title="Nhận biết"><input type="radio" name="editDifficulty" value="NB"> <span class="qe-diff-badge diff-nb">NB</span></label>
                        <label class="qb-radio-label" title="Thông hiểu"><input type="radio" name="editDifficulty" value="TH" checked> <span class="qe-diff-badge diff-th">TH</span></label>
                        <label class="qb-radio-label" title="Vận dụng"><input type="radio" name="editDifficulty" value="VD"> <span class="qe-diff-badge diff-vd">VD</span></label>
                        <label class="qb-radio-label" title="Vận dụng cao"><input type="radio" name="editDifficulty" value="VDC"> <span class="qe-diff-badge diff-vdc">VDC</span></label>
                    </div>
                </div>

                <!-- Thanh công cụ Docs dùng chung duy nhất -->
                <div id="qeUnifiedToolbar" class="qe-sticky-toolbar">
                    <button type="button" class="qe-tb-btn" title="In đậm (Ctrl+B)" onmousedown="event.preventDefault()" onclick="qeExecCmd('bold')"><i class="fa-solid fa-bold"></i></button>
                    <button type="button" class="qe-tb-btn" title="In nghiêng (Ctrl+I)" onmousedown="event.preventDefault()" onclick="qeExecCmd('italic')"><i class="fa-solid fa-italic"></i></button>
                    <button type="button" class="qe-tb-btn" title="Gạch chân (Ctrl+U)" onmousedown="event.preventDefault()" onclick="qeExecCmd('underline')"><i class="fa-solid fa-underline"></i></button>
                    <button type="button" class="qe-tb-btn" title="Chỉ số dưới" onmousedown="event.preventDefault()" onclick="qeExecCmd('subscript')"><i class="fa-solid fa-subscript"></i></button>
                    <button type="button" class="qe-tb-btn" title="Chỉ số trên" onmousedown="event.preventDefault()" onclick="qeExecCmd('superscript')"><i class="fa-solid fa-superscript"></i></button>
                    <input type="color" title="Màu chữ" value="#0F172A" onchange="qeExecCmd('foreColor', this.value)" style="width:26px; height:26px; padding:1px; border:1px solid #CBD5E1; border-radius:6px; background:#FFFFFF; cursor:pointer;">
                    <div class="qe-tb-sep"></div>
                    <button type="button" class="qe-tb-btn" title="Danh sách chấm" onmousedown="event.preventDefault()" onclick="qeExecCmd('insertUnorderedList')"><i class="fa-solid fa-list-ul"></i></button>
                    <button type="button" class="qe-tb-btn" title="Danh sách số" onmousedown="event.preventDefault()" onclick="qeExecCmd('insertOrderedList')"><i class="fa-solid fa-list-ol"></i></button>
                    <button type="button" class="qe-tb-btn" title="Xóa định dạng" onmousedown="event.preventDefault()" onclick="qeExecCmd('removeFormat')"><i class="fa-solid fa-eraser"></i></button>
                    <button type="button" class="qe-tb-btn" title="Hoàn tác" onmousedown="event.preventDefault()" onclick="qeExecCmd('undo')"><i class="fa-solid fa-rotate-left"></i></button>
                    <button type="button" class="qe-tb-btn" title="Làm lại" onmousedown="event.preventDefault()" onclick="qeExecCmd('redo')"><i class="fa-solid fa-rotate-right"></i></button>
                    <div class="qe-tb-sep"></div>
                    <button type="button" id="btnQeToolbarMath" class="qe-tb-btn accent-math" title="Chèn công thức toán tại vị trí con trỏ (hoặc gõ $...$)" onmousedown="event.preventDefault()" onclick="openQeMathInsertModal()">
                        <i class="fa-solid fa-square-root-variable"></i> <span>Công thức</span>
                    </button>
                    <button type="button" id="btnQeToolbarImg" class="qe-tb-btn accent-img" title="Chèn ảnh từ máy tính hoặc URL (cũng hỗ trợ dán Ctrl+V)" onmousedown="event.preventDefault()" onclick="triggerQeInsertImageFile()">
                        <i class="fa-solid fa-image"></i> <span>Ảnh</span>
                    </button>
                    <input type="file" id="qeHiddenImageFileInput" accept="image/*,.svg" style="display:none;" onchange="handleQeToolbarImageUpload(this)">
                    <button type="button" id="btnQeToolbarTikz" class="qe-tb-btn accent-tikz" title="Vẽ &amp; chèn hình TikZ / Đồ thị / Bảng biến thiên mới vào vị trí con trỏ" onmousedown="event.preventDefault()" onclick="insertNewTikzMediaAtCursor()">
                        <i class="fa-solid fa-bezier-curve"></i> <span>TikZ/BBT</span>
                    </button>
                    <button type="button" id="btnQeToolbarCrop" class="qe-tb-btn accent-crop" style="display:none;" title="Tự Crop ảnh từ trang đề gốc" onmousedown="event.preventDefault()" onclick="triggerQeCropImage()">
                        <i class="fa-solid fa-crop-simple"></i> <span>Crop</span>
                    </button>
                </div>

                <!-- Vùng cuộn Docs trực quan -->
                <div id="qeModalScrollArea" class="qe-modal-scroll">
                    <div style="margin-bottom: 14px;">
                        <div class="qe-section-lbl">
                            <span><i class="fa-solid fa-file-lines" style="color:#4F46E5;"></i> Đề bài <span style="font-weight:500; color:#64748B; font-size:0.74rem;">(Gõ <code>$...$</code> tự chuyển công thức • Kéo thả hoặc Ctrl+X/C/V để di chuyển hình • Click đúp sửa chi tiết)</span></span>
                        </div>
                        <div id="qeDocQuestion" class="qe-doc-editor" contenteditable="true" data-placeholder="Nhập nội dung đề bài trực quan tại đây..."></div>
                    </div>

                    <div id="editOptionsContainer" style="margin-bottom: 14px;"></div>

                    <div class="qe-hints-box" style="margin-bottom: 14px;">
                        <div class="qe-section-lbl" style="margin-bottom: 8px; flex-wrap: wrap;">
                            <span>
                                <i class="fa-solid fa-compass" style="color:#D97706;"></i> Phương pháp giải / Gợi ý sư phạm
                                <span id="qeHintsCountBadge" style="font-weight:700; color:#92400E; font-size:0.74rem; background:#FEF3C7; border:1px solid #FCD34D; padding:1px 7px; border-radius:999px; margin-left:4px;">0/3 nấc</span>
                            </span>
                            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                                <button type="button" id="btnQeAiHints" onclick="qeAiGenerateHints(this)" style="padding:4px 10px; border-radius:7px; border:1px solid #C7D2FE; background:#EEF2FF; color:#4338CA; font-weight:700; font-size:0.76rem; cursor:pointer; display:inline-flex; align-items:center; gap:5px;" title="Dùng Gemini AI tự tạo 1-3 nấc gợi ý phù hợp độ khó (không lộ đáp án)">
                                    <i class="fa-solid fa-wand-magic-sparkles"></i> AI tạo gợi ý
                                </button>
                                <button type="button" id="btnQeAddHintStep" onclick="qeAddHintStep()" style="padding:4px 10px; border-radius:7px; border:1px solid #FCD34D; background:#FFFFFF; color:#92400E; font-weight:700; font-size:0.76rem; cursor:pointer; display:inline-flex; align-items:center; gap:5px;">
                                    <i class="fa-solid fa-plus"></i> Thêm nấc
                                </button>
                            </div>
                        </div>
                        <div id="qeHintInheritedBanner" class="qe-hint-inherited-banner" style="display:none;"></div>
                        <div id="qeHintSpoilerWarn" class="qe-hint-warning" style="display:none;"></div>
                        <div id="qeHintsList" style="display:flex; flex-direction:column; gap:8px;"></div>
                        <div style="font-size:0.73rem; color:#78350F; margin-top:6px;">
                            <i class="fa-solid fa-shield-halved" style="color:#D97706;"></i> Gợi ý chỉ mở khóa từng nấc khi học sinh chọn sai để tự tìm lại lời giải. Tuyệt đối không ghi trực tiếp đáp án A/B/C/D hay kết quả cuối cùng.
                        </div>
                    </div>

                    <div>
                        <div class="qe-section-lbl">
                            <span><i class="fa-solid fa-lightbulb" style="color:#F59E0B;"></i> Hướng dẫn giải chi tiết <span style="font-weight:500; color:#64748B; font-size:0.74rem;">(Tùy chọn, hỗ trợ công thức &amp; hình minh họa)</span></span>
                        </div>
                        <div id="qeDocExplanation" class="qe-doc-editor qe-doc-exp" contenteditable="true" data-placeholder="Nhập hướng dẫn giải chi tiết..."></div>
                    </div>
                </div>

                <!-- Footer -->
                <div class="qe-modal-footer">
                    <button type="button" id="btnQeStudentPreview" class="btn" onclick="openQeStudentPreview()" style="width: auto; padding: 8px 16px; border-radius: 9px; border: 1.5px solid #C7D2FE; background: #EEF2FF; color: #4338CA; font-weight: 700; font-size: 0.85rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                        <i class="fa-solid fa-eye"></i> Xem như học sinh
                    </button>
                    <div style="display: flex; gap: 8px; align-items: center;">
                        <button type="button" class="btn btn-secondary" onclick="closeEditModal()" style="width: auto; padding: 8px 18px; border-radius: 9px; border: 1px solid #CBD5E1; background: #FFFFFF; font-weight: 600; font-size: 0.86rem; cursor: pointer;">
                            Hủy bỏ
                        </button>
                        <button type="submit" id="btnQeSave" class="btn btn-primary" style="width: auto; padding: 8px 22px; border-radius: 9px; background: #4F46E5; color: #FFFFFF; border: none; font-weight: 700; font-size: 0.86rem; cursor: pointer; display: flex; align-items: center; gap: 7px; box-shadow: 0 3px 10px rgba(79, 70, 229, 0.25);">
                            <i class="fa-solid fa-floppy-disk"></i> Lưu Thay Đổi
                        </button>
                    </div>
                </div>
            </form>
        </div>
    </div>

    <!-- Floating Quick-Bar when clicking an image/TikZ inside Docs editor -->
    <div id="qeMediaQuickBar">
        <button type="button" class="qe-qb-btn" onclick="qeQuickAlignMedia('left')" title="Căn trái"><i class="fa-solid fa-align-left"></i></button>
        <button type="button" class="qe-qb-btn" onclick="qeQuickAlignMedia('center')" title="Căn giữa"><i class="fa-solid fa-align-center"></i></button>
        <button type="button" class="qe-qb-btn" onclick="qeQuickAlignMedia('right')" title="Căn phải"><i class="fa-solid fa-align-right"></i></button>
        <div style="width:1px; height:16px; background:#334155; margin:0 2px;"></div>
        <button type="button" id="btnQbAiToVector" class="qe-qb-btn ai" onclick="qeRunAiVectorOnSelected(this)" style="display:none;" title="AI chuyển ảnh sang Vector (TikZ hoặc SVG)"><i class="fa-solid fa-wand-magic-sparkles"></i> AI ➔ Vector</button>
        <button type="button" id="btnQbSwitchMode" class="qe-qb-btn ai" onclick="qeSwitchAiVectorModeOnSelected(this)" style="display:none;" title="Đổi chế độ Vector bằng AI"><i class="fa-solid fa-repeat"></i> Đổi sang SVG</button>
        <button type="button" id="btnQbRevertImage" class="qe-qb-btn" onclick="qeRevertSelectedToImage()" style="display:none;" title="Khôi phục về ảnh gốc"><i class="fa-regular fa-image"></i> Ảnh gốc</button>
        <button type="button" class="qe-qb-btn" onclick="qeOpenTikzStudioOnSelected()" title="Mở Live TikZ Studio"><i class="fa-solid fa-sliders"></i> TikZ Studio</button>
        <button type="button" class="qe-qb-btn" onclick="openMediaPropsModal(null)" title="Chỉnh kích thước, căn lề, chú thích..."><i class="fa-solid fa-gear"></i> Thuộc tính</button>
        <button type="button" class="qe-qb-btn danger" onclick="qeDeleteSelectedMedia()" title="Xóa hình này"><i class="fa-solid fa-trash-can"></i></button>
    </div>

    <!-- Double-Click Media Properties Modal -->
    <div id="qeMediaPropsModal">
        <div class="qe-mp-card">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #E2E8F0; padding-bottom:10px; margin-bottom:14px;">
                <h4 style="margin:0; font-size:1.02rem; font-weight:800; color:#1E293B; display:flex; align-items:center; gap:7px;">
                    <i class="fa-solid fa-image" style="color:#4F46E5;"></i> Thuộc Tính Hình Ảnh / Hình Vẽ
                </h4>
                <button type="button" onclick="closeMediaPropsModal()" style="border:none; background:#F1F5F9; width:28px; height:28px; border-radius:7px; color:#64748B; cursor:pointer;"><i class="fa-solid fa-xmark"></i></button>
            </div>

            <div style="margin-bottom:12px;">
                <label style="display:flex; justify-content:space-between; font-size:0.82rem; font-weight:700; color:#334155; margin-bottom:6px;">
                    <span>Kích thước hiển thị (Width):</span>
                    <span id="qeMpWidthLabel" style="color:#4F46E5;">420px</span>
                </label>
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
                    <input type="range" id="qeMpWidthRange" min="100" max="760" step="10" value="420" oninput="onMediaPropWidthInput(this.value)" style="flex:1; accent-color:#4F46E5;">
                    <input type="number" id="qeMpWidthNumber" min="80" max="800" step="10" value="420" oninput="onMediaPropWidthInput(this.value)" style="width:74px; padding:4px 7px; border:1px solid #CBD5E1; border-radius:7px; font-size:0.84rem; font-weight:700;">
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button type="button" onclick="setMediaPropWidthPreset(180)" style="padding:3px 9px; font-size:0.74rem; border-radius:6px; border:1px solid #CBD5E1; background:#F8FAFC; cursor:pointer; font-weight:600;">Nhỏ (180px)</button>
                    <button type="button" onclick="setMediaPropWidthPreset(320)" style="padding:3px 9px; font-size:0.74rem; border-radius:6px; border:1px solid #CBD5E1; background:#F8FAFC; cursor:pointer; font-weight:600;">Vừa (320px)</button>
                    <button type="button" onclick="setMediaPropWidthPreset(460)" style="padding:3px 9px; font-size:0.74rem; border-radius:6px; border:1px solid #CBD5E1; background:#F8FAFC; cursor:pointer; font-weight:600;">BBT chuẩn (460px)</button>
                    <button type="button" onclick="setMediaPropWidthPreset(640)" style="padding:3px 9px; font-size:0.74rem; border-radius:6px; border:1px solid #CBD5E1; background:#F8FAFC; cursor:pointer; font-weight:600;">Rộng (640px)</button>
                </div>
            </div>

            <div style="margin-bottom:12px;">
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#334155; margin-bottom:6px;">Căn lề trong đoạn:</label>
                <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
                    <button type="button" id="qeMpAlignLeft" onclick="setMediaPropAlign('left')" style="padding:6px; border-radius:8px; border:1px solid #CBD5E1; background:#FFFFFF; font-weight:700; font-size:0.8rem; cursor:pointer;"><i class="fa-solid fa-align-left"></i> Căn trái</button>
                    <button type="button" id="qeMpAlignCenter" onclick="setMediaPropAlign('center')" style="padding:6px; border-radius:8px; border:1.5px solid #4F46E5; background:#EEF2FF; color:#4338CA; font-weight:700; font-size:0.8rem; cursor:pointer;"><i class="fa-solid fa-align-center"></i> Căn giữa</button>
                    <button type="button" id="qeMpAlignRight" onclick="setMediaPropAlign('right')" style="padding:6px; border-radius:8px; border:1px solid #CBD5E1; background:#FFFFFF; font-weight:700; font-size:0.8rem; cursor:pointer;"><i class="fa-solid fa-align-right"></i> Căn phải</button>
                </div>
            </div>

            <div style="margin-bottom:12px;">
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#334155; margin-bottom:5px;">Chú thích dưới hình (tùy chọn):</label>
                <input type="text" id="qeMpCaption" placeholder="VD: Đồ thị hàm số y = f(x)" style="width:100%; padding:7px 10px; border:1px solid #CBD5E1; border-radius:8px; font-size:0.86rem; box-sizing:border-box;">
            </div>

            <div style="display:flex; gap:6px; flex-wrap:wrap; padding:10px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:10px; margin-bottom:12px;">
                <button type="button" id="btnQeMpAiVector" onclick="qeMpConvertAiVector(this)" style="display:none; padding:6px 11px; border-radius:8px; border:1px solid #C7D2FE; background:#EEF2FF; color:#4338CA; font-weight:700; font-size:0.78rem; cursor:pointer;"><i class="fa-solid fa-wand-magic-sparkles"></i> AI ➔ Vector</button>
                <button type="button" onclick="qeMpOpenTikzStudio()" style="padding:6px 11px; border-radius:8px; border:1px solid #BBF7D0; background:#F0FDF4; color:#166534; font-weight:700; font-size:0.78rem; cursor:pointer;"><i class="fa-solid fa-sliders"></i> Mở Live TikZ Studio</button>
                <label style="padding:6px 11px; border-radius:8px; border:1px solid #CBD5E1; background:#FFFFFF; color:#334155; font-weight:700; font-size:0.78rem; cursor:pointer; margin:0;"><i class="fa-solid fa-upload"></i> Đổi ảnh/SVG<input type="file" id="qeMpReplaceFileInput" accept="image/*,.svg" style="display:none;" onchange="qeMpHandleReplaceFile(this)"></label>
                <button type="button" onclick="qeMpToggleRawCode()" style="padding:6px 11px; border-radius:8px; border:1px solid #CBD5E1; background:#FFFFFF; color:#334155; font-weight:700; font-size:0.78rem; cursor:pointer;"><i class="fa-solid fa-code"></i> Mã TikZ/SVG</button>
                <button type="button" onclick="qeMpDeleteMedia()" style="padding:6px 11px; border-radius:8px; border:1px solid #FECDD3; background:#FFF1F2; color:#EF4444; font-weight:700; font-size:0.78rem; cursor:pointer;"><i class="fa-solid fa-trash-can"></i> Xóa</button>
            </div>

            <div id="qeMpRawCodeWrap" style="display:none; margin-bottom:12px; padding:10px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:8px;">
                <label style="display:block; font-size:0.75rem; font-weight:700; color:#475569; margin-bottom:4px;">Mã TikZ (LaTeX):</label>
                <textarea id="qeMpTikzText" rows="3" style="width:100%; padding:6px; border:1px solid #CBD5E1; border-radius:6px; font-family:monospace; font-size:0.78rem; box-sizing:border-box; margin-bottom:6px;"></textarea>
                <label style="display:block; font-size:0.75rem; font-weight:700; color:#475569; margin-bottom:4px;">Hoặc mã SVG thô / URL ảnh:</label>
                <textarea id="qeMpSvgText" rows="2" style="width:100%; padding:6px; border:1px solid #CBD5E1; border-radius:6px; font-family:monospace; font-size:0.78rem; box-sizing:border-box; margin-bottom:6px;"></textarea>
                <input type="text" id="qeMpSrcUrl" placeholder="URL ảnh..." style="width:100%; padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.78rem; box-sizing:border-box;">
            </div>

            <div style="display:flex; justify-content:flex-end; gap:8px; border-top:1px solid #E2E8F0; padding-top:12px;">
                <button type="button" onclick="closeMediaPropsModal()" style="padding:7px 16px; border-radius:8px; border:1px solid #CBD5E1; background:#FFFFFF; color:#475569; font-weight:600; cursor:pointer;">Đóng</button>
                <button type="button" onclick="applyMediaPropsModal()" style="padding:7px 18px; border-radius:8px; border:none; background:#4F46E5; color:#FFFFFF; font-weight:700; cursor:pointer;"><i class="fa-solid fa-check"></i> Áp dụng</button>
            </div>
        </div>
    </div>

    <!-- Student Interactive Try-It Preview Modal -->
    <div id="qeStudentPreviewModal">
        <div class="qe-sp-card">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #E2E8F0; padding-bottom:10px; margin-bottom:14px;">
                <div style="display:flex; align-items:center; gap:8px;">
                    <span style="font-weight:800; font-size:1.05rem; color:#1E293B;"><i class="fa-solid fa-graduation-cap" style="color:#4F46E5;"></i> Xem Trước Giao Diện Học Sinh Làm Bài</span>
                    <span id="qeSpDiffBadge" class="qe-diff-badge diff-nb">NB</span>
                </div>
                <button type="button" onclick="closeQeStudentPreview()" style="border:none; background:#F1F5F9; width:30px; height:30px; border-radius:8px; color:#64748B; cursor:pointer;"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div id="qeSpQuestionBody" class="math-render" style="font-size:1rem; font-weight:400; line-height:1.7; color:#0F172A; margin-bottom:14px;"></div>
            <div id="qeSpOptionsBody" style="margin-bottom:14px;"></div>
            <div id="qeSpHintBox" style="display:none; margin-bottom:14px;"></div>
            <div id="qeSpExplanationBody" style="display:none; background:#F0FDF4; border:1.5px dashed #86EFAC; border-radius:12px; padding:12px 16px; margin-bottom:14px;"></div>
            <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid #E2E8F0; padding-top:12px;">
                <div style="display:flex; gap:8px;">
                    <button type="button" id="btnQeSpCheck" onclick="checkQeStudentPreview()" style="padding:8px 18px; border-radius:9px; border:none; background:#10B981; color:#FFFFFF; font-weight:700; cursor:pointer;"><i class="fa-solid fa-check-double"></i> Kiểm tra đáp án</button>
                    <button type="button" id="btnQeSpReset" onclick="resetQeStudentPreview()" style="display:none; padding:8px 14px; border-radius:9px; border:1px solid #CBD5E1; background:#FFFFFF; color:#334155; font-weight:600; cursor:pointer;"><i class="fa-solid fa-rotate-right"></i> Làm lại</button>
                </div>
                <button type="button" onclick="closeQeStudentPreview()" style="padding:8px 18px; border-radius:9px; border:1px solid #CBD5E1; background:#FFFFFF; color:#475569; font-weight:600; cursor:pointer;">Đóng</button>
            </div>
        </div>
    </div>

    <!-- MathLive Mini Modal -->
    <div id="qeMathInsertModal">
        <div class="qe-math-card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h4 style="margin: 0; font-size: 1rem; font-weight: 800; color: #1E293B; display: flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-square-root-variable" style="color: #4F46E5;"></i> Chèn / Sửa Công Thức Toán
                </h4>
                <button type="button" onclick="closeQeMathInsertModal()" style="border: none; background: none; font-size: 1.2rem; color: #64748B; cursor: pointer;"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <math-field id="qeMathLiveField" placeholder="Nhập công thức toán (VD: x^3 - 3x + 1, \\frac{a}{b}, ...)"></math-field>
            <input type="text" id="qeMathPlainFallback" placeholder="Hoặc gõ trực tiếp LaTeX nếu trình duyệt chưa nạp MathLive..." style="display: none; width: 100%; padding: 10px 12px; border: 1.5px solid #93C5FD; border-radius: 10px; font-family: monospace; font-size: 0.95rem; margin-top: 8px; box-sizing: border-box;">
            <div style="font-size: 0.76rem; color: #64748B; margin-top: 8px;">
                Gợi ý: Thầy cũng có thể gõ trực tiếp <code>$...$</code> trong khung soạn thảo để tự động biến thành công thức!
            </div>
            <div style="display: flex; gap: 8px; margin-top: 14px; justify-content: flex-end;">
                <button type="button" onclick="closeQeMathInsertModal()" style="padding: 7px 16px; border-radius: 8px; border: 1px solid #CBD5E1; background: #FFFFFF; color: #475569; font-weight: 600; cursor: pointer;">Hủy</button>
                <button type="button" onclick="insertQeMathFormula()" style="padding: 7px 18px; border-radius: 8px; border: none; background: #4F46E5; color: #FFFFFF; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;"><i class="fa-solid fa-check"></i> Áp dụng</button>
            </div>
        </div>
    </div>
    <div id="qeMediaDropLine"></div>
    <div id="qeMediaDragGhost"><i class="fa-solid fa-arrows-up-down-left-right"></i> <span>Di chuyển hình đến vị trí...</span></div>
    <div id="qeMediaToast"></div>`;

    function ensureMounted() {
        if (!document.getElementById('qeSharedModalStyles')) {
            const st = document.createElement('style');
            st.id = 'qeSharedModalStyles';
            st.textContent = SHARED_CSS;
            document.head.appendChild(st);
        }
        if (!document.getElementById('editModal')) {
            const wrap = document.createElement('div');
            wrap.innerHTML = MODAL_HTML.trim();
            while (wrap.firstElementChild) {
                document.body.appendChild(wrap.firstElementChild);
            }
            wireModalDelegatedEvents();
        }
    }

    function renderKatexHtml(latex, displayMode) {
        const clean = String(latex || '').trim().replace(/\\lim(?!\\limits)\s*_/g, '\\lim\\limits_');
        if (!clean) return '';
        if (global.katex && typeof global.katex.renderToString === 'function') {
            try {
                return global.katex.renderToString(clean, { displayMode: !!displayMode, throwOnError: false });
            } catch (_) {}
        }
        return `<code>${escHtml(clean)}</code>`;
    }

    function createMathChipElement(latex, displayMode) {
        const span = document.createElement('span');
        span.className = 'ts-math';
        span.setAttribute('contenteditable', 'false');
        span.setAttribute('data-display', displayMode ? '1' : '0');
        span.setAttribute('data-latex', String(latex || '').trim());
        span.innerHTML = renderKatexHtml(latex, displayMode);
        return span;
    }

    function applyMediaFigureLayout(fig, { width, align, caption, kind, tikz, svg, src }) {
        if (kind !== undefined) fig.dataset.kind = kind || 'image';
        if (tikz !== undefined) fig.dataset.tikz = encodeAttr(tikz || '');
        if (svg !== undefined) fig.dataset.svg = encodeAttr(svg || '');
        if (src !== undefined) fig.dataset.src = src || '';
        if (caption !== undefined) fig.dataset.caption = caption || '';

        const w = Math.max(80, Math.min(780, parseInt(width || fig.dataset.width || 420, 10) || 420));
        const al = (align || fig.dataset.align || 'center');
        fig.dataset.width = String(w);
        fig.dataset.align = al;

        const marginCss = al === 'left' ? '8px auto 8px 0' : (al === 'right' ? '8px 0 8px auto' : '8px auto');
        fig.setAttribute('style', `margin: ${marginCss}; width: ${w}px; max-width: 100%; display: block; border-radius: 10px; box-sizing: border-box; text-align: ${al};`);

        let inner = fig.querySelector('.ts-media-inner');
        if (!inner) {
            inner = document.createElement('div');
            inner.className = 'ts-media-inner';
            fig.insertBefore(inner, fig.firstChild);
        }

        const k = fig.dataset.kind || 'image';
        const curTikz = decodeAttr(fig.dataset.tikz || '');
        const curSvg = decodeAttr(fig.dataset.svg || '');
        const curSrc = fig.dataset.src || '';

        if (k === 'tikz' && curTikz && typeof global.TikZRenderer !== 'undefined') {
            const compiled = global.TikZRenderer.parseTikzToSvg(curTikz);
            inner.innerHTML = compiled || `<div style="color:#EF4444;font-size:0.8rem;padding:8px;">Không biên dịch được TikZ</div>`;
        } else if (k === 'svg' && curSvg) {
            inner.innerHTML = curSvg;
        } else if (curSrc) {
            inner.innerHTML = `<img src="${escHtml(curSrc)}" alt="Hình vẽ câu hỏi" style="width:100%; height:auto; display:block; border-radius:8px;">`;
        } else if (curTikz && typeof global.TikZRenderer !== 'undefined') {
            fig.dataset.kind = 'tikz';
            inner.innerHTML = global.TikZRenderer.parseTikzToSvg(curTikz) || '';
        }

        const capText = (fig.dataset.caption || '').trim();
        let capEl = fig.querySelector('.ts-media-caption');
        if (capText) {
            if (!capEl) {
                capEl = document.createElement('figcaption');
                capEl.className = 'ts-media-caption';
                fig.appendChild(capEl);
            }
            capEl.textContent = capText;
        } else if (capEl) {
            capEl.remove();
        }
    }

    function createMediaFigureElement(opts = {}) {
        const fig = document.createElement('figure');
        fig.className = 'ts-media';
        fig.setAttribute('contenteditable', 'false');
        fig.setAttribute('draggable', 'false');
        fig.setAttribute('tabindex', '-1');

        const tikz = opts.tikz || '';
        const svg = opts.svg || '';
        const src = opts.src || '';
        let kind = opts.kind;
        if (!kind) {
            if (tikz.trim()) kind = 'tikz';
            else if (svg.trim()) kind = 'svg';
            else kind = 'image';
        }
        const defaultW = opts.width || (kind === 'tikz' && /\\tkzTabInit/i.test(tikz) ? 480 : 340);
        applyMediaFigureLayout(fig, {
            kind,
            tikz,
            svg,
            src,
            width: defaultW,
            align: opts.align || 'center',
            caption: opts.caption || ''
        });
        return fig;
    }

    function convertDollarMathOutsideTags(htmlStr) {
        const tokens = String(htmlStr || '').split(/(<\/?(?:p|div|span|br|strong|em|b|i|u|sub|sup|table|thead|tbody|tr|td|th|ul|ol|li|img|a|svg|path|g|circle|rect|line|text|polygon|polyline|defs|marker|h[1-6]|hr|pre|code|blockquote)\b[^>]*>)/gi);
        return tokens.map((tok, idx) => {
            if (idx % 2 === 1) return tok;
            let s = tok.replace(/\$\$([\s\S]+?)\$\$/g, (_, inner) => {
                const latex = inner.trim();
                if (!latex) return '';
                return `<span class="ts-math" contenteditable="false" data-display="1" data-latex="${escHtml(latex)}">${renderKatexHtml(latex, true)}</span>`;
            });
            s = s.replace(/(^|[^\\])\$([^$\n]+?)\$/g, (m, prefix, inner) => {
                const latex = inner.trim();
                if (!latex) return m;
                return `${prefix}<span class="ts-math" contenteditable="false" data-display="0" data-latex="${escHtml(latex)}">${renderKatexHtml(latex, false)}</span>`;
            });
            return s;
        }).join('');
    }

    function hydrateContentToDocsHtml(rawContent, legacyDiagram = null) {
        let html = rawContent === undefined || rawContent === null ? '' : String(rawContent);

        // 1. Bảo vệ các thẻ <figure class="ts-media"> đã lưu trước đó
        const protectedFigures = [];
        html = html.replace(/<figure\b[^>]*class=["'][^"']*ts-media\b[^"']*["'][^>]*>[\s\S]*?<\/figure>/gi, (full) => {
            const idx = protectedFigures.length;
            protectedFigures.push(full);
            return `__TS_PROTECTED_FIG_${idx}__`;
        });

        // 2. Bóc <img ...> rời (di sản HTML cũ) -> thành placeholder figure
        html = html.replace(/<img\b[^>]*src=["']([^"']+)["'][^>]*>/gi, (_, srcUrl) => {
            const fig = createMediaFigureElement({ kind: 'image', src: srcUrl, width: 340, align: 'center' });
            const idx = protectedFigures.length;
            protectedFigures.push(fig.outerHTML);
            return `__TS_PROTECTED_FIG_${idx}__`;
        });

        // 2b. Nếu có legacyDiagram và chưa có figure/[[HINH]] -> tự suy đoán vị trí câu giới thiệu hình
        if (legacyDiagram && protectedFigures.length === 0 && !/\[\[\s*HINH\s*\]\]/i.test(html)) {
            const hasAnyDiag = Boolean((legacyDiagram.tikz_code && legacyDiagram.tikz_code.trim()) ||
                (legacyDiagram.svg_code && legacyDiagram.svg_code.trim()) ||
                (legacyDiagram.fallback_image_url && legacyDiagram.fallback_image_url.trim()));
            if (hasAnyDiag && global.TikZRenderer && typeof global.TikZRenderer.inferInlineDiagramPosition === 'function') {
                html = global.TikZRenderer.inferInlineDiagramPosition(html);
            }
        }

        // 3. Đổi newline thuần thành <br> nếu nội dung chưa có thẻ block/br
        if (!/<(?:p|div|br|ul|ol|li)\b/i.test(html)) {
            html = html.replace(/\n/g, '<br>');
        }

        // 4. Biến $...$ / $$...$$ thành chip KaTeX .ts-math
        html = convertDollarMathOutsideTags(html);

        // 5. Nếu có legacyDiagram nhưng chưa có figure nào inline -> ghép theo [[HINH]] hoặc nối cuối
        if (legacyDiagram && protectedFigures.length === 0) {
            const rawTkz = (legacyDiagram.tikz_code || '').trim();
            const isSvgInTkz = /^\s*<svg\b/i.test(rawTkz) || rawTkz.includes('xmlns="http://www.w3.org/2000/svg"');
            const hasTkz = Boolean(rawTkz && !isSvgInTkz);
            const effectiveSvg = (legacyDiagram.svg_code && legacyDiagram.svg_code.trim()) || (isSvgInTkz ? rawTkz : '');
            const hasSvg = Boolean(effectiveSvg);
            const hasImg = Boolean(legacyDiagram.fallback_image_url && legacyDiagram.fallback_image_url.trim());
            if (hasTkz || hasSvg || hasImg) {
                const pref = legacyDiagram.preferred_diagram_view;
                let figOpts;
                if (hasTkz && (pref !== 'image' || !hasImg)) {
                    figOpts = { kind: 'tikz', tikz: rawTkz, src: legacyDiagram.fallback_image_url || '' };
                } else if (hasSvg && (pref !== 'image' || !hasImg)) {
                    figOpts = { kind: 'svg', svg: effectiveSvg, src: legacyDiagram.fallback_image_url || '' };
                } else {
                    figOpts = { kind: 'image', src: legacyDiagram.fallback_image_url.trim(), tikz: hasTkz ? rawTkz : '' };
                }
                const fig = createMediaFigureElement(figOpts);
                if (/\[\[\s*HINH\s*\]\]/i.test(html)) {
                    let inserted = false;
                    html = html.replace(/(?:<br\s*\/?>|\s)*\[\[\s*HINH\s*\]\](?:<br\s*\/?>|\s)*/gi, () => {
                        if (inserted) return '<br>';
                        inserted = true;
                        return fig.outerHTML;
                    });
                } else {
                    html += fig.outerHTML;
                }
            }
        } else {
            html = html.replace(/\[\[\s*HINH\s*\]\]/gi, '');
        }

        // 6. Khôi phục các figure đã bảo vệ và tái biên dịch SVG nếu thiếu
        protectedFigures.forEach((rawFig, idx) => {
            html = html.replace(`__TS_PROTECTED_FIG_${idx}__`, rawFig);
        });

        return html;
    }

    function hydrateElement(editorEl, rawContent, legacyDiagram = null) {
        if (!editorEl) return;
        editorEl.innerHTML = hydrateContentToDocsHtml(rawContent, legacyDiagram);
        editorEl.querySelectorAll('figure.ts-media').forEach((fig) => {
            fig.setAttribute('contenteditable', 'false');
            fig.setAttribute('draggable', 'false');
            fig.setAttribute('tabindex', '-1');
            fig.classList.remove('is-selected', 'is-dragging');
            fig.querySelectorAll('.ts-resize-handle, .ts-width-badge').forEach(el => el.remove());
            applyMediaFigureLayout(fig, {});
        });
    }

    function serializeDocsEditor(editorEl) {
        if (!editorEl) return '';
        const clone = editorEl.cloneNode(true);

        clone.querySelectorAll('span.ts-math').forEach((chip) => {
            const latex = (chip.getAttribute('data-latex') || '').trim();
            const isDisp = chip.getAttribute('data-display') === '1';
            const texText = latex ? (isDisp ? `$$${latex}$$` : `$${latex}$`) : '';
            chip.replaceWith(document.createTextNode(texText));
        });

        clone.querySelectorAll('figure.ts-media').forEach((fig) => {
            fig.classList.remove('is-selected');
            fig.removeAttribute('contenteditable');
            fig.querySelectorAll('.ts-resize-handle, .ts-width-badge').forEach(el => el.remove());
        });

        let out = clone.innerHTML
            .replace(/\u200B/g, '')
            .replace(/&nbsp;/g, ' ')
            .trim();

        // Nếu chỉ có text thuần và không có media/format -> trả text gọn nếu muốn, hoặc giữ HTML an toàn sạch sẽ
        if (!/<(?:figure|svg|img|b|strong|i|em|u|sub|sup|ul|ol|li|span)\b/i.test(out)) {
            const tmp = document.createElement('div');
            tmp.innerHTML = out
                .replace(/<br\s*\/?>/gi, '\n')
                .replace(/<\/(p|div)>/gi, '\n');
            return (tmp.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
        }
        return out;
    }

    function clearMediaSelection() {
        document.querySelectorAll('#editModal figure.ts-media.is-selected').forEach((fig) => {
            fig.classList.remove('is-selected');
            fig.querySelectorAll('.ts-resize-handle, .ts-width-badge').forEach(el => el.remove());
        });
        selectedMediaEl = null;
        const bar = document.getElementById('qeMediaQuickBar');
        if (bar) bar.classList.remove('active');
    }

    function positionMediaQuickBar() {
        const bar = document.getElementById('qeMediaQuickBar');
        if (!bar || !selectedMediaEl || !document.body.contains(selectedMediaEl)) {
            if (bar) bar.classList.remove('active');
            return;
        }
        const rect = selectedMediaEl.getBoundingClientRect();
        bar.classList.add('active');
        const barW = bar.offsetWidth || 320;
        const barH = bar.offsetHeight || 34;
        const topPos = Math.max(8, rect.top - barH - 8);
        const leftPos = Math.max(12, Math.min(window.innerWidth - barW - 12, rect.left + (rect.width - barW) / 2));
        bar.style.top = `${Math.round(topPos)}px`;
        bar.style.left = `${Math.round(leftPos)}px`;

        const aiBtn = document.getElementById('btnQbAiToVector');
        const switchBtn = document.getElementById('btnQbSwitchMode');
        const revertBtn = document.getElementById('btnQbRevertImage');
        const hasSrc = Boolean(selectedMediaEl.dataset.src);
        const curKind = selectedMediaEl.dataset.kind || 'image';
        const isRaster = curKind === 'image';
        const canAi = (typeof activeOptions.onAiToTikz === 'function') ||
            (typeof global.IngestionPipeline !== 'undefined' && typeof global.IngestionPipeline.convertDiagramImageToTikz === 'function');
        if (aiBtn) {
            aiBtn.style.display = (hasSrc && isRaster && canAi) ? 'inline-flex' : 'none';
        }
        if (switchBtn) {
            if (hasSrc && !isRaster && canAi) {
                const targetMode = curKind === 'tikz' ? 'svg' : 'tikz';
                switchBtn.dataset.targetMode = targetMode;
                switchBtn.innerHTML = targetMode === 'svg'
                    ? '<i class="fa-solid fa-repeat"></i> Đổi sang SVG'
                    : '<i class="fa-solid fa-repeat"></i> Đổi sang TikZ';
                switchBtn.title = targetMode === 'svg'
                    ? 'Dùng AI vẽ trực tiếp bằng SVG (cho hình phức tạp)'
                    : 'Dùng AI chuyển sang mã TikZ (sửa được trong TikZ Studio)';
                switchBtn.style.display = 'inline-flex';
            } else {
                switchBtn.style.display = 'none';
            }
        }
        if (revertBtn) {
            revertBtn.style.display = (hasSrc && !isRaster) ? 'inline-flex' : 'none';
        }
    }

    function selectMediaEl(fig) {
        if (!fig || fig === selectedMediaEl) {
            if (fig) {
                positionMediaQuickBar();
                try { fig.focus({ preventScroll: true }); } catch (_) {}
            }
            return;
        }
        clearMediaSelection();
        selectedMediaEl = fig;
        fig.classList.add('is-selected');
        activeDocEditorEl = fig.closest('.qe-doc-editor') || activeDocEditorEl;
        try { fig.focus({ preventScroll: true }); } catch (_) {}

        ['se', 'sw', 'e'].forEach((dir) => {
            const h = document.createElement('span');
            h.className = `ts-resize-handle ${dir}`;
            h.dataset.dir = dir;
            h.title = 'Kéo để thay đổi kích thước';
            h.addEventListener('pointerdown', (ev) => startMediaResize(ev, fig, dir));
            fig.appendChild(h);
        });

        positionMediaQuickBar();
    }

    function startMediaResize(ev, fig, dir) {
        ev.preventDefault();
        ev.stopPropagation();

        const startX = ev.clientX;
        const startW = fig.getBoundingClientRect().width || parseInt(fig.dataset.width || 360, 10);
        let badge = fig.querySelector('.ts-width-badge');
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'ts-width-badge';
            fig.appendChild(badge);
        }
        badge.textContent = `${Math.round(startW)}px`;

        const onMove = (mEv) => {
            const dx = mEv.clientX - startX;
            const delta = dir === 'sw' ? -dx : dx;
            const newW = Math.round(Math.max(80, Math.min(760, startW + delta)));
            fig.dataset.width = String(newW);
            fig.style.width = `${newW}px`;
            badge.textContent = `${newW}px`;
            positionMediaQuickBar();
        };

        const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            if (badge && badge.parentNode) badge.remove();
            positionMediaQuickBar();
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
    }

    function saveCaretRange(editorEl) {
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return;
        const rng = sel.getRangeAt(0);
        if (editorEl && editorEl.contains(rng.commonAncestorContainer)) {
            activeDocEditorEl = editorEl;
            savedRange = rng.cloneRange();
        }
    }

    function insertNodeIntoActiveEditor(node) {
        const target = (activeDocEditorEl && document.body.contains(activeDocEditorEl))
            ? activeDocEditorEl
            : document.getElementById('qeDocQuestion');
        if (!target) return;

        target.focus();
        const sel = window.getSelection();
        let range = savedRange;
        if (!range || !target.contains(range.commonAncestorContainer)) {
            range = document.createRange();
            range.selectNodeContents(target);
            range.collapse(false);
        }

        range.deleteContents();
        range.insertNode(node);

        const spacer = document.createTextNode(node.classList?.contains('ts-media') ? '' : '\u00A0');
        range.setStartAfter(node);
        if (spacer.length > 0) {
            range.insertNode(spacer);
            range.setStartAfter(spacer);
        }
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        savedRange = range.cloneRange();
        activeDocEditorEl = target;
    }

    function tryAutoConvertDollarMath(editorEl) {
        const sel = window.getSelection();
        if (!sel || !sel.isCollapsed || sel.rangeCount === 0) return;
        const anchor = sel.anchorNode;
        if (!anchor || anchor.nodeType !== Node.TEXT_NODE) return;
        if (!editorEl.contains(anchor) || anchor.parentElement?.closest('.ts-math, .ts-media')) return;

        const textBefore = anchor.data.slice(0, sel.anchorOffset);
        let m = textBefore.match(/\$\$([^$\n]+?)\$\$$/);
        let isDisp = true;
        let fullLen = 0;
        let latex = '';

        if (m) {
            latex = m[1].trim();
            fullLen = m[0].length;
        } else {
            m = textBefore.match(/(^|[^\\])\$([^$\n]+?)\$$/);
            if (!m) return;
            isDisp = false;
            latex = m[2].trim();
            fullLen = m[0].length - (m[1] ? m[1].length : 0);
        }
        if (!latex) return;

        const startIdx = sel.anchorOffset - fullLen;
        const range = document.createRange();
        range.setStart(anchor, startIdx);
        range.setEnd(anchor, sel.anchorOffset);
        range.deleteContents();

        const chip = createMathChipElement(latex, isDisp);
        range.insertNode(chip);
        const spaceNode = document.createTextNode('\u00A0');
        range.setStartAfter(chip);
        range.insertNode(spaceNode);
        range.setStartAfter(spaceNode);
        range.collapse(true);

        sel.removeAllRanges();
        sel.addRange(range);
        savedRange = range.cloneRange();
    }

    function insertImageSourceAsMedia(srcUrl) {
        if (!srcUrl) return;
        const fig = createMediaFigureElement({ kind: 'image', src: srcUrl, width: 360, align: 'center' });
        insertNodeIntoActiveEditor(fig);
        selectMediaEl(fig);
    }

    function showMediaToast(msg) {
        const el = document.getElementById('qeMediaToast');
        if (!el) return;
        el.textContent = msg;
        el.style.display = 'block';
        if (toastTimerId) clearTimeout(toastTimerId);
        toastTimerId = setTimeout(() => {
            el.style.display = 'none';
        }, 2100);
    }

    function isBlockMediaTag(node) {
        if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
        return /^(DIV|P|FIGURE|UL|OL|LI|H[1-6]|TABLE|BLOCKQUOTE|HR)$/i.test(node.tagName);
    }

    function isMeaningfulEditorNode(node) {
        if (!node) return false;
        if (node.nodeType === Node.TEXT_NODE) return node.nodeValue.trim().length > 0;
        return node.nodeType === Node.ELEMENT_NODE;
    }

    function getAdjacentMeaningfulSibling(node, dir) {
        let cur = node ? (dir < 0 ? node.previousSibling : node.nextSibling) : null;
        while (cur && !isMeaningfulEditorNode(cur)) {
            cur = (dir < 0 ? cur.previousSibling : cur.nextSibling);
        }
        return cur;
    }

    function removeFigurePreservingLineBreak(fig) {
        if (!fig || !fig.parentNode) return { parent: null, caretAfter: null };
        const parent = fig.parentNode;
        const prev = getAdjacentMeaningfulSibling(fig, -1);
        const next = getAdjacentMeaningfulSibling(fig, 1);

        let insertedBr = null;
        if (prev && next && prev.nodeName !== 'BR' && next.nodeName !== 'BR' && !isBlockMediaTag(prev) && !isBlockMediaTag(next)) {
            insertedBr = document.createElement('br');
            parent.insertBefore(insertedBr, fig);
        }
        const fallbackAnchor = insertedBr || fig.nextSibling;
        fig.remove();
        return { parent, caretAfter: fallbackAnchor, prev };
    }

    function cleanupAdjacentLineBreaksAroundFigure(fig) {
        if (!fig || !fig.parentNode) return;
        const prev = getAdjacentMeaningfulSibling(fig, -1);
        if (prev && prev.nodeName === 'BR') {
            const prevPrev = getAdjacentMeaningfulSibling(prev, -1);
            if (!prevPrev || prevPrev.nodeName !== 'BR') {
                prev.remove();
            }
        }
        const next = getAdjacentMeaningfulSibling(fig, 1);
        if (next && next.nodeName === 'BR') {
            const nextNext = getAdjacentMeaningfulSibling(next, 1);
            if (!nextNext || nextNext.nodeName !== 'BR') {
                next.remove();
            }
        }
    }

    function serializeCleanFigureHtml(fig) {
        if (!fig) return '';
        const clone = fig.cloneNode(true);
        clone.classList.remove('is-selected', 'is-dragging');
        clone.removeAttribute('contenteditable');
        clone.removeAttribute('draggable');
        clone.querySelectorAll('.ts-resize-handle, .ts-width-badge').forEach(el => el.remove());
        return clone.outerHTML;
    }

    function hydratePastedFigure(rawHtml) {
        if (!rawHtml) return null;
        const wrap = document.createElement('div');
        wrap.innerHTML = rawHtml.trim();
        const fig = wrap.querySelector('figure.ts-media');
        if (!fig) return null;
        fig.setAttribute('contenteditable', 'false');
        fig.setAttribute('draggable', 'false');
        fig.classList.remove('is-selected', 'is-dragging');
        fig.querySelectorAll('.ts-resize-handle, .ts-width-badge').forEach(el => el.remove());
        applyMediaFigureLayout(fig, {});
        return fig;
    }

    function insertFigureAtCaret(editorEl, fig) {
        if (!editorEl || !fig) return;
        editorEl.focus();
        const sel = window.getSelection();
        let range = null;
        if (sel && sel.rangeCount > 0 && editorEl.contains(sel.getRangeAt(0).commonAncestorContainer)) {
            range = sel.getRangeAt(0).cloneRange();
        } else if (savedRange && editorEl.contains(savedRange.commonAncestorContainer)) {
            range = savedRange.cloneRange();
        } else {
            range = document.createRange();
            range.selectNodeContents(editorEl);
            range.collapse(false);
        }

        const insideNonEditable = (range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
            ? range.commonAncestorContainer
            : range.commonAncestorContainer.parentElement)?.closest('.ts-math, .ts-media');
        if (insideNonEditable && insideNonEditable.parentNode) {
            range.setStartAfter(insideNonEditable);
            range.collapse(true);
        }

        range.deleteContents();
        range.insertNode(fig);
        cleanupAdjacentLineBreaksAroundFigure(fig);

        const afterRange = document.createRange();
        afterRange.setStartAfter(fig);
        afterRange.collapse(true);
        if (sel) {
            sel.removeAllRanges();
            sel.addRange(afterRange);
        }
        savedRange = afterRange.cloneRange();
        activeDocEditorEl = editorEl;
        selectMediaEl(fig);
        positionMediaQuickBar();
    }

    function computeEditorDropSlots(editorEl, draggedFig) {
        if (!editorEl) return [];
        const edRect = editorEl.getBoundingClientRect();
        const lineLeft = Math.round(edRect.left + 12);
        const lineWidth = Math.max(120, Math.round(edRect.width - 24));

        const segments = [];
        let inlineNodes = [];

        const flushInline = (brNode = null) => {
            if (inlineNodes.length === 0) return;
            let rect = null;
            try {
                const r = document.createRange();
                r.setStartBefore(inlineNodes[0]);
                r.setEndAfter(inlineNodes[inlineNodes.length - 1]);
                rect = r.getBoundingClientRect();
            } catch (_) {}
            if (!rect || (rect.width === 0 && rect.height === 0)) {
                rect = { top: edRect.top + 12, bottom: edRect.top + 32 };
            }
            segments.push({
                firstNode: inlineNodes[0],
                lastNode: inlineNodes[inlineNodes.length - 1],
                brAfter: brNode,
                rect
            });
            inlineNodes = [];
        };

        const children = Array.from(editorEl.childNodes);
        for (let i = 0; i < children.length; i++) {
            const node = children[i];
            if (node === draggedFig) continue;
            if (node.nodeType === Node.TEXT_NODE && !node.nodeValue.trim()) {
                if (inlineNodes.length > 0) inlineNodes.push(node);
                continue;
            }
            if (node.nodeName === 'BR') {
                if (inlineNodes.length > 0) {
                    flushInline(node);
                } else {
                    const brRect = node.getBoundingClientRect();
                    const yBase = (brRect && brRect.height > 0) ? brRect.top : edRect.top + 14;
                    segments.push({
                        firstNode: node,
                        lastNode: node,
                        brAfter: node,
                        rect: { top: yBase, bottom: yBase + 18 }
                    });
                }
                continue;
            }
            if (isBlockMediaTag(node)) {
                flushInline(null);
                const r = node.getBoundingClientRect();
                segments.push({
                    firstNode: node,
                    lastNode: node,
                    brAfter: null,
                    rect: r
                });
            } else {
                inlineNodes.push(node);
            }
        }
        flushInline(null);

        if (segments.length === 0) {
            return [{ refNode: null, y: Math.round(edRect.top + 16), left: lineLeft, width: lineWidth }];
        }

        const slots = [];
        slots.push({
            refNode: segments[0].firstNode,
            y: Math.round(segments[0].rect.top - 3),
            left: lineLeft,
            width: lineWidth
        });
        for (let i = 0; i < segments.length - 1; i++) {
            const cur = segments[i];
            const nxt = segments[i + 1];
            slots.push({
                refNode: nxt.firstNode,
                y: Math.round((cur.rect.bottom + nxt.rect.top) / 2),
                left: lineLeft,
                width: lineWidth
            });
        }
        slots.push({
            refNode: null,
            y: Math.round(segments[segments.length - 1].rect.bottom + 3),
            left: lineLeft,
            width: lineWidth
        });
        return slots;
    }

    function moveFigureToDropSlot(targetEditor, fig, slot) {
        if (!targetEditor || !fig || !slot) return;
        let refNode = slot.refNode;
        if (refNode === fig) {
            refNode = fig.nextSibling;
        }
        const placeholder = document.createComment('ts-drop-anchor');
        if (refNode && refNode.parentNode === targetEditor) {
            targetEditor.insertBefore(placeholder, refNode);
        } else {
            targetEditor.appendChild(placeholder);
        }
        removeFigurePreservingLineBreak(fig);
        targetEditor.insertBefore(fig, placeholder);
        placeholder.remove();
        cleanupAdjacentLineBreaksAroundFigure(fig);
        activeDocEditorEl = targetEditor;
        selectMediaEl(fig);
        positionMediaQuickBar();
    }

    function performMediaCutOrCopy(isCut, clipboardData = null) {
        if (!selectedMediaEl) return false;
        const html = serializeCleanFigureHtml(selectedMediaEl);
        if (!html) return false;

        copiedMediaHtml = html;
        copiedMediaIsCut = !!isCut;
        copiedMediaAt = Date.now();

        if (clipboardData && typeof clipboardData.setData === 'function') {
            try {
                clipboardData.setData('application/x-toansmart-media', html);
                clipboardData.setData('text/plain', MEDIA_CLIPBOARD_MARKER);
                mediaClipboardStatus = 'ok';
            } catch (_) {
                mediaClipboardStatus = 'failed';
            }
        } else if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
            mediaClipboardStatus = 'pending';
            global.navigator.clipboard.writeText(MEDIA_CLIPBOARD_MARKER)
                .then(() => { mediaClipboardStatus = 'ok'; })
                .catch(() => { mediaClipboardStatus = 'failed'; });
        } else {
            mediaClipboardStatus = 'failed';
        }

        if (isCut) {
            const target = selectedMediaEl;
            const parentEd = target.closest('.qe-doc-editor');
            clearMediaSelection();
            const info = removeFigurePreservingLineBreak(target);
            if (parentEd) {
                parentEd.focus();
                try {
                    const sel = window.getSelection();
                    const r = document.createRange();
                    if (info.caretAfter && parentEd.contains(info.caretAfter)) {
                        r.setStartBefore(info.caretAfter);
                    } else if (info.prev && parentEd.contains(info.prev)) {
                        r.setStartAfter(info.prev);
                    } else {
                        r.selectNodeContents(parentEd);
                        r.collapse(false);
                    }
                    r.collapse(true);
                    sel.removeAllRanges();
                    sel.addRange(r);
                    savedRange = r.cloneRange();
                    activeDocEditorEl = parentEd;
                } catch (_) {}
            }
            showMediaToast('Đã cắt hình (Ctrl+V vào vị trí mong muốn để dán)');
        } else {
            showMediaToast('Đã sao chép hình (Ctrl+V để dán)');
        }
        return true;
    }

    function handlePasteImageInEditor(e, editorEl) {
        const items = e.clipboardData?.items;
        let externalImgFile = null;
        if (items) {
            for (const item of items) {
                if (item.type && item.type.startsWith('image/')) {
                    externalImgFile = item.getAsFile();
                    if (externalImgFile) break;
                }
            }
        }

        const internalMime = e.clipboardData?.getData('application/x-toansmart-media') || '';
        const plainText = (e.clipboardData?.getData('text/plain') || '').trim();
        const isFreshInternalFallback = Boolean(
            copiedMediaHtml &&
            !externalImgFile &&
            (!plainText || plainText === MEDIA_CLIPBOARD_MARKER || (mediaClipboardStatus === 'failed' && Date.now() - copiedMediaAt < 30000))
        );

        if (internalMime || (copiedMediaHtml && (plainText === MEDIA_CLIPBOARD_MARKER || isFreshInternalFallback))) {
            e.preventDefault();
            const fig = hydratePastedFigure(internalMime || copiedMediaHtml);
            if (fig) {
                insertFigureAtCaret(editorEl, fig);
                if (copiedMediaIsCut) {
                    copiedMediaHtml = null;
                    copiedMediaIsCut = false;
                }
                showMediaToast('Đã dán hình vào vị trí con trỏ');
            }
            return;
        }

        if (externalImgFile) {
            e.preventDefault();
            copiedMediaHtml = null;
            copiedMediaIsCut = false;
            const reader = new FileReader();
            reader.onload = (ev) => {
                activeDocEditorEl = editorEl;
                saveCaretRange(editorEl);
                insertImageSourceAsMedia(ev.target.result);
            };
            reader.readAsDataURL(externalImgFile);
            return;
        }

        // Người dùng dán nội dung ngoài khác -> xóa trạng thái cắt/copy hình nội bộ cũ
        if (plainText && plainText !== MEDIA_CLIPBOARD_MARKER) {
            copiedMediaHtml = null;
            copiedMediaIsCut = false;
        }
    }

    function wireModalDelegatedEvents() {
        const modal = document.getElementById('editModal');
        const scrollArea = document.getElementById('qeModalScrollArea');
        if (!modal) return;

        modal.addEventListener('focusin', (e) => {
            const ed = e.target.closest('.qe-doc-editor');
            if (ed) activeDocEditorEl = ed;
        });

        modal.addEventListener('keyup', (e) => {
            const ed = e.target.closest('.qe-doc-editor');
            if (ed) saveCaretRange(ed);
        });

        modal.addEventListener('mouseup', (e) => {
            const ed = e.target.closest('.qe-doc-editor');
            if (ed) saveCaretRange(ed);
        });

        modal.addEventListener('input', (e) => {
            const ed = e.target.closest('.qe-doc-editor');
            if (ed) {
                tryAutoConvertDollarMath(ed);
                saveCaretRange(ed);
                if (ed.classList.contains('qe-doc-hint')) {
                    updateHintBanners();
                }
            }
        });

        modal.addEventListener('dragstart', (e) => {
            if (e.target.closest && e.target.closest('figure.ts-media')) {
                e.preventDefault();
            }
        });

        modal.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 || e.target.closest('.ts-resize-handle')) return;
            const fig = e.target.closest('figure.ts-media');
            if (!fig) return;
            const homeEditor = fig.closest('.qe-doc-editor');
            if (!homeEditor) return;

            e.preventDefault();
            const startX = e.clientX;
            const startY = e.clientY;
            let isDragging = false;
            let activeSlot = null;
            let targetEditor = homeEditor;

            const dropLine = document.getElementById('qeMediaDropLine');
            const dragGhost = document.getElementById('qeMediaDragGhost');

            const onMove = (mEv) => {
                const dist = Math.hypot(mEv.clientX - startX, mEv.clientY - startY);
                if (!isDragging) {
                    if (dist <= 6) return;
                    isDragging = true;
                    suppressNextMediaClick = true;
                    fig.classList.add('is-dragging');
                    const bar = document.getElementById('qeMediaQuickBar');
                    if (bar) bar.classList.remove('active');
                    if (dragGhost) {
                        dragGhost.style.display = 'inline-flex';
                    }
                }

                if (dragGhost) {
                    dragGhost.style.left = `${Math.round(mEv.clientX + 14)}px`;
                    dragGhost.style.top = `${Math.round(mEv.clientY + 14)}px`;
                }

                const elAt = document.elementFromPoint(mEv.clientX, mEv.clientY);
                const hoveredEd = elAt && elAt.closest ? elAt.closest('.qe-doc-editor') : null;
                if (hoveredEd && modal.contains(hoveredEd)) {
                    targetEditor = hoveredEd;
                }

                const slots = computeEditorDropSlots(targetEditor, fig);
                let best = slots[0] || null;
                let bestDiff = Infinity;
                slots.forEach((s) => {
                    const d = Math.abs(mEv.clientY - s.y);
                    if (d < bestDiff) {
                        bestDiff = d;
                        best = s;
                    }
                });
                activeSlot = best;

                if (dropLine && activeSlot) {
                    dropLine.style.display = 'block';
                    dropLine.style.top = `${activeSlot.y}px`;
                    dropLine.style.left = `${activeSlot.left}px`;
                    dropLine.style.width = `${activeSlot.width}px`;
                } else if (dropLine) {
                    dropLine.style.display = 'none';
                }
            };

            const onUp = () => {
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                fig.classList.remove('is-dragging');
                if (dropLine) dropLine.style.display = 'none';
                if (dragGhost) dragGhost.style.display = 'none';

                if (isDragging && activeSlot && targetEditor) {
                    moveFigureToDropSlot(targetEditor, fig, activeSlot);
                    setTimeout(() => { suppressNextMediaClick = false; }, 60);
                } else {
                    suppressNextMediaClick = false;
                }
            };

            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
        });

        modal.addEventListener('paste', (e) => {
            const ed = e.target.closest('.qe-doc-editor');
            if (ed) handlePasteImageInEditor(e, ed);
        });

        modal.addEventListener('click', (e) => {
            if (suppressNextMediaClick) return;
            const fig = e.target.closest('figure.ts-media');
            if (fig) {
                e.stopPropagation();
                selectMediaEl(fig);
                return;
            }
            if (!e.target.closest('#qeMediaQuickBar') && !e.target.closest('#qeMediaPropsModal')) {
                clearMediaSelection();
            }
        });

        modal.addEventListener('dblclick', (e) => {
            const fig = e.target.closest('figure.ts-media');
            if (fig) {
                e.preventDefault();
                e.stopPropagation();
                selectMediaEl(fig);
                openMediaPropsModal(fig);
                return;
            }
            const mathChip = e.target.closest('span.ts-math');
            if (mathChip) {
                e.preventDefault();
                e.stopPropagation();
                openQeMathInsertModal(mathChip);
            }
        });

        if (modal.dataset.mediaDocShortcutsWired !== '1') {
            modal.dataset.mediaDocShortcutsWired = '1';

            document.addEventListener('copy', (e) => {
                if (!modal.classList.contains('active')) return;
                if (selectedMediaEl && !document.getElementById('qeMediaPropsModal')?.classList.contains('active')) {
                    const activeEl = document.activeElement;
                    if (!activeEl || (activeEl.tagName !== 'INPUT' && activeEl.tagName !== 'TEXTAREA')) {
                        e.preventDefault();
                        performMediaCutOrCopy(false, e.clipboardData);
                        return;
                    }
                }
                if (modal.contains(e.target)) {
                    copiedMediaHtml = null;
                    copiedMediaIsCut = false;
                }
            });

            document.addEventListener('cut', (e) => {
                if (!modal.classList.contains('active')) return;
                if (selectedMediaEl && !document.getElementById('qeMediaPropsModal')?.classList.contains('active')) {
                    const activeEl = document.activeElement;
                    if (!activeEl || (activeEl.tagName !== 'INPUT' && activeEl.tagName !== 'TEXTAREA')) {
                        e.preventDefault();
                        performMediaCutOrCopy(true, e.clipboardData);
                    }
                }
            });

            document.addEventListener('keydown', (e) => {
                if (!modal.classList.contains('active') || !selectedMediaEl) return;
                if (document.getElementById('qeMediaPropsModal')?.classList.contains('active')) return;
                const activeEl = document.activeElement;
                if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) return;

                const isMod = e.ctrlKey || e.metaKey;
                const k = (e.key || '').toLowerCase();
                if (isMod && (k === 'x' || k === 'c')) {
                    e.preventDefault();
                    performMediaCutOrCopy(k === 'x', null);
                    return;
                }

                if (e.key === 'Delete' || e.key === 'Backspace') {
                    e.preventDefault();
                    qeDeleteSelectedMedia();
                }
            });
        }

        if (scrollArea) {
            scrollArea.addEventListener('scroll', () => {
                if (selectedMediaEl) positionMediaQuickBar();
            });
        }
    }

    function qeExecCmd(cmd, value = null) {
        const target = (activeDocEditorEl && document.body.contains(activeDocEditorEl))
            ? activeDocEditorEl
            : document.getElementById('qeDocQuestion');
        if (!target) return;
        target.focus();
        if (savedRange && target.contains(savedRange.commonAncestorContainer)) {
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(savedRange);
        }
        try { document.execCommand(cmd, false, value); } catch (_) {}
        saveCaretRange(target);
    }

    function renderEditOptionsForm(q) {
        const container = document.getElementById('editOptionsContainer');
        if (!container) return;

        const qType = q.question_type || 'multiple_choice';

        if (qType === 'multiple_choice') {
            const labels = ['A', 'B', 'C', 'D'];
            const options = Array.isArray(q.options) ? q.options : ['', '', '', ''];
            const correctIdx = (typeof q.correct_option === 'number') ? q.correct_option : (parseInt(q.correct_option) || 0);

            container.innerHTML = `
                <div class="qe-section-lbl">
                    <span><i class="fa-solid fa-list-check" style="color:#0EA5E9;"></i> Phương án &amp; Đáp án đúng</span>
                    <span style="font-weight:500; color:#64748B; font-size:0.74rem;">Chọn nút tròn để đánh dấu ĐÚNG (có thể chèn công thức/ảnh vào từng phương án)</span>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    ${labels.map((label, idx) => {
                        const rawOpt = (typeof options[idx] === 'object' && options[idx] !== null) ? options[idx].text : (options[idx] || '');
                        const isChecked = (idx === correctIdx);
                        return `
                            <div class="qe-opt-card" style="display: flex; align-items: flex-start; gap: 7px; background: ${isChecked ? '#F0FDF4' : '#FFFFFF'}; border: 1.5px solid ${isChecked ? '#86EFAC' : '#CBD5E1'}; border-radius: 10px; padding: 7px 9px;">
                                <div style="display:flex; align-items:center; gap:5px; padding-top:8px;">
                                    <input type="radio" name="editCorrectChoice" value="${idx}" ${isChecked ? 'checked' : ''} onchange="refreshQeOptCardHighlights()" style="width: 16px; height: 16px; accent-color: #10B981; cursor: pointer;">
                                    <span style="font-weight: 800; font-size: 0.9rem; color: ${isChecked ? '#166534' : '#4F46E5'}; width: 18px;">${label}.</span>
                                </div>
                                <div id="qeOptDoc_${idx}" class="qe-doc-editor qe-doc-mini" contenteditable="true" data-placeholder="Nội dung phương án ${label}..."></div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;

            labels.forEach((_, idx) => {
                const rawOpt = (typeof options[idx] === 'object' && options[idx] !== null) ? options[idx].text : (options[idx] || '');
                const cleaned = stripOptionPrefix(rawOpt, 'multiple_choice');
                hydrateElement(document.getElementById(`qeOptDoc_${idx}`), cleaned);
            });
        } else if (qType === 'true_false') {
            const labels = ['a', 'b', 'c', 'd'];
            const options = Array.isArray(q.options) ? q.options : [];

            container.innerHTML = `
                <div class="qe-section-lbl">
                    <span><i class="fa-solid fa-square-check" style="color:#7E22CE;"></i> Các mệnh đề (a, b, c, d) &amp; Trạng thái Đúng / Sai</span>
                </div>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    ${labels.map((label, idx) => {
                        const item = options[idx];
                        const isTrue = (typeof item === 'object' && item !== null && item.is_correct !== undefined)
                            ? !!item.is_correct
                            : (Array.isArray(q.correct_option) ? q.correct_option[idx] == 1 : true);
                        return `
                            <div style="display: flex; align-items: flex-start; gap: 8px; background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 10px; padding: 7px 10px;">
                                <span style="font-weight: 800; font-size: 0.92rem; color: #4F46E5; width: 22px; padding-top:8px;">${label})</span>
                                <div id="qeTfDoc_${idx}" class="qe-doc-editor qe-doc-mini" contenteditable="true" data-placeholder="Nội dung mệnh đề ${label}..."></div>
                                <button type="button" id="editTfBtn_${idx}" onclick="toggleEditTfValue(${idx})" style="margin-top:4px; padding: 6px 12px; border-radius: 7px; font-weight: 800; font-size: 0.78rem; cursor: pointer; border: none; background: ${isTrue ? '#10B981' : '#EF4444'}; color: #FFFFFF; min-width: 74px; flex-shrink:0;">
                                    ${isTrue ? '<i class="fa-solid fa-check"></i> ĐÚNG' : '<i class="fa-solid fa-xmark"></i> SAI'}
                                </button>
                                <input type="hidden" id="editTfVal_${idx}" value="${isTrue ? '1' : '0'}">
                            </div>
                        `;
                    }).join('')}
                </div>
            `;

            labels.forEach((_, idx) => {
                const item = options[idx];
                const rawText = (typeof item === 'object' && item !== null) ? item.text : (item || '');
                const cleaned = stripOptionPrefix(rawText, 'true_false');
                hydrateElement(document.getElementById(`qeTfDoc_${idx}`), cleaned);
            });
        } else if (qType === 'short_answer') {
            const correctVal = (q.correct_option !== undefined && q.correct_option !== null) ? String(q.correct_option) : '';
            container.innerHTML = `
                <div style="background: #F0FDF4; border: 1px solid #86EFAC; border-radius: 10px; padding: 10px 14px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                    <label style="font-weight: 700; font-size: 0.86rem; color: #166534; margin: 0;">
                        <i class="fa-solid fa-key"></i> Đáp số đúng:
                    </label>
                    <input type="text" id="editShortAnswerInput" class="form-control" value="${escHtml(correctVal)}" placeholder="VD: -2, 4/3, 0.5..." style="max-width: 240px; padding: 7px 11px; border: 1.5px solid #10B981; border-radius: 8px; font-weight: 800; font-size: 1rem; color: #065F46; background: #FFFFFF;" required>
                </div>
            `;
        }
    }

    function refreshQeOptCardHighlights() {
        const checkedRadio = document.querySelector('input[name="editCorrectChoice"]:checked');
        const cIdx = checkedRadio ? parseInt(checkedRadio.value) : -1;
        document.querySelectorAll('#editOptionsContainer .qe-opt-card').forEach((card, i) => {
            const on = i === cIdx;
            card.style.background = on ? '#F0FDF4' : '#FFFFFF';
            card.style.borderColor = on ? '#86EFAC' : '#CBD5E1';
        });
    }

    function toggleEditTfValue(idx) {
        const input = document.getElementById(`editTfVal_${idx}`);
        const btn = document.getElementById(`editTfBtn_${idx}`);
        if (!input || !btn) return;
        const newTrue = input.value !== '1';
        input.value = newTrue ? '1' : '0';
        btn.style.background = newTrue ? '#10B981' : '#EF4444';
        btn.innerHTML = newTrue ? '<i class="fa-solid fa-check"></i> ĐÚNG' : '<i class="fa-solid fa-xmark"></i> SAI';
    }

    function onEditQuestionTypeChange() {
        if (!workingDraft) return;
        const snapshot = collectLiveDraft();
        workingDraft = { ...workingDraft, ...snapshot };
        const newType = document.getElementById('editQuestionType').value;
        workingDraft.question_type = newType;

        if (newType === 'multiple_choice') {
            if (!Array.isArray(workingDraft.options) || workingDraft.options.length < 4) {
                workingDraft.options = ['', '', '', ''];
            } else {
                workingDraft.options = workingDraft.options.map(opt => (typeof opt === 'object' && opt !== null) ? (opt.text || '') : String(opt));
            }
            if (typeof workingDraft.correct_option !== 'number') workingDraft.correct_option = 0;
        } else if (newType === 'true_false') {
            if (!Array.isArray(workingDraft.options) || workingDraft.options.length < 4) {
                workingDraft.options = [
                    { text: '', is_correct: true },
                    { text: '', is_correct: false },
                    { text: '', is_correct: true },
                    { text: '', is_correct: false }
                ];
            } else {
                workingDraft.options = workingDraft.options.map((opt, i) => {
                    if (typeof opt === 'object' && opt !== null) return opt;
                    return { text: String(opt), is_correct: i % 2 === 0 };
                });
            }
            workingDraft.correct_option = workingDraft.options.map(o => o.is_correct ? 1 : 0);
        } else if (newType === 'short_answer') {
            workingDraft.options = [];
            if (typeof workingDraft.correct_option !== 'string' && typeof workingDraft.correct_option !== 'number') {
                workingDraft.correct_option = '';
            }
        }
        renderEditOptionsForm(workingDraft);
    }

    function triggerQeInsertImageFile() {
        saveCaretRange(activeDocEditorEl || document.getElementById('qeDocQuestion'));
        const inp = document.getElementById('qeHiddenImageFileInput');
        if (inp) {
            inp.value = '';
            inp.click();
        }
    }

    function handleQeToolbarImageUpload(inputEl) {
        if (!inputEl.files || !inputEl.files[0]) return;
        const file = inputEl.files[0];
        if (file.type === 'image/svg+xml' || file.name.endsWith('.svg')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const fig = createMediaFigureElement({ kind: 'svg', svg: e.target.result, width: 340, align: 'center' });
                insertNodeIntoActiveEditor(fig);
                selectMediaEl(fig);
            };
            reader.readAsText(file);
        } else {
            const reader = new FileReader();
            reader.onload = (e) => {
                insertImageSourceAsMedia(e.target.result);
            };
            reader.readAsDataURL(file);
        }
    }

    function insertNewTikzMediaAtCursor() {
        saveCaretRange(activeDocEditorEl || document.getElementById('qeDocQuestion'));
        if (typeof global.TikZStudioModal === 'undefined' || typeof global.TikZStudioModal.open !== 'function') {
            alert('Live TikZ Studio chưa được tải trên trang này.');
            return;
        }
        global.TikZStudioModal.open({ tikz_code: '', question_text: '' }, {
            onApply: (result) => {
                if (!result || !result.tikz_code) return;
                const fig = createMediaFigureElement({
                    kind: 'tikz',
                    tikz: result.tikz_code,
                    width: /\\tkzTabInit/i.test(result.tikz_code) ? 480 : 340,
                    align: 'center'
                });
                insertNodeIntoActiveEditor(fig);
                selectMediaEl(fig);
            }
        });
    }

    function qeQuickAlignMedia(align) {
        if (!selectedMediaEl) return;
        applyMediaFigureLayout(selectedMediaEl, { align });
        positionMediaQuickBar();
    }

    function qeDeleteSelectedMedia() {
        if (!selectedMediaEl) return;
        const target = selectedMediaEl;
        clearMediaSelection();
        removeFigurePreservingLineBreak(target);
    }

    function qeOpenTikzStudioOnSelected(targetFig) {
        const fig = targetFig || selectedMediaEl;
        if (!fig || typeof global.TikZStudioModal === 'undefined') return;
        const curTikz = decodeAttr(fig.dataset.tikz || '');
        const curSrc = fig.dataset.src || '';
        let curGraphSpec = null;
        if (fig.dataset.graphSpec) {
            try {
                curGraphSpec = JSON.parse(decodeAttr(fig.dataset.graphSpec));
            } catch (_) {
                curGraphSpec = null;
            }
        }
        if (!curGraphSpec && workingDraft && workingDraft.graph_spec) {
            curGraphSpec = workingDraft.graph_spec;
        }
        global.TikZStudioModal.open({
            tikz_code: curTikz,
            fallback_image_url: curSrc,
            graph_spec: curGraphSpec || undefined,
            question_text: serializeDocsEditor(document.getElementById('qeDocQuestion'))
        }, {
            onApply: (result) => {
                applyMediaFigureLayout(fig, {
                    kind: 'tikz',
                    tikz: result.tikz_code || '',
                    svg: '',
                    src: curSrc
                });
                if (result.graph_spec) {
                    fig.dataset.graphSpec = encodeAttr(JSON.stringify(result.graph_spec));
                    if (workingDraft) workingDraft.graph_spec = result.graph_spec;
                } else {
                    delete fig.dataset.graphSpec;
                }
                positionMediaQuickBar();
            }
        });
    }

    async function convertFigureToVectorWithAI(fig, triggerBtn, forceMode = 'auto') {
        if (!fig) return;
        const srcImg = fig.dataset.src;
        if (!srcImg) {
            alert('Hình này chưa có ảnh gốc để AI chuyển sang Vector.');
            return;
        }
        if (typeof global.IngestionPipeline === 'undefined' || typeof global.IngestionPipeline.convertDiagramImageToTikz !== 'function') {
            alert('Chưa nạp IngestionPipeline để chạy AI chuyển sang Vector.');
            return;
        }
        let apiKey = (global.GeminiKeyManager && typeof global.GeminiKeyManager.getApiKey === 'function')
            ? global.GeminiKeyManager.getApiKey()
            : (localStorage.getItem('toan_smart_gemini_api_key') || (global.CONFIG && global.CONFIG.geminiApiKey) || '');
        if (!apiKey || apiKey.trim().length < 15) {
            if (global.GeminiKeyManager && typeof global.GeminiKeyManager.ensureKey === 'function') {
                apiKey = await global.GeminiKeyManager.ensureKey({
                    reason: 'Cần Google Gemini API Key để AI chuyển ảnh sang Vector TikZ / SVG.'
                });
            }
            if (!apiKey || apiKey.trim().length < 15) return;
        }

        const origHtml = triggerBtn ? triggerBtn.innerHTML : '';
        if (triggerBtn) {
            triggerBtn.disabled = true;
            triggerBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Đang chuyển...';
        }
        let didSucceed = false;
        try {
            const qCtx = serializeDocsEditor(document.getElementById('qeDocQuestion'));
            const res = await global.IngestionPipeline.convertDiagramImageToTikz(srcImg, qCtx, { forceMode });
            if (!res || (!res.tikz_code && !res.svg_code)) {
                throw new Error('AI chưa sinh được mã TikZ hoặc SVG cho hình này.');
            }
            if (res.tikz_code && forceMode !== 'svg') {
                applyMediaFigureLayout(fig, { kind: 'tikz', tikz: res.tikz_code, svg: '', src: srcImg });
            } else if (res.svg_code) {
                applyMediaFigureLayout(fig, { kind: 'svg', svg: res.svg_code, tikz: '', src: srcImg });
            }
            if (res.graph_spec) {
                fig.dataset.graphSpec = encodeAttr(JSON.stringify(res.graph_spec));
                if (workingDraft) workingDraft.graph_spec = res.graph_spec;
            } else {
                delete fig.dataset.graphSpec;
            }
            didSucceed = true;
            positionMediaQuickBar();
        } catch (err) {
            alert('Lỗi chuyển ảnh sang Vector: ' + (err?.message || err));
        } finally {
            if (triggerBtn) {
                triggerBtn.disabled = false;
                if (!didSucceed || triggerBtn.id !== 'btnQbSwitchMode') {
                    triggerBtn.innerHTML = origHtml;
                }
            }
            if (didSucceed) positionMediaQuickBar();
        }
    }

    function qeRunAiVectorOnSelected(btn) {
        if (!selectedMediaEl) return;
        if (typeof activeOptions.onAiToTikz === 'function' && workingDraft && !workingDraft._multiMediaMode) {
            activeOptions.onAiToTikz(btn, workingDraft, { forceMode: 'auto' });
            return;
        }
        convertFigureToVectorWithAI(selectedMediaEl, btn, 'auto');
    }

    function qeSwitchAiVectorModeOnSelected(btn) {
        if (!selectedMediaEl) return;
        const targetMode = (btn && btn.dataset && btn.dataset.targetMode) ? btn.dataset.targetMode : 'svg';
        if (typeof activeOptions.onAiToTikz === 'function' && workingDraft && !workingDraft._multiMediaMode) {
            activeOptions.onAiToTikz(btn, workingDraft, { forceMode: targetMode });
            return;
        }
        convertFigureToVectorWithAI(selectedMediaEl, btn, targetMode);
    }

    function qeRevertSelectedToImage() {
        if (!selectedMediaEl || !selectedMediaEl.dataset.src) return;
        applyMediaFigureLayout(selectedMediaEl, {
            kind: 'image',
            src: selectedMediaEl.dataset.src
        });
        positionMediaQuickBar();
        showMediaToast('Đã khôi phục về ảnh gốc');
    }

    function syncMediaPropAlignBtns(align) {
        ['left', 'center', 'right'].forEach((a) => {
            const id = a === 'left' ? 'qeMpAlignLeft' : (a === 'center' ? 'qeMpAlignCenter' : 'qeMpAlignRight');
            const btn = document.getElementById(id);
            if (!btn) return;
            const on = a === align;
            btn.style.border = on ? '1.5px solid #4F46E5' : '1px solid #CBD5E1';
            btn.style.background = on ? '#EEF2FF' : '#FFFFFF';
            btn.style.color = on ? '#4338CA' : '#334155';
        });
    }

    function openMediaPropsModal(figEl) {
        ensureMounted();
        editingMediaEl = figEl || selectedMediaEl;
        if (!editingMediaEl) return;

        const w = parseInt(editingMediaEl.dataset.width || 420, 10) || 420;
        const align = editingMediaEl.dataset.align || 'center';
        const caption = editingMediaEl.dataset.caption || '';
        const tikz = decodeAttr(editingMediaEl.dataset.tikz || '');
        const svg = decodeAttr(editingMediaEl.dataset.svg || '');
        const src = editingMediaEl.dataset.src || '';

        const rng = document.getElementById('qeMpWidthRange');
        const num = document.getElementById('qeMpWidthNumber');
        const lbl = document.getElementById('qeMpWidthLabel');
        if (rng) rng.value = w;
        if (num) num.value = w;
        if (lbl) lbl.textContent = `${w}px`;

        const capInp = document.getElementById('qeMpCaption');
        if (capInp) capInp.value = caption;
        syncMediaPropAlignBtns(align);
        const modal = document.getElementById('qeMediaPropsModal');
        if (modal) modal.dataset.pendingAlign = align;

        const tk = document.getElementById('qeMpTikzText');
        const sv = document.getElementById('qeMpSvgText');
        const sr = document.getElementById('qeMpSrcUrl');
        if (tk) tk.value = tikz;
        if (sv) sv.value = svg;
        if (sr) sr.value = src;

        const rawWrap = document.getElementById('qeMpRawCodeWrap');
        if (rawWrap) rawWrap.style.display = 'none';

        const aiBtn = document.getElementById('btnQeMpAiVector');
        if (aiBtn) {
            const hasSrc = Boolean(src);
            const canAi = typeof global.IngestionPipeline !== 'undefined' && typeof global.IngestionPipeline.convertDiagramImageToTikz === 'function';
            aiBtn.style.display = (hasSrc && canAi) ? 'inline-flex' : 'none';
        }

        if (modal) modal.classList.add('active');
    }

    function closeMediaPropsModal() {
        const modal = document.getElementById('qeMediaPropsModal');
        if (modal) modal.classList.remove('active');
        editingMediaEl = null;
    }

    function onMediaPropWidthInput(val) {
        const w = Math.max(80, Math.min(800, parseInt(val, 10) || 420));
        const rng = document.getElementById('qeMpWidthRange');
        const num = document.getElementById('qeMpWidthNumber');
        const lbl = document.getElementById('qeMpWidthLabel');
        if (rng) rng.value = Math.min(760, Math.max(100, w));
        if (num) num.value = w;
        if (lbl) lbl.textContent = `${w}px`;
    }

    function setMediaPropWidthPreset(w) {
        onMediaPropWidthInput(w);
    }

    function setMediaPropAlign(align) {
        const modal = document.getElementById('qeMediaPropsModal');
        if (modal) modal.dataset.pendingAlign = align;
        syncMediaPropAlignBtns(align);
    }

    function qeMpToggleRawCode() {
        const wrap = document.getElementById('qeMpRawCodeWrap');
        if (!wrap) return;
        wrap.style.display = (wrap.style.display === 'none' || !wrap.style.display) ? 'block' : 'none';
    }

    function qeMpOpenTikzStudio() {
        const target = editingMediaEl;
        closeMediaPropsModal();
        if (target) qeOpenTikzStudioOnSelected(target);
    }

    async function qeMpConvertAiVector(btn) {
        if (!editingMediaEl) return;
        const target = editingMediaEl;
        await convertFigureToVectorWithAI(target, btn);
        const tk = document.getElementById('qeMpTikzText');
        const sv = document.getElementById('qeMpSvgText');
        if (tk) tk.value = decodeAttr(target.dataset.tikz || '');
        if (sv) sv.value = decodeAttr(target.dataset.svg || '');
    }

    function qeMpHandleReplaceFile(inputEl) {
        if (!inputEl.files || !inputEl.files[0] || !editingMediaEl) return;
        const file = inputEl.files[0];
        if (file.type === 'image/svg+xml' || file.name.endsWith('.svg')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const sv = document.getElementById('qeMpSvgText');
                const tk = document.getElementById('qeMpTikzText');
                if (sv) sv.value = e.target.result;
                if (tk) tk.value = '';
                applyMediaFigureLayout(editingMediaEl, { kind: 'svg', svg: e.target.result, tikz: '' });
            };
            reader.readAsText(file);
        } else {
            const reader = new FileReader();
            reader.onload = (e) => {
                const sr = document.getElementById('qeMpSrcUrl');
                const tk = document.getElementById('qeMpTikzText');
                const sv = document.getElementById('qeMpSvgText');
                if (sr) sr.value = e.target.result;
                if (tk) tk.value = '';
                if (sv) sv.value = '';
                applyMediaFigureLayout(editingMediaEl, { kind: 'image', src: e.target.result, tikz: '', svg: '' });
            };
            reader.readAsDataURL(file);
        }
    }

    function qeMpDeleteMedia() {
        const target = editingMediaEl;
        closeMediaPropsModal();
        if (target) {
            if (selectedMediaEl === target) clearMediaSelection();
            removeFigurePreservingLineBreak(target);
        }
    }

    function applyMediaPropsModal() {
        if (!editingMediaEl) {
            closeMediaPropsModal();
            return;
        }
        const modal = document.getElementById('qeMediaPropsModal');
        const w = parseInt(document.getElementById('qeMpWidthNumber')?.value || 420, 10) || 420;
        const align = modal?.dataset.pendingAlign || 'center';
        const caption = document.getElementById('qeMpCaption')?.value.trim() || '';
        const tk = document.getElementById('qeMpTikzText')?.value.trim() || '';
        const sv = document.getElementById('qeMpSvgText')?.value.trim() || '';
        const sr = document.getElementById('qeMpSrcUrl')?.value.trim() || '';

        let kind = editingMediaEl.dataset.kind || 'image';
        if (tk && tk !== decodeAttr(editingMediaEl.dataset.tikz || '')) kind = 'tikz';
        else if (sv && sv !== decodeAttr(editingMediaEl.dataset.svg || '')) kind = 'svg';
        else if (!tk && !sv && sr) kind = 'image';

        applyMediaFigureLayout(editingMediaEl, {
            kind,
            width: w,
            align,
            caption,
            tikz: tk,
            svg: sv,
            src: sr
        });
        selectMediaEl(editingMediaEl);
        closeMediaPropsModal();
    }

    function openQeMathInsertModal(chipOrFallback) {
        ensureMounted();
        editingMathChip = (chipOrFallback && chipOrFallback.classList?.contains('ts-math')) ? chipOrFallback : null;
        mathFallbackTargetEl = editingMathChip ? null : (activeDocEditorEl || document.getElementById('qeDocQuestion'));

        if (!editingMathChip) {
            saveCaretRange(mathFallbackTargetEl);
        }

        const initialLatex = editingMathChip ? (editingMathChip.getAttribute('data-latex') || '') : '';
        const modal = document.getElementById('qeMathInsertModal');
        const mf = document.getElementById('qeMathLiveField');
        const fb = document.getElementById('qeMathPlainFallback');

        if (mf) {
            try { mf.value = initialLatex; } catch (_) {}
            const isUpgraded = (typeof mf.getValue === 'function');
            if (fb) {
                fb.value = initialLatex;
                fb.style.display = isUpgraded ? 'none' : 'block';
            }
        }
        if (modal) modal.classList.add('active');
        setTimeout(() => {
            if (mf && typeof mf.focus === 'function') mf.focus();
            else fb?.focus();
        }, 60);
    }

    function closeQeMathInsertModal() {
        const modal = document.getElementById('qeMathInsertModal');
        if (modal) modal.classList.remove('active');
        editingMathChip = null;
    }

    function insertQeMathFormula() {
        const mf = document.getElementById('qeMathLiveField');
        const fb = document.getElementById('qeMathPlainFallback');
        let latex = '';
        if (mf && typeof mf.getValue === 'function') {
            latex = (mf.getValue('latex-without-placeholders') || mf.value || '').trim();
        }
        if (!latex && mf && mf.value) {
            latex = String(mf.value).trim();
        }
        if (!latex && fb && fb.value) {
            latex = fb.value.trim();
        }
        if (!latex) {
            closeQeMathInsertModal();
            return;
        }

        if (editingMathChip) {
            editingMathChip.setAttribute('data-latex', latex);
            const isDisp = editingMathChip.getAttribute('data-display') === '1';
            editingMathChip.innerHTML = renderKatexHtml(latex, isDisp);
        } else {
            const chip = createMathChipElement(latex, false);
            if (mathFallbackTargetEl) activeDocEditorEl = mathFallbackTargetEl;
            insertNodeIntoActiveEditor(chip);
        }
        closeQeMathInsertModal();
    }

    function getDefaultHintTitle(idx) {
        const defaults = (global.PedagogicalHints && Array.isArray(global.PedagogicalHints.DEFAULT_STEP_TITLES))
            ? global.PedagogicalHints.DEFAULT_STEP_TITLES
            : ['Định hướng & Phương pháp giải', 'Công thức / Bước khởi đầu', 'Lưu ý bẫy & Mẹo kiểm tra'];
        return defaults[idx] || `Gợi ý bước ${idx + 1}`;
    }

    function getCurrentHintDraftsRaw() {
        const listEl = document.getElementById('qeHintsList');
        if (!listEl) return [];
        const cards = Array.from(listEl.querySelectorAll('.qe-hint-card'));
        return cards.map((card, idx) => {
            const titleEl = card.querySelector('.qe-hint-title');
            const docEl = card.querySelector('.qe-doc-hint');
            const title = (titleEl ? titleEl.value : '').trim() || getDefaultHintTitle(idx);
            const content = docEl ? serializeDocsEditor(docEl) : '';
            return { title, content };
        });
    }

    function collectNormalizedHints() {
        const raw = getCurrentHintDraftsRaw();
        if (global.PedagogicalHints && typeof global.PedagogicalHints.normalizeHints === 'function') {
            return global.PedagogicalHints.normalizeHints(raw);
        }
        return raw.filter(h => h.content && h.content.trim()).slice(0, 3);
    }

    function updateHintBanners(overrideDraft) {
        const listEl = document.getElementById('qeHintsList');
        const countBadge = document.getElementById('qeHintsCountBadge');
        const addBtn = document.getElementById('btnQeAddHintStep');
        const inheritedEl = document.getElementById('qeHintInheritedBanner');
        const warnEl = document.getElementById('qeHintSpoilerWarn');
        if (!listEl) return;

        const cardCount = listEl.querySelectorAll('.qe-hint-card').length;
        const normalized = collectNormalizedHints();
        if (countBadge) countBadge.textContent = `${normalized.length}/3 nấc`;
        if (addBtn) {
            const atMax = cardCount >= 3;
            addBtn.disabled = atMax;
            addBtn.style.opacity = atMax ? '0.5' : '1';
            addBtn.style.cursor = atMax ? 'not-allowed' : 'pointer';
        }

        if (inheritedEl) {
            let inheritedInfo = null;
            if (normalized.length === 0 && workingDraft && global.PedagogicalHints && typeof global.PedagogicalHints.resolveEffectiveHints === 'function') {
                const tempDraft = { ...workingDraft, pedagogical_hints: [] };
                if (tempDraft.source_metadata) {
                    tempDraft.source_metadata = { ...tempDraft.source_metadata, pedagogical_hints: [] };
                }
                const res = global.PedagogicalHints.resolveEffectiveHints(tempDraft, activeOptions.masterQuestion || null);
                if (res && res.isInherited && res.hints.length > 0) {
                    inheritedInfo = res;
                }
            }
            if (inheritedInfo) {
                inheritedEl.style.display = 'block';
                inheritedEl.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                        <span><i class="fa-solid fa-link" style="color:#4F46E5;"></i> Biến thể này đang <strong>kế thừa ${inheritedInfo.hints.length} nấc gợi ý</strong> từ câu gốc Master #${escHtml(inheritedInfo.sourceMasterId || '')}.</span>
                        <button type="button" onclick="qeCopyInheritedHints()" style="padding:3px 10px; border-radius:6px; border:1px solid #818CF8; background:#FFFFFF; color:#4338CA; font-weight:700; font-size:0.75rem; cursor:pointer;">
                            <i class="fa-solid fa-copy"></i> Sao chép để sửa riêng
                        </button>
                    </div>
                    <div style="font-size:0.75rem; color:#475569;">${inheritedInfo.hints.map((h, i) => `<strong>Nấc ${i + 1}:</strong> ${escHtml(h.title)}`).join(' • ')}</div>
                `;
            } else {
                inheritedEl.style.display = 'none';
                inheritedEl.innerHTML = '';
            }
        }

        if (warnEl) {
            let warnings = [];
            if (normalized.length > 0 && global.PedagogicalHints && typeof global.PedagogicalHints.checkSpoilerWarnings === 'function') {
                const draftForCheck = overrideDraft || {
                    ...(workingDraft || {}),
                    question_type: document.getElementById('editQuestionType')?.value || workingDraft?.question_type || 'multiple_choice',
                    correct_option: workingDraft?.correct_option
                };
                warnings = global.PedagogicalHints.checkSpoilerWarnings(normalized, draftForCheck);
            }
            if (warnings.length > 0) {
                warnEl.style.display = 'block';
                warnEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Cảnh báo sư phạm: ${warnings.map(escHtml).join(' ')}`;
            } else {
                warnEl.style.display = 'none';
                warnEl.innerHTML = '';
            }
        }
    }

    function renderHintsEditorList(hints) {
        const listEl = document.getElementById('qeHintsList');
        if (!listEl) return;
        const items = Array.isArray(hints) ? hints.slice(0, 3) : [];
        if (items.length === 0) {
            listEl.innerHTML = `<div style="font-size:0.8rem; color:#92400E; background:rgba(255,255,255,0.7); border:1px dashed #FCD34D; border-radius:8px; padding:9px 12px; text-align:center;">Chưa có gợi ý riêng. Bấm <strong>"+ Thêm nấc"</strong> để tự soạn hoặc <strong>"AI tạo gợi ý"</strong> để AI gợi mở sư phạm tự động.</div>`;
            updateHintBanners();
            return;
        }

        listEl.innerHTML = items.map((h, idx) => `
            <div class="qe-hint-card" data-hint-idx="${idx}">
                <div class="qe-hint-card-head">
                    <span class="qe-hint-step-pill">Nấc ${idx + 1}</span>
                    <input type="text" class="qe-hint-title" value="${escHtml(h.title || getDefaultHintTitle(idx))}" placeholder="${escHtml(getDefaultHintTitle(idx))}">
                    <button type="button" onclick="qeRemoveHintStep(${idx})" title="Xóa nấc này" style="border:none; background:#FEF2F2; color:#EF4444; width:24px; height:24px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; font-size:0.78rem;"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div id="qeHintDoc_${idx}" class="qe-doc-editor qe-doc-hint" contenteditable="true" data-placeholder="Nhập gợi ý sư phạm (hỗ trợ $công thức$ và thanh công cụ phía trên, không nêu thẳng đáp án)..."></div>
            </div>
        `).join('');

        items.forEach((h, idx) => {
            const docEl = document.getElementById(`qeHintDoc_${idx}`);
            if (docEl) hydrateElement(docEl, h.content || '');
        });
        updateHintBanners();
    }

    function qeAddHintStep(initialStep = null) {
        const cur = getCurrentHintDraftsRaw();
        if (cur.length >= 3) return;
        const nextIdx = cur.length;
        cur.push({
            title: (initialStep && initialStep.title) || getDefaultHintTitle(nextIdx),
            content: (initialStep && initialStep.content) || ''
        });
        renderHintsEditorList(cur);
        const newDoc = document.getElementById(`qeHintDoc_${nextIdx}`);
        if (newDoc) {
            activeDocEditorEl = newDoc;
            newDoc.focus();
            saveCaretRange(newDoc);
        }
    }

    function qeRemoveHintStep(idx) {
        const cur = getCurrentHintDraftsRaw();
        if (idx < 0 || idx >= cur.length) return;
        cur.splice(idx, 1);
        renderHintsEditorList(cur);
    }

    function qeCopyInheritedHints() {
        if (!workingDraft || !global.PedagogicalHints) return;
        const tempDraft = { ...workingDraft, pedagogical_hints: [] };
        if (tempDraft.source_metadata) {
            tempDraft.source_metadata = { ...tempDraft.source_metadata, pedagogical_hints: [] };
        }
        const res = global.PedagogicalHints.resolveEffectiveHints(tempDraft, activeOptions.masterQuestion || null);
        if (res && res.hints && res.hints.length > 0) {
            renderHintsEditorList(res.hints.map(h => ({ title: h.title, content: h.content })));
        }
    }

    async function qeAiGenerateHints(triggerBtn) {
        if (!global.PedagogicalHints || typeof global.PedagogicalHints.generateHintsWithAI !== 'function') {
            alert('Module PedagogicalHints chưa được nạp.');
            return;
        }
        const btn = triggerBtn || document.getElementById('btnQeAiHints');
        const origHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> AI đang soạn...';
        }
        try {
            const draft = collectLiveDraft();
            const res = await global.PedagogicalHints.generateHintsWithAI(draft, { interactive: true });
            if (res && Array.isArray(res.hints) && res.hints.length > 0) {
                renderHintsEditorList(res.hints);
                updateHintBanners(draft);
            } else {
                alert('AI chưa tạo được gợi ý phù hợp cho câu hỏi này.');
            }
        } catch (err) {
            if (err && err.code !== 'MISSING_KEY') {
                alert('Không thể tạo gợi ý AI: ' + (err.message || err));
            }
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        }
    }

    function collectLiveDraft() {
        const qType = document.getElementById('editQuestionType')?.value || 'multiple_choice';
        const diffRadio = document.querySelector('input[name="editDifficulty"]:checked');
        const diff = diffRadio ? diffRadio.value : 'TH';

        const qDoc = document.getElementById('qeDocQuestion');
        const expDoc = document.getElementById('qeDocExplanation');
        const questionText = serializeDocsEditor(qDoc);
        const explanation = serializeDocsEditor(expDoc);
        const pedagogical_hints = collectNormalizedHints();

        let options = [];
        let correctOption = 0;

        if (qType === 'multiple_choice') {
            for (let i = 0; i < 4; i++) {
                const rawOpt = serializeDocsEditor(document.getElementById(`qeOptDoc_${i}`));
                options.push(stripOptionPrefix(rawOpt, 'multiple_choice'));
            }
            const checkedRadio = document.querySelector('input[name="editCorrectChoice"]:checked');
            correctOption = checkedRadio ? parseInt(checkedRadio.value) : 0;
        } else if (qType === 'true_false') {
            const flags = [];
            for (let i = 0; i < 4; i++) {
                const rawStmt = serializeDocsEditor(document.getElementById(`qeTfDoc_${i}`));
                const isTrue = document.getElementById(`editTfVal_${i}`)?.value === '1';
                options.push({ text: stripOptionPrefix(rawStmt, 'true_false'), is_correct: isTrue });
                flags.push(isTrue ? 1 : 0);
            }
            correctOption = flags;
        } else if (qType === 'short_answer') {
            options = [];
            correctOption = document.getElementById('editShortAnswerInput')?.value.trim() || '';
        }

        // Đồng bộ lại hình đầu tiên vào tikz_code/svg_code/fallback_image_url để tương thích các bộ lọc & Question Family
        const firstFig = qDoc ? qDoc.querySelector('figure.ts-media') : null;
        let tikz_code = '';
        let svg_code = '';
        let fallback_image_url = '';
        let preferred_diagram_view = 'tikz';

        if (firstFig) {
            const k = firstFig.dataset.kind || 'image';
            tikz_code = k === 'tikz' ? decodeAttr(firstFig.dataset.tikz || '') : '';
            svg_code = k === 'svg' ? decodeAttr(firstFig.dataset.svg || '') : '';
            fallback_image_url = firstFig.dataset.src || '';
            preferred_diagram_view = k === 'image' ? 'image' : 'tikz';
        }

        return {
            question_type: qType,
            difficulty: diff,
            question_text: questionText,
            options,
            correct_option: correctOption,
            explanation,
            pedagogical_hints,
            tikz_code,
            svg_code,
            fallback_image_url,
            preferred_diagram_view
        };
    }

    function decodeHtmlEntities(str) {
        return String(str || '')
            .replace(/&#0*39;/g, "'")
            .replace(/&apos;/g, "'")
            .replace(/&quot;/g, '"')
            .replace(/&gt;/g, '>')
            .replace(/&lt;/g, '<')
            .replace(/&amp;/g, '&');
    }

    function renderStudentTextChunk(rawText) {
        if (!rawText) return '';
        let html = (typeof global.TikZRenderer !== 'undefined' && typeof global.TikZRenderer.renderRichHtmlSafe === 'function')
            ? global.TikZRenderer.renderRichHtmlSafe(rawText)
            : escHtml(rawText).replace(/\n/g, '<br>');
        if (global.katex) {
            html = html.replace(/\$\$([^$]+)\$\$/g, (m, tex) => renderKatexHtml(decodeHtmlEntities(tex), true) || m);
            html = html.replace(/\$([^$]+)\$/g, (m, tex) => renderKatexHtml(decodeHtmlEntities(tex), false) || m);
        }
        return html;
    }

    function renderQeStudentPreviewOptions() {
        const draft = studentPreviewState.draft;
        const container = document.getElementById('qeSpOptionsBody');
        if (!draft || !container) return;

        const qType = draft.question_type || 'multiple_choice';
        const checked = studentPreviewState.checked;
        const greenBadge = `<span style="position:absolute; top:-8px; right:-8px; background:#10B981; color:#FFFFFF; width:20px; height:20px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:0.7rem; border:2px solid #fff;"><i class="fa-solid fa-check"></i></span>`;
        const redBadge = `<span style="position:absolute; top:-8px; right:-8px; background:#EF4444; color:#FFFFFF; width:20px; height:20px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:0.7rem; border:2px solid #fff;"><i class="fa-solid fa-xmark"></i></span>`;

        if (qType === 'multiple_choice') {
            const letters = ['A', 'B', 'C', 'D'];
            const corrIdx = typeof draft.correct_option === 'number' ? draft.correct_option : (parseInt(draft.correct_option) || 0);
            const getSpOptLayout = (opts) => {
                const list = Array.isArray(opts) ? opts : [];
                if (list.length === 0) return 'layout-1col';
                let hasMedia = false, hasMulti = false, maxLen = 0;
                for (const o of list) {
                    const raw = (typeof o === 'object' && o !== null) ? (o.text || '') : String(o || '');
                    if (/<(?:img|svg|figure)\b/i.test(raw)) hasMedia = true;
                    if (/<(?:table|br|p|div)\b/i.test(raw) || /\n/.test(raw) || /\$\$/.test(raw) || /\\begin\{(?:cases|array|matrix|pmatrix|bmatrix)\}/i.test(raw)) hasMulti = true;
                    let s = raw.replace(/^#?\s*([A-D])[\.\:\)]\s*/i, '').replace(/<[^>]+>/g, ' ').trim();
                    for (let i = 0; i < 3; i++) {
                        s = s.replace(/\\d?frac\s*\{([^\{\}]*)\}\s*\{([^\{\}]*)\}/g, (_, n, d) => 'x'.repeat(Math.max(n.trim().length, d.trim().length) + 2));
                        s = s.replace(/\\sqrt(?:\[[^\]]*\])?\s*\{([^\{\}]*)\}/g, (_, inner) => 'x'.repeat(inner.trim().length + 2));
                    }
                    s = s.replace(/\\(?:infty|leftrightarrow|Rightarrow|Leftrightarrow)/g, 'xx')
                         .replace(/\\(?:pi|pm|mp|le|leq|ge|geq|ne|neq|approx|cdot|times|div|cup|cap|in|notin|subset|to|rightarrow|alpha|beta|gamma|delta|Delta|theta|varphi|omega|lambda|mu|sigma)\b/g, 'x')
                         .replace(/\\(?:left|right|text|mathrm|textbf|mathbf|displaystyle|limits|quad|qquad|,|;|:|!)\b/g, '')
                         .replace(/\\([a-zA-Z]+)/g, '$1')
                         .replace(/[\$\{\}\\]/g, '')
                         .replace(/\s+/g, ' ').trim();
                    if (s.length > maxLen) maxLen = s.length;
                }
                if (hasMedia) return 'layout-media';
                if (hasMulti || maxLen > 44) return 'layout-1col';
                if (maxLen <= 12) return 'layout-4col';
                return 'layout-2col';
            };
            const layoutCls = getSpOptLayout(draft.options || []);
            container.innerHTML = `<div class="qe-sp-mc-grid ${layoutCls}">` +
                (draft.options || []).map((opt, idx) => {
                    const isSel = studentPreviewState.selected === idx;
                    const isCorr = idx === corrIdx;
                    let border = isSel ? '2px solid #4F46E5' : '1px solid #CBD5E1';
                    let bg = isSel ? '#EEF2FF' : '#FFFFFF';
                    let badge = '';
                    if (checked) {
                        if (isCorr) {
                            border = '2px solid #10B981'; bg = '#D1FAE5';
                            if (isSel) badge = greenBadge;
                        } else if (isSel) {
                            border = '2px solid #EF4444'; bg = '#FEE2E2';
                            badge = redBadge;
                        }
                    }
                    return `
                        <div onclick="selectQeSpMc(${idx})" style="position:relative; padding:14px 14px; min-height:64px; border:${border}; background:${bg}; border-radius:10px; cursor:${checked ? 'default' : 'pointer'}; display:flex; align-items:center; gap:8px; min-width:0; box-sizing:border-box;">
                            ${badge}
                            <strong style="color:#4F46E5;">${letters[idx]}.</strong>
                            <div class="math-render" style="flex:1; min-width:0; line-height:1.8; padding:6px 0; word-break:break-word; overflow-x:auto; overflow-y:hidden;">${renderStudentTextChunk(opt)}</div>
                        </div>
                    `;
                }).join('') + `</div>`;
        } else if (qType === 'true_false') {
            const letters = ['a', 'b', 'c', 'd'];
            const userMap = (typeof studentPreviewState.selected === 'object' && studentPreviewState.selected) ? studentPreviewState.selected : {};
            container.innerHTML = `<div style="display:flex; flex-direction:column; gap:8px;">` +
                (draft.options || []).map((stmt, idx) => {
                    const text = (typeof stmt === 'object' && stmt !== null) ? stmt.text : stmt;
                    const itemCorr = (typeof stmt === 'object' && stmt !== null) ? (stmt.is_correct ? 1 : 0) : 1;
                    const uVal = userMap[idx];
                    const tBtnBg = uVal === 1 ? '#EEF2FF' : '#FFFFFF';
                    const fBtnBg = uVal === 0 ? '#EEF2FF' : '#FFFFFF';
                    return `
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:13px 14px; min-height:54px; border:1px solid #CBD5E1; border-radius:10px; background:#F8FAFC;">
                            <div class="math-render" style="flex:1;"><strong>${letters[idx]})</strong> ${renderStudentTextChunk(text)}</div>
                            <div style="display:flex; gap:6px;">
                                <button type="button" onclick="selectQeSpTf(${idx}, 1)" style="padding:5px 12px; border-radius:7px; border:${checked && itemCorr === 1 ? '2px solid #10B981' : (uVal === 1 ? '2px solid #4F46E5' : '1px solid #CBD5E1')}; background:${checked && itemCorr === 1 ? '#D1FAE5' : tBtnBg}; font-weight:700; font-size:0.8rem; cursor:pointer;">Đúng</button>
                                <button type="button" onclick="selectQeSpTf(${idx}, 0)" style="padding:5px 12px; border-radius:7px; border:${checked && itemCorr === 0 ? '2px solid #10B981' : (uVal === 0 ? '2px solid #4F46E5' : '1px solid #CBD5E1')}; background:${checked && itemCorr === 0 ? '#D1FAE5' : fBtnBg}; font-weight:700; font-size:0.8rem; cursor:pointer;">Sai</button>
                            </div>
                        </div>
                    `;
                }).join('') + `</div>`;
        } else if (qType === 'short_answer') {
            const cur = typeof studentPreviewState.selected === 'string' ? studentPreviewState.selected : '';
            const corr = String(draft.correct_option || '').trim();
            const isRight = checked && isQeSpShortMatch(cur, corr);
            container.innerHTML = `
                <div style="padding:12px 14px; border:1px solid #FCD34D; background:#FFFBEB; border-radius:10px;">
                    <label style="display:block; font-weight:700; font-size:0.86rem; color:#92400E; margin-bottom:6px;">Nhập đáp án của học sinh:</label>
                    <input type="text" value="${escHtml(cur)}" ${checked ? 'disabled' : ''} oninput="setQeSpSa(this.value)" placeholder="Điền đáp số..." style="width:240px; padding:8px 12px; border:2px solid ${checked ? (isRight ? '#10B981' : '#EF4444') : '#F59E0B'}; border-radius:8px; font-weight:700;">
                    ${checked && !isRight ? `<div style="margin-top:8px; color:#047857; font-weight:700;">Đáp án đúng: ${escHtml(corr)}</div>` : ''}
                </div>
            `;
        }
    }

    function isQeSpShortMatch(uVal, expected) {
        if (global.DocxMathParser && typeof global.DocxMathParser.isShortAnswerMatch === 'function') {
            return global.DocxMathParser.isShortAnswerMatch(uVal, expected);
        }
        const u = String(uVal || '').trim().replace(/\s+/g, '').replace(/\./g, ',').toLowerCase();
        const e = String(expected || '').trim().replace(/\s+/g, '').replace(/\./g, ',').toLowerCase();
        return u === e;
    }

    function isQeSpAnswered(draft, selected) {
        const qType = draft.question_type || 'multiple_choice';
        if (qType === 'multiple_choice') {
            return selected !== null && selected !== undefined;
        }
        if (qType === 'true_false') {
            const count = (draft.options || []).length;
            return selected && typeof selected === 'object' && Object.keys(selected).length >= count;
        }
        if (qType === 'short_answer') {
            return typeof selected === 'string' && selected.trim().length > 0;
        }
        return false;
    }

    function isQeSpCorrect(draft, selected) {
        const qType = draft.question_type || 'multiple_choice';
        if (qType === 'multiple_choice') {
            const corrIdx = typeof draft.correct_option === 'number' ? draft.correct_option : (parseInt(draft.correct_option) || 0);
            return selected === corrIdx;
        }
        if (qType === 'true_false') {
            const opts = draft.options || [];
            const userMap = (selected && typeof selected === 'object') ? selected : {};
            return opts.length > 0 && opts.every((stmt, idx) => {
                const itemCorr = (typeof stmt === 'object' && stmt !== null) ? (stmt.is_correct ? 1 : 0) : 1;
                return userMap[idx] === itemCorr;
            });
        }
        if (qType === 'short_answer') {
            return isQeSpShortMatch(selected, String(draft.correct_option || ''));
        }
        return false;
    }

    function renderQeSpHintBox() {
        const hintEl = document.getElementById('qeSpHintBox');
        if (!hintEl) return;
        const hints = studentPreviewState.effectiveHints || [];
        const revealed = studentPreviewState.revealedHints || 0;

        if (studentPreviewState.validationMsg) {
            hintEl.style.display = 'block';
            hintEl.innerHTML = `<div style="background:#FEF3C7; border:1px solid #FCD34D; color:#92400E; padding:9px 13px; border-radius:10px; font-size:0.86rem; font-weight:700;"><i class="fa-solid fa-circle-info"></i> ${escHtml(studentPreviewState.validationMsg)}</div>`;
            return;
        }

        if (revealed <= 0 || hints.length === 0) {
            hintEl.style.display = 'none';
            hintEl.innerHTML = '';
            return;
        }

        const stepsHtml = hints.slice(0, revealed).map((h, idx) => `
            <div style="background:#FFFFFF; border:1px solid #FDE68A; border-left:4px solid #F59E0B; border-radius:9px; padding:9px 12px; margin-top:8px;">
                <div style="display:flex; align-items:center; gap:7px; margin-bottom:3px; flex-wrap:wrap;">
                    <span style="background:#FEF3C7; color:#92400E; border:1px solid #FCD34D; font-size:0.72rem; font-weight:800; padding:1px 7px; border-radius:999px;">Nấc ${idx + 1}/${hints.length}</span>
                    <strong style="font-size:0.84rem; color:#78350F;">${escHtml(h.title || getDefaultHintTitle(idx))}</strong>
                </div>
                <div class="math-render" style="font-size:0.88rem; line-height:1.55; color:#1E293B;">${renderStudentTextChunk(h.content)}</div>
            </div>
        `).join('');

        if (!studentPreviewState.checked) {
            const hasMore = revealed < hints.length;
            hintEl.style.display = 'block';
            hintEl.innerHTML = `
                <div style="background:#FFFBEB; border:1.5px solid #FCD34D; border-radius:12px; padding:12px 14px;">
                    <div style="font-weight:800; color:#B45309; font-size:0.9rem; display:flex; align-items:center; gap:7px;">
                        <i class="fa-solid fa-compass"></i> Chưa chính xác — hãy xem Phương pháp giải / Gợi ý để tự kiểm tra và chọn lại đáp án!
                    </div>
                    ${stepsHtml}
                    <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
                        ${hasMore ? `<button type="button" onclick="revealNextQeSpHint()" style="padding:6px 13px; border-radius:8px; border:1px solid #F59E0B; background:#FFFFFF; color:#B45309; font-weight:700; font-size:0.8rem; cursor:pointer;"><i class="fa-solid fa-unlock"></i> Mở gợi ý tiếp theo (${revealed + 1}/${hints.length})</button>` : ''}
                        <button type="button" onclick="giveUpQeStudentPreview()" style="padding:6px 13px; border-radius:8px; border:1px solid #CBD5E1; background:#F8FAFC; color:#475569; font-weight:700; font-size:0.8rem; cursor:pointer;"><i class="fa-solid fa-eye"></i> Xem đáp án &amp; lời giải</button>
                    </div>
                </div>
            `;
        } else {
            hintEl.style.display = 'block';
            hintEl.innerHTML = `
                <details style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:10px; padding:9px 12px;">
                    <summary style="cursor:pointer; font-weight:700; color:#92400E; font-size:0.84rem;"><i class="fa-solid fa-compass"></i> Đã mở ${revealed}/${hints.length} nấc Phương pháp giải / Gợi ý</summary>
                    ${stepsHtml}
                </details>
            `;
        }
    }

    function openQeStudentPreview(externalQuestion) {
        ensureMounted();
        let draft;
        if (externalQuestion && typeof externalQuestion === 'object' && (externalQuestion.question !== undefined || externalQuestion.question_text !== undefined)) {
            let opts = externalQuestion.options;
            if (typeof opts === 'string') {
                try { opts = JSON.parse(opts); } catch (_) { opts = []; }
            }
            draft = {
                question: externalQuestion.question || externalQuestion.question_text || '',
                question_type: externalQuestion.question_type || 'multiple_choice',
                difficulty: externalQuestion.difficulty || 'NB',
                options: Array.isArray(opts) ? opts : [],
                correct_option: externalQuestion.correct_option,
                explanation: externalQuestion.explanation || '',
                tikz_code: externalQuestion.tikz_code || '',
                svg_code: externalQuestion.svg_code || '',
                fallback_image_url: externalQuestion.fallback_image_url || '',
                pedagogical_hints: Array.isArray(externalQuestion.pedagogical_hints) ? externalQuestion.pedagogical_hints : []
            };
        } else {
            draft = collectLiveDraft();
        }
        const masterObj = activeOptions.masterQuestion || null;
        let effectiveHints = draft.pedagogical_hints || [];
        if (effectiveHints.length === 0 && global.PedagogicalHints && typeof global.PedagogicalHints.resolveEffectiveHints === 'function') {
            const tempDraft = { ...(workingDraft || {}), ...draft };
            if (tempDraft.source_metadata) tempDraft.source_metadata = { ...tempDraft.source_metadata, pedagogical_hints: [] };
            const res = global.PedagogicalHints.resolveEffectiveHints(tempDraft, masterObj);
            if (res && res.hints) effectiveHints = res.hints;
        }
        studentPreviewState = {
            selected: null,
            checked: false,
            wrongAttempts: 0,
            revealedHints: 0,
            usedHints: false,
            gaveUp: false,
            validationMsg: '',
            draft,
            effectiveHints
        };

        const diffBadge = document.getElementById('qeSpDiffBadge');
        if (diffBadge) {
            const d = (draft.difficulty || 'NB').toLowerCase();
            diffBadge.className = `qe-diff-badge diff-${d}`;
            diffBadge.textContent = draft.difficulty || 'NB';
        }

        const qBody = document.getElementById('qeSpQuestionBody');
        if (qBody) {
            qBody.innerHTML = renderStudentTextChunk(draft.question_text || '');
        }
        renderQeStudentPreviewOptions();
        renderQeSpHintBox();

        const expEl = document.getElementById('qeSpExplanationBody');
        if (expEl) {
            expEl.style.display = 'none';
            expEl.innerHTML = '';
        }
        const btnCheck = document.getElementById('btnQeSpCheck');
        const btnReset = document.getElementById('btnQeSpReset');
        if (btnCheck) {
            btnCheck.style.display = 'inline-block';
            btnCheck.disabled = false;
            btnCheck.innerHTML = '<i class="fa-solid fa-check-double"></i> Kiểm tra đáp án';
        }
        if (btnReset) btnReset.style.display = 'none';

        document.getElementById('qeStudentPreviewModal')?.classList.add('active');
    }

    function selectQeSpMc(idx) {
        if (studentPreviewState.checked) return;
        studentPreviewState.selected = idx;
        studentPreviewState.validationMsg = '';
        renderQeStudentPreviewOptions();
        renderQeSpHintBox();
    }

    function selectQeSpTf(idx, val) {
        if (studentPreviewState.checked) return;
        if (typeof studentPreviewState.selected !== 'object' || !studentPreviewState.selected) studentPreviewState.selected = {};
        studentPreviewState.selected[idx] = val;
        studentPreviewState.validationMsg = '';
        renderQeStudentPreviewOptions();
        renderQeSpHintBox();
    }

    function setQeSpSa(val) {
        studentPreviewState.selected = val;
        studentPreviewState.validationMsg = '';
    }

    function finalizeQeStudentPreview(isRight) {
        studentPreviewState.checked = true;
        studentPreviewState.validationMsg = '';
        renderQeStudentPreviewOptions();
        renderQeSpHintBox();

        const draft = studentPreviewState.draft;
        const expEl = document.getElementById('qeSpExplanationBody');
        const totalHints = (studentPreviewState.effectiveHints || []).length;
        const usedBadge = (isRight && studentPreviewState.usedHints)
            ? `<span style="background:#FEF3C7; color:#92400E; border:1px solid #FCD34D; font-size:0.75rem; font-weight:800; padding:2px 8px; border-radius:999px; margin-left:6px;"><i class="fa-solid fa-compass"></i> Có dùng gợi ý (${studentPreviewState.revealedHints}/${totalHints} nấc)</span>`
            : '';

        if (expEl) {
            const expBodyHtml = draft?.explanation
                ? renderStudentTextChunk(draft.explanation)
                : '<span style="color:#64748B; font-style:italic;">Chưa có hướng dẫn giải chi tiết cho câu hỏi này.</span>';
            expEl.innerHTML = `<div style="font-weight:700; color:${isRight ? '#166534' : '#991B1B'}; font-size:0.9rem; margin-bottom:6px; display:flex; align-items:center; flex-wrap:wrap; gap:6px;"><i class="fa-solid ${isRight ? 'fa-circle-check' : 'fa-circle-xmark'}" style="color:${isRight ? '#10B981' : '#EF4444'};"></i> ${isRight ? 'Chính xác!' : (studentPreviewState.gaveUp ? 'Đã xem đáp án & lời giải' : 'Chưa chính xác!')} ${usedBadge}</div><div style="font-weight:700; color:#166534; font-size:0.86rem; margin-bottom:4px;"><i class="fa-solid fa-lightbulb" style="color:#F59E0B;"></i> Lời giải chi tiết:</div><div class="math-render">${expBodyHtml}</div>`;
            expEl.style.display = 'block';
        }
        const btnCheck = document.getElementById('btnQeSpCheck');
        const btnReset = document.getElementById('btnQeSpReset');
        if (btnCheck) btnCheck.style.display = 'none';
        if (btnReset) btnReset.style.display = 'inline-block';
    }

    function checkQeStudentPreview() {
        const draft = studentPreviewState.draft;
        if (!draft) return;

        if (!isQeSpAnswered(draft, studentPreviewState.selected)) {
            studentPreviewState.validationMsg = 'Vui lòng chọn hoặc nhập câu trả lời trước khi kiểm tra!';
            renderQeSpHintBox();
            return;
        }
        studentPreviewState.validationMsg = '';

        const isRight = isQeSpCorrect(draft, studentPreviewState.selected);
        const hints = studentPreviewState.effectiveHints || [];

        if (!isRight && hints.length > 0 && studentPreviewState.revealedHints < hints.length) {
            studentPreviewState.wrongAttempts = (studentPreviewState.wrongAttempts || 0) + 1;
            studentPreviewState.revealedHints = Math.min(hints.length, (studentPreviewState.revealedHints || 0) + 1);
            studentPreviewState.usedHints = true;
            renderQeSpHintBox();
            const btnCheck = document.getElementById('btnQeSpCheck');
            if (btnCheck) btnCheck.innerHTML = '<i class="fa-solid fa-rotate"></i> Kiểm tra lại';
            return;
        }

        finalizeQeStudentPreview(isRight);
    }

    function revealNextQeSpHint() {
        const hints = studentPreviewState.effectiveHints || [];
        if (studentPreviewState.revealedHints < hints.length) {
            studentPreviewState.revealedHints++;
            studentPreviewState.usedHints = true;
            renderQeSpHintBox();
        }
    }

    function giveUpQeStudentPreview() {
        studentPreviewState.gaveUp = true;
        studentPreviewState.usedHints = true;
        const isRight = studentPreviewState.draft ? isQeSpCorrect(studentPreviewState.draft, studentPreviewState.selected) : false;
        finalizeQeStudentPreview(isRight);
    }

    function resetQeStudentPreview() {
        studentPreviewState.selected = null;
        studentPreviewState.checked = false;
        studentPreviewState.wrongAttempts = 0;
        studentPreviewState.revealedHints = 0;
        studentPreviewState.usedHints = false;
        studentPreviewState.gaveUp = false;
        studentPreviewState.validationMsg = '';
        renderQeStudentPreviewOptions();
        renderQeSpHintBox();
        const expEl = document.getElementById('qeSpExplanationBody');
        if (expEl) { expEl.style.display = 'none'; expEl.innerHTML = ''; }
        const btnCheck = document.getElementById('btnQeSpCheck');
        const btnReset = document.getElementById('btnQeSpReset');
        if (btnCheck) {
            btnCheck.style.display = 'inline-block';
            btnCheck.innerHTML = '<i class="fa-solid fa-check-double"></i> Kiểm tra đáp án';
        }
        if (btnReset) btnReset.style.display = 'none';
    }

    function closeQeStudentPreview() {
        document.getElementById('qeStudentPreviewModal')?.classList.remove('active');
    }

    function triggerQeCropImage() {
        if (typeof activeOptions.onCropImage === 'function') {
            activeOptions.onCropImage(workingDraft);
        }
    }

    async function saveEditModal() {
        if (!workingDraft) return;
        clearMediaSelection();
        const updatedFields = collectLiveDraft();
        Object.assign(workingDraft, updatedFields);
        if (global.PedagogicalHints && typeof global.PedagogicalHints.attachHintsToQuestion === 'function') {
            global.PedagogicalHints.attachHintsToQuestion(workingDraft, updatedFields.pedagogical_hints);
        }

        const saveBtn = document.getElementById('btnQeSave');
        const origHtml = saveBtn ? saveBtn.innerHTML : '';
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Đang lưu...';
        }
        try {
            if (typeof activeOptions.onSave === 'function') {
                await activeOptions.onSave(cloneQuestion(workingDraft));
            }
            closeEditModal();
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = origHtml;
            }
        }
    }

    function closeEditModal() {
        clearMediaSelection();
        const dropLine = document.getElementById('qeMediaDropLine');
        const dragGhost = document.getElementById('qeMediaDragGhost');
        const toastEl = document.getElementById('qeMediaToast');
        if (dropLine) dropLine.style.display = 'none';
        if (dragGhost) dragGhost.style.display = 'none';
        if (toastEl) toastEl.style.display = 'none';
        closeMediaPropsModal();
        closeQeMathInsertModal();
        closeQeStudentPreview();
        const modal = document.getElementById('editModal');
        if (modal) modal.classList.remove('active');
        workingDraft = null;
        activeOptions = {};
        activeDocEditorEl = null;
        savedRange = null;
    }

    function open(questionData, options = {}) {
        ensureMounted();
        clearMediaSelection();
        workingDraft = cloneQuestion(questionData);
        activeOptions = options || {};

        if (typeof global.TikZStudioModal !== 'undefined' && typeof global.TikZStudioModal.cleanQuestionTikzAndImages === 'function') {
            global.TikZStudioModal.cleanQuestionTikzAndImages(workingDraft);
        }

        const titleEl = document.getElementById('qeModalTitle');
        if (titleEl) {
            const tText = activeOptions.title || 'Chỉnh Sửa Câu Hỏi';
            titleEl.innerHTML = `<i class="fa-solid fa-pen-to-square" style="color: #4F46E5;"></i> ${escHtml(tText)}`;
        }

        const cropBtn = document.getElementById('btnQeToolbarCrop');
        if (cropBtn) {
            cropBtn.style.display = (typeof activeOptions.onCropImage === 'function') ? 'inline-flex' : 'none';
        }

        const typeSelect = document.getElementById('editQuestionType');
        if (typeSelect) typeSelect.value = workingDraft.question_type || 'multiple_choice';

        const diff = workingDraft.difficulty || 'TH';
        const diffRadio = document.querySelector(`input[name="editDifficulty"][value="${diff}"]`) || document.querySelector('input[name="editDifficulty"][value="NB"]');
        if (diffRadio) diffRadio.checked = true;

        const qDoc = document.getElementById('qeDocQuestion');
        const expDoc = document.getElementById('qeDocExplanation');

        hydrateElement(qDoc, workingDraft.question_text || '', {
            tikz_code: workingDraft.tikz_code || '',
            svg_code: workingDraft.svg_code || '',
            fallback_image_url: workingDraft.fallback_image_url || '',
            preferred_diagram_view: workingDraft.preferred_diagram_view
        });
        hydrateElement(expDoc, workingDraft.explanation || '');
        renderEditOptionsForm(workingDraft);
        renderHintsEditorList(workingDraft.pedagogical_hints || []);

        activeDocEditorEl = qDoc;
        savedRange = null;

        const modal = document.getElementById('editModal');
        if (modal) {
            modal.classList.add('active');
            modal.onclick = function (e) {
                if (e.target === modal) closeEditModal();
            };
        }
    }

    function syncExternalDiagramPatch(patch) {
        if (!workingDraft || !patch) return;
        Object.assign(workingDraft, patch);
        const qDoc = document.getElementById('qeDocQuestion');
        const targetFig = selectedMediaEl || (qDoc ? qDoc.querySelector('figure.ts-media') : null);
        if (targetFig) {
            const hasTikz = Boolean(patch.tikz_code && patch.tikz_code.trim());
            const hasSvg = Boolean(patch.svg_code && patch.svg_code.trim());
            applyMediaFigureLayout(targetFig, {
                kind: hasTikz ? 'tikz' : (hasSvg ? 'svg' : 'image'),
                tikz: patch.tikz_code !== undefined ? patch.tikz_code : decodeAttr(targetFig.dataset.tikz || ''),
                svg: patch.svg_code !== undefined ? patch.svg_code : decodeAttr(targetFig.dataset.svg || ''),
                src: patch.fallback_image_url !== undefined ? patch.fallback_image_url : (targetFig.dataset.src || '')
            });
            selectMediaEl(targetFig);
        } else if (qDoc) {
            const fig = createMediaFigureElement({
                tikz: patch.tikz_code || '',
                svg: patch.svg_code || '',
                src: patch.fallback_image_url || ''
            });
            qDoc.appendChild(fig);
            selectMediaEl(fig);
        }
    }

    global.QuestionEditorModal = {
        ensureMounted,
        open,
        close: closeEditModal,
        syncExternalDiagramPatch
    };

    global.closeEditModal = closeEditModal;
    global.saveEditModal = saveEditModal;
    global.onEditQuestionTypeChange = onEditQuestionTypeChange;
    global.refreshQeOptCardHighlights = refreshQeOptCardHighlights;
    global.toggleEditTfValue = toggleEditTfValue;
    global.qeExecCmd = qeExecCmd;
    global.triggerQeInsertImageFile = triggerQeInsertImageFile;
    global.handleQeToolbarImageUpload = handleQeToolbarImageUpload;
    global.insertNewTikzMediaAtCursor = insertNewTikzMediaAtCursor;
    global.triggerQeCropImage = triggerQeCropImage;
    global.qeQuickAlignMedia = qeQuickAlignMedia;
    global.qeDeleteSelectedMedia = qeDeleteSelectedMedia;
    global.qeOpenTikzStudioOnSelected = qeOpenTikzStudioOnSelected;
    global.qeRunAiVectorOnSelected = qeRunAiVectorOnSelected;
    global.qeSwitchAiVectorModeOnSelected = qeSwitchAiVectorModeOnSelected;
    global.qeRevertSelectedToImage = qeRevertSelectedToImage;
    global.openMediaPropsModal = openMediaPropsModal;
    global.closeMediaPropsModal = closeMediaPropsModal;
    global.onMediaPropWidthInput = onMediaPropWidthInput;
    global.setMediaPropWidthPreset = setMediaPropWidthPreset;
    global.setMediaPropAlign = setMediaPropAlign;
    global.qeMpToggleRawCode = qeMpToggleRawCode;
    global.qeMpOpenTikzStudio = qeMpOpenTikzStudio;
    global.qeMpConvertAiVector = qeMpConvertAiVector;
    global.qeMpHandleReplaceFile = qeMpHandleReplaceFile;
    global.qeMpDeleteMedia = qeMpDeleteMedia;
    global.applyMediaPropsModal = applyMediaPropsModal;
    global.openQeMathInsertModal = openQeMathInsertModal;
    global.closeQeMathInsertModal = closeQeMathInsertModal;
    global.insertQeMathFormula = insertQeMathFormula;
    global.qeAddHintStep = qeAddHintStep;
    global.qeRemoveHintStep = qeRemoveHintStep;
    global.qeCopyInheritedHints = qeCopyInheritedHints;
    global.qeAiGenerateHints = qeAiGenerateHints;
    global.openQeStudentPreview = openQeStudentPreview;
    global.selectQeSpMc = selectQeSpMc;
    global.selectQeSpTf = selectQeSpTf;
    global.setQeSpSa = setQeSpSa;
    global.checkQeStudentPreview = checkQeStudentPreview;
    global.revealNextQeSpHint = revealNextQeSpHint;
    global.giveUpQeStudentPreview = giveUpQeStudentPreview;
    global.resetQeStudentPreview = resetQeStudentPreview;
    global.closeQeStudentPreview = closeQeStudentPreview;
})(window);
