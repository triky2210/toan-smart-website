// Toán Smart Website - Homepage Interactions & Managed Courses Loader

const DEFAULT_COURSES = [
    {
        id: 1,
        badge: 'Lớp 11',
        title: 'Toán 11',
        description: 'Nền tảng vững chắc và chuyên sâu Đại số – Giải tích – Hình học không gian.',
        topics: ['Lượng giác & Dãy số', 'Giới hạn & Đạo hàm', 'Hình không gian'],
        theme: 'grade11',
        isBank: false,
        ctaText: 'Vào học ngay'
    },
    {
        id: 2,
        badge: 'Lớp 12',
        title: 'Toán 12',
        description: 'Hệ thống kiến thức toàn diện, luyện đề thi Tốt nghiệp THPT và ĐGNL.',
        topics: ['Khảo sát hàm số', 'Nguyên hàm & Tích phân', 'Hình học Oxyz & Xác suất'],
        theme: 'grade12',
        isBank: false,
        ctaText: 'Vào học ngay'
    }
];

const DEFAULT_BANK_COURSE = {
    id: 1200,
    badge: 'Ngân hàng câu hỏi',
    title: 'NHCH Toán 12',
    description: 'Kho câu hỏi và dạng toán phân loại theo chương, bài và mức độ.',
    topics: ['Khảo sát hàm số', 'Tọa độ Oxyz', 'Xác suất có điều kiện'],
    theme: 'bank',
    isBank: true,
    ctaText: 'Mở ngân hàng'
};

function inferCourseBadge(rawCourse) {
    const tag = String(rawCourse.tag || '').toLowerCase();
    if (tag === 'grade10') return 'Lớp 10';
    if (tag === 'grade11') return 'Lớp 11';
    if (tag === 'grade12' || tag === 'thpt') return 'Lớp 12';
    if (tag === 'dgnl') return 'ĐGNL';
    return rawCourse.tag_label || 'Khóa học';
}

function normalizeCourseForCard(rawCourse) {
    const id = Number(rawCourse.id);
    const isBank = rawCourse.course_type === 'question_bank' || id === 1200 || id === 1100;

    if (isBank) {
        return {
            id,
            badge: 'Ngân hàng câu hỏi',
            title: rawCourse.title || (id === 1200 ? 'NHCH Toán 12' : 'Ngân hàng câu hỏi'),
            description: rawCourse.description || DEFAULT_BANK_COURSE.description,
            topics: id === 1200 ? DEFAULT_BANK_COURSE.topics : [],
            theme: 'bank',
            isBank: true,
            ctaText: 'Mở ngân hàng'
        };
    }

    if (id === 1) {
        const base = DEFAULT_COURSES[0];
        const cleanDesc = rawCourse.description && !rawCourse.description.includes('GDPT 2018')
            ? rawCourse.description
            : base.description;
        return {
            ...base,
            title: rawCourse.title || base.title,
            description: cleanDesc
        };
    }

    if (id === 2) {
        const base = DEFAULT_COURSES[1];
        return {
            ...base,
            title: rawCourse.title || base.title,
            description: rawCourse.description || base.description
        };
    }

    const topics = [];
    if (rawCourse.duration) topics.push(rawCourse.duration);

    return {
        id,
        badge: inferCourseBadge(rawCourse),
        title: rawCourse.title || `Khóa học #${id}`,
        description: rawCourse.description || 'Hệ thống bài giảng và luyện tập chuyên sâu.',
        topics,
        theme: 'extra',
        isBank: false,
        ctaText: 'Vào học ngay'
    };
}

function renderCourseCards(gridEl, courses) {
    if (!gridEl) return;
    gridEl.innerHTML = courses.map(course => `
        <a href="course-detail.html?id=${course.id}" class="home-course-card home-course-card--${course.theme}">
            <span class="home-course-badge">${course.badge}</span>
            <h2 class="home-course-title">${course.title}</h2>
            <p class="home-course-desc">${course.description}</p>
            ${course.topics && course.topics.length > 0 ? `
                <ul class="home-course-topics">
                    ${course.topics.map(topic => `<li class="home-course-topic">${topic}</li>`).join('')}
                </ul>
            ` : '<div style="flex: 1;"></div>'}
            <span class="home-course-cta">
                ${course.ctaText} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
            </span>
        </a>
    `).join('');
}

async function loadManagedCourses() {
    if (typeof supabaseClient !== 'undefined' && supabaseClient !== null) {
        try {
            const result = await Promise.race([
                supabaseClient.from('courses').select('*').order('id'),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Courses query timeout')), 2500))
            ]);
            if (result && !result.error && Array.isArray(result.data) && result.data.length > 0) {
                return result.data;
            }
        } catch (err) {
            console.warn('Không tải được danh sách khóa học từ Supabase, dùng dữ liệu cục bộ:', err.message);
        }
    }

    try {
        const localCourses = JSON.parse(localStorage.getItem('db_courses') || 'null');
        if (Array.isArray(localCourses) && localCourses.length > 0) {
            return localCourses;
        }
    } catch (err) {
        console.warn('Lỗi đọc db_courses từ LocalStorage:', err);
    }

    return null;
}

document.addEventListener('DOMContentLoaded', async () => {
    const mainGrid = document.querySelector('#courses .home-courses-grid');
    renderCourseCards(mainGrid, DEFAULT_COURSES);

    const user = await initHeaderAuth();
    await renderAllManagedCourses(Boolean(user && user.isAdmin));

    async function renderAllManagedCourses(isAdmin) {
        const adminSection = document.getElementById('adminManagedSection');
        const adminGrid = document.getElementById('adminCoursesGrid');

        const rawCourses = await loadManagedCourses();
        const normalized = rawCourses ? rawCourses.map(normalizeCourseForCard) : [...DEFAULT_COURSES];

        const standardCourses = normalized.filter(c => !c.isBank);
        const bankCourses = normalized.filter(c => c.isBank);

        if (mainGrid && standardCourses.length > 0) {
            mainGrid.classList.toggle('home-courses-grid--multi', standardCourses.length >= 3);
            renderCourseCards(mainGrid, standardCourses);
        }

        if (adminSection && adminGrid) {
            if (isAdmin) {
                if (!bankCourses.some(c => c.id === 1200)) {
                    bankCourses.unshift(DEFAULT_BANK_COURSE);
                }
                adminGrid.classList.toggle('home-courses-grid--multi', bankCourses.length >= 3);
                renderCourseCards(adminGrid, bankCourses);
                adminSection.hidden = false;
            } else {
                adminSection.hidden = true;
            }
        }
    }

    function renderResumeLearning(user) {
        const resumeSection = document.getElementById('resumeLearningSection');
        const resumeCard = document.getElementById('resumeCard');
        if (!resumeSection || !resumeCard) return;

        if (!user) {
            resumeSection.style.display = 'none';
            return;
        }

        const lastStudyStr = localStorage.getItem('toansmart_last_study');
        if (lastStudyStr) {
            try {
                const study = JSON.parse(lastStudyStr);
                let typeBadge = '<i class="fa-solid fa-circle-play" aria-hidden="true"></i> Video bài giảng';
                if (study.materialType === 'quiz') {
                    typeBadge = '<i class="fa-solid fa-square-poll-horizontal" aria-hidden="true"></i> Đề thi trắc nghiệm';
                } else if (study.materialType === 'pdf') {
                    typeBadge = '<i class="fa-regular fa-file-pdf" aria-hidden="true"></i> Tài liệu ôn tập';
                }

                resumeCard.innerHTML = `
                    <div class="resume-info">
                        <span class="resume-tag"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i> Tiếp tục bài học gần nhất</span>
                        <h3 class="resume-title">${study.lessonTitle || 'Bài học đang học dở'}</h3>
                        <div class="resume-meta">
                            <span><i class="fa-solid fa-graduation-cap" aria-hidden="true"></i> ${study.courseTitle || 'Khóa học của em'}</span>
                            <span>${typeBadge} (${study.materialTitle || 'Học liệu'})</span>
                        </div>
                    </div>
                    <div class="resume-action">
                        <a href="study.html?id=${study.courseId}&lesson_id=${study.lessonId}&material_id=${study.materialId}" class="home-resume-cta">
                            <i class="fa-solid fa-play" aria-hidden="true"></i> Tiếp tục học
                        </a>
                    </div>
                `;
                resumeSection.style.display = 'block';
                return;
            } catch (err) {
                console.error('Lỗi đọc dữ liệu toansmart_last_study:', err);
            }
        }

        resumeCard.innerHTML = `
            <div class="resume-info">
                <span class="resume-tag"><i class="fa-solid fa-sparkles" aria-hidden="true"></i> Chào mừng ${user.name}!</span>
                <h3 class="resume-title">Bắt đầu bài học đầu tiên của em ngay hôm nay</h3>
                <div class="resume-meta">
                    <span><i class="fa-solid fa-graduation-cap" aria-hidden="true"></i> Toán 11</span>
                    <span><i class="fa-solid fa-circle-play" aria-hidden="true"></i> Bài 1.1: Giá trị lượng giác của góc lượng giác</span>
                </div>
            </div>
            <div class="resume-action">
                <a href="lesson.html?id=1&lesson_id=1101" class="home-resume-cta">
                    <i class="fa-solid fa-play" aria-hidden="true"></i> Bắt đầu học
                </a>
            </div>
        `;
        resumeSection.style.display = 'block';
    }

    async function initHeaderAuth() {
        const authContainer = document.getElementById('headerAuthContainer');
        const adminNav = document.getElementById('adminNavLinks');
        if (!authContainer) return null;

        const isOnline = (typeof supabaseClient !== 'undefined' && supabaseClient !== null);
        let user = null;

        if (isOnline) {
            try {
                const { data: { session } } = await supabaseClient.auth.getSession();
                if (session && session.user) {
                    const meta = session.user.user_metadata || {};
                    user = {
                        name: meta.display_name || meta.full_name || session.user.email.split('@')[0],
                        email: session.user.email,
                        avatarIcon: meta.avatar_icon || '',
                        avatarColor: meta.avatar_color || '',
                        isAdmin: session.user.email === 'admin@toansmart.edu.vn' || session.user.email === 'trungtamtoansmart@gmail.com'
                    };
                }
            } catch (err) {
                console.error('Lỗi Auth Supabase ở Header:', err);
            }
        }

        if (!user) {
            const demoAdmin = localStorage.getItem('demo_admin_user');
            const demoStudent = localStorage.getItem('demo_student_user');

            if (demoAdmin) {
                const data = JSON.parse(demoAdmin);
                user = { name: data.name, email: data.email, isAdmin: true };
            } else if (demoStudent) {
                const data = JSON.parse(demoStudent);
                user = { name: data.name, email: data.email, isAdmin: false };
            }
        }

        if (adminNav) {
            adminNav.hidden = !(user && user.isAdmin);
        }

        if (user) {
            renderResumeLearning(user);
            const avatarChar = user.name.charAt(0).toUpperCase();
            const avatarInner = user.avatarIcon ? `<i class="fa-solid ${user.avatarIcon}" aria-hidden="true"></i>` : avatarChar;
            const avatarStyle = user.avatarColor ? ` style="background:${user.avatarColor}"` : '';

            authContainer.innerHTML = `
                <div class="user-profile-menu">
                    <div class="profile-trigger" id="profileTrigger">
                        <div class="user-avatar"${avatarStyle}>${avatarInner}</div>
                        <span class="user-name-span" style="font-weight: 600;">${user.name}</span>
                        <i class="fa-solid fa-chevron-down" style="font-size: 0.7rem; margin-left: 4px;" aria-hidden="true"></i>
                    </div>
                    <div class="profile-dropdown-menu" id="profileDropdown">
                        <div class="profile-dropdown-header">
                            <span class="user-name">${user.name}</span>
                            <span class="user-email">${user.email}</span>
                        </div>
                        <ul class="profile-dropdown-list">
                            <li class="profile-dropdown-item"><a href="student-classes.html"><i class="fa-solid fa-book-open-reader" aria-hidden="true"></i> Bài tập lớp học</a></li>
                            ${user.isAdmin ? `
                                <li class="profile-dropdown-item"><a href="classroom.html"><i class="fa-solid fa-chalkboard-user" aria-hidden="true"></i> Quản lý lớp học</a></li>
                                <li class="profile-dropdown-item"><a href="admin.html"><i class="fa-solid fa-gauge" aria-hidden="true"></i> Trang Dashboard</a></li>
                            ` : ''}
                            <li class="profile-dropdown-item logout-btn"><button id="headerLogoutBtn" style="border: none; background: none; width: 100%; text-align: left; padding: 10px 12px; cursor: pointer;"><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Đăng xuất</button></li>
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
                    localStorage.removeItem('demo_admin_user');
                    localStorage.removeItem('demo_student_user');
                    if (isOnline) {
                        await supabaseClient.auth.signOut();
                    }
                    window.location.reload();
                });
            }
        } else {
            renderResumeLearning(null);
            authContainer.innerHTML = `
                <a href="login.html" class="home-login-btn" id="headerLoginBtn">
                    <i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i> Đăng nhập
                </a>
            `;

            const loginBtn = document.getElementById('headerLoginBtn');
            if (loginBtn) {
                loginBtn.addEventListener('click', () => {
                    sessionStorage.setItem('redirectAfterLogin', window.location.href);
                });
            }
        }

        return user;
    }
});
