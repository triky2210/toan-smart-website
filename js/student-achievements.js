// ============================================================================
// TOAN SMART - STUDENT ACHIEVEMENTS, XP & LEVELS ENGINE
// Dung chung cho student-classes.html, study.html, classroom.html
// ============================================================================
(function (global) {
    'use strict';

    const LEVELS = [
        { level: 1, title: 'Tân binh Toán học', minXp: 0, color: '#475569', bg: '#F1F5F9', unlockAvatar: null },
        { level: 2, title: 'Người thực hành', minXp: 120, color: '#0284C7', bg: '#E0F2FE', unlockAvatar: 'fa-fire' },
        { level: 3, title: 'Thợ giải toán', minXp: 350, color: '#059669', bg: '#DCFCE7', unlockAvatar: 'fa-trophy' },
        { level: 4, title: 'Cao thủ Toán học', minXp: 750, color: '#4F46E5', bg: '#EEF2FF', unlockAvatar: 'fa-crown' },
        { level: 5, title: 'Bậc thầy Toán Smart', minXp: 1400, color: '#B45309', bg: '#FEF3C7', unlockAvatar: 'fa-gem' }
    ];

    const SPECIAL_AVATARS = [
        { icon: 'fa-fire', label: 'Ngọn lửa', reqLevel: 2 },
        { icon: 'fa-trophy', label: 'Cúp vô địch', reqLevel: 3 },
        { icon: 'fa-crown', label: 'Vương miện', reqLevel: 4 },
        { icon: 'fa-gem', label: 'Kim cương', reqLevel: 5 }
    ];

    const TIERS = [
        { key: 'bronze', label: 'Đồng', xp: 25, color: '#B45309', bg: '#FEF3C7', border: '#FCD34D' },
        { key: 'silver', label: 'Bạc', xp: 50, color: '#475569', bg: '#F1F5F9', border: '#CBD5E1' },
        { key: 'gold', label: 'Vàng', xp: 100, color: '#A16207', bg: '#FEF9C3', border: '#FACC15' }
    ];

    const BADGE_FAMILIES = [
        {
            id: 'completed',
            name: 'Chăm chỉ hoàn thành',
            icon: 'fa-book-open-reader',
            metric: 'completedCount',
            targets: [1, 5, 15],
            unit: 'bài',
            desc: 'Hoàn thành các bài tập lớp học khác nhau'
        },
        {
            id: 'on_time',
            name: 'Đúng hạn chuẩn mực',
            icon: 'fa-clock',
            metric: 'onTimeCount',
            targets: [2, 6, 12],
            unit: 'bài',
            desc: 'Nộp bài trước thời hạn giáo viên giao'
        },
        {
            id: 'high_score',
            name: 'Chinh phục 9+',
            icon: 'fa-star',
            metric: 'highScoreCount',
            targets: [1, 4, 10],
            unit: 'bài',
            desc: 'Đạt điểm cao nhất từ 9.0 trở lên'
        },
        {
            id: 'perfect',
            name: 'Điểm 10 tuyệt đối',
            icon: 'fa-award',
            metric: 'perfectCount',
            targets: [1, 3, 6],
            unit: 'bài',
            desc: 'Đạt trọn vẹn 10/10 điểm'
        },
        {
            id: 'streak',
            name: 'Chuỗi ngày bền bỉ',
            icon: 'fa-fire',
            metric: 'bestStreak',
            targets: [3, 7, 14],
            unit: 'ngày',
            desc: 'Duy trì nộp bài liên tiếp qua từng ngày'
        },
        {
            id: 'comeback',
            name: 'Bứt phá vượt khó',
            icon: 'fa-arrow-trend-up',
            metric: 'comebackCount',
            targets: [1, 3, 6],
            unit: 'bài',
            desc: 'Làm lại bài và tăng thêm ít nhất 1.5 điểm'
        },
        {
            id: 'clean_exam',
            name: 'Tập trung nghiêm túc',
            icon: 'fa-shield-halved',
            metric: 'cleanExamCount',
            targets: [1, 3, 6],
            unit: 'bài',
            desc: 'Hoàn thành bài Kiểm tra với 0 lần rời màn hình'
        }
    ];

    function esc(s) {
        return String(s ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    function toLocalDateKey(d) {
        const dt = new Date(d);
        if (isNaN(dt.getTime())) return '';
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    }

    function getViolationCount(sub) {
        if (!sub) return 0;
        if (typeof sub.violation_count === 'number') return sub.violation_count;
        if (Array.isArray(sub.violation_log) && sub.violation_log.length) return sub.violation_log.length;
        const ans = Array.isArray(sub.answers_json) ? sub.answers_json : [];
        const meta = ans.find(a => a && a._meta === true);
        if (meta) return Number(meta.violation_count) || (Array.isArray(meta.violation_log) ? meta.violation_log.length : 0);
        return 0;
    }

    function computeStreaks(submissions) {
        const daySet = new Set((submissions || []).map(s => toLocalDateKey(s.submitted_at)).filter(Boolean));
        if (!daySet.size) return { currentStreak: 0, bestStreak: 0, activeToday: false };

        const sortedDays = Array.from(daySet).sort();
        let bestStreak = 1;
        let run = 1;
        for (let i = 1; i < sortedDays.length; i++) {
            const prev = new Date(sortedDays[i - 1] + 'T00:00:00');
            const cur = new Date(sortedDays[i] + 'T00:00:00');
            const diffDays = Math.round((cur.getTime() - prev.getTime()) / 86400000);
            if (diffDays === 1) {
                run += 1;
                if (run > bestStreak) bestStreak = run;
            } else {
                run = 1;
            }
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayKey = toLocalDateKey(today);
        const activeToday = daySet.has(todayKey);

        const cursor = new Date(today);
        if (!activeToday) {
            cursor.setDate(cursor.getDate() - 1);
        }

        let currentStreak = 0;
        while (daySet.has(toLocalDateKey(cursor))) {
            currentStreak += 1;
            cursor.setDate(cursor.getDate() - 1);
        }

        return { currentStreak, bestStreak, activeToday };
    }

    function evaluate(opts = {}) {
        const assignments = Array.isArray(opts.assignments) ? opts.assignments : [];
        const submissions = Array.isArray(opts.submissions) ? opts.submissions : [];

        const asgnMap = new Map();
        assignments.forEach(a => {
            if (a && a.id !== undefined && a.id !== null) asgnMap.set(String(a.id), a);
        });

        // Gom bai nop theo assignment_id de chong spam nop lap 1 bai
        const subsByAsgn = new Map();
        submissions.forEach(s => {
            if (!s) return;
            const key = s.assignment_id !== undefined && s.assignment_id !== null
                ? String(s.assignment_id)
                : ('mat_' + (s.material_id || s.id));
            if (!subsByAsgn.has(key)) subsByAsgn.set(key, []);
            subsByAsgn.get(key).push(s);
        });

        let completedCount = 0;
        let onTimeCount = 0;
        let highScoreCount = 0;
        let perfectCount = 0;
        let comebackCount = 0;
        let cleanExamCount = 0;
        let activityXp = 0;

        subsByAsgn.forEach((list, asgnKey) => {
            const asgn = asgnMap.get(asgnKey) || null;
            const ordered = [...list].sort((a, b) => new Date(a.submitted_at || 0).getTime() - new Date(b.submitted_at || 0).getTime());

            completedCount += 1;
            activityXp += 30;

            const scores = ordered.map(s => Number(s.score) || 0);
            const bestScore = Math.max(...scores);
            const firstScore = scores[0];

            if (bestScore >= 10) {
                perfectCount += 1;
                highScoreCount += 1;
                activityXp += 50;
            } else if (bestScore >= 9) {
                highScoreCount += 1;
                activityXp += 35;
            } else if (bestScore >= 8) {
                activityXp += 20;
            } else if (bestScore >= 7) {
                activityXp += 10;
            }

            if (asgn && asgn.due_at) {
                const dueMs = new Date(asgn.due_at).getTime();
                if (ordered.some(s => new Date(s.submitted_at || 0).getTime() <= dueMs)) {
                    onTimeCount += 1;
                    activityXp += 15;
                }
            }

            if (ordered.length >= 2 && (bestScore - firstScore) >= 1.5) {
                comebackCount += 1;
                activityXp += 25;
            }

            if (asgn && asgn.mode === 'exam' && ordered.some(s => getViolationCount(s) === 0)) {
                cleanExamCount += 1;
                activityXp += 20;
            }
        });

        const streaks = computeStreaks(submissions);
        activityXp += Math.min(150, streaks.bestStreak * 10);

        const metrics = {
            completedCount,
            onTimeCount,
            highScoreCount,
            perfectCount,
            bestStreak: streaks.bestStreak,
            currentStreak: streaks.currentStreak,
            comebackCount,
            cleanExamCount
        };

        let badgeXp = 0;
        let earnedTierCount = 0;
        const unlockedKeys = [];

        const badges = BADGE_FAMILIES.map(fam => {
            const currentValue = metrics[fam.metric] || 0;
            const unlockedTiers = [];
            let highestTier = null;
            let nextTier = null;

            fam.targets.forEach((target, idx) => {
                const tier = TIERS[idx];
                if (currentValue >= target) {
                    unlockedTiers.push({ ...tier, target });
                    highestTier = { ...tier, target };
                    badgeXp += tier.xp;
                    earnedTierCount += 1;
                    unlockedKeys.push(`badge:${fam.id}:${tier.key}`);
                } else if (!nextTier) {
                    nextTier = { ...tier, target };
                }
            });

            const goalTarget = nextTier ? nextTier.target : fam.targets[fam.targets.length - 1];
            const progressPct = goalTarget > 0 ? Math.min(100, Math.round((currentValue / goalTarget) * 100)) : 100;
            const remaining = nextTier ? Math.max(0, nextTier.target - currentValue) : 0;

            return {
                ...fam,
                currentValue,
                unlockedTiers,
                highestTier,
                nextTier,
                progressPct,
                remaining
            };
        });

        const totalXp = activityXp + badgeXp;

        let level = LEVELS[0];
        let nextLevel = LEVELS[1] || null;
        for (let i = 0; i < LEVELS.length; i++) {
            if (totalXp >= LEVELS[i].minXp) {
                level = LEVELS[i];
                nextLevel = LEVELS[i + 1] || null;
                if (LEVELS[i].level > 1) {
                    unlockedKeys.push(`level:${LEVELS[i].level}`);
                }
            }
        }

        const levelSpan = nextLevel ? (nextLevel.minXp - level.minXp) : 1;
        const levelProgressPct = nextLevel
            ? Math.max(0, Math.min(100, Math.round(((totalXp - level.minXp) / levelSpan) * 100)))
            : 100;
        const xpToNext = nextLevel ? Math.max(0, nextLevel.minXp - totalXp) : 0;

        const unlockedAvatarIcons = SPECIAL_AVATARS
            .filter(av => level.level >= av.reqLevel)
            .map(av => av.icon);

        const earnedBadges = badges.filter(b => b.highestTier !== null);

        return {
            xp: totalXp,
            activityXp,
            badgeXp,
            level,
            nextLevel,
            levelProgressPct,
            xpToNext,
            badges,
            earnedBadges,
            earnedTierCount,
            totalTierCount: BADGE_FAMILIES.length * TIERS.length,
            unlockedAvatarIcons,
            currentStreak: streaks.currentStreak,
            bestStreak: streaks.bestStreak,
            activeToday: streaks.activeToday,
            metrics,
            unlockedKeys
        };
    }

    function getSeenStorageKey(userId) {
        return 'toansmart_seen_ach_' + String(userId || 'anon');
    }

    function getSeenKeys(userId, userMetadata) {
        const keys = new Set();
        let initialized = false;
        try {
            const raw = localStorage.getItem(getSeenStorageKey(userId));
            if (raw !== null) {
                initialized = true;
                const arr = JSON.parse(raw);
                if (Array.isArray(arr)) arr.forEach(k => keys.add(String(k)));
            }
        } catch (_) {}
        if (userMetadata && Array.isArray(userMetadata.seen_achievement_keys)) {
            initialized = true;
            userMetadata.seen_achievement_keys.forEach(k => keys.add(String(k)));
        }
        return { initialized, keys };
    }

    function describeKey(key, result) {
        const parts = String(key).split(':');
        if (parts[0] === 'level') {
            const lvNum = Number(parts[1]);
            const lv = LEVELS.find(l => l.level === lvNum);
            if (!lv) return null;
            const av = SPECIAL_AVATARS.find(a => a.reqLevel === lv.level);
            return {
                kind: 'level',
                key,
                icon: av ? av.icon : 'fa-ranking-star',
                title: `Lên Cấp ${lv.level}: ${lv.title}`,
                subtitle: av ? `Mở khóa Avatar đặc biệt: ${av.label}` : 'Chúc mừng em thăng cấp!',
                color: lv.color,
                bg: lv.bg
            };
        }
        if (parts[0] === 'badge') {
            const fam = BADGE_FAMILIES.find(f => f.id === parts[1]);
            const tier = TIERS.find(t => t.key === parts[2]);
            if (!fam || !tier) return null;
            return {
                kind: 'badge',
                key,
                icon: fam.icon,
                title: `${fam.name} (${tier.label})`,
                subtitle: `+${tier.xp} XP · ${fam.desc}`,
                color: tier.color,
                bg: tier.bg
            };
        }
        return null;
    }

    function detectNewlyUnlocked(userId, result, userMetadata) {
        if (!result || !Array.isArray(result.unlockedKeys)) return [];
        const { keys } = getSeenKeys(userId, userMetadata);
        return result.unlockedKeys
            .filter(k => !keys.has(k))
            .map(k => describeKey(k, result))
            .filter(Boolean);
    }

    async function markSeen(userId, result, db) {
        if (!result || !Array.isArray(result.unlockedKeys)) return;
        try {
            localStorage.setItem(getSeenStorageKey(userId), JSON.stringify(result.unlockedKeys));
        } catch (_) {}
        if (db && db.auth && typeof db.auth.updateUser === 'function') {
            try {
                await db.auth.updateUser({ data: { seen_achievement_keys: result.unlockedKeys } });
            } catch (_) {}
        }
    }

    function renderCelebrationBanner(container, newlyUnlocked, onDismiss) {
        if (!container || !Array.isArray(newlyUnlocked) || !newlyUnlocked.length) {
            if (container) container.innerHTML = '';
            return;
        }
        const itemsHtml = newlyUnlocked.slice(0, 4).map(it => `
            <span style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:${esc(it.bg)};color:${esc(it.color)};border:1px solid rgba(15,23,42,0.08);font-size:0.78rem;font-weight:700;">
                <i class="fa-solid ${esc(it.icon)}" aria-hidden="true"></i> ${esc(it.title)}
            </span>
        `).join('');
        const extraCount = newlyUnlocked.length > 4 ? ` <span style="font-size:0.78rem;font-weight:700;color:#92400E;">+${newlyUnlocked.length - 4} mốc khác</span>` : '';

        container.innerHTML = `
            <div style="background:#FFFBEB;border:1px solid #FCD34D;border-left:4px solid #D97706;border-radius:14px;padding:12px 16px;margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                <div style="flex:1;min-width:220px;">
                    <div style="font-weight:800;font-size:0.94rem;color:#92400E;margin-bottom:6px;display:flex;align-items:center;gap:7px;">
                        <i class="fa-solid fa-trophy" style="color:#D97706" aria-hidden="true"></i>
                        Chúc mừng! Em vừa mở khóa thành tích mới:
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">${itemsHtml}${extraCount}</div>
                </div>
                <button type="button" class="efg-dismiss-cel-btn" style="min-height:38px;padding:6px 14px;border-radius:9px;border:1px solid #F59E0B;background:#FFFFFF;color:#92400E;font:700 0.82rem 'Be Vietnam Pro',sans-serif;cursor:pointer;white-space:nowrap;">
                    Tuyệt vời!
                </button>
            </div>
        `;
        const btn = container.querySelector('.efg-dismiss-cel-btn');
        if (btn) {
            btn.onclick = () => {
                container.innerHTML = '';
                if (typeof onDismiss === 'function') onDismiss();
            };
        }
    }

    global.StudentAchievements = {
        LEVELS,
        SPECIAL_AVATARS,
        TIERS,
        BADGE_FAMILIES,
        computeStreaks,
        evaluate,
        detectNewlyUnlocked,
        markSeen,
        renderCelebrationBanner
    };
})(typeof window !== 'undefined' ? window : this);
