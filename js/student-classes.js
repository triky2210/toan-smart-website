// Trang Góc học tập cá nhân & Bài tập lớp học dành cho Học sinh
(function () {
    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = (d) => d ? new Date(d).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : 'Vô thời hạn';

    const AVATAR_ICONS = [
        'fa-user-graduate',
        'fa-rocket',
        'fa-calculator',
        'fa-compass',
        'fa-star',
        'fa-book-open',
        'fa-lightbulb',
        'fa-brain'
    ];
    const AVATAR_COLORS = [
        '#4F46E5',
        '#0284C7',
        '#059669',
        '#D97706',
        '#DB2777',
        '#7C3AED'
    ];

    const FALLBACK_COURSES = [
        { id: 1, title: 'Toán 11', description: 'Nền tảng vững chắc và chuyên sâu Đại số – Giải tích – Hình học không gian.', tag_label: 'Lớp 11' },
        { id: 2, title: 'Toán 12', description: 'Hệ thống kiến thức toàn diện, luyện đề thi Tốt nghiệp THPT và ĐGNL.', tag_label: 'Lớp 12' },
        { id: 1200, title: 'NHCH Toán 12', description: 'Kho câu hỏi và dạng toán phân loại theo chương, bài và mức độ.', course_type: 'question_bank' }
    ];

    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
        $('dbNotice').textContent = 'Chưa kết nối Supabase (js/config.js).';
        $('dbNotice').style.display = 'block';
        return;
    }
    const db = supabaseClient;

    let currentUser = null;
    let currentFilter = 'all';
    let currentClassFilter = 'all';
    let myClassesCache = [];
    let itemsCache = [];
    let submissionsCache = [];
    let achievementResult = null;
    let selectedIcon = AVATAR_ICONS[0];
    let selectedColor = AVATAR_COLORS[0];

    function showNotice(elId, type, msg) {
        const el = $(elId);
        if (!el) return;
        const iconMap = { error: 'fa-circle-exclamation', success: 'fa-circle-check', info: 'fa-circle-info' };
        el.className = `inline-notice show ${type || 'info'}`;
        el.innerHTML = `<i class="fa-solid ${iconMap[type] || 'fa-circle-info'}" style="margin-top:2px;flex-shrink:0;" aria-hidden="true"></i><span></span>`;
        el.querySelector('span').textContent = msg;
    }

    function hideNotice(elId) {
        const el = $(elId);
        if (!el) return;
        el.className = 'inline-notice';
        el.innerHTML = '';
    }

    function getAllAllowedIcons() {
        const specialUnlocked = achievementResult && Array.isArray(achievementResult.unlockedAvatarIcons)
            ? achievementResult.unlockedAvatarIcons
            : [];
        const fromModule = (typeof StudentAchievements !== 'undefined' && Array.isArray(StudentAchievements.SPECIAL_AVATARS))
            ? StudentAchievements.SPECIAL_AVATARS.map(a => a.icon)
            : [];
        return { base: AVATAR_ICONS, specialUnlocked, allSpecial: fromModule };
    }

    function getProfileMeta(user) {
        const meta = (user && user.user_metadata) || {};
        const fallbackName = user && user.email ? user.email.split('@')[0] : 'Học sinh';
        const { base, allSpecial } = getAllAllowedIcons();
        const isKnownIcon = base.includes(meta.avatar_icon) || allSpecial.includes(meta.avatar_icon);
        return {
            displayName: meta.display_name || meta.full_name || fallbackName,
            avatarIcon: isKnownIcon ? meta.avatar_icon : AVATAR_ICONS[0],
            avatarColor: AVATAR_COLORS.includes(meta.avatar_color) ? meta.avatar_color : AVATAR_COLORS[0],
            studyGoal: String(meta.study_goal || '').trim()
        };
    }

    function getGreetingByHour() {
        const h = new Date().getHours();
        if (h >= 5 && h < 12) return 'Chào buổi sáng';
        if (h >= 12 && h < 18) return 'Chào buổi chiều';
        return 'Chào buổi tối';
    }

    function toLocalDateKey(d) {
        const dt = new Date(d);
        if (isNaN(dt.getTime())) return '';
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        const day = String(dt.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function computeStudyStreak(subs) {
        const daySet = new Set((subs || []).map(s => toLocalDateKey(s.submitted_at)).filter(Boolean));
        if (!daySet.size) return { days: 0, activeToday: false };

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayKey = toLocalDateKey(today);
        const activeToday = daySet.has(todayKey);

        const cursor = new Date(today);
        if (!activeToday) {
            cursor.setDate(cursor.getDate() - 1);
            if (!daySet.has(toLocalDateKey(cursor))) {
                return { days: 0, activeToday: false };
            }
        }

        let count = 0;
        while (daySet.has(toLocalDateKey(cursor))) {
            count += 1;
            cursor.setDate(cursor.getDate() - 1);
        }
        return { days: count, activeToday };
    }

    function renderAchievementShelf(res) {
        const mount = $('achievementShelfMount');
        if (!mount || !res) return;
        window.studentAchievementContext = res;

        const lv = res.level;
        const xpSub = res.nextLevel
            ? `${res.xp}/${res.nextLevel.minXp} XP`
            : `${res.xp} XP · Max`;

        const earnedChips = res.earnedBadges.slice(0, 3).map(b => `
            <span class="badge-chip tier-${b.highestTier.key}" title="${esc(b.name)} (${esc(b.highestTier.label)}): ${esc(b.desc)}">
                <i class="fa-solid ${esc(b.icon)}" aria-hidden="true"></i>
                ${esc(b.name)}
            </span>
        `).join('');

        mount.innerHTML = `
            <div class="ach-level-group">
                <span class="lvl-pill" style="background:${esc(lv.bg)};color:${esc(lv.color)}">
                    <i class="fa-solid fa-shield-halved" aria-hidden="true"></i> Lv.${lv.level} · ${esc(lv.title)}
                </span>
                <div class="lvl-xp-wrap">
                    <div class="lvl-xp-text">${esc(xpSub)}</div>
                    <div class="lvl-xp-track"><div class="lvl-xp-fill" style="width:${res.levelProgressPct}%"></div></div>
                </div>
            </div>
            <div class="ach-badges-row">
                ${earnedChips}
            </div>
            <button type="button" class="btn-hero-ach" id="btnOpenAchievementsModal">
                <i class="fa-solid fa-medal" style="color:#D97706" aria-hidden="true"></i> Huy hiệu (${res.earnedTierCount}/${res.totalTierCount})
            </button>
        `;
        const openBtn = $('btnOpenAchievementsModal');
        if (openBtn) openBtn.onclick = openAchievementsModal;
    }

    function openAchievementsModal() {
        const modal = $('mAchievements');
        const body = $('achModalBody');
        if (!modal || !body || !achievementResult) return;

        const res = achievementResult;
        const lv = res.level;
        const specialCount = res.unlockedAvatarIcons.length;
        const totalSpecial = (typeof StudentAchievements !== 'undefined') ? StudentAchievements.SPECIAL_AVATARS.length : 4;

        const heroHtml = `
            <div class="ach-modal-hero">
                <div>
                    <span class="lvl-pill" style="background:${esc(lv.bg)};color:${esc(lv.color)}">
                        <i class="fa-solid fa-shield-halved"></i> Cấp ${lv.level} · ${esc(lv.title)}
                    </span>
                    <div style="font-size:0.84rem;color:#475569;margin-top:6px;">
                        Tổng điểm tích lũy: <b style="color:#0F172A">${res.xp} XP</b>
                        (${res.activityXp} XP học tập + ${res.badgeXp} XP huy hiệu)
                    </div>
                    <div style="font-size:0.78rem;color:#64748B;margin-top:2px;">
                        ${res.nextLevel ? `Còn <b>${res.xpToNext} XP</b> để lên <b>Lv.${res.nextLevel.level} (${esc(res.nextLevel.title)})</b>` : 'Em đã đạt cấp bậc cao nhất!'}
                    </div>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:1.25rem;font-weight:800;color:#4F46E5;">${res.earnedTierCount}/${res.totalTierCount}</div>
                    <div style="font-size:0.75rem;color:#64748B;font-weight:600;">Mốc huy hiệu đã mở</div>
                    <div style="font-size:0.74rem;color:#059669;font-weight:700;margin-top:2px;">Avatar đặc biệt: ${specialCount}/${totalSpecial}</div>
                </div>
            </div>
        `;

        const cardsHtml = res.badges.map(b => {
            const topTier = b.highestTier;
            const iconBoxStyle = topTier
                ? `background:${topTier.bg};color:${topTier.color};border-color:${topTier.border};`
                : '';
            const tierDots = b.targets.map((tgt, idx) => {
                const tKey = idx === 0 ? 'bronze' : (idx === 1 ? 'silver' : 'gold');
                const tLabel = idx === 0 ? 'Đồng' : (idx === 1 ? 'Bạc' : 'Vàng');
                const earned = b.currentValue >= tgt;
                return `<span class="tier-dot ${earned ? 'earned-' + tKey : ''}">${tLabel}: ${tgt}</span>`;
            }).join('');
            const nextTxt = b.nextTier
                ? `Tiến độ: <b>${b.currentValue}/${b.nextTier.target} ${b.unit}</b> (còn ${b.remaining} để lên ${b.nextTier.label})`
                : `Đã hoàn thành mức Vàng (${b.currentValue} ${b.unit})!`;

            return `
                <div class="badge-card ${topTier ? '' : 'locked'}">
                    <div class="badge-icon-box" style="${iconBoxStyle}">
                        <i class="fa-solid ${esc(b.icon)}" aria-hidden="true"></i>
                    </div>
                    <div style="flex:1;min-width:0;">
                        <div class="badge-card-title">
                            <span>${esc(b.name)}</span>
                            ${topTier ? `<span class="badge-chip tier-${topTier.key}" style="padding:2px 8px;font-size:0.7rem;">${esc(topTier.label)}</span>` : ''}
                        </div>
                        <div class="badge-card-desc">${esc(b.desc)}</div>
                        <div class="tier-dots">${tierDots}</div>
                        <div style="font-size:0.74rem;color:#475569;margin-bottom:4px;">${nextTxt}</div>
                        <div class="progress-track" style="height:6px;margin-top:0;"><div class="progress-fill" style="width:${b.progressPct}%;background:${topTier ? topTier.color : '#94A3B8'}"></div></div>
                    </div>
                </div>
            `;
        }).join('');

        const guideHtml = `
            <details class="xp-guide-box">
                <summary><i class="fa-solid fa-circle-info"></i> Cách tính điểm XP &amp; Mở khóa Avatar đặc biệt</summary>
                <ul style="margin:8px 0 0;padding-left:18px;line-height:1.6;">
                    <li>Hoàn thành mỗi bài giao khác nhau: <b>+30 XP</b> (mỗi bài chỉ tính 1 lần, tránh cày lặp).</li>
                    <li>Thưởng điểm cao nhất của bài: ≥ 7.0 (<b>+10</b>), ≥ 8.0 (<b>+20</b>), ≥ 9.0 (<b>+35</b>), đạt 10/10 (<b>+50 XP</b>).</li>
                    <li>Nộp trước hạn (<b>+15 XP</b>), làm lại tăng ≥ 1.5 điểm (<b>+25 XP</b>), Kiểm tra không rời màn hình (<b>+20 XP</b>).</li>
                    <li>Chuỗi ngày dài nhất: <b>+10 XP/ngày</b> (tối đa +150 XP) và mở huy hiệu Đồng/Bạc/Vàng: <b>+25 / +50 / +100 XP</b>.</li>
                    <li>Lên <b>Lv.2, Lv.3, Lv.4, Lv.5</b> mở khóa lần lượt Avatar <i>Ngọn lửa, Cúp vô địch, Vương miện, Kim cương</i> trong Hồ sơ của em.</li>
                </ul>
            </details>
        `;

        body.innerHTML = heroHtml + `<div class="badge-grid">${cardsHtml}</div>` + guideHtml;
        modal.classList.add('open');
    }

    function renderWelcomeBanner() {
        const total = itemsCache.length;
        const done = itemsCache.filter(x => x.hasSubmitted).length;
        const todo = total - done;
        const pct = total ? Math.round((done / total) * 100) : 0;
        const scored = itemsCache.filter(x => x.bestScore !== null);
        const avgNum = scored.length ? Number((scored.reduce((s, x) => s + x.bestScore, 0) / scored.length).toFixed(1)) : null;
        const now = Date.now();
        const urgentCount = itemsCache.filter(x => !x.hasSubmitted && x.a.due_at && new Date(x.a.due_at).getTime() > now && (new Date(x.a.due_at).getTime() - now) <= 48 * 3600 * 1000).length;

        if (typeof StudentAchievements !== 'undefined') {
            achievementResult = StudentAchievements.evaluate({
                assignments: itemsCache.map(x => x.a),
                submissions: submissionsCache
            });
        } else {
            const st = computeStudyStreak(submissionsCache);
            achievementResult = {
                xp: 0, activityXp: 0, badgeXp: 0,
                level: { level: 1, title: 'Tân binh Toán học', color: '#475569', bg: '#F1F5F9' },
                nextLevel: null, levelProgressPct: 0, xpToNext: 0,
                badges: [], earnedBadges: [], earnedTierCount: 0, totalTierCount: 21,
                unlockedAvatarIcons: [], currentStreak: st.days, bestStreak: st.days, activeToday: st.activeToday,
                unlockedKeys: []
            };
        }

        const prof = getProfileMeta(currentUser);
        $('studentBadge').textContent = prof.displayName;
        $('topAvatarMini').style.background = prof.avatarColor;
        $('topAvatarMini').innerHTML = `<i class="fa-solid ${esc(prof.avatarIcon)}" aria-hidden="true"></i>`;

        const heroBtn = $('heroAvatarBtn');
        heroBtn.style.background = prof.avatarColor;
        heroBtn.innerHTML = `<i class="fa-solid ${esc(prof.avatarIcon)}" aria-hidden="true"></i><span class="hero-avatar-edit-dot"><i class="fa-solid fa-pen"></i></span>`;

        $('heroGreeting').textContent = `${getGreetingByHour()}, ${prof.displayName}!`;

        const clsPill = $('heroClassPill');
        if (clsPill) {
            if (myClassesCache.length) {
                clsPill.textContent = myClassesCache.map(c => c.name).join(' · ');
                clsPill.style.display = 'inline-flex';
            } else {
                clsPill.style.display = 'none';
            }
        }

        $('heroGoalWrap').innerHTML = prof.studyGoal
            ? `<span class="hero-goal-tag"><i class="fa-solid fa-bullseye" aria-hidden="true"></i> ${esc(prof.studyGoal)}</span>`
            : '';

        let alertText = '';
        if (urgentCount > 0) alertText = `${urgentCount} bài sắp hết hạn`;
        else if (total > 0 && done === total) alertText = 'Đã hoàn thành hết bài!';
        $('heroAlertWrap').innerHTML = alertText
            ? `<span class="hero-alert-tag"><i class="fa-solid ${urgentCount > 0 ? 'fa-clock' : 'fa-circle-check'}" aria-hidden="true"></i> ${esc(alertText)}</span>`
            : '';

        const streak = { days: achievementResult.currentStreak, activeToday: achievementResult.activeToday };

        $('statProgressText').textContent = `${done}/${total}`;
        $('statProgressPct').textContent = `${pct}%`;
        $('statProgressFill').style.width = `${pct}%`;
        $('statStreakVal').textContent = `${streak.days} ngày`;
        $('statTodoVal').textContent = todo;
        $('statAvgVal').textContent = avgNum !== null ? `${avgNum}` : '—';

        renderAchievementShelf(achievementResult);

        const celMount = $('achievementCelebrateMount');
        if (celMount && typeof StudentAchievements !== 'undefined') {
            const newly = StudentAchievements.detectNewlyUnlocked(currentUser.id, achievementResult, currentUser.user_metadata);
            if (newly.length) {
                StudentAchievements.renderCelebrationBanner(celMount, newly, () => {
                    StudentAchievements.markSeen(currentUser.id, achievementResult, db);
                });
            } else {
                celMount.innerHTML = '';
            }
        }
    }

    function renderResumeStudy() {
        const card = $('resumeStudyCard');
        if (!card) return;
        try {
            const raw = localStorage.getItem('toansmart_last_study');
            if (!raw) {
                card.style.display = 'none';
                return;
            }
            const study = JSON.parse(raw);
            if (!study || !study.courseId || !study.materialId) {
                card.style.display = 'none';
                return;
            }
            const url = `study.html?id=${encodeURIComponent(study.courseId)}&lesson_id=${encodeURIComponent(study.lessonId || '')}&material_id=${encodeURIComponent(study.materialId)}`;
            card.innerHTML = `
                <div>
                    <span class="resume-meta-lbl"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i> Tiếp tục học gần nhất</span>
                    <div class="resume-title">${esc(study.materialTitle || study.lessonTitle || 'Bài học đang học dở')}</div>
                    <div class="resume-sub">${esc(study.courseTitle || 'Khóa học Toán Smart')}${study.lessonTitle ? ' · ' + esc(study.lessonTitle) : ''}</div>
                </div>
                <a class="btn primary" href="${url}">
                    <i class="fa-solid fa-play" aria-hidden="true"></i> Tiếp tục học
                </a>
            `;
            card.style.display = 'flex';
        } catch (_) {
            card.style.display = 'none';
        }
    }

    $('btnGoLogin').onclick = () => {
        sessionStorage.setItem('redirectAfterLogin', window.location.href);
    };

    $('btnLogout').onclick = async () => {
        await db.auth.signOut();
        localStorage.removeItem('demo_admin_user');
        localStorage.removeItem('demo_student_user');
        window.location.reload();
    };

    document.querySelectorAll('.filter-pill').forEach(btn => {
        btn.onclick = () => {
            currentFilter = btn.dataset.filter;
            document.querySelectorAll('.filter-pill').forEach(b => b.classList.toggle('active', b === btn));
            renderAssignments();
        };
    });

    async function init() {
        const { data: { session } } = await db.auth.getSession();
        if (!session || !session.user) {
            $('loginGate').style.display = 'block';
            return;
        }
        currentUser = session.user;
        $('btnOpenProfileTop').style.display = '';
        $('btnLogout').style.display = '';
        $('mainView').style.display = '';

        renderResumeStudy();
        loadCoursesGrid();
        await loadStudentData();
    }

    function renderClassChips() {
        const box = $('myClassChips');
        if (!box) return;
        if (myClassesCache.length < 2) {
            box.innerHTML = '';
            return;
        }
        const allChip = `<button type="button" class="cls-filter-chip ${currentClassFilter === 'all' ? 'active' : ''}" data-cls="all">Tất cả lớp</button>`;
        const chips = myClassesCache.map(c =>
            `<button type="button" class="cls-filter-chip ${String(currentClassFilter) === String(c.id) ? 'active' : ''}" data-cls="${c.id}">${esc(c.name)}</button>`
        ).join('');
        box.innerHTML = allChip + chips;
        box.querySelectorAll('[data-cls]').forEach(btn => {
            btn.onclick = () => {
                currentClassFilter = btn.dataset.cls;
                renderClassChips();
                renderAssignments();
            };
        });
    }

    async function loadStudentData() {
        const { data: memberships, error: mErr } = await db.from('class_members')
            .select('class_id')
            .eq('status', 'active')
            .or(`student_id.eq.${currentUser.id},student_email.eq.${currentUser.email}`);

        if (mErr) {
            $('dbNotice').textContent = 'Lỗi tải lớp học: ' + mErr.message;
            $('dbNotice').style.display = 'block';
            return;
        }

        const classIds = [...new Set((memberships || []).map(m => m.class_id).filter(Boolean))];
        if (!classIds.length) {
            myClassesCache = [];
            itemsCache = [];
            submissionsCache = [];
            renderClassChips();
            renderWelcomeBanner();
            renderAssignments();
            return;
        }

        const [clsRes, asgnRes, subRes] = await Promise.all([
            db.from('classes').select('id, name, grade').in('id', classIds).eq('is_archived', false),
            db.from('class_assignments').select('*').in('class_id', classIds).order('assigned_at', { ascending: false }),
            db.from('assignment_submissions').select('*').in('class_id', classIds).eq('student_id', currentUser.id)
        ]);

        if (subRes.error && /relation .* does not exist|schema cache/i.test(subRes.error.message)) {
            $('dbNotice').innerHTML = 'Chưa tạo bảng <code>assignment_submissions</code> trên Supabase. Hãy chạy file <code>sql/08_assignment_submissions.sql</code> trong Supabase SQL Editor để lưu điểm làm bài.';
            $('dbNotice').style.display = 'block';
        }

        myClassesCache = clsRes.data || [];
        if (currentClassFilter !== 'all' && !myClassesCache.some(c => String(c.id) === String(currentClassFilter))) {
            currentClassFilter = 'all';
        }
        renderClassChips();

        const classesMap = Object.fromEntries(myClassesCache.map(c => [c.id, c]));
        const assignments = asgnRes.data || [];
        submissionsCache = (subRes.data || []).sort((a, b) => new Date(b.submitted_at || 0).getTime() - new Date(a.submitted_at || 0).getTime());

        // Tra cứu courseId & lessonId cho từng material_id để mở đúng link study.html
        const matIds = [...new Set(assignments.map(a => a.material_id).filter(Boolean))];
        const routeMap = {};
        if (matIds.length) {
            const { data: mats } = await db.from('materials').select('id, lesson_id').in('id', matIds);
            const lessonIds = [...new Set((mats || []).map(m => m.lesson_id).filter(Boolean))];
            let lessonsMap = {};
            let chaptersMap = {};
            if (lessonIds.length) {
                const { data: lessons } = await db.from('lessons').select('id, chapter_id').in('id', lessonIds);
                lessonsMap = Object.fromEntries((lessons || []).map(l => [l.id, l.chapter_id]));
                const chIds = [...new Set((lessons || []).map(l => l.chapter_id).filter(Boolean))];
                if (chIds.length) {
                    const { data: chapters } = await db.from('chapters').select('id, course_id').in('id', chIds);
                    chaptersMap = Object.fromEntries((chapters || []).map(ch => [ch.id, ch.course_id]));
                }
            }
            (mats || []).forEach(m => {
                const chId = lessonsMap[m.lesson_id];
                const courseId = chId ? chaptersMap[chId] : null;
                routeMap[m.id] = { courseId: courseId || 1, lessonId: m.lesson_id };
            });
        }

        const now = Date.now();
        itemsCache = assignments.map(a => {
            const subs = submissionsCache.filter(s => s.assignment_id === a.id);
            const bestScore = subs.length ? Math.max(...subs.map(s => Number(s.score) || 0)) : null;
            const isOverdue = Boolean(a.due_at && new Date(a.due_at).getTime() < now);
            const hasSubmitted = subs.length > 0;
            const status = hasSubmitted ? 'done' : (isOverdue ? 'overdue' : 'todo');
            const route = routeMap[a.material_id] || { courseId: 1, lessonId: '' };
            return { a, cls: classesMap[a.class_id], subs, bestScore, isOverdue, hasSubmitted, status, route };
        });

        renderWelcomeBanner();
        renderAssignments();
    }

    function formatDueCountdown(a, notOpenYet, isOverdue, hasSubmitted) {
        const now = Date.now();
        if (notOpenYet && a.available_from) {
            const diffMin = Math.max(1, Math.round((new Date(a.available_from).getTime() - now) / 60000));
            if (diffMin < 60) return { text: `Mở sau ${diffMin} phút`, tone: 'warn' };
            const diffH = Math.round(diffMin / 60);
            if (diffH < 24) return { text: `Mở sau ${diffH} giờ`, tone: 'warn' };
            return { text: `Mở: ${fmt(a.available_from)}`, tone: '' };
        }
        if (!a.due_at) return { text: '', tone: '' };
        const diffMs = new Date(a.due_at).getTime() - now;
        if (hasSubmitted) return { text: `Hạn: ${fmt(a.due_at)}`, tone: 'ok' };
        if (isOverdue) {
            const pastH = Math.max(1, Math.round(Math.abs(diffMs) / 3600000));
            return { text: pastH < 24 ? `Quá hạn ${pastH} giờ` : `Quá hạn ${Math.round(pastH / 24)} ngày`, tone: 'danger' };
        }
        const remHours = diffMs / 3600000;
        if (remHours < 1) return { text: `Sắp hết hạn · còn ${Math.max(1, Math.round(diffMs / 60000))} phút`, tone: 'danger' };
        if (remHours < 24) return { text: `Hạn hôm nay · còn ${Math.round(remHours)} giờ`, tone: 'warn' };
        const remDays = Math.ceil(remHours / 24);
        if (remDays <= 3) return { text: `Còn ${remDays} ngày (${fmt(a.due_at)})`, tone: 'warn' };
        return { text: `Hạn: ${fmt(a.due_at)}`, tone: '' };
    }

    function getUrgencyBucket(item) {
        const now = Date.now();
        const notOpenYet = Boolean(item.a.available_from && now < new Date(item.a.available_from).getTime());
        if (!item.hasSubmitted && !item.isOverdue && !notOpenYet) {
            return item.a.due_at ? 1 : 2;
        }
        if (!item.hasSubmitted && notOpenYet) return 3;
        if (!item.hasSubmitted && item.isOverdue) return 4;
        return 5;
    }

    function sortAssignmentsByUrgency(list) {
        return [...list].sort((x, y) => {
            const bx = getUrgencyBucket(x);
            const by = getUrgencyBucket(y);
            if (bx !== by) return bx - by;
            if (bx === 1) {
                return new Date(x.a.due_at).getTime() - new Date(y.a.due_at).getTime();
            }
            return new Date(y.a.assigned_at || 0).getTime() - new Date(x.a.assigned_at || 0).getTime();
        });
    }

    function renderAssignments() {
        const byClass = itemsCache.filter(x => currentClassFilter === 'all' || String(x.a.class_id) === String(currentClassFilter));
        $('cntAll').textContent = `(${byClass.length})`;
        $('cntTodo').textContent = `(${byClass.filter(x => x.status === 'todo').length})`;
        $('cntDone').textContent = `(${byClass.filter(x => x.status === 'done').length})`;
        $('cntOverdue').textContent = `(${byClass.filter(x => x.status === 'overdue').length})`;

        const filtered = byClass.filter(x => currentFilter === 'all' || x.status === currentFilter);
        const list = (currentFilter === 'all' || currentFilter === 'todo')
            ? sortAssignmentsByUrgency(filtered)
            : filtered;

        if (!list.length) {
            $('assignmentList').innerHTML = '<div class="empty">Chưa có bài tập nào trong mục này.</div>';
            return;
        }

        $('assignmentList').innerHTML = list.map(x => {
            const { a, cls, subs, bestScore, isOverdue, hasSubmitted, route } = x;
            const nowTs = Date.now();
            const notOpenYet = Boolean(a.available_from && nowTs < new Date(a.available_from).getTime());
            const lateLocked = Boolean(isOverdue && a.allow_late === false);
            const maxAtt = Number(a.max_attempts) || 0;
            const reachedLimit = maxAtt > 0 && subs.length >= maxAtt;
            const canStart = !notOpenYet && !lateLocked && !reachedLimit;

            const isExam = a.mode === 'exam';
            const modePill = isExam
                ? `<span class="pill indigo">Kiểm tra${a.time_limit_minutes > 0 ? ' · ' + a.time_limit_minutes + 'p' : ''}</span>`
                : `<span class="pill slate">Luyện tập</span>`;
            const reqFs = (a.require_fullscreen === true) || (isExam && a.require_fullscreen !== false);
            const fsPill = reqFs
                ? `<span class="pill green"><i class="fa-solid fa-expand"></i> Toàn màn hình</span>`
                : '';

            const badge = notOpenYet
                ? '<span class="pill amber">Chưa mở</span>'
                : (hasSubmitted
                    ? (isOverdue && subs.every(s => new Date(s.submitted_at) > new Date(a.due_at))
                        ? '<span class="pill amber">Nộp muộn</span>'
                        : '<span class="pill green">Đã nộp</span>')
                    : (lateLocked
                        ? '<span class="pill red">Đã đóng hạn</span>'
                        : (isOverdue ? '<span class="pill red">Quá hạn</span>' : '<span class="pill amber">Cần làm</span>')));

            const dueInfo = formatDueCountdown(a, notOpenYet, isOverdue, hasSubmitted);
            let cardStateCls = 'state-todo';
            if (hasSubmitted) cardStateCls = 'state-done';
            else if (isOverdue) cardStateCls = 'state-overdue';
            else if (notOpenYet) cardStateCls = 'state-upcoming';
            else if (dueInfo.tone === 'warn' || dueInfo.tone === 'danger') cardStateCls = 'state-urgent';

            const isCustomQs = (Array.isArray(a.custom_questions) && a.custom_questions.length > 0) || !a.material_id;
            const studyUrl = isCustomQs
                ? `study.html?assignment_id=${a.id}`
                : `study.html?id=${route.courseId}&lesson_id=${route.lessonId}&material_id=${a.material_id}&assignment_id=${a.id}`;
            const btnLabel = notOpenYet ? 'Chưa mở' : (lateLocked ? 'Đã đóng hạn' : (reachedLimit ? 'Hết lượt' : (hasSubmitted ? 'Làm lại' : 'Làm bài')));

            const showClassPill = myClassesCache.length >= 2;
            const metaParts = [];
            if (dueInfo.text) metaParts.push(`<span class="due-tag ${dueInfo.tone}"><i class="fa-regular fa-clock"></i> ${esc(dueInfo.text)}</span>`);
            if (subs.length > 0 || maxAtt > 0) metaParts.push(`<span><i class="fa-solid fa-rotate"></i> ${subs.length}${maxAtt > 0 ? '/' + maxAtt : ''} lượt</span>`);

            return `<div class="asgn-card ${cardStateCls}">
                <div style="flex:1;min-width:230px;">
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                        ${showClassPill ? `<span class="pill slate">${esc(cls?.name || 'Lớp')}</span>` : ''}
                        ${modePill}
                        ${fsPill}
                        ${badge}
                    </div>
                    <div class="asgn-title">${esc(a.title)}</div>
                    ${metaParts.length ? `<div class="asgn-meta">${metaParts.join('')}</div>` : ''}
                </div>
                <div class="asgn-right">
                    ${bestScore !== null ? `<div class="score-box"><div class="score-val">${bestScore}</div><div class="score-lbl">Điểm</div></div>` : ''}
                    ${subs.length > 0 ? `<button type="button" class="btn" data-history="${a.id}"><i class="fa-solid fa-eye"></i> Xem lại (${subs.length})</button>` : ''}
                    <a class="btn primary ${!canStart ? 'disabled' : ''}" href="${!canStart ? 'javascript:void(0)' : studyUrl}">
                        <i class="fa-solid ${canStart ? 'fa-play' : 'fa-lock'}"></i> ${btnLabel}
                    </a>
                </div>
            </div>`;
        }).join('');

        $('assignmentList').querySelectorAll('[data-history]').forEach(btn => {
            btn.onclick = () => {
                const item = itemsCache.find(x => String(x.a.id) === String(btn.dataset.history));
                if (item) openStudentHistoryModal(item);
            };
        });
    }

    async function loadCoursesGrid() {
        const grid = $('studentCoursesGrid');
        if (!grid) return;
        let courses = [];
        try {
            const { data, error } = await db.from('courses').select('id, title, description, tag, tag_label, course_type').order('id', { ascending: true });
            if (!error && Array.isArray(data) && data.length > 0) {
                courses = data;
            }
        } catch (_) {}
        if (!courses.length) courses = FALLBACK_COURSES;

        grid.innerHTML = courses.map(c => {
            const isBank = c.course_type === 'question_bank' || Number(c.id) === 1200 || Number(c.id) === 1100;
            const badgeText = isBank ? 'Ngân hàng câu hỏi' : (c.tag_label || (Number(c.id) === 1 ? 'Lớp 11' : (Number(c.id) === 2 ? 'Lớp 12' : 'Khóa học')));
            const iconBg = isBank ? '#FEF3C7' : '#EEF2FF';
            const iconClr = isBank ? '#D97706' : '#4F46E5';
            const iconCls = isBank ? 'fa-database' : 'fa-book';
            return `
                <a class="course-card" href="course-detail.html?id=${encodeURIComponent(c.id)}">
                    <span class="course-icon-box" style="background:${iconBg};color:${iconClr};"><i class="fa-solid ${iconCls}" aria-hidden="true"></i></span>
                    <div style="min-width:0;">
                        <span class="pill ${isBank ? 'amber' : 'indigo'}" style="padding:2px 8px;font-size:0.7rem;">${esc(badgeText)}</span>
                        <h3 class="course-card-title">${esc(c.title || 'Khóa học Toán')}</h3>
                    </div>
                    <i class="fa-solid fa-chevron-right course-card-arrow" aria-hidden="true"></i>
                </a>
            `;
        }).join('');
    }

    // ---------- Modal Hồ sơ của em ----------
    function renderProfilePickers() {
        const curLevel = achievementResult && achievementResult.level ? achievementResult.level.level : 1;
        const specialList = (typeof StudentAchievements !== 'undefined' && Array.isArray(StudentAchievements.SPECIAL_AVATARS))
            ? StudentAchievements.SPECIAL_AVATARS
            : [];

        const baseHtml = AVATAR_ICONS.map(ic =>
            `<button type="button" class="icon-opt ${selectedIcon === ic ? 'active' : ''}" data-picon="${ic}" aria-label="Chọn biểu tượng ${ic}"><i class="fa-solid ${ic}"></i></button>`
        ).join('');

        const specialHtml = specialList.map(sp => {
            const unlocked = curLevel >= sp.reqLevel;
            const activeCls = selectedIcon === sp.icon ? 'active' : '';
            const lockedCls = unlocked ? '' : 'locked';
            const title = unlocked ? `${sp.label} (Mở khóa ở Lv.${sp.reqLevel})` : `Đạt Cấp ${sp.reqLevel} để mở khóa Avatar ${sp.label}`;
            return `<button type="button" class="icon-opt special ${activeCls} ${lockedCls}" data-picon="${sp.icon}" data-reqlv="${sp.reqLevel}" data-label="${esc(sp.label)}" title="${esc(title)}" aria-label="${esc(title)}">
                <i class="fa-solid ${sp.icon}"></i>
                <span class="icon-lv-tag">Lv.${sp.reqLevel}</span>
            </button>`;
        }).join('');

        $('profIconPicker').innerHTML = baseHtml + specialHtml;
        $('profIconPicker').querySelectorAll('[data-picon]').forEach(btn => {
            btn.onclick = () => {
                const reqLv = Number(btn.dataset.reqlv) || 0;
                if (reqLv > 0 && curLevel < reqLv) {
                    showNotice('profileNotice', 'info', `Avatar "${btn.dataset.label || ''}" sẽ mở khóa khi em đạt Cấp ${reqLv}. Cố gắng hoàn thành thêm bài tập nhé!`);
                    return;
                }
                hideNotice('profileNotice');
                selectedIcon = btn.dataset.picon;
                renderProfilePickers();
            };
        });

        $('profColorPicker').innerHTML = AVATAR_COLORS.map(clr =>
            `<button type="button" class="color-opt ${selectedColor === clr ? 'active' : ''}" data-pclr="${clr}" style="background:${clr}" aria-label="Chọn màu ${clr}"></button>`
        ).join('');
        $('profColorPicker').querySelectorAll('[data-pclr]').forEach(btn => {
            btn.onclick = () => {
                selectedColor = btn.dataset.pclr;
                renderProfilePickers();
            };
        });
    }

    function openProfileModal() {
        hideNotice('profileNotice');
        const prof = getProfileMeta(currentUser);
        selectedIcon = prof.avatarIcon;
        selectedColor = prof.avatarColor;
        $('profDisplayName').value = prof.displayName;
        $('profGoal').value = prof.studyGoal;
        $('profNewPassword').value = '';
        $('profConfirmPassword').value = '';
        renderProfilePickers();
        $('mStudentProfile').classList.add('open');
    }

    $('btnOpenProfileTop').onclick = openProfileModal;
    $('heroAvatarBtn').onclick = openProfileModal;
    $('btnCloseProfileModal').onclick = () => $('mStudentProfile').classList.remove('open');
    $('mStudentProfile').onclick = (e) => {
        if (e.target === $('mStudentProfile')) $('mStudentProfile').classList.remove('open');
    };

    document.querySelectorAll('#mStudentProfile [data-toggle-pwd]').forEach(btn => {
        btn.onclick = () => {
            const inp = $(btn.dataset.togglePwd);
            if (!inp) return;
            const show = inp.type === 'password';
            inp.type = show ? 'text' : 'password';
            const icon = btn.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-eye', !show);
                icon.classList.toggle('fa-eye-slash', show);
            }
        };
    });

    $('btnSaveProfile').onclick = async () => {
        hideNotice('profileNotice');
        const displayName = $('profDisplayName').value.trim();
        const studyGoal = $('profGoal').value.trim();
        if (!displayName) {
            showNotice('profileNotice', 'error', 'Tên hiển thị không được để trống.');
            return;
        }
        const btn = $('btnSaveProfile');
        btn.disabled = true;
        try {
            const { data, error } = await db.auth.updateUser({
                data: {
                    display_name: displayName,
                    avatar_icon: selectedIcon,
                    avatar_color: selectedColor,
                    study_goal: studyGoal
                }
            });
            if (error) throw error;
            if (data && data.user) currentUser = data.user;
            renderWelcomeBanner();
            showNotice('profileNotice', 'success', 'Đã lưu hồ sơ cá nhân của em!');
        } catch (err) {
            showNotice('profileNotice', 'error', 'Không lưu được hồ sơ: ' + (err && err.message ? err.message : String(err)));
        } finally {
            btn.disabled = false;
        }
    };

    $('btnChangePassword').onclick = async () => {
        hideNotice('profileNotice');
        const p1 = $('profNewPassword').value;
        const p2 = $('profConfirmPassword').value;
        if (p1.length < 6) {
            showNotice('profileNotice', 'error', 'Mật khẩu mới phải có ít nhất 6 ký tự.');
            return;
        }
        if (p1 !== p2) {
            showNotice('profileNotice', 'error', 'Mật khẩu xác nhận không khớp.');
            return;
        }
        const btn = $('btnChangePassword');
        btn.disabled = true;
        try {
            const { error } = await db.auth.updateUser({ password: p1 });
            if (error) throw error;
            $('profNewPassword').value = '';
            $('profConfirmPassword').value = '';
            showNotice('profileNotice', 'success', 'Đổi mật khẩu thành công! Lần sau em đăng nhập bằng mật khẩu mới nhé.');
        } catch (err) {
            showNotice('profileNotice', 'error', 'Không đổi được mật khẩu: ' + (err && err.message ? err.message : String(err)));
        } finally {
            btn.disabled = false;
        }
    };

    async function openStudentHistoryModal(item) {
        const modal = $('mStudentHistory');
        if (!modal) return;
        $('shModalTitle').textContent = 'Bài đã nộp: ' + (item.a.title || '');
        const body = $('shModalBody');
        modal.classList.add('open');
        if (typeof SubmissionReview !== 'undefined') {
            body.innerHTML = '<div class="empty">Đang tải chi tiết bài làm...</div>';
            const enriched = await SubmissionReview.enrichSubmissions(item.subs, item.a, db);
            SubmissionReview.renderAttemptDetail(body, {
                submissions: enriched,
                assignment: item.a,
                isTeacher: false
            });
        } else {
            body.innerHTML = '<div class="empty">Chưa tải được module xem lại bài làm.</div>';
        }
    }
    if ($('shBtnClose')) $('shBtnClose').onclick = () => $('mStudentHistory').classList.remove('open');
    if ($('mStudentHistory')) $('mStudentHistory').onclick = (e) => { if (e.target === $('mStudentHistory')) $('mStudentHistory').classList.remove('open'); };
    if ($('btnCloseAchModal')) $('btnCloseAchModal').onclick = () => $('mAchievements').classList.remove('open');
    if ($('mAchievements')) $('mAchievements').onclick = (e) => { if (e.target === $('mAchievements')) $('mAchievements').classList.remove('open'); };

    init();
})();
