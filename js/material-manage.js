// ==========================================================
// TOÁN SMART - QUẢN LÝ NỘI DUNG HỌC LIỆU ĐA NĂNG (v1.3.1)
// ==========================================================

document.addEventListener('DOMContentLoaded', async () => {
    const isOnline = (typeof supabaseClient !== 'undefined' && supabaseClient !== null);

    // 1. Lấy thông số từ URL
    const urlParams = new URLSearchParams(window.location.search);
    const materialIdParam = parseInt(urlParams.get('material_id')) || parseInt(urlParams.get('id'));
    const fromParam = urlParams.get('from') || 'study';

    // Biến trạng thái
    let currentMaterialId = materialIdParam;
    let currentMaterial = null;
    let currentCourseId = 1;
    let currentLessonId = null;

    let cachedCourses = [];
    let cachedChapters = [];
    let cachedLessons = [];
    let cachedMaterials = [];
    let allSourceQuestions = [];
    let selectedQuestions = [];

    // Nút Quay lại thông minh
    const manageBackBtn = document.getElementById('manageBackBtn');
    if (manageBackBtn) {
        manageBackBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (fromParam === 'study' && currentMaterialId) {
                window.location.href = `study.html?id=${currentCourseId}&material_id=${currentMaterialId}`;
            } else if (fromParam === 'lesson' && currentLessonId) {
                window.location.href = `lesson.html?id=${currentCourseId}&lesson_id=${currentLessonId}`;
            } else {
                window.location.href = `course-detail.html?id=${currentCourseId}`;
            }
        });
    }

    // 2. Tải dữ liệu ban đầu
    await initMaterialManager();

    function mergeLocalAndQuestionBankData() {
        // 1. Luôn đồng bộ Khóa học NHCH (1200 & 1100), Chương, Bài, Học liệu Dạng toán từ QuestionBankSeed
        if (typeof QuestionBankSeed !== 'undefined') {
            const bankCourses = QuestionBankSeed.getBankCourses ? QuestionBankSeed.getBankCourses() : [QuestionBankSeed.getBankCourse()];
            bankCourses.forEach(bankCourse => {
                if (bankCourse && !cachedCourses.some(c => c.id == bankCourse.id)) {
                    cachedCourses.push(bankCourse);
                }
            });
            QuestionBankSeed.getBankChapters().forEach(ch => {
                if (!cachedChapters.some(c => c.id == ch.id)) {
                    cachedChapters.push(ch);
                }
            });
            QuestionBankSeed.getBankLessons().forEach(l => {
                if (!cachedLessons.some(item => item.id == l.id)) {
                    cachedLessons.push(l);
                }
            });
            QuestionBankSeed.getBankMaterials().forEach(m => {
                const existingIdx = cachedMaterials.findIndex(item => item.id == m.id);
                if (existingIdx !== -1) {
                    cachedMaterials[existingIdx] = { ...cachedMaterials[existingIdx], ...m };
                } else {
                    cachedMaterials.push(m);
                }
            });
        }

        // 2. Bổ sung từ LocalStorage nếu có
        try {
            const localCourses = JSON.parse(localStorage.getItem('db_courses')) || [];
            localCourses.forEach(c => {
                if (!cachedCourses.some(item => item.id == c.id)) cachedCourses.push(c);
            });
            const localChapters = JSON.parse(localStorage.getItem('db_chapters')) || [];
            localChapters.forEach(ch => {
                if (!cachedChapters.some(item => item.id == ch.id)) cachedChapters.push(ch);
            });
            const localLessons = JSON.parse(localStorage.getItem('db_lessons')) || [];
            localLessons.forEach(l => {
                if (!cachedLessons.some(item => item.id == l.id)) cachedLessons.push(l);
            });
            const localMaterials = JSON.parse(localStorage.getItem('db_materials')) || [];
            localMaterials.forEach(m => {
                const existingIdx = cachedMaterials.findIndex(item => item.id == m.id);
                if (existingIdx !== -1) {
                    cachedMaterials[existingIdx] = { ...cachedMaterials[existingIdx], ...m };
                } else {
                    cachedMaterials.push(m);
                }
            });
        } catch (e) {
            console.warn("Lỗi đồng bộ local cache vào material-manage:", e);
        }
    }

    async function initMaterialManager() {
        if (isOnline) {
            try {
                const [coursesRes, chaptersRes, lessonsRes, materialsRes] = await Promise.all([
                    supabaseClient.from('courses').select('id, title').order('id'),
                    supabaseClient.from('chapters').select('id, course_id, title').order('order_index'),
                    supabaseClient.from('lessons').select('id, chapter_id, title').order('order_index'),
                    supabaseClient.from('materials').select('*').order('order_index')
                ]);

                cachedCourses = coursesRes.data || [];
                cachedChapters = chaptersRes.data || [];
                cachedLessons = lessonsRes.data || [];
                cachedMaterials = materialsRes.data || [];
            } catch (err) {
                console.error("Lỗi tải dữ liệu Supabase:", err);
                loadOfflineCache();
            }
        } else {
            loadOfflineCache();
        }

        // Luôn bổ sung NHCH Toán 12 và LocalStorage vào cache
        mergeLocalAndQuestionBankData();

        // Nếu chưa chỉ định material_id hoặc không tìm thấy, tự động chọn học liệu Quiz đầu tiên
        if (!currentMaterialId && cachedMaterials.length > 0) {
            const defaultQuiz = cachedMaterials.find(m => m.type === 'quiz' || m.type === 'exercise') || cachedMaterials[0];
            if (defaultQuiz) {
                currentMaterialId = defaultQuiz.id;
            }
        }

        if (currentMaterialId) {
            currentMaterial = cachedMaterials.find(m => m.id == currentMaterialId);
            if (!currentMaterial && typeof QuestionBankSeed !== 'undefined') {
                currentMaterial = QuestionBankSeed.getBankMaterials().find(m => m.id == currentMaterialId);
                if (currentMaterial) cachedMaterials.push(currentMaterial);
            }
            if (currentMaterial) {
                currentLessonId = currentMaterial.lesson_id;
                const foundLesson = cachedLessons.find(l => l.id == currentLessonId);
                if (foundLesson) {
                    const foundChapter = cachedChapters.find(ch => ch.id == foundLesson.chapter_id);
                    if (foundChapter) {
                        currentCourseId = foundChapter.course_id;
                    }
                }
            }
        }

        // Đổ dữ liệu vào các select lọc
        populateFilterDropdowns();

        // Bind sự kiện nút mở Modal tạo câu hỏi
        setupModalQuestionHandlers();

        // Hiển thị giao diện theo loại học liệu
        renderHeaderAndSections();
    }

    function loadOfflineCache() {
        cachedCourses = JSON.parse(localStorage.getItem('db_courses')) || [];
        cachedChapters = JSON.parse(localStorage.getItem('db_chapters')) || [];
        cachedLessons = JSON.parse(localStorage.getItem('db_lessons')) || [];
        cachedMaterials = JSON.parse(localStorage.getItem('db_materials')) || [];
    }

    // 3. Đổ dữ liệu vào các Select bộ lọc
    // *** TÁCH BIỆT: Row 1 = Điều hướng học liệu, Row 2 = Lọc câu hỏi nguồn ***
    function populateFilterDropdowns() {
        // === ROW 1: Điều hướng Khóa học → Chương → Bài → Học liệu ===
        const qbFilterCourse = document.getElementById('qbFilterCourse');
        const qbFilterChapter = document.getElementById('qbFilterChapter');
        const qbFilterLesson = document.getElementById('qbFilterLesson');
        const qbFilterMaterial = document.getElementById('qbFilterMaterial');

        if (qbFilterCourse) {
            qbFilterCourse.innerHTML = `<option value="">Tất cả khóa học</option>` + 
                cachedCourses.map(c => `<option value="${c.id}" ${c.id == currentCourseId ? 'selected' : ''}>${c.title}</option>`).join('');
            
            qbFilterCourse.onchange = (e) => {
                const cId = e.target.value;
                filterChaptersByCourse(cId);
            };
        }

        if (qbFilterChapter) {
            filterChaptersByCourse(currentCourseId);
            qbFilterChapter.onchange = (e) => {
                const chId = e.target.value;
                filterLessonsByChapter(chId);
            };
        }

        if (qbFilterLesson) {
            filterLessonsByChapter(currentLessonId ? (cachedLessons.find(l => l.id == currentLessonId)?.chapter_id) : '');
            qbFilterLesson.onchange = (e) => {
                const lId = e.target.value;
                filterMaterialsByLesson(lId);
            };
        }

        if (qbFilterMaterial) {
            filterMaterialsByLesson(currentLessonId);
            qbFilterMaterial.onchange = (e) => {
                currentMaterialId = parseInt(e.target.value);
                currentMaterial = cachedMaterials.find(m => m.id == currentMaterialId);
                // Khi đổi học liệu, cập nhật lại bộ lọc Chuyên đề/Dạng toán
                syncTopicFiltersFromMaterial();
                renderHeaderAndSections();
            };
        }

        // === ROW 2: Lọc câu hỏi nguồn theo Chuyên đề & Dạng toán (nằm trong Quiz Section) ===
        setupSourceFilterDropdowns();

        // Đổ dữ liệu vào các select trong Modal Form tạo câu hỏi
        populateModalFormDropdowns();
    }

    // Khởi tạo bộ lọc Chuyên đề & Dạng toán trong Cột trái (Ngân hàng câu hỏi nguồn)
    function setupSourceFilterDropdowns() {
        const qbFilterChuyenDe = document.getElementById('qbFilterChuyenDe');
        const qbFilterTopic = document.getElementById('qbFilterTopic');
        const qbFilterDifficulty = document.getElementById('qbFilterDifficulty');
        const qbFilterType = document.getElementById('qbFilterType');
        const qbFilterFamilySearch = document.getElementById('qbFilterFamilySearch');
        const qbFilterVariantStatus = document.getElementById('qbFilterVariantStatus');
        const btnSyncCurrentTopic = document.getElementById('btnSyncCurrentTopic');

        if (qbFilterChuyenDe && typeof MathTopicService !== 'undefined') {
            const cd12 = MathTopicService.getChuyenDeByGrade ? MathTopicService.getChuyenDeByGrade(12) : MathTopicService.getAllChuyenDe();
            const cd11 = MathTopicService.getChuyenDeByGrade ? MathTopicService.getChuyenDeByGrade(11) : [];
            qbFilterChuyenDe.innerHTML = `<option value="">Tất cả chuyên đề</option>` +
                `<optgroup label="Toán 12 (SGK KNTT)">${cd12.map(cd => `<option value="${cd.id}">${cd.short_name}</option>`).join('')}</optgroup>` +
                (cd11.length > 0 ? `<optgroup label="Toán 11 (SGK KNTT)">${cd11.map(cd => `<option value="${cd.id}">${cd.short_name}</option>`).join('')}</optgroup>` : '');

            qbFilterChuyenDe.onchange = (e) => {
                const cdId = e.target.value;
                updateTopicFilterDropdown(cdId);
                renderSourceQuestions();
            };
        }

        if (qbFilterTopic) {
            updateTopicFilterDropdown('');
            qbFilterTopic.onchange = () => {
                renderSourceQuestions();
            };
        }

        if (qbFilterDifficulty) {
            qbFilterDifficulty.onchange = () => {
                renderSourceQuestions();
            };
        }

        if (qbFilterType) {
            qbFilterType.onchange = () => {
                renderSourceQuestions();
            };
        }

        if (qbFilterFamilySearch) {
            qbFilterFamilySearch.oninput = () => {
                renderSourceQuestions();
            };
        }

        if (qbFilterVariantStatus) {
            qbFilterVariantStatus.onchange = () => {
                renderSourceQuestions();
            };
        }

        if (btnSyncCurrentTopic) {
            btnSyncCurrentTopic.onclick = () => {
                syncTopicFiltersFromMaterial();
                if (qbFilterDifficulty) qbFilterDifficulty.value = '';
                if (qbFilterType) qbFilterType.value = '';
                if (qbFilterFamilySearch) qbFilterFamilySearch.value = '';
                if (qbFilterVariantStatus) qbFilterVariantStatus.value = '';
                renderSourceQuestions();
            };
        }

        // Tự động đồng bộ bộ lọc Chuyên đề/Dạng toán theo học liệu hiện tại
        syncTopicFiltersFromMaterial();
    }

    // Đồng bộ bộ lọc Chuyên đề & Dạng toán theo material hiện tại
    function syncTopicFiltersFromMaterial() {
        const qbFilterChuyenDe = document.getElementById('qbFilterChuyenDe');
        const qbFilterTopic = document.getElementById('qbFilterTopic');

        if (!currentMaterial || typeof MathTopicService === 'undefined') return;
        if (!qbFilterChuyenDe && !qbFilterTopic) return;

        let matchedTopic = null;
        if (currentMaterial.topic_id || currentMaterial.topic_code) {
            const allTopics = MathTopicService.getAllTopics();
            if (currentMaterial.topic_id) {
                matchedTopic = allTopics.find(t => String(t.id) === String(currentMaterial.topic_id)) || null;
            }
            if (!matchedTopic && currentMaterial.topic_code) {
                const targetGrade = (currentCourseId == 1100 || currentMaterial.grade === 11) ? 11 : 12;
                matchedTopic = allTopics.find(t => String(t.code) === String(currentMaterial.topic_code) && (t.grade || 12) === targetGrade)
                    || allTopics.find(t => String(t.code) === String(currentMaterial.topic_code))
                    || null;
            }
        }
        if (matchedTopic) {
            if (qbFilterChuyenDe) qbFilterChuyenDe.value = String(matchedTopic.chuyen_de_id);
            updateTopicFilterDropdown(matchedTopic.chuyen_de_id);
            if (qbFilterTopic) qbFilterTopic.value = String(matchedTopic.id);
            console.log(`[Filter Sync] Học liệu "${currentMaterial.title}" → Chuyên đề ${matchedTopic.chuyen_de_id}, Dạng ${matchedTopic.code}`);
        }
    }

    function updateTopicFilterDropdown(chuyenDeId) {
        const qbFilterTopic = document.getElementById('qbFilterTopic');
        if (!qbFilterTopic || typeof MathTopicService === 'undefined') return;

        const topics = chuyenDeId ? MathTopicService.getTopicsByChuyenDe(chuyenDeId) : MathTopicService.getAllTopics();
        qbFilterTopic.innerHTML = `<option value="">Tất cả dạng bài toán (${topics.length})</option>` + 
            topics.map(t => `<option value="${t.id}">[Dạng ${t.code}] ${t.name.slice(0, 48)}${t.name.length > 48 ? '...' : ''}</option>`).join('');
    }

    function filterChaptersByCourse(courseId) {
        const qbFilterChapter = document.getElementById('qbFilterChapter');
        if (!qbFilterChapter) return;
        const filtered = courseId ? cachedChapters.filter(ch => ch.course_id == courseId) : cachedChapters;
        const curChId = currentLessonId ? (cachedLessons.find(l => l.id == currentLessonId)?.chapter_id) : '';
        qbFilterChapter.innerHTML = `<option value="">Tất cả chương</option>` + 
            filtered.map(ch => `<option value="${ch.id}" ${ch.id == curChId ? 'selected' : ''}>${ch.title}</option>`).join('');
    }

    function filterLessonsByChapter(chapterId) {
        const qbFilterLesson = document.getElementById('qbFilterLesson');
        if (!qbFilterLesson) return;
        const filtered = chapterId ? cachedLessons.filter(l => l.chapter_id == chapterId) : cachedLessons;
        qbFilterLesson.innerHTML = `<option value="">Tất cả bài học</option>` + 
            filtered.map(l => `<option value="${l.id}" ${l.id == currentLessonId ? 'selected' : ''}>${l.title}</option>`).join('');
    }

    function filterMaterialsByLesson(lessonId) {
        const qbFilterMaterial = document.getElementById('qbFilterMaterial');
        if (!qbFilterMaterial) return;
        const filtered = lessonId ? cachedMaterials.filter(m => m.lesson_id == lessonId) : cachedMaterials;
        qbFilterMaterial.innerHTML = `<option value="">Tất cả học liệu</option>` + 
            filtered.map(m => `<option value="${m.id}" ${m.id == currentMaterialId ? 'selected' : ''}>${m.title} (${(m.type || 'video').toUpperCase()})</option>`).join('');
    }

    function populateModalFormDropdowns() {
        const modalFormCourse = document.getElementById('modalFormCourse');
        const modalFormChapter = document.getElementById('modalFormChapter');
        const modalFormLesson = document.getElementById('modalFormLesson');

        if (modalFormCourse) {
            modalFormCourse.innerHTML = `<option value="">Chọn khóa học</option>` + 
                cachedCourses.map(c => `<option value="${c.id}">${c.title}</option>`).join('');
            modalFormCourse.onchange = (e) => {
                const cId = e.target.value;
                if (modalFormChapter) {
                    const filteredCh = cId ? cachedChapters.filter(ch => ch.course_id == cId) : cachedChapters;
                    modalFormChapter.innerHTML = `<option value="">Chọn chương</option>` + 
                        filteredCh.map(ch => `<option value="${ch.id}">${ch.title}</option>`).join('');
                }
            };
        }
    }

    // 4. Hiển thị phần quản lý tương ứng với Loại học liệu (`type`)
    function renderHeaderAndSections() {
        const manageTitle = document.getElementById('manageTitle');
        const manageBreadcrumb = document.getElementById('manageBreadcrumb');

        const videoSection = document.getElementById('videoManagerSection');
        const pdfSection = document.getElementById('pdfManagerSection');
        const quizSection = document.getElementById('quizManagerSection');
        const textSection = document.getElementById('textManagerSection');

        // Ẩn tất cả các section trước
        if (videoSection) videoSection.style.display = 'none';
        if (pdfSection) pdfSection.style.display = 'none';
        if (quizSection) quizSection.style.display = 'none';
        if (textSection) textSection.style.display = 'none';

        if (!currentMaterial && currentMaterialId) {
            currentMaterial = cachedMaterials.find(m => m.id == currentMaterialId) || 
                (typeof QuestionBankSeed !== 'undefined' ? QuestionBankSeed.getBankMaterials().find(m => m.id == currentMaterialId) : null);
        }

        if (!currentMaterial && cachedMaterials.length > 0) {
            currentMaterial = cachedMaterials[0];
            currentMaterialId = currentMaterial.id;
        }

        if (!currentMaterial) {
            manageTitle.innerHTML = `<i class="fa-solid fa-layer-group" style="color: var(--accent-color);"></i> Quản Lý Nội Dung Học Liệu`;
                    const currentMaterialBadge = document.getElementById('currentMaterialBadge');
        if (currentMaterialBadge && currentMaterial) {
            currentMaterialBadge.textContent = currentMaterial.title;
        }

        manageBreadcrumb.innerHTML = `Vui lòng tạo hoặc chọn học liệu để cấu hình nội dung chi tiết.`;
            return;
        }

        // Cập nhật Breadcrumb
        const lesson = cachedLessons.find(l => l.id == currentMaterial.lesson_id);
        const chapter = lesson ? cachedChapters.find(ch => ch.id == lesson.chapter_id) : null;
        const course = chapter ? cachedCourses.find(c => c.id == chapter.course_id) : null;

        const fullPath = [course?.title, chapter?.title, lesson?.title, currentMaterial.title].filter(Boolean).join(' > ');
        manageTitle.title = fullPath;

        manageBreadcrumb.innerHTML = `
            ${course ? course.title : ''} <i class="fa-solid fa-angle-right" style="font-size:0.75rem; margin:0 4px;"></i> 
            ${chapter ? chapter.title : ''} <i class="fa-solid fa-angle-right" style="font-size:0.75rem; margin:0 4px;"></i> 
            ${lesson ? lesson.title : ''} <i class="fa-solid fa-angle-right" style="font-size:0.75rem; margin:0 4px;"></i> 
            Học liệu: <span>${currentMaterial.title}</span>
        `;

        const type = currentMaterial.type || 'quiz';

        // Cập nhật trạng thái hiển thị của các nút Xem thử và Xem nội dung
        const isQuizType = (type === 'quiz' || type === 'exercise');
        document.querySelectorAll('#previewFullQuizBtn, #actionPreviewFullQuizBtn').forEach(btn => {
            btn.style.display = isQuizType ? 'inline-flex' : 'none';
        });
        document.querySelectorAll('#viewStudentModeBtn, #actionViewStudentModeBtn').forEach(btn => {
            btn.style.display = 'inline-flex';
        });

        if (type === 'video') {
            manageTitle.innerHTML = `<i class="fa-solid fa-circle-play" style="color: #0EA5E9; flex-shrink: 0;"></i> <span class="mm-title-text">${currentMaterial.title}</span>`;
            if (videoSection) videoSection.style.display = 'block';
            setupVideoSection();
        } else if (type === 'pdf') {
            manageTitle.innerHTML = `<i class="fa-solid fa-file-pdf" style="color: #EF4444; flex-shrink: 0;"></i> <span class="mm-title-text">${currentMaterial.title}</span>`;
            if (pdfSection) pdfSection.style.display = 'block';
            setupPdfSection();
        } else if (type === 'quiz' || type === 'exercise') {
            manageTitle.innerHTML = `<i class="fa-solid fa-square-check" style="color: var(--accent-color); flex-shrink: 0;"></i> <span class="mm-title-text">${currentMaterial.title}</span>`;
            if (quizSection) quizSection.style.display = 'block';
            setupQuizSection();
        } else if (type === 'text') {
            manageTitle.innerHTML = `<i class="fa-solid fa-file-lines" style="color: #10B981; flex-shrink: 0;"></i> <span class="mm-title-text">${currentMaterial.title}</span>`;
            if (textSection) textSection.style.display = 'block';
            setupTextSection();
        }
    }

    // ----------------------------------------------------------
    // A. SETUP VIDEO SECTION & LIVE PREVIEW (VERTICAL STACK)
    // ----------------------------------------------------------
    function setupVideoSection() {
        const videoUrlInput = document.getElementById('videoUrlInput');
        const videoDurationInput = document.getElementById('videoDurationInput');
        const videoNotesInput = document.getElementById('videoNotesInput');
        const videoFileInput = document.getElementById('videoFileInput');

        if (!videoUrlInput) return;

        videoUrlInput.value = currentMaterial.url || '';
        videoDurationInput.value = currentMaterial.duration || '';
        videoNotesInput.value = currentMaterial.content || '';

        videoUrlInput.oninput = (e) => {
            let val = e.target.value.trim();
            if (val.startsWith('<') && val.includes('src=')) {
                const match = val.match(/src=["']([^"']+)["']/i);
                if (match && match[1]) e.target.value = match[1];
            }
            updateVideoLivePreview(e.target.value);
        };

        if (videoFileInput) {
            videoFileInput.onchange = async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                if (isOnline) {
                    try {
                        const filePath = `videos/${Date.now()}_${file.name}`;
                        const { error } = await supabaseClient.storage.from('documents').upload(filePath, file);
                        if (error) throw error;
                        const { data: urlData } = supabaseClient.storage.from('documents').getPublicUrl(filePath);
                        videoUrlInput.value = urlData.publicUrl;
                        updateVideoLivePreview(urlData.publicUrl);
                    } catch (err) {
                        alert("Lỗi tải video: " + err.message);
                    }
                }
            };
        }

        updateVideoLivePreview(videoUrlInput.value);

        const form = document.getElementById('videoMaterialForm');
        if (form) {
            form.onsubmit = async (e) => {
                e.preventDefault();
                const url = videoUrlInput.value.trim();
                const duration = videoDurationInput.value.trim();
                const content = videoNotesInput.value.trim();

                if (isOnline) {
                    const { error } = await supabaseClient.from('materials').update({ url, duration, content }).eq('id', currentMaterial.id);
                    if (error) { alert("Lỗi lưu video: " + error.message); return; }
                }
                currentMaterial.url = url;
                currentMaterial.duration = duration;
                currentMaterial.content = content;
                alert("Lưu thông tin Video bài giảng thành công!");
            };
        }
    }

    function updateVideoLivePreview(rawUrl) {
        const videoPreviewContainer = document.getElementById('videoPreviewContainer');
        if (!videoPreviewContainer) return;
        if (!rawUrl) {
            videoPreviewContainer.innerHTML = `<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #94A3B8;"><i class="fa-solid fa-play" style="font-size: 3rem;"></i></div>`;
            return;
        }
        let embedUrl = getYoutubeEmbedUrl(rawUrl);
        videoPreviewContainer.innerHTML = `<iframe src="${embedUrl}" style="width: 100%; height: 100%; border: 0;" allowfullscreen></iframe>`;
    }

    function getYoutubeEmbedUrl(url) {
        if (!url) return "";
        if (url.includes("embed/")) return url;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        if (match && match[2].length === 11) {
            return `https://www.youtube.com/embed/${match[2]}`;
        }
        return url;
    }

    // ----------------------------------------------------------
    // B. SETUP PDF SECTION & LIVE PREVIEW (VERTICAL STACK)
    // ----------------------------------------------------------
    function setupPdfSection() {
        const pdfUrlInput = document.getElementById('pdfUrlInput');
        const pdfFileInput = document.getElementById('pdfFileInput');

        if (!pdfUrlInput) return;
        pdfUrlInput.value = currentMaterial.url || '';

        pdfUrlInput.oninput = (e) => {
            let val = e.target.value.trim();
            if (val.startsWith('<') && val.includes('src=')) {
                const match = val.match(/src=["']([^"']+)["']/i);
                if (match && match[1]) e.target.value = match[1];
            }
            updatePdfLivePreview(e.target.value);
        };

        if (pdfFileInput) {
            pdfFileInput.onchange = async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                if (isOnline) {
                    try {
                        const filePath = `documents/${Date.now()}_${file.name}`;
                        const { error } = await supabaseClient.storage.from('documents').upload(filePath, file);
                        if (error) throw error;
                        const { data: urlData } = supabaseClient.storage.from('documents').getPublicUrl(filePath);
                        pdfUrlInput.value = urlData.publicUrl;
                        updatePdfLivePreview(urlData.publicUrl);
                    } catch (err) {
                        alert("Lỗi tải PDF: " + err.message);
                    }
                }
            };
        }

        updatePdfLivePreview(pdfUrlInput.value);

        const form = document.getElementById('pdfMaterialForm');
        if (form) {
            form.onsubmit = async (e) => {
                e.preventDefault();
                const url = pdfUrlInput.value.trim();
                if (isOnline) {
                    const { error } = await supabaseClient.from('materials').update({ url }).eq('id', currentMaterial.id);
                    if (error) { alert("Lỗi lưu PDF: " + error.message); return; }
                }
                currentMaterial.url = url;
                alert("Lưu thông tin tài liệu PDF thành công!");
            };
        }
    }

    function updatePdfLivePreview(rawUrl) {
        const pdfPreviewContainer = document.getElementById('pdfPreviewContainer');
        if (!pdfPreviewContainer) return;
        if (!rawUrl) {
            pdfPreviewContainer.innerHTML = `<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #94A3B8;"><i class="fa-solid fa-file-pdf" style="font-size: 3rem;"></i></div>`;
            return;
        }
        pdfPreviewContainer.innerHTML = `<iframe src="${rawUrl}" style="width: 100%; height: 100%; border: 0;"></iframe>`;
    }

    // ----------------------------------------------------------
    // C. SETUP TEXT SECTION & MATHLIVE WYSIWYG LIVE PREVIEW
    // ----------------------------------------------------------
    function setupTextSection() {
        const textEditor = document.getElementById('textContentEditor');
        const textLivePreview = document.getElementById('textLivePreview');

        if (!textEditor) return;

        // Nạp nội dung từ DB
        setEditorContent('textContentEditor', currentMaterial.content || '');

        const updateTextPreview = () => {
            if (textLivePreview) {
                const html = getEditorContent('textContentEditor');
                textLivePreview.innerHTML = html || `<p style="color:#94A3B8;">Xem trước nội dung văn bản...</p>`;
                // Render $...$ thành KaTeX trong preview
                if (window.renderMathInElement) {
                    renderMathInElement(textLivePreview, {
                        delimiters: [
                            {left: '$$', right: '$$', display: true},
                            {left: '$', right: '$', display: false}
                        ],
                        throwOnError: false
                    });
                }
            }
        };

        textEditor.addEventListener('input', updateTextPreview);
        updateTextPreview();

        // Double-click on formula in editor to edit
        textEditor.addEventListener('dblclick', (e) => {
            const target = e.target.closest('.katex-rendered');
            if (target) {
                const latex = target.getAttribute('data-latex') || '';
                activeEditorId = 'textContentEditor';
                window._editingMathNode = target;
                openMathInsertModal(latex);
            }
        });

        const form = document.getElementById('textMaterialForm');
        if (form) {
            form.onsubmit = async (e) => {
                e.preventDefault();
                const content = getEditorContent('textContentEditor');
                if (isOnline) {
                    const { error } = await supabaseClient.from('materials').update({ content }).eq('id', currentMaterial.id);
                    if (error) { alert("Lỗi lưu bài viết: " + error.message); return; }
                }
                currentMaterial.content = content;
                alert("Lưu bài viết lý thuyết thành công!");
            };
        }
    }

    // ----------------------------------------------------------
    // D. SETUP QUIZ SECTION & 2-COLUMN QUESTION BANK MANAGEMENT
    // ----------------------------------------------------------
    async function setupQuizSection() {
        await reloadAllQuizQuestions();

        // Gán nút xóa tất cả trong đề
        const clearAllBtns = document.querySelectorAll('#clearAllBtn');
        clearAllBtns.forEach(btn => {
            btn.onclick = async () => {
                if (!currentMaterial) return;
                if (!confirm("Bạn có chắc chắn muốn gỡ tất cả câu hỏi khỏi bài trắc nghiệm này?")) return;
                if (isOnline) {
                    await supabaseClient.from('material_questions').delete().eq('material_id', currentMaterial.id);
                }
                selectedQuestions = [];
                renderSelectedQuestions();
                renderSourceQuestions();
            };
        });
    }

    function setupModalQuestionHandlers() {
        // Gán nút mở Modal tạo câu hỏi mới
        const addQuestionBtns = document.querySelectorAll('#addQuestionBtn');
        addQuestionBtns.forEach(btn => {
            btn.onclick = () => openQuestionModal();
        });

        // Gán nút Import file Word (.docx)
        const importWordBtn = document.getElementById('importWordBtn');
        const wordFileInput = document.getElementById('wordFileInput');
        if (importWordBtn && wordFileInput) {
            importWordBtn.onclick = () => {
                wordFileInput.value = '';
                wordFileInput.click();
            };
            wordFileInput.onchange = handleWordFileSelect;
        }

        // Gán toolbar buttons cho tất cả Rich Text Editor (Video Notes / Document)
        setupAllRteToolbars();

        // Modal Thêm/Sửa câu hỏi dùng chung (QuestionEditorModal) được khởi tạo theo nhu cầu
    }

    function getQuestionHintsCount(q) {
        if (typeof PedagogicalHints !== 'undefined' && typeof PedagogicalHints.resolveEffectiveHints === 'function') {
            const res = PedagogicalHints.resolveEffectiveHints(q, allSourceQuestions);
            return (res && Array.isArray(res.hints)) ? res.hints.length : 0;
        }
        return Array.isArray(q && q.pedagogical_hints) ? q.pedagogical_hints.length : 0;
    }

    let isCompactCardView = true;
    const expandedCardKeys = new Set();

    window.toggleMmDropdown = function(menuId, event) {
        if (event) event.stopPropagation();
        const wrap = document.getElementById(menuId);
        if (!wrap) return;
        const willOpen = !wrap.classList.contains('open');
        document.querySelectorAll('.mm-dropdown-wrap.open').forEach(el => el.classList.remove('open'));
        if (willOpen) wrap.classList.add('open');
    };

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.mm-dropdown-wrap')) {
            document.querySelectorAll('.mm-dropdown-wrap.open').forEach(el => el.classList.remove('open'));
        }
    });

    window.toggleMaterialSwitcherDrawer = function() {
        const drawer = document.getElementById('mmMaterialSwitcherDrawer');
        if (drawer) drawer.classList.toggle('open');
    };

    window.setCardDensityMode = function(compact) {
        isCompactCardView = !!compact;
        expandedCardKeys.clear();
        const sec = document.getElementById('quizManagerSection');
        if (sec) sec.classList.toggle('mm-density-compact', isCompactCardView);
        const btnC = document.getElementById('btnDensityCompact');
        const btnF = document.getElementById('btnDensityFull');
        if (btnC) btnC.classList.toggle('active', isCompactCardView);
        if (btnF) btnF.classList.toggle('active', !isCompactCardView);
        document.querySelectorAll('.q-card.is-expanded').forEach(c => c.classList.remove('is-expanded'));
        document.querySelectorAll('.mm-expand-btn').forEach(b => {
            b.innerHTML = '<i class="fa-solid fa-chevron-down"></i> Mở rộng';
            b.title = 'Xem đầy đủ nội dung câu hỏi';
        });
    };

    window.toggleSingleCardExpand = function(cardKey, event) {
        if (event) event.stopPropagation();
        const btn = event && event.currentTarget ? event.currentTarget : null;
        const card = btn ? btn.closest('.q-card') : null;
        if (expandedCardKeys.has(cardKey)) {
            expandedCardKeys.delete(cardKey);
            if (card) card.classList.remove('is-expanded');
            if (btn) {
                btn.innerHTML = '<i class="fa-solid fa-chevron-down"></i> Mở rộng';
                btn.title = 'Xem đầy đủ nội dung câu hỏi';
            }
        } else {
            expandedCardKeys.add(cardKey);
            if (card) card.classList.add('is-expanded');
            if (btn) {
                btn.innerHTML = '<i class="fa-solid fa-chevron-up"></i> Thu gọn';
                btn.title = 'Thu gọn thẻ câu hỏi';
            }
        }
    };

    function renderHintCountBadgeHtml(q) {
        const count = getQuestionHintsCount(q);
        if (count <= 0) return '';
        return `<span class="mm-pill" style="background:#FFFBEB; color:#B45309; border:1px solid #FDE68A;" title="Câu hỏi có ${count} nấc Phương pháp giải / Gợi ý sư phạm"><i class="fa-solid fa-compass"></i> ${count}</span>`;
    }

    async function persistQuestionFromSharedModal(qIdVal, updatedQ, opts = {}) {
        const lessonId = currentLessonId || 1001;
        const tikzVal = (updatedQ.tikz_code || '').trim();
        const existingQ = qIdVal
            ? (selectedQuestions.find(q => q.id == qIdVal) || allSourceQuestions.find(q => q.id == qIdVal))
            : null;

        const mergedMeta = {
            ...((existingQ && existingQ.source_metadata) || {}),
            ...((updatedQ && updatedQ.source_metadata) || {})
        };
        const normalizedHints = (typeof PedagogicalHints !== 'undefined' && typeof PedagogicalHints.normalizeHints === 'function')
            ? PedagogicalHints.normalizeHints(updatedQ)
            : (Array.isArray(updatedQ.pedagogical_hints) ? updatedQ.pedagogical_hints : []);
        mergedMeta.pedagogical_hints = normalizedHints;

        const qPayload = {
            lesson_id: parseInt(lessonId),
            question_text: updatedQ.question_text || '',
            options: updatedQ.options || [],
            correct_option: updatedQ.correct_option,
            explanation: updatedQ.explanation || '',
            difficulty: updatedQ.difficulty || 'NB',
            question_type: updatedQ.question_type || 'multiple_choice',
            tikz_code: tikzVal || null,
            pedagogical_hints: normalizedHints,
            source_metadata: mergedMeta
        };
        const localExtraFields = {
            tikz_code: tikzVal || null,
            svg_code: tikzVal ? null : (updatedQ.svg_code || null),
            fallback_image_url: updatedQ.fallback_image_url || null,
            preferred_diagram_view: updatedQ.preferred_diagram_view || (tikzVal ? 'tikz' : 'image'),
            pedagogical_hints: normalizedHints,
            source_metadata: mergedMeta,
            ...(updatedQ.graph_spec ? { graph_spec: updatedQ.graph_spec } : {})
        };

        if (isOnline) {
            try {
                if (qIdVal) {
                    const upRes = await supabaseClient.from('questions').update(qPayload).eq('id', parseInt(qIdVal));
                    if (upRes && upRes.error) {
                        const { pedagogical_hints, ...compatPayload } = qPayload;
                        await supabaseClient.from('questions').update(compatPayload).eq('id', parseInt(qIdVal));
                    }
                } else {
                    let insRes = await supabaseClient.from('questions').insert([qPayload]).select();
                    if (insRes && insRes.error) {
                        const { pedagogical_hints, ...compatPayload } = qPayload;
                        insRes = await supabaseClient.from('questions').insert([compatPayload]).select();
                    }
                    const data = insRes ? insRes.data : null;
                    if (data && data[0] && currentMaterial) {
                        await supabaseClient.from('material_questions').insert([{
                            material_id: currentMaterial.id,
                            question_id: data[0].id,
                            order_index: selectedQuestions.length + 1
                        }]);
                    }
                }
            } catch (err) {
                console.warn("Thông báo Supabase RLS:", err.message);
            }
        }

        let savedRecord = null;
        if (qIdVal) {
            const existingIdx = selectedQuestions.findIndex(q => q.id == qIdVal);
            if (existingIdx !== -1) {
                selectedQuestions[existingIdx] = { ...selectedQuestions[existingIdx], ...qPayload, ...localExtraFields };
                savedRecord = selectedQuestions[existingIdx];
            }
            const srcIdx = allSourceQuestions.findIndex(q => q.id == qIdVal);
            if (srcIdx !== -1) {
                allSourceQuestions[srcIdx] = { ...allSourceQuestions[srcIdx], ...qPayload, ...localExtraFields };
                savedRecord = allSourceQuestions[srcIdx];
            }
        } else {
            const newId = Date.now();
            savedRecord = { id: newId, ...qPayload, ...localExtraFields, order_index: selectedQuestions.length + 1 };
            selectedQuestions.push(savedRecord);
            allSourceQuestions.unshift(savedRecord);
        }

        if (savedRecord) {
            if (!updatedQ.graph_spec) delete savedRecord.graph_spec;
            savedRecord._localUpdatedAt = Date.now();
            const syncStoreList = (key, insertIfMissing) => {
                try {
                    const arr = JSON.parse(localStorage.getItem(key) || '[]');
                    if (!Array.isArray(arr)) return;
                    const idx = arr.findIndex(item => item.id == savedRecord.id);
                    if (idx >= 0) {
                        arr[idx] = { ...arr[idx], ...savedRecord };
                    } else if (insertIfMissing) {
                        arr.unshift(savedRecord);
                    } else {
                        return;
                    }
                    localStorage.setItem(key, JSON.stringify(arr));
                } catch (e) {}
            };
            syncStoreList('db_questions', true);
            syncStoreList('toan_smart_custom_questions', !qIdVal);
            if (currentMaterial) {
                syncStoreList('toansmart_mq_' + currentMaterial.id, !qIdVal);
            }
        }

        if (currentMaterial && !opts.skipMaterialContentSync) {
            currentMaterial.content = JSON.stringify(selectedQuestions);
            if (isOnline) {
                try {
                    await supabaseClient.from('materials').update({ content: currentMaterial.content }).eq('id', currentMaterial.id);
                } catch (e) {}
            }
        }

        if (!opts.skipReload) {
            await reloadAllQuizQuestions();
        }
    }

    window.switchQuestionTypeForm = function(qType) {
        const mcSec = document.getElementById('mcOptionsSection');
        const tfSec = document.getElementById('tfOptionsSection');
        const saSec = document.getElementById('saOptionsSection');

        if (mcSec) mcSec.style.display = (qType === 'multiple_choice') ? 'block' : 'none';
        if (tfSec) tfSec.style.display = (qType === 'true_false') ? 'block' : 'none';
        if (saSec) saSec.style.display = (qType === 'short_answer') ? 'block' : 'none';
    };

    // =====================================================
    // RICH TEXT EDITOR UTILITIES
    // =====================================================

    // Biến theo dõi editor đang active (để biết chèn công thức/ảnh vào đâu)
    let activeEditorId = 'qTextEditor';

    function getEditorContent(editorId) {
        const el = document.getElementById(editorId);
        if (!el) return '';
        // Chuyển đổi các rendered KaTeX elements trở lại $...$
        const clone = el.cloneNode(true);
        // Tìm tất cả .katex-rendered và thay bằng $latex$
        clone.querySelectorAll('.katex-rendered').forEach(node => {
            const latex = node.getAttribute('data-latex') || '';
            const textNode = document.createTextNode(`$${latex}$`);
            node.parentNode.replaceChild(textNode, node);
        });
        return clone.innerHTML;
    }

    function setEditorContent(editorId, html) {
        const el = document.getElementById(editorId);
        if (!el) return;
        el.innerHTML = html || '';
        // Render KaTeX inline cho các $...$ đã có
        renderKatexInEditor(el);
        // Gán sự kiện kéo thả & double-click cho ảnh
        if (typeof bindAllEditorsImageEvents === 'function') {
            bindAllEditorsImageEvents();
        }
    }

    function renderKatexInEditor(editorEl) {
        if (!editorEl || !window.katex) return;
        // Tìm tất cả text nodes chứa $...$
        const walker = document.createTreeWalker(editorEl, NodeFilter.SHOW_TEXT, null, false);
        const textNodes = [];
        while (walker.nextNode()) textNodes.push(walker.currentNode);

        textNodes.forEach(node => {
            const text = node.textContent;
            if (!text.includes('$')) return;

            const regex = /\$([^$]+)\$/g;
            let match;
            const parts = [];
            let lastIndex = 0;

            while ((match = regex.exec(text)) !== null) {
                if (match.index > lastIndex) {
                    parts.push({ type: 'text', content: text.slice(lastIndex, match.index) });
                }
                parts.push({ type: 'math', content: match[1] });
                lastIndex = regex.lastIndex;
            }
            if (lastIndex < text.length) {
                parts.push({ type: 'text', content: text.slice(lastIndex) });
            }

            if (parts.some(p => p.type === 'math')) {
                const fragment = document.createDocumentFragment();
                parts.forEach(p => {
                    if (p.type === 'text') {
                        fragment.appendChild(document.createTextNode(p.content));
                    } else {
                        const span = document.createElement('span');
                        span.className = 'katex-rendered';
                        span.setAttribute('data-latex', p.content);
                        span.setAttribute('contenteditable', 'false');
                        span.title = 'Double-click để sửa công thức';
                        try {
                            katex.render(p.content, span, { throwOnError: false });
                        } catch (e) {
                            span.textContent = `$${p.content}$`;
                        }
                        fragment.appendChild(span);
                    }
                });
                node.parentNode.replaceChild(fragment, node);
            }
        });
    }

    function setupAllRteToolbars() {
        // Gán sự kiện cho tất cả toolbar buttons
        document.querySelectorAll('.rte-btn[data-command]').forEach(btn => {
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault(); // Không mất focus khỏi editor
                const cmd = btn.getAttribute('data-command');
                const val = btn.getAttribute('data-value') || null;

                if (cmd === 'insertFormula') {
                    openMathInsertModal(activeEditorId);
                    return;
                }
                if (cmd === 'insertImage') {
                    openImageInsertModal(activeEditorId);
                    return;
                }

                document.execCommand(cmd, false, val);
            });
        });

        // Heading dropdown
        document.querySelectorAll('.rte-heading-select').forEach(sel => {
            sel.addEventListener('change', (e) => {
                const val = e.target.value;
                if (val === 'p') {
                    document.execCommand('formatBlock', false, 'p');
                } else {
                    document.execCommand('formatBlock', false, val);
                }
                e.target.value = 'p'; // Reset
            });
        });

        // Font color
        document.querySelectorAll('.rte-color-input[data-type="foreColor"]').forEach(input => {
            input.addEventListener('input', (e) => {
                document.execCommand('foreColor', false, e.target.value);
            });
        });

        // Highlight color
        document.querySelectorAll('.rte-color-input[data-type="hiliteColor"]').forEach(input => {
            input.addEventListener('input', (e) => {
                document.execCommand('hiliteColor', false, e.target.value);
            });
        });

        // Track active editor on focus
        document.querySelectorAll('.rte-content').forEach(editor => {
            editor.addEventListener('focus', () => {
                activeEditorId = editor.id;
            });
            // Double-click on rendered formula → open math editor
            editor.addEventListener('dblclick', (e) => {
                const target = e.target.closest('.katex-rendered');
                if (target) {
                    const latex = target.getAttribute('data-latex') || '';
                    activeEditorId = editor.id;
                    window._editingMathNode = target;
                    openMathInsertModal(latex);
                }
            });
        });

        // Gán sự kiện kéo thả & double click edit cho tất cả ảnh trong mọi editor
        if (typeof bindAllEditorsImageEvents === 'function') {
            bindAllEditorsImageEvents();
        }
    }

    // =====================================================
    // MATH INSERT MINI MODAL
    // =====================================================
    window.openMathInsertModal = function(editorIdOrLatex) {
        const modal = document.getElementById('mathInsertModal');
        if (!modal) return;

        // Phân biệt: nếu tham số là ID của một editor element → set activeEditorId
        // Nếu không → coi là existingLatex (đang sửa công thức)
        let existingLatex = '';
        if (editorIdOrLatex && document.getElementById(editorIdOrLatex)) {
            activeEditorId = editorIdOrLatex;
        } else {
            existingLatex = editorIdOrLatex || '';
        }

        const mathField = document.getElementById('mathLiveField');
        if (mathField) {
            mathField.value = existingLatex;
        }
        modal.classList.add('active');
        modal.onclick = (e) => {
            if (e.target === modal) closeMathInsertModal();
        };
        // Focus math field after animation
        setTimeout(() => { if (mathField) mathField.focus(); }, 300);
    };

    window.closeMathInsertModal = function() {
        const modal = document.getElementById('mathInsertModal');
        if (modal) {
            modal.classList.remove('active');
            modal.onclick = null;
        }
        window._editingMathNode = null;
    };

    window.insertMathFormula = function() {
        const mathField = document.getElementById('mathLiveField');
        if (!mathField) return;
        const latex = mathField.value;
        if (!latex) { closeMathInsertModal(); return; }

        const editor = document.getElementById(activeEditorId);
        if (!editor) { closeMathInsertModal(); return; }

        // Tạo rendered KaTeX span
        const span = document.createElement('span');
        span.className = 'katex-rendered';
        span.setAttribute('data-latex', latex);
        span.setAttribute('contenteditable', 'false');
        span.title = 'Double-click để sửa công thức';
        try {
            katex.render(latex, span, { throwOnError: false });
        } catch (e) {
            span.textContent = `$${latex}$`;
        }

        if (window._editingMathNode && window._editingMathNode.parentNode) {
            // Đang sửa công thức cũ → thay thế
            window._editingMathNode.parentNode.replaceChild(span, window._editingMathNode);
        } else {
            // Chèn mới tại vị trí con trỏ
            editor.focus();
            const sel = window.getSelection();
            if (sel.rangeCount > 0) {
                const range = sel.getRangeAt(0);
                range.deleteContents();
                range.insertNode(span);
                // Di chuyển con trỏ sau span
                range.setStartAfter(span);
                range.collapse(true);
                sel.removeAllRanges();
                sel.addRange(range);
            } else {
                editor.appendChild(span);
            }
            // Thêm space sau công thức
            const space = document.createTextNode('\u00A0');
            span.parentNode.insertBefore(space, span.nextSibling);
        }

        closeMathInsertModal();
    };

    // =====================================================
    // IMAGE INSERT & INTERACTIVE RESIZE / EDIT MANAGER
    // =====================================================
    let selectedImageFile = null;
    let selectedImageUrl = '';
    let currentSelectedImgNode = null;
    let imgResizeOverlay = null;

    window.openImageInsertModal = function(editorId) {
        if (editorId && document.getElementById(editorId)) {
            activeEditorId = editorId;
        }
        const modal = document.getElementById('imageInsertModal');
        if (!modal) return;

        // Reset trạng thái
        clearImageSelection();
        switchImageTab('upload');
        const wInp = document.getElementById('imageWidthInput');
        if (wInp) wInp.value = '';
        const hInp = document.getElementById('imageHeightInput');
        if (hInp) hInp.value = '';
        const aSel = document.getElementById('imageAlignSelect');
        if (aSel) aSel.value = 'center';

        modal.classList.add('active');
        modal.onclick = (e) => {
            if (e.target === modal) closeImageInsertModal();
        };

        // Gán sự kiện chọn file
        const fileInput = document.getElementById('imageFileInput');
        if (fileInput) {
            fileInput.onchange = (e) => {
                const file = e.target.files[0];
                if (file) handleImageFileSelected(file);
            };
        }

        // Gán sự kiện Kéo & Thả (Drag & Drop)
        const dropZone = document.getElementById('imageDropZone');
        if (dropZone) {
            dropZone.ondragover = (e) => {
                e.preventDefault();
                dropZone.style.borderColor = 'var(--accent-color)';
                dropZone.style.background = '#EEF2FF';
            };
            dropZone.ondragleave = (e) => {
                e.preventDefault();
                dropZone.style.borderColor = '#93C5FD';
                dropZone.style.background = '#F0F9FF';
            };
            dropZone.ondrop = (e) => {
                e.preventDefault();
                dropZone.style.borderColor = '#93C5FD';
                dropZone.style.background = '#F0F9FF';
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleImageFileSelected(e.dataTransfer.files[0]);
                }
            };
        }
    };

    window.closeImageInsertModal = function() {
        const modal = document.getElementById('imageInsertModal');
        if (modal) {
            modal.classList.remove('active');
            modal.onclick = null;
        }
        clearImageSelection();
    };

    window.switchImageTab = function(tabName) {
        const uploadPanel = document.getElementById('imageUploadPanel');
        const urlPanel = document.getElementById('imageUrlPanel');
        const tabUploadBtn = document.getElementById('tabUploadBtn');
        const tabUrlBtn = document.getElementById('tabUrlBtn');

        if (tabName === 'upload') {
            if (uploadPanel) uploadPanel.style.display = 'block';
            if (urlPanel) urlPanel.style.display = 'none';
            if (tabUploadBtn) {
                tabUploadBtn.style.color = 'var(--accent-color)';
                tabUploadBtn.style.borderBottom = '2px solid var(--accent-color)';
                tabUploadBtn.classList.add('active');
            }
            if (tabUrlBtn) {
                tabUrlBtn.style.color = '#64748B';
                tabUrlBtn.style.borderBottom = 'none';
                tabUrlBtn.classList.remove('active');
            }
        } else {
            if (uploadPanel) uploadPanel.style.display = 'none';
            if (urlPanel) urlPanel.style.display = 'block';
            if (tabUrlBtn) {
                tabUrlBtn.style.color = 'var(--accent-color)';
                tabUrlBtn.style.borderBottom = '2px solid var(--accent-color)';
                tabUrlBtn.classList.add('active');
            }
            if (tabUploadBtn) {
                tabUploadBtn.style.color = '#64748B';
                tabUploadBtn.style.borderBottom = 'none';
                tabUploadBtn.classList.remove('active');
            }
        }
    };

    function handleImageFileSelected(file) {
        if (!file.type.startsWith('image/')) {
            alert('Vui lòng chọn một tập tin hình ảnh (PNG, JPG, GIF, WEBP)!');
            return;
        }
        selectedImageFile = file;

        const reader = new FileReader();
        reader.onload = (e) => {
            selectedImageUrl = e.target.result;
            showImagePreview(selectedImageUrl);
        };
        reader.readAsDataURL(file);
    }

    window.previewImageFromUrl = function(url) {
        if (url && url.trim().length > 5) {
            selectedImageUrl = url.trim();
            selectedImageFile = null;
            showImagePreview(selectedImageUrl);
        } else {
            const previewWrapper = document.getElementById('imagePreviewWrapper');
            if (previewWrapper) previewWrapper.style.display = 'none';
        }
    };

    function showImagePreview(src) {
        const previewWrapper = document.getElementById('imagePreviewWrapper');
        const previewImg = document.getElementById('imagePreviewImg');
        if (previewWrapper && previewImg) {
            previewImg.src = src;
            previewWrapper.style.display = 'block';
        }
    }

    window.clearImageSelection = function() {
        selectedImageFile = null;
        selectedImageUrl = '';
        const fileInput = document.getElementById('imageFileInput');
        if (fileInput) fileInput.value = '';
        const urlField = document.getElementById('imageUrlField');
        if (urlField) urlField.value = '';
        const previewWrapper = document.getElementById('imagePreviewWrapper');
        if (previewWrapper) previewWrapper.style.display = 'none';
    };

    window.insertImageToEditor = async function() {
        if (!selectedImageUrl && !selectedImageFile) {
            alert('Vui lòng chọn hoặc tải lên một hình ảnh trước!');
            return;
        }

        const btnConfirm = document.getElementById('btnConfirmInsertImage');
        if (btnConfirm) {
            btnConfirm.disabled = true;
            btnConfirm.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang tải lên...`;
        }

        let finalImageUrl = selectedImageUrl;

        if (selectedImageFile && isOnline) {
            try {
                const fileExt = selectedImageFile.name.split('.').pop();
                const fileName = `question_img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
                const filePath = `images/${fileName}`;

                const { data, error } = await supabaseClient.storage.from('documents').upload(filePath, selectedImageFile);
                if (!error && data) {
                    const { data: publicUrlData } = supabaseClient.storage.from('documents').getPublicUrl(filePath);
                    if (publicUrlData && publicUrlData.publicUrl) {
                        finalImageUrl = publicUrlData.publicUrl;
                    }
                }
            } catch (err) {
                console.warn("Lỗi tải ảnh lên Supabase, sử dụng DataURL làm dự phòng:", err);
            }
        }

        const editor = document.getElementById(activeEditorId);
        if (editor) {
            editor.focus();

            // Đọc kích thước & căn lề tùy chỉnh
            const widthVal = document.getElementById('imageWidthInput')?.value.trim();
            const heightVal = document.getElementById('imageHeightInput')?.value.trim();
            const alignVal = document.getElementById('imageAlignSelect')?.value || 'center';

            // Tạo thẻ img trực tiếp để hỗ trợ thuộc tính tùy chỉnh
            const img = document.createElement('img');
            img.src = finalImageUrl;
            img.alt = 'Hình ảnh bài giảng';

            applyImageStyle(img, widthVal, heightVal, alignVal);

            // Chèn vào vị trí con trỏ
            const sel = window.getSelection();
            if (sel.rangeCount > 0) {
                const range = sel.getRangeAt(0);
                range.deleteContents();
                range.insertNode(img);
                range.setStartAfter(img);
                range.collapse(true);
                sel.removeAllRanges();
                sel.addRange(range);
            } else {
                editor.appendChild(img);
            }

            // Gán handler kéo thả resize cho ảnh mới chèn
            attachImageInteractiveEvents(img);
        }

        if (btnConfirm) {
            btnConfirm.disabled = false;
            btnConfirm.innerHTML = `<i class="fa-solid fa-check"></i> Chèn Hình Ảnh`;
        }

        closeImageInsertModal();
    };

    function applyImageStyle(img, width, height, align) {
        if (!img) return;
        if (width) {
            img.style.width = width.includes('px') || width.includes('%') || width.includes('vw') ? width : `${width}px`;
        } else {
            img.style.width = '100%';
            img.style.maxWidth = '100%';
        }

        if (height) {
            img.style.height = height.includes('px') || height.includes('%') || height.includes('vh') ? height : `${height}px`;
        } else {
            img.style.height = 'auto';
        }

        img.style.display = 'block';
        img.style.float = 'none';
        img.style.margin = '8px auto';

        if (align === 'left') {
            img.style.float = 'left';
            img.style.margin = '0 16px 12px 0';
            img.style.display = 'inline-block';
        } else if (align === 'right') {
            img.style.float = 'right';
            img.style.margin = '0 0 12px 16px';
            img.style.display = 'inline-block';
        } else if (align === 'inline') {
            img.style.display = 'inline-block';
            img.style.float = 'none';
            img.style.margin = '0 4px';
        } else { // center
            img.style.display = 'block';
            img.style.float = 'none';
            img.style.margin = '12px auto';
        }
    }

    // -----------------------------------------------------
    // INTERACTIVE CORNER DRAG RESIZE & DOUBLE-CLICK EDIT
    // -----------------------------------------------------
    function attachImageInteractiveEvents(img) {
        if (!img || img._hasInteractiveEvents) return;
        img._hasInteractiveEvents = true;

        // Click đơn: hiển thị viền chọn & thanh công cụ nổi + 4 góc kéo thả
        img.addEventListener('click', (e) => {
            e.stopPropagation();
            selectImageForResizing(img);
        });

        // Click đúp: mở modal chỉnh sửa thuộc tính chi tiết
        img.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            openImageEditModal(img);
        });
    }

    function selectImageForResizing(img) {
        deselectCurrentImage();
        currentSelectedImgNode = img;
        img.classList.add('rte-img-selected');
        renderImageResizeHandles(img);
    }

    function deselectCurrentImage() {
        if (currentSelectedImgNode) {
            currentSelectedImgNode.classList.remove('rte-img-selected');
            currentSelectedImgNode = null;
        }
        removeImageResizeHandles();
    }

    function renderImageResizeHandles(img) {
        removeImageResizeHandles();

        const rect = img.getBoundingClientRect();
        const scrollX = window.scrollX || window.pageXOffset;
        const scrollY = window.scrollY || window.pageYOffset;

        const overlay = document.createElement('div');
        overlay.id = 'rteImageOverlayWrapper';

        // 4 nút góc (NW, NE, SE, SW)
        const handles = [
            { pos: 'nw', left: rect.left + scrollX - 6, top: rect.top + scrollY - 6 },
            { pos: 'ne', left: rect.right + scrollX - 6, top: rect.top + scrollY - 6 },
            { pos: 'se', left: rect.right + scrollX - 6, top: rect.bottom + scrollY - 6 },
            { pos: 'sw', left: rect.left + scrollX - 6, top: rect.bottom + scrollY - 6 }
        ];

        handles.forEach(h => {
            const handleEl = document.createElement('div');
            handleEl.className = `rte-img-handle ${h.pos}`;
            handleEl.style.left = `${h.left}px`;
            handleEl.style.top = `${h.top}px`;

            // Xử lý sự kiện kéo thả (Drag Mouse)
            handleEl.addEventListener('mousedown', (e) => {
                e.preventDefault();
                e.stopPropagation();
                startDraggingImageHandle(e, img, h.pos);
            });

            overlay.appendChild(handleEl);
        });

        // Thanh thao tác nhanh nổi (Floating Action Bar)
        const toolbar = document.createElement('div');
        toolbar.className = 'rte-img-toolbar';
        toolbar.style.left = `${rect.left + scrollX + (rect.width / 2) - 100}px`;
        toolbar.style.top = `${rect.bottom + scrollY + 8}px`;

        toolbar.innerHTML = `
            <button type="button" title="Căn trái" onclick="applyImageStyle(currentSelectedImgNode, currentSelectedImgNode.style.width, currentSelectedImgNode.style.height, 'left'); renderImageResizeHandles(currentSelectedImgNode);"><i class="fa-solid fa-align-left"></i></button>
            <button type="button" title="Căn giữa" onclick="applyImageStyle(currentSelectedImgNode, currentSelectedImgNode.style.width, currentSelectedImgNode.style.height, 'center'); renderImageResizeHandles(currentSelectedImgNode);"><i class="fa-solid fa-align-center"></i></button>
            <button type="button" title="Căn phải" onclick="applyImageStyle(currentSelectedImgNode, currentSelectedImgNode.style.width, currentSelectedImgNode.style.height, 'right'); renderImageResizeHandles(currentSelectedImgNode);"><i class="fa-solid fa-align-right"></i></button>
            <span style="width:1px; height:14px; background:#475569;"></span>
            <button type="button" title="Sửa thuộc tính (Click đúp)" onclick="openImageEditModal(currentSelectedImgNode);"><i class="fa-solid fa-pen-to-square"></i> Sửa</button>
            <button type="button" title="Xóa ảnh" onclick="if(currentSelectedImgNode){ currentSelectedImgNode.remove(); deselectCurrentImage(); }" style="color:#FCA5A5;"><i class="fa-solid fa-trash-can"></i></button>
        `;

        overlay.appendChild(toolbar);
        document.body.appendChild(overlay);
        imgResizeOverlay = overlay;
    }

    function removeImageResizeHandles() {
        const overlay = document.getElementById('rteImageOverlayWrapper');
        if (overlay) overlay.remove();
        imgResizeOverlay = null;
    }

    function startDraggingImageHandle(e, img, handlePos) {
        const startX = e.clientX;
        const startY = e.clientY;
        const startWidth = img.offsetWidth;
        const startHeight = img.offsetHeight;
        const aspectRatio = startWidth / startHeight;

        const onMouseMove = (moveEvent) => {
            let deltaX = moveEvent.clientX - startX;
            let deltaY = moveEvent.clientY - startY;

            if (handlePos === 'sw' || handlePos === 'nw') deltaX = -deltaX;
            if (handlePos === 'nw' || handlePos === 'ne') deltaY = -deltaY;

            let newWidth = Math.max(40, startWidth + deltaX);
            let newHeight = Math.round(newWidth / aspectRatio);

            img.style.width = `${newWidth}px`;
            img.style.height = `${newHeight}px`;

            renderImageResizeHandles(img);
        };

        const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }

    // Tự động bỏ chọn hình ảnh khi click bên ngoài
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.rte-content img') && !e.target.closest('#rteImageOverlayWrapper') && !e.target.closest('.math-insert-modal')) {
            deselectCurrentImage();
        }
    });

    // -----------------------------------------------------
    // DOUBLE-CLICK IMAGE EDIT MODAL HANDLERS
    // -----------------------------------------------------
    window.openImageEditModal = function(img) {
        if (!img) img = currentSelectedImgNode;
        if (!img) return;
        window._editingImgNode = img;

        const modal = document.getElementById('imageEditModal');
        if (!modal) return;

        const previewImg = document.getElementById('editModalPreviewImg');
        if (previewImg) previewImg.src = img.src;

        const widthInp = document.getElementById('editImageWidth');
        if (widthInp) widthInp.value = img.style.width || `${img.offsetWidth}px` || '';

        const heightInp = document.getElementById('editImageHeight');
        if (heightInp) heightInp.value = img.style.height || 'auto';

        const alignSel = document.getElementById('editImageAlign');
        if (alignSel) {
            if (img.style.float === 'left') alignSel.value = 'left';
            else if (img.style.float === 'right') alignSel.value = 'right';
            else if (img.style.display === 'inline-block') alignSel.value = 'inline';
            else alignSel.value = 'center';
        }

        const altInp = document.getElementById('editImageAlt');
        if (altInp) altInp.value = img.alt || '';

        modal.classList.add('active');
        modal.onclick = (e) => {
            if (e.target === modal) closeImageEditModal();
        };
    };

    window.closeImageEditModal = function() {
        const modal = document.getElementById('imageEditModal');
        if (modal) {
            modal.classList.remove('active');
            modal.onclick = null;
        }
        window._editingImgNode = null;
    };

    window.applyImageEdits = function() {
        const img = window._editingImgNode;
        if (!img) return;

        const widthVal = document.getElementById('editImageWidth')?.value.trim();
        const heightVal = document.getElementById('editImageHeight')?.value.trim();
        const alignVal = document.getElementById('editImageAlign')?.value || 'center';
        const altVal = document.getElementById('editImageAlt')?.value.trim();

        applyImageStyle(img, widthVal, heightVal, alignVal);
        if (altVal !== undefined) img.alt = altVal;

        closeImageEditModal();
        if (currentSelectedImgNode === img) {
            renderImageResizeHandles(img);
        }
    };

    window.deleteEditingImage = function() {
        const img = window._editingImgNode;
        if (img) {
            img.remove();
            deselectCurrentImage();
        }
        closeImageEditModal();
    };

    // Tự động gắn sự kiện kéo thả cho TẤT CẢ các ảnh có sẵn trong mọi editor
    function bindAllEditorsImageEvents() {
        document.querySelectorAll('.rte-content img').forEach(img => {
            attachImageInteractiveEvents(img);
        });
    }

    // Tự động hỗ trợ dán ảnh (Ctrl+V) trực tiếp vào bất kỳ Rich Text Editor nào
    document.addEventListener('paste', async (e) => {
        const activeEl = document.activeElement;
        if (activeEl && activeEl.classList.contains('rte-content')) {
            const items = (e.clipboardData || e.originalEvent.clipboardData).items;
            for (let item of items) {
                if (item.kind === 'file' && item.type.startsWith('image/')) {
                    e.preventDefault();
                    const file = item.getAsFile();
                    if (!file) continue;

                    const reader = new FileReader();
                    reader.onload = async (event) => {
                        let imageUrl = event.target.result;
                        if (isOnline) {
                            try {
                                const fileName = `paste_img_${Date.now()}.${file.name.split('.').pop() || 'png'}`;
                                const { data } = await supabaseClient.storage.from('documents').upload(`images/${fileName}`, file);
                                if (data) {
                                    const { data: publicData } = supabaseClient.storage.from('documents').getPublicUrl(`images/${fileName}`);
                                    if (publicData.publicUrl) imageUrl = publicData.publicUrl;
                                }
                            } catch (err) {}
                        }
                        const img = document.createElement('img');
                        img.src = imageUrl;
                        applyImageStyle(img, '100%', 'auto', 'center');

                        activeEl.focus();
                        const sel = window.getSelection();
                        if (sel.rangeCount > 0) {
                            const range = sel.getRangeAt(0);
                            range.deleteContents();
                            range.insertNode(img);
                        } else {
                            activeEl.appendChild(img);
                        }
                        attachImageInteractiveEvents(img);
                    };
                    reader.readAsDataURL(file);
                }
            }
        }
    });

    // =====================================================
    // RELOAD & RENDER QUIZ QUESTIONS (2-column)
    // =====================================================

    async function reloadAllQuizQuestions() {
        if (!currentMaterial) return;

        if (isOnline) {
            try {
                const [qRes, mqRes] = await Promise.all([
                    supabaseClient.from('questions').select('*').order('id', { ascending: false }),
                    supabaseClient.from('material_questions').select('*').eq('material_id', currentMaterial.id).order('order_index')
                ]);
                allSourceQuestions = qRes.data || [];
                const mqList = mqRes.data || [];

                selectedQuestions = mqList.map(mq => {
                    const q = allSourceQuestions.find(item => item.id == mq.question_id);
                    return q ? { ...q, order_index: mq.order_index } : null;
                }).filter(Boolean);
            } catch (err) {
                console.error("Lỗi tải câu hỏi:", err);
            }
        }

        // Bổ sung / nâng cấp các câu hỏi lưu local (db_questions & toan_smart_custom_questions)
        try {
            const localQuestions = [
                ...(JSON.parse(localStorage.getItem('db_questions')) || []),
                ...(JSON.parse(localStorage.getItem('toan_smart_custom_questions')) || [])
            ];
            localQuestions.forEach(lq => {
                const existIdx = allSourceQuestions.findIndex(q => q.id == lq.id);
                if (existIdx === -1) {
                    allSourceQuestions.push(lq);
                } else if (lq._localUpdatedAt || (!allSourceQuestions[existIdx].tikz_code && lq.tikz_code)) {
                    allSourceQuestions[existIdx] = { ...allSourceQuestions[existIdx], ...lq };
                }
            });
        } catch (e) {}

        // Bổ sung các câu hỏi đã chọn trong học liệu lưu local
        if (currentMaterial) {
            try {
                const localMq = JSON.parse(localStorage.getItem('toansmart_mq_' + currentMaterial.id)) || [];
                if (localMq.length > 0) {
                    if (selectedQuestions.length === 0) {
                        selectedQuestions = localMq.map((mq, idx) => {
                            const q = allSourceQuestions.find(item => item.id == (mq.id || mq.question_id));
                            return q ? { ...q, order_index: mq.order_index || (idx + 1) } : mq;
                        }).filter(Boolean);
                    } else {
                        // Nếu đã có trên Supabase (nhưng thiếu tikz_code, gợi ý mới lưu local, hoặc thiếu câu mới seed cho NHCH 12111)
                        selectedQuestions = selectedQuestions.map(q => {
                            const loc = localMq.find(m => m.id == q.id) || allSourceQuestions.find(item => item.id == q.id);
                            if (!loc) return q;
                            const needsDiagram = !q.tikz_code && loc.tikz_code;
                            const locHasHints = typeof PedagogicalHints !== 'undefined' && PedagogicalHints.normalizeHints(loc).length > 0;
                            const qHasHints = typeof PedagogicalHints !== 'undefined' && PedagogicalHints.normalizeHints(q).length > 0;
                            if (needsDiagram || (loc._localUpdatedAt && (locHasHints || qHasHints))) {
                                return { ...q, ...loc, order_index: q.order_index };
                            }
                            return q;
                        });
                        if (String(currentMaterial.id) === '12111') {
                            localMq.forEach((mq, idx) => {
                                if (!selectedQuestions.some(q => q.id == mq.id)) {
                                    const q = allSourceQuestions.find(item => item.id == mq.id) || mq;
                                    selectedQuestions.push({ ...q, order_index: idx + 1 });
                                }
                            });
                        }
                    }
                }
            } catch (e) {}
        }

        // Chuẩn hóa định dạng cho Câu #4 (Đúng/Sai) và Câu #5 (Trả lời ngắn)
        if (allSourceQuestions.length > 0) {
            allSourceQuestions = allSourceQuestions.map(q => {
                if (q.id == 4) {
                    return {
                        id: 4,
                        lesson_id: 1001,
                        question_text: "Cho hàm số $y = f(x) = x^3 - 3x^2 + 2$. Xét tính đúng/sai của các phát biểu sau:",
                        options: [
                            "a) Hàm số có tập xác định $D = \\mathbb{R}$.",
                            "b) Đạo hàm của hàm số là $f'(x) = 3x^2 - 6x$.",
                            "c) Hàm số đạt cực đại tại điểm $x = 2$.",
                            "d) Điểm cực tiểu của đồ thị hàm số là $(2; -2)$."
                        ],
                        correct_option: [1, 1, 0, 1],
                        explanation: "<p><strong>Lời giải chi tiết:</strong></p><ul><li>a) $D = \\mathbb{R}$ ➔ <strong>Đúng</strong>.</li><li>b) $f'(x) = 3x^2 - 6x$ ➔ <strong>Đúng</strong>.</li><li>c) Tại $x = 2$ là điểm cực tiểu (không phải cực đại) ➔ <strong>Sai</strong>.</li><li>d) Điểm cực tiểu $(2; -2)$ ➔ <strong>Đúng</strong>.</li></ul>",
                        difficulty: "TH",
                        question_type: "true_false"
                    };
                }
                if (q.id == 5) {
                    return {
                        id: 5,
                        lesson_id: 1211,
                        topic_id: 106,
                        topic_code: "1.6",
                        chuyen_de_id: 1,
                        question_text: "Cho hàm số $y = f(x)$ có đạo hàm $f'(x) = x(x - 1)^2(x + 2)^3$ với mọi $x \\in \\mathbb{R}$. Hỏi hàm số $y = f(x)$ có bao nhiêu điểm cực trị?",
                        options: [],
                        correct_option: "2",
                        explanation: "<p><strong>Lời giải chi tiết:</strong></p><p>Phương trình $f'(x) = 0 \\Leftrightarrow x = 0$, $x = 1$, hoặc $x = -2$.</p><p>- Tại $x = 0$ (nghiệm bội 1): $f'(x)$ đổi dấu.</p><p>- Tại $x = 1$ (nghiệm bội chẵn 2): $f'(x)$ không đổi dấu.</p><p>- Tại $x = -2$ (nghiệm bội lẻ 3): $f'(x)$ đổi dấu.</p><p>Vậy hàm số đã cho có đúng <strong>2</strong> điểm cực trị.</p>",
                        difficulty: "TH",
                        question_type: "short_answer"
                    };
                }
                return q;
            });

            selectedQuestions = selectedQuestions.map(q => {
                const updated = allSourceQuestions.find(item => item.id == q.id);
                return updated ? { ...updated, order_index: q.order_index } : q;
            });
        }

        renderSourceQuestions();
        renderSelectedQuestions();
    }

    function escapeHtml(str) {
        if (str === undefined || str === null) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function renderQuestionHtml(rawHtml) {
        if (!rawHtml) return '';
        let safeHtml = (typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.renderRichHtmlSafe === 'function' && /<[a-z!/]/i.test(rawHtml))
            ? TikZRenderer.renderRichHtmlSafe(rawHtml)
            : String(rawHtml);
        if (typeof katex === 'undefined') return safeHtml;
        const tokens = safeHtml.split(/(<\/?(?:p|div|span|br|strong|em|b|i|u|sub|sup|table|thead|tbody|tr|td|th|ul|ol|li|img|a|svg|path|g|circle|rect|line|text|polygon|polyline|defs|marker|h[1-6]|hr|pre|code|blockquote)\b[^>]*>)/gi);
        return tokens.map((tok, idx) => {
            if (idx % 2 === 1) return tok;
            let s = tok.replace(/\$\$([^$]+)\$\$/g, (match, latex) => {
                try {
                    const normLatex = latex.replace(/\\lim(?!\\limits)\s*_/g, '\\lim\\limits_');
                    return katex.renderToString(normLatex, { displayMode: true, throwOnError: false });
                } catch (e) {
                    return match;
                }
            });
            s = s.replace(/\$([^$]+)\$/g, (match, latex) => {
                try {
                    const normLatex = latex.replace(/\\lim(?!\\limits)\s*_/g, '\\lim\\limits_');
                    return katex.renderToString(normLatex, { displayMode: false, throwOnError: false });
                } catch (e) {
                    return match;
                }
            });
            return s;
        }).join('');
    }

    function resolveQuestionTopic(q) {
        if (!q || typeof MathTopicService === 'undefined') return null;
        if (q.topic_id) {
            const explicit = MathTopicService.getTopicById(q.topic_id);
            if (explicit) return explicit;
        }
        if (q.topic_code) {
            const byCode = MathTopicService.getAllTopics().find(t => String(t.code) === String(q.topic_code));
            if (byCode) return byCode;
        }
        return MathTopicService.autoDetectTopic(q.question_text);
    }

    function renderQuestionBodyWithDiagramHtml(q, extraDiagramOpts = {}) {
        if (!q) return '';
        const text = q.question_text || '';
        const hasVector = Boolean(q.tikz_code || q.svg_code);
        const diagramOpts = {
            tikzCode: q.tikz_code,
            svgCode: q.svg_code,
            fallbackUrl: q.fallback_image_url,
            preferredView: q.preferred_diagram_view || (hasVector ? 'tikz' : 'image'),
            ...extraDiagramOpts
        };
        if (typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.renderQuestionWithDiagram === 'function') {
            return TikZRenderer.renderQuestionWithDiagram(text, (seg) => renderQuestionHtml(seg), diagramOpts);
        }
        return renderQuestionHtml(text);
    }

    function getQuestionTypeBadgeHtml(q) {
        const type = q.question_type || 'multiple_choice';
        if (type === 'true_false') {
            return `<span class="mm-pill" style="background:#F3E8FF; color:#7E22CE;" title="Câu hỏi Đúng / Sai"><i class="fa-solid fa-square-check"></i> Đ/S</span>`;
        } else if (type === 'short_answer') {
            return `<span class="mm-pill" style="background:#FEF3C7; color:#B45309;" title="Câu hỏi Trả lời ngắn"><i class="fa-solid fa-pen"></i> TLN</span>`;
        } else {
            return `<span class="mm-pill" style="background:#E0F2FE; color:#0369A1;" title="Trắc nghiệm 4 phương án"><i class="fa-solid fa-list"></i> TN</span>`;
        }
    }

    function getQuestionAnswerSummaryHtml(q) {
        const type = q.question_type || 'multiple_choice';
        if (type === 'true_false') {
            const arr = Array.isArray(q.correct_option) ? q.correct_option : [1,0,1,0];
            const labels = ['a', 'b', 'c', 'd'];
            const summary = labels.map((l, i) => `${l}:${arr[i] == 1 ? 'Đ' : 'S'}`).join(' ');
            return `<span style="font-size:0.74rem; color:#6D28D9; font-weight:700;">ĐA: ${summary}</span>`;
        } else if (type === 'short_answer') {
            return `<span style="font-size:0.74rem; color:#B45309; font-weight:700;">ĐS: ${q.correct_option || ''}</span>`;
        } else {
            const optIdx = typeof q.correct_option === 'number' ? q.correct_option : parseInt(q.correct_option) || 0;
            const letters = ['A', 'B', 'C', 'D'];
            return `<span style="font-size:0.74rem; color:#475569; font-weight:600;">ĐA: <strong style="color:#0F172A;">${letters[optIdx] || 'A'}</strong></span>`;
        }
    }

    let isMergeFamilyMode = false;
    let mergeSelectedMasterIds = [];

    function escapeAttrHtml(str) {
        if (str === undefined || str === null) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getResolvedFamilyMeta(q) {
        if (typeof QuestionFamilyEngine !== 'undefined' && typeof QuestionFamilyEngine.getFamilyMeta === 'function') {
            return QuestionFamilyEngine.getFamilyMeta(q);
        }
        return {
            title: q?.family_title || q?.family_label || '',
            description: q?.family_description || '',
            source: 'rule'
        };
    }

    function getFamilyButtonTooltip(q, vCount) {
        const meta = getResolvedFamilyMeta(q);
        let tip = `Quản lý Question Family (${vCount} biến thể)`;
        if (meta && meta.title) {
            tip += `\n${meta.title}`;
            if (meta.description) tip += ` · ${meta.description}`;
        }
        return escapeAttrHtml(tip);
    }

    function renderFamilyMetaChipHtml() {
        return '';
    }

    function updateMergeActionBarUI() {
        const bar = document.getElementById('mergeFamilyActionBar');
        const txt = document.getElementById('mergeFamilyCountText');
        const execBtn = document.getElementById('btnExecuteMergeFamilies');
        const toggleBtn = document.getElementById('btnToggleMergeFamilyMode');
        if (toggleBtn) {
            toggleBtn.style.background = isMergeFamilyMode ? '#4F46E5' : '#FFFFFF';
            toggleBtn.style.color = isMergeFamilyMode ? '#FFFFFF' : '#4F46E5';
        }
        if (!bar) return;
        bar.style.display = isMergeFamilyMode ? 'flex' : 'none';
        if (txt) {
            txt.textContent = mergeSelectedMasterIds.length >= 2
                ? `Đã chọn ${mergeSelectedMasterIds.length} nhóm → gộp tất cả vào Master #${mergeSelectedMasterIds[0]}`
                : 'Chọn từ 2 câu Master bên dưới để gộp thành 1 Family (nhóm chọn đầu tiên làm Master)';
        }
        if (execBtn) {
            const ready = mergeSelectedMasterIds.length >= 2;
            execBtn.disabled = !ready;
            execBtn.style.opacity = ready ? '1' : '0.5';
            execBtn.style.cursor = ready ? 'pointer' : 'not-allowed';
            execBtn.textContent = ready ? `Gộp ${mergeSelectedMasterIds.length} nhóm` : 'Gộp nhóm đã chọn';
        }
    }

    window.toggleMergeFamilyMode = function() {
        isMergeFamilyMode = !isMergeFamilyMode;
        mergeSelectedMasterIds = [];
        renderSourceQuestions();
    };

    window.toggleMergeMasterCheckbox = function(masterId, checked) {
        const idStr = String(masterId);
        if (checked) {
            if (!mergeSelectedMasterIds.some(x => String(x) === idStr)) {
                mergeSelectedMasterIds.push(masterId);
            }
        } else {
            mergeSelectedMasterIds = mergeSelectedMasterIds.filter(x => String(x) !== idStr);
        }
        updateMergeActionBarUI();
    };

    window.toggleMissingVariantFilter = function() {
        const sel = document.getElementById('qbFilterVariantStatus');
        if (!sel) return;
        sel.value = sel.value === 'missing' ? '' : 'missing';
        renderSourceQuestions();
    };

    window.toggleMoveQuestionTopicPicker = function(qId) {
        const picker = document.getElementById(`move_topic_picker_${qId}`);
        const sel = document.getElementById(`move_topic_select_${qId}`);
        if (!picker || !sel) return;
        const willOpen = (picker.style.display === 'none' || !picker.style.display);
        if (willOpen && typeof MathTopicService !== 'undefined') {
            const q = allSourceQuestions.find(item => String(item.id) === String(qId)) || selectedQuestions.find(item => String(item.id) === String(qId));
            const curTopic = resolveQuestionTopic(q);
            const curTopicId = curTopic ? String(curTopic.id) : '';
            const allCds = MathTopicService.getAllChuyenDe() || [];
            sel.innerHTML = allCds.map(cd => {
                const topics = MathTopicService.getTopicsByChuyenDe(cd.id) || [];
                if (topics.length === 0) return '';
                return `<optgroup label="${escapeHtml(cd.short_name || cd.name)}">` +
                    topics.map(t => `<option value="${t.id}" ${String(t.id) === curTopicId ? 'selected' : ''}>Dạng ${t.code}: ${escapeHtml(t.name)}</option>`).join('') +
                    '</optgroup>';
            }).join('');
        }
        picker.style.display = willOpen ? 'flex' : 'none';
    };

    window.confirmMoveQuestionTopic = async function(qId) {
        if (typeof MathTopicService === 'undefined') return;
        const sel = document.getElementById(`move_topic_select_${qId}`);
        const targetTopicId = sel?.value;
        if (!targetTopicId) return;

        const targetTopic = MathTopicService.getTopicById(targetTopicId);
        if (!targetTopic) return;

        const q = allSourceQuestions.find(item => String(item.id) === String(qId)) || selectedQuestions.find(item => String(item.id) === String(qId));
        if (!q) return;

        const bankMaterials = [
            ...cachedMaterials,
            ...(typeof QuestionBankSeed !== 'undefined' && typeof QuestionBankSeed.getBankMaterials === 'function' ? QuestionBankSeed.getBankMaterials() : [])
        ];
        const targetMat = bankMaterials.find(m =>
            (m.topic_id && String(m.topic_id) === String(targetTopic.id)) ||
            (m.topic_code && String(m.topic_code) === String(targetTopic.code))
        ) || null;

        const patch = {
            topic_id: targetTopic.id,
            topic_code: targetTopic.code,
            chuyen_de_id: targetTopic.chuyen_de_id,
            _localUpdatedAt: Date.now()
        };
        if (targetMat) {
            patch.material_id = targetMat.id;
            patch.lesson_id = targetMat.lesson_id;
        }

        // Cập nhật Master trong RAM
        [allSourceQuestions, selectedQuestions].forEach(list => {
            const idx = list.findIndex(item => String(item.id) === String(qId));
            if (idx !== -1) Object.assign(list[idx], patch);
        });
        const updatedMaster = allSourceQuestions.find(item => String(item.id) === String(qId)) || { ...q, ...patch };

        // Lưu localStorage (db_questions, toan_smart_custom_questions)
        const syncArr = (key, insertIfMissing) => {
            try {
                const arr = JSON.parse(localStorage.getItem(key) || '[]');
                if (!Array.isArray(arr)) return;
                const idx = arr.findIndex(item => String(item.id) === String(qId));
                if (idx >= 0) arr[idx] = { ...arr[idx], ...updatedMaster };
                else if (insertIfMissing) arr.unshift(updatedMaster);
                else return;
                localStorage.setItem(key, JSON.stringify(arr));
            } catch (e) {}
        };
        syncArr('db_questions', true);
        syncArr('toan_smart_custom_questions', false);

        // Nếu đang xem trực tiếp 1 học liệu Dạng (VD: Dạng 1.1) và chuyển sang Dạng khác: gỡ khỏi Dạng cũ & gắn vào Dạng mới nếu có
        const isCurrentTopicMaterial = currentMaterial && (currentMaterial.topic_id || currentMaterial.topic_code);
        if (isCurrentTopicMaterial && String(currentMaterial.topic_id || '') !== String(targetTopic.id)) {
            selectedQuestions = selectedQuestions.filter(item => String(item.id) !== String(qId));
            try {
                localStorage.setItem('toansmart_mq_' + currentMaterial.id, JSON.stringify(selectedQuestions));
            } catch (e) {}
            currentMaterial.content = JSON.stringify(selectedQuestions);
            if (isOnline && supabaseClient) {
                try {
                    await supabaseClient.from('materials').update({ content: currentMaterial.content }).eq('id', currentMaterial.id);
                    await supabaseClient.from('material_questions').delete().eq('material_id', currentMaterial.id).eq('question_id', parseInt(qId));
                } catch (e) {}
            }
        }
        if (targetMat && (!currentMaterial || String(targetMat.id) !== String(currentMaterial.id))) {
            try {
                const targetMqKey = 'toansmart_mq_' + targetMat.id;
                const targetList = JSON.parse(localStorage.getItem(targetMqKey) || '[]');
                if (Array.isArray(targetList) && !targetList.some(item => String(item.id) === String(qId))) {
                    targetList.push({ ...updatedMaster, order_index: targetList.length + 1 });
                    localStorage.setItem(targetMqKey, JSON.stringify(targetList));
                }
            } catch (e) {}
        }

        // Cập nhật tất cả Biến thể trong cùng Question Family sang Dạng mới
        if (typeof QuestionFamilyEngine !== 'undefined') {
            try {
                const variants = await QuestionFamilyEngine.getVariants(qId);
                variants.forEach(v => QuestionFamilyEngine.updateVariant(qId, v.id, patch));
            } catch (e) {}
        }

        if (isOnline && supabaseClient) {
            try {
                const dbPatch = { topic_id: targetTopic.id, topic_code: targetTopic.code, chuyen_de_id: targetTopic.chuyen_de_id };
                if (targetMat && targetMat.lesson_id) dbPatch.lesson_id = targetMat.lesson_id;
                await supabaseClient.from('questions').update(dbPatch).eq('id', parseInt(qId));
            } catch (err) {
                console.warn('Cập nhật topic Supabase:', err.message);
            }
        }

        const picker = document.getElementById(`move_topic_picker_${qId}`);
        if (picker) picker.style.display = 'none';
        renderSourceQuestions();
        renderSelectedQuestions();
    };

    window.deleteQuestion = async function(qId) {
        const vCount = typeof getVariantCountForQuestion === 'function' ? getVariantCountForQuestion(qId) : 0;
        const msg = `Bạn có chắc muốn xóa vĩnh viễn câu hỏi #${qId}${vCount > 0 ? ` (cùng ${vCount} biến thể trong Family)` : ''} khỏi ngân hàng câu hỏi?`;
        if (!confirm(msg)) return;

        allQuestions = allQuestions.filter(item => String(item.id) !== String(qId));
        selectedQuestions = selectedQuestions.filter(item => String(item.id) !== String(qId));

        try {
            if (currentMaterial && currentMaterial.id) {
                localStorage.setItem('toansmart_mq_' + currentMaterial.id, JSON.stringify(selectedQuestions));
            }
            const dbQs = JSON.parse(localStorage.getItem('db_questions') || '[]');
            if (Array.isArray(dbQs) && dbQs.length > 0) {
                localStorage.setItem('db_questions', JSON.stringify(dbQs.filter(q => String(q.id) !== String(qId))));
            }
            const famMap = JSON.parse(localStorage.getItem('toansmart_question_families') || '{}');
            if (famMap && typeof famMap === 'object' && famMap[String(qId)]) {
                delete famMap[String(qId)];
                localStorage.setItem('toansmart_question_families', JSON.stringify(famMap));
                if (window.QuestionFamilyEngine && typeof window.QuestionFamilyEngine.loadLocalCache === 'function') {
                    window.QuestionFamilyEngine.loadLocalCache();
                }
            }
            const deletedIds = JSON.parse(localStorage.getItem('toansmart_deleted_question_ids') || '[]');
            const idStr = String(qId);
            if (!deletedIds.map(String).includes(idStr)) {
                deletedIds.push(idStr);
                localStorage.setItem('toansmart_deleted_question_ids', JSON.stringify(deletedIds));
            }
        } catch (e) {}

        if (isOnline && typeof supabaseClient !== 'undefined' && supabaseClient) {
            try {
                if (currentMaterial && currentMaterial.id) {
                    await supabaseClient.from('material_questions').delete().eq('material_id', currentMaterial.id).eq('question_id', qId);
                }
                await supabaseClient.from('questions').delete().eq('id', qId);
            } catch (e) {}
        }

        renderSourceQuestions();
        renderSelectedQuestions();
    };

    window.executeMergeSelectedFamilies = async function() {
        if (mergeSelectedMasterIds.length < 2 || typeof QuestionFamilyEngine === 'undefined') return;
        const targetId = mergeSelectedMasterIds[0];
        const targetMaster = allSourceQuestions.find(q => String(q.id) === String(targetId));
        const otherMasters = mergeSelectedMasterIds.slice(1)
            .map(id => allSourceQuestions.find(q => String(q.id) === String(id)))
            .filter(Boolean);
        if (!targetMaster || otherMasters.length === 0) return;

        const targetMeta = getResolvedFamilyMeta(targetMaster);
        if (!confirm(`Gộp ${otherMasters.length + 1} nhóm Master vào Master #${targetMaster.id} ("${targetMeta.title}")? Các câu Master còn lại sẽ trở thành Biến thể trong nhóm này.`)) {
            return;
        }

        const res = await QuestionFamilyEngine.mergeMastersIntoFamily(targetMaster, otherMasters);
        if (!res) return;

        const mergedSet = new Set(res.mergedMasterIds.map(String));
        allSourceQuestions = allSourceQuestions.filter(q => !mergedSet.has(String(q.id)));
        selectedQuestions = selectedQuestions.filter(q => !mergedSet.has(String(q.id)));
        const idxSrc = allSourceQuestions.findIndex(q => String(q.id) === String(targetMaster.id));
        if (idxSrc !== -1) allSourceQuestions[idxSrc].variant_count = res.totalVariants;
        const idxSel = selectedQuestions.findIndex(q => String(q.id) === String(targetMaster.id));
        if (idxSel !== -1) selectedQuestions[idxSel].variant_count = res.totalVariants;

        isMergeFamilyMode = false;
        mergeSelectedMasterIds = [];
        renderSourceQuestions();
        renderSelectedQuestions();
        alert(`🎉 Đã gộp thành công! Master #${targetMaster.id} hiện có ${res.totalVariants} biến thể.`);
    };

    const collapsedClusterKeys = new Set();
    window.toggleSourceCluster = function(clusterKey) {
        if (collapsedClusterKeys.has(clusterKey)) collapsedClusterKeys.delete(clusterKey);
        else collapsedClusterKeys.add(clusterKey);
        renderSourceQuestions();
    };

    function renderSourceQuestions() {
        const container = document.getElementById('sourceList');
        const countBadge = document.getElementById('sourceCount');
        if (!container) return;

        const selectedIds = new Set(selectedQuestions.map(q => q.id));
        
        // Lấy điều kiện lọc từ thanh công cụ Cột trái
        const filterChuyenDe = document.getElementById('qbFilterChuyenDe')?.value;
        const filterTopic = document.getElementById('qbFilterTopic')?.value;
        const filterDiff = document.getElementById('qbFilterDifficulty')?.value;
        const filterType = document.getElementById('qbFilterType')?.value;
        const filterFamilySearch = (document.getElementById('qbFilterFamilySearch')?.value || '').trim().toLowerCase();
        const filterVariantStatus = document.getElementById('qbFilterVariantStatus')?.value || '';
        
        let topicFiltered = allSourceQuestions.filter(q => q && q.is_master !== false);

        if (filterTopic) {
            topicFiltered = topicFiltered.filter(q => {
                if (q.topic_id) return String(q.topic_id) === String(filterTopic);
                const autoT = (typeof MathTopicService !== 'undefined') ? MathTopicService.autoDetectTopic(q.question_text) : null;
                return autoT && (String(autoT.id) === String(filterTopic) || String(autoT.code) === String(filterTopic));
            });
        } else if (filterChuyenDe) {
            topicFiltered = topicFiltered.filter(q => {
                if (q.chuyen_de_id) return String(q.chuyen_de_id) === String(filterChuyenDe);
                const autoT = (typeof MathTopicService !== 'undefined') ? MathTopicService.autoDetectTopic(q.question_text) : null;
                return autoT && String(autoT.chuyen_de_id) === String(filterChuyenDe);
            });
        }

        if (filterDiff) {
            topicFiltered = topicFiltered.filter(q => (q.difficulty || 'NB').toUpperCase() === filterDiff.toUpperCase());
        }

        if (filterType) {
            topicFiltered = topicFiltered.filter(q => (q.question_type || 'multiple_choice') === filterType);
        }

        // Thống kê độ phủ Family của bộ câu hỏi đang lọc theo Chuyên đề / Dạng
        const covBar = document.getElementById('familyCoverageBar');
        if (covBar) {
            const totalFam = topicFiltered.length;
            const totalQ = topicFiltered.reduce((sum, item) => sum + 1 + getQuestionVariantCount(item), 0);
            const missingFam = topicFiltered.filter(item => getQuestionVariantCount(item) === 0).length;
            const isMissingActive = filterVariantStatus === 'missing';
            covBar.innerHTML = `
                <span><i class="fa-solid fa-layer-group" style="color:#4F46E5;"></i> <b>${totalFam}</b> Family • <b>${totalQ}</b> câu (Master + biến thể)</span>
                <button type="button" onclick="toggleMissingVariantFilter()" style="padding:3px 9px; font-size:0.74rem; font-weight:700; border-radius:999px; cursor:pointer; border:1px solid ${isMissingActive ? '#4F46E5' : (missingFam > 0 ? '#FCD34D' : '#CBD5E1')}; background:${isMissingActive ? '#4F46E5' : (missingFam > 0 ? '#FEF3C7' : '#FFFFFF')}; color:${isMissingActive ? '#FFFFFF' : (missingFam > 0 ? '#92400E' : '#475569')};" title="Nhấn để lọc nhanh các nhóm chưa có biến thể">
                    ${missingFam} Family thiếu biến thể (0)
                </button>
            `;
        }

        let available = [...topicFiltered];

        if (filterVariantStatus === 'missing') {
            available = available.filter(q => getQuestionVariantCount(q) === 0);
        } else if (filterVariantStatus === 'has_variants') {
            available = available.filter(q => getQuestionVariantCount(q) > 0);
        }

        if (filterFamilySearch) {
            available = available.filter(q => {
                const meta = getResolvedFamilyMeta(q);
                const haystack = `${q.cluster_title || ''} ${q.cluster_description || ''} ${q.cluster_key || ''} ${meta.title || ''} ${meta.description || ''} ${q.question_text || ''} ${q.skill_tag || ''} #${q.id}`.toLowerCase();
                return haystack.includes(filterFamilySearch);
            });
        }

        updateMergeActionBarUI();

        if (countBadge) countBadge.textContent = `${available.length} Family`;

        if (available.length === 0) {
            container.innerHTML = `
                <div style="background: #FFFFFF; border: 1.5px dashed #CBD5E1; border-radius: 12px; padding: 36px 20px; text-align: center; color: #64748B;">
                    <i class="fa-solid fa-filter-circle-xmark" style="font-size: 2rem; color: #CBD5E1; margin-bottom: 10px;"></i>
                    <h5 style="margin: 0 0 6px 0; font-size: 1rem; color: #1E293B;">Không tìm thấy Family phù hợp</h5>
                    <p style="margin: 0; font-size: 0.85rem;">Hãy đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc Chuyên đề / Biến thể.</p>
                </div>
            `;
            return;
        }

        const renderSourceCard = (q) => {
            const isSelected = selectedIds.has(q.id);
            const detectedTopic = resolveQuestionTopic(q);
            const vCount = getQuestionVariantCount(q);
            const isMergeChecked = mergeSelectedMasterIds.some(id => String(id) === String(q.id));
            const cardKey = `src_${q.id}`;
            const isExpanded = expandedCardKeys.has(cardKey);

            return `
                <div class="q-card ${isSelected ? 'selected-item' : ''} ${isExpanded ? 'is-expanded' : ''}" style="${isMergeChecked ? 'border-color:#6366F1; box-shadow:0 0 0 2px rgba(99,102,241,0.18);' : ''}" ondblclick="editQuestion(${q.id})">
                    <div class="q-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px;">
                        <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
                            ${isMergeFamilyMode ? `<input type="checkbox" ${isMergeChecked ? 'checked' : ''} onclick="event.stopPropagation();" onchange="toggleMergeMasterCheckbox(${q.id}, this.checked)" style="width:15px; height:15px; accent-color:#4F46E5; cursor:pointer;" title="Chọn để gộp Family">` : ''}
                            <span class="q-id">#${q.id}</span>
                            <span class="diff-badge diff-${q.difficulty ? q.difficulty.toLowerCase() : 'nb'}" style="font-size:0.68rem; padding:1px 6px;">${q.difficulty || 'NB'}</span>
                            ${getQuestionTypeBadgeHtml(q)}
                            ${renderHintCountBadgeHtml(q)}
                            ${detectedTopic ? `
                                <span class="mm-pill" style="background:#EEF2FF; color:#4338CA; border:1px solid #C7D2FE;" title="Dạng ${detectedTopic.code}: ${escapeAttrHtml(detectedTopic.name || '')}">
                                    ${detectedTopic.code}
                                </span>
                            ` : ''}
                        </div>
                        <div style="display:flex; gap:4px; align-items:center;">
                            <button type="button" class="mm-icon-btn mm-expand-btn" onclick="toggleSingleCardExpand('${cardKey}', event)" title="${isExpanded ? 'Thu gọn thẻ câu hỏi' : 'Xem đầy đủ nội dung câu hỏi'}">
                                <i class="fa-solid ${isExpanded ? 'fa-chevron-up' : 'fa-chevron-down'}"></i> ${isExpanded ? 'Thu gọn' : 'Mở rộng'}
                            </button>
                            <button type="button" class="mm-icon-btn" onclick="previewQuestion(event, ${q.id})" title="Xem thử câu hỏi">
                                <i class="fa-solid fa-eye"></i>
                            </button>
                        </div>
                    </div>
                    <div class="q-text">${renderQuestionBodyWithDiagramHtml(q)}</div>
                    <div class="q-footer">
                        <div class="q-badges">
                            ${getQuestionAnswerSummaryHtml(q)}
                        </div>
                        <div class="q-actions" style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
                            <button type="button" class="mm-icon-btn ${vCount > 0 ? 'family-has' : 'family-empty'}" onclick="openQuestionFamilyModal(event, ${q.id})" title="${getFamilyButtonTooltip(q, vCount)}">
                                <i class="fa-solid fa-layer-group"></i> <span class="v-count-${q.id}">${vCount}</span>
                            </button>
                            <button type="button" class="mm-icon-btn" onclick="toggleMoveQuestionTopicPicker(${q.id})" title="Chuyển câu hỏi (và nhóm biến thể) sang Dạng toán khác">
                                <i class="fa-solid fa-folder-tree"></i>
                            </button>
                            <button type="button" class="mm-icon-btn" onclick="editQuestion(${q.id})" title="Chỉnh sửa câu hỏi">
                                <i class="fa-solid fa-pen-to-square"></i> Sửa
                            </button>
                            <button type="button" class="mm-icon-btn danger" onclick="deleteQuestion(${q.id})" title="Xóa vĩnh viễn câu hỏi khỏi ngân hàng">
                                <i class="fa-solid fa-trash-can"></i> Xóa
                            </button>
                            ${isSelected ? `
                                <button type="button" class="mm-icon-btn danger" onclick="toggleSelectQuestion(${q.id}, false)" title="Gỡ khỏi đề">
                                    <i class="fa-solid fa-minus"></i> Gỡ
                                </button>
                            ` : `
                                <button type="button" class="mm-icon-btn primary" onclick="toggleSelectQuestion(${q.id}, true)" title="Thêm vào đề">
                                    <i class="fa-solid fa-plus"></i> Thêm
                                </button>
                            `}
                        </div>
                    </div>
                    <div id="move_topic_picker_${q.id}" style="display:none; margin-top:8px; background:#F8FAFC; border:1px solid #C7D2FE; border-radius:8px; padding:8px 10px; gap:6px; align-items:center; flex-wrap:wrap;">
                        <span style="font-size:0.76rem; font-weight:700; color:#4338CA;"><i class="fa-solid fa-share"></i> Sang dạng:</span>
                        <select id="move_topic_select_${q.id}" style="flex:1; min-width:210px; padding:5px 8px; font-size:0.78rem; border:1px solid #CBD5E1; border-radius:6px; background:#FFFFFF;"></select>
                        <button type="button" onclick="confirmMoveQuestionTopic(${q.id})" style="padding:5px 12px; font-size:0.76rem; font-weight:700; border-radius:6px; border:none; background:#4F46E5; color:#FFFFFF; cursor:pointer;">Chuyển</button>
                        <button type="button" onclick="document.getElementById('move_topic_picker_${q.id}').style.display='none'" style="padding:5px 9px; font-size:0.76rem; border-radius:6px; border:1px solid #CBD5E1; background:#FFFFFF; color:#475569; cursor:pointer;">Hủy</button>
                    </div>
                </div>
            `;
        };

        const diffRank = { NB: 1, TH: 2, VD: 3, VDC: 4 };
        const typeRank = { multiple_choice: 1, true_false: 2, short_answer: 3 };
        const cmpPedagogy = (a, b) => {
            const da = diffRank[String(a.difficulty || '').toUpperCase()] || 9;
            const db = diffRank[String(b.difficulty || '').toUpperCase()] || 9;
            if (da !== db) return da - db;
            const ta = typeRank[a.question_type] || 9;
            const tb = typeRank[b.question_type] || 9;
            if (ta !== tb) return ta - tb;
            const fa = Number.isFinite(Number(a.family_order)) ? Number(a.family_order) : 999;
            const fb = Number.isFinite(Number(b.family_order)) ? Number(b.family_order) : 999;
            if (fa !== fb) return fa - fb;
            return (Number(a.id) || 0) - (Number(b.id) || 0);
        };

        const hasClusters = available.some(q => q.cluster_key);
        if (!hasClusters) {
            available.sort(cmpPedagogy);
            container.innerHTML = available.map(renderSourceCard).join('');
            return;
        }

        const clusterMap = new Map();
        available.forEach(q => {
            const ck = q.cluster_key || '__other__';
            if (!clusterMap.has(ck)) {
                clusterMap.set(ck, {
                    key: ck,
                    title: q.cluster_title || 'Chùm câu hỏi khác',
                    description: q.cluster_description || '',
                    items: []
                });
            }
            clusterMap.get(ck).items.push(q);
        });
        const clusters = Array.from(clusterMap.values());
        clusters.forEach(cl => cl.items.sort(cmpPedagogy));
        clusters.sort((ca, cb) => {
            const statsOf = (items, key) => {
                const rs = items.map(x => diffRank[String(x.difficulty || '').toUpperCase()] || 9);
                const trs = items.map(x => typeRank[x.question_type] || 9);
                return {
                    minR: Math.min(...rs),
                    avgR: rs.reduce((s, v) => s + v, 0) / rs.length,
                    maxR: Math.max(...rs),
                    minT: Math.min(...trs),
                    isOther: key === '__other__' ? 1 : 0,
                    clOrder: Math.min(...items.map(x => Number.isFinite(Number(x.cluster_order)) ? Number(x.cluster_order) : 999)),
                    firstId: Number(items[0]?.id) || 0
                };
            };
            const sa = statsOf(ca.items, ca.key);
            const sb = statsOf(cb.items, cb.key);
            if (sa.minR !== sb.minR) return sa.minR - sb.minR;
            if (Math.abs(sa.avgR - sb.avgR) > 1e-6) return sa.avgR - sb.avgR;
            if (sa.maxR !== sb.maxR) return sa.maxR - sb.maxR;
            if (sa.minT !== sb.minT) return sa.minT - sb.minT;
            if (sa.isOther !== sb.isOther) return sa.isOther - sb.isOther;
            if (sa.clOrder !== sb.clOrder) return sa.clOrder - sb.clOrder;
            return sa.firstId - sb.firstId;
        });
        if (countBadge) {
            const totalWithVars = available.reduce((acc, q) => acc + 1 + getQuestionVariantCount(q), 0);
            countBadge.textContent = `${clusters.length} Chùm • ${available.length} Family (${totalWithVars} câu)`;
        }

        container.innerHTML = clusters.map(cl => {
            const isCollapsed = filterFamilySearch ? false : collapsedClusterKeys.has(cl.key);
            const clTotalQ = cl.items.reduce((acc, q) => acc + 1 + getQuestionVariantCount(q), 0);
            const safeKey = cl.key.replace(/'/g, "\\'");
            return `
                <div class="source-cluster-group" style="margin-bottom:14px; border:1.5px solid #E2E8F0; border-radius:12px; background:#F8FAFC; overflow:hidden;">
                    <div onclick="toggleSourceCluster('${safeKey}')" style="padding:10px 14px; background:linear-gradient(135deg, #EEF2FF 0%, #F8FAFC 100%); border-bottom:${isCollapsed ? 'none' : '1px solid #E2E8F0'}; cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:10px;">
                        <div style="min-width:0; flex:1;">
                            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                <i class="fa-solid ${isCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}" style="color:#4F46E5; font-size:0.8rem;"></i>
                                <span style="font-weight:800; color:#1E293B; font-size:0.9rem;"><i class="fa-solid fa-cubes" style="color:#4F46E5; margin-right:5px;"></i>${cl.title}</span>
                            </div>
                            ${cl.description ? `<div style="font-size:0.78rem; color:#64748B; margin-top:3px; padding-left:18px;">${cl.description}</div>` : ''}
                        </div>
                        <span style="flex-shrink:0; background:#FFFFFF; color:#4338CA; border:1px solid #C7D2FE; padding:3px 10px; border-radius:999px; font-size:0.75rem; font-weight:700;">
                            ${cl.items.length} Family • ${clTotalQ} câu
                        </span>
                    </div>
                    ${isCollapsed ? '' : `<div style="padding:10px; display:flex; flex-direction:column; gap:10px;">${cl.items.map(renderSourceCard).join('')}</div>`}
                </div>
            `;
        }).join('');
    }

    function renderSelectedQuestions() {
        const container = document.getElementById('selectedList');
        const countBadge = document.getElementById('selectedCount');
        if (!container) return;

        if (countBadge) countBadge.textContent = `${selectedQuestions.length} câu hỏi`;

        const statsEl = document.getElementById('selectedStats');
        if (statsEl) {
            const mcCount = selectedQuestions.filter(q => !q.question_type || q.question_type === 'multiple_choice').length;
            const tfCount = selectedQuestions.filter(q => q.question_type === 'true_false').length;
            const saCount = selectedQuestions.filter(q => q.question_type === 'short_answer').length;
            statsEl.innerHTML = `<strong>${selectedQuestions.length} câu trong đề:</strong> ${mcCount} Trắc nghiệm | ${tfCount} Đúng/Sai | ${saCount} Trả lời ngắn`;
        }

        container.innerHTML = selectedQuestions.map((q, idx) => {
            const detectedTopic = resolveQuestionTopic(q);
            const vCount = getQuestionVariantCount(q);
            const cardKey = `sel_${q.id}`;
            const isExpanded = expandedCardKeys.has(cardKey);

            return `
                <div class="q-card selected-item ${isExpanded ? 'is-expanded' : ''}" data-q-id="${q.id}" ondblclick="editQuestion(${q.id})">
                    <div class="q-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px;">
                        <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
                            <span class="drag-handle" title="Kéo để sắp xếp thứ tự"><i class="fa-solid fa-grip-vertical"></i></span>
                            <span class="q-id" style="color: var(--accent-color);">Câu ${idx + 1}</span>
                            <span style="font-size:0.7rem; color:#64748B;">#${q.id}</span>
                            <span class="diff-badge diff-${q.difficulty ? q.difficulty.toLowerCase() : 'nb'}" style="font-size:0.68rem; padding:1px 6px;">${q.difficulty || 'NB'}</span>
                            ${getQuestionTypeBadgeHtml(q)}
                            ${renderHintCountBadgeHtml(q)}
                            ${detectedTopic ? `
                                <span class="mm-pill" style="background:#EEF2FF; color:#4338CA; border:1px solid #C7D2FE;" title="Dạng ${detectedTopic.code}: ${escapeAttrHtml(detectedTopic.name || '')}">
                                    ${detectedTopic.code}
                                </span>
                            ` : ''}
                        </div>
                        <div style="display:flex; gap:4px; align-items:center;">
                            <button type="button" class="mm-icon-btn mm-expand-btn" onclick="toggleSingleCardExpand('${cardKey}', event)" title="${isExpanded ? 'Thu gọn thẻ câu hỏi' : 'Xem đầy đủ nội dung câu hỏi'}">
                                <i class="fa-solid ${isExpanded ? 'fa-chevron-up' : 'fa-chevron-down'}"></i> ${isExpanded ? 'Thu gọn' : 'Mở rộng'}
                            </button>
                            <button type="button" class="mm-icon-btn" onclick="previewQuestion(event, ${q.id})" title="Xem thử câu hỏi">
                                <i class="fa-solid fa-eye"></i>
                            </button>
                        </div>
                    </div>
                    <div class="q-text">${renderQuestionBodyWithDiagramHtml(q)}</div>
                    <div class="q-footer">
                        <div>${getQuestionAnswerSummaryHtml(q)}</div>
                        <div style="display:flex; gap:5px; align-items:center;">
                            <button type="button" class="mm-icon-btn ${vCount > 0 ? 'family-has' : 'family-empty'}" onclick="openQuestionFamilyModal(event, ${q.id})" title="${getFamilyButtonTooltip(q, vCount)}">
                                <i class="fa-solid fa-layer-group"></i> <span class="v-count-${q.id}">${vCount}</span>
                            </button>
                            <button type="button" class="mm-icon-btn" onclick="editQuestion(${q.id})" title="Chỉnh sửa câu hỏi">
                                <i class="fa-solid fa-pen-to-square"></i> Sửa
                            </button>
                            <button type="button" class="mm-icon-btn danger" onclick="deleteQuestion(${q.id})" title="Xóa vĩnh viễn câu hỏi khỏi ngân hàng">
                                <i class="fa-solid fa-trash-can"></i> Xóa
                            </button>
                            <button type="button" class="mm-icon-btn danger" onclick="toggleSelectQuestion(${q.id}, false)" title="Gỡ khỏi đề">
                                <i class="fa-solid fa-minus"></i> Gỡ
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        // Kích hoạt Sortable kéo thả thứ tự
        if (window.Sortable) {
            new Sortable(container, {
                handle: '.drag-handle',
                animation: 150,
                onEnd: async () => {
                    const cards = Array.from(container.querySelectorAll('.q-card'));
                    const newSelected = cards.map((card, index) => {
                        const qId = parseInt(card.getAttribute('data-q-id'));
                        const q = selectedQuestions.find(item => item.id == qId);
                        return q ? { ...q, order_index: index + 1 } : null;
                    }).filter(Boolean);

                    selectedQuestions = newSelected;
                    try {
                        localStorage.setItem('toansmart_mq_' + currentMaterial.id, JSON.stringify(selectedQuestions));
                    } catch (e) {}
                    if (isOnline && currentMaterial) {
                        try {
                            await supabaseClient.from('material_questions').delete().eq('material_id', currentMaterial.id);
                            const newMq = selectedQuestions.map((q, idx) => ({
                                material_id: currentMaterial.id,
                                question_id: q.id,
                                order_index: idx + 1
                            }));
                            await supabaseClient.from('material_questions').insert(newMq);
                        } catch (e) {
                            console.warn("Lỗi đồng bộ thứ tự vào Supabase:", e);
                        }
                    }
                    renderSelectedQuestions();
                }
            });
        }
    }

    window.toggleSelectQuestion = async function(qId, shouldAdd) {
        if (!currentMaterial) return;
        if (shouldAdd) {
            const q = allSourceQuestions.find(item => item.id == qId);
            if (q && !selectedQuestions.some(item => item.id == qId)) {
                selectedQuestions.push({ ...q, order_index: selectedQuestions.length + 1 });
                if (isOnline) {
                    try {
                        await supabaseClient.from('material_questions').insert([{
                            material_id: currentMaterial.id,
                            question_id: qId,
                            order_index: selectedQuestions.length
                        }]);
                    } catch (e) {}
                }
            }
        } else {
            selectedQuestions = selectedQuestions.filter(item => item.id != qId);
            if (isOnline) {
                try {
                    await supabaseClient.from('material_questions').delete().eq('material_id', currentMaterial.id).eq('question_id', qId);
                } catch (e) {}
            }
        }
        try {
            localStorage.setItem('toansmart_mq_' + currentMaterial.id, JSON.stringify(selectedQuestions));
        } catch (e) {}
        renderSourceQuestions();
        renderSelectedQuestions();
    };

    window.deleteQuestion = async function(qId) {
        const vCount = typeof getVariantCountForQuestion === 'function' ? getVariantCountForQuestion(qId) : 0;
        const msg = `Bạn có chắc muốn xóa vĩnh viễn câu hỏi #${qId}${vCount > 0 ? ` (cùng ${vCount} biến thể trong Family)` : ''} khỏi ngân hàng câu hỏi?`;
        if (!confirm(msg)) return;

        allQuestions = allQuestions.filter(item => String(item.id) !== String(qId));
        selectedQuestions = selectedQuestions.filter(item => String(item.id) !== String(qId));

        try {
            if (currentMaterial && currentMaterial.id) {
                localStorage.setItem('toansmart_mq_' + currentMaterial.id, JSON.stringify(selectedQuestions));
            }
            const dbQs = JSON.parse(localStorage.getItem('db_questions') || '[]');
            if (Array.isArray(dbQs) && dbQs.length > 0) {
                localStorage.setItem('db_questions', JSON.stringify(dbQs.filter(q => String(q.id) !== String(qId))));
            }
            const famMap = JSON.parse(localStorage.getItem('toansmart_question_families') || '{}');
            if (famMap && typeof famMap === 'object' && famMap[String(qId)]) {
                delete famMap[String(qId)];
                localStorage.setItem('toansmart_question_families', JSON.stringify(famMap));
                if (window.QuestionFamilyEngine && typeof window.QuestionFamilyEngine.loadLocalCache === 'function') {
                    window.QuestionFamilyEngine.loadLocalCache();
                }
            }
            const deletedIds = JSON.parse(localStorage.getItem('toansmart_deleted_question_ids') || '[]');
            const idStr = String(qId);
            if (!deletedIds.map(String).includes(idStr)) {
                deletedIds.push(idStr);
                localStorage.setItem('toansmart_deleted_question_ids', JSON.stringify(deletedIds));
            }
        } catch (e) {}

        if (isOnline && typeof supabaseClient !== 'undefined' && supabaseClient) {
            try {
                if (currentMaterial && currentMaterial.id) {
                    await supabaseClient.from('material_questions').delete().eq('material_id', currentMaterial.id).eq('question_id', qId);
                }
                await supabaseClient.from('questions').delete().eq('id', qId);
            } catch (e) {}
        }

        renderSourceQuestions();
        renderSelectedQuestions();
    };

    // =====================================================
    // SMART SINGLE-EDITOR QUESTION ACTIONS & PARSER
    // =====================================================
    window.convertSelectionToMcOptions = function() {
        const editor = document.getElementById('qTextEditor');
        if (!editor) return;
        
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return;

        let selectedText = sel.toString().trim();
        if (!selectedText) {
            alert("Vui lòng bôi đen các dòng muốn chuyển thành 4 phương án A, B, C, D!");
            return;
        }

        const lines = selectedText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        const prefixes = ['A. ', 'B. ', 'C. ', 'D. '];
        
        let htmlStr = '<br>';
        lines.forEach((line, idx) => {
            let cleanLine = line.replace(/^[A-Da-d0-9][\.\)\:]\s*/, '');
            const pfx = prefixes[idx] || (String.fromCharCode(65 + idx) + '. ');
            const isDefaultCorrect = (idx === 0) ? ' data-correct="true"' : '';
            htmlStr += `<div class="rte-mc-item"${isDefaultCorrect}>${pfx}${cleanLine}</div>`;
        });

        document.execCommand('insertHTML', false, htmlStr);
    };

    window.convertSelectionToTfOptions = function() {
        const editor = document.getElementById('qTextEditor');
        if (!editor) return;
        
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return;

        let selectedText = sel.toString().trim();
        if (!selectedText) {
            alert("Vui lòng bôi đen 4 phát biểu muốn chuyển thành câu hỏi Đúng / Sai!");
            return;
        }

        const lines = selectedText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        let htmlStr = '<br>';
        lines.forEach((line, idx) => {
            let cleanLine = line.replace(/^[0-9a-da-d][\.\)\:]\s*/, '');
            const isDefaultCorrect = ' data-correct="1"';
            htmlStr += `<div class="rte-tf-item"${isDefaultCorrect}>${idx + 1}. ${cleanLine}</div>`;
        });

        document.execCommand('insertHTML', false, htmlStr);
    };

    window.convertSelectionToSaOption = function() {
        const editor = document.getElementById('qTextEditor');
        if (!editor) return;
        
        const sel = window.getSelection();
        let selectedText = sel ? sel.toString().trim() : '';
        if (!selectedText) {
            selectedText = "19";
        }

        const htmlStr = `<br><div class="rte-sa-item">Đáp số chính xác: <strong>${selectedText}</strong></div>`;
        document.execCommand('insertHTML', false, htmlStr);
    };

    window.markSelectedAsCorrect = function() {
        const sel = window.getSelection();
        if (!sel || !sel.anchorNode) return;

        let node = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentNode : sel.anchorNode;
        let mcItem = node.closest('.rte-mc-item');
        let tfItem = node.closest('.rte-tf-item');

        if (mcItem) {
            const editor = document.getElementById('qTextEditor');
            if (editor) {
                editor.querySelectorAll('.rte-mc-item').forEach(el => {
                    el.removeAttribute('data-correct');
                });
            }
            mcItem.setAttribute('data-correct', 'true');
        } else if (tfItem) {
            tfItem.setAttribute('data-correct', '1');
        } else {
            alert("Vui lòng nhấp chuột vào một phương án (A, B, C, D hoặc phát biểu Đúng/Sai) để chọn làm đáp án ĐÚNG!");
        }
    };

    window.unmarkSelectedAsCorrect = function() {
        const sel = window.getSelection();
        if (!sel || !sel.anchorNode) return;

        let node = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentNode : sel.anchorNode;
        let mcItem = node.closest('.rte-mc-item');
        let tfItem = node.closest('.rte-tf-item');

        if (mcItem) {
            mcItem.removeAttribute('data-correct');
        } else if (tfItem) {
            tfItem.setAttribute('data-correct', '0');
        } else {
            alert("Vui lòng nhấp chuột vào phương án muốn bỏ chọn đáp án!");
        }
    };

    window.parseSingleEditorContent = function() {
        const editor = document.getElementById('qTextEditor');
        if (!editor) return { questionText: '', options: [], correctOption: 0, qType: 'multiple_choice' };

        const clone = editor.cloneNode(true);
        const mcItems = clone.querySelectorAll('.rte-mc-item');
        const tfItems = clone.querySelectorAll('.rte-tf-item');
        const saItem = clone.querySelector('.rte-sa-item');

        let qType = 'multiple_choice';
        let options = [];
        let correctOption = 0;

        if (mcItems.length > 0) {
            qType = 'multiple_choice';
            options = [];
            correctOption = 0;
            mcItems.forEach((item, idx) => {
                if (item.getAttribute('data-correct') === 'true') {
                    correctOption = idx;
                }
                let text = item.innerHTML.replace(/^[A-Da-d0-9][\.\)\:]\s*/, '').trim();
                options.push(text);
                item.remove();
            });
        } else if (tfItems.length > 0) {
            qType = 'true_false';
            options = [];
            let correctArr = [];
            tfItems.forEach((item, idx) => {
                const isCorrect = item.getAttribute('data-correct') === '1' ? 1 : 0;
                correctArr.push(isCorrect);
                let text = item.innerHTML.replace(/^[0-9a-da-d][\.\)\:]\s*/, '').trim();
                options.push({
                    label: String.fromCharCode(97 + idx),
                    text: text,
                    is_correct: isCorrect === 1
                });
                item.remove();
            });
            correctOption = correctArr;
        } else if (saItem) {
            qType = 'short_answer';
            options = [];
            correctOption = saItem.innerText.replace(/^Đáp số chính xác:\s*/, '').trim();
            saItem.remove();
        } else {
            // Fallback parsing for text without .rte- classes
            const lines = clone.innerText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
            let mcLines = [];
            lines.forEach(l => {
                if (/^[A-D]\.\s+/.test(l)) {
                    mcLines.push(l.replace(/^[A-D]\.\s+/, ''));
                }
            });
            if (mcLines.length >= 2) {
                qType = 'multiple_choice';
                options = mcLines;
                correctOption = 0;
            }
        }

        const questionText = clone.innerHTML.trim();
        return { questionText, options, correctOption, qType };
    };

    // =====================================================
    // OPEN / CLOSE QUESTION MODAL (SHARED QuestionEditorModal)
    // =====================================================
    window.openQuestionModal = function(qData = null) {
        if (typeof QuestionEditorModal === 'undefined') {
            alert('Không tìm thấy module QuestionEditorModal.');
            return;
        }
        const qIdVal = qData ? qData.id : null;
        QuestionEditorModal.open(qData, {
            title: qData ? `Chỉnh Sửa Câu Hỏi #${qData.id}` : 'Thêm Câu Hỏi Mới (Chuẩn GDPT 2025)',
            subtitle: 'Chỉnh sửa đề bài, hình vẽ / Bảng biến thiên (TikZ Studio), đáp án và lời giải trực quan',
            onSave: async (updatedQ) => {
                await persistQuestionFromSharedModal(qIdVal, updatedQ);
            }
        });
    };

    window.closeQuestionModal = function() {
        if (typeof QuestionEditorModal !== 'undefined') {
            QuestionEditorModal.close();
        }
    };

    window.editQuestion = function(qId) {
        const q = allSourceQuestions.find(item => item.id == qId) || selectedQuestions.find(item => item.id == qId);
        if (q) {
            openQuestionModal(q);
        }
    };

    window.editVariantFromModal = async function(variantId) {
        if (!currentFamilyMaster || typeof QuestionFamilyEngine === 'undefined' || typeof QuestionEditorModal === 'undefined') return;
        const variants = await QuestionFamilyEngine.getVariants(currentFamilyMaster.id);
        const variant = variants.find(v => String(v.id) === String(variantId));
        if (!variant) {
            alert('Không tìm thấy dữ liệu biến thể #' + variantId);
            return;
        }
        QuestionEditorModal.open(variant, {
            title: `Chỉnh Sửa Biến Thể #${variantId}`,
            subtitle: `Thuộc Question Family #${currentFamilyMaster.id} — cập nhật trực tiếp đề bài, hình vẽ TikZ và đáp án biến thể`,
            masterQuestion: currentFamilyMaster,
            onSave: async (updatedQ) => {
                QuestionFamilyEngine.updateVariant(currentFamilyMaster.id, variantId, updatedQ);
                await renderFamilyVariantsList();
                renderSourceQuestions();
                renderSelectedQuestions();
            }
        });
    };

    // =====================================================
    // INTERACTIVE QUESTION PREVIEW MODAL FOR TEACHERS
    // =====================================================
    let currentPreviewQ = null;
    let previewState = {
        selectedOption: null,
        isChecked: false
    };

    window.previewCurrentDraftQuestion = function(event) {
        if (event) event.preventDefault();

        const qIdVal = document.getElementById('qId')?.value || 'draft';
        const difficulty = document.getElementById('qDifficulty')?.value || 'NB';
        const explanation = getEditorContent('qExplanationEditor');
        
        const parsed = parseSingleEditorContent();

        const tikzVal = (document.getElementById('qTikzCode')?.value || '').trim();
        currentModalDiagram.tikz_code = tikzVal;

        const draftQ = {
            id: qIdVal,
            question_text: parsed.questionText,
            options: parsed.options,
            correct_option: parsed.correctOption,
            explanation: explanation,
            difficulty: difficulty,
            question_type: parsed.qType,
            tikz_code: tikzVal || '',
            svg_code: currentModalDiagram.svg_code || '',
            fallback_image_url: currentModalDiagram.fallback_image_url || ''
        };

        currentPreviewQ = draftQ;
        previewState = { selectedOption: null, isChecked: false };

        const modal = document.getElementById('previewQuestionModal');
        if (!modal) return;

        const badgeContainer = document.getElementById('previewQBadge');
        if (badgeContainer) badgeContainer.innerHTML = getQuestionTypeBadgeHtml(draftQ);

        const qTextEl = document.getElementById('previewQText');
        if (qTextEl) {
            qTextEl.innerHTML = renderQuestionBodyWithDiagramHtml(draftQ);
        }

        renderPreviewOptions();

        const expEl = document.getElementById('previewQExplanation');
        if (expEl) {
            expEl.style.display = 'none';
            expEl.innerHTML = '';
        }

        const checkBtn = document.getElementById('previewCheckBtn');
        if (checkBtn) {
            checkBtn.style.display = 'inline-block';
            checkBtn.disabled = false;
        }

        const resetBtn = document.getElementById('previewResetBtn');
        if (resetBtn) resetBtn.style.display = 'none';

        modal.classList.add('active');

        modal.onclick = function(e) {
            if (e.target === modal) closePreviewQuestionModal();
        };

        if (window.renderMathInElement) {
            renderMathInElement(modal, {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false }
                ]
            });
        }
    };

    window.previewQuestion = function(event, qId) {
        if (event) event.stopPropagation();

        const q = allSourceQuestions.find(item => item.id == qId) || selectedQuestions.find(item => item.id == qId);
        if (!q) return;

        currentPreviewQ = q;
        previewState = { selectedOption: null, isChecked: false };

        const modal = document.getElementById('previewQuestionModal');
        if (!modal) return;

        const badgeContainer = document.getElementById('previewQBadge');
        if (badgeContainer) badgeContainer.innerHTML = getQuestionTypeBadgeHtml(q);

        const qTextEl = document.getElementById('previewQText');
        if (qTextEl) {
            qTextEl.innerHTML = renderQuestionBodyWithDiagramHtml(q);
        }

        renderPreviewOptions();

        const expEl = document.getElementById('previewQExplanation');
        if (expEl) {
            expEl.style.display = 'none';
            expEl.innerHTML = '';
        }

        const checkBtn = document.getElementById('previewCheckBtn');
        if (checkBtn) {
            checkBtn.style.display = 'inline-block';
            checkBtn.disabled = false;
        }

        const resetBtn = document.getElementById('previewResetBtn');
        if (resetBtn) resetBtn.style.display = 'none';

        modal.classList.add('active');

        modal.onclick = function(e) {
            if (e.target === modal) closePreviewQuestionModal();
        };

        if (window.renderMathInElement) {
            renderMathInElement(modal, {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false }
                ]
            });
        }
    };

    function renderPreviewOptions() {
        const q = currentPreviewQ;
        const container = document.getElementById('previewQOptions');
        if (!q || !container) return;

        const qType = q.question_type || 'multiple_choice';
        let html = '';

        const greenBadgeHtml = `<span style="position:absolute; top:-8px; right:-8px; background:#10B981; color:#FFFFFF; width:22px; height:22px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:0.75rem; font-weight:900; box-shadow:0 2px 6px rgba(16,185,129,0.4); border:2px solid #FFFFFF; z-index:10;"><i class="fa-solid fa-check"></i></span>`;
        const redBadgeHtml = `<span style="position:absolute; top:-8px; right:-8px; background:#EF4444; color:#FFFFFF; width:22px; height:22px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:0.75rem; font-weight:900; box-shadow:0 2px 6px rgba(239,68,68,0.4); border:2px solid #FFFFFF; z-index:10;"><i class="fa-solid fa-xmark"></i></span>`;

        if (qType === 'true_false') {
            const stmts = q.options || [];
            const labels = ['a', 'b', 'c', 'd'];
            const correctArr = Array.isArray(q.correct_option) ? q.correct_option : [1, 0, 1, 0];
            const userAns = (typeof previewState.selectedOption === 'object' && previewState.selectedOption !== null) ? previewState.selectedOption : {};

            html = `<div style="display:flex; flex-direction:column; gap:12px;">`;
            stmts.forEach((stmt, idx) => {
                const label = labels[idx];
                const cleanStmt = ((typeof stmt === 'object' && stmt !== null) ? (stmt.text || '') : (stmt || '')).replace(/^[a-d0-9][\.\)\:]\s*/i, '');
                const userVal = userAns[idx];
                const itemCorrect = (typeof stmt === 'object' && stmt !== null && stmt.is_correct !== undefined) ? (stmt.is_correct ? 1 : 0) : parseInt(correctArr[idx]);

                let trueStyle = 'position:relative; border:1px solid #CBD5E1; background:#FFFFFF; color:#475569;';
                let falseStyle = 'position:relative; border:1px solid #CBD5E1; background:#FFFFFF; color:#475569;';

                if (userVal === 1) trueStyle = 'position:relative; border:2px solid var(--accent-color); background:#EEF2FF; color:var(--accent-color); font-weight:700;';
                if (userVal === 0) falseStyle = 'position:relative; border:2px solid var(--accent-color); background:#EEF2FF; color:var(--accent-color); font-weight:700;';

                let trueBadge = '';
                let falseBadge = '';

                if (previewState.isChecked) {
                    if (itemCorrect === 1) {
                        trueStyle = 'position:relative; border:2px solid #10B981; background:#D1FAE5; color:#047857; font-weight:700;';
                        if (userVal === 1) trueBadge = greenBadgeHtml;
                    } else if (userVal === 1 && itemCorrect !== 1) {
                        trueStyle = 'position:relative; border:2px solid #EF4444; background:#FEE2E2; color:#B91C1C; font-weight:700;';
                        trueBadge = redBadgeHtml;
                    }

                    if (itemCorrect === 0) {
                        falseStyle = 'position:relative; border:2px solid #10B981; background:#D1FAE5; color:#047857; font-weight:700;';
                        if (userVal === 0) falseBadge = greenBadgeHtml;
                    } else if (userVal === 0 && itemCorrect !== 0) {
                        falseStyle = 'position:relative; border:2px solid #EF4444; background:#FEE2E2; color:#B91C1C; font-weight:700;';
                        falseBadge = redBadgeHtml;
                    }
                }

                const disabledAttr = previewState.isChecked ? 'disabled style="pointer-events:none;"' : '';

                html += `
                    <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:10px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
                        <div style="flex:1; line-height:1.6; font-size:0.95rem;">
                            <strong style="color:var(--accent-color);">${label})</strong> ${renderQuestionHtml(cleanStmt)}
                        </div>
                        <div style="display:flex; gap:12px; align-items:center;">
                            <div style="position:relative;">
                                ${trueBadge}
                                <button type="button" class="btn" onclick="selectPreviewTfOption(${idx}, 1)" ${disabledAttr} style="${trueStyle} padding:6px 16px; border-radius:8px; font-size:0.85rem;">Đúng</button>
                            </div>
                            <div style="position:relative;">
                                ${falseBadge}
                                <button type="button" class="btn" onclick="selectPreviewTfOption(${idx}, 0)" ${disabledAttr} style="${falseStyle} padding:6px 16px; border-radius:8px; font-size:0.85rem;">Sai</button>
                            </div>
                        </div>
                    </div>
                `;
            });
            html += `</div>`;
        } else if (qType === 'short_answer') {
            const currentVal = (typeof previewState.selectedOption === 'string') ? previewState.selectedOption : '';
            const disabledAttr = previewState.isChecked ? 'disabled' : '';

            let inputStyle = 'width:100%; padding:12px; border-radius:8px; border:2px solid #F59E0B; font-weight:700; font-size:1.1rem; color:#92400E;';
            let badgeHtml = '';
            let hintHtml = '';

            if (previewState.isChecked) {
                const normUser = String(currentVal || '').trim().toLowerCase().replace(/,/g, '.').replace(/\s+/g, '');
                const normCorr = String(q.correct_option || '').trim().toLowerCase().replace(/,/g, '.').replace(/\s+/g, '');
                const isCorrect = (normUser === normCorr);

                if (isCorrect) {
                    inputStyle = 'width:100%; padding:12px; border-radius:8px; border:2px solid #10B981; background:#D1FAE5; font-weight:700; font-size:1.1rem; color:#047857;';
                    badgeHtml = greenBadgeHtml;
                } else {
                    inputStyle = 'width:100%; padding:12px; border-radius:8px; border:2px solid #EF4444; background:#FEE2E2; font-weight:700; font-size:1.1rem; color:#B91C1C;';
                    badgeHtml = redBadgeHtml;
                    hintHtml = `<div style="margin-top:10px; background:#D1FAE5; border:1px solid #A7F3D0; color:#047857; padding:8px 14px; border-radius:8px; font-weight:700; font-size:0.9rem; display:inline-flex; align-items:center; gap:6px;"><i class="fa-solid fa-circle-check" style="color:#10B981;"></i> Đáp án chính xác: ${q.correct_option}</div>`;
                }
            }

            html = `
                <div style="background:#FFFBEB; border:1px solid #FCD34D; border-radius:12px; padding:16px;">
                    <label style="font-weight:700; color:#B45309; display:block; margin-bottom:8px;">Nhập đáp số của bạn:</label>
                    <div style="position:relative; width:100%;">
                        ${badgeHtml}
                        <input type="text" id="previewShortAnswerInput" class="form-control" placeholder="Điền đáp số vào đây..." value="${currentVal}" ${disabledAttr} oninput="setPreviewShortAnswerVal(this.value)" style="${inputStyle}">
                    </div>
                    ${hintHtml}
                </div>
            `;
        } else {
            // Multiple Choice
            const letters = ['A', 'B', 'C', 'D'];
            const opts = q.options || [];

            html = `<div style="display:flex; flex-direction:column; gap:10px;">`;
            opts.forEach((opt, idx) => {
                let cardStyle = 'position:relative; background:#FFFFFF; border:1px solid #E2E8F0; border-radius:10px; padding:12px 16px; display:flex; align-items:center; gap:12px; cursor:pointer; transition:all 0.15s;';
                let letterStyle = 'width:32px; height:32px; border-radius:8px; background:#F1F5F9; color:#475569; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.9rem;';
                let badgeHtml = '';

                if (previewState.selectedOption === idx) {
                    cardStyle = 'position:relative; background:#EEF2FF; border:2px solid var(--accent-color); border-radius:10px; padding:12px 16px; display:flex; align-items:center; gap:12px; cursor:pointer;';
                    letterStyle = 'width:32px; height:32px; border-radius:8px; background:var(--accent-color); color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.9rem;';
                }

                if (previewState.isChecked) {
                    const correctIdx = typeof q.correct_option === 'number' ? q.correct_option : parseInt(q.correct_option) || 0;
                    if (idx === correctIdx) {
                        cardStyle = 'position:relative; background:#D1FAE5; border:2px solid #10B981; border-radius:10px; padding:12px 16px; display:flex; align-items:center; gap:12px;';
                        letterStyle = 'width:32px; height:32px; border-radius:8px; background:#10B981; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.9rem;';
                        badgeHtml = greenBadgeHtml;
                    } else if (previewState.selectedOption === idx && idx !== correctIdx) {
                        cardStyle = 'position:relative; background:#FEE2E2; border:2px solid #EF4444; border-radius:10px; padding:12px 16px; display:flex; align-items:center; gap:12px;';
                        letterStyle = 'width:32px; height:32px; border-radius:8px; background:#EF4444; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.9rem;';
                        badgeHtml = redBadgeHtml;
                    }
                }

                const clickAction = previewState.isChecked ? '' : `onclick="selectPreviewMcOption(${idx})"`;

                html += `
                    <div style="${cardStyle}" ${clickAction}>
                        ${badgeHtml}
                        <div style="${letterStyle}">${letters[idx]}</div>
                        <div style="flex:1; font-size:0.95rem; color:#1E293B;">${renderQuestionHtml(opt)}</div>
                    </div>
                `;
            });
            html += `</div>`;
        }

        container.innerHTML = html;

        if (window.renderMathInElement) {
            renderMathInElement(container, {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false }
                ]
            });
        }
    }

    window.selectPreviewMcOption = function(idx) {
        if (previewState.isChecked) return;
        previewState.selectedOption = idx;
        renderPreviewOptions();
    };

    window.selectPreviewTfOption = function(idx, val) {
        if (previewState.isChecked) return;
        if (typeof previewState.selectedOption !== 'object' || previewState.selectedOption === null) {
            previewState.selectedOption = {};
        }
        previewState.selectedOption[idx] = val;
        renderPreviewOptions();
    };

    window.setPreviewShortAnswerVal = function(val) {
        if (previewState.isChecked) return;
        previewState.selectedOption = val;
    };

    window.checkPreviewAnswer = function() {
        const q = currentPreviewQ;
        if (!q) return;

        if (previewState.selectedOption === null || previewState.selectedOption === undefined) {
            alert("Vui lòng chọn hoặc nhập đáp án trước khi kiểm tra!");
            return;
        }

        previewState.isChecked = true;
        renderPreviewOptions();

        const qType = q.question_type || 'multiple_choice';
        let isCorrect = false;

        if (qType === 'true_false') {
            const correctArr = Array.isArray(q.correct_option) ? q.correct_option : [1, 0, 1, 0];
            const userAns = previewState.selectedOption || {};
            isCorrect = true;
            for (let i = 0; i < 4; i++) {
                if (parseInt(userAns[i]) !== parseInt(correctArr[i])) {
                    isCorrect = false;
                    break;
                }
            }
        } else if (qType === 'short_answer') {
            const normUser = String(previewState.selectedOption || '').trim().toLowerCase().replace(/,/g, '.').replace(/\s+/g, '');
            const normCorr = String(q.correct_option || '').trim().toLowerCase().replace(/,/g, '.').replace(/\s+/g, '');
            isCorrect = normUser === normCorr;
        } else {
            const correctIdx = typeof q.correct_option === 'number' ? q.correct_option : parseInt(q.correct_option) || 0;
            isCorrect = previewState.selectedOption === correctIdx;
        }

        const expEl = document.getElementById('previewQExplanation');
        if (expEl) {
            const boxClass = isCorrect ? 'background:#ECFDF5; border:1px solid #A7F3D0; color:#065F46;' : 'background:#FEF2F2; border:1px solid #FECACA; color:#991B1B;';
            const icon = isCorrect ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark';
            const title = isCorrect ? 'Chính xác! 🎉' : 'Chưa chính xác! ❌';

            expEl.innerHTML = `
                <div style="${boxClass} border-radius:12px; padding:16px; margin-top:16px;">
                    <div style="font-weight:700; font-size:1.05rem; margin-bottom:8px; display:flex; align-items:center; gap:8px;">
                        <i class="${icon}"></i> ${title}
                    </div>
                    <div style="font-weight:700; color:#1E293B; margin-bottom:6px;">Hướng dẫn giải chi tiết:</div>
                    <div style="font-size:0.92rem; line-height:1.7; color:#334155;">
                        ${q.explanation || 'Không có hướng dẫn giải chi tiết cho câu hỏi này.'}
                    </div>
                </div>
            `;
            expEl.style.display = 'block';

            if (window.renderMathInElement) {
                renderMathInElement(expEl, {
                    delimiters: [
                        { left: "$$", right: "$$", display: true },
                        { left: "$", right: "$", display: false }
                    ]
                });
            }
        }

        const checkBtn = document.getElementById('previewCheckBtn');
        if (checkBtn) checkBtn.style.display = 'none';

        const resetBtn = document.getElementById('previewResetBtn');
        if (resetBtn) resetBtn.style.display = 'inline-block';
    };

    window.resetPreviewState = function() {
        previewState = { selectedOption: null, isChecked: false };
        renderPreviewOptions();

        const expEl = document.getElementById('previewQExplanation');
        if (expEl) {
            expEl.style.display = 'none';
            expEl.innerHTML = '';
        }

        const checkBtn = document.getElementById('previewCheckBtn');
        if (checkBtn) checkBtn.style.display = 'inline-block';

        const resetBtn = document.getElementById('previewResetBtn');
        if (resetBtn) resetBtn.style.display = 'none';
    };

    window.closePreviewQuestionModal = function() {
        const modal = document.getElementById('previewQuestionModal');
        if (modal) {
            modal.classList.remove('active');
            modal.onclick = null;
        }
        currentPreviewQ = null;
        previewState = { selectedOption: null, isChecked: false };
    };


    // =====================================================
    // TÍCH HỢP IMPORT FILE WORD (.DOCX) ĐỀ THI TOÁN 3 PHẦN
    // =====================================================

let parsedWordQuestions = [];

    async function handleWordFileSelect(e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        if (!file.name.toLowerCase().endsWith('.docx')) {
            alert("Vui lòng chọn tệp tin định dạng Word (.docx)!");
            return;
        }

        const importWordBtn = document.getElementById('importWordBtn');
        const origHTML = importWordBtn ? importWordBtn.innerHTML : '';
        if (importWordBtn) {
            importWordBtn.disabled = true;
            importWordBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang đọc file Word...';
        }

        try {
            const parseResult = await DocxMathParser.parseFile(file);
            console.log("Kết quả parse Word:", parseResult);

            if (!parseResult.questions || parseResult.questions.length === 0) {
                alert("Không tìm thấy câu hỏi nào trong file Word. Vui lòng kiểm tra định dạng câu hỏi (Ví dụ: 'Câu 1.', 'Câu 2.'...)");
                return;
            }

            parsedWordQuestions = parseResult.questions.map((q, idx) => ({
                ...q,
                importIndex: idx,
                isIncluded: true
            }));

            renderWordPreviewModal(parsedWordQuestions, parseResult.stats, file.name);
            document.getElementById('importWordModal').classList.add('active');

        } catch (err) {
            console.error("Lỗi parse file Word:", err);
            alert("Lỗi khi đọc file Word: " + (err.message || err));
        } finally {
            if (importWordBtn) {
                importWordBtn.disabled = false;
                importWordBtn.innerHTML = origHTML;
            }
        }
    }

    function renderWordPreviewModal(questions, stats, fileName) {
        document.getElementById('wordFileName').textContent = `Tập tin: ${fileName} • Phát hiện ${stats.total} câu hỏi` + (stats.with_explanation ? ` (${stats.with_explanation} câu có HDG)` : '');
        document.getElementById('wStatTotal').textContent = stats.total;
        document.getElementById('wStatMc').textContent = stats.multiple_choice;
        document.getElementById('wStatTf').textContent = stats.true_false;
        document.getElementById('wStatSa').textContent = stats.short_answer;

        updateWordCounts();
        renderWordQuestionCards();
    }

    function updateWordCounts() {
        const includedCount = parsedWordQuestions.filter(q => q.isIncluded).length;
        const totalCount = parsedWordQuestions.length;
        document.getElementById('wSelectedCount').textContent = includedCount;
        document.getElementById('wFooterSelectedCount').textContent = includedCount;
        const checkAll = document.getElementById('wCheckAll');
        if (checkAll) {
            checkAll.checked = (includedCount === totalCount && totalCount > 0);
        }
    }

    function renderWordQuestionCards() {
        const container = document.getElementById('wordQuestionsList');
        if (!container) return;

        container.innerHTML = parsedWordQuestions.map((q, idx) => {
            const typeClass = q.type === 'multiple_choice' ? 'type-mc' : (q.type === 'true_false' ? 'type-tf' : 'type-sa');
            const typeLabel = q.type === 'multiple_choice' ? 'Phần 1: Nhiều lựa chọn' : (q.type === 'true_false' ? 'Phần 2: Đúng / Sai' : 'Phần 3: Trả lời ngắn');

            return `
                <div class="word-q-card ${q.isIncluded ? '' : 'excluded'}" id="word-card-${idx}">
                    <div class="word-q-top">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <input type="checkbox" ${q.isIncluded ? 'checked' : ''} onchange="toggleWordQuestion(${idx}, this.checked)" style="width: 18px; height: 18px; cursor: pointer; accent-color: #059669;">
                            <strong style="color: #0F172A; font-size: 0.95rem;">Câu ${q.number || (idx + 1)}</strong>
                            <span class="word-q-type-badge ${typeClass}">${typeLabel}</span>
                            ${q.explanation ? `<span class="word-q-type-badge" style="background: #ECFDF5; color: #059669; border-color: #A7F3D0; font-size: 0.68rem; padding: 2px 6px;"><i class="fa-solid fa-lightbulb"></i> Có HDG</span>` : ''}
                        </div>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <select class="form-control" style="font-size: 0.78rem; padding: 4px 8px; width: auto; font-weight: 600;" onchange="updateWordQuestionDiff(${idx}, this.value)">
                                <option value="NB" ${q.difficulty === 'NB' ? 'selected' : ''}>Nhận biết [NB]</option>
                                <option value="TH" ${q.difficulty === 'TH' ? 'selected' : ''}>Thông hiểu [TH]</option>
                                <option value="VD" ${q.difficulty === 'VD' ? 'selected' : ''}>Vận dụng [VD]</option>
                                <option value="VDC" ${q.difficulty === 'VDC' ? 'selected' : ''}>Vận dụng cao [VDC]</option>
                            </select>
                            <input type="text" class="form-control" placeholder="Dạng bài / Chuyên đề..." value="${q.skill_tag || ''}" style="font-size: 0.78rem; padding: 4px 8px; width: 170px;" onchange="updateWordQuestionSkill(${idx}, this.value)">
                        </div>
                    </div>

                    <!-- Question Content -->
                    <div class="word-q-body math-render">${q.question_text}</div>

                    <!-- Options / Sub-items based on type -->
                    ${renderWordCardOptions(q)}

                    <!-- Explanation -->
                    ${q.explanation ? `
                        <div style="margin-top: 10px; background: #FFFBEB; border-left: 3px solid #F59E0B; padding: 8px 12px; border-radius: 6px; font-size: 0.85rem; color: #92400E;" class="math-render">
                            <strong><i class="fa-solid fa-lightbulb"></i> Hướng dẫn giải:</strong> ${q.explanation}
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');

        // Tự động render KaTeX cho danh sách xem trước
        renderMathInElement(container, {
            delimiters: [
                { left: "$$", right: "$$", display: true },
                { left: "$", right: "$", display: false },
                { left: "\\(", right: "\\)", display: false }
            ]
        });
    }

    function renderWordCardOptions(q) {
        if (q.type === 'multiple_choice') {
            const meta = q.options_meta || (q.options || []).map((o, i) => ({ letter: String.fromCharCode(65 + i), text: o, is_correct: i === q.correct_option, is_pinned: false }));
            return `
                <div class="word-q-options-grid">
                    ${meta.map(opt => `
                        <div class="word-opt-box ${opt.is_correct ? 'is-correct' : ''} math-render">
                            <strong style="color: ${opt.is_correct ? '#059669' : '#1E293B'};">${opt.letter}.</strong>
                            <div style="flex: 1;">${opt.text}</div>
                            ${opt.is_correct ? '<span style="color: #059669; font-weight: 700; font-size: 0.8rem;"><i class="fa-solid fa-circle-check"></i> ĐÚNG</span>' : ''}
                            ${opt.is_pinned ? '<span class="pinned-badge"><i class="fa-solid fa-thumbtack"></i> Cố định</span>' : ''}
                        </div>
                    `).join('')}
                </div>
            `;
        } else if (q.type === 'true_false') {
            const items = q.sub_items && q.sub_items.length > 0 ? q.sub_items : (q.options || []).map((o, i) => ({ label: String.fromCharCode(97 + i), text: o, is_correct: false, is_pinned: false }));
            return `
                <div style="margin-top: 8px;">
                    ${items.map(it => `
                        <div class="word-tf-item math-render">
                            <div style="flex: 1; padding-right: 12px;">
                                <strong style="color: #1E293B; margin-right: 4px;">${it.label})</strong>
                                ${it.text}
                                ${it.is_pinned ? '<span class="pinned-badge" style="margin-left: 6px;"><i class="fa-solid fa-thumbtack"></i> Cố định</span>' : ''}
                            </div>
                            <span class="${it.is_correct ? 'tf-badge-true' : 'tf-badge-false'}">
                                ${it.is_correct ? '<i class="fa-solid fa-check"></i> ĐÚNG' : '<i class="fa-solid fa-xmark"></i> SAI'}
                            </span>
                        </div>
                    `).join('')}
                </div>
            `;
        } else if (q.type === 'short_answer') {
            return `
                <div class="word-sa-box">
                    <i class="fa-solid fa-circle-check" style="color: #2563EB; margin-right: 6px;"></i>
                    <strong>Đáp án được công nhận:</strong>
                    <span style="font-weight: 800; font-size: 1.05rem; background: #FFFFFF; padding: 2px 10px; border-radius: 6px; border: 1px solid #BFDBFE; color: #1D4ED8; margin: 0 4px;">
                        ${q.short_answer || '(Chưa có)'}
                    </span>
                    <span style="font-size: 0.78rem; color: #64748B;">(Tự động hỗ trợ cả dấu phẩy ',' và dấu chấm '.')</span>
                </div>
            `;
        }
        return '';
    }

    window.toggleWordQuestion = function (idx, checked) {
        if (parsedWordQuestions[idx]) {
            parsedWordQuestions[idx].isIncluded = checked;
            const card = document.getElementById(`word-card-${idx}`);
            if (card) {
                if (checked) card.classList.remove('excluded');
                else card.classList.add('excluded');
            }
            updateWordCounts();
        }
    };

    window.toggleSelectAllWordQuestions = function (checked) {
        parsedWordQuestions.forEach((q, idx) => {
            q.isIncluded = checked;
            const card = document.getElementById(`word-card-${idx}`);
            if (card) {
                if (checked) card.classList.remove('excluded');
                else card.classList.add('excluded');
            }
        });
        updateWordCounts();
    };

    window.updateWordQuestionDiff = function (idx, diff) {
        if (parsedWordQuestions[idx]) {
            parsedWordQuestions[idx].difficulty = diff;
        }
    };

    window.updateWordQuestionSkill = function (idx, skill) {
        if (parsedWordQuestions[idx]) {
            parsedWordQuestions[idx].skill_tag = (skill || '').trim();
        }
    };

    window.closeWordImportModal = function () {
        document.getElementById('importWordModal').classList.remove('active');
    };

    window.confirmImportWordQuestions = async function () {
        const toImport = parsedWordQuestions.filter(q => q.isIncluded);
        if (toImport.length === 0) {
            alert("Vui lòng chọn ít nhất 1 câu hỏi để import!");
            return;
        }

        const confirmBtn = document.getElementById('btnConfirmImportWord');
        const origHTML = confirmBtn ? confirmBtn.innerHTML : '';
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang nạp dữ liệu...';
        }

        try {
            const lesson = cachedLessons.find(l => l.id == currentLessonId);
            const chapter = lesson ? cachedChapters.find(ch => ch.id == lesson.chapter_id) : null;
            const autoLink = document.getElementById('wAutoLinkMaterial') ? document.getElementById('wAutoLinkMaterial').checked : true;

            let successCount = 0;
            for (let i = 0; i < toImport.length; i++) {
                const q = toImport[i];

                let optionsPayload = [];
                let correctOpt = 0;

                if (q.type === 'multiple_choice') {
                    optionsPayload = q.options || [];
                    correctOpt = (typeof q.correct_option === 'number') ? q.correct_option : 0;
                } else if (q.type === 'true_false') {
                    optionsPayload = q.sub_items || [];
                    correctOpt = 0;
                } else if (q.type === 'short_answer') {
                    optionsPayload = [q.short_answer || ''];
                    correctOpt = 0;
                }

                const questionRecord = {
                    course_id: currentCourseId,
                    chapter_id: chapter ? chapter.id : null,
                    lesson_id: currentLessonId,
                    material_id: (currentMaterial ? currentMaterial.id : currentMaterialId),
                    question_type: q.type,
                    difficulty: q.difficulty || 'NB',
                    question_text: q.question_text,
                    options: optionsPayload,
                    correct_option: correctOpt,
                    explanation: q.explanation || null,
                    updated_at: new Date().toISOString()
                };

                const insertRes = await supabaseClient.from('questions').insert(questionRecord).select();
                if (insertRes.error) {
                    console.error("Lỗi khi lưu câu hỏi:", insertRes.error);
                    continue;
                }

                const savedQ = insertRes.data && insertRes.data[0];
                if (savedQ && autoLink) {
                    const newOrder = selectedQuestions.length + successCount + 1;
                    await supabaseClient.from('material_questions').insert({
                        material_id: (currentMaterial ? currentMaterial.id : currentMaterialId),
                        question_id: savedQ.id,
                        order_index: newOrder
                    });
                }
                successCount++;
            }

            closeWordImportModal();
            await reloadAllQuizQuestions();
            alert(`🎉 Đã import thành công ${successCount} / ${toImport.length} câu hỏi vào hệ thống!`);

        } catch (e) {
            console.error("Lỗi import Word:", e);
            alert("Đã xảy ra lỗi trong quá trình import: " + e.message);
        } finally {
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.innerHTML = origHTML;
            }
        }
    };

    // ==========================================================
    // TÍNH NĂNG XEM THỬ TOÀN BỘ ĐỀ THI & XEM GIAO DIỆN HỌC SINH
    // ==========================================================

    // 1. Chuyển sang giao diện học sinh trong Tab mới
    window.openStudentStudyTab = function() {
        if (!currentMaterialId) {
            alert("Vui lòng chọn hoặc tạo học liệu trước khi xem giao diện học sinh.");
            return;
        }
        const lesson = cachedLessons.find(l => l.id == currentLessonId);
        const chapter = lesson ? cachedChapters.find(ch => ch.id == lesson.chapter_id) : null;
        const courseId = chapter ? chapter.course_id : (currentCourseId || 1);
        const targetUrl = `study.html?id=${courseId}&lesson_id=${currentLessonId || ''}&material_id=${currentMaterialId}`;
        window.open(targetUrl, '_blank');
    };

    // 2. Mở Pop-up xem nhanh toàn bộ nội dung đề thi (kèm đáp án đúng và hướng dẫn giải)
    let isFullQuizExpVisible = true;

    window.openFullQuizModal = function() {
        const modal = document.getElementById('fullQuizModal');
        if (!modal) return;

        const modalTitle = document.getElementById('fullQuizModalTitle');
        if (modalTitle) modalTitle.textContent = currentMaterial ? currentMaterial.title : 'Đề thi trắc nghiệm';

        const modalStats = document.getElementById('fullQuizModalStats');
        const footerCount = document.getElementById('fullQuizModalFooterCount');
        const body = document.getElementById('fullQuizModalBody');

        const total = selectedQuestions.length;
        const mcCount = selectedQuestions.filter(q => !q.question_type || q.question_type === 'multiple_choice').length;
        const tfCount = selectedQuestions.filter(q => q.question_type === 'true_false').length;
        const saCount = selectedQuestions.filter(q => q.question_type === 'short_answer').length;
        const expCount = selectedQuestions.filter(q => q.explanation && q.explanation.trim()).length;
        const hintCount = selectedQuestions.filter(q => getQuestionHintsCount(q) > 0).length;

        if (modalStats) {
            modalStats.innerHTML = `
                <span style="font-weight: 700; color: #1E293B;">${total} câu hỏi</span>
                <span>•</span>
                <span style="background: #E0F2FE; color: #0369A1; padding: 2px 8px; border-radius: 6px; font-weight: 600; font-size: 0.78rem;">Trắc nghiệm: ${mcCount}</span>
                <span style="background: #F3E8FF; color: #7E22CE; padding: 2px 8px; border-radius: 6px; font-weight: 600; font-size: 0.78rem;">Đúng/Sai: ${tfCount}</span>
                <span style="background: #FEF3C7; color: #B45309; padding: 2px 8px; border-radius: 6px; font-weight: 600; font-size: 0.78rem;">Trả lời ngắn: ${saCount}</span>
                <span style="background: #ECFDF5; color: #059669; padding: 2px 8px; border-radius: 6px; font-weight: 600; font-size: 0.78rem;">Có HDG: ${expCount}/${total}</span>
                <span style="background: #FFFBEB; color: #B45309; border: 1px solid #FDE68A; padding: 2px 8px; border-radius: 6px; font-weight: 700; font-size: 0.78rem;">Có gợi ý: ${hintCount}/${total}</span>
            `;
        }

        if (footerCount) {
            footerCount.textContent = `Tổng cộng: ${total} câu hỏi trong đề thi này`;
        }

        if (!body) return;

        if (total === 0) {
            body.innerHTML = `
                <div style="text-align: center; padding: 60px 20px; color: #64748B;">
                    <div style="width: 72px; height: 72px; border-radius: 50%; background: #EEF2FF; color: var(--accent-color); display: flex; align-items: center; justify-content: center; font-size: 2rem; margin: 0 auto 16px;">
                        <i class="fa-solid fa-clipboard-question"></i>
                    </div>
                    <h4 style="font-size: 1.2rem; color: #1E293B; margin-bottom: 8px;">Đề thi chưa có câu hỏi nào</h4>
                    <p style="font-size: 0.95rem; max-width: 480px; margin: 0 auto 20px; line-height: 1.6;">
                        Hãy chọn các câu hỏi từ <strong>Ngân Hàng Câu Hỏi Nguồn</strong> ở cột bên trái hoặc sử dụng tính năng <strong>Import file Word (.docx)</strong> để thêm câu hỏi vào đề thi.
                    </p>
                    <button type="button" class="btn btn-primary" onclick="closeFullQuizModal()" style="width: auto; padding: 10px 24px; font-weight: 600;">
                        <i class="fa-solid fa-arrow-left"></i> Quay lại chọn câu hỏi
                    </button>
                </div>
            `;
        } else {
            body.innerHTML = selectedQuestions.map((q, idx) => {
                const qType = q.question_type || 'multiple_choice';
                const diff = (q.difficulty || 'NB').toUpperCase();
                const hasExp = !!(q.explanation && q.explanation.trim());

                let optionsHtml = '';

                if (qType === 'multiple_choice') {
                    const letters = ['A', 'B', 'C', 'D'];
                    let opts = q.options;
                    if (typeof opts === 'string') {
                        try { opts = JSON.parse(opts); } catch(e) { opts = []; }
                    }
                    if (!Array.isArray(opts) || opts.length === 0) {
                        opts = ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'];
                    }

                    let correctIdx = 0;
                    if (typeof q.correct_option === 'number') {
                        correctIdx = q.correct_option;
                    } else if (typeof q.correct_option === 'string') {
                        const upper = q.correct_option.trim().toUpperCase();
                        if (['A', 'B', 'C', 'D'].includes(upper)) {
                            correctIdx = ['A', 'B', 'C', 'D'].indexOf(upper);
                        } else {
                            correctIdx = parseInt(q.correct_option) || 0;
                        }
                    }

                    optionsHtml = `
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 10px; margin-top: 12px;">
                            ${opts.map((optText, oIdx) => {
                                const isCorrect = (oIdx === correctIdx);
                                const cleanOpt = String(optText || '').replace(/^#?\s*([A-D])[\.\:\)]\s*/i, '').trim();
                                return `
                                    <div class="quiz-preview-opt ${isCorrect ? 'correct-opt' : ''}" style="padding: 10px 14px; border-radius: 10px; border: ${isCorrect ? '2px solid #10B981' : '1px solid #CBD5E1'}; background: ${isCorrect ? '#ECFDF5' : '#FFFFFF'}; display: flex; align-items: flex-start; gap: 10px; transition: all 0.2s;">
                                        <span class="opt-letter" style="background: ${isCorrect ? '#10B981' : '#E2E8F0'}; color: ${isCorrect ? '#FFFFFF' : '#475569'}; font-weight: 800; font-size: 0.82rem; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">${letters[oIdx] || ''}</span>
                                        <div class="math-render" style="color: ${isCorrect ? '#065F46' : '#1E293B'}; font-weight: ${isCorrect ? '600' : 'normal'}; line-height: 1.55; flex: 1; word-break: break-word;">${renderQuestionHtml(cleanOpt)}</div>
                                        ${isCorrect ? `<span class="quiz-preview-correct-badge" style="background: #10B981; color: #FFFFFF; font-size: 0.72rem; padding: 2px 8px; border-radius: 6px; font-weight: 700; white-space: nowrap; margin-left: auto;"><i class="fa-solid fa-check"></i> ĐÚNG</span>` : ''}
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `;
                } else if (qType === 'true_false') {
                    const labels = ['a', 'b', 'c', 'd'];
                    let stmts = q.options;
                    if (typeof stmts === 'string') {
                        try { stmts = JSON.parse(stmts); } catch(e) { stmts = []; }
                    }
                    if (!Array.isArray(stmts) || stmts.length === 0) {
                        stmts = ['Ý a', 'Ý b', 'Ý c', 'Ý d'];
                    }

                    let correctArr = [1, 0, 1, 0];
                    if (Array.isArray(q.correct_option)) {
                        correctArr = q.correct_option;
                    } else if (typeof q.correct_option === 'string') {
                        try {
                            const parsed = JSON.parse(q.correct_option);
                            if (Array.isArray(parsed)) correctArr = parsed;
                            else if (typeof parsed === 'object') correctArr = [parsed.a, parsed.b, parsed.c, parsed.d];
                        } catch(e) {
                            if (q.correct_option.includes('|')) {
                                correctArr = q.correct_option.split('|').map(s => s.trim().toUpperCase().includes('Đ') ? 1 : 0);
                            }
                        }
                    }

                    optionsHtml = `
                        <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 12px;">
                            ${stmts.map((stmt, sIdx) => {
                                const stmtIsCorrect = (typeof stmt === 'object' && stmt !== null && stmt.is_correct !== undefined) ? (stmt.is_correct ? true : false) : null;
                                const isTrue = stmtIsCorrect !== null ? stmtIsCorrect : (correctArr[sIdx] == 1 || correctArr[sIdx] === true || correctArr[sIdx] === 'true');
                                const rawStmt = (typeof stmt === 'object' && stmt !== null) ? (stmt.text || '') : (stmt || '');
                                const cleanStmt = String(rawStmt).replace(/^#?\s*([a-d])[\)\.\:]\s*/i, '').trim();
                                return `
                                    <div class="quiz-preview-tf-item" style="padding: 10px 14px; border-radius: 10px; border: 1px solid ${isTrue ? '#A7F3D0' : '#FECDD3'}; background: ${isTrue ? '#F0FDF4' : '#FFF1F2'}; display: flex; justify-content: space-between; align-items: center; gap: 14px;">
                                        <div style="display: flex; gap: 10px; align-items: flex-start; flex: 1;">
                                            <span style="font-weight: 800; color: ${isTrue ? '#065F46' : '#991B1B'}; font-size: 0.95rem;">${labels[sIdx]})</span>
                                            <div class="math-render" style="color: #1E293B; line-height: 1.55; word-break: break-word;">${renderQuestionHtml(cleanStmt)}</div>
                                        </div>
                                        <span class="quiz-preview-tf-badge" style="background: ${isTrue ? '#10B981' : '#EF4444'}; color: #FFFFFF; font-size: 0.75rem; padding: 4px 10px; border-radius: 6px; font-weight: 800; white-space: nowrap; flex-shrink: 0;">
                                            ${isTrue ? '<i class="fa-solid fa-check"></i> ĐÚNG' : '<i class="fa-solid fa-xmark"></i> SAI'}
                                        </span>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `;
                } else if (qType === 'short_answer') {
                    const ansText = q.correct_option || q.short_answer || 'Chưa thiết lập';
                    optionsHtml = `
                        <div class="quiz-preview-sa-item" style="margin-top: 12px; padding: 12px 18px; border-radius: 10px; border: 1.5px solid #86EFAC; background: #F0FDF4; display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
                            <span style="font-weight: 700; color: #166534; display: flex; align-items: center; gap: 6px; font-size: 0.92rem;"><i class="fa-solid fa-key" style="color: #10B981;"></i> Đáp án chính xác:</span>
                            <span class="quiz-preview-sa-ans math-render" style="font-size: 1.15rem; font-weight: 800; color: #059669; background: #FFFFFF; padding: 4px 16px; border-radius: 8px; border: 1px solid #A7F3D0; box-shadow: 0 1px 3px rgba(16,185,129,0.1);">${renderQuestionHtml(ansText)}</span>
                        </div>
                    `;
                }

                // Phương pháp giải / Gợi ý sư phạm (nếu có)
                let hintsBoxHtml = '';
                const resolvedHints = (typeof PedagogicalHints !== 'undefined' && typeof PedagogicalHints.resolveEffectiveHints === 'function')
                    ? PedagogicalHints.resolveEffectiveHints(q, allSourceQuestions)
                    : { hints: Array.isArray(q.pedagogical_hints) ? q.pedagogical_hints : [], isInherited: false };
                if (resolvedHints.hints && resolvedHints.hints.length > 0 && typeof PedagogicalHints !== 'undefined') {
                    hintsBoxHtml = `
                        <div style="margin-top: 14px; background: #FFFBEB; border: 1.5px solid #FDE68A; border-radius: 10px; padding: 12px 16px;">
                            <div style="font-weight: 800; color: #B45309; font-size: 0.88rem; margin-bottom: 8px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                                <i class="fa-solid fa-compass" style="color: #D97706;"></i> Phương pháp giải / Gợi ý sư phạm (${resolvedHints.hints.length} nấc)${resolvedHints.isInherited ? ' <span style="font-size:0.74rem; color:#4338CA; background:#EEF2FF; padding:1px 7px; border-radius:999px;">Kế thừa Master</span>' : ''}
                            </div>
                            ${PedagogicalHints.renderHintsHtml(resolvedHints.hints, { compact: true })}
                        </div>
                    `;
                }

                // Hướng dẫn giải chi tiết
                let expHtml = '';
                if (hasExp) {
                    expHtml = `
                        <div class="quiz-preview-exp-box" style="margin-top: 14px; background: #F0FDF4; border: 1.5px dashed #86EFAC; border-radius: 10px; padding: 14px 18px;">
                            <div style="font-weight: 700; color: #166534; font-size: 0.9rem; margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
                                <i class="fa-solid fa-lightbulb" style="color: #F59E0B;"></i> Hướng dẫn giải chi tiết:
                            </div>
                            <div class="math-render" style="color: #1F2937; line-height: 1.65; font-size: 0.94rem; word-break: break-word;">${renderQuestionHtml(q.explanation)}</div>
                        </div>
                    `;
                } else {
                    expHtml = `
                        <div class="quiz-preview-exp-box" style="margin-top: 10px; font-size: 0.82rem; color: #94A3B8; font-style: italic; display: flex; align-items: center; gap: 6px;">
                            <i class="fa-regular fa-circle-question"></i> Chưa có hướng dẫn giải chi tiết cho câu hỏi này.
                        </div>
                    `;
                }

                return `
                    <div class="full-quiz-q-card" style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 14px; padding: 20px; margin-bottom: 16px; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);">
                        <!-- Header -->
                        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #F1F5F9; padding-bottom: 10px; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span style="font-weight: 800; font-size: 1.05rem; color: #0F172A;">Câu ${idx + 1}</span>
                                <span style="font-size: 0.78rem; color: #94A3B8; font-weight: 600;">(ID: #${q.id})</span>
                            </div>
                            <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
                                ${getQuestionTypeBadgeHtml(q)}
                                <span class="diff-badge diff-${diff.toLowerCase()}">${diff}</span>
                                ${q.skill_tag ? `<span class="badge" style="background:#F1F5F9; color:#475569; font-size:0.75rem; padding: 2px 8px; border-radius: 6px;"><i class="fa-solid fa-tag"></i> ${q.skill_tag}</span>` : ''}
                                ${hasExp ? `<span class="badge" style="background:#ECFDF5; color:#059669; font-size:0.75rem; padding: 2px 8px; border-radius: 6px; font-weight: 600;"><i class="fa-solid fa-circle-check"></i> Có HDG</span>` : ''}
                                ${renderHintCountBadgeHtml(q)}
                            </div>
                        </div>

                        <!-- Question Body + Inline Diagram -->
                        <div class="math-render q-text" style="font-size: 0.98rem; line-height: 1.7; color: #1E293B; margin-bottom: 14px;">
                            ${renderQuestionBodyWithDiagramHtml(q)}
                        </div>

                        <!-- Options & Answers -->
                        ${optionsHtml}

                        <!-- Pedagogical Hints -->
                        ${hintsBoxHtml}

                        <!-- Explanation -->
                        ${expHtml}
                    </div>
                `;
            }).join('');
        }

        modal.classList.add('active');

        // Kích hoạt render KaTeX
        if (window.renderMathInElement) {
            renderMathInElement(body, {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false },
                    { left: "\\(", right: "\\)", display: false }
                ]
            });
        }

        modal.onclick = function(e) {
            if (e.target === modal) closeFullQuizModal();
        };
    };

    window.closeFullQuizModal = function() {
        const modal = document.getElementById('fullQuizModal');
        if (modal) modal.classList.remove('active');
    };

    window.toggleFullQuizExplanations = function() {
        isFullQuizExpVisible = !isFullQuizExpVisible;
        const modalContent = document.getElementById('fullQuizModalContent');
        const btnText = document.getElementById('toggleExpBtnText');
        const toggleBtn = document.getElementById('toggleExpBtn');

        if (isFullQuizExpVisible) {
            if (modalContent) modalContent.classList.remove('hide-answers-solutions');
            if (btnText) btnText.textContent = 'Ẩn đáp án & HDG';
            if (toggleBtn) {
                toggleBtn.style.background = '#ECFDF5';
                toggleBtn.style.color = '#059669';
                toggleBtn.style.borderColor = '#10B981';
            }
        } else {
            if (modalContent) modalContent.classList.add('hide-answers-solutions');
            if (btnText) btnText.textContent = 'Hiện đáp án & HDG';
            if (toggleBtn) {
                toggleBtn.style.background = '#F1F5F9';
                toggleBtn.style.color = '#475569';
                toggleBtn.style.borderColor = '#CBD5E1';
            }
        }
    };

    window.printFullQuiz = function() {
        window.print();
    };

    // ==========================================================
    // QUESTION FAMILY: QUẢN LÝ CỤM BIẾN THỂ & SINH BẰNG AI
    // ==========================================================

    let currentFamilyMaster = null;

    window.getQuestionVariantCount = function(q) {
        if (!q) return 0;
        const qId = String(q.id);
        if (typeof QuestionFamilyEngine !== 'undefined' && QuestionFamilyEngine.localVariantsMap[qId]) {
            return QuestionFamilyEngine.localVariantsMap[qId].length;
        }
        return q.variant_count || 0;
    };

    window.openQuestionFamilyModal = async function(event, questionId) {
        if (event) event.stopPropagation();
        const targetQ = allSourceQuestions.find(q => q.id === questionId) || selectedQuestions.find(q => q.id === questionId);
        if (!targetQ) {
            alert("Không tìm thấy câu hỏi #" + questionId);
            return;
        }

        currentFamilyMaster = targetQ;
        const modal = document.getElementById('questionFamilyModal');
        if (!modal) return;

        // Điền thông tin câu gốc Master
        document.getElementById('qfMasterId').textContent = targetQ.id;
        const detectedTopic = resolveQuestionTopic(targetQ);
        const effectiveDiff = targetQ.difficulty || (detectedTopic ? detectedTopic.level : 'NB');
        const subEl = document.getElementById('qfMasterSub');
        if (subEl) {
            if (detectedTopic) {
                subEl.innerHTML = `
                    <div style="display:flex; align-items:center; gap:8px; margin-top:6px; flex-wrap:wrap;">
                        <span style="background:#EEF2FF; color:#4338CA; border:1.5px solid #C7D2FE; padding:4px 12px; border-radius:8px; font-weight:700; font-size:0.88rem;">
                            <i class="fa-solid fa-shapes"></i> Dạng ${detectedTopic.code}: ${detectedTopic.name}
                        </span>
                        <span class="diff-badge diff-${effectiveDiff.toLowerCase()}" style="font-size:0.75rem;">Mức độ: ${effectiveDiff}</span>
                        ${targetQ.cluster_title ? `<span style="background:#FEF3C7; color:#92400E; border:1px solid #FDE68A; padding:3px 10px; border-radius:8px; font-weight:700; font-size:0.8rem;"><i class="fa-solid fa-cubes"></i> Chùm: ${targetQ.cluster_title}</span>` : ''}
                    </div>
                `;
            } else {
                subEl.textContent = 'Tập hợp các câu hỏi cùng dạng toán, phương pháp giải và các biến thể thay số rèn luyện chống học vẹt';
            }
        }

        document.getElementById('qfMasterBadge').innerHTML = `
            ${getQuestionTypeBadgeHtml(targetQ)}
            <span class="diff-badge diff-${targetQ.difficulty ? targetQ.difficulty.toLowerCase() : 'nb'}">${targetQ.difficulty || 'NB'}</span>
            ${detectedTopic ? `<span class="badge" style="background:#ECFDF5; color:#065F46; border:1px solid #A7F3D0; font-size:0.75rem; padding: 2px 8px; border-radius: 6px; font-weight:700;"><i class="fa-solid fa-bookmark"></i> CĐ ${(typeof MathTopicService !== 'undefined' && MathTopicService.getChuyenDeBadgeLabel) ? MathTopicService.getChuyenDeBadgeLabel(detectedTopic.chuyen_de_id) : detectedTopic.chuyen_de_id}</span>` : ''}
            ${targetQ.skill_tag ? `<span class="badge" style="background:#F1F5F9; color:#475569; font-size:0.75rem; padding: 2px 8px; border-radius: 6px;"><i class="fa-solid fa-tag"></i> ${targetQ.skill_tag}</span>` : ''}
        `;

        document.getElementById('qfMasterText').innerHTML = renderQuestionBodyWithDiagramHtml(targetQ);

        const diagramEl = document.getElementById('qfMasterDiagram');
        if (diagramEl) {
            diagramEl.innerHTML = '';
        }

        // Phương án câu gốc
        document.getElementById('qfMasterOptions').innerHTML = getQuestionAnswerSummaryHtml(targetQ);

        // Lời giải câu gốc
        const expEl = document.getElementById('qfMasterExp');
        if (expEl) {
            if (targetQ.explanation) {
                expEl.innerHTML = `
                    <div style="background: #FFFFFF; border: 1px dashed #A7F3D0; border-radius: 10px; padding: 10px 14px; margin-top: 10px; font-size: 0.88rem; color: #1E293B;">
                        <strong style="color: #065F46;"><i class="fa-solid fa-lightbulb"></i> Lời giải câu gốc:</strong>
                        <div class="math-render" style="margin-top: 4px;">${renderQuestionHtml(targetQ.explanation)}</div>
                    </div>
                `;
            } else {
                expEl.innerHTML = '';
            }
        }

        // Hiển thị Thẻ Tên & Mô tả 2 tầng của Family và đóng editor
        refreshModalFamilyDescUI();
        if (typeof toggleFamilyMetaEditor === 'function') {
            toggleFamilyMetaEditor(false);
        }

        // Tải danh sách biến thể
        await renderFamilyVariantsList();

        modal.classList.add('active');

        // Kích hoạt KaTeX
        if (window.renderMathInElement) {
            renderMathInElement(document.getElementById('qfModalBody'), {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false },
                    { left: "\\(", right: "\\)", display: false }
                ],
                throwOnError: false
            });
        }
    };

    let pendingFamilyMetaSource = 'manual';

    function refreshModalFamilyDescUI() {
        if (!currentFamilyMaster) return;
        const meta = getResolvedFamilyMeta(currentFamilyMaster);
        const titleEl = document.getElementById('qfFamilyTitleDisplay');
        const descEl = document.getElementById('qfFamilyDescDisplay');
        const badgeEl = document.getElementById('qfFamilyMetaSourceBadge');
        if (titleEl) titleEl.textContent = meta.title || 'Chưa đặt tên Family';
        if (descEl) descEl.textContent = meta.description || 'Chưa có mô tả chi tiết cho nhóm này.';
        if (badgeEl) {
            if (meta.source === 'ai') {
                badgeEl.style.background = '#F5F3FF';
                badgeEl.style.color = '#6D28D9';
                badgeEl.textContent = 'AI Gemini';
            } else if (meta.source === 'manual') {
                badgeEl.style.background = '#ECFDF5';
                badgeEl.style.color = '#047857';
                badgeEl.textContent = 'Đã tùy chỉnh';
            } else {
                badgeEl.style.background = '#F1F5F9';
                badgeEl.style.color = '#475569';
                badgeEl.textContent = 'Tự động';
            }
        }
    }

    window.toggleFamilyMetaEditor = function(show) {
        const viewEl = document.getElementById('qfFamilyDescView');
        const editEl = document.getElementById('qfFamilyDescEditor');
        if (!viewEl || !editEl) return;
        if (show && currentFamilyMaster) {
            const meta = getResolvedFamilyMeta(currentFamilyMaster);
            const titleInput = document.getElementById('qfEditFamilyTitle');
            const descInput = document.getElementById('qfEditFamilyDesc');
            if (titleInput) titleInput.value = meta.title || '';
            if (descInput) descInput.value = meta.description || '';
            pendingFamilyMetaSource = 'manual';
            viewEl.style.display = 'none';
            editEl.style.display = 'block';
        } else {
            viewEl.style.display = 'flex';
            editEl.style.display = 'none';
        }
    };

    window.aiSuggestFamilyMetaInModal = async function() {
        if (!currentFamilyMaster || typeof QuestionFamilyEngine === 'undefined') return;
        const btn = document.getElementById('btnAiSuggestFamilyDesc');
        const origHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Đang gợi ý...';
        }
        try {
            const res = await QuestionFamilyEngine.suggestFamilyMetaWithAI(currentFamilyMaster);
            const titleInput = document.getElementById('qfEditFamilyTitle');
            const descInput = document.getElementById('qfEditFamilyDesc');
            if (titleInput) titleInput.value = res.title || '';
            if (descInput) descInput.value = res.description || '';
            pendingFamilyMetaSource = res.source === 'ai' ? 'ai' : 'rule';
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        }
    };

    window.saveFamilyMetaFromModal = async function() {
        if (!currentFamilyMaster || typeof QuestionFamilyEngine === 'undefined') return;
        const titleInput = document.getElementById('qfEditFamilyTitle');
        const descInput = document.getElementById('qfEditFamilyDesc');
        const newTitle = (titleInput?.value || '').trim();
        const newDesc = (descInput?.value || '').trim();
        if (!newTitle) {
            alert('Vui lòng nhập Tên đặc trưng ngắn cho Family.');
            return;
        }
        await QuestionFamilyEngine.saveFamilyMeta(currentFamilyMaster, {
            title: newTitle,
            description: newDesc,
            source: pendingFamilyMetaSource || 'manual'
        });
        [allSourceQuestions, selectedQuestions].forEach(list => {
            const idx = list.findIndex(q => String(q.id) === String(currentFamilyMaster.id));
            if (idx !== -1) {
                list[idx].family_title = newTitle;
                list[idx].family_description = newDesc;
                list[idx].family_label = newTitle;
            }
        });
        refreshModalFamilyDescUI();
        toggleFamilyMetaEditor(false);
        renderSourceQuestions();
        renderSelectedQuestions();
    };

    window.deleteQuestion = async function(qId) {
        const vCount = typeof getVariantCountForQuestion === 'function' ? getVariantCountForQuestion(qId) : 0;
        const msg = `Bạn có chắc muốn xóa vĩnh viễn câu hỏi #${qId}${vCount > 0 ? ` (cùng ${vCount} biến thể trong Family)` : ''} khỏi ngân hàng câu hỏi?`;
        if (!confirm(msg)) return;

        allQuestions = allQuestions.filter(item => String(item.id) !== String(qId));
        selectedQuestions = selectedQuestions.filter(item => String(item.id) !== String(qId));

        try {
            if (currentMaterial && currentMaterial.id) {
                localStorage.setItem('toansmart_mq_' + currentMaterial.id, JSON.stringify(selectedQuestions));
            }
            const dbQs = JSON.parse(localStorage.getItem('db_questions') || '[]');
            if (Array.isArray(dbQs) && dbQs.length > 0) {
                localStorage.setItem('db_questions', JSON.stringify(dbQs.filter(q => String(q.id) !== String(qId))));
            }
            const famMap = JSON.parse(localStorage.getItem('toansmart_question_families') || '{}');
            if (famMap && typeof famMap === 'object' && famMap[String(qId)]) {
                delete famMap[String(qId)];
                localStorage.setItem('toansmart_question_families', JSON.stringify(famMap));
                if (window.QuestionFamilyEngine && typeof window.QuestionFamilyEngine.loadLocalCache === 'function') {
                    window.QuestionFamilyEngine.loadLocalCache();
                }
            }
            const deletedIds = JSON.parse(localStorage.getItem('toansmart_deleted_question_ids') || '[]');
            const idStr = String(qId);
            if (!deletedIds.map(String).includes(idStr)) {
                deletedIds.push(idStr);
                localStorage.setItem('toansmart_deleted_question_ids', JSON.stringify(deletedIds));
            }
        } catch (e) {}

        if (isOnline && typeof supabaseClient !== 'undefined' && supabaseClient) {
            try {
                if (currentMaterial && currentMaterial.id) {
                    await supabaseClient.from('material_questions').delete().eq('material_id', currentMaterial.id).eq('question_id', qId);
                }
                await supabaseClient.from('questions').delete().eq('id', qId);
            } catch (e) {}
        }

        renderSourceQuestions();
        renderSelectedQuestions();
    };

    window.closeQuestionFamilyModal = function() {
        const modal = document.getElementById('questionFamilyModal');
        if (modal) modal.classList.remove('active');
        currentFamilyMaster = null;
    };

    async function renderFamilyVariantsList() {
        if (!currentFamilyMaster) return;
        const container = document.getElementById('qfVariantsContainer');
        const countBadge = document.getElementById('qfVariantCountBadge');

        let variants = [];
        if (typeof QuestionFamilyEngine !== 'undefined') {
            variants = await QuestionFamilyEngine.getVariants(currentFamilyMaster.id);
        }

        if (countBadge) countBadge.textContent = variants.length;

        // Cập nhật lại số lượng hiển thị trên trang chính
        currentFamilyMaster.variant_count = variants.length;
        document.querySelectorAll(`.v-count-${currentFamilyMaster.id}`).forEach(el => {
            el.textContent = variants.length;
        });

        if (variants.length === 0) {
            container.innerHTML = `
                <div style="background: #FFFFFF; border: 1.5px dashed #CBD5E1; border-radius: 14px; padding: 36px 20px; text-align: center; color: #64748B;">
                    <i class="fa-solid fa-clone" style="font-size: 2.2rem; color: #CBD5E1; margin-bottom: 10px;"></i>
                    <h5 style="margin: 0 0 6px 0; font-size: 1rem; color: #1E293B; font-weight: 700;">Chưa có biến thể thay số nào</h5>
                    <p style="margin: 0 0 16px 0; font-size: 0.85rem;">Nhấn nút <b>"AI Sinh +3 Biến thể"</b> ở trên để tạo ngay 3 câu hỏi cùng dạng toán chỉ khác số liệu!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = variants.map((v, idx) => {
            let ansSummary = '';
            if (v.question_type === 'short_answer') {
                ansSummary = `<span style="font-weight: 700; color: #059669;"><i class="fa-solid fa-key"></i> Đáp số mới: <strong>${v.options?.[0] || v.correct_option || 'Chưa có'}</strong></span>`;
            } else if (v.question_type === 'true_false') {
                ansSummary = `<span style="font-weight: 700; color: #7E22CE;"><i class="fa-solid fa-square-check"></i> Đ/S biến thể</span>`;
            } else {
                const optIndex = (typeof v.correct_option === 'number') ? v.correct_option : parseInt(v.correct_option) || 0;
                const letters = ['A', 'B', 'C', 'D'];
                ansSummary = `<span style="font-weight: 700; color: #0369A1;"><i class="fa-solid fa-check"></i> Phương án đúng mới: ${letters[optIndex] || 'A'}</span>`;
            }

            return `
                <div class="q-variant-card" style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(15,23,42,0.02);">
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #F1F5F9; padding-bottom: 8px; margin-bottom: 10px;">
                        <div style="display: flex; gap: 8px; align-items: center;">
                            <span style="font-weight: 800; font-size: 0.92rem; color: #0F172A;"><i class="fa-solid fa-bezier-curve" style="color: #10B981;"></i> Biến thể #${idx + 1}</span>
                            <span style="font-size: 0.75rem; color: #94A3B8;">(ID: #${v.id})</span>
                            ${getQuestionTypeBadgeHtml(v)}
                        </div>
                        <div style="display: flex; gap: 5px; align-items: center; flex-wrap: wrap;">
                            <button type="button" class="btn" onclick="editVariantFromModal('${v.id}')" style="padding: 4px 8px; font-size: 0.74rem; border: 1px solid #CBD5E1; background: #FFFFFF; color: #334155; border-radius: 6px; cursor: pointer; font-weight: 700;" title="Chỉnh sửa đề bài, hình vẽ TikZ và đáp án của biến thể này">
                                <i class="fa-solid fa-pen-to-square"></i> Sửa
                            </button>
                            <button type="button" class="btn" onclick="promoteVariantFromModal('${v.id}')" style="padding: 4px 8px; font-size: 0.74rem; border: 1px solid #C7D2FE; background: #EEF2FF; color: #4338CA; border-radius: 6px; cursor: pointer; font-weight: 700;" title="Đặt biến thể này làm Master mới của Family">
                                <i class="fa-solid fa-crown"></i> Đặt làm Master
                            </button>
                            <button type="button" class="btn" onclick="detachVariantFromModal('${v.id}')" style="padding: 4px 8px; font-size: 0.74rem; border: 1px solid #BAE6FD; background: #F0F9FF; color: #0369A1; border-radius: 6px; cursor: pointer; font-weight: 700;" title="Tách biến thể này thành một nhóm Master độc lập mới">
                                <i class="fa-solid fa-code-branch"></i> Tách nhóm
                            </button>
                            <button type="button" class="btn" onclick="toggleMoveVariantPicker('${v.id}')" style="padding: 4px 8px; font-size: 0.74rem; border: 1px solid #DDD6FE; background: #F5F3FF; color: #6D28D9; border-radius: 6px; cursor: pointer; font-weight: 700;" title="Chuyển biến thể này sang nhóm Family khác">
                                <i class="fa-solid fa-right-left"></i> Chuyển nhóm
                            </button>
                            <button type="button" class="btn" onclick="deleteVariantFromModal('${v.id}')" style="padding: 4px 8px; font-size: 0.74rem; border: 1px solid #FECDD3; background: #FFF1F2; color: #EF4444; border-radius: 6px; cursor: pointer;">
                                <i class="fa-solid fa-trash-can"></i> Xóa
                            </button>
                        </div>
                    </div>
                    <div id="move_picker_${v.id}" style="display: none; background: #F5F3FF; border: 1px solid #DDD6FE; border-radius: 8px; padding: 8px 10px; margin-bottom: 10px; gap: 6px; align-items: center; flex-wrap: wrap;">
                        <select id="move_target_select_${v.id}" style="flex: 1; min-width: 220px; padding: 5px 8px; font-size: 0.78rem; border: 1px solid #CBD5E1; border-radius: 6px; background: #FFFFFF;"></select>
                        <button type="button" onclick="confirmMoveVariantFromModal('${v.id}')" style="padding: 5px 12px; font-size: 0.76rem; font-weight: 700; border-radius: 6px; border: none; background: #6D28D9; color: #FFFFFF; cursor: pointer;">Chuyển</button>
                        <button type="button" onclick="document.getElementById('move_picker_${v.id}').style.display='none'" style="padding: 5px 9px; font-size: 0.76rem; border-radius: 6px; border: 1px solid #CBD5E1; background: #FFFFFF; color: #475569; cursor: pointer;">Hủy</button>
                    </div>

                    <!-- Đề bài & Hình vẽ biến thể -->
                    <div class="math-render" style="font-size: 0.94rem; line-height: 1.65; color: #1E293B; margin-bottom: 10px;">
                        ${renderQuestionBodyWithDiagramHtml(v)}
                    </div>

                    ${(Array.isArray(v.options) && v.options.length > 0 && v.question_type !== 'short_answer') ? `
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 6px; margin-bottom: 8px;">
                            ${v.options.map((opt, oIdx) => {
                                const optText = (typeof opt === 'object' && opt !== null) ? (opt.text || '') : String(opt || '');
                                const isCor = (v.question_type === 'true_false')
                                    ? (typeof opt === 'object' ? !!opt.is_correct : false)
                                    : (Number(v.correct_option) === oIdx);
                                return `<div class="math-render" style="font-size: 0.84rem; padding: 5px 9px; border-radius: 7px; border: 1px solid ${isCor ? '#86EFAC' : '#E2E8F0'}; background: ${isCor ? '#F0FDF4' : '#FFFFFF'}; font-weight: ${isCor ? '700' : '400'}; color: #1E293B;">${renderQuestionHtml(optText)}</div>`;
                            }).join('')}
                        </div>
                    ` : ''}

                    <!-- Đáp án biến thể -->
                    <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px 12px; font-size: 0.85rem; margin-bottom: 8px;">
                        ${ansSummary}
                    </div>

                    <!-- Lời giải biến thể nếu có -->
                    ${v.explanation ? `
                        <div style="font-size: 0.82rem; color: #64748B; background: #F0FDF4; border: 1px dashed #86EFAC; border-radius: 8px; padding: 8px 12px;">
                            <strong style="color: #166534;"><i class="fa-solid fa-lightbulb"></i> Lời giải chi tiết biến thể:</strong>
                            <div class="math-render" style="margin-top: 3px;">${renderQuestionHtml(v.explanation)}</div>
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');

        // Render KaTeX cho danh sách biến thể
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

    window.generateMoreVariantsFromModal = async function(count = 3) {
        if (!currentFamilyMaster) return;
        if (typeof count !== 'number' || isNaN(count) || count < 1) {
            count = 3;
        }

        const btn = document.getElementById(count === 1 ? 'btnModalAdd1Variant' : 'btnModalAdd3Variants');
        const origText = btn ? btn.innerHTML : '';
        if (btn) {
            btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Đang sinh...';
            btn.disabled = true;
        }

        try {
            const created = await QuestionFamilyEngine.generateMultipleVariants(currentFamilyMaster, count);
            await renderFamilyVariantsList();
            alert(`🎉 Đã sinh thành công ${created.length} câu hỏi biến thể thay số cho Câu hỏi #${currentFamilyMaster.id}!`);
        } catch (err) {
            alert("Lỗi khi sinh biến thể: " + err.message);
        } finally {
            if (btn) {
                btn.innerHTML = origText;
                btn.disabled = false;
            }
        }
    };

    window.deleteVariantFromModal = async function(variantId) {
        if (!currentFamilyMaster) return;
        if (confirm("Bạn có chắc muốn xóa biến thể này khỏi Question Family?")) {
            QuestionFamilyEngine.deleteVariant(currentFamilyMaster.id, variantId);
            await renderFamilyVariantsList();
            renderSourceQuestions();
            renderSelectedQuestions();
        }
    };

    window.promoteVariantFromModal = async function(variantId) {
        if (!currentFamilyMaster || typeof QuestionFamilyEngine === 'undefined') return;
        if (!confirm(`Đặt biến thể #${variantId} lên làm câu Master mới của Family? Câu Master #${currentFamilyMaster.id} hiện tại sẽ chuyển thành biến thể trong nhóm.`)) {
            return;
        }
        const oldMasterId = currentFamilyMaster.id;
        const res = await QuestionFamilyEngine.promoteVariantToMaster(currentFamilyMaster, variantId);
        if (!res || !res.newMaster) return;

        allSourceQuestions = allSourceQuestions.map(q => String(q.id) === String(oldMasterId) ? { ...res.newMaster, order_index: q.order_index } : q);
        selectedQuestions = selectedQuestions.map(q => String(q.id) === String(oldMasterId) ? { ...res.newMaster, order_index: q.order_index } : q);
        renderSourceQuestions();
        renderSelectedQuestions();
        await openQuestionFamilyModal(null, res.newMaster.id);
    };

    window.detachVariantFromModal = async function(variantId) {
        if (!currentFamilyMaster || typeof QuestionFamilyEngine === 'undefined') return;
        if (!confirm(`Tách biến thể #${variantId} ra thành một câu Master độc lập mới (0 biến thể)?`)) {
            return;
        }
        const currentMasterInSelected = selectedQuestions.some(q => String(q.id) === String(currentFamilyMaster.id));
        const res = await QuestionFamilyEngine.detachVariantToMaster(currentFamilyMaster, variantId);
        if (!res || !res.newStandaloneMaster) return;

        if (!allSourceQuestions.some(q => String(q.id) === String(res.newStandaloneMaster.id))) {
            allSourceQuestions.push(res.newStandaloneMaster);
        }
        if (currentMasterInSelected && !selectedQuestions.some(q => String(q.id) === String(res.newStandaloneMaster.id))) {
            selectedQuestions.push({ ...res.newStandaloneMaster, order_index: selectedQuestions.length + 1 });
        }
        await renderFamilyVariantsList();
        renderSourceQuestions();
        renderSelectedQuestions();
    };

    window.deleteQuestion = async function(qId) {
        const vCount = typeof getVariantCountForQuestion === 'function' ? getVariantCountForQuestion(qId) : 0;
        const msg = `Bạn có chắc muốn xóa vĩnh viễn câu hỏi #${qId}${vCount > 0 ? ` (cùng ${vCount} biến thể trong Family)` : ''} khỏi ngân hàng câu hỏi?`;
        if (!confirm(msg)) return;

        allQuestions = allQuestions.filter(item => String(item.id) !== String(qId));
        selectedQuestions = selectedQuestions.filter(item => String(item.id) !== String(qId));

        try {
            if (currentMaterial && currentMaterial.id) {
                localStorage.setItem('toansmart_mq_' + currentMaterial.id, JSON.stringify(selectedQuestions));
            }
            const dbQs = JSON.parse(localStorage.getItem('db_questions') || '[]');
            if (Array.isArray(dbQs) && dbQs.length > 0) {
                localStorage.setItem('db_questions', JSON.stringify(dbQs.filter(q => String(q.id) !== String(qId))));
            }
            const famMap = JSON.parse(localStorage.getItem('toansmart_question_families') || '{}');
            if (famMap && typeof famMap === 'object' && famMap[String(qId)]) {
                delete famMap[String(qId)];
                localStorage.setItem('toansmart_question_families', JSON.stringify(famMap));
                if (window.QuestionFamilyEngine && typeof window.QuestionFamilyEngine.loadLocalCache === 'function') {
                    window.QuestionFamilyEngine.loadLocalCache();
                }
            }
            const deletedIds = JSON.parse(localStorage.getItem('toansmart_deleted_question_ids') || '[]');
            const idStr = String(qId);
            if (!deletedIds.map(String).includes(idStr)) {
                deletedIds.push(idStr);
                localStorage.setItem('toansmart_deleted_question_ids', JSON.stringify(deletedIds));
            }
        } catch (e) {}

        if (isOnline && typeof supabaseClient !== 'undefined' && supabaseClient) {
            try {
                if (currentMaterial && currentMaterial.id) {
                    await supabaseClient.from('material_questions').delete().eq('material_id', currentMaterial.id).eq('question_id', qId);
                }
                await supabaseClient.from('questions').delete().eq('id', qId);
            } catch (e) {}
        }

        renderSourceQuestions();
        renderSelectedQuestions();
    };

    window.toggleMoveVariantPicker = function(variantId) {
        const picker = document.getElementById(`move_picker_${variantId}`);
        const sel = document.getElementById(`move_target_select_${variantId}`);
        if (!picker || !sel || !currentFamilyMaster) return;

        const isHidden = picker.style.display === 'none' || !picker.style.display;
        if (!isHidden) {
            picker.style.display = 'none';
            return;
        }
        const otherMasters = allSourceQuestions.filter(q =>
            q && q.is_master !== false && String(q.id) !== String(currentFamilyMaster.id) &&
            (!currentFamilyMaster.topic_id || !q.topic_id || String(q.topic_id) === String(currentFamilyMaster.topic_id))
        );
        if (otherMasters.length === 0) {
            alert('Không có nhóm Master khác cùng dạng toán để chuyển sang.');
            return;
        }
        sel.innerHTML = otherMasters.map(m => {
            const meta = getResolvedFamilyMeta(m);
            const label = `#${m.id} — ${meta.title || 'Family'}`;
            return `<option value="${m.id}">${escapeAttrHtml(label)}</option>`;
        }).join('');
        picker.style.display = 'flex';
    };

    window.confirmMoveVariantFromModal = async function(variantId) {
        if (!currentFamilyMaster || typeof QuestionFamilyEngine === 'undefined') return;
        const sel = document.getElementById(`move_target_select_${variantId}`);
        const targetId = sel ? sel.value : '';
        const targetMaster = allSourceQuestions.find(q => String(q.id) === String(targetId));
        if (!targetMaster) return;

        const res = await QuestionFamilyEngine.moveVariantToFamily(currentFamilyMaster.id, variantId, targetMaster);
        if (!res) return;

        const idxSrcTarget = allSourceQuestions.findIndex(q => String(q.id) === String(targetMaster.id));
        if (idxSrcTarget !== -1) allSourceQuestions[idxSrcTarget].variant_count = res.targetVariantCount;
        const idxSelTarget = selectedQuestions.findIndex(q => String(q.id) === String(targetMaster.id));
        if (idxSelTarget !== -1) selectedQuestions[idxSelTarget].variant_count = res.targetVariantCount;

        await renderFamilyVariantsList();
        renderSourceQuestions();
        renderSelectedQuestions();
    };

    window.deleteQuestion = async function(qId) {
        const vCount = typeof getVariantCountForQuestion === 'function' ? getVariantCountForQuestion(qId) : 0;
        const msg = `Bạn có chắc muốn xóa vĩnh viễn câu hỏi #${qId}${vCount > 0 ? ` (cùng ${vCount} biến thể trong Family)` : ''} khỏi ngân hàng câu hỏi?`;
        if (!confirm(msg)) return;

        allQuestions = allQuestions.filter(item => String(item.id) !== String(qId));
        selectedQuestions = selectedQuestions.filter(item => String(item.id) !== String(qId));

        try {
            if (currentMaterial && currentMaterial.id) {
                localStorage.setItem('toansmart_mq_' + currentMaterial.id, JSON.stringify(selectedQuestions));
            }
            const dbQs = JSON.parse(localStorage.getItem('db_questions') || '[]');
            if (Array.isArray(dbQs) && dbQs.length > 0) {
                localStorage.setItem('db_questions', JSON.stringify(dbQs.filter(q => String(q.id) !== String(qId))));
            }
            const famMap = JSON.parse(localStorage.getItem('toansmart_question_families') || '{}');
            if (famMap && typeof famMap === 'object' && famMap[String(qId)]) {
                delete famMap[String(qId)];
                localStorage.setItem('toansmart_question_families', JSON.stringify(famMap));
                if (window.QuestionFamilyEngine && typeof window.QuestionFamilyEngine.loadLocalCache === 'function') {
                    window.QuestionFamilyEngine.loadLocalCache();
                }
            }
            const deletedIds = JSON.parse(localStorage.getItem('toansmart_deleted_question_ids') || '[]');
            const idStr = String(qId);
            if (!deletedIds.map(String).includes(idStr)) {
                deletedIds.push(idStr);
                localStorage.setItem('toansmart_deleted_question_ids', JSON.stringify(deletedIds));
            }
        } catch (e) {}

        if (isOnline && typeof supabaseClient !== 'undefined' && supabaseClient) {
            try {
                if (currentMaterial && currentMaterial.id) {
                    await supabaseClient.from('material_questions').delete().eq('material_id', currentMaterial.id).eq('question_id', qId);
                }
                await supabaseClient.from('questions').delete().eq('id', qId);
            } catch (e) {}
        }

        renderSourceQuestions();
        renderSelectedQuestions();
    };

    window.generateAiVariantsForQuestion = async function(event, questionId) {
        if (event) event.stopPropagation();
        openQuestionFamilyModal(event, questionId);
    };

    // ==========================================================
    // BỐC CÂU HỎI TỪ NGÂN HÀNG CÂU HỎI (NHCH TOÁN 12)
    // ==========================================================

    let borrowSelectedQuestions = new Set();
    let currentBorrowTopicId = null;

    window.openBorrowFromBankModal = function() {
        const modal = document.getElementById('borrowFromBankModal');
        if (!modal) return;

        borrowSelectedQuestions.clear();
        updateBorrowSelectedCount();

        const targetTitleEl = document.getElementById('borrowTargetTitle');
        if (targetTitleEl && currentMaterial) {
            targetTitleEl.textContent = currentMaterial.title;
        }

        renderBorrowBankTree();

        // Mặc định chọn dạng 19.4 hoặc dạng đầu tiên
        const bankMaterials = (typeof QuestionBankSeed !== 'undefined') ? QuestionBankSeed.getBankMaterials() : [];
        const defaultTopic = bankMaterials.find(m => m.id === 12624) || bankMaterials[0];
        if (defaultTopic) {
            selectBorrowTopic(defaultTopic.id);
        }

        modal.classList.add('active');
    };

    window.closeBorrowFromBankModal = function() {
        const modal = document.getElementById('borrowFromBankModal');
        if (modal) modal.classList.remove('active');
    };

    function renderBorrowBankTree() {
        const container = document.getElementById('borrowBankTreeContainer');
        if (!container) return;

        const chapters = (typeof QuestionBankSeed !== 'undefined') ? QuestionBankSeed.getBankChapters() : [];
        const lessons = (typeof QuestionBankSeed !== 'undefined') ? QuestionBankSeed.getBankLessons() : [];
        const materials = (typeof QuestionBankSeed !== 'undefined') ? QuestionBankSeed.getBankMaterials() : [];

        container.innerHTML = chapters.map(ch => {
            const chLessons = lessons.filter(l => l.chapter_id === ch.id);
            return `
                <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; overflow: hidden; margin-bottom: 8px;">
                    <div style="padding: 10px 12px; background: #EEF2FF; font-weight: 800; font-size: 0.85rem; color: #3730A3; border-bottom: 1px solid #E0E7FF; display: flex; align-items: center; gap: 6px;">
                        <i class="fa-solid fa-bookmark" style="color: #6366F1;"></i> ${ch.title}
                    </div>
                    <div style="padding: 8px;">
                        ${chLessons.map(l => {
                            const lTopics = materials.filter(m => m.lesson_id === l.id);
                            return `
                                <div style="margin-bottom: 8px;">
                                    <div style="font-weight: 700; font-size: 0.82rem; color: #1E293B; padding: 4px 6px; display: flex; align-items: center; gap: 6px;">
                                        <i class="fa-solid fa-folder" style="color: #F59E0B; font-size: 0.8rem;"></i> ${l.title}
                                    </div>
                                    <div style="display: flex; flex-direction: column; gap: 4px; padding-left: 12px; margin-top: 4px;">
                                        ${lTopics.map(m => `
                                            <button type="button" class="btn borrow-topic-btn" id="borrow_topic_btn_${m.id}" onclick="selectBorrowTopic(${m.id})" style="text-align: left; font-size: 0.78rem; padding: 6px 10px; border-radius: 6px; border: 1px solid #E2E8F0; background: #FFFFFF; color: #334155; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: space-between;">
                                                <span><i class="fa-solid fa-shapes" style="color: #8B5CF6; font-size: 0.75rem; margin-right: 4px;"></i> ${m.title}</span>
                                                <span class="badge" style="font-size: 0.7rem; background: #F1F5F9; color: #64748B;">Quiz</span>
                                            </button>
                                        `).join('')}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }).join('');
    }

    window.selectBorrowTopic = function(topicMaterialId) {
        currentBorrowTopicId = topicMaterialId;

        // Highlight selected topic button
        document.querySelectorAll('.borrow-topic-btn').forEach(btn => {
            btn.style.borderColor = '#E2E8F0';
            btn.style.background = '#FFFFFF';
            btn.style.color = '#334155';
        });
        const activeBtn = document.getElementById(`borrow_topic_btn_${topicMaterialId}`);
        if (activeBtn) {
            activeBtn.style.borderColor = '#8B5CF6';
            activeBtn.style.background = '#F5F3FF';
            activeBtn.style.color = '#6D28D9';
        }

        renderBorrowTopicQuestions(topicMaterialId);
    };

    function renderBorrowTopicQuestions(topicMaterialId) {
        const container = document.getElementById('borrowQuestionsContainer');
        if (!container) return;

        const materials = (typeof QuestionBankSeed !== 'undefined') ? QuestionBankSeed.getBankMaterials() : [];
        const currentM = materials.find(m => m.id === topicMaterialId);
        if (!currentM) return;

        // Tìm các câu hỏi Master thuộc dạng này từ allSourceQuestions hoặc MathTopicService
        const matchedQuestions = allSourceQuestions.filter(q => {
            if (!q || q.is_master === false) return false;
            if (q.material_id == topicMaterialId) return true;
            if (currentM.topic_id && q.topic_id == currentM.topic_id) return true;
            if (currentM.topic_code) {
                const autoT = (typeof MathTopicService !== 'undefined') ? MathTopicService.autoDetectTopic(q.question_text) : null;
                if (autoT && (autoT.code === currentM.topic_code || String(autoT.id) === String(currentM.topic_id))) return true;
            }
            return false;
        });

        // Nếu Dạng 19.4 và có câu #28, luôn đảm bảo câu #28 xuất hiện
        if (currentM.topic_code === '19.4' || topicMaterialId === 12624) {
            const q28 = allSourceQuestions.find(q => q.id === 28);
            if (q28 && !matchedQuestions.some(q => q.id === 28)) {
                matchedQuestions.unshift(q28);
            }
        }

        if (matchedQuestions.length === 0) {
            container.innerHTML = `
                <div style="background: #FFFFFF; border: 1.5px dashed #CBD5E1; border-radius: 12px; padding: 40px 20px; text-align: center; color: #64748B;">
                    <i class="fa-solid fa-inbox" style="font-size: 2.2rem; color: #CBD5E1; margin-bottom: 10px;"></i>
                    <h5 style="margin: 0 0 6px 0; font-size: 1rem; color: #1E293B;">Dạng toán này chưa có câu hỏi trong kho nguồn</h5>
                    <p style="margin: 0 0 16px 0; font-size: 0.85rem;">Thầy có thể dùng <b>AI Import Studio</b> để nạp thêm câu hỏi hoặc tạo mới.</p>
                    <a href="import-studio.html" class="btn" style="background: #EEF2FF; color: #4F46E5; border: 1px solid #818CF8; border-radius: 8px; font-weight: 700; text-decoration: none; padding: 6px 14px; display: inline-flex; align-items: center; gap: 6px;">
                        <i class="fa-solid fa-wand-magic-sparkles"></i> Mở AI Import Studio
                    </a>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; background: #FFFFFF; padding: 12px 16px; border-radius: 10px; border: 1px solid #E2E8F0;">
                <div>
                    <h4 style="margin: 0; font-size: 0.98rem; font-weight: 800; color: #1E293B;">${currentM.title}</h4>
                    <span style="font-size: 0.8rem; color: #059669; font-weight: 600;"><i class="fa-solid fa-check-double"></i> Tìm thấy ${matchedQuestions.length} câu hỏi phù hợp trong kho</span>
                </div>
                <button type="button" class="btn" onclick="toggleSelectAllBorrow(${topicMaterialId})" style="font-size: 0.78rem; padding: 6px 12px; background: #F5F3FF; color: #6D28D9; border: 1px solid #C4B5FD; border-radius: 6px; font-weight: 700; cursor: pointer;">
                    <i class="fa-solid fa-check-square"></i> Chọn tất cả
                </button>
            </div>

            <div style="display: flex; flex-direction: column; gap: 12px;">
                ${matchedQuestions.map(q => {
                    const isChecked = borrowSelectedQuestions.has(q.id);
                    const vCount = getQuestionVariantCount(q);

                    return `
                        <div style="background: #FFFFFF; border: 1.5px solid ${isChecked ? '#8B5CF6' : '#E2E8F0'}; border-radius: 12px; padding: 14px; transition: all 0.2s; box-shadow: 0 1px 4px rgba(0,0,0,0.02);">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; border-bottom: 1px solid #F1F5F9; padding-bottom: 6px;">
                                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; margin: 0;">
                                    <input type="checkbox" onchange="toggleBorrowQuestion(${q.id}, this.checked)" ${isChecked ? 'checked' : ''} style="width: 17px; height: 17px; accent-color: #8B5CF6; cursor: pointer;">
                                    <span style="font-weight: 800; font-size: 0.9rem; color: #1E293B;">Câu hỏi #${q.id}</span>
                                    ${getQuestionTypeBadgeHtml(q)}
                                    <span class="diff-badge diff-${q.difficulty ? q.difficulty.toLowerCase() : 'nb'}">${q.difficulty || 'NB'}</span>
                                </label>
                                <div style="display: flex; gap: 6px; align-items: center;">
                                    <span style="font-size: 0.75rem; background: #EEF2FF; color: #4338CA; padding: 2px 8px; border-radius: 6px; font-weight: 700;">
                                        <i class="fa-solid fa-layer-group"></i> ${vCount} biến thể
                                    </span>
                                </div>
                            </div>
                            <div class="math-render" style="font-size: 0.92rem; line-height: 1.6; color: #1E293B; margin-bottom: 8px;">
                                ${renderQuestionBodyWithDiagramHtml(q)}
                            </div>
                            ${renderFamilyMetaChipHtml(q)}
                            <div style="background: #F8FAFC; padding: 6px 10px; border-radius: 6px; font-size: 0.82rem;">
                                ${getQuestionAnswerSummaryHtml(q)}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;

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

    window.toggleBorrowQuestion = function(questionId, isChecked) {
        if (isChecked) {
            borrowSelectedQuestions.add(questionId);
        } else {
            borrowSelectedQuestions.delete(questionId);
        }
        updateBorrowSelectedCount();
    };

    window.toggleSelectAllBorrow = function(topicMaterialId) {
        const checkboxes = document.querySelectorAll('#borrowQuestionsContainer input[type="checkbox"]');
        const allChecked = Array.from(checkboxes).every(cb => cb.checked);
        checkboxes.forEach(cb => {
            cb.checked = !allChecked;
            cb.dispatchEvent(new Event('change'));
        });
    };

    function updateBorrowSelectedCount() {
        const countEl = document.getElementById('borrowSelectedCount');
        if (countEl) countEl.textContent = borrowSelectedQuestions.size;
    }

    window.commitBorrowQuestions = async function() {
        if (!currentMaterial) {
            alert("Vui lòng chọn học liệu đề thi trước khi nạp.");
            return;
        }

        if (borrowSelectedQuestions.size === 0) {
            alert("Thầy chưa chọn câu hỏi nào để nạp. Vui lòng tích chọn câu hỏi trước!");
            return;
        }

        const btn = document.getElementById('btnCommitBorrow');
        const origText = btn ? btn.innerHTML : '';
        if (btn) {
            btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Đang nạp...';
            btn.disabled = true;
        }

        try {
            const toAddIds = Array.from(borrowSelectedQuestions);
            let addedCount = 0;

            for (const qId of toAddIds) {
                const q = allSourceQuestions.find(item => item.id == qId);
                if (q && !selectedQuestions.some(item => item.id == qId)) {
                    selectedQuestions.push({
                        ...q,
                        order_index: selectedQuestions.length + 1
                    });
                    addedCount++;

                    if (isOnline) {
                        try {
                            await supabaseClient.from('material_questions').insert([{
                                material_id: currentMaterial.id,
                                question_id: qId,
                                order_index: selectedQuestions.length
                            }]);
                        } catch (e) {
                            console.warn("Lưu câu hỏi bốc từ NHCH vào CSDL bị gián đoạn, đã lưu local:", e);
                        }
                    }
                }
            }

            try {
                localStorage.setItem('toansmart_mq_' + currentMaterial.id, JSON.stringify(selectedQuestions));
            } catch (e) {}

            renderSelectedQuestions();
            renderSourceQuestions();
            closeBorrowFromBankModal();
            alert(`🎉 Đã nạp thành công ${addedCount} câu hỏi từ Ngân hàng vào đề thi hiện tại!`);
        } catch (err) {
            alert("Lỗi khi bốc câu hỏi: " + err.message);
        } finally {
            if (btn) {
                btn.innerHTML = origText;
                btn.disabled = false;
            }
        }
    };

    // =====================================================
    // AI TẠO PHƯƠNG PHÁP GIẢI / GỢI Ý SƯ PHẠM HÀNG LOẠT
    // =====================================================
    window.bulkGenerateHintsForMaterial = async function() {
        if (typeof PedagogicalHints === 'undefined' || typeof PedagogicalHints.generateHintsWithAI !== 'function') {
            alert('Module PedagogicalHints chưa sẵn sàng.');
            return;
        }
        const targetPool = (selectedQuestions && selectedQuestions.length > 0) ? selectedQuestions : allSourceQuestions;
        const missing = (targetPool || []).filter(q => PedagogicalHints.normalizeHints(q).length === 0);

        if (missing.length === 0) {
            alert('Tất cả câu hỏi trong học liệu hiện tại đều đã có Phương pháp giải / Gợi ý!');
            return;
        }

        if (typeof GeminiKeyManager !== 'undefined' && typeof GeminiKeyManager.ensureKey === 'function') {
            const key = await GeminiKeyManager.ensureKey({
                reason: 'Cần Google Gemini API Key để AI tự động tạo gợi ý sư phạm hàng loạt.'
            });
            if (!key || key.trim().length < 15) return;
        }

        if (!confirm(`Tìm thấy ${missing.length} câu hỏi chưa có Phương pháp giải / Gợi ý.\nBạn muốn AI tự động soạn 1–3 nấc gợi ý (tuyệt đối không lộ đáp án) cho ${missing.length} câu này ngay bây giờ?`)) {
            return;
        }

        let cancelled = false;
        const overlay = document.createElement('div');
        overlay.id = 'bulkHintsProgressOverlay';
        overlay.style.cssText = 'position:fixed; bottom:24px; right:24px; z-index:1200; width:360px; max-width:calc(100vw - 32px); background:#FFFFFF; border:2px solid #F59E0B; border-radius:14px; padding:16px; box-shadow:0 18px 36px rgba(15,23,42,0.22);';
        overlay.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <strong style="color:#92400E; font-size:0.92rem; display:flex; align-items:center; gap:7px;"><i class="fa-solid fa-compass fa-spin" style="color:#D97706;"></i> AI đang tạo gợi ý sư phạm...</strong>
                <span id="bulkHintsCounter" style="font-weight:800; font-size:0.84rem; color:#B45309;">0/${missing.length}</span>
            </div>
            <div style="width:100%; height:8px; background:#FEF3C7; border-radius:999px; overflow:hidden; margin-bottom:10px;">
                <div id="bulkHintsBar" style="width:0%; height:100%; background:linear-gradient(90deg, #F59E0B, #D97706); transition:width 0.25s;"></div>
            </div>
            <div id="bulkHintsStatus" style="font-size:0.78rem; color:#475569; margin-bottom:10px;">Đang khởi chạy...</div>
            <div style="text-align:right;">
                <button type="button" id="btnCancelBulkHints" style="padding:5px 12px; border-radius:7px; border:1px solid #FCA5A5; background:#FEF2F2; color:#B91C1C; font-weight:700; font-size:0.78rem; cursor:pointer;">Dừng lại</button>
            </div>
        `;
        document.body.appendChild(overlay);
        const cancelBtn = document.getElementById('btnCancelBulkHints');
        if (cancelBtn) {
            cancelBtn.onclick = () => {
                cancelled = true;
                cancelBtn.disabled = true;
                cancelBtn.textContent = 'Đang dừng...';
            };
        }

        let successCount = 0;
        let failCount = 0;

        for (let i = 0; i < missing.length; i++) {
            if (cancelled) break;
            const q = missing[i];
            const counterEl = document.getElementById('bulkHintsCounter');
            const barEl = document.getElementById('bulkHintsBar');
            const statusEl = document.getElementById('bulkHintsStatus');
            if (counterEl) counterEl.textContent = `${i + 1}/${missing.length}`;
            if (barEl) barEl.style.width = `${Math.round(((i + 1) / missing.length) * 100)}%`;
            if (statusEl) statusEl.textContent = `Đang xử lý câu #${q.id}...`;

            try {
                const res = await PedagogicalHints.generateHintsWithAI(q, { interactive: false });
                if (res && Array.isArray(res.hints) && res.hints.length > 0) {
                    await persistQuestionFromSharedModal(q.id, { ...q, pedagogical_hints: res.hints }, { skipReload: true, skipMaterialContentSync: true });
                    successCount++;
                } else {
                    failCount++;
                }
            } catch (err) {
                console.warn(`Lỗi tạo gợi ý AI cho câu #${q.id}:`, err);
                failCount++;
                if (err && err.code === 'INVALID_KEY') break;
            }
            if (!cancelled && i < missing.length - 1) {
                await new Promise(r => setTimeout(r, 350));
            }
        }

        if (currentMaterial) {
            currentMaterial.content = JSON.stringify(selectedQuestions);
            if (isOnline) {
                try {
                    await supabaseClient.from('materials').update({ content: currentMaterial.content }).eq('id', currentMaterial.id);
                } catch (e) {}
            }
        }
        await reloadAllQuizQuestions();
        overlay.remove();

        alert(`${cancelled ? 'Đã dừng sớm.\n' : ''}Hoàn tất tạo gợi ý: Thành công ${successCount}/${missing.length} câu${failCount > 0 ? ` (${failCount} câu chưa tạo được)` : ''}.`);
    };

    window.exportSelectedQuestionsToWord = function () {
        if (!selectedQuestions || !selectedQuestions.length) {
            alert('Chưa có câu hỏi nào trong đề để xuất Word!');
            return;
        }
        if (typeof DocxExporter === 'undefined' || typeof DocxExporter.openExportModal !== 'function') {
            alert('Chưa tải được module xuất Word (js/docx-exporter.js).');
            return;
        }
        DocxExporter.openExportModal(selectedQuestions, {
            title: (currentMaterial && currentMaterial.title) ? currentMaterial.title : 'Đề luyện tập Toán'
        });
    };

    window.assignSelectedQuestionsToClass = function () {
        if (!selectedQuestions || !selectedQuestions.length) {
            alert('Chưa có câu hỏi nào trong đề để giao cho lớp!');
            return;
        }
        if (typeof ClassroomAssignModal === 'undefined' || typeof ClassroomAssignModal.openWithQuestions !== 'function') {
            alert('Chưa tải được module giao bài lớp học (js/classroom-assign-modal.js).');
            return;
        }
        ClassroomAssignModal.openWithQuestions(selectedQuestions, {
            title: (currentMaterial && currentMaterial.title) ? currentMaterial.title : 'Đề luyện tập Toán',
            materialId: currentMaterial ? currentMaterial.id : null
        });
    };

});
