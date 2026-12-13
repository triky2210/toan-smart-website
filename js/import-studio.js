/**
 * TOÁN SMART - AI INGESTION & STAGING STUDIO CONTROLLER (js/import-studio.js)
 */

// supabaseClient đã được khai báo ở js/config.js, dùng lại biến toàn cục
let stagingQuestions = [];
let stagingFamilyGroups = null;
let cachedCourses = [];
let cachedChapters = [];
let cachedLessons = [];
let currentEditingQuestionIndex = -1;
let pendingUploadFiles = [];

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Khởi tạo Supabase client nếu chưa có
    if (typeof supabase !== 'undefined' && !supabaseClient) {
        if (typeof SUPABASE_URL !== 'undefined' && typeof SUPABASE_KEY !== 'undefined') {
            supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        }
    }

    // 2. Tải cây cấu trúc khoá học -> chương -> bài
    await loadCourseTree();

    // 3. Tải danh sách câu hỏi hiện có để kiểm tra trùng lặp
    await loadExistingQuestionsForDeduplication();

    // 4. Lắng nghe sự kiện dán ảnh từ Clipboard (Ctrl + V)
    setupClipboardPaste();

    // 5. Cấu hình kéo thả file (Drag and Drop)
    setupDragAndDrop();

    // 6. Khởi tạo 19 Chuyên đề & Dạng toán chuẩn sư phạm
    initChuyenDeAndTopics();

    // 7. Cập nhật trạng thái hiển thị của Gemini Vision Key
    if (typeof updateGeminiKeyStatusUI === 'function') updateGeminiKeyStatusUI();
});

/**
 * Tải cấu trúc Khoá học, Chương và Bài học vào các dropdown
 */
async function loadCourseTree() {
    try {
        if (supabaseClient) {
            const [cRes, chRes, lRes] = await Promise.all([
                supabaseClient.from('courses').select('id, title').order('id'),
                supabaseClient.from('chapters').select('id, course_id, title, order_index').order('order_index'),
                supabaseClient.from('lessons').select('id, chapter_id, title, order_index').order('order_index')
            ]);

            cachedCourses = cRes.data || [];
            cachedChapters = chRes.data || [];
            cachedLessons = lRes.data || [];
        }

        // Fallback tự động nếu chưa có dữ liệu từ DB: lấy từ QuestionBankSeed
        if (cachedCourses.length === 0 && typeof QuestionBankSeed !== 'undefined') {
            const seedCourses = QuestionBankSeed.getBankCourses
                ? QuestionBankSeed.getBankCourses()
                : (QuestionBankSeed.getBankCourse ? [QuestionBankSeed.getBankCourse()] : []);
            if (seedCourses.length > 0) {
                cachedCourses = seedCourses;
                cachedChapters = QuestionBankSeed.getBankChapters ? QuestionBankSeed.getBankChapters() : [];
                cachedLessons = QuestionBankSeed.getBankLessons ? QuestionBankSeed.getBankLessons() : [];
            }
        }

        const courseSelect = document.getElementById('targetCourse');
        if (courseSelect) {
            courseSelect.innerHTML = '<option value="">-- Chọn Khóa học đích --</option>' + 
                cachedCourses.map(c => `<option value="${c.id}">${c.title}</option>`).join('');
            
            // Nếu có dữ liệu, chọn mặc định khoá học đầu tiên (NHCH Toán 12)
            if (cachedCourses.length > 0) {
                courseSelect.value = cachedCourses[0].id;
                onTargetCourseChange();
            }
        }
    } catch (err) {
        console.warn("Lỗi tải cây danh mục:", err);
    }
}

/**
 * Tải câu hỏi hiện có để đối soát chống trùng
 */
async function loadExistingQuestionsForDeduplication() {
    if (!supabaseClient) return;
    try {
        const { data } = await supabaseClient.from('questions').select('id, question_text').limit(500);
        if (data && typeof IngestionPipeline !== 'undefined') {
            IngestionPipeline.setExistingQuestions(data);
        }
    } catch (err) {
        console.warn("Lỗi tải câu hỏi đối soát:", err);
    }
}

function onTargetCourseChange() {
    const courseId = document.getElementById('targetCourse').value;
    const chSelect = document.getElementById('targetChapter');
    const lSelect = document.getElementById('targetLesson');

    if (!courseId) {
        chSelect.innerHTML = '<option value="">-- Tất cả chương --</option>';
        lSelect.innerHTML = '<option value="">-- Tất cả bài học --</option>';
        return;
    }

    const filteredCh = cachedChapters.filter(ch => ch.course_id == courseId);
    chSelect.innerHTML = '<option value="">-- Tất cả chương --</option>' + 
        filteredCh.map(ch => `<option value="${ch.id}">${ch.title}</option>`).join('');
    lSelect.innerHTML = '<option value="">-- Tất cả bài học --</option>';
}

function onTargetChapterChange() {
    const chapterId = document.getElementById('targetChapter').value;
    const lSelect = document.getElementById('targetLesson');

    if (!chapterId) {
        lSelect.innerHTML = '<option value="">-- Tất cả bài học --</option>';
        return;
    }

    const filteredL = cachedLessons.filter(l => l.chapter_id == chapterId);
    lSelect.innerHTML = '<option value="">-- Chọn Bài học đích --</option>' + 
        filteredL.map(l => `<option value="${l.id}">${l.title}</option>`).join('');
}

function initChuyenDeAndTopics() {
    const cdSelect = document.getElementById('targetChuyenDe');
    if (!cdSelect || typeof MathTopicService === 'undefined') return;

    const cd12 = MathTopicService.getChuyenDeByGrade ? MathTopicService.getChuyenDeByGrade(12) : MathTopicService.getAllChuyenDe();
    const cd11 = MathTopicService.getChuyenDeByGrade ? MathTopicService.getChuyenDeByGrade(11) : [];
    cdSelect.innerHTML = '<option value="">-- Tất cả Chuyên đề --</option>' +
        `<optgroup label="Toán 12 (SGK KNTT)">${cd12.map(cd => `<option value="${cd.id}">${cd.short_name}</option>`).join('')}</optgroup>` +
        (cd11.length > 0 ? `<optgroup label="Toán 11 (SGK KNTT)">${cd11.map(cd => `<option value="${cd.id}">${cd.short_name}</option>`).join('')}</optgroup>` : '');

    onTargetChuyenDeChange();
}

function onTargetChuyenDeChange() {
    const cdId = document.getElementById('targetChuyenDe')?.value;
    const tSelect = document.getElementById('targetTopic');
    if (!tSelect || typeof MathTopicService === 'undefined') return;

    const topics = cdId ? MathTopicService.getTopicsByChuyenDe(cdId) : MathTopicService.getAllTopics();
    tSelect.innerHTML = '<option value="">-- Tự động nhận diện dạng toán (AI) --</option>' + 
        topics.map(t => `<option value="${t.id}">[Dạng ${t.code}] ${t.name.slice(0, 48)}${t.name.length > 48 ? '...' : ''}</option>`).join('');
}

/**
 * Chuyển đổi giữa các Tab nguồn nạp
 */
function switchSourceTab(tabId) {
    document.querySelectorAll('.source-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });
    document.querySelectorAll('.source-tab-content').forEach(content => {
        content.style.display = (content.id === tabId) ? 'block' : 'none';
    });
}

/**
 * Thiết lập dán ảnh chụp đề thi từ clipboard (Ctrl + V)
 */
function setupClipboardPaste() {
    window.addEventListener('paste', async (e) => {
        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
        if (activeTag === 'input' || activeTag === 'textarea') {
            return;
        }
        // Không bắt sự kiện paste toàn trang khi đang mở modal chỉnh sửa / crop
        if (document.querySelector('.admin-modal.active')) {
            return;
        }

        const items = (e.clipboardData || e.originalEvent?.clipboardData)?.items;
        if (!items) return;

        const imageFiles = [];
        let idx = 1;
        for (let item of items) {
            if (item.kind === 'file' && item.type.startsWith('image/')) {
                const blob = item.getAsFile();
                if (blob) {
                    const ext = (blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
                    const file = new File([blob], `anh_chup_man_hinh_${Date.now()}_${idx++}.${ext}`, { type: blob.type || 'image/png' });
                    imageFiles.push(file);
                }
            }
        }
        if (imageFiles.length > 0) {
            e.preventDefault();
            switchSourceTab('tab-smart-upload');
            handleUniversalFileSelect(imageFiles);
            showSmartAlert('success', 'Đã nhận ảnh chụp màn hình', `Đã dán ${imageFiles.length} ảnh từ Clipboard vào danh sách chờ xử lý. Bấm "Bắt đầu phân tích bóc tách" để AI đọc đề!`);
        }
    });
}

/**
 * Nút dán ảnh trực tiếp từ Clipboard API (khi bấm nút Dán ảnh)
 */
async function pasteImageFromClipboard() {
    try {
        if (!navigator.clipboard || !navigator.clipboard.read) {
            alert("Trình duyệt chưa hỗ trợ nút bấm đọc ảnh Clipboard trực tiếp. Thầy chỉ cần nhấn phím Ctrl + V ngay trên trang web nhé!");
            return;
        }
        const clipboardItems = await navigator.clipboard.read();
        const imageFiles = [];
        let idx = 1;
        for (const item of clipboardItems) {
            const imgType = item.types.find(t => t.startsWith('image/'));
            if (imgType) {
                const blob = await item.getType(imgType);
                const ext = (imgType.split('/')[1] || 'png').replace('jpeg', 'jpg');
                imageFiles.push(new File([blob], `anh_chup_man_hinh_${Date.now()}_${idx++}.${ext}`, { type: imgType }));
            }
        }
        if (imageFiles.length > 0) {
            switchSourceTab('tab-smart-upload');
            handleUniversalFileSelect(imageFiles);
            showSmartAlert('success', 'Đã dán ảnh chụp màn hình', `Đã tiếp nhận ${imageFiles.length} ảnh từ Clipboard. Nhấn "Bắt đầu phân tích bóc tách" để chạy AI!`);
        } else {
            alert("Trong Clipboard hiện tại chưa có hình ảnh nào. Thầy hãy chụp màn hình (Win + Shift + S hoặc Copy ảnh) trước rồi bấm lại hoặc nhấn Ctrl + V nhé!");
        }
    } catch (err) {
        console.warn("Clipboard read fallback:", err);
        alert("Hãy nhấn tổ hợp phím Ctrl + V ngay trên màn hình này để dán trực tiếp ảnh chụp màn hình!");
    }
}

/**
 * Kéo thả file đa năng (Word, PDF, Ảnh)
 */
function setupDragAndDrop() {
    const dropzone = document.getElementById('universalDropzone');
    if (!dropzone) return;

    ['dragenter', 'dragover'].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.remove('dragover');
        }, false);
    });

    dropzone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files && files.length > 0) {
            handleUniversalFileSelect(files);
        }
    }, false);
}

const pendingPdfOptions = new WeakMap();
let currentProcessAbortController = null;

/**
 * Tiếp nhận file từ người dùng (Word, PDF, Ảnh), tự động nhận diện định dạng
 */
function handleUniversalFileSelect(files) {
    if (!files || files.length === 0) return;

    const newFiles = Array.from(files);
    pendingUploadFiles = pendingUploadFiles.concat(newFiles);

    newFiles.forEach((file) => {
        const ext = file.name.split('.').pop().toLowerCase();
        if (ext === 'pdf' || file.type === 'application/pdf') {
            pendingPdfOptions.set(file, { numPages: null, pageRange: '' });
            if (typeof IngestionPipeline !== 'undefined' && typeof IngestionPipeline.getPdfPageCount === 'function') {
                IngestionPipeline.getPdfPageCount(file).then((numPages) => {
                    const current = pendingPdfOptions.get(file) || { numPages: null, pageRange: '' };
                    current.numPages = numPages;
                    pendingPdfOptions.set(file, current);
                    renderFilePreviewCard();
                }).catch(() => {});
            }
        }
    });

    renderFilePreviewCard();
}

function updatePendingPdfRange(idx, val) {
    const file = pendingUploadFiles[idx];
    if (!file) return;
    const current = pendingPdfOptions.get(file) || { numPages: null, pageRange: '' };
    current.pageRange = String(val || '').trim();
    pendingPdfOptions.set(file, current);
}

function stopUniversalFileProcess() {
    if (currentProcessAbortController) {
        currentProcessAbortController.abort();
    }
    const stopBtn = document.getElementById('btnStopProcess');
    if (stopBtn) {
        stopBtn.disabled = true;
        stopBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang dừng...';
    }
}

/**
 * Hiển thị thẻ xem trước thông tin các file đã chọn (kèm thumbnail ảnh chụp)
 */
function renderFilePreviewCard() {
    const card = document.getElementById('filePreviewCard');
    const dropzone = document.getElementById('universalDropzone');
    const listContainer = document.getElementById('fileListContainer');
    const summaryText = document.getElementById('fileSummaryText');

    if (!card || !dropzone || !listContainer) return;

    if (pendingUploadFiles.length === 0) {
        card.style.display = 'none';
        dropzone.style.display = 'block';
        return;
    }

    dropzone.style.display = 'none';
    card.style.display = 'block';

    const count = pendingUploadFiles.length;
    summaryText.innerHTML = `Có <strong>${count} file</strong> đã sẵn sàng. Có thể bấm <kbd style="background:#E2E8F0;padding:1px 5px;border-radius:4px;">Ctrl+V</kbd> để dán thêm ảnh hoặc nhấn "Bắt đầu phân tích bóc tách":`;

    listContainer.innerHTML = pendingUploadFiles.map((file, idx) => {
        const ext = file.name.split('.').pop().toLowerCase();
        let badgeHtml = '';
        let iconHtml = '';

        if (ext === 'docx') {
            iconHtml = '<i class="fa-solid fa-file-word" style="color: #2563EB; font-size: 1.5rem;"></i>';
            badgeHtml = '<span style="background: #EEF2FF; color: #4338CA; border: 1px solid #C7D2FE; padding: 2px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700;"><i class="fa-solid fa-file-word"></i> Word (.docx)</span>';
        } else if (ext === 'pdf' || file.type === 'application/pdf') {
            const pdfMeta = pendingPdfOptions.get(file) || { numPages: null, pageRange: '' };
            const pageCountLabel = pdfMeta.numPages ? ` • ${pdfMeta.numPages} trang` : '';
            iconHtml = '<i class="fa-solid fa-file-pdf" style="color: #DC2626; font-size: 1.5rem;"></i>';
            badgeHtml = `<span style="background: #FEE2E2; color: #DC2626; border: 1px solid #FECACA; padding: 2px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700;"><i class="fa-solid fa-file-pdf"></i> PDF${pageCountLabel}</span>`;
        } else if (file.type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) {
            const thumbUrl = URL.createObjectURL(file);
            iconHtml = `<img src="${thumbUrl}" alt="preview" style="width: 46px; height: 38px; object-fit: cover; border-radius: 6px; border: 1px solid #CBD5E1; background: #FFF;">`;
            badgeHtml = '<span style="background: #F3E8FF; color: #7E22CE; border: 1px solid #E9D5FF; padding: 2px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700;"><i class="fa-solid fa-image"></i> Ảnh đề thi</span>';
        } else {
            iconHtml = '<i class="fa-solid fa-file-lines" style="color: #64748B; font-size: 1.5rem;"></i>';
            badgeHtml = `<span style="background: #F1F5F9; color: #475569; padding: 2px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700;">${ext.toUpperCase()}</span>`;
        }

        const sizeFormatted = (file.size < 1024 * 1024) 
            ? `${(file.size / 1024).toFixed(1)} KB` 
            : `${(file.size / (1024 * 1024)).toFixed(2)} MB`;

        const isPdf = (ext === 'pdf' || file.type === 'application/pdf');
        const pdfMeta = isPdf ? (pendingPdfOptions.get(file) || { numPages: null, pageRange: '' }) : null;
        const pdfRangeHtml = isPdf ? `
            <div style="display: flex; align-items: center; gap: 6px; margin-left: auto; margin-right: 10px;">
                <label style="font-size: 0.78rem; font-weight: 700; color: #475569; white-space: nowrap;">Trang:</label>
                <input type="text"
                       value="${escapeHtml(pdfMeta.pageRange || '')}"
                       placeholder="Tất cả (VD: 13-32)"
                       title="Để trống = đọc tất cả trang. Có thể nhập ví dụ: 13-32 hoặc 2, 5, 7-10"
                       oninput="updatePendingPdfRange(${idx}, this.value)"
                       style="width: 145px; padding: 4px 8px; border: 1px solid #CBD5E1; border-radius: 6px; font-size: 0.78rem; background: #FFFFFF; color: #0F172A;">
            </div>
        ` : '';

        return `
            <div style="display: flex; justify-content: space-between; align-items: center; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 10px 14px; gap: 8px; flex-wrap: wrap;">
                <div style="display: flex; align-items: center; gap: 12px; overflow: hidden;">
                    ${iconHtml}
                    <div style="overflow: hidden;">
                        <div style="font-weight: 700; font-size: 0.9rem; color: #1E293B; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 360px;" title="${escapeHtml(file.name)}">
                            ${escapeHtml(file.name)}
                        </div>
                        <div style="font-size: 0.78rem; color: #64748B; display: flex; gap: 8px; align-items: center; margin-top: 2px;">
                            <span>${sizeFormatted}</span>
                            <span>•</span>
                            ${badgeHtml}
                        </div>
                    </div>
                </div>
                ${pdfRangeHtml}
                <button type="button" onclick="removePendingFile(${idx})" title="Xóa file này" style="background: none; border: none; color: #94A3B8; cursor: pointer; padding: 4px 8px; font-size: 1rem;">
                    <i class="fa-solid fa-trash-can" style="color: #94A3B8;"></i>
                </button>
            </div>
        `;
    }).join('');
}

/**
 * Xóa 1 file khỏi danh sách chờ
 */
function removePendingFile(idx) {
    if (idx >= 0 && idx < pendingUploadFiles.length) {
        pendingUploadFiles.splice(idx, 1);
        renderFilePreviewCard();
    }
}

/**
 * Hủy chọn file, quay lại khung kéo thả
 */
function cancelUniversalFileSelect() {
    pendingUploadFiles = [];
    const input = document.getElementById('fileUniversal');
    if (input) input.value = '';
    const card = document.getElementById('filePreviewCard');
    const dropzone = document.getElementById('universalDropzone');
    if (card) card.style.display = 'none';
    if (dropzone) dropzone.style.display = 'block';
}

/**
 * Cập nhật thanh tiến trình AI Multi-Agent thời gian thực
 */
function setPipelineProgress({ percent, step, title }) {
    const tracker = document.getElementById('aiTracker');
    const percentEl = document.getElementById('trackerPercent');
    const barEl = document.getElementById('trackerProgressBar');
    const titleEl = document.getElementById('trackerTitle');
    const steps = [
        document.getElementById('step1'),
        document.getElementById('step2'),
        document.getElementById('step3'),
        document.getElementById('step4')
    ];

    if (!tracker) return;
    tracker.style.display = 'block';

    const p = Math.max(0, Math.min(100, Math.round(percent || 0)));
    if (percentEl) percentEl.textContent = p + '%';
    if (barEl) barEl.style.width = p + '%';
    if (titleEl && title) titleEl.textContent = title;

    if (step && step >= 1 && step <= 4) {
        steps.forEach((s, idx) => {
            if (!s) return;
            const stepNum = idx + 1;
            if (stepNum < step) s.className = 'tracker-step completed';
            else if (stepNum === step) s.className = 'tracker-step active';
            else s.className = 'tracker-step';
        });
    }
}

/**
 * Hiển thị thông báo thông minh (Smart Alert Card)
 */
function showSmartAlert(type, title, message) {
    const alertBox = document.getElementById('aiNoticeAlert');
    const icon = document.getElementById('aiNoticeIcon');
    const titleEl = document.getElementById('aiNoticeTitle');
    const msgEl = document.getElementById('aiNoticeMessage');
    if (!alertBox || !icon || !titleEl || !msgEl) {
        alert(title + "\n" + message);
        return;
    }

    if (type === 'warning' || type === 'quota') {
        alertBox.style.background = '#FFFBEB';
        alertBox.style.borderColor = '#FCD34D';
        alertBox.style.color = '#92400E';
        icon.className = 'fa-solid fa-triangle-exclamation';
        icon.style.color = '#D97706';
    } else if (type === 'error') {
        alertBox.style.background = '#FEF2F2';
        alertBox.style.borderColor = '#FCA5A5';
        alertBox.style.color = '#991B1B';
        icon.className = 'fa-solid fa-circle-xmark';
        icon.style.color = '#DC2626';
    } else {
        alertBox.style.background = '#EFF6FF';
        alertBox.style.borderColor = '#BFDBFE';
        alertBox.style.color = '#1E40AF';
        icon.className = 'fa-solid fa-circle-info';
        icon.style.color = '#2563EB';
    }

    titleEl.textContent = title;
    msgEl.innerHTML = message;
    alertBox.style.display = 'flex';
    alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/**
 * Bắt đầu hiệu ứng thanh tiến trình AI Multi-Agent cho các tác vụ nhanh
 */
function animateAiPipeline(onComplete) {
    const alertBox = document.getElementById('aiNoticeAlert');
    if (alertBox) alertBox.style.display = 'none';

    let current = 0;
    const stepTitles = [
        '1. Đang thu thập và tiền xử lý dữ liệu...',
        '2. AI Vision & Parser đang phân tích cấu trúc...',
        '3. Tái tạo vector TikZ & công thức KaTeX...',
        '4. Kiểm định câu hỏi theo chuẩn GDPT 2025...'
    ];

    setPipelineProgress({ percent: 25, step: 1, title: stepTitles[0] });

    const interval = setInterval(() => {
        current++;
        if (current < 4) {
            setPipelineProgress({
                percent: (current + 1) * 25,
                step: current + 1,
                title: stepTitles[current]
            });
        } else {
            clearInterval(interval);
            setTimeout(async () => {
                const tracker = document.getElementById('aiTracker');
                if (tracker) tracker.style.display = 'none';
                if (typeof onComplete === 'function') {
                    try {
                        await onComplete();
                    } catch (err) {
                        console.error("Lỗi trong quá trình xử lý bóc tách:", err);
                        showSmartAlert('error', 'Lỗi xử lý bóc tách', err.message || String(err));
                    }
                }
            }, 300);
        }
    }, 250);
}

/**
 * Bắt đầu phân tích bóc tách các file đã tiếp nhận với Live Loading & Smart Notice
 */
async function startUniversalFileProcess() {
    if (pendingUploadFiles.length === 0) {
        alert("Chưa có file nào trong danh sách. Vui lòng kéo thả hoặc bấm vào ô để chọn file.");
        return;
    }

    const alertBox = document.getElementById('aiNoticeAlert');
    if (alertBox) alertBox.style.display = 'none';

    const btn = document.getElementById('btnStartProcess');
    const btnText = document.getElementById('btnStartProcessText');
    const btnIcon = document.getElementById('btnStartProcessIcon');

    if (btn) btn.disabled = true;
    if (btnIcon) btnIcon.className = 'fa-solid fa-circle-notch fa-spin';
    if (btnText) btnText.textContent = 'Đang phân tích...';

    const tracker = document.getElementById('aiTracker');
    if (tracker) tracker.style.display = 'block';

    setPipelineProgress({ percent: 15, step: 1, title: 'Đang tiếp nhận và tối ưu hóa tệp đề thi...' });

    // Live Stopwatch & Ticker thời gian thực
    const processStartTime = performance.now();
    let currentPercent = 15;
    let isStreamingProgress = false;
    currentProcessAbortController = new AbortController();
    const stopBtn = document.getElementById('btnStopProcess');
    if (stopBtn) {
        stopBtn.style.display = 'inline-flex';
        stopBtn.disabled = false;
        stopBtn.innerHTML = '<i class="fa-solid fa-stop"></i> Dừng';
    }

    let tickerInterval = setInterval(() => {
        const elapsedSec = ((performance.now() - processStartTime) / 1000).toFixed(1);
        if (!isStreamingProgress && currentPercent < 78) {
            currentPercent += 2;
            if (currentPercent > 78) currentPercent = 78;
            const bar = document.getElementById('trackerProgressBar');
            const pct = document.getElementById('trackerPercent');
            if (bar) bar.style.width = currentPercent + '%';
            if (pct) pct.textContent = currentPercent + '%';
        }
        if (btnText) btnText.textContent = `Đang phân tích (${elapsedSec}s)...`;
    }, 200);

    const filesToProcess = [...pendingUploadFiles];
    let totalAdded = 0;
    window._lastAiWarning = null;

    try {
        for (let fIdx = 0; fIdx < filesToProcess.length; fIdx++) {
            if (currentProcessAbortController.signal.aborted) break;
            const file = filesToProcess[fIdx];
            const ext = file.name.split('.').pop().toLowerCase();
            let questions = [];
            let streamedAlready = false;

            if (ext === 'docx') {
                setPipelineProgress({ percent: 50, step: 2, title: `Đang bóc tách file Word offline siêu tốc (${fIdx + 1}/${filesToProcess.length})...` });
                questions = await IngestionPipeline.parseWordFile(file);
            } else if (ext === 'pdf' || file.type === 'application/pdf') {
                isStreamingProgress = true;
                const pdfMeta = pendingPdfOptions.get(file) || { pageRange: '' };
                setPipelineProgress({ percent: 10, step: 2, title: `Đang chuẩn bị đọc PDF (${fIdx + 1}/${filesToProcess.length})...` });
                questions = await IngestionPipeline.parsePdf(file, {
                    pageRange: pdfMeta.pageRange || '',
                    signal: currentProcessAbortController.signal,
                    onProgress: (prog) => {
                        if (prog && prog.percent) {
                            currentPercent = prog.percent;
                            setPipelineProgress({
                                percent: prog.percent,
                                step: prog.step || 2,
                                title: prog.title || 'AI đang đọc từng trang PDF...'
                            });
                        }
                    },
                    onPageQuestions: (newQs, meta) => {
                        streamedAlready = true;
                        if (meta && meta.updatedLastQuestion) {
                            const updated = meta.updatedLastQuestion;
                            const idxInStaging = stagingQuestions.findIndex(item => item.id === updated.id);
                            if (idxInStaging !== -1) {
                                stagingQuestions[idxInStaging] = updated;
                                renderStagingView();
                            }
                        }
                        if (newQs && newQs.length > 0) {
                            appendStagingQuestions(newQs);
                            totalAdded += newQs.length;
                        }
                    }
                });
            } else if (file.type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) {
                setPipelineProgress({ percent: 35, step: 2, title: `Đang gửi ảnh nén sang Google Gemini Vision AI (${fIdx + 1}/${filesToProcess.length})...` });
                
                questions = await IngestionPipeline.parseImages([file], (prog) => {
                    if (prog && prog.percent) {
                        currentPercent = Math.max(currentPercent, prog.percent);
                        setPipelineProgress({
                            percent: currentPercent,
                            step: prog.step || 2,
                            title: prog.title || 'AI đang phân tích câu hỏi và nhận diện bảng biến thiên...'
                        });
                    }
                });
            } else {
                const text = await file.text();
                questions = IngestionPipeline.parseTextOrHtml(text, 'text');
            }

            if (!streamedAlready && questions && questions.length > 0) {
                setPipelineProgress({ percent: 90, step: 3, title: 'Đang chuẩn hóa vector TikZ & công thức KaTeX...' });
                appendStagingQuestions(questions);
                totalAdded += questions.length;
            }
        }

        const wasAbortedByUser = Boolean(currentProcessAbortController && currentProcessAbortController.signal.aborted);
        clearInterval(tickerInterval);
        if (stopBtn) stopBtn.style.display = 'none';
        currentProcessAbortController = null;
        setPipelineProgress({
            percent: 100,
            step: 4,
            title: wasAbortedByUser
                ? `Đã dừng! Đã bảo lưu ${totalAdded} câu hỏi đã đọc xong vào Vùng đệm.`
                : `Hoàn tất! Đã nạp thành công ${totalAdded} câu hỏi vào Vùng đệm.`
        });

        // Kiểm tra xem có cảnh báo hạn ngạch / quá tải AI cần thông báo thông minh không
        if (window._lastAiWarning) {
            const warn = window._lastAiWarning;
            window._lastAiWarning = null;
            if (warn.code === 'QUOTA_EXCEEDED' || warn.message?.includes('429') || warn.message?.includes('RESOURCE_EXHAUSTED')) {
                showSmartAlert(
                    'warning',
                    'Đã bảo lưu đề thi vào Vùng đệm • Hạn ngạch Google Gemini đạt giới hạn (429)',
                    'Tài khoản Google AI Studio (bản Miễn phí) giới hạn tốc độ <b>15 lượt gọi / phút</b>.<br/><b>Toàn bộ ảnh đề bài đã được giữ nguyên ở Vùng đệm bên dưới!</b> Thầy cô có thể nhấn <b>"Sửa nhanh"</b> để hoàn thiện, hoặc sử dụng tính năng nạp trực tiếp bằng <b>File Word (.docx)</b> siêu tốc 0.2s mà không phụ thuộc vào AI!'
                );
            } else {
                showSmartAlert(
                    'warning',
                    'Đã bảo lưu đề thi vào Vùng đệm • Máy chủ AI phản hồi chậm',
                    'Máy chủ Google AI gặp độ trễ lớn khi phân tích ảnh. Toàn bộ hình ảnh đề thi đã được tự động giữ nguyên an toàn ở Vùng đệm bên dưới để thầy cô không bị mất dữ liệu!'
                );
            }
        }

        setTimeout(() => {
            if (tracker) tracker.style.display = 'none';
            if (btn) btn.disabled = false;
            if (btnIcon) btnIcon.className = 'fa-solid fa-bolt';
            if (btnText) btnText.textContent = 'Bắt đầu phân tích bóc tách';
            cancelUniversalFileSelect();

            const step2 = document.querySelector('.staging-header-bar') || document.getElementById('stagingQuestionsList');
            if (step2) {
                step2.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 500);

    } catch (err) {
        clearInterval(tickerInterval);
        if (stopBtn) stopBtn.style.display = 'none';
        currentProcessAbortController = null;
        if (tracker) tracker.style.display = 'none';
        if (btn) btn.disabled = false;
        if (btnIcon) btnIcon.className = 'fa-solid fa-bolt';
        if (btnText) btnText.textContent = 'Bắt đầu phân tích bóc tách';

        console.error("Lỗi bóc tách:", err);

        if (err.code === 'QUOTA_EXCEEDED' || err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED')) {
            showSmartAlert(
                'warning',
                'Hạn ngạch Google Gemini API tạm thời đạt giới hạn (429 - Resource Exhausted)',
                'Tài khoản Google AI Studio (bản Miễn phí) giới hạn tốc độ <b>15 lượt gọi / phút</b>. Thầy vui lòng đợi khoảng <b>30 giây</b> rồi bấm phân tích lại, hoặc nhấn vào nút <b>"Cài đặt Gemini AI Key"</b> ở trên để nạp thêm API Key mới nhé!'
            );
        } else if (err.code === 'INVALID_KEY' || err.message?.includes('API_KEY_INVALID') || err.message?.includes('400')) {
            showSmartAlert(
                'error',
                'API Key Google Gemini không hợp lệ hoặc chưa kích hoạt',
                'Hệ thống không thể xác thực API Key đã nhập. Thầy hãy bấm vào nút <b>"Cài đặt Gemini AI Key"</b> ở góc trên bên phải để kiểm tra và dán lại API Key chuẩn.'
            );
        } else if (err.message?.includes('503') || err.message?.includes('Service Unavailable')) {
            showSmartAlert(
                'warning',
                'Máy chủ Google Gemini AI đang quá tải tạm thời (503)',
                'Máy chủ của Google đang xử lý quá nhiều yêu cầu cùng lúc. Thầy vui lòng bấm nút <b>"Bắt đầu phân tích bóc tách"</b> để thử lại lần nữa nhé.'
            );
        } else {
            showSmartAlert(
                'warning',
                'Thông báo bóc tách',
                err.message || 'Không thể bóc tách câu hỏi từ file đã chọn. Thầy hãy kiểm tra lại ảnh chụp có rõ nét hoặc thử cắt gần hơn vào phần đề bài nhé.'
            );
        }
    }
}

/**
 * Tương thích ngược: Xử lý tải file Word trực tiếp
 */
async function handleWordUpload(files) {
    handleUniversalFileSelect(files);
}

/**
 * Tương thích ngược: Xử lý tải ảnh / PDF trực tiếp
 */
async function handleImageUpload(files) {
    handleUniversalFileSelect(files);
}

/**
 * Xử lý bóc tách từ Web URL & mã HTML sao chép
 */
function handleWebScrape() {
    const url = document.getElementById('webUrlInput')?.value.trim() || '';
    const html = document.getElementById('webHtmlInput')?.value.trim() || '';

    if (!url && !html) {
        alert("Vui lòng nhập đường link bài viết hoặc dán nội dung/mã HTML từ trang web.");
        return;
    }

    animateAiPipeline(() => {
        if (html) {
            // Có nội dung HTML hoặc text sao chép từ web
            const questions = IngestionPipeline.parseTextOrHtml(html, 'web');
            if (url) {
                questions.forEach(q => {
                    q.source_metadata = { url: url };
                    if (!q.question_text.startsWith('[Nguồn Web:')) {
                        q.question_text = `[Nguồn Web: ${url}] ` + q.question_text;
                    }
                });
            }
            appendStagingQuestions(questions);
            document.getElementById('webHtmlInput').value = '';
            if (url) document.getElementById('webUrlInput').value = '';
        } else {
            // Chỉ có URL: Tạo câu hỏi mô phỏng bóc tách từ website đó với cấu trúc chuẩn Bộ GD&ĐT 2025
            const mockQuestions = [
                {
                    id: Date.now() + 101,
                    question_type: 'multiple_choice',
                    difficulty: 'TH',
                    question_text: `[Nguồn Web: ${url}] Cho hàm số bậc ba $y = ax^3 + bx^2 + cx + d$ có đồ thị như hình vẽ bên. Mệnh đề nào dưới đây là đúng?`,
                    options: [
                        "A. $a > 0, b < 0, c > 0, d < 0$",
                        "B. $a < 0, b > 0, c < 0, d > 0$",
                        "C. $a > 0, b > 0, c < 0, d < 0$",
                        "D. $a < 0, b < 0, c > 0, d > 0$"
                    ],
                    correct_option: 0,
                    explanation: `Hướng dẫn giải:\n- Nhánh cuối của đồ thị đi lên từ trái sang phải nên hệ số $a > 0$.\n- Đồ thị cắt trục tung tại điểm có tung độ âm nên $d < 0$.\n- Hai điểm cực trị nằm về hai phía trục tung nên $ac < 0 \\implies c < 0$.\nVậy ta chọn đáp án A.`,
                    tikz_code: `\\begin{tikzpicture}\n  \\draw[->] (-3,0) -- (3,0) node[right] {$x$};\n  \\draw[->] (0,-3) -- (0,3) node[above] {$y$};\n  \\draw[scale=1,domain=-2.1:2.1,smooth,variable=\\x,blue,thick] plot ({\\x},{\\x^3 - 3*\\x - 0.5});\n\\end{tikzpicture}`,
                    source_type: 'web',
                    source_metadata: { url: url },
                    skill_tag: 'Nhận diện hệ số hàm số'
                }
            ];
            appendStagingQuestions(IngestionPipeline.auditQuestions(mockQuestions));
            document.getElementById('webUrlInput').value = '';
        }

        const step2 = document.querySelector('.staging-header-bar') || document.getElementById('stagingQuestionsList');
        if (step2) {
            step2.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
}

/**
 * Xử lý văn bản thô
 */
function handleRawTextProcess() {
    const raw = document.getElementById('rawTextInput').value.trim();
    if (!raw) {
        alert("Vui lòng nhập nội dung văn bản câu hỏi.");
        return;
    }

    animateAiPipeline(() => {
        const questions = IngestionPipeline.parseTextOrHtml(raw, 'text');
        appendStagingQuestions(questions);
        document.getElementById('rawTextInput').value = '';

        const step2 = document.querySelector('.staging-header-bar') || document.getElementById('stagingQuestionsList');
        if (step2) {
            step2.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
}

/**
 * Nạp bộ câu hỏi mẫu chuẩn cấu trúc Bộ GD&ĐT 2025
 */
function loadSampleQuestions() {
    animateAiPipeline(() => {
        const sample2025 = [
            // Phần 1: Trắc nghiệm 4 lựa chọn (Có đồ thị TikZ)
            {
                id: Date.now() + 1,
                question_type: 'multiple_choice',
                difficulty: 'TH',
                question_text: 'Cho hàm số $y = f(x)$ có bảng biến thiên như hình vẽ. Hàm số đã cho đồng biến trên khoảng nào dưới đây?',
                options: [
                    'A. $(-\\infty; -1)$ và $(1; +\\infty)$',
                    'B. $(-1; 1)$',
                    'C. $(-\\infty; 1)$',
                    'D. $(0; 2)$'
                ],
                correct_option: 0,
                explanation: 'Hướng dẫn giải chi tiết:\nDựa vào bảng biến thiên ta thấy đạo hàm $y\' > 0$ trên các khoảng $(-\\infty; -1)$ và $(1; +\\infty)$. Do đó hàm số đồng biến trên các khoảng này. Chọn đáp án A.',
                tikz_code: `\\begin{tikzpicture}\n\\tkzTabInit{$x$/1, $y'$/1, $y$/2}{$-\\infty$, $-1$, $1$, $+\\infty$}\n\\tkzTabLine{,+,0,-,0,+,}\n\\tkzTabVar{-/ $-\\infty$, +/ $2$, -/ $-2$, +/ $+\\infty$}\n\\end{tikzpicture}`,
                source_type: 'manual',
                skill_tag: 'Đồng biến & Nghịch biến'
            },
            // Phần 2: Đúng / Sai 4 mệnh đề (Bộ GD&ĐT 2025)
            {
                id: Date.now() + 2,
                question_type: 'true_false',
                difficulty: 'VD',
                question_text: 'Một công ty sản xuất đồ hộp cần thiết kế lon hình trụ có thể tích $V = 500\\text{ cm}^3$. Gọi $r$ là bán kính đáy và $h$ là chiều cao của lon nước. Xét tính đúng/sai của các mệnh đề sau:',
                options: [
                    { text: 'a) Diện tích toàn phần của lon nước là $S_{tp} = 2\\pi r^2 + \\frac{1000}{r}$', is_correct: true },
                    { text: 'b) Để tốn ít vật liệu nhất thì diện tích toàn phần phải đạt giá trị lớn nhất', is_correct: false },
                    { text: 'c) Diện tích toàn phần đạt giá trị nhỏ nhất khi $r = \\sqrt[3]{\\frac{250}{\\pi}}\\text{ cm}$', is_correct: true },
                    { text: 'd) Khi diện tích toàn phần nhỏ nhất thì chiều cao lon gấp ba lần bán kính đáy ($h = 3r$)', is_correct: false }
                ],
                correct_option: [1, 0, 1, 0],
                explanation: 'Hướng dẫn giải:\n- Ta có $V = \\pi r^2 h = 500 \\implies h = \\frac{500}{\\pi r^2}$.\n- $S_{tp} = 2\\pi r^2 + 2\\pi rh = 2\\pi r^2 + \\frac{1000}{r}$. Khẳng định a ĐÚNG.\n- Để tốn ít vật liệu nhất thì $S_{tp}$ phải nhỏ nhất (cực tiểu), nên b SAI.\n- Đạo hàm $S\'(r) = 4\\pi r - \\frac{1000}{r^2} = 0 \\implies r = \\sqrt[3]{\\frac{250}{\\pi}}$. Khẳng định c ĐÚNG.\n- Khi đó $h = 2r$ (lon có chiều cao bằng đường kính đáy), nên d SAI.',
                tikz_code: `\\begin{tikzpicture}\n  \\draw (0,0) ellipse (1.2cm and 0.4cm);\n  \\draw (0,2.5) ellipse (1.2cm and 0.4cm);\n  \\draw (-1.2,0) -- (-1.2,2.5);\n  \\draw (1.2,0) -- (1.2,2.5);\n  \\draw[dashed] (0,0) -- (1.2,0) node[midway,below] {$r$};\n  \\draw[dashed] (1.5,0) -- (1.5,2.5) node[midway,right] {$h$};\n\\end{tikzpicture}`,
                source_type: 'manual',
                skill_tag: 'Ứng dụng thực tế & Cực trị'
            },
            // Phần 3: Trả lời ngắn / Điền số (Hình học không gian)
            {
                id: Date.now() + 3,
                question_type: 'short_answer',
                difficulty: 'VD',
                question_text: 'Cho hình chóp $S.ABC$ có đáy $ABC$ là tam giác vuông cân tại $B, AB = a$. Cạnh bên $SA$ vuông góc với mặt phẳng đáy và $SA = a\\sqrt{3}$. Tính thể tích khối chóp $S.ABC$ theo $a^3$ (lấy hệ số trước $a^3$, làm tròn đến chữ số thập phân thứ hai).',
                options: [],
                correct_option: '0.29',
                explanation: 'Hướng dẫn giải chi tiết:\n- Diện tích đáy $S_{ABC} = \\frac{1}{2} AB \\cdot BC = \\frac{1}{2} a^2$.\n- Chiều cao $h = SA = a\\sqrt{3}$.\n- Thể tích $V = \\frac{1}{3} S_{ABC} \\cdot h = \\frac{1}{3} \\cdot \\frac{a^2}{2} \\cdot a\\sqrt{3} = \\frac{\\sqrt{3}}{6} a^3 \\approx 0.29 a^3$.\nĐáp số: 0.29',
                tikz_code: `\\begin{tikzpicture}\n  \\draw (0,0) -- (3,0) -- (1.5,-1) -- cycle;\n  \\draw (0,0) -- (0,2.5) node[above] {$S$};\n  \\draw (0,2.5) -- (3,0) node[right] {$C$};\n  \\draw (0,2.5) -- (1.5,-1) node[below] {$B$};\n  \\node[left] at (0,0) {$A$};\n\\end{tikzpicture}`,
                source_type: 'manual',
                skill_tag: 'Thể tích khối chóp'
            }
        ];

        appendStagingQuestions(IngestionPipeline.auditQuestions(sample2025));
    });
}

/**
 * Thêm danh sách câu hỏi vào vùng đệm Staging
 */
function appendStagingQuestions(newQuestions) {
    stagingQuestions = [...stagingQuestions, ...newQuestions];
    stagingFamilyGroups = null;
    renderStagingView();
}

/**
 * Bật / Tắt chế độ Lọc & Gom các câu trùng dạng toán (cùng kiến thức + cùng dạng bảng -> Master + Biến thể)
 */
function toggleGroupSimilarStaging() {
    if (stagingQuestions.length === 0) {
        alert("Vùng đệm hiện đang trống. Hãy nạp file Word hoặc câu hỏi trước khi lọc gom nhóm.");
        return;
    }
    if (stagingFamilyGroups) {
        stagingFamilyGroups = null;
        renderStagingView();
        return;
    }
    if (typeof IngestionPipeline === 'undefined' || typeof IngestionPipeline.groupSimilarQuestions !== 'function') {
        alert("Bộ phân tích gom nhóm chưa sẵn sàng.");
        return;
    }
    stagingFamilyGroups = IngestionPipeline.groupSimilarQuestions(stagingQuestions);
    renderStagingView();
    showSmartAlert(
        'success',
        `Đã lọc & gom thành ${stagingFamilyGroups.totalMasters} Nhóm Master`,
        `Từ ${stagingFamilyGroups.totalOriginal} câu hỏi ban đầu, hệ thống đã chọn ${stagingFamilyGroups.totalMasters} câu đầu làm <b>Master</b> và gom ${stagingFamilyGroups.totalVariants} câu cùng dạng bảng vào danh sách <b>Biến thể</b>.`
    );
}

/**
 * Render toàn bộ danh sách câu hỏi trong Staging (hỗ trợ cả chế độ thường và chế độ Master + Biến thể)
 */
function renderStagingView() {
    const container = document.getElementById('stagingQuestionsList');
    const stickyBar = document.getElementById('commitStickyBar');
    const commitCount = document.getElementById('commitCount');
    const famBadge = document.getElementById('statFamilies');
    const groupBtn = document.getElementById('btnGroupSimilarStaging');

    // Thống kê số lượng
    const total = stagingQuestions.length;
    const valid = stagingQuestions.filter(q => q.audit?.status === 'valid').length;
    const warning = stagingQuestions.filter(q => q.audit?.status === 'warning').length;
    const error = stagingQuestions.filter(q => q.audit?.status === 'error').length;

    document.getElementById('statTotal').innerHTML = `<i class="fa-solid fa-list-check"></i> Tổng: ${total}`;
    document.getElementById('statValid').innerHTML = `<i class="fa-solid fa-check"></i> Hợp lệ: ${valid}`;
    document.getElementById('statWarning').innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Cảnh báo: ${warning}`;

    const statErr = document.getElementById('statError');
    if (error > 0) {
        statErr.style.display = 'inline-flex';
        statErr.innerHTML = `<i class="fa-solid fa-xmark"></i> Lỗi: ${error}`;
    } else {
        statErr.style.display = 'none';
    }

    if (total === 0) {
        stagingFamilyGroups = null;
        if (famBadge) famBadge.style.display = 'none';
        if (groupBtn) {
            groupBtn.style.background = '#EEF2FF';
            groupBtn.style.color = '#4338CA';
            groupBtn.innerHTML = `<i class="fa-solid fa-object-group"></i> Lọc & Gom Câu Trùng Dạng`;
        }
        container.innerHTML = `
            <div style="background: #FFFFFF; border: 1px dashed var(--border-color); border-radius: 16px; padding: 48px; text-align: center; color: var(--text-muted);">
                <i class="fa-solid fa-inbox" style="font-size: 3rem; color: #CBD5E1; margin-bottom: 14px;"></i>
                <h4 style="margin: 0 0 6px 0; font-size: 1.1rem; color: var(--text-dark);">Vùng đệm hiện đang trống</h4>
                <p style="margin: 0; font-size: 0.9rem;">Hãy tải lên file Word, ảnh chụp hoặc nhấn <b>"Nạp đề mẫu 2025"</b> ở góc phải phía trên để trải nghiệm!</p>
            </div>
        `;
        stickyBar.style.display = 'none';
        return;
    }

    stickyBar.style.display = 'flex';

    const isGrouped = !!(stagingFamilyGroups && Array.isArray(stagingFamilyGroups.masters));
    const displayList = isGrouped ? stagingFamilyGroups.masters : stagingQuestions;

    if (famBadge) {
        if (isGrouped) {
            famBadge.style.display = 'inline-flex';
            famBadge.innerHTML = `<i class="fa-solid fa-layer-group"></i> Nhóm: ${stagingFamilyGroups.totalMasters} Master • ${stagingFamilyGroups.totalVariants} Biến thể`;
        } else {
            famBadge.style.display = 'none';
        }
    }
    if (groupBtn) {
        if (isGrouped) {
            groupBtn.style.background = '#4F46E5';
            groupBtn.style.color = '#FFFFFF';
            groupBtn.innerHTML = `<i class="fa-solid fa-expand"></i> Tách Nhóm (Hiện ${total} câu)`;
        } else {
            groupBtn.style.background = '#EEF2FF';
            groupBtn.style.color = '#4338CA';
            groupBtn.innerHTML = `<i class="fa-solid fa-object-group"></i> Lọc & Gom Câu Trùng Dạng`;
        }
    }

    commitCount.textContent = isGrouped ? `${stagingFamilyGroups.totalMasters} nhóm / ${total}` : `${total}`;

    const renderRichSafe = (str) => (typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.renderRichHtmlSafe === 'function')
        ? TikZRenderer.renderRichHtmlSafe(str)
        : escapeHtml(str);

    const renderOptionsBlock = (q) => {
        if (q.question_type === 'multiple_choice') {
            return `
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 10px; margin: 12px 0;">
                    ${(q.options || []).map((opt, oIdx) => {
                        const isCorrect = (oIdx === q.correct_option);
                        return `
                            <div class="option-item ${isCorrect ? 'correct' : ''}">
                                <span class="math-render" style="color: #1E293B; font-weight: ${isCorrect ? '700' : '400'};">${renderRichSafe(opt)}</span>
                                ${isCorrect ? '<span style="background: #10B981; color: #FFFFFF; font-size: 0.72rem; padding: 2px 8px; border-radius: 6px; font-weight: 800;"><i class="fa-solid fa-check"></i> ĐÚNG</span>' : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }
        if (q.question_type === 'true_false') {
            return `
                <div style="display: flex; flex-direction: column; gap: 8px; margin: 12px 0;">
                    ${(q.options || []).map((stmt, sIdx) => {
                        const isTrue = (typeof stmt === 'object' && stmt !== null) ? stmt.is_correct : (Array.isArray(q.correct_option) ? q.correct_option[sIdx] == 1 : true);
                        const text = (typeof stmt === 'object' && stmt !== null) ? stmt.text : stmt;
                        return `
                            <div class="option-item ${isTrue ? 'correct' : ''}" style="border-color: ${isTrue ? '#86EFAC' : '#FECDD3'}; background: ${isTrue ? '#F0FDF4' : '#FFF1F2'};">
                                <span class="math-render" style="color: #1E293B;">${renderRichSafe(text)}</span>
                                <span style="background: ${isTrue ? '#10B981' : '#EF4444'}; color: #FFFFFF; font-size: 0.72rem; padding: 3px 10px; border-radius: 6px; font-weight: 800;">
                                    ${isTrue ? '<i class="fa-solid fa-check"></i> ĐÚNG' : '<i class="fa-solid fa-xmark"></i> SAI'}
                                </span>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }
        if (q.question_type === 'short_answer') {
            return `
                <div style="margin: 12px 0; padding: 12px 18px; border-radius: 12px; background: #F0FDF4; border: 1.5px solid #86EFAC; display: flex; align-items: center; gap: 12px;">
                    <span style="font-weight: 700; color: #166534;"><i class="fa-solid fa-key"></i> Đáp án chính xác:</span>
                    <span style="font-size: 1.2rem; font-weight: 800; color: #059669; background: #FFFFFF; padding: 4px 16px; border-radius: 8px; border: 1px solid #A7F3D0;">${escapeHtml(String(q.correct_option || ''))}</span>
                </div>
            `;
        }
        return '';
    };

    container.innerHTML = displayList.map((q, dispIdx) => {
        const origIdx = stagingQuestions.findIndex(item => item === q || (item.id && item.id === q.id));
        const actionIdx = origIdx >= 0 ? origIdx : dispIdx;

        // Tự động làm sạch mã TikZ & Image khỏi text đề bài
        cleanQuestionTikzAndImages(q);

        const audit = q.audit || { status: 'valid', warnings: [], errors: [], completeness_score: 100 };
        const statusClass = `status-${audit.status}`;

        // Badge loại câu
        let typeBadge = '';
        if (q.question_type === 'true_false') {
            typeBadge = `<span class="badge-type badge-tf"><i class="fa-solid fa-square-check"></i> Phần 2: Đúng / Sai</span>`;
        } else if (q.question_type === 'short_answer') {
            typeBadge = `<span class="badge-type badge-sa"><i class="fa-solid fa-pen"></i> Phần 3: Trả lời ngắn</span>`;
        } else {
            typeBadge = `<span class="badge-type badge-mc"><i class="fa-solid fa-list-ol"></i> Phần 1: Trắc nghiệm</span>`;
        }

        // Badge mức độ
        const diff = q.difficulty || 'NB';
        const diffBadge = `<span class="diff-tag diff-${diff.toLowerCase()}">${diff}</span>`;

        // Render Đề bài + Hình vẽ (hỗ trợ vị trí [[HINH]] linh hoạt giữa/cuối đoạn)
        const diagramOpts = {
            tikzCode: q.tikz_code,
            svgCode: q.svg_code,
            fallbackUrl: q.fallback_image_url,
            preferredView: q.preferred_diagram_view || 'tikz',
            caption: 'Hình vẽ minh họa',
            questionIndex: actionIdx
        };
        const questionWithDiagramHtml = (typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.renderQuestionWithDiagram === 'function')
            ? TikZRenderer.renderQuestionWithDiagram(q.question_text || '', (seg) => renderRichSafe(seg), diagramOpts)
            : `<div class="math-render" style="font-size: 1rem; line-height: 1.7; color: var(--text-dark); margin-bottom: 12px;">${renderRichSafe(q.question_text)}</div>${typeof TikZRenderer !== 'undefined' ? TikZRenderer.render(diagramOpts) : ''}`;

        const optionsHtml = renderOptionsBlock(q);

        // Hướng dẫn giải (HDG)
        const expHtml = q.explanation ? `
            <div style="background: #F0FDF4; border: 1.5px dashed #86EFAC; border-radius: 12px; padding: 14px 18px; margin-top: 14px;">
                <div style="font-weight: 700; color: #166534; font-size: 0.9rem; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
                    <i class="fa-solid fa-lightbulb" style="color: #F59E0B;"></i> Hướng dẫn giải chi tiết:
                </div>
                <div class="math-render" style="color: #1F2937; line-height: 1.6; font-size: 0.92rem;">${renderRichSafe(q.explanation)}</div>
            </div>
        ` : '';

        // Cảnh báo Audit
        const warningsHtml = (audit.warnings && audit.warnings.length > 0) ? `
            <div style="margin-top: 12px; padding: 10px 14px; background: #FEF3C7; border: 1px solid #FDE68A; border-radius: 10px; font-size: 0.82rem; color: #92400E; display: flex; align-items: center; gap: 8px;">
                <i class="fa-solid fa-triangle-exclamation" style="font-size: 1rem;"></i>
                <div>${audit.warnings.join(' • ')}</div>
            </div>
        ` : '';

        // Danh sách Biến thể trong nhóm (chỉ hiện khi bật chế độ Lọc & Gom)
        const groupedVariants = (isGrouped && Array.isArray(q.grouped_variants)) ? q.grouped_variants : [];
        const safeAttr = (s) => escapeHtml(s || '').replace(/"/g, '&quot;');
        const famTitleVal = q.family_title || q.family_label || '';
        const famDescVal = q.family_description || '';
        const famEditBoxHtml = isGrouped ? `
            <div style="background: #F5F3FF; border: 1.5px solid #DDD6FE; border-radius: 10px; padding: 10px 12px; margin-bottom: 12px;">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px; flex-wrap: wrap;">
                    <span style="font-size: 0.78rem; font-weight: 800; color: #4338CA;"><i class="fa-solid fa-layer-group"></i> Tên đặc trưng &amp; Mô tả ngắn Family (chỉnh sửa trước khi nạp):</span>
                    <button type="button" id="btnAiStagingFamily_${dispIdx}" onclick="aiSuggestStagingFamilyMeta(${dispIdx})" style="padding: 3px 9px; font-size: 0.74rem; font-weight: 700; border-radius: 6px; border: 1px solid #C4B5FD; background: #FFFFFF; color: #6D28D9; cursor: pointer;">
                        <i class="fa-solid fa-wand-magic-sparkles"></i> AI gợi ý
                    </button>
                </div>
                <input type="text" id="stagingFamTitle_${dispIdx}" value="${safeAttr(famTitleVal)}" oninput="updateStagingFamilyMeta(${dispIdx}, 'title', this.value)" placeholder="Tên đặc trưng ngắn (VD: BBT bậc 3 nhánh lên (+ 0 − 0 +))" style="width: 100%; padding: 6px 10px; font-size: 0.84rem; font-weight: 700; border: 1px solid #C7D2FE; border-radius: 7px; background: #FFFFFF; color: #1E293B; margin-bottom: 6px; box-sizing: border-box;">
                <input type="text" id="stagingFamDesc_${dispIdx}" value="${safeAttr(famDescVal)}" oninput="updateStagingFamilyMeta(${dispIdx}, 'description', this.value)" placeholder="Mô tả 1 dòng: trọng tâm kiến thức, biến thể hay gặp &amp; bẫy cần tránh..." style="width: 100%; padding: 6px 10px; font-size: 0.8rem; border: 1px solid #C7D2FE; border-radius: 7px; background: #FFFFFF; color: #475569; box-sizing: border-box;">
            </div>
        ` : '';
        const variantsDrawerHtml = isGrouped ? `
            <details style="margin-top: 14px; border: 1.5px solid #C7D2FE; border-radius: 12px; background: #F8FAFC; padding: 10px 14px;">
                <summary style="cursor: pointer; font-weight: 800; color: #4338CA; font-size: 0.88rem; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                    <span><i class="fa-solid fa-layer-group"></i> Xem ${groupedVariants.length} câu biến thể cùng dạng (${escapeHtml(famTitleVal || 'Cùng dạng')})</span>
                </summary>
                <div style="margin-top: 10px; display: flex; flex-direction: column; gap: 10px;">
                    ${groupedVariants.length === 0 ? '<div style="font-size:0.84rem; color:#64748B;">Nhóm này chỉ có duy nhất câu Master (chưa có biến thể trùng dạng).</div>' : groupedVariants.map((vq, vIdx) => {
                        const vDiagramOpts = { tikzCode: vq.tikz_code, svgCode: vq.svg_code, fallbackUrl: vq.fallback_image_url, preferredView: vq.preferred_diagram_view || 'tikz' };
                        const vBodyHtml = (typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.renderQuestionWithDiagram === 'function')
                            ? TikZRenderer.renderQuestionWithDiagram(vq.question_text || '', (seg) => renderRichSafe(seg), vDiagramOpts)
                            : `<div style="margin-bottom:8px;">${renderRichSafe(vq.question_text || '')}</div>${(typeof TikZRenderer !== 'undefined' && (vq.tikz_code || vq.svg_code || vq.fallback_image_url)) ? TikZRenderer.render(vDiagramOpts) : ''}`;
                        return `
                            <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 14px;">
                                <div style="font-weight: 800; font-size: 0.85rem; color: #059669; margin-bottom: 6px;">
                                    <i class="fa-solid fa-bezier-curve"></i> Biến thể #${vIdx + 1} ${vq.source_metadata?.sourceQuestionNumber ? `(Câu ${vq.source_metadata.sourceQuestionNumber} file gốc)` : ''}
                                </div>
                                <div class="math-render" style="font-size: 0.92rem; line-height: 1.6; color: #1E293B; margin-bottom: 8px;">${vBodyHtml}</div>
                                ${renderOptionsBlock(vq)}
                            </div>
                        `;
                    }).join('')}
                </div>
            </details>
        ` : '';

        // Tự động nhận diện dạng toán chuẩn sư phạm
        const detectedTopic = (typeof MathTopicService !== 'undefined') ? MathTopicService.autoDetectTopic(q.question_text) : null;
        const stHints = (typeof PedagogicalHints !== 'undefined' && typeof PedagogicalHints.normalizeHints === 'function')
            ? PedagogicalHints.normalizeHints(q)
            : (Array.isArray(q.pedagogical_hints) ? q.pedagogical_hints : []);
        const stHintsHtml = (stHints.length > 0 && typeof PedagogicalHints !== 'undefined') ? `
            <div style="background: #FFFBEB; border: 1.5px solid #FDE68A; border-radius: 12px; padding: 12px 16px; margin-top: 12px;">
                <div style="font-weight: 800; color: #B45309; font-size: 0.86rem; margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
                    <i class="fa-solid fa-compass" style="color: #D97706;"></i> Phương pháp giải / Gợi ý sư phạm (${stHints.length} nấc):
                </div>
                ${PedagogicalHints.renderHintsHtml(stHints, { compact: true })}
            </div>
        ` : '';

        return `
            <div class="q-card ${statusClass}" id="q_card_${dispIdx}">
                <!-- Header thẻ -->
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #F1F5F9; padding-bottom: 12px; margin-bottom: 14px; flex-wrap: wrap; gap: 8px;">
                    <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                        <span style="font-weight: 800; font-size: 1.1rem; color: var(--text-dark);">${isGrouped ? `Nhóm ${dispIdx + 1} (Master)` : `Câu ${dispIdx + 1}`}</span>
                        ${typeBadge}
                        ${diffBadge}
                        ${stHints.length > 0 ? `<span style="font-size: 0.75rem; background: #FFFBEB; color: #B45309; border: 1px solid #FDE68A; padding: 2px 8px; border-radius: 6px; font-weight: 700;"><i class="fa-solid fa-compass"></i> Gợi ý (${stHints.length} nấc)</span>` : ''}
                        ${isGrouped ? `
                            <span style="font-size: 0.76rem; background: #4F46E5; color: #FFFFFF; padding: 2px 10px; border-radius: 6px; font-weight: 800;">
                                <i class="fa-solid fa-crown"></i> Master • +${groupedVariants.length} biến thể
                            </span>
                        ` : ''}
                        ${detectedTopic ? `
                            <span style="font-size: 0.76rem; background: #EEF2FF; color: #4338CA; border: 1px solid #C7D2FE; padding: 2px 8px; border-radius: 6px; font-weight: 700;" title="${escapeHtml(detectedTopic.name)}">
                                <i class="fa-solid fa-shapes"></i> Dạng ${detectedTopic.code}
                            </span>
                        ` : ''}
                        ${q.skill_tag ? `<span style="font-size: 0.75rem; background: #F1F5F9; color: #475569; padding: 2px 8px; border-radius: 6px;"><i class="fa-solid fa-tag"></i> ${escapeHtml(q.skill_tag)}</span>` : ''}
                    </div>

                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="font-size: 0.78rem; font-weight: 700; color: #64748B;">Độ hoàn thiện: 
                            <strong style="color: ${audit.completeness_score >= 80 ? '#10B981' : '#F59E0B'};">${audit.completeness_score}%</strong>
                        </span>
                        <button type="button" onclick="openEditModal(${actionIdx})" class="btn" style="padding: 6px 12px; font-size: 0.82rem; border-radius: 8px; border: 1px solid #CBD5E1; background: #FFFFFF; color: var(--text-dark); cursor: pointer; font-weight: 600;">
                            <i class="fa-solid fa-pen"></i> Sửa nhanh
                        </button>
                        <button type="button" onclick="deleteStagingQuestion(${actionIdx})" class="btn" style="padding: 6px 10px; font-size: 0.82rem; border-radius: 8px; border: 1px solid #FECDD3; background: #FFF1F2; color: #EF4444; cursor: pointer;">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </div>

                <!-- Mô tả 2 tầng của Family (chỉ hiện khi đang gom nhóm) -->
                ${famEditBoxHtml}

                <!-- Đề bài + Hình vẽ ([[HINH]] linh hoạt) -->
                <div class="math-render" style="font-size: 1rem; line-height: 1.7; color: var(--text-dark); margin-bottom: 12px;">
                    ${questionWithDiagramHtml}
                </div>

                <!-- Phương án -->
                ${optionsHtml}

                <!-- Phương pháp giải / Gợi ý sư phạm -->
                ${stHintsHtml}

                <!-- Lời giải -->
                ${expHtml}

                <!-- Danh sách Biến thể trong nhóm -->
                ${variantsDrawerHtml}

                <!-- Cảnh báo nếu có -->
                ${warningsHtml}
            </div>
        `;
    }).join('');

    // Tự động render KaTeX cho toàn bộ các phần tử vừa tạo
    if (window.renderMathInElement) {
        renderMathInElement(container, {
            delimiters: [
                { left: "$$", right: "$$", display: true },
                { left: "$", right: "$", display: false },
                { left: "\\(", right: "\\)", display: false }
            ],
            throwOnError: false
        });
    }
}

/**
 * Xóa một câu hỏi khỏi Staging
 */
function deleteStagingQuestion(index) {
    if (confirm(`Bạn có chắc muốn xóa Câu ${index + 1} khỏi danh sách chờ nạp?`)) {
        stagingQuestions.splice(index, 1);
        if (stagingFamilyGroups && typeof IngestionPipeline !== 'undefined' && typeof IngestionPipeline.groupSimilarQuestions === 'function') {
            stagingFamilyGroups = stagingQuestions.length > 0 ? IngestionPipeline.groupSimilarQuestions(stagingQuestions) : null;
        }
        renderStagingView();
    }
}

/**
 * Xóa toàn bộ Staging
 */
function clearStaging() {
    if (confirm("Bạn có chắc muốn xóa toàn bộ câu hỏi trong vùng đệm?")) {
        stagingQuestions = [];
        stagingFamilyGroups = null;
        renderStagingView();
    }
}

/**
 * Mở modal chỉnh sửa câu hỏi dùng chung (QuestionEditorModal)
 */
function openEditModal(index) {
    currentEditingQuestionIndex = index;
    const q = stagingQuestions[index];
    if (!q || typeof QuestionEditorModal === 'undefined') return;

    QuestionEditorModal.open(q, {
        title: 'Chỉnh Sửa Câu Hỏi (Chuẩn GDPT 2025)',
        subtitle: 'Chỉnh sửa đề bài, đáp án và hình vẽ SVG / Bảng biến thiên trực quan trước khi nạp vào ngân hàng',
        onCropImage: () => openImageCropperModal(index),
        onAiToTikz: (btn, _draft, opts) => convertQuestionImageToTikz(index, btn, opts && opts.forceMode ? opts.forceMode : 'auto'),
        onSave: (updatedQ) => {
            stagingQuestions[index] = IngestionPipeline.auditQuestions([{
                ...stagingQuestions[index],
                ...updatedQ
            }])[0];
            currentEditingQuestionIndex = -1;
            renderStagingView();
        }
    });
}

/* ==========================================================================
   5. LIVE TIKZ STUDIO (ADAPTER CHO SHARED TikZStudioModal)
   ========================================================================== */
function openTikzStudioModal(index) {
    if (index === undefined || index === null || index < 0) {
        index = currentEditingQuestionIndex >= 0 ? currentEditingQuestionIndex : 0;
    }
    if (index < 0 || index >= stagingQuestions.length || typeof TikZStudioModal === 'undefined') {
        alert('Chưa chọn câu hỏi cần chỉnh sửa hình.');
        return;
    }

    const q = stagingQuestions[index];
    TikZStudioModal.open(q, {
        onApply: (result) => {
            q.tikz_code = result.tikz_code || '';
            q.svg_code = null;
            q.preferred_diagram_view = 'tikz';
            if (result.graph_spec) q.graph_spec = result.graph_spec;
            else delete q.graph_spec;
            stagingQuestions[index] = IngestionPipeline.auditQuestions([q])[0];
            if (currentEditingQuestionIndex === index && typeof QuestionEditorModal !== 'undefined') {
                QuestionEditorModal.syncExternalDiagramPatch({
                    tikz_code: q.tikz_code,
                    svg_code: '',
                    graph_spec: q.graph_spec,
                    preferred_diagram_view: 'tikz'
                });
            }
            renderStagingView();
        }
    });
}

/* ==========================================================================
   5B. TRÌNH CROP ẢNH TRỰC TIẾP & AI CHUYỂN ẢNH CROP SANG MÃ TIKZ / SVG
   ========================================================================== */

let currentCroppingIndex = -1;

/**
 * Mở Modal Crop Ảnh Trực Tiếp (Không dùng AI) cho câu hỏi
 */
function openImageCropperModal(index) {
    if (index === undefined || index === null || index < 0) {
        index = currentEditingQuestionIndex >= 0 ? currentEditingQuestionIndex : 0;
    }
    if (index < 0 || index >= stagingQuestions.length) {
        alert("Chưa chọn câu hỏi cần crop ảnh.");
        return;
    }

    const q = stagingQuestions[index];
    const sourceUrl = q.original_image_url || q.fallback_image_url;
    if (!sourceUrl) {
        alert("Câu hỏi này chưa có ảnh gốc để cắt. Thầy cô hãy tải ảnh đề thi lên trước nhé.");
        return;
    }

    currentCroppingIndex = index;
    const modal = document.getElementById('imageCropModal');
    if (modal) modal.classList.add('active');

    setTimeout(() => {
        if (window.directCropper) {
            window.directCropper.loadImage(sourceUrl);
        }
    }, 50);
}

function closeImageCropperModal() {
    const modal = document.getElementById('imageCropModal');
    if (modal) modal.classList.remove('active');
}

function applyDirectCrop() {
    if (!window.directCropper || currentCroppingIndex < 0 || !stagingQuestions[currentCroppingIndex]) return;

    const croppedDataUrl = window.directCropper.getCroppedDataUrl();
    if (!croppedDataUrl) {
        alert("Chưa chọn vùng ảnh để cắt.");
        return;
    }

    const q = stagingQuestions[currentCroppingIndex];
    if (!q.original_image_url && q.fallback_image_url) {
        q.original_image_url = q.fallback_image_url;
    }
    q.fallback_image_url = croppedDataUrl;
    q.preferred_diagram_view = 'image';

    // Cập nhật Edit Modal nếu đang mở
    if (currentEditingQuestionIndex === currentCroppingIndex && typeof QuestionEditorModal !== 'undefined') {
        QuestionEditorModal.syncExternalDiagramPatch({
            fallback_image_url: croppedDataUrl,
            original_image_url: q.original_image_url,
            preferred_diagram_view: 'image'
        });
    }

    closeImageCropperModal();
    renderStagingView();
    showSmartAlert('success', 'Crop ảnh thành công', 'Đã lưu ảnh hình vẽ vừa cắt gọn vào câu hỏi!');
}

async function applyDirectCropAndConvertTikz() {
    const idx = currentCroppingIndex;
    applyDirectCrop();
    if (idx >= 0) {
        const cardBtn = document.querySelector(`.math-diagram-container[data-qidx="${idx}"] button[onclick*="'auto'"]`);
        await convertQuestionImageToTikz(idx, cardBtn, 'auto');
    }
}

async function applyDirectCropAndConvertSvg() {
    const idx = currentCroppingIndex;
    applyDirectCrop();
    if (idx >= 0) {
        const cardBtn = document.querySelector(`.math-diagram-container[data-qidx="${idx}"] button[onclick*="'svg'"]`);
        await convertQuestionImageToTikz(idx, cardBtn, 'svg');
    }
}

function toggleCommitTargetDrawer(forceState) {
    const drawer = document.getElementById('commitTargetDrawer');
    const chevron = document.getElementById('commitDrawerChevron');
    if (!drawer) return;
    const nextOpen = (typeof forceState === 'boolean') ? forceState : (drawer.style.display === 'none' || !drawer.style.display);
    drawer.style.display = nextOpen ? 'block' : 'none';
    if (chevron) {
        chevron.className = nextOpen ? 'fa-solid fa-chevron-down' : 'fa-solid fa-chevron-up';
    }
}

function updateCommitTargetSummary() {
    const summaryEl = document.getElementById('commitTargetSummary');
    if (!summaryEl) return;
    const topicEl = document.getElementById('targetTopic');
    const cdEl = document.getElementById('targetChuyenDe');
    const lessonEl = document.getElementById('targetLesson');
    const chapEl = document.getElementById('targetChapter');

    const pickText = (el) => {
        if (!el || !el.value) return '';
        const opt = el.options[el.selectedIndex];
        return opt ? opt.textContent.replace(/^--\s*|\s*--$/g, '').trim() : '';
    };

    const chosen = pickText(topicEl) || pickText(cdEl) || pickText(lessonEl) || pickText(chapEl) || 'Tự động AI';
    summaryEl.textContent = chosen;
}

document.addEventListener('click', (e) => {
    const bar = document.getElementById('commitStickyBar');
    const drawer = document.getElementById('commitTargetDrawer');
    if (bar && drawer && drawer.style.display === 'block' && !bar.contains(e.target)) {
        toggleCommitTargetDrawer(false);
    }
});

/**
 * Gửi ảnh đã Crop sạch sẽ lên Gemini AI để chuyển đổi sang mã TikZ / SVG
 */
async function convertQuestionImageToTikz(index, triggerBtn = null, forceMode = 'auto') {
    if (index === undefined || index === null || index < 0) {
        index = currentEditingQuestionIndex >= 0 ? currentEditingQuestionIndex : 0;
    }
    if (index < 0 || index >= stagingQuestions.length) {
        alert("Chưa chọn câu hỏi cần chuyển đổi.");
        return;
    }

    const q = stagingQuestions[index];
    const targetImg = q.fallback_image_url || q.original_image_url;
    if (!targetImg) {
        alert("Câu hỏi này chưa có ảnh hình vẽ để AI chuyển sang TikZ.");
        return;
    }

    const origHtml = triggerBtn ? triggerBtn.innerHTML : '';
    if (triggerBtn) {
        triggerBtn.disabled = true;
        triggerBtn.innerHTML = forceMode === 'svg'
            ? `<i class="fa-solid fa-spinner fa-spin"></i> Đang vẽ Vector SVG...`
            : `<i class="fa-solid fa-spinner fa-spin"></i> Đang chuyển TikZ...`;
    }

    try {
        const res = await IngestionPipeline.convertDiagramImageToTikz(targetImg, q.question_text || '', {
            forceMode,
            highAccuracy: forceMode === 'svg',
            onStatus: (msg) => {
                if (triggerBtn && msg) {
                    triggerBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${escapeHtml(msg)}`;
                }
            }
        });
        if (!res.tikz_code && !res.svg_code) {
            throw new Error("AI chưa sinh được mã TikZ hoặc SVG cho hình này.");
        }

        if (res.tikz_code) {
            q.tikz_code = res.tikz_code;
            q.svg_code = null; // Để TikZRenderer biên dịch trực tiếp từ tikz_code, sửa code TikZ luôn ăn ngay
        } else if (res.svg_code) {
            q.tikz_code = null;
            q.svg_code = res.svg_code;
        }
        if (res.graph_spec) q.graph_spec = res.graph_spec;
        else delete q.graph_spec;

        q.preferred_diagram_view = 'tikz';

        // Cập nhật Edit Modal nếu đang mở
        if (currentEditingQuestionIndex === index && typeof QuestionEditorModal !== 'undefined') {
            QuestionEditorModal.syncExternalDiagramPatch({
                tikz_code: q.tikz_code || '',
                svg_code: q.svg_code || '',
                graph_spec: q.graph_spec,
                preferred_diagram_view: 'tikz'
            });
        }

        renderStagingView();
        showSmartAlert('success', 'Đã chuyển sang TikZ / SVG', 'AI đã số hóa ảnh cắt thành đồ thị/bảng vector siêu nét! Thầy có thể bấm chuyển đổi qua lại với Ảnh đã Crop bất kỳ lúc nào.');
    } catch (err) {
        console.warn("Lỗi chuyển ảnh sang TikZ:", err);
        showSmartAlert('error', 'Không thể chuyển sang TikZ', err.message || 'Vui lòng kiểm tra lại kết nối hoặc Gemini API Key.');
        alert("Lỗi khi chuyển ảnh sang TikZ: " + (err.message || err));
    } finally {
        if (triggerBtn) {
            triggerBtn.disabled = false;
            triggerBtn.innerHTML = origHtml;
        }
    }
}

function setQuestionPreferredView(index, view) {
    if (index >= 0 && stagingQuestions[index]) {
        stagingQuestions[index].preferred_diagram_view = view;
    }
}

/**
 * Nạp toàn bộ câu hỏi trong Staging vào Ngân hàng câu hỏi (hỗ trợ cả chế độ Nhóm Master + Biến thể và Offline LocalStorage)
 */
async function commitStagingToQuestionBank() {
    if (stagingQuestions.length === 0) {
        alert("Vùng đệm hiện không có câu hỏi nào để nạp.");
        return;
    }

    const courseId = document.getElementById('targetCourse').value;
    const chapterId = document.getElementById('targetChapter').value;
    const lessonId = document.getElementById('targetLesson').value;
    const targetTopicId = document.getElementById('targetTopic')?.value;
    const targetChuyenDeId = document.getElementById('targetChuyenDe')?.value;

    const isGroupedMode = !!(stagingFamilyGroups && Array.isArray(stagingFamilyGroups.masters) && stagingFamilyGroups.masters.length > 0);
    const sourceList = isGroupedMode
        ? stagingFamilyGroups.masters.filter(q => q.audit?.status !== 'error')
        : stagingQuestions.filter(q => q.audit?.status !== 'error');

    if (sourceList.length === 0) {
        alert("Không có câu hỏi nào đủ điều kiện hợp lệ để nạp.");
        return;
    }

    const confirmMsg = isGroupedMode
        ? `Bạn có chắc muốn nạp ${sourceList.length} câu Master (kèm ${stagingFamilyGroups.totalVariants} biến thể cùng dạng) vào Ngân hàng câu hỏi?`
        : `Bạn có chắc muốn nạp ${sourceList.length} câu hỏi này vào Ngân hàng câu hỏi?`;
    if (!confirm(confirmMsg)) {
        return;
    }

    const bankMaterials = (typeof QuestionBankSeed !== 'undefined' && typeof QuestionBankSeed.getBankMaterials === 'function')
        ? QuestionBankSeed.getBankMaterials()
        : [];

    const buildQuestionRow = (q, { isMaster, familyId, variantCount }) => {
        const autoTopic = (typeof MathTopicService !== 'undefined') ? MathTopicService.autoDetectTopic(q.question_text) : null;
        const topicId = targetTopicId ? parseInt(targetTopicId, 10) : (q.topic_id || (autoTopic ? autoTopic.id : null));
        const cdId = targetChuyenDeId ? parseInt(targetChuyenDeId, 10) : (q.chuyen_de_id || (autoTopic ? autoTopic.chuyen_de_id : null));
        const skillTag = autoTopic ? `Dạng ${autoTopic.code}` : (q.skill_tag || 'Tổng hợp');
        const qType = q.question_type || 'multiple_choice';

        const matchedMat = bankMaterials.find(m =>
            (topicId && String(m.topic_id) === String(topicId)) ||
            (autoTopic && m.topic_code === autoTopic.code)
        );
        const materialId = q.material_id || (matchedMat ? matchedMat.id : null);

        let dbCorrectInt = 0;
        let dbOptions = q.options || [];
        const meta = { ...(q.source_metadata || {}) };

        if (qType === 'multiple_choice') {
            dbCorrectInt = (typeof q.correct_option === 'number' && !isNaN(q.correct_option))
                ? q.correct_option
                : (parseInt(q.correct_option, 10) || 0);
        } else if (qType === 'true_false') {
            dbOptions = (dbOptions || []).map((stmt, idx) => {
                if (typeof stmt === 'object' && stmt !== null) return stmt;
                const flag = Array.isArray(q.correct_option) ? (q.correct_option[idx] == 1) : true;
                return { text: String(stmt), is_correct: flag };
            });
            dbCorrectInt = 0;
        } else if (qType === 'short_answer') {
            const ansText = String(q.correct_option ?? '').trim();
            meta.short_answer = ansText;
            if (!Array.isArray(dbOptions) || dbOptions.length === 0) {
                dbOptions = ansText ? [ansText] : [];
            }
            dbCorrectInt = 0;
        }

        if (q.family_title) meta.family_title = q.family_title;
        if (q.family_description) meta.family_description = q.family_description;
        const normalizedHints = (typeof PedagogicalHints !== 'undefined' && typeof PedagogicalHints.normalizeHints === 'function')
            ? PedagogicalHints.normalizeHints(q)
            : (Array.isArray(q.pedagogical_hints) ? q.pedagogical_hints : []);
        meta.pedagogical_hints = normalizedHints;

        const row = {
            course_id: courseId ? parseInt(courseId, 10) : (q.course_id || null),
            chapter_id: chapterId ? parseInt(chapterId, 10) : (q.chapter_id || null),
            lesson_id: lessonId ? parseInt(lessonId, 10) : (matchedMat ? matchedMat.lesson_id : (q.lesson_id || null)),
            topic_id: topicId,
            topic_code: autoTopic ? autoTopic.code : (q.topic_code || null),
            material_id: materialId,
            question_type: qType,
            difficulty: q.difficulty || (autoTopic ? autoTopic.level : 'NB'),
            question_text: q.question_text,
            options: dbOptions,
            correct_option: dbCorrectInt,
            explanation: q.explanation || '',
            pedagogical_hints: normalizedHints,
            tikz_code: q.tikz_code || q.svg_code || null,
            svg_code: q.svg_code || null,
            fallback_image_url: q.fallback_image_url || null,
            preferred_diagram_view: q.preferred_diagram_view || ((q.tikz_code || q.svg_code) ? 'tikz' : 'image'),
            source_type: q.source_type || 'manual',
            source_metadata: meta,
            skill_tag: skillTag,
            is_staging: false,
            is_master: isMaster,
            family_id: familyId || null,
            family_key: q.family_key || null,
            family_title: q.family_title || q.family_label || null,
            family_description: q.family_description || null,
            family_label: q.family_title || q.family_label || null,
            variant_count: variantCount || 0
        };
        if (cdId !== null && !isNaN(cdId)) row.chuyen_de_id = cdId;
        return { row, origCorrectOption: q.correct_option };
    };

    const masterPayloads = sourceList.map((q, idx) => {
        const vars = (isGroupedMode && Array.isArray(q.grouped_variants)) ? q.grouped_variants : [];
        const localMasterId = q.id || (Date.now() + idx * 100);
        const built = buildQuestionRow(q, { isMaster: true, familyId: localMasterId, variantCount: vars.length });
        return {
            origQ: q,
            localId: localMasterId,
            supabaseRow: built.row,
            variants: vars
        };
    });

    try {
        let savedCount = 0;
        let supabaseErrorMsg = '';
        if (typeof supabaseClient !== 'undefined' && supabaseClient) {
            try {
                const dbRows = masterPayloads.map(({ supabaseRow }) => {
                    const { topic_code, material_id, preferred_diagram_view, svg_code, family_id, family_key, family_label, family_title, family_description, ...rest } = supabaseRow;
                    return rest;
                });
                let { data, error } = await supabaseClient.from('questions').insert(dbRows).select('id');
                if (error) {
                    console.warn("Lỗi ghi Supabase lần 1, thử rút gọn cột tùy chọn:", error);
                    const minimalPayload = dbRows.map(({ chuyen_de_id, pedagogical_hints, ...rest }) => ({ ...rest, topic_id: null }));
                    const retryRes = await supabaseClient.from('questions').insert(minimalPayload).select('id');
                    data = retryRes.data;
                    error = retryRes.error;
                }
                if (!error && data) {
                    savedCount = data.length;
                    data.forEach((inserted, i) => {
                        if (inserted && inserted.id && masterPayloads[i]) {
                            masterPayloads[i].dbId = inserted.id;
                        }
                    });
                    // Nạp các biến thể lên Supabase gắn vào family_id của Master nếu có
                    const allVariantDbRows = [];
                    masterPayloads.forEach(mp => {
                        const targetFamId = mp.dbId || mp.localId;
                        mp.variants.forEach(vq => {
                            const vb = buildQuestionRow(vq, { isMaster: false, familyId: targetFamId, variantCount: 0 }).row;
                            const { topic_code, material_id, preferred_diagram_view, svg_code, family_key, family_label, family_title, family_description, ...cleanVar } = vb;
                            allVariantDbRows.push(cleanVar);
                        });
                    });
                    if (allVariantDbRows.length > 0) {
                        const varRes = await supabaseClient.from('questions').insert(allVariantDbRows);
                        if (varRes && varRes.error) {
                            const minimalVars = allVariantDbRows.map(({ chuyen_de_id, pedagogical_hints, ...rest }) => rest);
                            await supabaseClient.from('questions').insert(minimalVars);
                        }
                    }
                } else if (error) {
                    supabaseErrorMsg = error.message || JSON.stringify(error);
                    console.warn("Lỗi ghi Supabase sau retry:", error);
                }
            } catch (sbErr) {
                supabaseErrorMsg = sbErr.message || String(sbErr);
                console.warn("Exception khi gọi Supabase:", sbErr);
            }
        }

        // Luôn lưu Master vào db_questions, toansmart_mq_<materialId>, toan_smart_custom_questions
        // và lưu Biến thể + Meta 2 tầng vào toansmart_question_families & toansmart_family_meta
        try {
            const dbQuestions = JSON.parse(localStorage.getItem('db_questions') || '[]');
            const localCustom = JSON.parse(localStorage.getItem('toan_smart_custom_questions') || '[]');
            const familiesMap = JSON.parse(localStorage.getItem('toansmart_question_families') || '{}');
            const familyMetaMap = JSON.parse(localStorage.getItem('toansmart_family_meta') || '{}');

            masterPayloads.forEach((mp, idx) => {
                const finalMasterId = mp.dbId || mp.localId;
                const savedMaster = {
                    ...mp.supabaseRow,
                    correct_option: mp.origQ.correct_option,
                    id: finalMasterId,
                    family_id: finalMasterId,
                    is_master: true,
                    variant_count: mp.variants.length
                };

                if (savedMaster.family_title) {
                    familyMetaMap[String(finalMasterId)] = {
                        title: savedMaster.family_title,
                        description: savedMaster.family_description || '',
                        source: mp.origQ._familyMetaSource || 'rule',
                        updatedAt: new Date().toISOString()
                    };
                }

                const dbIdx = dbQuestions.findIndex(item => String(item.id) === String(finalMasterId));
                if (dbIdx !== -1) dbQuestions[dbIdx] = savedMaster;
                else dbQuestions.push(savedMaster);

                localCustom.push(savedMaster);

                if (savedMaster.material_id) {
                    const mqKey = 'toansmart_mq_' + savedMaster.material_id;
                    const mqList = JSON.parse(localStorage.getItem(mqKey) || '[]');
                    const mqIdx = mqList.findIndex(item => String(item.id) === String(finalMasterId));
                    if (mqIdx !== -1) mqList[mqIdx] = savedMaster;
                    else mqList.push(savedMaster);
                    localStorage.setItem(mqKey, JSON.stringify(mqList));
                }

                if (mp.variants.length > 0) {
                    const mKey = String(finalMasterId);
                    const formattedVars = mp.variants.map((vq, vIdx) => ({
                        ...buildQuestionRow(vq, { isMaster: false, familyId: finalMasterId, variantCount: 0 }).row,
                        correct_option: vq.correct_option,
                        id: vq.id || (Number(finalMasterId) ? Number(finalMasterId) * 100 + vIdx + 1 : `var_${finalMasterId}_${idx}_${vIdx + 1}`),
                        family_id: finalMasterId,
                        is_master: false
                    }));
                    familiesMap[mKey] = formattedVars;
                }
            });

            localStorage.setItem('db_questions', JSON.stringify(dbQuestions));
            localStorage.setItem('toan_smart_custom_questions', JSON.stringify(localCustom));
            localStorage.setItem('toansmart_question_families', JSON.stringify(familiesMap));
            localStorage.setItem('toansmart_family_meta', JSON.stringify(familyMetaMap));
            if (typeof QuestionFamilyEngine !== 'undefined' && typeof QuestionFamilyEngine.loadLocalCache === 'function') {
                QuestionFamilyEngine.loadLocalCache();
            }
        } catch (e) {
            console.warn("Không thể lưu localStorage:", e);
        }

        const totalVariantsSaved = isGroupedMode ? stagingFamilyGroups.totalVariants : 0;
        const summaryLabel = isGroupedMode
            ? `${masterPayloads.length} câu Master + ${totalVariantsSaved} biến thể cùng dạng`
            : `${masterPayloads.length} câu hỏi`;

        if (savedCount > 0) {
            alert(`🎉 Thành công! Đã nạp ${summaryLabel} lên Supabase & Ngân hàng câu hỏi Offline.`);
        } else if (supabaseErrorMsg) {
            alert(`⚠️ Đã lưu ${summaryLabel} vào Ngân hàng câu hỏi trình duyệt (Local), ghi Supabase gặp cảnh báo: ${supabaseErrorMsg}`);
        } else {
            alert(`🎉 Đã nạp ${summaryLabel} vào Ngân hàng câu hỏi.`);
        }

        stagingQuestions = [];
        stagingFamilyGroups = null;
        renderStagingView();
    } catch (err) {
        alert("Lỗi khi nạp vào CSDL: " + (err.message || err));
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// Các hàm quản lý Gemini API Key đã được chuyển sang module dùng chung js/gemini-key-manager.js

// Export các hàm toàn cục cho HTML gọi inline
window.animateAiPipeline = animateAiPipeline;
window.handleUniversalFileSelect = handleUniversalFileSelect;
window.pasteImageFromClipboard = pasteImageFromClipboard;
window.startUniversalFileProcess = startUniversalFileProcess;
window.cancelUniversalFileSelect = cancelUniversalFileSelect;
window.removePendingFile = removePendingFile;
window.handleWordUpload = handleWordUpload;
window.handleImageUpload = handleImageUpload;
window.switchSourceTab = switchSourceTab;
window.handleWebScrape = handleWebScrape;
window.handleRawTextProcess = handleRawTextProcess;
window.loadSampleQuestions = loadSampleQuestions;
window.load2025SampleBatch = loadSampleQuestions;
window.commitStagingToQuestionBank = commitStagingToQuestionBank;
window.commitStagingToBank = commitStagingToQuestionBank;
window.clearStaging = clearStaging;
window.clearStagingBatch = clearStaging;
window.deleteStagingQuestion = deleteStagingQuestion;
window.removeStagingQuestion = deleteStagingQuestion;
window.openEditModal = openEditModal;
window.openEditStagingModal = openEditModal;
window.openTikzStudioModal = openTikzStudioModal;
window.toggleGroupSimilarStaging = toggleGroupSimilarStaging;
window.updateStagingFamilyMeta = function(dispIdx, field, value) {
    if (!stagingFamilyGroups || !Array.isArray(stagingFamilyGroups.masters)) return;
    const m = stagingFamilyGroups.masters[dispIdx];
    if (!m) return;
    if (field === 'title') {
        m.family_title = value;
        m.family_label = value;
    } else if (field === 'description') {
        m.family_description = value;
    }
    m._familyMetaSource = 'manual';
};
window.aiSuggestStagingFamilyMeta = async function(dispIdx) {
    if (!stagingFamilyGroups || !Array.isArray(stagingFamilyGroups.masters)) return;
    const m = stagingFamilyGroups.masters[dispIdx];
    if (!m || typeof QuestionFamilyEngine === 'undefined' || typeof QuestionFamilyEngine.suggestFamilyMetaWithAI !== 'function') return;
    const btn = document.getElementById(`btnAiStagingFamily_${dispIdx}`);
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Đang gợi ý...';
    }
    try {
        const res = await QuestionFamilyEngine.suggestFamilyMetaWithAI(m);
        m.family_title = res.title || m.family_title || '';
        m.family_description = res.description || m.family_description || '';
        m.family_label = m.family_title;
        m._familyMetaSource = res.source || 'rule';
        const titleEl = document.getElementById(`stagingFamTitle_${dispIdx}`);
        const descEl = document.getElementById(`stagingFamDesc_${dispIdx}`);
        if (titleEl) titleEl.value = m.family_title;
        if (descEl) descEl.value = m.family_description;
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origHtml;
        }
    }
};
window.openImageCropperModal = openImageCropperModal;
window.closeImageCropperModal = closeImageCropperModal;
window.applyDirectCrop = applyDirectCrop;
window.applyDirectCropAndConvertTikz = applyDirectCropAndConvertTikz;
window.applyDirectCropAndConvertSvg = applyDirectCropAndConvertSvg;
window.convertQuestionImageToTikz = convertQuestionImageToTikz;
window.setQuestionPreferredView = setQuestionPreferredView;
window.onTargetCourseChange = onTargetCourseChange;
window.onTargetChapterChange = onTargetChapterChange;
window.onTargetChuyenDeChange = onTargetChuyenDeChange;

window.bulkGenerateHintsForStaging = async function() {
    if (typeof PedagogicalHints === 'undefined' || typeof PedagogicalHints.generateHintsWithAI !== 'function') {
        alert('Module PedagogicalHints chưa sẵn sàng.');
        return;
    }
    if (!Array.isArray(stagingQuestions) || stagingQuestions.length === 0) {
        alert('Vùng đệm Staging hiện đang trống.');
        return;
    }

    const targetIndices = [];
    stagingQuestions.forEach((q, idx) => {
        if (PedagogicalHints.normalizeHints(q).length === 0) {
            targetIndices.push(idx);
        }
    });

    if (targetIndices.length === 0) {
        alert('Tất cả câu hỏi trong Vùng đệm đã có Phương pháp giải / Gợi ý!');
        return;
    }

    if (typeof GeminiKeyManager !== 'undefined' && typeof GeminiKeyManager.ensureKey === 'function') {
        const key = await GeminiKeyManager.ensureKey({
            reason: 'Cần Google Gemini API Key để AI tự động tạo gợi ý sư phạm hàng loạt cho Staging.'
        });
        if (!key || key.trim().length < 15) return;
    }

    if (!confirm(`Tìm thấy ${targetIndices.length} câu hỏi chưa có Phương pháp giải / Gợi ý.\nBạn muốn AI tự động soạn 1–3 nấc gợi ý (không lộ đáp án) cho ${targetIndices.length} câu này ngay?`)) {
        return;
    }

    let cancelled = false;
    const overlay = document.createElement('div');
    overlay.id = 'bulkStagingHintsOverlay';
    overlay.style.cssText = 'position:fixed; bottom:24px; right:24px; z-index:1200; width:360px; max-width:calc(100vw - 32px); background:#FFFFFF; border:2px solid #F59E0B; border-radius:14px; padding:16px; box-shadow:0 18px 36px rgba(15,23,42,0.22);';
    overlay.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="color:#92400E; font-size:0.92rem; display:flex; align-items:center; gap:7px;"><i class="fa-solid fa-compass fa-spin" style="color:#D97706;"></i> AI đang tạo gợi ý Staging...</strong>
            <span id="bulkStagingHintsCounter" style="font-weight:800; font-size:0.84rem; color:#B45309;">0/${targetIndices.length}</span>
        </div>
        <div style="width:100%; height:8px; background:#FEF3C7; border-radius:999px; overflow:hidden; margin-bottom:10px;">
            <div id="bulkStagingHintsBar" style="width:0%; height:100%; background:linear-gradient(90deg, #F59E0B, #D97706); transition:width 0.25s;"></div>
        </div>
        <div id="bulkStagingHintsStatus" style="font-size:0.78rem; color:#475569; margin-bottom:10px;">Đang khởi chạy...</div>
        <div style="text-align:right;">
            <button type="button" id="btnCancelBulkStagingHints" style="padding:5px 12px; border-radius:7px; border:1px solid #FCA5A5; background:#FEF2F2; color:#B91C1C; font-weight:700; font-size:0.78rem; cursor:pointer;">Dừng lại</button>
        </div>
    `;
    document.body.appendChild(overlay);
    const cancelBtn = document.getElementById('btnCancelBulkStagingHints');
    if (cancelBtn) {
        cancelBtn.onclick = () => {
            cancelled = true;
            cancelBtn.disabled = true;
            cancelBtn.textContent = 'Đang dừng...';
        };
    }

    let successCount = 0;
    let failCount = 0;
    for (let step = 0; step < targetIndices.length; step++) {
        if (cancelled) break;
        const idx = targetIndices[step];
        const q = stagingQuestions[idx];
        const counterEl = document.getElementById('bulkStagingHintsCounter');
        const barEl = document.getElementById('bulkStagingHintsBar');
        const statusEl = document.getElementById('bulkStagingHintsStatus');
        if (counterEl) counterEl.textContent = `${step + 1}/${targetIndices.length}`;
        if (barEl) barEl.style.width = `${Math.round(((step + 1) / targetIndices.length) * 100)}%`;
        if (statusEl) statusEl.textContent = `Đang tạo gợi ý cho Câu ${idx + 1}...`;

        try {
            const res = await PedagogicalHints.generateHintsWithAI(q, { interactive: false });
            if (res && Array.isArray(res.hints) && res.hints.length > 0) {
                PedagogicalHints.attachHintsToQuestion(q, res.hints);
                stagingQuestions[idx] = IngestionPipeline.auditQuestions([q])[0];
                successCount++;
            } else {
                failCount++;
            }
        } catch (err) {
            console.warn(`Lỗi tạo gợi ý Staging câu ${idx + 1}:`, err);
            failCount++;
            if (err && err.code === 'INVALID_KEY') break;
        }
        if (!cancelled && step < targetIndices.length - 1) {
            await new Promise(r => setTimeout(r, 350));
        }
    }

    overlay.remove();
    if (stagingFamilyGroups && typeof IngestionPipeline !== 'undefined' && typeof IngestionPipeline.groupSimilarQuestions === 'function') {
        stagingFamilyGroups = IngestionPipeline.groupSimilarQuestions(stagingQuestions);
    }
    renderStagingView();
    alert(`${cancelled ? 'Đã dừng sớm.\n' : ''}Hoàn tất tạo gợi ý: Thành công ${successCount}/${targetIndices.length} câu${failCount > 0 ? ` (${failCount} câu chưa tạo được)` : ''}.`);
};
