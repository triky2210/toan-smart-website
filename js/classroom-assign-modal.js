// ============================================================================
// TOAN SMART - SHARED CLASSROOM ASSIGNMENT & EDIT MODAL
// Dung chung cho classroom.html, admin.html, material-manage.html
// ============================================================================
(function (global) {
    'use strict';

    function esc(s) {
        return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function toLocalInputValue(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function stripLatexPreview(str) {
        return String(str || '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\[\[\s*HINH\s*\]\]/gi, '[Hình]')
            .replace(/\$\$/g, '')
            .replace(/\$/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function compactQuestionSnapshot(q) {
        return {
            id: q.id,
            question_type: q.question_type || 'multiple_choice',
            question_text: q.question_text || q.question || '',
            options: Array.isArray(q.options) ? q.options : [],
            correct_option: q.correct_option !== undefined ? q.correct_option : 0,
            explanation: q.explanation || '',
            pedagogical_hints: Array.isArray(q.pedagogical_hints) ? q.pedagogical_hints : [],
            tikz_code: q.tikz_code || '',
            svg_code: q.svg_code || '',
            fallback_image_url: q.fallback_image_url || '',
            shuffle_options: q.shuffle_options,
            difficulty: q.difficulty || 'NB',
            skill_tag: q.skill_tag || ''
        };
    }

    let modalMode = 'create'; // 'create' | 'with_questions' | 'edit'
    let sourceTab = 'material'; // 'material' | 'nhch'
    let activeOnSaved = null;
    let editingAssignment = null;
    let presetQuestions = [];
    let presetMaterialId = null;

    function getDb() {
        return global.supabaseClient || (typeof supabaseClient !== 'undefined' ? supabaseClient : null);
    }

    let cachedClasses = [];
    let selectedClassIds = new Set();
    let tree = { courses: [], chapters: [], lessons: [], materials: [], loaded: false };
    let qbPool = [];
    let qbLoaded = false;
    let selectedQbIds = new Set();
    let qbDisplayLimit = 60;
    let existingAssignments = [];
    let toastTimer = null;

    function ensureMounted() {
        if (!document.getElementById('classroomAssignModalStyles')) {
            const st = document.createElement('style');
            st.id = 'classroomAssignModalStyles';
            st.textContent = `
                #classroomAssignModal.cam-bg { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); display: none; align-items: center; justify-content: center; z-index: 1085; padding: 14px; }
                #classroomAssignModal.cam-bg.open { display: flex; }
                #classroomAssignModal .cam-dialog { background: #FFF; border-radius: 14px; width: 100%; max-width: 780px; max-height: 92vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 44px rgba(15, 23, 42, 0.25); font-family: 'Be Vietnam Pro', sans-serif; color: #1E293B; }
                #classroomAssignModal .cam-head { display: flex; justify-content: space-between; align-items: center; padding: 12px 18px; border-bottom: 1px solid #E2E8F0; background: #F8FAFC; }
                #classroomAssignModal .cam-head h3 { margin: 0; font-size: 1.02rem; font-weight: 800; display: flex; align-items: center; gap: 8px; }
                #classroomAssignModal .cam-body { padding: 14px 18px; overflow-y: auto; flex: 1; }
                #classroomAssignModal .cam-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 18px; border-top: 1px solid #E2E8F0; background: #F8FAFC; }
                #classroomAssignModal .cam-lbl { display: block; font-size: 0.76rem; font-weight: 700; color: #475569; margin: 8px 0 4px; }
                #classroomAssignModal input[type="text"], #classroomAssignModal input[type="number"], #classroomAssignModal input[type="datetime-local"], #classroomAssignModal select { width: 100%; padding: 7px 9px; border: 1px solid #CBD5E1; border-radius: 8px; font: 0.84rem 'Be Vietnam Pro', sans-serif; box-sizing: border-box; background: #FFF; }
                #classroomAssignModal .cam-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
                @media (max-width: 640px) { #classroomAssignModal .cam-grid2 { grid-template-columns: 1fr; } }
                #classroomAssignModal .cam-classes-box { display: flex; gap: 6px; flex-wrap: wrap; max-height: 110px; overflow-y: auto; padding: 8px; border: 1px solid #E2E8F0; border-radius: 8px; background: #F8FAFC; }
                #classroomAssignModal .cam-cls-chip { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; border: 1px solid #CBD5E1; background: #FFF; font-size: 0.78rem; font-weight: 600; cursor: pointer; margin: 0; }
                #classroomAssignModal .cam-cls-chip.assigned { border-color: #86EFAC; background: #F0FDF4; }
                #classroomAssignModal .cam-cls-badge { display: inline-flex; align-items: center; gap: 3px; font-size: 0.68rem; font-weight: 700; color: #15803D; background: #DCFCE7; padding: 1px 6px; border-radius: 999px; margin-left: 2px; }
                #camToast { position: fixed; top: 20px; left: 50%; transform: translate(-50%, -12px); z-index: 1200; display: inline-flex; align-items: center; gap: 9px; max-width: min(92vw, 520px); padding: 11px 16px; border-radius: 12px; background: #15803D; color: #FFFFFF; font: 600 0.88rem/1.4 'Be Vietnam Pro', sans-serif; box-shadow: 0 10px 28px rgba(15, 23, 42, 0.22); opacity: 0; pointer-events: none; transition: opacity 0.2s ease, transform 0.2s ease; cursor: pointer; }
                #camToast.show { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; }
                #classroomAssignModal .cam-cls-chip input { width: auto; margin: 0; }
                #classroomAssignModal .cam-tabs { display: flex; gap: 6px; border-bottom: 1.5px solid #E2E8F0; margin: 10px 0; }
                #classroomAssignModal .cam-tab { padding: 7px 12px; border: none; background: none; font: 700 0.82rem 'Be Vietnam Pro', sans-serif; color: #64748B; cursor: pointer; border-bottom: 2.5px solid transparent; margin-bottom: -1.5px; }
                #classroomAssignModal .cam-tab.active { color: #4F46E5; border-bottom-color: #4F46E5; }
                #classroomAssignModal .cam-mode-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
                #classroomAssignModal .cam-mode-card { border: 1.5px solid #CBD5E1; border-radius: 10px; padding: 8px 10px; cursor: pointer; display: flex; align-items: flex-start; gap: 8px; background: #FFF; margin: 0; }
                #classroomAssignModal .cam-mode-card.active { border-color: #4F46E5; background: #EEF2FF; }
                #classroomAssignModal .cam-mode-card input { width: auto; margin-top: 2px; }
                #classroomAssignModal .cam-nhch-list { max-height: 220px; overflow-y: auto; border: 1px solid #E2E8F0; border-radius: 8px; margin-top: 8px; }
                #classroomAssignModal .cam-nhch-row { display: flex; align-items: flex-start; gap: 8px; padding: 7px 10px; border-bottom: 1px solid #F1F5F9; font-size: 0.8rem; cursor: pointer; }
                #classroomAssignModal .cam-nhch-row:hover { background: #F8FAFC; }
                #classroomAssignModal .cam-nhch-row input { width: auto; margin-top: 3px; }
                #classroomAssignModal .cam-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 13px; border-radius: 8px; border: 1px solid #CBD5E1; background: #FFF; color: #334155; font: 700 0.82rem 'Be Vietnam Pro', sans-serif; cursor: pointer; }
                #classroomAssignModal .cam-btn.primary { background: #4F46E5; border-color: #4F46E5; color: #FFF; }
                #classroomAssignModal .cam-btn.sm { padding: 4px 9px; font-size: 0.74rem; }
                #classroomAssignModal .cam-warn { display: none; background: #FEF2F2; border: 1px solid #FCA5A5; color: #991B1B; border-radius: 8px; padding: 8px 10px; font-size: 0.78rem; margin-top: 10px; line-height: 1.45; }
            `;
            document.head.appendChild(st);
        }

        if (document.getElementById('classroomAssignModal')) return;
        const wrap = document.createElement('div');
        wrap.innerHTML = `
            <div class="cam-bg" id="classroomAssignModal">
                <div class="cam-dialog">
                    <div class="cam-head">
                        <h3 id="camModalTitle"><i class="fa-solid fa-paper-plane" style="color:#4F46E5"></i> Giao bài cho lớp</h3>
                        <button type="button" class="cam-btn sm" id="camBtnClose"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                    <div class="cam-body">
                        <div id="camClassSection">
                            <div style="display:flex;justify-content:space-between;align-items:center;">
                                <label class="cam-lbl" style="margin:0;">Chọn lớp nhận bài</label>
                                <div style="display:flex;gap:6px;">
                                    <button type="button" class="cam-btn sm" id="camSelectAllClasses">Chọn tất cả</button>
                                    <button type="button" class="cam-btn sm" id="camClearClasses">Bỏ chọn</button>
                                </div>
                            </div>
                            <div class="cam-classes-box" id="camClassesBox" style="margin-top:5px;">Đang tải danh sách lớp...</div>
                        </div>

                        <label class="cam-lbl">Tiêu đề bài giao</label>
                        <input type="text" id="camTitle" placeholder="VD: Kiểm tra 15 phút - Hàm số liên tục">

                        <div id="camSourceTabsWrap">
                            <div class="cam-tabs">
                                <button type="button" class="cam-tab active" data-camtab="material"><i class="fa-solid fa-book"></i> Từ học liệu có sẵn</button>
                                <button type="button" class="cam-tab" data-camtab="nhch"><i class="fa-solid fa-database"></i> Chọn câu từ Ngân hàng câu hỏi</button>
                            </div>
                            <div id="camTabMaterial">
                                <div class="cam-grid2">
                                    <div><label class="cam-lbl">Khóa học</label><select id="camCourse"></select></div>
                                    <div><label class="cam-lbl">Chương</label><select id="camChapter"></select></div>
                                    <div><label class="cam-lbl">Bài học</label><select id="camLesson"></select></div>
                                    <div><label class="cam-lbl">Học liệu (trắc nghiệm / bài tập)</label><select id="camMaterial"></select></div>
                                </div>
                            </div>
                            <div id="camTabNhch" style="display:none;">
                                <div class="cam-grid2" style="grid-template-columns: repeat(4, 1fr);">
                                    <select id="camNhchGrade"><option value="">Tất cả lớp</option><option value="12">Toán 12</option><option value="11">Toán 11</option></select>
                                    <select id="camNhchDiff"><option value="">Mọi độ khó</option><option value="NB">Nhận biết</option><option value="TH">Thông hiểu</option><option value="VD">Vận dụng</option><option value="VDC">Vận dụng cao</option></select>
                                    <select id="camNhchType"><option value="">Mọi loại câu</option><option value="multiple_choice">Trắc nghiệm</option><option value="true_false">Đúng / Sai</option><option value="short_answer">Trả lời ngắn</option></select>
                                    <input type="text" id="camNhchSearch" placeholder="Tìm từ khóa...">
                                </div>
                                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;">
                                    <span style="font-size:0.78rem;font-weight:700;color:#4338CA;" id="camNhchSelectedBadge">Đã chọn: 0 câu</span>
                                    <div style="display:flex;gap:6px;align-items:center;">
                                        <input type="number" id="camRandomCount" min="1" max="100" value="10" style="width:68px;padding:4px 7px;">
                                        <button type="button" class="cam-btn sm" id="camBtnRandomPick"><i class="fa-solid fa-shuffle"></i> Bốc ngẫu nhiên</button>
                                        <button type="button" class="cam-btn sm" id="camBtnClearNhch">Bỏ chọn</button>
                                    </div>
                                </div>
                                <div class="cam-nhch-list" id="camNhchList"></div>
                            </div>
                        </div>

                        <div id="camPresetBanner" style="display:none;margin-top:10px;padding:9px 12px;border-radius:10px;background:#EEF2FF;border:1px solid #C7D2FE;font-size:0.82rem;color:#3730A3;font-weight:700;"></div>

                        <label class="cam-lbl" style="margin-top:12px;">Chế độ làm bài</label>
                        <div class="cam-mode-row">
                            <label class="cam-mode-card active" id="camModePracticeCard">
                                <input type="radio" name="camMode" value="practice" checked>
                                <div>
                                    <div style="font-weight:800;font-size:0.84rem;">Luyện tập</div>
                                    <div style="font-size:0.74rem;color:#64748B;">Chấm từng câu, lặp lại câu sai đến khi thuộc</div>
                                </div>
                            </label>
                            <label class="cam-mode-card" id="camModeExamCard">
                                <input type="radio" name="camMode" value="exam">
                                <div>
                                    <div style="font-weight:800;font-size:0.84rem;">Kiểm tra (Đếm ngược)</div>
                                    <div style="font-size:0.74rem;color:#64748B;">Làm 1 mạch hết đề, nộp bài hoặc hết giờ mới chấm</div>
                                </div>
                            </label>
                        </div>

                        <div class="cam-grid2" style="margin-top:4px;">
                            <div>
                                <label class="cam-lbl">Thời gian làm bài (phút, 0 = không giới hạn)</label>
                                <input type="number" id="camTimeLimit" min="0" value="0">
                            </div>
                            <div>
                                <label class="cam-lbl">Số lần làm tối đa (0 = không giới hạn)</label>
                                <input type="number" id="camMaxAttempts" min="0" value="0">
                            </div>
                            <div>
                                <label class="cam-lbl">Giờ mở đề (bỏ trống = mở ngay)</label>
                                <input type="datetime-local" id="camAvailableFrom">
                            </div>
                            <div>
                                <label class="cam-lbl">Hạn nộp (bỏ trống = vô thời hạn)</label>
                                <input type="datetime-local" id="camDueAt">
                            </div>
                        </div>

                        <div class="cam-grid2" style="margin-top:4px;align-items:end;">
                            <div>
                                <label class="cam-lbl">Hiển thị đáp án cho học sinh</label>
                                <select id="camShowAnswers">
                                    <option value="immediate">Hiện đáp án & lời giải ngay sau khi nộp</option>
                                    <option value="after_due">Chỉ hiện sau hạn nộp</option>
                                    <option value="score_only">Chỉ hiện điểm & đúng/sai, ẩn lời giải</option>
                                </select>
                            </div>
                            <label style="display:flex;align-items:center;gap:7px;font-size:0.8rem;font-weight:600;padding:8px 10px;border:1px solid #E2E8F0;border-radius:8px;cursor:pointer;margin:0;background:#F8FAFC;">
                                <input type="checkbox" id="camAllowLate" checked style="width:auto;margin:0;">
                                Cho phép nộp muộn sau hạn (gắn nhãn Nộp muộn)
                            </label>
                        </div>

                        <div class="cam-grid2" style="margin-top:8px;align-items:end;">
                            <label style="display:flex;align-items:center;gap:7px;font-size:0.8rem;font-weight:600;padding:8px 10px;border:1px solid #E2E8F0;border-radius:8px;cursor:pointer;margin:0;background:#F8FAFC;">
                                <input type="checkbox" id="camRequireFullscreen" style="width:auto;margin:0;">
                                Bắt buộc toàn màn hình &amp; chống rời màn hình
                            </label>
                            <div>
                                <label class="cam-lbl" style="margin-top:0;">Xử lý khi rời màn hình</label>
                                <select id="camMaxViolations">
                                    <option value="0">Chỉ cảnh báo &amp; ghi nhận cho GV</option>
                                    <option value="3">Tự động nộp sau 3 lần rời màn hình</option>
                                    <option value="5">Tự động nộp sau 5 lần rời màn hình</option>
                                    <option value="1">Tự động nộp ngay lần đầu rời màn hình</option>
                                </select>
                            </div>
                        </div>

                        <div class="cam-warn" id="camWarn"></div>
                    </div>
                    <div class="cam-foot">
                        <button type="button" class="cam-btn" id="camBtnCancel">Hủy</button>
                        <button type="button" class="cam-btn primary" id="camBtnSave"><i class="fa-solid fa-paper-plane"></i> Giao bài</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(wrap.firstElementChild);

        const $ = (id) => document.getElementById(id);
        $('camBtnClose').onclick = close;
        $('camBtnCancel').onclick = close;
        $('camSelectAllClasses').onclick = () => {
            cachedClasses.forEach(c => selectedClassIds.add(String(c.id)));
            renderClassesBox();
        };
        $('camClearClasses').onclick = () => {
            selectedClassIds.clear();
            renderClassesBox();
        };

        document.querySelectorAll('#classroomAssignModal [data-camtab]').forEach(btn => {
            btn.onclick = () => switchSourceTab(btn.dataset.camtab);
        });
        document.querySelectorAll('#classroomAssignModal input[name="camMode"]').forEach(r => {
            r.onchange = () => onModeChanged(r.value, modalMode !== 'edit');
        });

        $('camCourse').onchange = () => {
            fillSelect($('camChapter'), tree.chapters.filter(x => x.course_id == $('camCourse').value), 'title', '-- Chọn chương --');
            fillSelect($('camLesson'), [], 'title', '-- Chọn bài --');
            fillSelect($('camMaterial'), [], 'title', '-- Chọn học liệu --');
            renderClassesBox();
        };
        $('camChapter').onchange = () => {
            fillSelect($('camLesson'), tree.lessons.filter(x => x.chapter_id == $('camChapter').value), 'title', '-- Chọn bài --');
            fillSelect($('camMaterial'), [], 'title', '-- Chọn học liệu --');
            renderClassesBox();
        };
        $('camLesson').onchange = () => {
            fillSelect($('camMaterial'), tree.materials.filter(x => x.lesson_id == $('camLesson').value), 'title', '-- Chọn học liệu --');
            renderClassesBox();
        };
        $('camMaterial').onchange = () => {
            const mid = $('camMaterial').value;
            const mat = tree.materials.find(x => String(x.id) === String(mid));
            if (mat && !$('camTitle').value.trim()) {
                $('camTitle').value = mat.title;
            }
            renderClassesBox();
        };
        $('camTitle').oninput = () => renderClassesBox();

        ['camNhchGrade', 'camNhchDiff', 'camNhchType'].forEach(id => {
            $(id).onchange = () => { qbDisplayLimit = 60; renderNhchList(); };
        });
        $('camNhchSearch').oninput = () => { qbDisplayLimit = 60; renderNhchList(); };
        $('camBtnRandomPick').onclick = randomPickNhch;
        $('camBtnClearNhch').onclick = () => { selectedQbIds.clear(); renderNhchList(); };
        $('camRequireFullscreen').onchange = syncFullscreenSelectState;
        $('camBtnSave').onclick = saveAssignment;
    }

    function syncFullscreenSelectState() {
        const chk = document.getElementById('camRequireFullscreen');
        const sel = document.getElementById('camMaxViolations');
        if (!chk || !sel) return;
        sel.disabled = !chk.checked;
        sel.style.opacity = chk.checked ? '1' : '0.55';
    }

    function fillSelect(sel, items, labelKey, ph) {
        sel.innerHTML = `<option value="">${ph}</option>` + (items || []).map(i => `<option value="${i.id}">${esc(i[labelKey])}</option>`).join('');
    }

    function onModeChanged(mode, applySmartDefaults) {
        const isExam = mode === 'exam';
        document.getElementById('camModePracticeCard').classList.toggle('active', !isExam);
        document.getElementById('camModeExamCard').classList.toggle('active', isExam);
        const rad = document.querySelector(`#classroomAssignModal input[name="camMode"][value="${mode}"]`);
        if (rad) rad.checked = true;
        if (!applySmartDefaults) return;

        if (isExam) {
            document.getElementById('camTimeLimit').value = 15;
            document.getElementById('camMaxAttempts').value = 1;
            document.getElementById('camAllowLate').checked = false;
            document.getElementById('camShowAnswers').value = document.getElementById('camDueAt').value ? 'after_due' : 'immediate';
            document.getElementById('camRequireFullscreen').checked = true;
            document.getElementById('camMaxViolations').value = '3';
        } else {
            document.getElementById('camTimeLimit').value = 0;
            document.getElementById('camMaxAttempts').value = 0;
            document.getElementById('camAllowLate').checked = true;
            document.getElementById('camShowAnswers').value = 'immediate';
            document.getElementById('camRequireFullscreen').checked = false;
            document.getElementById('camMaxViolations').value = '0';
        }
        syncFullscreenSelectState();
    }

    function switchSourceTab(tab) {
        sourceTab = tab;
        document.querySelectorAll('#classroomAssignModal [data-camtab]').forEach(b => b.classList.toggle('active', b.dataset.camtab === tab));
        document.getElementById('camTabMaterial').style.display = tab === 'material' ? '' : 'none';
        document.getElementById('camTabNhch').style.display = tab === 'nhch' ? '' : 'none';
        if (tab === 'nhch' && !qbLoaded) loadNhchPool();
        renderClassesBox();
    }

    function fmtShortDate(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        const pad = (n) => String(n).padStart(2, '0');
        return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function showToast(message, durationMs = 5000) {
        if (!message) return;
        let el = document.getElementById('camToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'camToast';
            el.setAttribute('role', 'status');
            el.setAttribute('aria-live', 'polite');
            el.onclick = () => {
                el.classList.remove('show');
                if (toastTimer) {
                    clearTimeout(toastTimer);
                    toastTimer = null;
                }
            };
            document.body.appendChild(el);
        }
        el.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>${esc(message)}</span>`;
        el.classList.remove('show');
        void el.offsetWidth;
        el.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            el.classList.remove('show');
            toastTimer = null;
        }, durationMs);
    }

    async function loadExistingAssignments() {
        const db = getDb();
        if (!db) {
            existingAssignments = [];
            return;
        }
        try {
            const { data } = await db
                .from('class_assignments')
                .select('id, class_id, material_id, title, assigned_at, due_at')
                .order('assigned_at', { ascending: false })
                .limit(500);
            existingAssignments = data || [];
        } catch (_) {
            existingAssignments = [];
        }
    }

    function getAssignedMapForCurrent() {
        const map = new Map();
        if (!existingAssignments.length) return map;
        let targetMaterialId = null;
        if (modalMode === 'with_questions') {
            targetMaterialId = presetMaterialId ? String(presetMaterialId) : null;
        } else if (modalMode === 'create' && sourceTab === 'material') {
            const selMid = document.getElementById('camMaterial')?.value;
            targetMaterialId = selMid ? String(selMid) : null;
        }
        const normTitle = (document.getElementById('camTitle')?.value || '').trim().toLowerCase();
        if (!targetMaterialId && !normTitle) return map;

        existingAssignments.forEach(a => {
            const matchMat = targetMaterialId && a.material_id != null && String(a.material_id) === targetMaterialId;
            const matchTitle = normTitle && (a.title || '').trim().toLowerCase() === normTitle;
            if (!matchMat && !matchTitle) return;
            const cid = String(a.class_id);
            const cur = map.get(cid);
            if (!cur) {
                map.set(cid, { count: 1, latestAt: a.assigned_at || null });
            } else {
                cur.count += 1;
                if (a.assigned_at && (!cur.latestAt || new Date(a.assigned_at) > new Date(cur.latestAt))) {
                    cur.latestAt = a.assigned_at;
                }
            }
        });
        return map;
    }

    async function loadClasses(defaultClassId) {
        const db = getDb();
        if (!db) return;
        const { data } = await db.from('classes').select('id, name, grade').eq('is_archived', false).order('created_at', { ascending: false });
        cachedClasses = data || [];
        selectedClassIds.clear();
        if (defaultClassId) selectedClassIds.add(String(defaultClassId));
        else if (cachedClasses.length === 1) selectedClassIds.add(String(cachedClasses[0].id));
        renderClassesBox();
    }

    function renderClassesBox() {
        const box = document.getElementById('camClassesBox');
        if (!box) return;
        if (!cachedClasses.length) {
            box.innerHTML = '<span style="font-size:0.78rem;color:#94A3B8;">Chưa có lớp nào. Hãy tạo lớp ở trang Lớp học trước.</span>';
            return;
        }
        const assignedMap = getAssignedMapForCurrent();
        box.innerHTML = cachedClasses.map(c => {
            const chk = selectedClassIds.has(String(c.id)) ? 'checked' : '';
            const info = assignedMap.get(String(c.id));
            const clsName = info ? 'cam-cls-chip assigned' : 'cam-cls-chip';
            const titleAttr = info
                ? ` title="${esc(`Đã giao ${info.count} lần${info.latestAt ? ' (gần nhất: ' + fmtShortDate(info.latestAt) + ')' : ''}`)}"`
                : '';
            const badge = info
                ? `<span class="cam-cls-badge"><i class="fa-solid fa-check"></i> ${info.count > 1 ? `Đã giao ×${info.count}` : 'Đã giao'}</span>`
                : '';
            return `<label class="${clsName}"${titleAttr}><input type="checkbox" data-cid="${c.id}" ${chk}> ${esc(c.name)} (K${esc(c.grade)})${badge}</label>`;
        }).join('');
        box.querySelectorAll('input[data-cid]').forEach(cb => {
            cb.onchange = () => {
                if (cb.checked) selectedClassIds.add(String(cb.dataset.cid));
                else selectedClassIds.delete(String(cb.dataset.cid));
            };
        });
    }

    async function loadMaterialTree() {
        const db = getDb();
        if (!db || tree.loaded) return;
        const [c, ch, l, m] = await Promise.all([
            db.from('courses').select('id,title').order('id'),
            db.from('chapters').select('id,course_id,title').order('order_index'),
            db.from('lessons').select('id,chapter_id,title').order('order_index'),
            db.from('materials').select('id,lesson_id,title,type').in('type', ['quiz', 'exercise']).order('order_index')
        ]);
        tree = { courses: c.data || [], chapters: ch.data || [], lessons: l.data || [], materials: m.data || [], loaded: true };
        fillSelect(document.getElementById('camCourse'), tree.courses, 'title', '-- Chọn khóa học --');
        fillSelect(document.getElementById('camChapter'), [], 'title', '-- Chọn chương --');
        fillSelect(document.getElementById('camLesson'), [], 'title', '-- Chọn bài --');
        fillSelect(document.getElementById('camMaterial'), [], 'title', '-- Chọn học liệu --');
    }

    async function loadNhchPool() {
        const listEl = document.getElementById('camNhchList');
        listEl.innerHTML = '<div style="padding:18px;text-align:center;color:#64748B;font-size:0.8rem;">Đang tải Ngân hàng câu hỏi...</div>';
        const byId = new Map();
        const db = getDb();
        if (db) {
            try {
                const { data } = await db.from('questions').select('*').order('id', { ascending: false }).limit(800);
                (data || []).forEach(q => byId.set(String(q.id), q));
            } catch (_) {}
        }
        if (typeof global.QuestionBankSeed !== 'undefined' && typeof global.QuestionBankSeed.getBankQuestions === 'function') {
            (global.QuestionBankSeed.getBankQuestions() || []).forEach(q => {
                if (!byId.has(String(q.id))) byId.set(String(q.id), q);
            });
        }
        qbPool = Array.from(byId.values());
        qbLoaded = true;
        renderNhchList();
    }

    function getFilteredNhch() {
        const grade = document.getElementById('camNhchGrade').value;
        const diff = document.getElementById('camNhchDiff').value;
        const qtype = document.getElementById('camNhchType').value;
        const kw = document.getElementById('camNhchSearch').value.trim().toLowerCase();

        return qbPool.filter(q => {
            if (diff && (q.difficulty || '').toUpperCase() !== diff) return false;
            if (qtype && (q.question_type || 'multiple_choice') !== qtype) return false;
            if (grade) {
                const cid = String(q.course_id || '');
                const tag = String(q.topic_code || q.skill_tag || '');
                const is11 = cid === '1100' || /^1[5-9]\./.test(tag);
                if (grade === '11' && !is11) return false;
                if (grade === '12' && is11) return false;
            }
            if (kw) {
                const hay = `${q.question_text || ''} ${q.skill_tag || ''} ${q.topic_code || ''}`.toLowerCase();
                if (!hay.includes(kw)) return false;
            }
            return true;
        });
    }

    function renderNhchList() {
        document.getElementById('camNhchSelectedBadge').textContent = `Đã chọn: ${selectedQbIds.size} câu`;
        const filtered = getFilteredNhch();
        const listEl = document.getElementById('camNhchList');
        if (!filtered.length) {
            listEl.innerHTML = '<div style="padding:18px;text-align:center;color:#94A3B8;font-size:0.8rem;">Không tìm thấy câu hỏi phù hợp.</div>';
            return;
        }
        const shown = filtered.slice(0, qbDisplayLimit);
        listEl.innerHTML = shown.map(q => {
            const chk = selectedQbIds.has(String(q.id)) ? 'checked' : '';
            const typeLbl = q.question_type === 'true_false' ? 'Đ/S' : (q.question_type === 'short_answer' ? 'TLN' : 'TN');
            const preview = stripLatexPreview(q.question_text || q.question || '').slice(0, 110);
            return `
                <label class="cam-nhch-row">
                    <input type="checkbox" data-qid="${esc(q.id)}" ${chk}>
                    <div style="flex:1;min-width:0;">
                        <div style="display:flex;gap:5px;align-items:center;margin-bottom:2px;">
                            <span style="font-size:0.68rem;font-weight:800;padding:1px 6px;border-radius:4px;background:#EEF2FF;color:#4338CA;">${typeLbl}</span>
                            <span style="font-size:0.68rem;font-weight:800;padding:1px 6px;border-radius:4px;background:#FEF3C7;color:#92400E;">${esc(q.difficulty || 'NB')}</span>
                            ${q.skill_tag ? `<span style="font-size:0.7rem;color:#64748B;">${esc(q.skill_tag)}</span>` : ''}
                        </div>
                        <div style="color:#1E293B;line-height:1.4;">${esc(preview)}</div>
                    </div>
                </label>
            `;
        }).join('') + (filtered.length > qbDisplayLimit ? `
            <div style="padding:8px;text-align:center;">
                <button type="button" class="cam-btn sm" id="camBtnMoreNhch">Xem thêm (${filtered.length - qbDisplayLimit} câu)</button>
            </div>
        ` : '');

        listEl.querySelectorAll('input[data-qid]').forEach(cb => {
            cb.onchange = () => {
                if (cb.checked) selectedQbIds.add(String(cb.dataset.qid));
                else selectedQbIds.delete(String(cb.dataset.qid));
                document.getElementById('camNhchSelectedBadge').textContent = `Đã chọn: ${selectedQbIds.size} câu`;
            };
        });
        const moreBtn = document.getElementById('camBtnMoreNhch');
        if (moreBtn) {
            moreBtn.onclick = () => { qbDisplayLimit += 60; renderNhchList(); };
        }
    }

    function randomPickNhch() {
        const filtered = getFilteredNhch();
        if (!filtered.length) return alert('Không có câu hỏi nào trong bộ lọc hiện tại.');
        const n = Math.max(1, Math.min(filtered.length, parseInt(document.getElementById('camRandomCount').value, 10) || 10));
        const copy = [...filtered];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        selectedQbIds.clear();
        copy.slice(0, n).forEach(q => selectedQbIds.add(String(q.id)));
        renderNhchList();
    }

    function showWarn(msg) {
        const el = document.getElementById('camWarn');
        el.innerHTML = msg;
        el.style.display = msg ? 'block' : 'none';
    }

    async function saveAssignment() {
        const db = getDb();
        if (!db) return alert('Chưa kết nối Supabase.');
        showWarn('');

        const title = document.getElementById('camTitle').value.trim();
        if (!title) return showWarn('Vui lòng nhập tiêu đề bài giao.');

        const mode = document.querySelector('#classroomAssignModal input[name="camMode"]:checked')?.value || 'practice';
        const timeLimit = Math.max(0, parseInt(document.getElementById('camTimeLimit').value, 10) || 0);
        const maxAttempts = Math.max(0, parseInt(document.getElementById('camMaxAttempts').value, 10) || 0);
        const availRaw = document.getElementById('camAvailableFrom').value;
        const dueRaw = document.getElementById('camDueAt').value;
        const availableFrom = availRaw ? new Date(availRaw).toISOString() : null;
        const dueAt = dueRaw ? new Date(dueRaw).toISOString() : null;
        if (availableFrom && dueAt && new Date(dueAt).getTime() <= new Date(availableFrom).getTime()) {
            return showWarn('Hạn nộp phải lớn hơn giờ mở đề.');
        }
        const allowLate = document.getElementById('camAllowLate').checked;
        const showAnswersMode = document.getElementById('camShowAnswers').value || 'immediate';
        const requireFullscreen = document.getElementById('camRequireFullscreen').checked;
        const maxViolations = requireFullscreen ? (Math.max(0, parseInt(document.getElementById('camMaxViolations').value, 10) || 0)) : 0;

        const btn = document.getElementById('camBtnSave');
        btn.disabled = true;

        try {
            let toastMessage = '';
            if (modalMode === 'edit' && editingAssignment) {
                const editPayload = {
                    title,
                    mode,
                    time_limit_minutes: timeLimit,
                    max_attempts: maxAttempts,
                    available_from: availableFrom,
                    due_at: dueAt,
                    allow_late: allowLate,
                    show_answers_mode: showAnswersMode,
                    require_fullscreen: requireFullscreen,
                    max_violations: maxViolations
                };
                let { error } = await db.from('class_assignments').update(editPayload).eq('id', editingAssignment.id);
                if (error && /require_fullscreen|max_violations/i.test(error.message || '') && !requireFullscreen && maxViolations === 0) {
                    const fallbackEdit = { ...editPayload };
                    delete fallbackEdit.require_fullscreen;
                    delete fallbackEdit.max_violations;
                    const retry = await db.from('class_assignments').update(fallbackEdit).eq('id', editingAssignment.id);
                    error = retry.error;
                }
                if (error) throw error;
                toastMessage = 'Đã cập nhật bài giao thành công';
            } else {
                const classIds = Array.from(selectedClassIds);
                if (!classIds.length) {
                    btn.disabled = false;
                    return showWarn('Vui lòng chọn ít nhất 1 lớp.');
                }

                let materialId = null;
                let customQuestions = null;

                if (modalMode === 'with_questions') {
                    if (!presetQuestions.length && !presetMaterialId) {
                        btn.disabled = false;
                        return showWarn('Không có câu hỏi hoặc học liệu nào được chọn.');
                    }
                    materialId = presetMaterialId || null;
                    customQuestions = presetQuestions.length > 0 ? presetQuestions.map(compactQuestionSnapshot) : null;
                } else if (sourceTab === 'material') {
                    const mid = document.getElementById('camMaterial').value;
                    if (!mid) {
                        btn.disabled = false;
                        return showWarn('Vui lòng chọn học liệu cần giao.');
                    }
                    materialId = Number(mid);
                } else {
                    if (!selectedQbIds.size) {
                        btn.disabled = false;
                        return showWarn('Vui lòng chọn ít nhất 1 câu hỏi từ Ngân hàng câu hỏi.');
                    }
                    const chosen = qbPool.filter(q => selectedQbIds.has(String(q.id)));
                    customQuestions = chosen.map(compactQuestionSnapshot);
                }

                const batchId = classIds.length > 1 ? ('batch_' + Date.now()) : null;
                const rows = classIds.map(cid => ({
                    class_id: Number(cid),
                    material_id: materialId,
                    title,
                    mode,
                    available_from: availableFrom,
                    due_at: dueAt,
                    time_limit_minutes: timeLimit,
                    max_attempts: maxAttempts,
                    allow_late: allowLate,
                    show_answers_mode: showAnswersMode,
                    require_fullscreen: requireFullscreen,
                    max_violations: maxViolations,
                    custom_questions: customQuestions,
                    batch_group_id: batchId
                }));

                let { error } = await db.from('class_assignments').insert(rows);
                if (error && /require_fullscreen|max_violations/i.test(error.message || '') && !requireFullscreen && maxViolations === 0) {
                    const fallbackRows = rows.map(r => {
                        const cp = { ...r };
                        delete cp.require_fullscreen;
                        delete cp.max_violations;
                        return cp;
                    });
                    const retry = await db.from('class_assignments').insert(fallbackRows);
                    error = retry.error;
                }
                if (error) throw error;
                const names = classIds.map(cid => {
                    const cls = cachedClasses.find(c => String(c.id) === String(cid));
                    return cls ? cls.name : ('Lớp #' + cid);
                });
                toastMessage = names.length === 1
                    ? `Đã giao thành công cho lớp ${names[0]}`
                    : `Đã giao thành công cho ${names.length} lớp (${names.join(', ')})`;
            }

            close();
            if (toastMessage) showToast(toastMessage, 5000);
            if (typeof activeOnSaved === 'function') activeOnSaved();
        } catch (err) {
            const msg = err && err.message ? err.message : String(err);
            if (/require_fullscreen|max_violations/i.test(msg)) {
                showWarn(`CSDL Supabase chưa có cột chống rời màn hình. Hãy chạy file <code>sql/10_exam_fullscreen_guard.sql</code> trong Supabase SQL Editor rồi thử lại.<br><small>${esc(msg)}</small>`);
            } else if (/column .* does not exist|schema cache/i.test(msg)) {
                showWarn(`CSDL Supabase chưa có cột nâng cấp giao bài mới. Hãy chạy file <code>sql/09_classroom_v2_upgrade.sql</code> trong Supabase SQL Editor rồi thử lại.<br><small>${esc(msg)}</small>`);
            } else {
                showWarn('Lỗi lưu bài giao: ' + esc(msg));
            }
        } finally {
            btn.disabled = false;
        }
    }

    async function openCreate(opts = {}) {
        ensureMounted();
        modalMode = 'create';
        editingAssignment = null;
        presetQuestions = [];
        presetMaterialId = null;
        activeOnSaved = opts.onSaved || null;
        showWarn('');

        document.getElementById('camModalTitle').innerHTML = '<i class="fa-solid fa-paper-plane" style="color:#4F46E5"></i> Giao bài cho lớp';
        document.getElementById('camBtnSave').innerHTML = '<i class="fa-solid fa-paper-plane"></i> Giao bài';
        document.getElementById('camClassSection').style.display = '';
        document.getElementById('camSourceTabsWrap').style.display = '';
        document.getElementById('camPresetBanner').style.display = 'none';
        document.getElementById('camTitle').value = '';
        document.getElementById('camAvailableFrom').value = '';
        document.getElementById('camDueAt').value = '';
        selectedQbIds.clear();
        onModeChanged('practice', true);
        switchSourceTab('material');

        document.getElementById('classroomAssignModal').classList.add('open');
        await Promise.all([loadClasses(opts.defaultClassId), loadMaterialTree(), loadExistingAssignments()]);
        renderClassesBox();
    }

    async function openWithQuestions(questions = [], opts = {}) {
        ensureMounted();
        modalMode = 'with_questions';
        editingAssignment = null;
        presetQuestions = Array.isArray(questions) ? questions : [];
        presetMaterialId = opts.materialId ? Number(opts.materialId) : null;
        activeOnSaved = opts.onSaved || null;
        showWarn('');

        document.getElementById('camModalTitle').innerHTML = '<i class="fa-solid fa-paper-plane" style="color:#4F46E5"></i> Giao đề tự chọn cho lớp';
        document.getElementById('camBtnSave').innerHTML = '<i class="fa-solid fa-paper-plane"></i> Giao cho lớp';
        document.getElementById('camClassSection').style.display = '';
        document.getElementById('camSourceTabsWrap').style.display = 'none';
        const banner = document.getElementById('camPresetBanner');
        banner.style.display = 'block';
        banner.innerHTML = presetQuestions.length > 0
            ? `<i class="fa-solid fa-circle-check"></i> Đã nạp sẵn <b>${presetQuestions.length} câu hỏi</b> từ lựa chọn hiện tại.`
            : `<i class="fa-solid fa-book"></i> Giao học liệu đã chọn (<b>#${esc(presetMaterialId)}</b>).`;
        document.getElementById('camTitle').value = opts.title || `Bài tập tự chọn (${presetQuestions.length} câu)`;
        document.getElementById('camAvailableFrom').value = '';
        document.getElementById('camDueAt').value = '';
        onModeChanged('practice', true);

        document.getElementById('classroomAssignModal').classList.add('open');
        await Promise.all([loadClasses(opts.defaultClassId), loadExistingAssignments()]);
        renderClassesBox();
    }

    function openEdit(assignment, opts = {}) {
        ensureMounted();
        if (!assignment) return;
        modalMode = 'edit';
        editingAssignment = assignment;
        presetQuestions = [];
        presetMaterialId = null;
        activeOnSaved = opts.onSaved || null;
        showWarn('');

        document.getElementById('camModalTitle').innerHTML = '<i class="fa-solid fa-pen-to-square" style="color:#4F46E5"></i> Sửa cấu hình bài giao';
        document.getElementById('camBtnSave').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Lưu thay đổi';
        document.getElementById('camClassSection').style.display = 'none';
        document.getElementById('camSourceTabsWrap').style.display = 'none';

        const banner = document.getElementById('camPresetBanner');
        banner.style.display = 'block';
        const isCustom = Array.isArray(assignment.custom_questions) && assignment.custom_questions.length > 0;
        banner.innerHTML = isCustom
            ? `<i class="fa-solid fa-database"></i> Nguồn đề: Đề tự chọn từ NHCH (<b>${assignment.custom_questions.length} câu</b>)`
            : `<i class="fa-solid fa-book"></i> Nguồn đề: Học liệu #${esc(assignment.material_id || '')}`;

        document.getElementById('camTitle').value = assignment.title || '';
        onModeChanged(assignment.mode === 'exam' ? 'exam' : 'practice', false);
        document.getElementById('camTimeLimit').value = Number(assignment.time_limit_minutes) || 0;
        document.getElementById('camMaxAttempts').value = Number(assignment.max_attempts) || 0;
        document.getElementById('camAvailableFrom').value = toLocalInputValue(assignment.available_from);
        document.getElementById('camDueAt').value = toLocalInputValue(assignment.due_at);
        document.getElementById('camAllowLate').checked = assignment.allow_late !== false;
        document.getElementById('camShowAnswers').value = assignment.show_answers_mode || 'immediate';
        const reqFs = assignment.require_fullscreen !== undefined && assignment.require_fullscreen !== null
            ? Boolean(assignment.require_fullscreen)
            : (assignment.mode === 'exam');
        document.getElementById('camRequireFullscreen').checked = reqFs;
        const mvSel = document.getElementById('camMaxViolations');
        const mvVal = String(Number(assignment.max_violations) || 0);
        mvSel.value = Array.from(mvSel.options).some(o => o.value === mvVal) ? mvVal : '0';
        syncFullscreenSelectState();

        document.getElementById('classroomAssignModal').classList.add('open');
    }

    function close() {
        const modal = document.getElementById('classroomAssignModal');
        if (modal) modal.classList.remove('open');
    }

    global.ClassroomAssignModal = {
        openCreate,
        openWithQuestions,
        openEdit,
        close
    };
})(typeof window !== 'undefined' ? window : this);
