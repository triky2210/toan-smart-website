// Toán Smart Website - Study Page Navigation & Content Viewer Logic



document.addEventListener('DOMContentLoaded', async () => {

    const isOnline = (typeof supabaseClient !== 'undefined' && supabaseClient !== null);



    // URL Parameters

    const urlParams = new URLSearchParams(window.location.search);

    const courseId = parseInt(urlParams.get('id') || urlParams.get('course_id') || urlParams.get('courseId')) || 1;
    const currentCourseId = courseId;

    let currentLessonId = parseInt(urlParams.get('lesson_id'));

    let currentMaterialId = parseInt(urlParams.get('material_id'));

    window.activeAssignmentId = parseInt(urlParams.get('assignment_id')) || null;



    // DOM Elements

    const treeContainer = document.getElementById('studyTreeContainer');

    const contentTitle = document.getElementById('studyContentTitle');

    const contentViewer = document.getElementById('studyContentViewer');

    const prevBtn = document.getElementById('prevMaterialBtn');

    const nextBtn = document.getElementById('nextMaterialBtn');

    const backToCourseBtn = document.getElementById('backToCourseBtn');



    // Data buffers

    let currentCourse = null;

    let chapters = [];

    let lessonsMap = {};

    let materialsMap = {};

    let flatMaterials = []; // Danh sách học liệu phẳng để điều hướng Trước/Sau

    let activeMaterialIndex = -1;



    // Trạng thái người dùng

    let isUserLoggedIn = false;

    let isAdminLoggedIn = false;

    let loggedInUser = null;



    // Teacher edit variables

    let targetMaterialId = null;



    // 1. Cấu hình nút quay lại trang chi tiết khóa học

    if (backToCourseBtn) {

        if (window.activeAssignmentId) {

            backToCourseBtn.href = 'student-classes.html';

            backToCourseBtn.innerHTML = '<i class="fa-solid fa-arrow-left"></i> Về bài tập lớp học';

        } else {

            backToCourseBtn.href = `course-detail.html?id=${courseId}`;

        }

    }



    // 2. Xác thực và Header

    await checkAuth();



    async function checkAuth() {

        if (isOnline) {

            try {

                const { data: { session } } = await supabaseClient.auth.getSession();

                if (session && session.user) {

                    isUserLoggedIn = true;

                    loggedInUser = {

                        id: session.user.id,

                        name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],

                        email: session.user.email,

                        username: session.user.user_metadata?.username || session.user.email.split('@')[0]

                    };

                    window.currentStudyUser = loggedInUser;

                    if (session.user.email === 'admin@toansmart.edu.vn' || session.user.email === 'trungtamtoansmart@gmail.com') {

                        isAdminLoggedIn = true;

                    }

                }

            } catch (err) {

                console.error("Lỗi xác thực:", err);

            }

        }



        if (!isUserLoggedIn) {

            const demoAdmin = localStorage.getItem('demo_admin_user');

            const demoStudent = localStorage.getItem('demo_student_user');

            if (demoAdmin) {

                isUserLoggedIn = true;

                isAdminLoggedIn = true;

                const data = JSON.parse(demoAdmin);

                loggedInUser = { name: data.name, email: data.email };

            } else if (demoStudent) {

                isUserLoggedIn = true;

                const data = JSON.parse(demoStudent);

                loggedInUser = { name: data.name, email: data.email };

            }

        }

        initHeaderAuth();

        initAntiInspect();

    }



    function initHeaderAuth() {

        const authContainer = document.getElementById('headerAuthContainer');

        if (!authContainer) return;



        if (isUserLoggedIn && loggedInUser) {

            const avatarChar = loggedInUser.name.charAt(0).toUpperCase();

            authContainer.innerHTML = `

                <div class="user-profile-menu">

                    <div class="profile-trigger" id="profileTrigger">

                        <div class="user-avatar">${avatarChar}</div>

                        <span class="user-name-span" style="font-weight: 600;">${loggedInUser.name}</span>

                        <i class="fa-solid fa-chevron-down" style="font-size: 0.7rem; margin-left: 4px;"></i>

                    </div>

                    <div class="profile-dropdown-menu" id="profileDropdown">

                        <div class="profile-dropdown-header">

                            <span class="user-name">${loggedInUser.name}</span>

                            <span class="user-email">${loggedInUser.email}</span>

                        </div>

                        <ul class="profile-dropdown-list">

                            ${isAdminLoggedIn ? `

                                <li class="profile-dropdown-item"><a href="admin.html"><i class="fa-solid fa-gauge"></i> Trang Dashboard</a></li>

                            ` : ''}

                            <li class="profile-dropdown-item logout-btn"><button id="headerLogoutBtn" style="border: none; background: none; width: 100%; text-align: left; padding: 10px 12px; cursor: pointer;"><i class="fa-solid fa-right-from-bracket"></i> Đăng xuất</button></li>

                        </ul>

                    </div>

                </div>

            `;



            const trigger = document.getElementById('profileTrigger');

            const dropdown = document.getElementById('profileDropdown');



            if (trigger && dropdown) {

                trigger.addEventListener('click', (e) => {

                    e.stopPropagation();

                    dropdown.classList.toggle('active');

                });

                document.addEventListener('click', (e) => {

                    if (!trigger.contains(e.target) && !dropdown.contains(e.target)) {

                        dropdown.classList.remove('active');

                    }

                });

            }



            const logoutBtn = document.getElementById('headerLogoutBtn');

            if (logoutBtn) {

                logoutBtn.addEventListener('click', async () => {

                    if (isOnline) {

                        await supabaseClient.auth.signOut();

                    } else {

                        localStorage.removeItem('demo_admin_user');

                        localStorage.removeItem('demo_student_user');

                    }

                    alert("Đã đăng xuất!");

                    window.location.href = 'index.html';

                });

            }

        } else {

            authContainer.innerHTML = `

                <a href="login.html" class="btn btn-primary" id="headerLoginBtn" style="padding: 8px 20px;"><i class="fa-solid fa-user-lock" style="margin-right: 6px;"></i> Đăng nhập</a>

            `;

            const loginBtn = document.getElementById('headerLoginBtn');

            if (loginBtn) {

                loginBtn.addEventListener('click', () => {

                    sessionStorage.setItem('redirectAfterLogin', window.location.href);

                });

            }

        }

    }



    // Mobile menu & sidebar drawer toggles
    const menuToggle = document.querySelector('.menu-toggle');
    const navMenu = document.querySelector('.nav-menu');
    const sidebarDrawerEl = document.getElementById('studySidebar');
    const sidebarBackdropEl = document.getElementById('studySidebarBackdrop');
    const mobileSidebarToggleBtn = document.getElementById('mobileSidebarToggleBtn');
    const closeMobileSidebarBtn = document.getElementById('closeMobileSidebarBtn');

    function closeMobileNav() {
        if (navMenu) navMenu.classList.remove('active');
        document.body.classList.remove('mobile-nav-open');
        const icon = menuToggle ? menuToggle.querySelector('i') : null;
        if (icon) {
            icon.classList.add('fa-bars');
            icon.classList.remove('fa-xmark');
        }
    }

    function openMobileSidebar() {
        if (!sidebarDrawerEl) return;
        sidebarDrawerEl.classList.add('mobile-open');
        if (sidebarBackdropEl) sidebarBackdropEl.classList.add('open');
        document.body.classList.add('mobile-sidebar-open');
    }

    function closeMobileSidebar() {
        if (sidebarDrawerEl) sidebarDrawerEl.classList.remove('mobile-open');
        if (sidebarBackdropEl) sidebarBackdropEl.classList.remove('open');
        document.body.classList.remove('mobile-sidebar-open');
    }

    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', () => {
            closeMobileSidebar();
            const isOpen = navMenu.classList.toggle('active');
            document.body.classList.toggle('mobile-nav-open', isOpen);
            const icon = menuToggle.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-bars', !isOpen);
                icon.classList.toggle('fa-xmark', isOpen);
            }
        });
        navMenu.querySelectorAll('.nav-link').forEach(a => {
            a.addEventListener('click', () => closeMobileNav());
        });
    }

    if (mobileSidebarToggleBtn) {
        mobileSidebarToggleBtn.addEventListener('click', () => {
            closeMobileNav();
            openMobileSidebar();
        });
    }
    if (closeMobileSidebarBtn) {
        closeMobileSidebarBtn.addEventListener('click', closeMobileSidebar);
    }
    if (sidebarBackdropEl) {
        sidebarBackdropEl.addEventListener('click', closeMobileSidebar);
    }



    // 3. Tải dữ liệu khóa học (hoặc chạy thẳng đề tự chọn từ Bài tập lớp học nếu có assignment_id)
    if (window.activeAssignmentId) {
        const asgnMeta = await loadAssignmentMetaIfNeeded();
        const asgn = asgnMeta && asgnMeta.assignment;
        const hasCustomQs = Array.isArray(asgn?.custom_questions) && asgn.custom_questions.length > 0;
        if (asgn && (hasCustomQs || !currentMaterialId)) {
            const sidebarEl = treeContainer ? treeContainer.closest('.study-sidebar') : document.querySelector('.study-sidebar');
            if (sidebarEl) sidebarEl.style.display = 'none';
            if (mobileSidebarToggleBtn) mobileSidebarToggleBtn.style.display = 'none';
            if (prevBtn) prevBtn.style.display = 'none';
            if (nextBtn) nextBtn.style.display = 'none';
            if (contentTitle) contentTitle.textContent = asgn.title || 'Bài tập lớp học';
            await initQuizEngine({
                id: asgn.material_id || ('asgn_' + asgn.id),
                title: asgn.title || 'Bài tập lớp học',
                type: 'quiz',
                custom_questions: hasCustomQs ? asgn.custom_questions : null
            });
            return;
        }
    }

    await loadStudyData();



    async function loadStudyData() {

        // Clear maps to prevent duplication on data reload

        lessonsMap = {};

        materialsMap = {};



        if (isOnline) {

            try {

                // Tải khóa học

                const { data: cData } = await supabaseClient.from('courses').select('*').eq('id', courseId).single();

                currentCourse = cData;



                // Tải chương

                const { data: chData } = await supabaseClient.from('chapters').select('*').eq('course_id', courseId).order('order_index', { ascending: true });

                chapters = chData;



                const chIds = chapters.map(ch => ch.id);

                if (chIds.length > 0) {

                    // Tải bài giảng

                    const { data: lData } = await supabaseClient.from('lessons').select('*').in('chapter_id', chIds).order('order_index', { ascending: true });



                    const lIds = [];

                    lData.forEach(lesson => {

                        if (!lessonsMap[lesson.chapter_id]) lessonsMap[lesson.chapter_id] = [];

                        lessonsMap[lesson.chapter_id].push(lesson);

                        lIds.push(lesson.id);

                    });



                    // Tải học liệu

                    if (lIds.length > 0) {

                        const { data: mData } = await supabaseClient.from('materials').select('*').in('lesson_id', lIds).order('order_index', { ascending: true });

                        mData.forEach(m => {

                            if (!materialsMap[m.lesson_id]) materialsMap[m.lesson_id] = [];

                            materialsMap[m.lesson_id].push(m);

                        });

                    }

                }

            } catch (err) {
                console.error("Lỗi Supabase, tải offline:", err);
                loadOfflineStudyData();
            }

            if (!currentCourse || !chapters || chapters.length === 0) {
                loadOfflineStudyData();
            }
        } else {
            loadOfflineStudyData();
        }



        // Đảm bảo các bài học đều có sẵn học liệu Quiz Test (kể cả ID=30159 của bài 3006)

        ensureQuizMaterialsInMap();



        // Tạo danh sách phẳng để điều hướng trước/sau

        buildFlatMaterialsList();



        // Xác định học liệu hiển thị mặc định hoặc theo URL

        if (flatMaterials.length > 0) {

            if (!currentMaterialId) {

                // Mặc định chọn học liệu đầu tiên mở khóa

                const firstAllowed = flatMaterials.find(m => m.is_preview || isUserLoggedIn);

                if (firstAllowed) {

                    currentMaterialId = firstAllowed.id;

                    currentLessonId = firstAllowed.lesson_id;

                } else {

                    currentMaterialId = flatMaterials[0].id;

                    currentLessonId = flatMaterials[0].lesson_id;

                }

            }

            activeMaterialIndex = flatMaterials.findIndex(m => m.id == currentMaterialId);



            // Nếu vẫn chưa tìm thấy activeMaterialIndex mà currentMaterialId có truyền trên URL

            if (activeMaterialIndex === -1 && currentMaterialId) {

                const foundQuiz = flatMaterials.find(m => m.type === 'quiz' || m.id == currentMaterialId);

                if (foundQuiz) {

                    activeMaterialIndex = flatMaterials.indexOf(foundQuiz);

                } else if (flatMaterials.length > 0) {

                    activeMaterialIndex = 0;

                }

            }

        }



        // Vẽ sidebar và nội dung

        renderSidebarTree();

        loadActiveMaterial();

    }



    function ensureQuizMaterialsInMap() {
        // Chỉ chạy cho các khóa học thông thường nếu cần, KHÔNG can thiệp vào Khóa NHCH (1200)
        if (currentCourseId == 1200 || currentCourseId == 1100 || (currentCourse && currentCourse.course_type === 'question_bank')) {
            return;
        }

        // Không tự tiện chèn câu hỏi mẫu lạc loài nếu bài học chưa có quiz
    }



    function loadOfflineStudyData() {
        const dbCourses = JSON.parse(localStorage.getItem('db_courses')) || [];
        const dbChapters = JSON.parse(localStorage.getItem('db_chapters')) || [];
        const dbLessons = JSON.parse(localStorage.getItem('db_lessons')) || [];
        const dbMaterials = JSON.parse(localStorage.getItem('db_materials')) || [];

        currentCourse = dbCourses.find(c => c.id == courseId);

        // Fallback sang QuestionBankSeed nếu là khóa NHCH (1100 hoặc 1200)
        if (!currentCourse && typeof QuestionBankSeed !== 'undefined') {
            const bankCourses = QuestionBankSeed.getBankCourses ? QuestionBankSeed.getBankCourses() : [QuestionBankSeed.getBankCourse()];
            const bankCourse = bankCourses.find(c => c && c.id == courseId);
            if (bankCourse) {
                currentCourse = bankCourse;
                chapters = QuestionBankSeed.getBankChapters().filter(ch => ch.course_id == courseId);
                const bankLessons = QuestionBankSeed.getBankLessons();
                const bankMaterials = QuestionBankSeed.getBankMaterials();
                chapters.forEach(ch => {
                    lessonsMap[ch.id] = bankLessons.filter(l => l.chapter_id == ch.id);
                    lessonsMap[ch.id].forEach(l => {
                        materialsMap[l.id] = bankMaterials.filter(m => m.lesson_id == l.id);
                    });
                });
                return;
            }
        }

        chapters = dbChapters.filter(ch => ch.course_id == courseId).sort((a, b) => a.order_index - b.order_index);

        chapters.forEach(ch => {
            lessonsMap[ch.id] = dbLessons.filter(l => l.chapter_id == ch.id).sort((a, b) => a.order_index - b.order_index);
            lessonsMap[ch.id].forEach(l => {
                materialsMap[l.id] = dbMaterials.filter(m => m.lesson_id == l.id).sort((a, b) => a.order_index - b.order_index);
            });
        });
    }



    function buildFlatMaterialsList() {

        flatMaterials = [];

        chapters.forEach(ch => {

            const lessons = lessonsMap[ch.id] || [];

            lessons.forEach(l => {

                const materials = materialsMap[l.id] || [];

                materials.forEach(m => {

                    flatMaterials.push(m);

                });

            });

        });

    }



    // 4. Vẽ Sidebar mục lục chỉ hiển thị danh sách học liệu của Bài học hiện tại

    function renderSidebarTree(activeChapter, activeLessonId) {

        if (!treeContainer) return;

        treeContainer.innerHTML = '';



        if (!activeLessonId) {

            treeContainer.innerHTML = `<div style="text-align: center; padding: 20px; color: var(--text-secondary);">Chưa chọn bài học.</div>`;

            return;

        }



        // Tìm thông tin bài học hiện tại để làm tiêu đề và làm link quay lại bài học cha

        let activeLesson = null;

        for (let chId in lessonsMap) {

            const foundL = lessonsMap[chId].find(l => l.id == activeLessonId);

            if (foundL) {

                activeLesson = foundL;

                break;

            }

        }



        // Tạo tiêu đề Sidebar hiển thị tên bài và kèm link quay về bài học cha

        const sideHeader = document.createElement('div');

        sideHeader.className = 'study-chapter-title active';

        sideHeader.style.fontWeight = '700';

        sideHeader.style.color = 'var(--text-primary)';

        sideHeader.style.borderLeft = '3px solid var(--accent-color)';

        sideHeader.style.paddingLeft = '8px';

        sideHeader.style.marginBottom = '16px';

        sideHeader.style.fontSize = '0.95rem';



        if (activeLesson) {

            sideHeader.innerHTML = `

                <a href="lesson.html?id=${courseId}&lesson_id=${activeLessonId}" title="Quay lại chi tiết bài học" style="text-decoration: none; color: inherit; display: inline-flex; align-items: center; gap: 8px; transition: color 0.2s;" onmouseover="this.style.color='var(--accent-color)'" onmouseout="this.style.color='inherit'">

                    <i class="fa-solid fa-arrow-left-long" style="color: var(--accent-color); font-size: 0.9rem;"></i>

                    <span>${activeLesson.title}</span>

                </a>

            `;

        } else {

            sideHeader.textContent = "Bài học cùng chủ đề";

        }



        treeContainer.appendChild(sideHeader);



        const materialsList = document.createElement('ul');

        materialsList.className = 'study-materials-list';

        materialsList.style.padding = '0';

        materialsList.style.margin = '0';

        materialsList.style.display = 'flex';

        materialsList.style.flexDirection = 'column';

        materialsList.style.gap = '8px';



        const lMaterials = materialsMap[activeLessonId] || [];

        lMaterials.forEach(m => {

            const mLi = document.createElement('li');

            const isActiveMaterial = (m.id == currentMaterialId);



            mLi.className = `study-material-item ${isActiveMaterial ? 'active' : ''}`;

            mLi.style.listStyle = 'none';

            mLi.style.borderRadius = '8px';

            mLi.style.border = '1px solid ' + (isActiveMaterial ? 'rgba(99, 102, 241, 0.15)' : 'rgba(15, 23, 42, 0.03)');

            mLi.style.background = isActiveMaterial ? 'rgba(99, 102, 241, 0.05)' : '#FFFFFF';

            mLi.style.transition = 'all 0.2s';



            const isLocked = !m.is_preview && !isUserLoggedIn;

            if (isLocked) mLi.classList.add('locked');



            let iconHTML = '<i class="fa-solid fa-circle-play" style="color: #0EA5E9;"></i>';

            if (m.type === 'pdf') iconHTML = '<i class="fa-regular fa-file-pdf" style="color: #EF4444;"></i>';

            else if (m.type === 'text') iconHTML = '<i class="fa-solid fa-file-lines" style="color: #10B981;"></i>';

            else if (m.type === 'quiz') iconHTML = '<i class="fa-solid fa-square-poll-horizontal" style="color: #F59E0B;"></i>';



            const link = document.createElement('a');

            link.href = '#';

            link.style.display = 'flex';

            link.style.alignItems = 'center';

            link.style.gap = '10px';

            link.style.padding = '10px 12px';

            link.style.textDecoration = 'none';

            link.style.fontSize = '0.85rem';

            link.style.fontWeight = isActiveMaterial ? '600' : '500';

            link.style.color = isActiveMaterial ? 'var(--accent-color)' : 'var(--text-secondary)';



            link.innerHTML = `

                <span style="font-size: 1rem; width: 20px; text-align: center; display: flex; align-items: center; justify-content: center;">${iconHTML}</span> 

                <span style="flex-grow: 1;">${m.title}</span> 

                ${isLocked ? '<i class="fa-solid fa-lock" style="font-size: 0.75rem; color: #EF4444;"></i>' : '<i class="fa-solid fa-angle-right" style="font-size: 0.75rem; opacity: 0.5;"></i>'}

            `;



            link.onclick = (e) => {

                e.preventDefault();

                if (isLocked) {

                    alert("Vui lòng đăng ký tài khoản và đăng nhập để xem nội dung học liệu này!");

                    sessionStorage.setItem('redirectAfterLogin', `${window.location.origin}/study.html?id=${courseId}&lesson_id=${activeLessonId}&material_id=${m.id}`);

                    window.location.href = 'login.html';

                } else {

                    currentMaterialId = m.id;

                    currentLessonId = activeLessonId;

                    activeMaterialIndex = flatMaterials.findIndex(item => item.id == m.id);



                    // Cập nhật URL không tải lại trang

                    const newUrl = `${window.location.pathname}?id=${courseId}&lesson_id=${activeLessonId}&material_id=${m.id}`;

                    window.history.pushState({ path: newUrl }, '', newUrl);

                    closeMobileSidebar();

                    loadActiveMaterial();

                }

            };



            mLi.appendChild(link);

            materialsList.appendChild(mLi);

        });



        treeContainer.appendChild(materialsList);

    }



    // 5. Tải và hiển thị nội dung Học liệu chính đang active

    function loadActiveMaterial() {

        if (activeMaterialIndex === -1 || flatMaterials.length === 0) {

            contentTitle.textContent = "Không tìm thấy học liệu";

            contentViewer.innerHTML = `<div style="text-align: center; padding: 100px 0; color: var(--text-secondary);">Khóa học này hiện chưa có học liệu nào được đăng tải.</div>`;

            updateNavButtons();

            return;

        }



        const material = flatMaterials[activeMaterialIndex];



        if (isAdminLoggedIn) {
            const canAssignToClass = (material.type === 'quiz' || material.type === 'exercise') && !window.activeAssignmentId;

            contentTitle.innerHTML = `

                <span>${material.title}</span>

                <button id="materialTitleEditBtn" class="edit-btn" title="Chỉnh sửa tên học liệu" style="background: none; border: none; color: var(--text-secondary); cursor: pointer; margin-left: 12px; font-size: 1.15rem; transition: color 0.2s; display: inline-flex !important; align-items: center;"><i class="fa-solid fa-pen"></i></button>

                <button id="materialTitleGearBtn" class="gear-btn" title="Cấu hình nội dung học liệu" style="background: none; border: none; color: var(--text-secondary); cursor: pointer; margin-left: 8px; font-size: 1.15rem; transition: color 0.2s; display: inline-flex !important; align-items: center;"><i class="fa-solid fa-gear"></i></button>

                ${canAssignToClass ? `<button id="materialTitleAssignBtn" class="study-assign-btn" title="Giao học liệu này cho lớp"><i class="fa-solid fa-paper-plane"></i> Giao cho lớp</button>` : ''}

            `;



            document.getElementById('materialTitleEditBtn').addEventListener('click', () => {

                openEditNameModal(material);

            });

            document.getElementById('materialTitleGearBtn').addEventListener('click', () => {

                if (material.type === 'quiz') {

                    window.location.href = `material-manage.html?id=${courseId}&lesson_id=${material.lesson_id}&material_id=${material.id}`;

                } else {

                    openMaterialGearModal(material);

                }

            });

            const assignBtn = document.getElementById('materialTitleAssignBtn');
            if (assignBtn) {
                assignBtn.addEventListener('click', () => {
                    if (typeof ClassroomAssignModal === 'undefined') {
                        alert('Chưa tải được hộp thoại giao bài.');
                        return;
                    }
                    let qs = [];
                    if (typeof currentQuizState !== 'undefined' && currentQuizState && String(currentQuizState.materialId) === String(material.id) && Array.isArray(currentQuizState.questions)) {
                        qs = currentQuizState.questions;
                    } else if (typeof QuestionBankSeed !== 'undefined' && typeof QuestionBankSeed.getQuestionsByMaterial === 'function') {
                        qs = QuestionBankSeed.getQuestionsByMaterial(material.id) || [];
                    }
                    ClassroomAssignModal.openWithQuestions(qs, {
                        title: material.title || 'Bài tập luyện tập',
                        materialId: material.id
                    });
                });
            }

        } else {

            contentTitle.textContent = material.title;

        }



        contentViewer.innerHTML = '';



        // Tìm Lesson và Chapter tương ứng với học liệu hiện tại để dựng Breadcrumb & Sidebar

        let studyLesson = null;

        let studyChapter = null;



        for (let chId in lessonsMap) {

            const foundL = lessonsMap[chId].find(l => l.id == material.lesson_id);

            if (foundL) {

                studyLesson = foundL;

                studyChapter = chapters.find(ch => ch.id == chId);

                break;

            }

        }



        // Render Breadcrumb (Chương > Bài)

        const breadcrumb = document.getElementById('studyBreadcrumb');

        if (breadcrumb && studyChapter && studyLesson) {

            breadcrumb.innerHTML = `

                <a href="course-detail.html?id=${courseId}">${studyChapter.title}</a> <i class="fa-solid fa-angle-right" style="font-size: 0.75rem; margin: 0 4px; color: var(--text-secondary);"></i>

                <a href="lesson.html?id=${courseId}&lesson_id=${studyLesson.id}" style="color: var(--accent-color); font-weight: 600; text-decoration: none;">${studyLesson.title}</a>

            `;

        }



        // Vẽ lại Sidebar mục lục chỉ hiển thị danh sách học liệu của bài hiện tại

        if (studyChapter && studyLesson) {

            renderSidebarTree(studyChapter, studyLesson.id);

        }



        // Lưu trạng thái học gần nhất vào localStorage cho học sinh

        try {

            const studyState = {

                courseId: courseId,

                courseTitle: currentCourse ? currentCourse.title : 'Khóa học ôn thi Toán',

                lessonId: studyLesson ? studyLesson.id : currentLessonId,

                lessonTitle: studyLesson ? studyLesson.title : 'Bài học',

                materialId: material.id,

                materialTitle: material.title,

                materialType: material.type,

                timestamp: new Date().toISOString()

            };

            localStorage.setItem('toansmart_last_study', JSON.stringify(studyState));

        } catch (e) {

            console.error("Lỗi lưu trạng thái học:", e);

        }



        // Kiểm tra quyền xem nội dung học liệu chuyên sâu (trả phí)

        const canView = material.is_preview || isAdminLoggedIn;

        if (!canView) {

            contentViewer.innerHTML = `

                <div style="display: flex; flex-direction: column; flex-grow: 1; height: 100%; width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box;">

                    <div style="position: relative; width: 100%; height: 80vh; min-height: 700px; border-radius: 12px; overflow: hidden; border: 1px solid var(--card-border); background: #f8fafc;">

                        ${material.type === 'video' ? `

                            <div style="width: 100%; height: 100%; filter: blur(15px); opacity: 0.6; pointer-events: none; background: #000; display: flex; align-items: center; justify-content: center;">

                                <i class="fa-solid fa-play" style="font-size: 4rem; color: rgba(255,255,255,0.15);"></i>

                            </div>

                        ` : material.type === 'pdf' ? `

                            <div style="width: 100%; height: 100%; background: #fff; padding: 48px; display: flex; flex-direction: column; gap: 20px; filter: blur(5px); opacity: 0.85; pointer-events: none; user-select: none; box-sizing: border-box;">

                                <div style="width: 50%; height: 36px; background: #64748b; border-radius: 6px; margin-bottom: 24px;"></div>

                                <div style="width: 100%; height: 18px; background: #94a3b8; border-radius: 4px;"></div>

                                <div style="width: 95%; height: 18px; background: #94a3b8; border-radius: 4px;"></div>

                                <div style="width: 90%; height: 18px; background: #94a3b8; border-radius: 4px;"></div>

                                <div style="width: 100%; height: 18px; background: #94a3b8; border-radius: 4px;"></div>

                                <div style="width: 85%; height: 18px; background: #94a3b8; border-radius: 4px;"></div>

                                <div style="width: 95%; height: 18px; background: #94a3b8; border-radius: 4px;"></div>

                                <div style="width: 40%; height: 18px; background: #94a3b8; border-radius: 4px; margin-top: 12px;"></div>

                                <div style="width: 100%; height: 18px; background: #94a3b8; border-radius: 4px;"></div>

                                <div style="width: 90%; height: 18px; background: #94a3b8; border-radius: 4px;"></div>

                            </div>

                        ` : `

                            <div style="padding: 40px; filter: blur(8px); opacity: 0.4; line-height: 2; user-select: none;">

                                <h3 style="font-size: 1.5rem; margin-bottom: 12px;">Bài giảng lý thuyết ôn thi chuyên sâu</h3>

                                <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>

                            </div>

                        `}

                        

                        <!-- Lớp phủ mờ (glassmorphism overlay) -->

                        <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(255, 255, 255, 0.45); backdrop-filter: blur(5px); z-index: 10; text-align: center; padding: 24px; box-sizing: border-box;">

                             <div style="background: #fee2e2; color: #ef4444; width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 20px; box-shadow: var(--shadow-soft);">

                                 <i class="fa-solid fa-lock" style="font-size: 1.8rem;"></i>

                             </div>

                             <h3 style="font-size: 1.35rem; font-weight: 700; margin-bottom: 12px; color: var(--text-main);">Tài liệu & Bài giảng chuyên sâu</h3>

                             <p style="color: var(--text-secondary); max-width: 380px; margin-bottom: 24px; line-height: 1.6; font-size: 0.95rem;">Học liệu này chỉ dành cho học viên đăng ký khóa học chuyên sâu. Bạn hãy đăng ký khóa học để mở khóa toàn bộ bài học ôn thi đắc lực này nhé!</p>

                             <a href="index.html#contact" class="btn btn-primary" style="padding: 12px 28px; border-radius: 8px; font-weight: 600; text-decoration: none; display: inline-block;">Đăng ký khóa học ngay</a>

                        </div>

                    </div>

                </div>

            `;

            updateNavButtons();

            return;

        }



        // Render theo loại học liệu

        if (material.type === 'video') {

            const embedUrl = getYoutubeEmbedUrl(material.url);

            contentViewer.innerHTML = `

                <div class="video-wrapper">

                    <iframe src="${embedUrl}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>

                </div>

                <p style="margin-top: 16px; color: var(--text-secondary); line-height: 1.6;"><i class="fa-solid fa-circle-info"></i> Thầy Dương khuyên học viên nên ghi chép công thức cẩn thận vào vở trong quá trình xem video bài giảng nhé!</p>

            `;

        }

        else if (material.type === 'pdf') {

            // Giải pháp 2: Ẩn thanh công cụ PDF cho học sinh

            let iframeUrl = material.url || '';

            if (!isAdminLoggedIn && iframeUrl && (iframeUrl.toLowerCase().includes('.pdf') || iframeUrl.toLowerCase().includes('/storage/v1/object/public/'))) {

                iframeUrl = iframeUrl.includes('#') ? iframeUrl.split('#')[0] + '#toolbar=0' : iframeUrl + '#toolbar=0';

            }



            // Giải pháp 3: Quyết định hiển thị nút Tải xuống

            const canDownload = material.is_preview || isAdminLoggedIn;

            let downloadBtnHtml = '';

            if (canDownload) {

                downloadBtnHtml = `

                    <a href="${material.url}" download class="btn btn-primary" style="width: auto; display: inline-flex; align-items: center; gap: 8px;">

                        <i class="fa-solid fa-download"></i> Tải tài liệu này về máy (PDF)

                    </a>

                `;

            } else {

                downloadBtnHtml = `

                    <button onclick="showPaidDownloadModal()" class="btn btn-primary" style="width: auto; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; border: none; font-weight: 600;">

                        <i class="fa-solid fa-download"></i> Tải tài liệu này về máy (PDF)

                    </button>

                `;

            }



            contentViewer.innerHTML = `

                <div style="display: flex; flex-direction: column; flex-grow: 1; height: 100%; width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box;">

                    <div class="pdf-frame-wrapper" style="flex-grow: 1; height: 80vh; min-height: 700px; width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box;">

                        <iframe src="${iframeUrl}" style="width: 100%; max-width: 100%; height: 100%; border: 0; min-width: 0; box-sizing: border-box;"></iframe>

                    </div>

                    <div style="text-align: center; margin-top: 20px;">

                        ${downloadBtnHtml}

                    </div>

                </div>

            `;

        }

        else if (material.type === 'text') {

            contentViewer.innerHTML = `

                <div class="article-content" style="padding: 10px;">

                    ${material.content || '<p style="color: var(--text-secondary); font-style: italic;">Chưa có nội dung bài viết...</p>'}

                </div>

            `;

        }

        else if (material.type === 'quiz') {

            initQuizEngine(material);

        }



        updateNavButtons();

    }



    // Chuyển link YouTube thường thành link nhúng Embed (hỗ trợ watch, share link youtu.be, shorts, live,...)

    function getYoutubeEmbedUrl(url) {

        if (!url) return "https://www.youtube.com/embed/zH0QG_uPez8";



        if (url.includes("embed/")) {

            return url;

        }



        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/|live\/)([^#\&\?]*).*/;

        const match = url.match(regExp);

        const videoId = (match && match[2].length === 11) ? match[2] : null;



        if (videoId) {

            return `https://www.youtube.com/embed/${videoId}`;

        }

        return url;

    }



    // 6. Cập nhật trạng thái và sự kiện cho nút Điều hướng Trước/Sau

    function updateNavButtons() {

        if (flatMaterials.length <= 1) {

            prevBtn.disabled = true;

            nextBtn.disabled = true;

            return;

        }



        prevBtn.disabled = (activeMaterialIndex <= 0);

        nextBtn.disabled = (activeMaterialIndex >= flatMaterials.length - 1);

    }



    prevBtn.onclick = () => {

        if (activeMaterialIndex > 0) {

            // Tìm học liệu hợp lệ trước đó (không bị khóa)

            let prevIndex = activeMaterialIndex - 1;

            while (prevIndex >= 0) {

                const target = flatMaterials[prevIndex];

                const isLocked = !target.is_preview && !isUserLoggedIn;

                if (!isLocked) {

                    activeMaterialIndex = prevIndex;

                    const m = flatMaterials[activeMaterialIndex];

                    currentMaterialId = m.id;



                    // Cập nhật URL và Sidebar

                    const newUrl = `${window.location.pathname}?id=${courseId}&lesson_id=${m.lesson_id}&material_id=${m.id}`;

                    window.history.pushState({ path: newUrl }, '', newUrl);



                    renderSidebarTree();

                    loadActiveMaterial();

                    break;

                }

                prevIndex--;

            }

        }

    };



    nextBtn.onclick = () => {

        if (activeMaterialIndex < flatMaterials.length - 1) {

            // Tìm học liệu hợp lệ tiếp theo (không bị khóa)

            let nextIndex = activeMaterialIndex + 1;

            while (nextIndex < flatMaterials.length) {

                const target = flatMaterials[nextIndex];

                const isLocked = !target.is_preview && !isUserLoggedIn;

                if (!isLocked) {

                    activeMaterialIndex = nextIndex;

                    const m = flatMaterials[activeMaterialIndex];

                    currentMaterialId = m.id;



                    const newUrl = `${window.location.pathname}?id=${courseId}&lesson_id=${m.lesson_id}&material_id=${m.id}`;

                    window.history.pushState({ path: newUrl }, '', newUrl);



                    renderSidebarTree();

                    loadActiveMaterial();

                    break;

                }

                nextIndex++;

            }

        }

    };



    // --- LOGIC QUẢN LÝ DÀNH CHO GIÁO VIÊN ---



    // 1. Mở Modal Đổi Tên

    function openEditNameModal(material) {

        targetMaterialId = material.id;

        document.getElementById('editNameInput').value = material.title;

        document.getElementById('editNameModalTitle').textContent = 'Chỉnh sửa tiêu đề học liệu';

        document.getElementById('editNameModal').classList.add('active');

    }



    // 2. Mở Modal Quản Lý Học Liệu (Bánh răng)

    function openMaterialGearModal(material) {

        targetMaterialId = material.id;

        document.getElementById('editMaterialOrder').value = material.order_index;

        document.getElementById('editMaterialPreview').checked = material.is_preview;



        // Reset hiển thị động theo loại

        document.getElementById('videoMaterialFields').style.display = 'none';

        document.getElementById('pdfMaterialFields').style.display = 'none';

        document.getElementById('otherMaterialFields').style.display = 'none';



        if (material.type === 'video') {

            document.getElementById('videoMaterialFields').style.display = 'block';

            document.getElementById('videoMaterialUrl').value = material.url || '';

        } else if (material.type === 'pdf') {

            document.getElementById('pdfMaterialFields').style.display = 'block';

            document.getElementById('pdfMaterialUrl').value = material.url || '';

            document.getElementById('pdfMaterialFileInput').value = '';

        } else {

            document.getElementById('otherMaterialFields').style.display = 'block';

            document.getElementById('otherMaterialUrl').value = material.url || '';

            document.getElementById('editMaterialContent').value = material.content || '';

        }



        document.getElementById('materialGearModalTitle').textContent = `Quản lý học liệu: ${material.title}`;

        document.getElementById('materialGearModal').classList.add('active');

    }



    // Đóng modal

    window.closeModal = function (modalId) {

        document.getElementById(modalId).classList.remove('active');

    };



    // 3. Xử lý lưu đổi tên học liệu

    const editNameForm = document.getElementById('editNameForm');

    if (editNameForm) {

        editNameForm.addEventListener('submit', async (e) => {

            e.preventDefault();

            const newTitle = document.getElementById('editNameInput').value.trim();

            if (!newTitle) return;



            if (isOnline) {

                try {

                    const { error } = await supabaseClient.from('materials').update({ title: newTitle }).eq('id', targetMaterialId);

                    if (error) throw error;

                } catch (err) {

                    alert("Lỗi cập nhật tên học liệu: " + err.message);

                    return;

                }

            } else {

                const dbMaterials = JSON.parse(localStorage.getItem('db_materials')) || [];

                const idx = dbMaterials.findIndex(m => m.id == targetMaterialId);

                if (idx !== -1) {

                    dbMaterials[idx].title = newTitle;

                    localStorage.setItem('db_materials', JSON.stringify(dbMaterials));

                }

            }



            alert("Đổi tên học liệu thành công!");

            closeModal('editNameModal');



            // Cập nhật nóng bộ nhớ đệm

            const cacheMaterialIndex = flatMaterials.findIndex(m => m.id == targetMaterialId);

            if (cacheMaterialIndex !== -1) {

                flatMaterials[cacheMaterialIndex].title = newTitle;

            }



            // Tải lại dữ liệu trang

            await loadStudyData();

        });

    }



    // Hỗ trợ upload file PDF

    async function handlePdfUpload(fileInputEl, manualUrlEl) {

        const file = fileInputEl.files[0];

        let fileUrl = manualUrlEl ? manualUrlEl.value.trim() : '';



        if (file) {

            if (isOnline) {

                try {

                    const fileExt = file.name.split('.').pop();

                    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;

                    const filePath = `pdf/${fileName}`;



                    const { data, error } = await supabaseClient.storage

                        .from('materials')

                        .upload(filePath, file);



                    if (error) {

                        console.error("Lỗi upload storage:", error.message);

                        alert("Không thể tự động tải file lên Supabase Storage (Có thể chưa tạo bucket 'materials' công khai). Sẽ sử dụng đường dẫn file local giả lập.");

                        fileUrl = `assets/docs/${file.name}`;

                    } else {

                        const { data: urlData } = supabaseClient.storage

                            .from('materials')

                            .getPublicUrl(filePath);

                        fileUrl = urlData.publicUrl;

                    }

                } catch (err) {

                    console.error("Lỗi upload:", err);

                    fileUrl = `assets/docs/${file.name}`;

                }

            } else {

                fileUrl = `assets/docs/${file.name}`;

            }

        }

        return fileUrl;

    }



    // 4. Xử lý Chỉnh sửa nội dung học liệu

    const editMaterialForm = document.getElementById('editMaterialForm');

    if (editMaterialForm) {

        editMaterialForm.addEventListener('submit', async (e) => {

            e.preventDefault();

            const order = parseInt(document.getElementById('editMaterialOrder').value) || 1;

            const isPreview = document.getElementById('editMaterialPreview').checked;



            let currentMat = flatMaterials.find(m => m.id == targetMaterialId);

            if (!currentMat) return;



            let url = '';

            let content = '';



            if (currentMat.type === 'video') {

                url = document.getElementById('videoMaterialUrl').value.trim();

            } else if (currentMat.type === 'pdf') {

                const fileInput = document.getElementById('pdfMaterialFileInput');

                const urlInput = document.getElementById('pdfMaterialUrl');

                url = await handlePdfUpload(fileInput, urlInput);

            } else {

                url = document.getElementById('otherMaterialUrl').value.trim();

                content = document.getElementById('editMaterialContent').value.trim();

            }



            const updatedData = {

                order_index: order,

                is_preview: isPreview,

                url,

                content

            };



            if (isOnline) {

                try {

                    const { error } = await supabaseClient.from('materials').update(updatedData).eq('id', targetMaterialId);

                    if (error) throw error;

                } catch (err) {

                    alert("Lỗi cập nhật học liệu: " + err.message);

                    return;

                }

            } else {

                const dbMaterials = JSON.parse(localStorage.getItem('db_materials')) || [];

                const idx = dbMaterials.findIndex(m => m.id == targetMaterialId);

                if (idx !== -1) {

                    dbMaterials[idx] = { ...dbMaterials[idx], ...updatedData };

                    localStorage.setItem('db_materials', JSON.stringify(dbMaterials));

                }

            }



            alert("Cập nhật học liệu thành công!");

            closeModal('materialGearModal');

            await loadStudyData();

        });

    }



    // 5. Xử lý Xóa học liệu

    const deleteMaterialBtn = document.getElementById('deleteMaterialBtn');

    if (deleteMaterialBtn) {

        deleteMaterialBtn.addEventListener('click', async () => {

            if (!confirm("Bạn có chắc chắn muốn xóa học liệu này?")) return;



            if (isOnline) {

                try {

                    const { error } = await supabaseClient.from('materials').delete().eq('id', targetMaterialId);

                    if (error) throw error;

                } catch (err) {

                    alert("Lỗi xóa học liệu: " + err.message);

                    return;

                }

            } else {

                let dbMaterials = JSON.parse(localStorage.getItem('db_materials')) || [];

                dbMaterials = dbMaterials.filter(m => m.id != targetMaterialId);

                localStorage.setItem('db_materials', JSON.stringify(dbMaterials));

            }



            alert("Xóa học liệu thành công!");

            closeModal('materialGearModal');



            // Xóa khỏi danh sách phẳng để điều hướng hoặc load học liệu khác

            flatMaterials = flatMaterials.filter(m => m.id != targetMaterialId);



            // Quay lại bài đầu tiên hoặc load lại trang

            window.location.href = `lesson.html?id=${courseId}&lesson_id=${currentLessonId}`;

        });

    }



    // Tự động trích xuất URL từ thẻ iframe khi admin dán cả thẻ

    const cleanUrlInputs = ['videoMaterialUrl', 'pdfMaterialUrl', 'otherMaterialUrl'];

    cleanUrlInputs.forEach(id => {

        const input = document.getElementById(id);

        if (input) {

            input.addEventListener('input', (e) => {

                let val = e.target.value.trim();

                if (val.startsWith('<') && val.includes('src=')) {

                    const match = val.match(/src=["']([^"']+)["']/i);

                    if (match && match[1]) {

                        e.target.value = match[1];

                    }

                }

            });

        }

    });



    // Giải pháp 1: Khóa chuột phải & F12 cho học sinh

    function initAntiInspect() {

        if (isAdminLoggedIn) return; // Admin được phép inspect bình thường



        // 1. Chặn click chuột phải

        document.addEventListener('contextmenu', (e) => {

            e.preventDefault();

        });



        // 2. Chặn các phím tắt F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C, Ctrl+U

        document.addEventListener('keydown', (e) => {

            // Chặn F12

            if (e.key === 'F12') {

                e.preventDefault();

                return false;

            }

            // Chặn Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C

            if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C' || e.key === 'i' || e.key === 'j' || e.key === 'c')) {

                e.preventDefault();

                return false;

            }

            // Chặn Ctrl+U

            if (e.ctrlKey && (e.key === 'U' || e.key === 'u')) {

                e.preventDefault();

                return false;

            }

        });

    }



    // Modal thông báo tải tài liệu trả phí

    window.showPaidDownloadModal = function () {

        document.getElementById('paidDownloadModal').classList.add('active');

    };

});



/* ==========================================================================

   QUIZ ENGINE INTERACTIVE LOGIC - BỘ XỬ LÝ TRẮC NGHIỆM TƯƠNG TÁC & KATEX

   ========================================================================== */



let currentQuizState = {

    materialId: null,

    questions: [],

    submissionHistory: [], // mảng lưu các lượt nộp bài theo trình tự thời gian

                           // { attemptNum: 1, questionId: 1, questionObj: {...}, userChoice: 0, isCorrect: true/false, round: 1 }

    currentQueue: [],

    currentIndex: 0,

    selectedOption: null,

    isSubmitted: false,

    wrongQuestions: [],

    round: 1,

    totalAttempts: 0,

    totalCorrectAnswers: 0,

    userAnswers: {}, // qId -> { choice, isCorrect } (trạng thái làm đúng của từng câu hỏi)

    isCompleted: false,

    viewingAttemptIndex: null, // Nếu đang nhấp vào xem lại lượt nộp quá quá quá khứ (Lượt 1, Lượt 2...)

    isReviewMode: false,

    reviewIndex: 0,

    attemptsHistory: []

};



function getQuizStorageKey(materialId) {

    return window.activeAssignmentId ? ('quiz_state_asgn_' + window.activeAssignmentId + '_' + materialId) : ('quiz_state_' + materialId);

}

// Lưu state hiện tại vào LocalStorage

function saveQuizState() {

    if (!currentQuizState.materialId) return;

    try {

        localStorage.setItem(getQuizStorageKey(currentQuizState.materialId), JSON.stringify(currentQuizState));

    } catch (e) {

        console.error("Lỗi lưu quiz_state:", e);

    }

}

async function loadAssignmentMetaIfNeeded() {

    if (!window.activeAssignmentId || typeof supabaseClient === 'undefined' || !supabaseClient) return null;

    if (window.activeAssignmentMeta && window.activeAssignmentMeta.assignment?.id === window.activeAssignmentId) {

        return window.activeAssignmentMeta;

    }

    const { data: asgn } = await supabaseClient.from('class_assignments').select('*').eq('id', window.activeAssignmentId).maybeSingle();

    if (!asgn) return null;

    let priorCount = 0, bestScore = null, tableMissing = false;

    const uid = window.currentStudyUser?.id;

    if (uid) {

        const { data: subs, error } = await supabaseClient.from('assignment_submissions')

            .select('id, score')

            .eq('assignment_id', asgn.id)

            .eq('student_id', uid);

        if (error && /relation .* does not exist|schema cache/i.test(error.message)) {

            tableMissing = true;

        } else if (subs) {

            priorCount = subs.length;

            if (subs.length) bestScore = Math.max(...subs.map(s => Number(s.score) || 0));

        }

    }

    window.activeAssignmentMeta = { assignment: asgn, priorCount, bestScore, tableMissing };

    return window.activeAssignmentMeta;

}

async function saveAssignmentSubmissionIfNeeded(state, finalScore) {

    if (!window.activeAssignmentId || state.submissionSavedToDb || typeof supabaseClient === 'undefined' || !supabaseClient) return;

    const meta = await loadAssignmentMetaIfNeeded();

    if (!meta || !meta.assignment) return;

    const user = window.currentStudyUser || {};

    const durationSeconds = state.startedAt ? Math.max(1, Math.round((Date.now() - state.startedAt) / 1000)) : 0;

    const isLate = Boolean(meta.assignment.due_at && Date.now() > new Date(meta.assignment.due_at).getTime());

    const compactAnswers = (state.submissionHistory || []).map((h, idx) => {
        const qObj = h.questionObj || {};
        return {
            qId: h.questionId,
            qIndex: idx,
            qType: qObj.question_type || 'multiple_choice',
            qText: qObj.question || qObj.question_text || '',
            options: Array.isArray(qObj.options) ? qObj.options : [],
            correctOption: qObj.correct_option,
            userChoice: h.userChoice,
            isCorrect: Boolean(h.isCorrect),
            round: h.round || 1,
            explanation: qObj.explanation || '',
            tikz_code: qObj.tikz_code || '',
            svg_code: qObj.svg_code || '',
            fallback_image_url: qObj.fallback_image_url || ''
        };
    });

    const violationLog = Array.isArray(state.violations) ? state.violations : [];
    const violationCount = violationLog.length;

    const payload = {

        assignment_id: meta.assignment.id,

        class_id: meta.assignment.class_id,

        material_id: state.materialId,

        student_id: user.id || null,

        student_name: user.name || 'Học sinh',

        username: user.username || '',

        status: isLate ? 'late' : 'submitted',

        score: finalScore,

        correct_count: state.totalCorrectAnswers || 0,

        total_questions: (state.questions || []).length,

        total_attempts: state.totalAttempts || 0,

        duration_seconds: durationSeconds,

        attempt_number: (meta.priorCount || 0) + 1,

        answers_json: compactAnswers,

        violation_count: violationCount,

        violation_log: violationLog

    };

    let { error } = await supabaseClient.from('assignment_submissions').insert(payload);

    if (error && /column .* does not exist|schema cache/i.test(error.message || '')) {
        const fallbackPayload = {
            ...payload,
            answers_json: violationCount > 0
                ? [...compactAnswers, { _meta: true, violation_count: violationCount, violation_log: violationLog }]
                : compactAnswers
        };
        delete fallbackPayload.violation_count;
        delete fallbackPayload.violation_log;
        const retryRes = await supabaseClient.from('assignment_submissions').insert(fallbackPayload);
        error = retryRes.error;
    }

    if (!error) {

        state.submissionSavedToDb = true;

        meta.priorCount = (meta.priorCount || 0) + 1;

        meta.bestScore = meta.bestScore === null ? finalScore : Math.max(meta.bestScore, finalScore);

        saveQuizState();

        const badge = document.getElementById('asgnSaveBadge');

        if (badge) {

            badge.innerHTML = `<i class="fa-solid fa-circle-check"></i> Đã lưu bài nộp (${finalScore} điểm)`;

            badge.style.background = '#DCFCE7';

            badge.style.color = '#166534';

        }

        const summaryWrap = document.querySelector('#studyContentViewer .quiz-summary-card') || document.getElementById('studyContentViewer');
        checkAndShowNewAchievementsAfterSubmit(summaryWrap);

    } else {

        const badge = document.getElementById('asgnSaveBadge');

        if (badge) {

            badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Chưa lưu được bài nộp: ${error.message}`;

            badge.style.background = '#FEE2E2';

            badge.style.color = '#991B1B';

        }

    }

}

async function checkAndShowNewAchievementsAfterSubmit(containerEl) {
    if (!containerEl || !window.activeAssignmentId || !window.currentStudyUser?.id) return;
    if (typeof supabaseClient === 'undefined' || !supabaseClient || typeof StudentAchievements === 'undefined') return;
    try {
        const uid = window.currentStudyUser.id;
        const [memRes, subRes, userRes] = await Promise.all([
            supabaseClient.from('class_members').select('class_id').eq('status', 'active').eq('student_id', uid),
            supabaseClient.from('assignment_submissions').select('*').eq('student_id', uid),
            supabaseClient.auth.getUser()
        ]);
        const classIds = [...new Set((memRes.data || []).map(m => m.class_id).filter(Boolean))];
        let asgns = [];
        if (classIds.length) {
            const asgnRes = await supabaseClient.from('class_assignments').select('*').in('class_id', classIds);
            asgns = asgnRes.data || [];
        }
        const subs = subRes.data || [];
        const userMeta = userRes?.data?.user?.user_metadata || {};
        const res = StudentAchievements.evaluate({ assignments: asgns, submissions: subs });
        const newly = StudentAchievements.detectNewlyUnlocked(uid, res, userMeta);
        if (!newly.length) return;

        const host = document.createElement('div');
        host.className = 'study-ach-celebrate';
        host.style.textAlign = 'left';
        containerEl.insertBefore(host, containerEl.firstChild);
        StudentAchievements.renderCelebrationBanner(host, newly, () => {
            StudentAchievements.markSeen(uid, res, supabaseClient);
        });
    } catch (_) {}
}



function shuffleMultipleChoiceQuestion(q) {
    if (!q || (q.question_type || 'multiple_choice') !== 'multiple_choice') return q;
    if (q.shuffle_options === false) return q;
    const opts = Array.isArray(q.options) ? q.options : [];
    if (opts.length < 2 || typeof q.correct_option !== 'number' || q.correct_option < 0 || q.correct_option >= opts.length) {
        return q;
    }
    const paired = opts.map((opt, idx) => ({ opt, isCorrect: idx === q.correct_option }));
    for (let i = paired.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = paired[i];
        paired[i] = paired[j];
        paired[j] = tmp;
    }
    return {
        ...q,
        options: paired.map(x => x.opt),
        correct_option: paired.findIndex(x => x.isCorrect)
    };
}

function estimateOptionVisualLength(rawOpt) {
    const raw = (typeof rawOpt === 'object' && rawOpt !== null) ? (rawOpt.text || '') : String(rawOpt || '');
    let s = raw.replace(/^#?\s*([A-D])[\.\:\)]\s*/i, '').trim();
    s = s.replace(/<[^>]+>/g, ' ');
    for (let i = 0; i < 3; i++) {
        s = s.replace(/\\d?frac\s*\{([^\{\}]*)\}\s*\{([^\{\}]*)\}/g, (_, num, den) => {
            const len = Math.max(num.trim().length, den.trim().length) + 2;
            return 'x'.repeat(len);
        });
        s = s.replace(/\\sqrt(?:\[[^\]]*\])?\s*\{([^\{\}]*)\}/g, (_, inner) => 'x'.repeat(inner.trim().length + 2));
    }
    s = s.replace(/\\(?:infty|leftrightarrow|Rightarrow|Leftrightarrow)/g, 'xx')
         .replace(/\\(?:pi|pm|mp|le|leq|ge|geq|ne|neq|approx|cdot|times|div|cup|cap|in|notin|subset|to|rightarrow|alpha|beta|gamma|delta|Delta|theta|varphi|omega|lambda|mu|sigma)\b/g, 'x')
         .replace(/\\(?:left|right|text|mathrm|textbf|mathbf|displaystyle|limits|quad|qquad|,|;|:|!)\b/g, '')
         .replace(/\\([a-zA-Z]+)/g, '$1')
         .replace(/[\$\{\}\\]/g, '')
         .replace(/\s+/g, ' ')
         .trim();
    return s.length;
}

function getQuizOptionsLayoutClass(options) {
    const list = Array.isArray(options) ? options : [];
    if (list.length === 0) return 'quiz-options-grid layout-1col';
    let hasMedia = false;
    let hasMultiline = false;
    let maxVisualLen = 0;

    for (const opt of list) {
        const raw = (typeof opt === 'object' && opt !== null) ? (opt.text || '') : String(opt || '');
        if (/<(?:img|svg|figure)\b/i.test(raw)) {
            hasMedia = true;
        }
        if (/<(?:table|br|p|div)\b/i.test(raw) || /\n/.test(raw) || /\$\$/.test(raw) || /\\begin\{(?:cases|array|matrix|pmatrix|bmatrix)\}/i.test(raw)) {
            hasMultiline = true;
        }
        const vLen = estimateOptionVisualLength(raw);
        if (vLen > maxVisualLen) maxVisualLen = vLen;
    }

    if (hasMedia) return 'quiz-options-grid layout-media';
    if (hasMultiline || maxVisualLen > 44) return 'quiz-options-grid layout-1col';
    if (maxVisualLen <= 12) return 'quiz-options-grid layout-4col';
    return 'quiz-options-grid layout-2col';
}

// Khởi tạo bộ câu hỏi trắc nghiệm

async function initQuizEngine(material) {
    if (typeof ExamFullscreenGuard !== 'undefined') ExamFullscreenGuard.stop();

    await loadAssignmentMetaIfNeeded();

    const meta = window.activeAssignmentMeta;

    if (meta && meta.assignment) {
        const asgn = meta.assignment;
        const nowTs = Date.now();
        const viewer = document.getElementById('studyContentViewer') || document.getElementById('contentViewer');

        if (asgn.available_from && nowTs < new Date(asgn.available_from).getTime()) {
            const openStr = new Date(asgn.available_from).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
            if (viewer) {
                viewer.innerHTML = `<div class="quiz-container quiz-summary-card" style="text-align:center;padding:36px 24px">
                    <i class="fa-solid fa-clock" style="font-size:2.4rem;color:#D97706;margin-bottom:10px"></i>
                    <h2 style="margin:0 0 8px">Bài tập chưa đến giờ mở</h2>
                    <p style="color:#64748B;margin:0 0 16px">Bài tập <b>${asgn.title}</b> sẽ mở vào lúc <b>${openStr}</b>.</p>
                    <a href="student-classes.html" class="btn btn-primary" style="display:inline-flex;align-items:center;gap:8px;padding:10px 22px;border-radius:10px;text-decoration:none"><i class="fa-solid fa-arrow-left"></i> Về bài tập lớp học</a>
                </div>`;
            }
            return;
        }

        if (asgn.due_at && nowTs > new Date(asgn.due_at).getTime() && asgn.allow_late === false) {
            if (viewer) {
                viewer.innerHTML = `<div class="quiz-container quiz-summary-card" style="text-align:center;padding:36px 24px">
                    <i class="fa-solid fa-lock" style="font-size:2.4rem;color:#DC2626;margin-bottom:10px"></i>
                    <h2 style="margin:0 0 8px">Bài tập đã hết hạn nộp</h2>
                    <p style="color:#64748B;margin:0 0 16px">Bài tập <b>${asgn.title}</b> đã đóng hạn nộp. Điểm cao nhất của bạn: <b>${meta.bestScore ?? '—'}/10</b>.</p>
                    <a href="student-classes.html" class="btn btn-primary" style="display:inline-flex;align-items:center;gap:8px;padding:10px 22px;border-radius:10px;text-decoration:none"><i class="fa-solid fa-arrow-left"></i> Về bài tập lớp học</a>
                </div>`;
            }
            return;
        }
    }

    if (meta && meta.assignment && meta.assignment.max_attempts > 0 && meta.priorCount >= meta.assignment.max_attempts) {

        const savedCheck = localStorage.getItem(getQuizStorageKey(material.id));

        const parsedSaved = savedCheck ? JSON.parse(savedCheck) : null;

        if (!parsedSaved || !parsedSaved.isCompleted) {

            const viewer = document.getElementById('studyContentViewer') || document.getElementById('contentViewer');

            if (viewer) {

                viewer.innerHTML = `<div class="quiz-container quiz-summary-card" style="text-align:center;padding:36px 24px">

                    <i class="fa-solid fa-lock" style="font-size:2.4rem;color:#D97706;margin-bottom:10px"></i>

                    <h2 style="margin:0 0 8px">Đã hết lượt làm bài</h2>

                    <p style="color:#64748B;margin:0 0 16px">Bài tập <b>${meta.assignment.title}</b> giới hạn tối đa ${meta.assignment.max_attempts} lần làm. Điểm cao nhất của bạn: <b>${meta.bestScore ?? '—'}/10</b>.</p>

                    <a href="student-classes.html" class="btn btn-primary" style="display:inline-flex;align-items:center;gap:8px;padding:10px 22px;border-radius:10px;text-decoration:none"><i class="fa-solid fa-arrow-left"></i> Về bài tập lớp học</a>

                </div>`;

            }

            return;

        }

    }

    let parsedQuestions = [];

    if (Array.isArray(material.custom_questions) && material.custom_questions.length > 0) {
        parsedQuestions = material.custom_questions.map((cq, idx) => ({
            id: cq.id || ('custom_' + idx),
            question: cq.question_text || cq.question || '',
            options: cq.options || [],
            correct_option: cq.correct_option,
            explanation: cq.explanation || '',
            pedagogical_hints: (typeof PedagogicalHints !== 'undefined') ? PedagogicalHints.normalizeHints(cq) : (cq.pedagogical_hints || []),
            source_metadata: cq.source_metadata || {},
            question_type: cq.question_type || 'multiple_choice',
            shuffle_options: cq.shuffle_options,
            skill_tag: cq.skill_tag || '',
            tikz_code: cq.tikz_code || '',
            svg_code: cq.svg_code || '',
            fallback_image_url: cq.fallback_image_url || '',
            family_id: cq.family_id || cq.id,
            topic_id: cq.topic_id || null
        }));
    }

    // 1. ƯU TIÊN lấy câu hỏi từ Supabase (Ngân hàng câu hỏi)

    if ((!parsedQuestions || parsedQuestions.length === 0) && typeof supabaseClient !== 'undefined' && supabaseClient) {

        try {

            const { data: mqData, error } = await supabaseClient

                .from('material_questions')

                .select('order_index, question_id, questions(*)')

                .eq('material_id', material.id)

                .order('order_index');



            if (!error && mqData && mqData.length > 0) {

                parsedQuestions = mqData

                    .filter(mq => mq.questions) // Lọc bỏ các liên kết không hợp lệ

                    .map(mq => ({

                        id: mq.questions.id,

                        question: mq.questions.question_text,

                        options: mq.questions.options || [],

                        correct_option: mq.questions.correct_option,

                        explanation: mq.questions.explanation || '',

                        pedagogical_hints: (typeof PedagogicalHints !== 'undefined') ? PedagogicalHints.normalizeHints(mq.questions) : (mq.questions.pedagogical_hints || []),

                        source_metadata: mq.questions.source_metadata || {},

                        question_type: mq.questions.question_type || 'multiple_choice',
                        shuffle_options: mq.questions.shuffle_options,

                        skill_tag: mq.questions.skill_tag || '',

                        tikz_code: mq.questions.tikz_code || '',

                        fallback_image_url: mq.questions.fallback_image_url || '',

                        family_id: mq.questions.family_id || mq.questions.id,

                        topic_id: mq.questions.topic_id || null

                    }));

                console.log(`✅ Đã tải ${parsedQuestions.length} câu hỏi từ Ngân hàng câu hỏi Supabase cho material_id=${material.id}`);

            }

        } catch (e) {

            console.warn("⚠️ Không thể tải câu hỏi từ Supabase, sẽ fallback sang dữ liệu local:", e);

        }

    }



    // 2. FALLBACK / ENRICH: Đọc từ LocalStorage toansmart_mq_<material_id>
    try {
        const localMq = JSON.parse(localStorage.getItem('toansmart_mq_' + material.id));
        if (localMq && localMq.length > 0) {
            if (!parsedQuestions || parsedQuestions.length === 0) {
                parsedQuestions = localMq.map(q => ({
                    id: q.id,
                    question: q.question_text || q.question,
                    options: q.options || [],
                    correct_option: q.correct_option,
                    explanation: q.explanation || '',
                    pedagogical_hints: (typeof PedagogicalHints !== 'undefined') ? PedagogicalHints.normalizeHints(q) : (q.pedagogical_hints || []),
                    source_metadata: q.source_metadata || {},
                    question_type: q.question_type || 'multiple_choice',
                    shuffle_options: q.shuffle_options,
                    skill_tag: q.skill_tag || '',
                    tikz_code: q.tikz_code || '',
                    fallback_image_url: q.fallback_image_url || '',
                    family_id: q.family_id || q.id,
                    topic_id: q.topic_id || null
                }));
                console.log(`✅ Đã tải ${parsedQuestions.length} câu hỏi từ LocalStorage toansmart_mq_${material.id}`);
            } else {
                parsedQuestions = parsedQuestions.map(pq => {
                    const loc = localMq.find(m => m.id == pq.id);
                    if (!loc) return pq;
                    const locHints = (typeof PedagogicalHints !== 'undefined') ? PedagogicalHints.normalizeHints(loc) : (loc.pedagogical_hints || []);
                    const pqHints = (typeof PedagogicalHints !== 'undefined') ? PedagogicalHints.normalizeHints(pq) : (pq.pedagogical_hints || []);
                    const useLocDiagram = /^12\d{3}$/.test(String(material.id)) && !pq.tikz_code && loc.tikz_code;
                    if (useLocDiagram) {
                        return {
                            ...pq,
                            question: loc.question_text || pq.question,
                            options: loc.options || pq.options,
                            explanation: loc.explanation || pq.explanation,
                            tikz_code: loc.tikz_code,
                            pedagogical_hints: locHints.length > 0 ? locHints : pqHints,
                            source_metadata: loc.source_metadata || pq.source_metadata || {}
                        };
                    }
                    if (locHints.length > 0 && (pqHints.length === 0 || loc._localUpdatedAt)) {
                        return {
                            ...pq,
                            pedagogical_hints: locHints,
                            source_metadata: loc.source_metadata || pq.source_metadata || {}
                        };
                    }
                    return pq;
                });
                if (/^12\d{3}$/.test(String(material.id))) {
                    localMq.forEach(loc => {
                        if (!parsedQuestions.some(pq => pq.id == loc.id)) {
                            parsedQuestions.push({
                                id: loc.id,
                                question: loc.question_text || loc.question,
                                options: loc.options || [],
                                correct_option: loc.correct_option,
                                explanation: loc.explanation || '',
                                pedagogical_hints: (typeof PedagogicalHints !== 'undefined') ? PedagogicalHints.normalizeHints(loc) : (loc.pedagogical_hints || []),
                                source_metadata: loc.source_metadata || {},
                                question_type: loc.question_type || 'multiple_choice',
                                shuffle_options: loc.shuffle_options,
                                skill_tag: loc.skill_tag || '',
                                tikz_code: loc.tikz_code || '',
                                fallback_image_url: loc.fallback_image_url || '',
                                family_id: loc.family_id || loc.id,
                                topic_id: loc.topic_id || null
                            });
                        }
                    });
                }
            }
        }
    } catch (e) {}

    // 3. FALLBACK: Đọc danh sách câu hỏi từ material.content (JSON cũ)
    if (!parsedQuestions || parsedQuestions.length === 0) {
        if (material.content) {
            try {
                if (typeof material.content === 'string') {
                    parsedQuestions = JSON.parse(material.content);
                } else if (Array.isArray(material.content)) {
                    parsedQuestions = material.content;
                }
            } catch (e) {
                console.warn("Không thể parse JSON từ material.content, sử dụng bộ câu hỏi mẫu:", e);
            }
        }
    }



    // 3. FALLBACK: Lấy câu hỏi chuẩn từ QuestionBankSeed nếu là học liệu thuộc NHCH
    if (!parsedQuestions || parsedQuestions.length === 0) {
        if (typeof QuestionBankSeed !== 'undefined') {
            const seedQuestions = QuestionBankSeed.getQuestionsByMaterial(material.id);
            if (seedQuestions && seedQuestions.length > 0) {
                parsedQuestions = seedQuestions.map(q => ({
                    id: q.id,
                    question: q.question_text || q.question,
                    options: q.options || [],
                    correct_option: q.correct_option,
                    explanation: q.explanation || '',
                    pedagogical_hints: (typeof PedagogicalHints !== 'undefined') ? PedagogicalHints.normalizeHints(q) : (q.pedagogical_hints || []),
                    source_metadata: q.source_metadata || {},
                    question_type: q.question_type || 'multiple_choice',
                    shuffle_options: q.shuffle_options,
                    skill_tag: q.skill_tag || '',
                    tikz_code: q.tikz_code || '',
                    fallback_image_url: q.fallback_image_url || '',
                    family_id: q.family_id || q.id,
                    topic_id: q.topic_id || null
                }));
                console.log(`✅ Đã nạp ${parsedQuestions.length} câu hỏi chuẩn lớp 12 từ QuestionBankSeed cho material_id=${material.id}`);
            }
        }
    }

    // 3b. ENRICH TỪ db_questions / toan_smart_custom_questions (nếu giáo viên vừa sửa gợi ý ở local)
    if (Array.isArray(parsedQuestions) && parsedQuestions.length > 0) {
        try {
            const localDb = [
                ...(JSON.parse(localStorage.getItem('db_questions') || '[]') || []),
                ...(JSON.parse(localStorage.getItem('toan_smart_custom_questions') || '[]') || [])
            ];
            if (localDb.length > 0) {
                parsedQuestions = parsedQuestions.map(pq => {
                    const loc = localDb.find(item => item && String(item.id) === String(pq.id));
                    if (!loc) return pq;
                    const locHints = (typeof PedagogicalHints !== 'undefined') ? PedagogicalHints.normalizeHints(loc) : (loc.pedagogical_hints || []);
                    const pqHints = (typeof PedagogicalHints !== 'undefined') ? PedagogicalHints.normalizeHints(pq) : (pq.pedagogical_hints || []);
                    if (locHints.length > 0 && (pqHints.length === 0 || loc._localUpdatedAt)) {
                        return {
                            ...pq,
                            pedagogical_hints: locHints,
                            source_metadata: loc.source_metadata || pq.source_metadata || {}
                        };
                    }
                    return pq;
                });
            }
        } catch (e) {}
    }

    // 4. NẾU HOÀN TOÀN KHÔNG CÓ CÂU HỎI: Hiển thị giao diện thông báo học liệu chưa có câu hỏi (Tuyệt đối không hiển thị câu hỏi lớp 9 lạc loài)
    if (!parsedQuestions || !Array.isArray(parsedQuestions) || parsedQuestions.length === 0) {
        renderEmptyQuizState(material);
        return;
    }

    if (meta && meta.assignment && meta.assignment.mode === 'exam') {
        initExamMode(material, parsedQuestions, meta);
        return;
    }

    // Đọc lịch sử 3 lần làm gần nhất    // Đọc lịch sử 3 lần làm gần nhất

    let history = [];

    try {

        const storedHistory = localStorage.getItem('quiz_history_' + material.id);

        if (storedHistory) {

            history = JSON.parse(storedHistory);

        }

    } catch (e) {

        history = [];

    }



    // Kiểm tra xem có saved state đang dở dang hoặc đã hoàn thành trong LocalStorage không

    let savedState = null;

    try {

        const storedState = localStorage.getItem('quiz_state_' + material.id);

        if (storedState) {

            savedState = JSON.parse(storedState);

            

            // Tự động clear cache nếu bộ câu hỏi đã bị admin thay đổi

            if (savedState && savedState.questions) {

                const oldIds = savedState.questions.map(q => q.id).join(',');

                const newIds = parsedQuestions.map(q => q.id).join(',');

                if (oldIds !== newIds) {

                    console.log("DB questions changed, clearing local cache for material " + material.id);

                    localStorage.removeItem('quiz_state_' + material.id);

                    savedState = null;

                }

            }

        }

    } catch (e) {

        savedState = null;

    }



    if (savedState && savedState.materialId === material.id && savedState.questions && savedState.questions.length > 0) {

        currentQuizState = savedState;

        currentQuizState.attemptsHistory = history;

        if (!currentQuizState.userAnswers) currentQuizState.userAnswers = {};

        if (!currentQuizState.submissionHistory) currentQuizState.submissionHistory = [];

        if (!Array.isArray(currentQuizState.violations)) currentQuizState.violations = [];

        // Đồng bộ gợi ý sư phạm mới nhất từ parsedQuestions vào cache đang làm
        const syncFreshQuestionMeta = (arr) => {
            if (!Array.isArray(arr)) return;
            arr.forEach(sq => {
                if (!sq) return;
                const fresh = parsedQuestions.find(pq => String(pq.id) === String(sq.id));
                if (fresh) {
                    sq.pedagogical_hints = fresh.pedagogical_hints || [];
                    sq.source_metadata = fresh.source_metadata || sq.source_metadata || {};
                }
            });
        };
        syncFreshQuestionMeta(currentQuizState.questions);
        syncFreshQuestionMeta(currentQuizState.currentQueue);

        const practiceRequireFs = Boolean(meta && meta.assignment && meta.assignment.require_fullscreen === true);
        const practiceMaxV = Math.max(0, Number(meta?.assignment?.max_violations) || 0);
        const viewerEl = document.getElementById('studyContentViewer') || document.getElementById('contentViewer');

        if (currentQuizState.isCompleted && !currentQuizState.isReviewMode && currentQuizState.viewingAttemptIndex === null) {

            renderQuizSummary();

        } else if (practiceRequireFs && viewerEl && typeof ExamFullscreenGuard !== 'undefined') {

            ExamFullscreenGuard.renderPreStartGate(viewerEl, {
                title: meta.assignment.title || material.title,
                questionCount: currentQuizState.questions.length,
                timeLimitMinutes: Number(meta.assignment.time_limit_minutes) || 0,
                maxViolations: practiceMaxV,
                isResume: (currentQuizState.submissionHistory && currentQuizState.submissionHistory.length > 0) || (currentQuizState.violations && currentQuizState.violations.length > 0),
                existingViolationCount: (currentQuizState.violations || []).length,
                initialViolations: currentQuizState.violations || [],
                backUrl: 'student-classes.html',
                onViolation: (_, list) => {
                    currentQuizState.violations = list;
                    saveQuizState();
                    const b = document.getElementById('practiceGuardStatusBadge');
                    if (b) {
                        const cnt = list.length;
                        b.className = 'efg-pill ' + (cnt > 0 ? 'danger' : 'ok');
                        b.innerHTML = cnt > 0
                            ? `<i class="fa-solid fa-triangle-exclamation"></i> Rời MH: ${practiceMaxV > 0 ? `${cnt}/${practiceMaxV}` : cnt}`
                            : `<i class="fa-solid fa-expand"></i> Toàn màn hình`;
                    }
                },
                onMaxViolations: (list) => {
                    currentQuizState.violations = list;
                    saveQuizState();
                    renderQuizSummary();
                },
                onStart: () => {
                    renderCurrentQuizQuestion();
                }
            });

        } else {

            renderCurrentQuizQuestion();

        }

    } else {
        const sessionQuestions = parsedQuestions.map(q => shuffleMultipleChoiceQuestion(q));
        currentQuizState = {

            materialId: material.id,

            questions: sessionQuestions,

            submissionHistory: [],

            currentQueue: [...sessionQuestions],

            currentIndex: 0,

            selectedOption: null,

            isSubmitted: false,

            currentHintState: null,

            wrongQuestions: [],

            round: 1,

            totalAttempts: 0,

            totalCorrectAnswers: 0,

            userAnswers: {},

            isCompleted: false,

            viewingAttemptIndex: null,

            isReviewMode: false,

            reviewIndex: 0,

            startedAt: Date.now(),

            submissionSavedToDb: false,

            violations: [],

            attemptsHistory: history

        };

        saveQuizState();

        const practiceRequireFs = Boolean(meta && meta.assignment && meta.assignment.require_fullscreen === true);
        const practiceMaxV = Math.max(0, Number(meta?.assignment?.max_violations) || 0);
        const viewerEl = document.getElementById('studyContentViewer') || document.getElementById('contentViewer');

        if (practiceRequireFs && viewerEl && typeof ExamFullscreenGuard !== 'undefined') {
            ExamFullscreenGuard.renderPreStartGate(viewerEl, {
                title: meta.assignment.title || material.title,
                questionCount: sessionQuestions.length,
                timeLimitMinutes: Number(meta.assignment.time_limit_minutes) || 0,
                maxViolations: practiceMaxV,
                isResume: false,
                existingViolationCount: 0,
                initialViolations: [],
                backUrl: 'student-classes.html',
                onViolation: (_, list) => {
                    currentQuizState.violations = list;
                    saveQuizState();
                    const b = document.getElementById('practiceGuardStatusBadge');
                    if (b) {
                        const cnt = list.length;
                        b.className = 'efg-pill ' + (cnt > 0 ? 'danger' : 'ok');
                        b.innerHTML = cnt > 0
                            ? `<i class="fa-solid fa-triangle-exclamation"></i> Rời MH: ${practiceMaxV > 0 ? `${cnt}/${practiceMaxV}` : cnt}`
                            : `<i class="fa-solid fa-expand"></i> Toàn màn hình`;
                    }
                },
                onMaxViolations: (list) => {
                    currentQuizState.violations = list;
                    saveQuizState();
                    renderQuizSummary();
                },
                onStart: () => {
                    renderCurrentQuizQuestion();
                }
            });
        } else {
            renderCurrentQuizQuestion();
        }

    }

}



// Render câu hỏi hiện tại, lượt làm quá khứ hoặc chế độ Xem lại bài làm

function renderCurrentQuizQuestion() {

    const contentViewer = document.getElementById('studyContentViewer') || document.getElementById('contentViewer');

    if (!contentViewer) return;



    const state = currentQuizState;

    saveQuizState();



    // Nếu đã hoàn thành và không trong Review Mode / Viewing Past Attempt

    if (state.isCompleted && !state.isReviewMode && state.viewingAttemptIndex === null) {

        renderQuizSummary();

        return;

    }



    // Xác định đối tượng hiển thị (Xem lượt cũ VS Xem câu trong Review Mode VS Câu đang làm)

    let q = null;

    let isViewingSubmittedAttempt = false;

    let viewingChoice = null;

    let viewingIsCorrect = false;

    let activeAttemptObj = null;



    if (state.viewingAttemptIndex !== null && state.submissionHistory[state.viewingAttemptIndex]) {

        const attemptObj = state.submissionHistory[state.viewingAttemptIndex];

        activeAttemptObj = attemptObj;

        q = attemptObj.questionObj;

        isViewingSubmittedAttempt = true;

        viewingChoice = attemptObj.userChoice;

        viewingIsCorrect = attemptObj.isCorrect;

    } else if (state.isReviewMode) {

        const attemptObj = state.submissionHistory[state.reviewIndex || 0] || {};

        activeAttemptObj = attemptObj;

        q = attemptObj.questionObj || state.questions[state.reviewIndex || 0];

        isViewingSubmittedAttempt = true;

        viewingChoice = attemptObj.userChoice;

        viewingIsCorrect = attemptObj.isCorrect;

    } else {

        if (state.currentQueue.length === 0) {

            renderQuizSummary();

            return;

        }

        q = state.currentQueue[state.currentIndex];

        isViewingSubmittedAttempt = state.isSubmitted;

        viewingChoice = state.selectedOption;

    if (q.question_type === 'true_false') {

            const items = q.options || [];

            viewingIsCorrect = items.length > 0 && items.every((it, idx) => viewingChoice && viewingChoice[idx] === (it.is_correct === true || it.is_correct === 'true'));

        } else if (q.question_type === 'short_answer') {

            const expected = (q.options && q.options[0]) || q.correct_option || '';

            viewingIsCorrect = isShortAnswerMatch(viewingChoice, expected);

        } else {

            viewingIsCorrect = (state.selectedOption === q.correct_option);

        }

    }



    // Tính % tiến trình Progress Bar dựa trên số câu độc nhất làm đúng / tổng số câu bài học

    const uniqueCorrectCount = Object.values(state.userAnswers || {}).filter(ans => ans.isCorrect).length;

    const progressPercent = Math.round((uniqueCorrectCount / state.questions.length) * 100);



    // Hàng nút số (1, 2, 3, 4...) thể hiện LƯỢT NỘP BÀI (Timeline Lượt nộp bài)

    let navGridHTML = '';

    const historyCount = state.submissionHistory.length;



    // Render các nút đại diện cho từng Lượt Nộp Bài đã thực hiện

    state.submissionHistory.forEach((sub, i) => {

        let badgeClass = 'quiz-nav-badge';

        if (sub.isCorrect) badgeClass += ' correct';

        else badgeClass += ' wrong';



        // Nếu đang mở xem lượt này (Highlight nổi bật với hiệu ứng glowing active ring)

        if ((state.viewingAttemptIndex === i) || (state.isReviewMode && state.reviewIndex === i)) {

            badgeClass += ' active';

        }



        const clickAction = state.isReviewMode ? `jumpToReviewQuestion(${i})` : `viewPastAttempt(${i})`;

        navGridHTML += `<div class="${badgeClass}" onclick="${clickAction}" title="Lượt ${i + 1}: ${sub.isCorrect ? 'Đúng' : 'Sai'}">${i + 1}</div>`;

    });



    // Nếu đang trong Quiz Mode và câu hiện tại CHƯA nộp bài, thêm 1 badge Nổi bật thể hiện Lượt đang làm

    if (!state.isReviewMode && !state.isCompleted) {

        if (state.viewingAttemptIndex === null && !state.isSubmitted) {

            const currentAttemptNum = historyCount + 1;

            navGridHTML += `<div class="quiz-nav-badge unanswered active" onclick="viewCurrentActiveQuestion()" title="Lượt ${currentAttemptNum} (Đang làm)">${currentAttemptNum}</div>`;

        }

    }



    // Render danh sách phương án tùy theo loại câu hỏi (multiple_choice, true_false, short_answer)

    let optionsHTML = '';

    let optionsListClass = 'quiz-options-list';

    if (q.question_type === 'true_false') {

        const items = q.options || [];

        const currentAnswers = (isViewingSubmittedAttempt ? viewingChoice : state.selectedOption) || {};

        optionsHTML = `

            <div class="quiz-tf-container" style="display: flex; flex-direction: column; gap: 10px; margin-top: 14px;">

                ${items.map((it, idx) => {

                    const userVal = currentAnswers[idx];

                    const expectedVal = (typeof it === 'object' && it !== null && it.is_correct !== undefined) ? (it.is_correct === true || it.is_correct === 'true') : (Array.isArray(q.correct_option) ? (q.correct_option[idx] === 1 || q.correct_option[idx] === true) : false);

                    const isItemCorrect = (userVal === expectedVal);



                    let itemBorder = '#E2E8F0';

                    let itemBg = '#FFFFFF';

                    if (isViewingSubmittedAttempt) {

                        itemBg = isItemCorrect ? '#F0FDF4' : '#FEF2F2';

                        itemBorder = isItemCorrect ? '#86EFAC' : '#FCA5A5';

                    }



                    return `

                        <div style="background: ${itemBg}; border: 1.5px solid ${itemBorder}; border-radius: 10px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; gap: 14px; transition: all 0.2s;">

                            <div style="flex: 1; font-size: 0.95rem; line-height: 1.5;">

                                <strong style="color: #1E293B; margin-right: 6px;">${it.label || String.fromCharCode(97 + idx)})</strong>

                                <span class="math-render">${String((typeof it === 'object' && it !== null ? it.text : it) || '').replace(/^#?\s*([a-d])[\)\.\:]\s*/i, '').trim()}</span>

                                ${isViewingSubmittedAttempt ? `

                                    <div style="font-size: 0.8rem; margin-top: 4px; font-weight: 600; color: ${isItemCorrect ? '#15803D' : '#DC2626'};">

                                        <i class="${isItemCorrect ? 'fa-solid fa-check' : 'fa-solid fa-xmark'}"></i> 

                                        Đáp án đúng: <strong>${expectedVal ? 'ĐÚNG' : 'SAI'}</strong> ${!isItemCorrect ? `(Bạn chọn: ${userVal !== undefined ? (userVal ? 'ĐÚNG' : 'SAI') : 'Chưa chọn'})` : ''}

                                    </div>

                                ` : ''}

                            </div>

                            <div style="display: flex; gap: 8px;">

                                <button type="button" class="btn ${userVal === true ? 'btn-primary' : 'btn-secondary'}" 

                                    style="padding: 6px 14px; font-size: 0.85rem; font-weight: 700; width: auto; ${userVal === true ? 'background: #059669; border-color: #059669;' : ''}"

                                    ${isViewingSubmittedAttempt ? 'disabled' : ''}

                                    onclick="selectTFOption(${idx}, true)">

                                    Đúng

                                </button>

                                <button type="button" class="btn ${userVal === false ? 'btn-primary' : 'btn-secondary'}" 

                                    style="padding: 6px 14px; font-size: 0.85rem; font-weight: 700; width: auto; ${userVal === false ? 'background: #DC2626; border-color: #DC2626;' : ''}"

                                    ${isViewingSubmittedAttempt ? 'disabled' : ''}

                                    onclick="selectTFOption(${idx}, false)">

                                    Sai

                                </button>

                            </div>

                        </div>

                    `;

                }).join('')}

            </div>

        `;

    } else if (q.question_type === 'short_answer') {

        const userVal = isViewingSubmittedAttempt ? (viewingChoice !== undefined && viewingChoice !== null ? viewingChoice : '') : (state.selectedOption !== undefined && state.selectedOption !== null ? state.selectedOption : '');

        const expected = (q.options && q.options[0] !== undefined && q.options[0] !== '') ? q.options[0] : (q.correct_option !== undefined && q.correct_option !== null ? String(q.correct_option) : '');

        optionsHTML = `

            <div style="margin-top: 16px; background: #F8FAFC; border: 1.5px solid #CBD5E1; border-radius: 12px; padding: 20px;">

                <label style="font-weight: 700; font-size: 0.95rem; color: #1E293B; display: block; margin-bottom: 8px;">

                    <i class="fa-solid fa-pen-to-square" style="color: #2563EB; margin-right: 6px;"></i> Nhập câu trả lời của bạn:

                </label>

                <div style="display: flex; gap: 10px; align-items: center;">

                    <input type="text" id="shortAnswerInput" class="form-control" 

                        value="${userVal}" 

                        placeholder="Nhập kết quả (Ví dụ: 4,9 hoặc 4.9)..." 

                        style="max-width: 320px; font-size: 1.05rem; font-weight: 600; padding: 10px 14px; border: 2px solid ${isViewingSubmittedAttempt ? (viewingIsCorrect ? '#86EFAC' : '#FCA5A5') : '#94A3B8'};"

                        ${isViewingSubmittedAttempt ? 'disabled' : ''}

                        oninput="onShortAnswerInput(this.value)">

                </div>

                ${isViewingSubmittedAttempt ? `

                    <div style="margin-top: 12px; padding: 10px 14px; border-radius: 8px; background: ${viewingIsCorrect ? '#DCFCE7' : '#FEE2E2'}; color: ${viewingIsCorrect ? '#166534' : '#991B1B'}; font-size: 0.9rem;">

                        <strong><i class="${viewingIsCorrect ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark'}"></i> ${viewingIsCorrect ? 'Chính xác!' : 'Chưa chính xác!'}</strong>

                        Đáp án công nhận: <strong>[[ ${expected} ]]</strong>

                    </div>

                ` : `

                    <div style="font-size: 0.78rem; color: #64748B; margin-top: 8px;">

                        <i class="fa-solid fa-circle-info"></i> Hệ thống tự động chấp nhận cả dấu phẩy (,) và dấu chấm (.)

                    </div>

                `}

            </div>

        `;

    } else {

        const letters = ['A', 'B', 'C', 'D'];
        optionsListClass = 'quiz-options-list ' + getQuizOptionsLayoutClass(q.options || []);

        (q.options || []).forEach((opt, idx) => {

            const rawOptText = (typeof opt === 'object' && opt !== null) ? (opt.text || '') : (opt || '');
            const optText = String(rawOptText).replace(/^#?\s*([A-D])[\.\:\)]\s*/i, '').trim();

            let cardClass = 'quiz-option-card';

            if (isViewingSubmittedAttempt) {

                cardClass += ' disabled';

                if (idx === q.correct_option) {

                    cardClass += ' correct';

                }

                if (viewingChoice === idx && idx !== q.correct_option) {

                    cardClass += ' wrong';

                }

            } else if (state.selectedOption === idx) {

                cardClass += ' selected';

            }



            optionsHTML += `

                <div class="${cardClass}" onclick="selectQuizOption(${idx})">

                    <div class="quiz-option-letter">${letters[idx] || (idx + 1)}</div>

                    <div class="quiz-option-content math-render">${optText}</div>

                </div>

            `;

        });

    }



    // Phương pháp giải / Gợi ý sư phạm (mở khóa từng nấc khi sai)
    const effectiveHints = getEffectiveStudyHints(q);
    const activeHintState = (!isViewingSubmittedAttempt) ? getCurrentHintState(q) : null;

    let retryHintHTML = '';
    if (!isViewingSubmittedAttempt && activeHintState && activeHintState.revealedCount > 0 && effectiveHints.length > 0) {
        const revealedCount = Math.min(effectiveHints.length, activeHintState.revealedCount);
        const stepsHtml = (typeof PedagogicalHints !== 'undefined' && typeof PedagogicalHints.renderHintsHtml === 'function')
            ? PedagogicalHints.renderHintsHtml(effectiveHints, { revealedCount })
            : effectiveHints.slice(0, revealedCount).map((h, i) => `<div style="background:#fff; padding:10px; border-radius:8px; margin-top:8px;"><strong>Nấc ${i + 1}: ${h.title}</strong><div>${h.content}</div></div>`).join('');
        const hasMoreHints = revealedCount < effectiveHints.length;

        retryHintHTML = `
            <div id="studyPedagogicalHintBox" class="quiz-hint-box" style="margin-top: 16px; background: #FFFBEB; border: 1.5px solid #FCD34D; border-radius: 14px; padding: 16px 18px; box-shadow: 0 4px 14px rgba(245, 158, 11, 0.08);">
                <div style="font-weight: 800; color: #B45309; font-size: 0.95rem; margin-bottom: 10px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                    <i class="fa-solid fa-compass" style="color: #D97706;"></i>
                    <span>Chưa chính xác — hãy xem Phương pháp giải / Gợi ý bên dưới để tự kiểm tra và chọn lại đáp án!</span>
                </div>
                ${stepsHtml}
                <div style="display: flex; gap: 10px; margin-top: 12px; flex-wrap: wrap; align-items: center;">
                    ${hasMoreHints ? `
                        <button type="button" id="btnNextStudyHint" onclick="revealNextStudyHint()" style="padding: 8px 14px; border-radius: 9px; border: 1.5px solid #F59E0B; background: #FFFFFF; color: #B45309; font-weight: 700; font-size: 0.85rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                            <i class="fa-solid fa-unlock"></i> Mở gợi ý tiếp theo (${revealedCount + 1}/${effectiveHints.length})
                        </button>
                    ` : ''}
                    <button type="button" id="btnGiveUpStudyQuestion" onclick="giveUpCurrentStudyQuestion()" style="padding: 8px 14px; border-radius: 9px; border: 1px solid #CBD5E1; background: #F8FAFC; color: #475569; font-weight: 700; font-size: 0.85rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                        <i class="fa-solid fa-eye"></i> Xem đáp án &amp; lời giải
                    </button>
                </div>
            </div>
        `;
    }

    // Phần Hướng dẫn giải chi tiết

    let explanationHTML = '';

    if (isViewingSubmittedAttempt) {

        const boxClass = viewingIsCorrect ? 'quiz-explanation-box correct-box' : 'quiz-explanation-box wrong-box';

        const attemptSource = activeAttemptObj || ((state.viewingAttemptIndex === null && !state.isReviewMode && state.currentHintState && String(state.currentHintState.questionId) === String(q.id)) ? {
            usedHints: state.currentHintState.usedHints,
            hintsRevealed: state.currentHintState.revealedCount,
            totalHints: effectiveHints.length,
            gaveUp: state.currentHintState.gaveUp
        } : {});

        const usedHints = !!attemptSource.usedHints;
        const hintsRevealed = attemptSource.hintsRevealed || 0;
        const totalHints = attemptSource.totalHints || effectiveHints.length;
        const gaveUp = !!attemptSource.gaveUp;

        const titleText = viewingIsCorrect ? 'Chính xác! 🎉' : (gaveUp ? 'Đã xem đáp án & lời giải' : 'Chưa chính xác! ❌');

        const titleColor = viewingIsCorrect ? '#10B981' : '#EF4444';

        const icon = viewingIsCorrect ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark';

        const usedHintsBadgeHTML = (viewingIsCorrect && usedHints)
            ? `<span style="background: #FEF3C7; color: #92400E; border: 1px solid #FCD34D; font-size: 0.78rem; font-weight: 800; padding: 3px 10px; border-radius: 999px; margin-left: 6px; display: inline-flex; align-items: center; gap: 5px;"><i class="fa-solid fa-compass"></i> Có dùng gợi ý (${hintsRevealed}/${totalHints} nấc)</span>`
            : '';

        const hintsReviewDetailsHTML = effectiveHints.length > 0 ? `
            <details style="margin-bottom: 12px; background: rgba(255, 251, 235, 0.85); border: 1px solid #FDE68A; border-radius: 10px; padding: 9px 12px;">
                <summary style="cursor: pointer; font-weight: 700; color: #92400E; font-size: 0.86rem;">
                    <i class="fa-solid fa-compass"></i> Xem lại Phương pháp giải / Gợi ý (${effectiveHints.length} nấc)
                </summary>
                <div style="margin-top: 8px;">
                    ${(typeof PedagogicalHints !== 'undefined' && typeof PedagogicalHints.renderHintsHtml === 'function')
                        ? PedagogicalHints.renderHintsHtml(effectiveHints, { compact: true })
                        : effectiveHints.map((h, i) => `<div style="margin-top:6px;"><strong>Nấc ${i + 1}: ${h.title}</strong><div>${h.content}</div></div>`).join('')}
                </div>
            </details>
        ` : '';

        const retrySimilarBtnHTML = (!viewingIsCorrect || usedHints) ? `
            <div style="margin-top: 14px; padding-top: 12px; border-top: 1px dashed ${viewingIsCorrect ? 'rgba(16,185,129,0.35)' : 'rgba(239,68,68,0.3)'}; text-align: center;">
                <button type="button" class="btn btn-primary" onclick="retryWithFamilyVariant(${q.id})" style="padding: 10px 20px; font-weight: 700; border-radius: 10px; background: linear-gradient(135deg, #4F46E5 0%, #3730A3 100%); color: #FFFFFF; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.25);">
                    <i class="fa-solid fa-arrows-rotate"></i> ${viewingIsCorrect && usedHints ? 'Làm câu tương tự để tự lực 100% (Thay số)' : 'Làm câu tương tự để rèn luyện (Thay số)'}
                </button>
            </div>
        ` : '';



        explanationHTML = `

            <div class="${boxClass}">

                <div class="quiz-explanation-title" style="color: ${titleColor}; display: flex; align-items: center; flex-wrap: wrap; gap: 6px;">

                    <span><i class="${icon}"></i> ${titleText}</span>${usedHintsBadgeHTML}

                </div>

                ${hintsReviewDetailsHTML}

                <div style="font-weight: 700; margin-bottom: 6px; color: var(--text-primary);">Hướng dẫn giải chi tiết:</div>

                <div class="quiz-explanation-body">${q.explanation || 'Không có hướng dẫn giải chi tiết cho câu hỏi này.'}</div>

                ${retrySimilarBtnHTML}

            </div>

        `;

    }



    // Nút hành động

    let actionBtnHTML = '';



    if (state.viewingAttemptIndex !== null) {

        // Đang xem lại một lượt cũ khi chưa hoàn thành bài test

        actionBtnHTML = `

            <button class="btn btn-primary" onclick="viewCurrentActiveQuestion()" style="padding: 12px 28px; border-radius: 10px; font-weight: 700;">

                Quay lại câu đang làm <i class="fa-solid fa-arrow-right"></i>

            </button>

        `;

    } else if (state.isReviewMode) {

        // Trong chế độ Xem lại bài làm sau khi hoàn thành

        actionBtnHTML = `

            <button class="btn btn-secondary" onclick="exitQuizReviewMode()" style="padding: 12px 24px; border-radius: 10px; font-weight: 700;">

                <i class="fa-solid fa-trophy"></i> Trở về Màn hình Tổng kết

            </button>

        `;

    } else if (!state.isSubmitted) {

        // Chưa nộp bài câu hiện tại

        let isBtnDisabled = '';

    if (q.question_type === 'true_false') {

            const answeredCount = Object.keys(state.selectedOption || {}).length;

            const totalItems = (q.options || []).length;

            if (answeredCount < totalItems) isBtnDisabled = 'disabled style="opacity: 0.5; cursor: not-allowed;"';

        } else if (q.question_type === 'short_answer') {

            if (!state.selectedOption || !String(state.selectedOption).trim()) isBtnDisabled = 'disabled style="opacity: 0.5; cursor: not-allowed;"';

        } else {

            if (state.selectedOption === null) isBtnDisabled = 'disabled style="opacity: 0.5; cursor: not-allowed;"';

        }



        const submitLabel = (activeHintState && activeHintState.wrongCount > 0)
            ? '<i class="fa-solid fa-rotate"></i> Kiểm tra lại'
            : '<i class="fa-solid fa-paper-plane"></i> Nộp bài';

        actionBtnHTML = `

            <button class="btn btn-primary" id="btnSubmitQuizQuestion" onclick="submitQuizQuestion()" ${isBtnDisabled} style="padding: 12px 28px; border-radius: 10px; font-weight: 700; font-size: 0.95rem;">

                ${submitLabel}

            </button>

        `;

    } else {

        // Đã nộp bài câu hiện tại

        const isLastInRound = state.currentIndex === state.currentQueue.length - 1;

        const allMastered = (uniqueCorrectCount === state.questions.length);



        if (isLastInRound && (allMastered || state.wrongQuestions.length === 0)) {

            actionBtnHTML = `

                <button class="btn btn-primary" onclick="nextQuizQuestion()" style="padding: 12px 28px; border-radius: 10px; font-weight: 700; font-size: 0.95rem; background: linear-gradient(135deg, #10B981 0%, #059669 100%); border: none;">

                    Kết thúc <i class="fa-solid fa-trophy"></i>

                </button>

            `;

        } else {

            actionBtnHTML = `

                <button class="btn btn-primary" onclick="nextQuizQuestion()" style="padding: 12px 28px; border-radius: 10px; font-weight: 700; font-size: 0.95rem; background: linear-gradient(135deg, #10B981 0%, #059669 100%); border: none;">

                    Tiếp tục <i class="fa-solid fa-arrow-right"></i>

                </button>

            `;

        }

    }



    contentViewer.innerHTML = `

        <div class="quiz-container">

            <div class="quiz-header">

                <div class="quiz-header-top">

                    <div class="quiz-progress-bar-wrapper" style="margin-left: 0;">

                        <div class="quiz-progress-bar-fill" style="width: ${progressPercent}%;"></div>

                    </div>

                    <div style="font-weight: 700; font-size: 0.9rem; color: var(--accent-color); display: flex; align-items: center; gap: 8px;">

                        <span>${progressPercent}%</span>
                        ${(typeof ExamFullscreenGuard !== 'undefined' && ExamFullscreenGuard.getState().strict) ? (() => {
                            const vCnt = (state.violations || []).length;
                            const maxV = Math.max(0, Number(window.activeAssignmentMeta?.assignment?.max_violations) || 0);
                            return `<span id="practiceGuardStatusBadge" class="efg-pill ${vCnt > 0 ? 'danger' : 'ok'}"><i class="fa-solid ${vCnt > 0 ? 'fa-triangle-exclamation' : 'fa-expand'}"></i> ${vCnt > 0 ? `Rời MH: ${maxV > 0 ? `${vCnt}/${maxV}` : vCnt}` : 'Toàn màn hình'}</span>`;
                        })() : (typeof ExamFullscreenGuard !== 'undefined' ? `<button type="button" id="practiceFsToggleBtn" class="efg-fs-btn ${ExamFullscreenGuard.isFocusActive() ? 'active' : ''}" title="Bật/tắt chế độ tập trung toàn màn hình"><i class="fa-solid ${ExamFullscreenGuard.isFocusActive() ? 'fa-compress' : 'fa-expand'}"></i> ${ExamFullscreenGuard.isFocusActive() ? 'Thu gọn' : 'Toàn màn hình'}</button>` : '')}

                    </div>

                </div>

                <!-- Hàng nút số thứ tự Lượt nộp bài (1, 2, 3...) -->

                <div class="quiz-nav-grid">

                    ${navGridHTML}

                </div>

            </div>



            <div class="quiz-question-box">

                ${(typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.renderQuestionWithDiagram === 'function')
                    ? TikZRenderer.renderQuestionWithDiagram(q.question || '', (seg) => `<div class="quiz-question-text">${seg}</div>`, { tikzCode: q.tikz_code, svgCode: q.svg_code, fallbackUrl: q.fallback_image_url, showToggle: false })
                    : `<div class="quiz-question-text">${q.question}</div>${(typeof TikZRenderer !== 'undefined' && (q.tikz_code || q.fallback_image_url)) ? TikZRenderer.render({ tikzCode: q.tikz_code, fallbackUrl: q.fallback_image_url, showToggle: false }) : ''}`}

                <div class="${optionsListClass}">

                    ${optionsHTML}

                </div>

            </div>



            ${retryHintHTML}



            ${explanationHTML}



            <div style="margin-top: 28px; display: flex; justify-content: flex-end;">

                ${actionBtnHTML}

            </div>

        </div>

    `;



    const pracFsBtn = document.getElementById('practiceFsToggleBtn');
    if (pracFsBtn && typeof ExamFullscreenGuard !== 'undefined') {
        pracFsBtn.onclick = () => {
            ExamFullscreenGuard.toggleFocusFullscreen((isFs) => {
                pracFsBtn.classList.toggle('active', isFs);
                pracFsBtn.innerHTML = `<i class="fa-solid ${isFs ? 'fa-compress' : 'fa-expand'}"></i> ${isFs ? 'Thu gọn' : 'Toàn màn hình'}`;
            });
        };
    }

    triggerKaTeXRender(contentViewer);

}



// Xem lại một Lượt nộp bài cũ khi chưa hoàn thành bài test

function viewPastAttempt(index) {

    currentQuizState.viewingAttemptIndex = index;

    saveQuizState();

    renderCurrentQuizQuestion();

}



// Quay lại làm câu hiện tại

function viewCurrentActiveQuestion() {

    currentQuizState.viewingAttemptIndex = null;

    saveQuizState();

    renderCurrentQuizQuestion();

}



// Chọn đáp án

function selectQuizOption(optionIdx) {

    if (currentQuizState.isSubmitted || currentQuizState.isReviewMode || currentQuizState.viewingAttemptIndex !== null) return;

    currentQuizState.selectedOption = optionIdx;

    renderCurrentQuizQuestion();

}



// Nộp bài cho câu hiện tại

function isShortAnswerMatch(userInput, expectedKey) {

    if (typeof DocxMathParser !== 'undefined' && DocxMathParser.isShortAnswerMatch) {

        return DocxMathParser.isShortAnswerMatch(userInput, expectedKey);

    }

    const u = String(userInput || '').trim().replace(/\s+/g, '').replace(/\./g, ',');

    const e = String(expectedKey || '').trim().replace(/\s+/g, '').replace(/\./g, ',');

    return u === e;

}



window.selectTFOption = function (itemIdx, isTrue) {

    if (currentQuizState.isSubmitted || currentQuizState.isReviewMode || currentQuizState.viewingAttemptIndex !== null) return;

    if (typeof currentQuizState.selectedOption !== 'object' || currentQuizState.selectedOption === null) {

        currentQuizState.selectedOption = {};

    }

    currentQuizState.selectedOption[itemIdx] = isTrue;

    renderCurrentQuizQuestion();

};



window.onShortAnswerInput = function (val) {

    if (currentQuizState.isSubmitted || currentQuizState.isReviewMode || currentQuizState.viewingAttemptIndex !== null) return;

    currentQuizState.selectedOption = val.trim();

    const submitBtn = document.getElementById('btnSubmitQuizQuestion');

    if (submitBtn) {

        if (val.trim()) {

            submitBtn.disabled = false;

            submitBtn.style.opacity = '1';

            submitBtn.style.cursor = 'pointer';

        } else {

            submitBtn.disabled = true;

            submitBtn.style.opacity = '0.5';

            submitBtn.style.cursor = 'not-allowed';

        }

    }

};



function getEffectiveStudyHints(q) {
    if (!q) return [];
    const pool = (currentQuizState && Array.isArray(currentQuizState.questions)) ? currentQuizState.questions : [];
    if (typeof PedagogicalHints !== 'undefined' && typeof PedagogicalHints.resolveEffectiveHints === 'function') {
        const res = PedagogicalHints.resolveEffectiveHints(q, pool);
        return (res && Array.isArray(res.hints)) ? res.hints : [];
    }
    return Array.isArray(q.pedagogical_hints) ? q.pedagogical_hints.slice(0, 3) : [];
}

function getCurrentHintState(q) {
    if (!currentQuizState || !q) return { questionId: null, wrongCount: 0, revealedCount: 0, usedHints: false, gaveUp: false };
    const qId = String(q.id);
    if (!currentQuizState.currentHintState || String(currentQuizState.currentHintState.questionId) !== qId) {
        currentQuizState.currentHintState = {
            questionId: q.id,
            wrongCount: 0,
            revealedCount: 0,
            usedHints: false,
            gaveUp: false
        };
    }
    return currentQuizState.currentHintState;
}

window.revealNextStudyHint = function () {
    if (!currentQuizState || currentQuizState.isSubmitted || currentQuizState.isReviewMode || currentQuizState.viewingAttemptIndex !== null) return;
    const q = currentQuizState.currentQueue[currentQuizState.currentIndex];
    if (!q) return;
    const hints = getEffectiveStudyHints(q);
    const hState = getCurrentHintState(q);
    if (hState.revealedCount < hints.length) {
        hState.revealedCount++;
        hState.usedHints = true;
        saveQuizState();
        renderCurrentQuizQuestion();
    }
};

window.giveUpCurrentStudyQuestion = function () {
    const state = currentQuizState;
    if (!state || state.isSubmitted || state.isReviewMode || state.viewingAttemptIndex !== null) return;
    const q = state.currentQueue[state.currentIndex];
    if (!q) return;
    const hints = getEffectiveStudyHints(q);
    const hState = getCurrentHintState(q);
    hState.gaveUp = true;
    hState.usedHints = hState.usedHints || hState.revealedCount > 0;

    state.isSubmitted = true;
    state.totalAttempts++;
    state.submissionHistory.push({
        attemptNum: state.totalAttempts,
        questionId: q.id,
        questionObj: q,
        userChoice: state.selectedOption,
        isCorrect: false,
        round: state.round,
        usedHints: hState.usedHints,
        hintsRevealed: hState.revealedCount,
        totalHints: hints.length,
        gaveUp: true
    });
    state.wrongQuestions.push(q);
    state.userAnswers[q.id] = { choice: state.selectedOption, isCorrect: false, usedHints: hState.usedHints };

    saveQuizState();
    renderCurrentQuizQuestion();
};

function submitQuizQuestion() {

    const state = currentQuizState;

    if (state.selectedOption === null || state.isSubmitted || state.isReviewMode || state.viewingAttemptIndex !== null) return;



    const q = state.currentQueue[state.currentIndex];

    let isCorrect = false;

    if (q.question_type === 'true_false') {

        const items = q.options || [];

        const answers = state.selectedOption || {};

        if (Object.keys(answers).length < items.length) {

            alert(`Vui lòng chọn Đúng hoặc Sai cho tất cả ${items.length} mệnh đề!`);

            return;

        }

        isCorrect = items.every((it, idx) => { const exp = (typeof it === 'object' && it !== null && it.is_correct !== undefined) ? (it.is_correct === true || it.is_correct === 'true') : (Array.isArray(q.correct_option) ? (q.correct_option[idx] === 1 || q.correct_option[idx] === true) : false); return answers[idx] === exp; });

    } else if (q.question_type === 'short_answer') {

        if (state.selectedOption === undefined || state.selectedOption === null || String(state.selectedOption).trim() === '') {

            alert('Vui lòng nhập câu trả lời!');

            return;

        }

        const expected = (q.options && q.options[0] !== undefined && q.options[0] !== '') ? q.options[0] : (q.correct_option !== undefined && q.correct_option !== null ? String(q.correct_option) : '');

        isCorrect = isShortAnswerMatch(state.selectedOption, expected);

    } else {

        isCorrect = (state.selectedOption === q.correct_option);

    }



    const effectiveHints = getEffectiveStudyHints(q);
    const hState = getCurrentHintState(q);

    // Nếu làm sai và câu hỏi còn nấc gợi ý chưa mở -> chưa chốt đáp án, mở thêm 1 nấc để HS tự kiểm tra & chọn lại
    if (!isCorrect && effectiveHints.length > 0 && hState.revealedCount < effectiveHints.length) {
        hState.wrongCount++;
        hState.revealedCount = Math.min(effectiveHints.length, hState.revealedCount + 1);
        hState.usedHints = true;
        saveQuizState();
        renderCurrentQuizQuestion();
        return;
    }

    state.isSubmitted = true;

    state.totalAttempts++;



    // Lưu vào mảng Lịch sử lượt nộp bài

    state.submissionHistory.push({

        attemptNum: state.totalAttempts,

        questionId: q.id,

        questionObj: q,

        userChoice: state.selectedOption,

        isCorrect: isCorrect,

        round: state.round,

        usedHints: hState.usedHints,

        hintsRevealed: hState.revealedCount,

        totalHints: effectiveHints.length,

        gaveUp: false

    });



    if (isCorrect) {

        state.totalCorrectAnswers++;

        state.userAnswers[q.id] = { choice: state.selectedOption, isCorrect: true, usedHints: hState.usedHints };

    } else {

        state.wrongQuestions.push(q);

        state.userAnswers[q.id] = { choice: state.selectedOption, isCorrect: false, usedHints: hState.usedHints };

    }



    saveQuizState();

    renderCurrentQuizQuestion();

}



// Chuyển câu tiếp theo hoặc tự động chuyển Vòng luyện câu sai cho đến khi đúng 100%

function nextQuizQuestion() {

    const state = currentQuizState;



    if (state.viewingAttemptIndex !== null) {

        state.viewingAttemptIndex = null;

        renderCurrentQuizQuestion();

        return;

    }



    if (state.isReviewMode) return;



    state.currentIndex++;

    state.selectedOption = null;

    state.isSubmitted = false;

    state.currentHintState = null;



    // Kiểm tra xem đã đúng 100% tất cả các câu độc nhất chưa

    const uniqueCorrectCount = Object.values(state.userAnswers || {}).filter(ans => ans.isCorrect).length;

    const allMastered = (uniqueCorrectCount === state.questions.length);



    if (state.currentIndex < state.currentQueue.length && !allMastered) {

        renderCurrentQuizQuestion();

    } else {

        // Hết lượt hiện tại: Kiểm tra xem còn câu bị làm sai chưa hoàn thành không

        if (!allMastered && state.wrongQuestions.length > 0) {

            // MẶC ĐỊNH TỰ ĐỘNG CHUYỂN VÒNG LUYỆN CÂU SAI

            state.currentQueue = [...state.wrongQuestions];

            state.wrongQuestions = [];

            state.currentIndex = 0;

            state.selectedOption = null;

            state.isSubmitted = false;

            state.round++;

            saveQuizState();

            renderCurrentQuizQuestion();

        } else {

            // ĐÃ HOÀN THÀNH ĐÚNG 100% TẤT CẢ CÁC CÂU HỎI

            state.isCompleted = true;

            state.isReviewMode = false;

            state.viewingAttemptIndex = null;



            // Tính điểm theo công thức: (Tổng số câu đúng / Tổng số lượt nộp bài) * 10

            let finalScore = 0;

            if (state.totalAttempts > 0) {

                finalScore = Math.round((state.totalCorrectAnswers / state.totalAttempts) * 10 * 10) / 10;

            }



            const newAttemptRecord = {

                date: new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),

                score: finalScore,

                correct: state.totalCorrectAnswers,

                attempts: state.totalAttempts

            };



            state.attemptsHistory.unshift(newAttemptRecord);

            state.attemptsHistory = state.attemptsHistory.slice(0, 3); // Giữ 3 lần gần nhất



            try {

                localStorage.setItem('quiz_history_' + state.materialId, JSON.stringify(state.attemptsHistory));

            } catch (e) {

                console.error("Lỗi lưu lịch sử làm bài:", e);

            }



            saveQuizState();

            saveAssignmentSubmissionIfNeeded(state, finalScore);

            renderQuizSummary();

        }

    }

}



// Render Màn hình Hoàn thành (khi đúng 100% tất cả các câu)

function renderQuizSummary() {
    if (typeof ExamFullscreenGuard !== 'undefined') ExamFullscreenGuard.stop();

    const contentViewer = document.getElementById('studyContentViewer') || document.getElementById('contentViewer');

    if (!contentViewer) return;



    const state = currentQuizState;

    state.isCompleted = true;

    state.viewingAttemptIndex = null;

    saveQuizState();



    let finalScore = 0;

    if (state.totalAttempts > 0) {

        finalScore = Math.round((state.totalCorrectAnswers / state.totalAttempts) * 10 * 10) / 10;

    }



    // Bảng Lịch sử 3 lần gần nhất (chỉ gồm 3 cột: Thời gian, Điểm số, Đúng/Tổng lượt)

    let historyRowsHTML = '';

    (state.attemptsHistory || []).forEach((rec, i) => {

        const isCurrent = i === 0;

        historyRowsHTML += `

            <tr style="${isCurrent ? 'font-weight: 700; background: rgba(99, 102, 241, 0.05);' : ''}">

                <td>${rec.date} ${isCurrent ? '<span style="font-size: 0.75rem; background: var(--accent-color); color: white; padding: 2px 6px; border-radius: 10px; margin-left: 4px;">Mới nhất</span>' : ''}</td>

                <td><span style="color: var(--accent-color); font-weight: 800; font-size: 1.05rem;">${rec.score}</span> / 10</td>

                <td>${rec.correct} / ${rec.attempts} lượt</td>

            </tr>

        `;

    });



    contentViewer.innerHTML = `

        <div class="quiz-container quiz-summary-card">

            <div class="quiz-score-badge">

                <div class="quiz-score-number">${finalScore}</div>

                <div class="quiz-score-max">/ 10 ĐIỂM</div>

            </div>



            <h2 style="font-size: 1.5rem; font-weight: 800; color: var(--text-primary); margin-bottom: 8px;">

                ${finalScore >= 8 ? 'Xuất sắc! 🎉' : finalScore >= 5 ? 'Khá tốt! 👍' : 'Đã hoàn thành 100%! 💪'}

            </h2>

            <p style="color: var(--text-secondary); margin-bottom: 16px; font-size: 0.95rem;">

                Bạn đã hoàn thành đúng tất cả các câu hỏi (Tổng số lượt nộp bài: <b>${state.totalAttempts}</b> lượt).

            </p>

            ${window.activeAssignmentId ? `
                <div id="asgnSaveBadge" style="display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:999px;font-size:0.82rem;font-weight:700;margin-bottom:18px;background:${state.submissionSavedToDb ? '#DCFCE7' : '#EEF2FF'};color:${state.submissionSavedToDb ? '#166534' : '#4338CA'};">
                    <i class="fa-solid ${state.submissionSavedToDb ? 'fa-circle-check' : 'fa-spinner fa-spin'}"></i>
                    ${state.submissionSavedToDb ? `Đã lưu bài nộp (${finalScore} điểm)` : 'Đang lưu bài nộp lên hệ thống...'}
                </div>
            ` : ''}

            <!-- ĐÚNG 2 NÚT HÀNH ĐỘNG HỌC SINH -->

            <div style="display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; margin-bottom: 32px;">

                ${window.activeAssignmentId ? `
                    <a href="student-classes.html" class="btn btn-secondary" style="padding: 12px 24px; border-radius: 10px; font-weight: 700; border: 1px solid var(--card-border); text-decoration: none; display: inline-flex; align-items: center; gap: 8px;">
                        <i class="fa-solid fa-arrow-left"></i> Về bài tập lớp học
                    </a>
                ` : ''}

                ${(!window.activeAssignmentId || !window.activeAssignmentMeta?.assignment?.max_attempts || (window.activeAssignmentMeta.priorCount < window.activeAssignmentMeta.assignment.max_attempts)) ? `
                <button class="btn btn-primary" onclick="restartFullQuiz()" style="padding: 12px 28px; border-radius: 10px; font-weight: 700; border: none; background: linear-gradient(135deg, #6366F1 0%, #4F46E5 100%);">

                    <i class="fa-solid fa-rotate-left"></i> Luyện tập lại

                </button>
                ` : ''}

                ${(typeof SubmissionReview === 'undefined' || SubmissionReview.canRevealAnswers(window.activeAssignmentMeta?.assignment, false)) ? `
                <button class="btn btn-secondary" onclick="startQuizReviewMode()" style="padding: 12px 28px; border-radius: 10px; font-weight: 700; border: 1px solid var(--card-border);">

                    <i class="fa-solid fa-eye"></i> Xem lại bài làm

                </button>
                ` : ''}

                ${(state.submissionHistory && state.submissionHistory.some(s => !s.isCorrect)) ? `
                    <button class="btn" onclick="startRemedialVariantQuiz()" style="padding: 12px 28px; border-radius: 10px; font-weight: 700; border: none; background: linear-gradient(135deg, #10B981 0%, #059669 100%); color: #FFFFFF; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);">
                        <i class="fa-solid fa-graduation-cap"></i> Tạo Đề Ôn Luyện Từ Các Câu Sai (Thay số)
                    </button>
                ` : ''}

            </div>



            <!-- Bảng Lịch sử 3 lần làm gần nhất (Đã bỏ cột Vòng tối đa) -->

            <div style="text-align: left; margin-top: 24px; border-top: 1px solid var(--card-border); padding-top: 20px;">

                <h4 style="font-size: 1rem; font-weight: 700; color: var(--text-primary); margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">

                    <i class="fa-solid fa-clock-rotate-left" style="color: var(--accent-color);"></i> Lịch sử 3 lần làm gần nhất

                </h4>

                <table class="quiz-history-table">

                    <thead>

                        <tr>

                            <th>Thời gian</th>

                            <th>Điểm số</th>

                            <th>Đúng / Tổng lượt làm</th>

                        </tr>

                    </thead>

                    <tbody>

                        ${historyRowsHTML}

                    </tbody>

                </table>

            </div>

        </div>

    `;



    const pracFsBtn = document.getElementById('practiceFsToggleBtn');
    if (pracFsBtn && typeof ExamFullscreenGuard !== 'undefined') {
        pracFsBtn.onclick = () => {
            ExamFullscreenGuard.toggleFocusFullscreen((isFs) => {
                pracFsBtn.classList.toggle('active', isFs);
                pracFsBtn.innerHTML = `<i class="fa-solid ${isFs ? 'fa-compress' : 'fa-expand'}"></i> ${isFs ? 'Thu gọn' : 'Toàn màn hình'}`;
            });
        };
    }

    triggerKaTeXRender(contentViewer);

}



// Bật Chế độ Xem lại bài làm

function startQuizReviewMode() {

    currentQuizState.isReviewMode = true;

    currentQuizState.reviewIndex = 0;

    currentQuizState.viewingAttemptIndex = null;

    saveQuizState();

    renderCurrentQuizQuestion();

}



// Thoát Chế độ Xem lại bài làm để trở về Màn hình Tổng kết

function exitQuizReviewMode() {

    currentQuizState.isReviewMode = false;

    currentQuizState.viewingAttemptIndex = null;

    saveQuizState();

    renderQuizSummary();

}



// Nhấp chuyển câu trong Review Mode

function jumpToReviewQuestion(index) {

    currentQuizState.isReviewMode = true;

    currentQuizState.reviewIndex = index;

    currentQuizState.viewingAttemptIndex = null;

    saveQuizState();

    renderCurrentQuizQuestion();

}



// Làm lại toàn bộ từ đầu (Restart Full Quiz)

function restartFullQuiz() {

    const materialId = currentQuizState.materialId;

    const questions = currentQuizState.questions;

    const history = currentQuizState.attemptsHistory;



    currentQuizState = {

        materialId: materialId,

        questions: questions,

        submissionHistory: [],

        currentQueue: [...questions],

        currentIndex: 0,

        selectedOption: null,

        isSubmitted: false,

        currentHintState: null,

        wrongQuestions: [],

        round: 1,

        totalAttempts: 0,

        totalCorrectAnswers: 0,

        userAnswers: {},

        isCompleted: false,

        viewingAttemptIndex: null,

        isReviewMode: false,

        reviewIndex: 0,

        attemptsHistory: history

    };



    saveQuizState();

    renderCurrentQuizQuestion();

}



// Tự động kích hoạt KaTeX render công thức toán

function triggerKaTeXRender(container) {

    if (typeof renderMathInElement === 'function' && container) {

        try {

            renderMathInElement(container, {

                delimiters: [

                    { left: '$$', right: '$$', display: true },

                    { left: '$', right: '$', display: false },

                    { left: '\\(', right: '\\)', display: false },

                    { left: '\\[', right: '\\]', display: true }

                ],

                macros: { "\\lim": "\\operatorname*{lim}\\limits" },

                throwOnError: false

            });

        } catch (e) {

            console.error("Lỗi KaTeX auto-render:", e);

        }

    }

}

// ==============================================================================
// QUESTION FAMILY & DYNAMIC VARIANT INTEGRATION
// ==============================================================================

// 1. Chế độ Luyện tập: Làm câu tương tự cùng dạng (thay số)
window.retryWithFamilyVariant = async function(questionId) {
    if (!currentQuizState || !currentQuizState.questions) return;
    const qObj = currentQuizState.questions.find(q => q.id === questionId) || currentQuizState.currentQueue[currentQuizState.currentIndex];
    if (!qObj) return;

    if (typeof QuestionFamilyEngine === 'undefined') {
        alert("Tính năng câu hỏi động chưa sẵn sàng.");
        return;
    }

    const contentViewer = document.getElementById('studyContentViewer') || document.getElementById('contentViewer');
    let overlay = null;
    if (contentViewer) {
        overlay = document.createElement('div');
        overlay.id = 'variantLoadingOverlay';
        overlay.style.cssText = 'position: absolute; top:0; left:0; right:0; bottom:0; background:rgba(255,255,255,0.9); display:flex; flex-direction:column; align-items:center; justify-content:center; z-index:50; border-radius:16px; font-weight:700; color:#4F46E5;';
        overlay.innerHTML = '<i class="fa-solid fa-arrows-rotate fa-spin" style="font-size:2.4rem; margin-bottom:12px; color:#4F46E5;"></i><span>Đang chuẩn bị câu hỏi tương tự cùng dạng (thay số)...</span>';
        contentViewer.style.position = 'relative';
        contentViewer.appendChild(overlay);
    }

    try {
        const excludedIds = currentQuizState.questions.map(q => q.id);
        const variantQuestion = await QuestionFamilyEngine.getOrGenerateVariant(qObj, excludedIds);

        const variantResolved = (typeof PedagogicalHints !== 'undefined' && typeof PedagogicalHints.resolveEffectiveHints === 'function')
            ? PedagogicalHints.resolveEffectiveHints(variantQuestion, qObj)
            : { hints: variantQuestion.pedagogical_hints || qObj.pedagogical_hints || [] };

        const formattedVariant = shuffleMultipleChoiceQuestion({
            id: variantQuestion.id || ('var_' + Date.now()),
            question: variantQuestion.question_text || variantQuestion.question,
            options: variantQuestion.options || [],
            correct_option: variantQuestion.correct_option,
            explanation: variantQuestion.explanation || '',
            pedagogical_hints: variantResolved.hints || [],
            source_metadata: variantQuestion.source_metadata || {},
            question_type: variantQuestion.question_type || 'multiple_choice',
            shuffle_options: variantQuestion.shuffle_options,
            skill_tag: variantQuestion.skill_tag || 'Biến thể rèn luyện',
            tikz_code: variantQuestion.tikz_code || '',
            fallback_image_url: variantQuestion.fallback_image_url || '',
            family_id: variantQuestion.family_id || qObj.id,
            is_variant: true
        });

        // Chèn câu biến thể vào ngay sau câu hiện tại
        currentQuizState.currentQueue.splice(currentQuizState.currentIndex + 1, 0, formattedVariant);
        currentQuizState.questions.push(formattedVariant);

        // Chuyển sang câu biến thể
        currentQuizState.currentIndex++;
        currentQuizState.selectedOption = (formattedVariant.question_type === 'true_false') ? {} : (formattedVariant.question_type === 'short_answer' ? '' : null);
        currentQuizState.isSubmitted = false;
        currentQuizState.currentHintState = null;
        currentQuizState.viewingAttemptIndex = null;
        currentQuizState.isReviewMode = false;

        saveQuizState();
        renderCurrentQuizQuestion();
    } catch (err) {
        alert("Lỗi khi tải câu hỏi biến thể: " + err.message);
        if (overlay) overlay.remove();
    }
};

// 2. Chế độ Đề thi: Tạo Đề Ôn Luyện Từ Các Câu Sai (Thay số)
window.startRemedialVariantQuiz = async function() {
    if (!currentQuizState) return;
    const wrongSubs = (currentQuizState.submissionHistory || []).filter(s => !s.isCorrect);
    if (wrongSubs.length === 0) {
        alert("Tuyệt vời! Bạn không làm sai câu nào nên không cần tạo đề ôn luyện.");
        return;
    }

    const familyMap = new Map();
    wrongSubs.forEach(s => {
        const q = s.questionObj;
        const famId = q.family_id || q.id;
        if (!familyMap.has(famId)) {
            familyMap.set(famId, q);
        }
    });

    const wrongQuestions = Array.from(familyMap.values());
    const contentViewer = document.getElementById('studyContentViewer') || document.getElementById('contentViewer');
    if (contentViewer) {
        contentViewer.innerHTML = `
            <div class="quiz-container" style="text-align: center; padding: 48px 20px;">
                <i class="fa-solid fa-graduation-cap fa-bounce" style="font-size: 3.5rem; color: #10B981; margin-bottom: 18px;"></i>
                <h3 style="font-weight: 800; color: #0F172A; margin-bottom: 10px; font-size: 1.4rem;">Đang Khởi Tạo Đề Ôn Luyện Biến Thể...</h3>
                <p style="color: #64748B; font-size: 0.95rem;">Hệ thống đang chuẩn bị các câu hỏi thay số tương ứng với ${wrongQuestions.length} dạng câu bạn đã làm sai.</p>
            </div>
        `;
    }

    const remedialQuestions = [];
    for (let masterQ of wrongQuestions) {
        try {
            const variant = await QuestionFamilyEngine.getOrGenerateVariant(masterQ, [masterQ.id]);
            const remResolved = (typeof PedagogicalHints !== 'undefined' && typeof PedagogicalHints.resolveEffectiveHints === 'function')
                ? PedagogicalHints.resolveEffectiveHints(variant, masterQ)
                : { hints: variant.pedagogical_hints || masterQ.pedagogical_hints || [] };
            remedialQuestions.push(shuffleMultipleChoiceQuestion({
                id: variant.id || ('rem_' + Date.now()),
                question: variant.question_text || variant.question,
                options: variant.options || [],
                correct_option: variant.correct_option,
                explanation: variant.explanation || '',
                pedagogical_hints: remResolved.hints || [],
                source_metadata: variant.source_metadata || {},
                question_type: variant.question_type || 'multiple_choice',
                shuffle_options: variant.shuffle_options,
                skill_tag: variant.skill_tag || 'Ôn luyện biến thể',
                tikz_code: variant.tikz_code || '',
                fallback_image_url: variant.fallback_image_url || '',
                family_id: variant.family_id || masterQ.id
            }));
        } catch (e) {
            console.warn("Lỗi sinh câu biến thể ôn luyện:", e);
        }
    }

    if (remedialQuestions.length === 0) {
        alert("Không thể tạo câu hỏi biến thể. Sẽ khởi động lại đề gốc.");
        restartFullQuiz();
        return;
    }

    currentQuizState = {
        materialId: currentQuizState.materialId,
        questions: remedialQuestions,
        submissionHistory: [],
        currentQueue: [...remedialQuestions],
        currentIndex: 0,
        selectedOption: (remedialQuestions[0].question_type === 'true_false') ? {} : (remedialQuestions[0].question_type === 'short_answer' ? '' : null),
        isSubmitted: false,
        currentHintState: null,
        wrongQuestions: [],
        round: 1,
        totalAttempts: 0,
        totalCorrectAnswers: 0,
        userAnswers: {},
        isCompleted: false,
        viewingAttemptIndex: null,
        isReviewMode: false,
        reviewIndex: 0,
        attemptsHistory: currentQuizState.attemptsHistory || []
    };

    saveQuizState();
    renderCurrentQuizQuestion();
};


// ==========================================================
// RENDER GIAO DIỆN HỌC LIỆU CHƯA CÓ CÂU HỎI (EMPTY STATE)
// ==========================================================
function renderEmptyQuizState(material) {
    const contentViewer = document.getElementById('studyContentViewer') || document.getElementById('contentViewer');
    if (!contentViewer) return;
    const qp = new URLSearchParams(window.location.search);
    const fallbackCourseId = parseInt(qp.get('id') || qp.get('course_id') || qp.get('courseId')) || (material && material.course_id) || 1200;

    contentViewer.innerHTML = `
        <div style="max-width: 680px; margin: 40px auto; padding: 48px 32px; background: #FFFFFF; border-radius: 20px; border: 1.5px dashed #CBD5E1; text-align: center; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.03);">
            <div style="width: 72px; height: 72px; border-radius: 50%; background: #EEF2FF; color: #6366F1; display: inline-flex; align-items: center; justify-content: center; font-size: 2rem; margin-bottom: 20px;">
                <i class="fa-solid fa-shapes"></i>
            </div>
            <h3 style="font-size: 1.3rem; font-weight: 700; color: #1E293B; margin: 0 0 10px 0;">
                ${material ? (material.title || 'Học liệu trắc nghiệm') : 'Học liệu trắc nghiệm'}
            </h3>
            <p style="color: #64748B; font-size: 0.95rem; line-height: 1.6; margin: 0 auto 24px; max-width: 500px;">
                Dạng toán này hiện chưa có câu hỏi trong đề luyện tập. Thầy/Cô có thể vào trang <strong>Quản lý câu hỏi</strong> để soạn câu hỏi mới hoặc bốc câu hỏi từ Ngân hàng câu hỏi nguồn.
            </p>
            <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                <a href="material-manage.html?id=${fallbackCourseId}&material_id=${material ? material.id : ''}" class="btn btn-primary" style="display: inline-flex; align-items: center; gap: 8px; padding: 12px 24px; border-radius: 12px; font-weight: 700; text-decoration: none; font-size: 0.95rem; background: #4F46E5; color: #FFFFFF;">
                    <i class="fa-solid fa-pen-to-square"></i> Quản lý câu hỏi dạng này
                </a>
                <a href="course-detail.html?id=${fallbackCourseId}" class="btn btn-outline" style="display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px; border-radius: 12px; font-weight: 600; text-decoration: none; font-size: 0.95rem; border: 1.5px solid #CBD5E1; color: #475569; background: #FFFFFF;">
                    <i class="fa-solid fa-arrow-left"></i> Về danh sách dạng toán
                </a>
            </div>
        </div>
    `;
}

// ==========================================================
// CHẾ ĐỘ KIỂM TRA (EXAM MODE) CÓ ĐỒNG HỒ ĐẾM NGƯỢC & NỘP 1 LƯỢT
// ==========================================================
function initExamMode(material, parsedQuestions, meta) {
    const contentViewer = document.getElementById('studyContentViewer') || document.getElementById('contentViewer');
    if (!contentViewer) return;

    const asgn = meta.assignment;
    const storageKey = getQuizStorageKey(material.id) + '_exam';
    const timeLimitMin = Number(asgn.time_limit_minutes) || 0;
    const requireFullscreen = (asgn.require_fullscreen !== undefined && asgn.require_fullscreen !== null) ? Boolean(asgn.require_fullscreen) : true;
    const maxViolations = Math.max(0, Number(asgn.max_violations) || 0);

    let examState = null;
    let wasRestoredFromDraft = false;
    try {
        const savedRaw = localStorage.getItem(storageKey);
        if (savedRaw) {
            const parsed = JSON.parse(savedRaw);
            if (parsed && !parsed.isSubmitted && parsed.assignmentId === asgn.id && Array.isArray(parsed.questions) && parsed.questions.length === parsedQuestions.length) {
                examState = parsed;
                if (!Array.isArray(examState.violations)) examState.violations = [];
                wasRestoredFromDraft = true;
            }
        }
    } catch (_) {}

    if (!examState) {
        const now = Date.now();
        examState = {
            assignmentId: asgn.id,
            materialId: material.id,
            questions: parsedQuestions.map(q => shuffleMultipleChoiceQuestion(q)),
            answers: {},
            currentIndex: 0,
            startedAt: requireFullscreen ? null : now,
            endTime: (!requireFullscreen && timeLimitMin > 0) ? (now + timeLimitMin * 60000) : null,
            violations: [],
            isSubmitted: false
        };
        if (!requireFullscreen) {
            try { localStorage.setItem(storageKey, JSON.stringify(examState)); } catch (_) {}
        }
    }

    window.currentExamState = examState;
    let timerId = null;

    function saveDraft() {
        try { localStorage.setItem(storageKey, JSON.stringify(examState)); } catch (_) {}
    }

    function escExam(s) {
        return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function isAnsweredAt(idx) {
        const q = examState.questions[idx];
        const a = examState.answers[idx];
        if (!q || a === undefined || a === null) return false;
        if (q.question_type === 'true_false') {
            return typeof a === 'object' && Object.keys(a).length > 0;
        }
        if (q.question_type === 'short_answer') {
            return String(a).trim() !== '';
        }
        return typeof a === 'number';
    }

    function fmtTimer(ms) {
        const sec = Math.max(0, Math.floor(ms / 1000));
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function updateTimerBadge() {
        const badge = document.getElementById('examTimerBadge');
        if (!badge || !examState.endTime) return;
        const rem = examState.endTime - Date.now();
        badge.innerHTML = `<i class="fa-regular fa-clock"></i> ${fmtTimer(rem)}`;
        if (rem <= 60000) {
            badge.style.background = '#FEE2E2';
            badge.style.color = '#991B1B';
            badge.style.borderColor = '#FCA5A5';
        } else if (rem <= 300000) {
            badge.style.background = '#FEF3C7';
            badge.style.color = '#92400E';
            badge.style.borderColor = '#FCD34D';
        }
        if (rem <= 0) {
            submitExam(true);
        }
    }

    function updateGuardStatusBadge() {
        const b = document.getElementById('examGuardStatusBadge');
        if (!b) return;
        const cnt = (examState.violations || []).length;
        b.className = 'efg-pill ' + (cnt > 0 ? 'danger' : 'ok');
        b.innerHTML = cnt > 0
            ? `<i class="fa-solid fa-triangle-exclamation"></i> Rời MH: ${maxViolations > 0 ? `${cnt}/${maxViolations}` : cnt}`
            : `<i class="fa-solid fa-expand"></i> Toàn màn hình`;
    }

    async function submitExam(reason = false) {
        if (examState.isSubmitted) return;
        const isTimeout = reason === true || reason === 'timeout';
        const isMaxViolations = reason === 'max_violations';
        const isAuto = isTimeout || isMaxViolations;
        const total = examState.questions.length;
        const answeredCount = examState.questions.filter((_, i) => isAnsweredAt(i)).length;
        if (!isAuto) {
            const msg = answeredCount < total
                ? `Bạn mới trả lời ${answeredCount}/${total} câu. Bạn chắc chắn muốn nộp bài ngay?`
                : `Bạn đã trả lời đủ ${total}/${total} câu. Xác nhận nộp bài?`;
            const ok = (typeof ExamFullscreenGuard !== 'undefined' && typeof ExamFullscreenGuard.confirmSubmit === 'function')
                ? await ExamFullscreenGuard.confirmSubmit({ title: 'Xác nhận nộp bài kiểm tra', message: msg })
                : confirm(msg);
            if (!ok) return;
        }

        if (typeof ExamFullscreenGuard !== 'undefined') ExamFullscreenGuard.stop();

        if (timerId) {
            clearInterval(timerId);
            timerId = null;
        }
        examState.isSubmitted = true;

        let totalWeight = 0;
        let fullCorrectCount = 0;
        const tfWeights = [0, 0.1, 0.25, 0.5, 1.0];

        const answersSnapshot = examState.questions.map((q, idx) => {
            const qType = q.question_type || 'multiple_choice';
            const uAns = examState.answers[idx];
            let earned = 0;
            let isCorrect = false;

            if (qType === 'multiple_choice') {
                isCorrect = (uAns === q.correct_option);
                earned = isCorrect ? 1 : 0;
            } else if (qType === 'true_false') {
                const items = Array.isArray(q.options) ? q.options : [];
                const uMap = (uAns && typeof uAns === 'object') ? uAns : {};
                let matchCnt = 0;
                items.forEach((it, sIdx) => {
                    const exp = (typeof it === 'object' && it !== null && it.is_correct !== undefined)
                        ? (it.is_correct === true || it.is_correct === 'true')
                        : (Array.isArray(q.correct_option) ? (q.correct_option[sIdx] == 1 || q.correct_option[sIdx] === true) : false);
                    if ((uMap[sIdx] === true || uMap[sIdx] === false) && (uMap[sIdx] === true) === exp) {
                        matchCnt++;
                    }
                });
                isCorrect = items.length > 0 && matchCnt === items.length;
                earned = items.length === 4 ? (tfWeights[matchCnt] || 0) : (items.length ? matchCnt / items.length : 0);
            } else if (qType === 'short_answer') {
                const expected = (q.options && q.options[0] !== undefined && q.options[0] !== '')
                    ? q.options[0]
                    : (q.correct_option !== undefined && q.correct_option !== null ? String(q.correct_option) : '');
                isCorrect = uAns !== undefined && uAns !== null && String(uAns).trim() !== '' && isShortAnswerMatch(uAns, expected);
                earned = isCorrect ? 1 : 0;
            }

            totalWeight += earned;
            if (isCorrect) fullCorrectCount++;

            return {
                qId: q.id,
                qIndex: idx,
                qType,
                qText: q.question || q.question_text || '',
                options: Array.isArray(q.options) ? q.options : [],
                correctOption: q.correct_option,
                userChoice: uAns !== undefined ? uAns : null,
                isCorrect,
                scoreEarned: Number(earned.toFixed(2)),
                maxScore: 1,
                round: 1,
                explanation: q.explanation || '',
                tikz_code: q.tikz_code || '',
                svg_code: q.svg_code || '',
                fallback_image_url: q.fallback_image_url || ''
            };
        });

        const finalScore = total > 0 ? Number(((totalWeight / total) * 10).toFixed(1)) : 0;
        const durationSeconds = examState.startedAt ? Math.max(1, Math.round((Date.now() - examState.startedAt) / 1000)) : 0;
        const isLate = Boolean(asgn.due_at && Date.now() > new Date(asgn.due_at).getTime());

        try { localStorage.removeItem(storageKey); } catch (_) {}

        const violationLog = Array.isArray(examState.violations) ? examState.violations : [];
        const violationCount = violationLog.length;
        const autoReason = isTimeout ? 'timeout' : (isMaxViolations ? 'max_violations' : null);

        let savedPayload = {
            assignment_id: asgn.id,
            class_id: asgn.class_id,
            material_id: asgn.material_id || null,
            student_id: window.currentStudyUser?.id || null,
            student_name: window.currentStudyUser?.name || 'Học sinh',
            username: window.currentStudyUser?.username || '',
            status: isLate ? 'late' : 'submitted',
            score: finalScore,
            correct_count: fullCorrectCount,
            total_questions: total,
            total_attempts: answeredCount,
            duration_seconds: durationSeconds,
            attempt_number: (meta.priorCount || 0) + 1,
            answers_json: answersSnapshot,
            violation_count: violationCount,
            violation_log: violationLog,
            submitted_at: new Date().toISOString()
        };

        let dbSaved = false;
        let dbErrMsg = '';
        if (typeof supabaseClient !== 'undefined' && supabaseClient) {
            let { error } = await supabaseClient.from('assignment_submissions').insert(savedPayload);
            if (error && /column .* does not exist|schema cache/i.test(error.message || '')) {
                const fallbackPayload = {
                    ...savedPayload,
                    answers_json: (violationCount > 0 || autoReason)
                        ? [...answersSnapshot, { _meta: true, violation_count: violationCount, violation_log: violationLog, auto_submitted_reason: autoReason }]
                        : answersSnapshot
                };
                delete fallbackPayload.violation_count;
                delete fallbackPayload.violation_log;
                const retryRes = await supabaseClient.from('assignment_submissions').insert(fallbackPayload);
                error = retryRes.error;
            }
            if (!error) {
                dbSaved = true;
                meta.priorCount = (meta.priorCount || 0) + 1;
                meta.bestScore = meta.bestScore === null ? finalScore : Math.max(meta.bestScore, finalScore);
            } else {
                dbErrMsg = error.message;
            }
        }

        const canRetry = (!asgn.max_attempts || meta.priorCount < asgn.max_attempts) && !(asgn.due_at && Date.now() > new Date(asgn.due_at).getTime() && asgn.allow_late === false);
        const mins = Math.floor(durationSeconds / 60);
        const secs = durationSeconds % 60;
        const summaryHeading = isMaxViolations
            ? 'Đã tự động nộp bài do rời màn hình quá giới hạn cho phép!'
            : (isTimeout ? 'Hết giờ làm bài — Hệ thống đã tự động nộp!' : 'Đã nộp bài kiểm tra!');

        contentViewer.innerHTML = `
            <div class="quiz-container quiz-summary-card" style="max-width:860px;margin:0 auto;">
                <div class="quiz-score-badge">
                    <div class="quiz-score-number">${finalScore}</div>
                    <div class="quiz-score-max">/ 10 ĐIỂM</div>
                </div>
                <h2 style="font-size:1.4rem;font-weight:800;margin:8px 0 6px;">${summaryHeading}</h2>
                <p style="color:#64748B;font-size:0.9rem;margin:0 0 14px;">Đúng trọn vẹn <b>${fullCorrectCount}/${total}</b> câu · Thời gian làm: <b>${mins}p ${secs}s</b></p>
                <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:18px;">
                    <div style="display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:999px;font-size:0.82rem;font-weight:700;background:${dbSaved ? '#DCFCE7' : '#FEE2E2'};color:${dbSaved ? '#166534' : '#991B1B'};">
                        <i class="fa-solid ${dbSaved ? 'fa-circle-check' : 'fa-triangle-exclamation'}"></i>
                        ${dbSaved ? `Đã lưu bài nộp (${finalScore} điểm)` : `Chưa lưu được bài nộp: ${escExam(dbErrMsg)}`}
                    </div>
                    ${violationCount > 0 ? `<div class="efg-pill danger"><i class="fa-solid fa-triangle-exclamation"></i> Rời màn hình: ${violationCount} lần</div>` : ''}
                </div>
                <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-bottom:20px;">
                    <a href="student-classes.html" class="btn btn-secondary" style="padding:10px 20px;border-radius:10px;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;gap:7px;">
                        <i class="fa-solid fa-arrow-left"></i> Về bài tập lớp học
                    </a>
                    ${canRetry ? `<button type="button" id="btnExamRetry" class="btn btn-primary" style="padding:10px 22px;border-radius:10px;font-weight:700;"><i class="fa-solid fa-rotate-left"></i> Làm lại</button>` : ''}
                </div>
                <div id="examResultReviewWrap" style="text-align:left;border-top:1px solid #E2E8F0;padding-top:16px;"></div>
            </div>
        `;

        const retryBtn = document.getElementById('btnExamRetry');
        if (retryBtn) {
            retryBtn.onclick = () => initExamMode(material, parsedQuestions, meta);
        }

        const revWrap = document.getElementById('examResultReviewWrap');
        if (revWrap && typeof SubmissionReview !== 'undefined') {
            SubmissionReview.renderAttemptDetail(revWrap, {
                submissions: [savedPayload],
                assignment: asgn,
                isTeacher: false
            });
        }

        if (dbSaved) {
            checkAndShowNewAchievementsAfterSubmit(contentViewer.querySelector('.quiz-summary-card') || contentViewer);
        }
    }

    function renderExamQuestion() {
        const idx = examState.currentIndex;
        const total = examState.questions.length;
        const q = examState.questions[idx];
        const answeredCount = examState.questions.filter((_, i) => isAnsweredAt(i)).length;
        const qType = q.question_type || 'multiple_choice';

        const diagramHtml = (typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.renderQuestionWithDiagram === 'function')
            ? TikZRenderer.renderQuestionWithDiagram(
                q.question || '',
                (seg) => `<div class="quiz-question-text">${seg}</div>`,
                { tikzCode: q.tikz_code, svgCode: q.svg_code, fallbackUrl: q.fallback_image_url, showToggle: false }
            )
            : `<div class="quiz-question-text">${q.question || ''}</div>`;

        const navStrip = examState.questions.map((_, i) => {
            const cur = i === idx;
            const ans = isAnsweredAt(i);
            const bg = cur ? '#4F46E5' : (ans ? '#DCFCE7' : '#F8FAFC');
            const clr = cur ? '#FFF' : (ans ? '#166534' : '#475569');
            const bdr = cur ? '#4F46E5' : (ans ? '#86EFAC' : '#CBD5E1');
            return `<button type="button" data-ejump="${i}" style="min-width:34px;height:32px;border-radius:8px;border:1.5px solid ${bdr};background:${bg};color:${clr};font-weight:700;font-size:0.8rem;cursor:pointer;">${i + 1}</button>`;
        }).join('');

        let inputHtml = '';
        const curAns = examState.answers[idx];

        if (qType === 'multiple_choice') {
            const layoutCls = getQuizOptionsLayoutClass(q.options || []);
            inputHtml = `<div class="${layoutCls}" style="margin-top:14px;">
                ${(q.options || []).map((opt, oIdx) => {
                    const optText = (typeof opt === 'object' && opt !== null) ? (opt.text || '') : String(opt || '');
                    const letter = String.fromCharCode(65 + oIdx);
                    const cleanOpt = optText.replace(/^[A-D][\.\)]\s*/i, '');
                    const isSel = curAns === oIdx;
                    return `<button type="button" class="quiz-option-btn ${isSel ? 'selected' : ''}" data-emc="${oIdx}" style="${isSel ? 'border-color:#4F46E5;background:#EEF2FF;' : ''}">
                        <span class="option-letter" style="${isSel ? 'background:#4F46E5;color:#FFF;' : ''}">${letter}</span>
                        <span class="option-content">${cleanOpt}</span>
                    </button>`;
                }).join('')}
            </div>`;
        } else if (qType === 'true_false') {
            const uMap = (curAns && typeof curAns === 'object') ? curAns : {};
            inputHtml = `<div style="display:flex;flex-direction:column;gap:10px;margin-top:14px;">
                ${(q.options || []).map((st, sIdx) => {
                    const stText = (typeof st === 'object' && st !== null) ? (st.text || '') : String(st || '');
                    const picked = uMap[sIdx];
                    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px;border:1px solid #E2E8F0;border-radius:10px;background:#FFF;flex-wrap:wrap;">
                        <span style="flex:1;min-width:200px;">${stText}</span>
                        <div style="display:flex;gap:6px;">
                            <button type="button" data-etf="${sIdx}" data-val="true" style="padding:6px 14px;border-radius:8px;border:1.5px solid ${picked === true ? '#10B981' : '#CBD5E1'};background:${picked === true ? '#DCFCE7' : '#FFF'};color:${picked === true ? '#166534' : '#475569'};font-weight:700;cursor:pointer;">Đúng</button>
                            <button type="button" data-etf="${sIdx}" data-val="false" style="padding:6px 14px;border-radius:8px;border:1.5px solid ${picked === false ? '#EF4444' : '#CBD5E1'};background:${picked === false ? '#FEE2E2' : '#FFF'};color:${picked === false ? '#991B1B' : '#475569'};font-weight:700;cursor:pointer;">Sai</button>
                        </div>
                    </div>`;
                }).join('')}
            </div>`;
        } else if (qType === 'short_answer') {
            inputHtml = `<div style="margin-top:14px;">
                <label style="display:block;font-weight:700;font-size:0.86rem;margin-bottom:6px;">Nhập đáp số của bạn:</label>
                <input type="text" id="examShortInput" value="${escExam(curAns ?? '')}" placeholder="Ví dụ: 2,5 hoặc -3" style="width:100%;max-width:320px;padding:10px 14px;border:1.5px solid #CBD5E1;border-radius:10px;font-size:1rem;font-weight:700;">
            </div>`;
        }

        const timerHtml = examState.endTime
            ? `<span id="examTimerBadge" style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;border:1px solid #C7D2FE;background:#EEF2FF;color:#4338CA;font-weight:800;font-size:0.88rem;"><i class="fa-regular fa-clock"></i> ${fmtTimer(examState.endTime - Date.now())}</span>`
            : `<span style="font-size:0.8rem;color:#64748B;font-weight:600;">Không giới hạn thời gian</span>`;

        const guardHtml = requireFullscreen
            ? `<span id="examGuardStatusBadge" class="efg-pill ${(examState.violations || []).length > 0 ? 'danger' : 'ok'}"><i class="fa-solid ${(examState.violations || []).length > 0 ? 'fa-triangle-exclamation' : 'fa-expand'}"></i> ${(examState.violations || []).length > 0 ? `Rời MH: ${maxViolations > 0 ? `${examState.violations.length}/${maxViolations}` : examState.violations.length}` : 'Toàn màn hình'}</span>`
            : (typeof ExamFullscreenGuard !== 'undefined'
                ? `<button type="button" id="examFsToggleBtn" class="efg-fs-btn ${ExamFullscreenGuard.isFocusActive() ? 'active' : ''}"><i class="fa-solid ${ExamFullscreenGuard.isFocusActive() ? 'fa-compress' : 'fa-expand'}"></i> ${ExamFullscreenGuard.isFocusActive() ? 'Thu gọn' : 'Toàn màn hình'}</button>`
                : '');

        contentViewer.innerHTML = `
            <div class="quiz-container" style="max-width:880px;margin:0 auto;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:#FFF;border:1px solid #E2E8F0;border-radius:12px;padding:10px 14px;margin-bottom:12px;">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <span style="padding:4px 10px;border-radius:999px;background:#4F46E5;color:#FFF;font-size:0.74rem;font-weight:800;">KIỂM TRA</span>
                        ${timerHtml}
                        <span style="font-size:0.82rem;color:#475569;font-weight:700;">Đã làm: ${answeredCount}/${total}</span>
                        ${guardHtml}
                    </div>
                    <button type="button" id="btnSubmitExam" class="btn btn-primary" style="padding:8px 18px;border-radius:9px;font-weight:800;background:#10B981;border:none;color:#FFF;cursor:pointer;">
                        <i class="fa-solid fa-paper-plane"></i> Nộp bài
                    </button>
                </div>

                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">${navStrip}</div>

                <div class="quiz-card" style="background:#FFF;border:1px solid #E2E8F0;border-radius:14px;padding:18px 20px;">
                    <div style="font-weight:800;color:#4F46E5;font-size:0.9rem;margin-bottom:8px;">Câu ${idx + 1} / ${total}</div>
                    ${diagramHtml}
                    ${inputHtml}
                </div>

                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;gap:10px;">
                    <button type="button" id="btnExamPrev" class="btn btn-secondary" ${idx === 0 ? 'disabled' : ''} style="padding:9px 16px;border-radius:9px;font-weight:700;">
                        <i class="fa-solid fa-arrow-left"></i> Câu trước
                    </button>
                    ${idx < total - 1
                        ? `<button type="button" id="btnExamNext" class="btn btn-primary" style="padding:9px 18px;border-radius:9px;font-weight:700;">Câu tiếp <i class="fa-solid fa-arrow-right"></i></button>`
                        : `<button type="button" id="btnExamFinishBottom" class="btn btn-primary" style="padding:9px 20px;border-radius:9px;font-weight:800;background:#10B981;border:none;color:#FFF;"><i class="fa-solid fa-paper-plane"></i> Nộp bài</button>`
                    }
                </div>
            </div>
        `;

        contentViewer.querySelectorAll('[data-ejump]').forEach(b => {
            b.onclick = () => {
                examState.currentIndex = Number(b.dataset.ejump) || 0;
                saveDraft();
                renderExamQuestion();
            };
        });
        contentViewer.querySelectorAll('[data-emc]').forEach(b => {
            b.onclick = () => {
                examState.answers[idx] = Number(b.dataset.emc);
                saveDraft();
                renderExamQuestion();
            };
        });
        contentViewer.querySelectorAll('[data-etf]').forEach(b => {
            b.onclick = () => {
                const sIdx = Number(b.dataset.etf);
                const val = b.dataset.val === 'true';
                const prev = (examState.answers[idx] && typeof examState.answers[idx] === 'object') ? { ...examState.answers[idx] } : {};
                prev[sIdx] = val;
                examState.answers[idx] = prev;
                saveDraft();
                renderExamQuestion();
            };
        });
        const shortInp = document.getElementById('examShortInput');
        if (shortInp) {
            shortInp.oninput = () => {
                examState.answers[idx] = shortInp.value;
                saveDraft();
            };
        }
        const prevB = document.getElementById('btnExamPrev');
        if (prevB) prevB.onclick = () => { if (examState.currentIndex > 0) { examState.currentIndex--; saveDraft(); renderExamQuestion(); } };
        const nextB = document.getElementById('btnExamNext');
        if (nextB) nextB.onclick = () => { if (examState.currentIndex < total - 1) { examState.currentIndex++; saveDraft(); renderExamQuestion(); } };
        const subTop = document.getElementById('btnSubmitExam');
        if (subTop) subTop.onclick = () => submitExam(false);
        const subBot = document.getElementById('btnExamFinishBottom');
        if (subBot) subBot.onclick = () => submitExam(false);
        const examFsBtn = document.getElementById('examFsToggleBtn');
        if (examFsBtn && typeof ExamFullscreenGuard !== 'undefined') {
            examFsBtn.onclick = () => {
                ExamFullscreenGuard.toggleFocusFullscreen((isFs) => {
                    examFsBtn.classList.toggle('active', isFs);
                    examFsBtn.innerHTML = `<i class="fa-solid ${isFs ? 'fa-compress' : 'fa-expand'}"></i> ${isFs ? 'Thu gọn' : 'Toàn màn hình'}`;
                });
            };
        }

        if (typeof window.renderMathInElement === 'function') {
            try {
                renderMathInElement(contentViewer, {
                    delimiters: [
                        { left: '$$', right: '$$', display: true },
                        { left: '$', right: '$', display: false },
                        { left: '\\(', right: '\\)', display: false }
                    ],
                    throwOnError: false
                });
            } catch (_) {}
        }
        if (examState.endTime) updateTimerBadge();
    }

    if (examState.endTime && Date.now() >= examState.endTime) {
        submitExam('timeout');
        return;
    }

    if (requireFullscreen && typeof ExamFullscreenGuard !== 'undefined') {
        if (wasRestoredFromDraft) {
            examState.violations.push({
                type: 'page_reload',
                reason: 'Tải lại trang trong lúc làm bài',
                at: new Date().toISOString(),
                duration_seconds: 0
            });
            saveDraft();
            if (maxViolations > 0 && examState.violations.length >= maxViolations) {
                submitExam('max_violations');
                return;
            }
            if (examState.endTime) {
                timerId = setInterval(updateTimerBadge, 1000);
            }
            ExamFullscreenGuard.renderPreStartGate(contentViewer, {
                title: asgn.title || material.title,
                questionCount: parsedQuestions.length,
                timeLimitMinutes: timeLimitMin,
                maxViolations,
                isResume: true,
                existingViolationCount: examState.violations.length,
                initialViolations: examState.violations,
                backUrl: 'student-classes.html',
                onViolation: (_, list) => {
                    examState.violations = list;
                    saveDraft();
                    updateGuardStatusBadge();
                },
                onMaxViolations: (list) => {
                    examState.violations = list;
                    submitExam('max_violations');
                },
                onStart: () => {
                    renderExamQuestion();
                }
            });
        } else {
            ExamFullscreenGuard.renderPreStartGate(contentViewer, {
                title: asgn.title || material.title,
                questionCount: parsedQuestions.length,
                timeLimitMinutes: timeLimitMin,
                maxViolations,
                isResume: false,
                existingViolationCount: 0,
                initialViolations: [],
                backUrl: 'student-classes.html',
                onViolation: (_, list) => {
                    examState.violations = list;
                    saveDraft();
                    updateGuardStatusBadge();
                },
                onMaxViolations: (list) => {
                    examState.violations = list;
                    submitExam('max_violations');
                },
                onStart: () => {
                    const now = Date.now();
                    examState.startedAt = now;
                    examState.endTime = timeLimitMin > 0 ? (now + timeLimitMin * 60000) : null;
                    saveDraft();
                    if (examState.endTime) {
                        timerId = setInterval(updateTimerBadge, 1000);
                    }
                    renderExamQuestion();
                }
            });
        }
        return;
    }

    if (examState.endTime) {
        timerId = setInterval(updateTimerBadge, 1000);
    }
    renderExamQuestion();
}
