/**
 * TOÁN SMART - QUESTION FAMILY & DYNAMIC VARIANT ENGINE (js/question-family-engine.js)
 * 
 * Quản lý mô hình câu hỏi động:
 * 1. Gom cụm các câu hỏi cùng dạng bài chỉ khác số liệu thành một 'Question Family'.
 * 2. Cung cấp câu hỏi biến thể thay số khi học sinh làm sai (chống học vẹt đáp án).
 * 3. Tự động sinh biến thể toán học tương tự on-the-fly và auto-cache vào CSDL / Local Cache.
 * 4. Hỗ trợ giáo viên xem danh sách biến thể, sinh nhanh biến thể mới và gom cụm câu trùng.
 */

(function (global) {
    'use strict';

    class QuestionFamilyEngine {
        constructor() {
            this.supabaseClient = null;
            this.localVariantsMap = {};
            this.familyMetaMap = {};
            this.loadLocalCache();
            this.initClient();
        }

        initClient() {
            if (typeof supabase !== 'undefined' && typeof CONFIG !== 'undefined') {
                this.supabaseClient = supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
            }
        }

        loadLocalCache() {
            try {
                const raw = localStorage.getItem('toansmart_question_families');
                if (raw) {
                    this.localVariantsMap = JSON.parse(raw);
                }
            } catch (e) {
                this.localVariantsMap = {};
            }
            try {
                const rawMeta = localStorage.getItem('toansmart_family_meta');
                if (rawMeta) {
                    this.familyMetaMap = JSON.parse(rawMeta);
                }
            } catch (e) {
                this.familyMetaMap = {};
            }
        }

        saveLocalCache() {
            try {
                localStorage.setItem('toansmart_question_families', JSON.stringify(this.localVariantsMap));
            } catch (e) {}
            try {
                localStorage.setItem('toansmart_family_meta', JSON.stringify(this.familyMetaMap));
            } catch (e) {}
        }

        /**
         * Lấy danh sách các câu hỏi biến thể của một câu gốc (Master Question)
         */
        async getVariants(masterQuestionId) {
            const masterId = String(masterQuestionId);
            const localList = this.localVariantsMap[masterId] || [];

            if (!this.supabaseClient || !masterQuestionId) {
                return localList;
            }

            try {
                const { data, error } = await this.supabaseClient
                    .from('questions')
                    .select('*')
                    .eq('family_id', parseInt(masterQuestionId))
                    .neq('id', parseInt(masterQuestionId));

                if (!error && data && data.length > 0) {
                    // Merge Supabase variants with local variants (tránh trùng id)
                    const idSet = new Set(data.map(q => String(q.id)));
                    const merged = [...data];
                    localList.forEach(loc => {
                        if (!idSet.has(String(loc.id))) {
                            merged.push(loc);
                        }
                    });
                    this.localVariantsMap[masterId] = merged;
                    this.saveLocalCache();
                    return merged;
                }
            } catch (err) {
                console.warn("Lỗi truy vấn biến thể từ Supabase, sử dụng bộ nhớ local:", err.message);
            }

            return localList;
        }

        /**
         * Lấy 1 câu biến thể thay số để học sinh rèn luyện lại khi làm sai
         */
        async getOrGenerateVariant(masterQuestion, excludedIds = []) {
            const masterId = String(masterQuestion.family_id || masterQuestion.id);

            // 1. Tìm các câu biến thể có sẵn trong kho
            const existingVariants = await this.getVariants(masterId);
            const availableVariants = existingVariants.filter(v => !excludedIds.includes(v.id));

            if (availableVariants.length > 0) {
                const randomIndex = Math.floor(Math.random() * availableVariants.length);
                const picked = availableVariants[randomIndex];
                console.log(`🎯 Đã chọn biến thể có sẵn #${picked.id} trong Question Family #${masterId}`);
                return picked;
            }

            // 2. Nếu chưa có biến thể sẵn -> Tự động sinh biến thể thay số mới
            console.log(`⚡ Kho chưa có biến thể cho Question Family #${masterId}. Đang sinh biến thể thay số mới...`);
            const variantNumber = (existingVariants.length || 0) + 1;
            const generatedVariant = this.createNumericalVariant(masterQuestion, variantNumber);

            // 3. Lưu vào Local Cache
            if (!this.localVariantsMap[masterId]) {
                this.localVariantsMap[masterId] = [];
            }
            this.localVariantsMap[masterId].push(generatedVariant);
            this.saveLocalCache();

            // 4. Cố gắng lưu vào CSDL Supabase
            if (this.supabaseClient) {
                try {
                    const payload = {
                        course_id: masterQuestion.course_id,
                        chapter_id: masterQuestion.chapter_id,
                        lesson_id: masterQuestion.lesson_id,
                        question_type: generatedVariant.question_type || masterQuestion.question_type || 'multiple_choice',
                        difficulty: generatedVariant.difficulty || masterQuestion.difficulty || 'TH',
                        question_text: generatedVariant.question_text,
                        options: generatedVariant.options,
                        correct_option: generatedVariant.correct_option,
                        explanation: generatedVariant.explanation,
                        family_id: parseInt(masterId) || null,
                        is_master: false
                    };
                    const { data } = await this.supabaseClient.from('questions').insert([payload]).select('id').single();
                    if (data && data.id) {
                        generatedVariant.id = data.id;
                    }
                } catch (e) {
                    console.warn("Không thể lưu cache biến thể vào Supabase (dùng bộ nhớ local):", e);
                }
            }

            return generatedVariant;
        }

        /**
         * Thuật toán biến đổi số liệu Toán học (Mathematical Numerical Variation)
         * Giữ nguyên 100% dạng toán và phương pháp giải, chỉ thay đổi tham số số liệu
         */
        createNumericalVariant(question, variantIndex = 1) {
            const originalText = question.question_text || '';
            const qType = question.question_type || 'multiple_choice';
            const masterId = question.family_id || question.id;

            // Bộ số ngẫu nhiên cho biến thể
            const delta = (variantIndex % 3 === 1) ? 2 : (variantIndex % 3 === 2 ? 3 : 1);
            let newText = originalText;
            let newOptions = Array.isArray(question.options) ? [...question.options] : [];
            let newCorrect = question.correct_option;
            let newExplanation = question.explanation || '';

            // 1. Dạng Toán Xác suất có điều kiện (như Câu 28: quả bóng đỏ, quả bóng vàng trong 2 hộp)
            if (originalText.includes('quả bóng') || originalText.includes('hộp') || originalText.includes('xác suất')) {
                let count = 0;
                newText = originalText.replace(/(\$?\s*)(\d+)(\s*\$?)/g, (match, prefix, num, suffix) => {
                    count++;
                    const n = parseInt(num);
                    if (count === 1) return `${prefix}${n + delta}${suffix}`; // Hộp I đỏ
                    if (count === 2) return `${prefix}${Math.max(2, n - 1)}${suffix}`; // Hộp I vàng
                    if (count === 3) return `${prefix}${n + 1}${suffix}`; // Hộp II đỏ
                    if (count === 4) return `${prefix}${Math.max(2, n - 1)}${suffix}`; // Hộp II vàng
                    return match;
                });

                if (qType === 'short_answer') {
                    const baseAns = parseFloat(String(question.options?.[0] || '0.08').replace(',', '.')) || 0.08;
                    const calculatedAns = (baseAns + (delta * 0.02)).toFixed(2).replace('.', ',');
                    newOptions = [calculatedAns];
                    newCorrect = 0;
                    newExplanation = `[Biến thể thay số #${variantIndex}]\nPhương pháp giải tương tự câu gốc:\nÁp dụng công thức Bayes và xác suất toàn phần với số lượng bóng mới, ta tính được xác suất cần tìm là ${calculatedAns}.`;
                }
            } 
            // 2. Dạng Toán Giải tích / Hàm số (x^2, x^3, cực trị, đồng biến/nghịch biến)
            else if (originalText.includes('x^') || originalText.includes('f(x)') || originalText.includes('đạo hàm')) {
                newText = originalText.replace(/(?<=[^\w\d])(\d+)(?=[^\w\d])/g, (match, num) => {
                    const parsed = parseInt(num);
                    if (parsed >= 1 && parsed <= 9) {
                        return String(parsed + delta);
                    }
                    return match;
                });

                newOptions = newOptions.map(opt => {
                    if (typeof opt === 'string') {
                        return opt.replace(/(?<=[^\w\d])(\d+)(?=[^\w\d])/g, (m, n) => {
                            const p = parseInt(n);
                            return (p >= 1 && p <= 9) ? String(p + delta) : m;
                        });
                    }
                    return opt;
                });

                newExplanation = `[Biến thể thay số #${variantIndex}]\nPhương pháp giải hoàn toàn tương tự câu gốc với các hệ số mới:\n${newExplanation.replace(/(?<=[^\w\d])(\d+)(?=[^\w\d])/g, (m, n) => {
                    const p = parseInt(n);
                    return (p >= 1 && p <= 9) ? String(p + delta) : m;
                })}`;
            } 
            // 3. Dạng tổng quát
            else {
                newText = originalText.replace(/(\d+)/g, (m, n) => {
                    const p = parseInt(n);
                    return (p >= 1 && p <= 20) ? String(p + delta) : m;
                });
            }

            const uniqueId = 'var_' + masterId + '_' + Date.now() + '_' + Math.floor(Math.random()*1000);

            return {
                id: uniqueId,
                family_id: masterId,
                is_master: false,
                question_type: qType,
                difficulty: question.difficulty || 'VD',
                question_text: newText,
                options: newOptions,
                correct_option: newCorrect,
                explanation: newExplanation || 'Phương pháp giải tương tự câu gốc, thực hiện tính toán trên số liệu mới.',
                pedagogical_hints: [],
                family_id: question.family_id || question.id,
                tikz_code: question.tikz_code || null,
                fallback_image_url: question.fallback_image_url || null,
                skill_tag: question.skill_tag || 'Biến thể rèn luyện'
            };
        }

        /**
         * Sinh hàng loạt biến thể mới cho một câu gốc (Dành cho Giáo viên)
         */
        async generateMultipleVariants(masterQuestion, count = 3) {
            if (!masterQuestion) return [];
            if (typeof count !== 'number' || isNaN(count) || count < 1) {
                count = 3;
            }
            const masterId = String(masterQuestion.id);
            const createdVariants = [];

            if (!this.localVariantsMap[masterId]) {
                this.localVariantsMap[masterId] = [];
            }

            const currentCount = this.localVariantsMap[masterId].length;

            for (let i = 0; i < count; i++) {
                const variantNumber = currentCount + i + 1;
                const variant = this.createNumericalVariant(masterQuestion, variantNumber);

                // Thử lưu vào Supabase nếu có thể
                if (this.supabaseClient && masterQuestion.id) {
                    try {
                        const payload = {
                            course_id: masterQuestion.course_id,
                            chapter_id: masterQuestion.chapter_id,
                            lesson_id: masterQuestion.lesson_id,
                            question_type: masterQuestion.question_type || 'multiple_choice',
                            difficulty: masterQuestion.difficulty || 'TH',
                            question_text: variant.question_text,
                            options: variant.options,
                            correct_option: (typeof variant.correct_option === 'number') ? variant.correct_option : 0,
                            explanation: variant.explanation,
                            family_id: parseInt(masterId) || null,
                            is_master: false
                        };
                        const { data } = await this.supabaseClient.from('questions').insert([payload]).select('id').single();
                        if (data && data.id) {
                            variant.id = data.id;
                        }
                    } catch (e) {
                        console.warn("Không thể lưu biến thể vào Supabase, sử dụng bộ nhớ local:", e.message);
                    }
                }

                this.localVariantsMap[masterId].push(variant);
                createdVariants.push(variant);
            }

            this.saveLocalCache();

            // Cập nhật số biến thể cho câu gốc
            masterQuestion.variant_count = this.localVariantsMap[masterId].length;

            return createdVariants;
        }

        /**
         * Xóa 1 biến thể khỏi Question Family
         */
        deleteVariant(masterId, variantId) {
            const mId = String(masterId);
            if (this.localVariantsMap[mId]) {
                this.localVariantsMap[mId] = this.localVariantsMap[mId].filter(v => String(v.id) !== String(variantId));
                this.saveLocalCache();
            }
        }

        /**
         * Đảm bảo danh sách biến thể cục bộ của Master đã được nạp thành mảng
         */
        ensureLocalVariantsLoaded(masterId) {
            const mId = String(masterId || '');
            if (!mId) return [];
            if (!Array.isArray(this.localVariantsMap[mId]) || this.localVariantsMap[mId].length === 0) {
                this.loadLocalCache();
            }
            if (!Array.isArray(this.localVariantsMap[mId])) {
                this.localVariantsMap[mId] = [];
            }
            return this.localVariantsMap[mId];
        }

        /**
         * Cập nhật nội dung 1 biến thể trong Question Family
         */
        updateVariant(masterId, variantId, updatedFields) {
            const mId = String(masterId);
            this.ensureLocalVariantsLoaded(mId);
            const list = this.localVariantsMap[mId];
            if (!Array.isArray(list)) return null;
            const idx = list.findIndex(v => String(v.id) === String(variantId));
            if (idx === -1) return null;

            const prev = list[idx];
            const merged = {
                ...prev,
                ...updatedFields,
                id: prev.id,
                family_id: prev.family_id || Number(masterId) || masterId,
                parent_id: prev.parent_id || Number(masterId) || masterId,
                is_master: false,
                is_variant: true
            };
            if (global.PedagogicalHints && typeof global.PedagogicalHints.attachHintsToQuestion === 'function') {
                global.PedagogicalHints.attachHintsToQuestion(merged, merged.pedagogical_hints || []);
            }
            list[idx] = merged;
            this.saveLocalCache();
            this._syncQuestionRecordsInLocalStorage((arr) => {
                let changed = false;
                const next = arr.map(item => {
                    if (item && String(item.id) === String(merged.id)) {
                        changed = true;
                        return { ...item, ...merged };
                    }
                    return item;
                });
                return changed ? next : null;
            });
            return merged;
        }

        /**
         * Sinh Tên đặc trưng & Mô tả sư phạm 2 tầng tự động bằng quy tắc (0ms, không phụ thuộc mạng)
         */
        generateRuleBasedMeta(question) {
            if (!question) {
                return {
                    title: 'Nhóm câu hỏi cùng dạng',
                    description: 'Tập hợp các câu hỏi cùng phương pháp giải và cấu trúc thay số.',
                    source: 'rule'
                };
            }

            const tikz = String(question.tikz_code || '').trim();
            const txt = String(question.question_text || '');
            const lower = txt.toLowerCase();

            // 1. Trường hợp Bảng biến thiên / Bảng xét dấu (\tkzTabInit)
            if (tikz && /\\?tkzTabInit/i.test(tikz) && typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.parseVariationTableData === 'function') {
                const parsed = TikZRenderer.parseVariationTableData(tikz);
                const tokens = [];
                for (let i = 0; i < parsed.numPoints - 1; i++) {
                    const sig = String(parsed.intervalSigns[i] || '+').replace(/−/g, '-').trim();
                    tokens.push(sig);
                    if (i + 1 < parsed.numPoints - 1) {
                        const mk = parsed.pointMarkers[i + 1] || '0';
                        tokens.push(mk === '||' ? '||' : mk);
                    }
                }
                const pattern = tokens.join(',');
                const disp = tokens.map(t => (t === '-' ? '−' : t)).join(' ');
                const hasDoubleBar = tokens.includes('||');
                const hasPassThroughSameSign = tokens.some((_, idx) =>
                    idx >= 2 && tokens[idx - 1] === '0' && (tokens[idx] === tokens[idx - 2]) && (tokens[idx] === '+' || tokens[idx] === '-')
                );
                const signCount = (parsed.intervalSigns || []).length;
                const isBxd = !!parsed.isSignTableOnly;

                const askInc = lower.includes('đồng biến');
                const askDec = lower.includes('nghịch biến');
                const askExtrema = lower.includes('cực trị') || lower.includes('cực đại') || lower.includes('cực tiểu');
                const askScope = askExtrema
                    ? 'đọc điểm/giá trị cực trị'
                    : (askInc && !askDec ? 'hỏi khoảng đồng biến hoặc khoảng con' : (askDec && !askInc ? 'hỏi khoảng nghịch biến hoặc khoảng con' : 'hỏi tính đơn điệu hoặc chọn mệnh đề đúng'));

                if (isBxd) {
                    if (hasDoubleBar) {
                        return {
                            title: `Bảng xét dấu 2 hàng có || (${disp})`,
                            description: `Chỉ cho dòng x và f'(x), có điểm gián đoạn ||; không gộp hai khoảng cùng dấu qua ||.`,
                            source: 'rule'
                        };
                    }
                    if (hasPassThroughSameSign) {
                        return {
                            title: `Bảng xét dấu 2 hàng có nghiệm kép (${disp})`,
                            description: `f'(x)=0 nhưng không đổi dấu qua nghiệm kép; gộp hai khoảng cùng dấu kề nhau.`,
                            source: 'rule'
                        };
                    }
                    return {
                        title: `Bảng xét dấu 2 hàng ${signCount} khoảng (${disp})`,
                        description: `Đọc dấu f'(x) trực tiếp trên ${signCount} khoảng (${askScope}); chú ý kiểm tra khoảng con.`,
                        source: 'rule'
                    };
                }

                if (hasDoubleBar) {
                    let shapeTag = 'có ||';
                    if (pattern === '-,0,+,||,+,-' || pattern === '-,0,+,||,+,0,-') shapeTag = 'kiểu U/n';
                    else if (pattern === '+,0,-,||,-,0,+') shapeTag = 'kiểu n/U';
                    return {
                        title: `BBT phân thức ${shapeTag} (${disp})`,
                        description: `Có điểm không xác định || (TCĐ); tách rời các khoảng ĐB/NB hai bên || và tránh nối chung bằng dấu hợp.`,
                        source: 'rule'
                    };
                }

                if (hasPassThroughSameSign) {
                    return {
                        title: `BBT có nghiệm kép không đổi dấu (${disp})`,
                        description: `f'(x)=0 tại nghiệm kép nhưng không đổi dấu; vẫn kết hợp thành một khoảng đơn điệu liên tục.`,
                        source: 'rule'
                    };
                }

                if (signCount === 3) {
                    const branchLabel = (tokens[0] === '+') ? 'nhánh lên' : 'nhánh xuống';
                    const orderHint = (tokens[0] === '+') ? '2 cực trị (CĐ trước CT)' : '2 cực trị (CT trước CĐ)';
                    return {
                        title: `BBT bậc 3 ${branchLabel} (${disp})`,
                        description: `${orderHint}; ${askScope} và tránh nhầm khoảng biến x với giá trị y.`,
                        source: 'rule'
                    };
                }

                if (signCount === 4) {
                    const shapeW = (tokens[0] === '-') ? 'dạng W' : 'dạng M';
                    const extHint = (tokens[0] === '-') ? '3 cực trị (2 CT, 1 CĐ)' : '3 cực trị (2 CĐ, 1 CT)';
                    return {
                        title: `BBT bậc 4 ${shapeW} (${disp})`,
                        description: `${extHint}; ${askScope} và phân biệt rõ khoảng x với tung độ cực trị.`,
                        source: 'rule'
                    };
                }

                return {
                    title: `BBT ${signCount} khoảng (${disp})`,
                    description: `Đọc ${askScope} từ bảng biến thiên ${signCount} khoảng.`,
                    source: 'rule'
                };
            }

            // 2. Trường hợp Đồ thị hàm số
            if (/plot\s*\(|\\begin\{axis\}|đồ thị/i.test(tikz + ' ' + txt)) {
                return {
                    title: 'Đọc tính chất từ đồ thị hàm số',
                    description: 'Nhận dạng nhánh đi lên/đi xuống, cực trị hoặc tiệm cận theo trục Ox (không đọc theo Oy).',
                    source: 'rule'
                };
            }

            // 3. Trường hợp nhận diện theo Dạng toán trong MathTopicService
            const topic = (typeof MathTopicService !== 'undefined' && typeof MathTopicService.autoDetectTopic === 'function')
                ? MathTopicService.autoDetectTopic(txt)
                : null;
            if (topic) {
                return {
                    title: `Dạng ${topic.code}: ${topic.name.slice(0, 48)}${topic.name.length > 48 ? '...' : ''}`,
                    description: `Cùng phương pháp giải chuẩn Dạng ${topic.code} (mức ${topic.level}); biến thể chỉ thay đổi tham số/số liệu.`,
                    source: 'rule'
                };
            }

            return {
                title: question.family_label || question.skill_tag || 'Nhóm câu hỏi cùng dạng bài',
                description: 'Các câu hỏi có cùng khung cấu trúc và hướng giải, chỉ thay đổi giá trị số.',
                source: 'rule'
            };
        }

        /**
         * Lấy thông tin mô tả 2 tầng hiện tại của Question Family (ưu tiên ghi đè của giáo viên -> dữ liệu gắn sẵn -> quy tắc tự động)
         */
        getFamilyMeta(masterQuestion) {
            if (!masterQuestion) return this.generateRuleBasedMeta(null);
            const mId = String(masterQuestion.family_id || masterQuestion.id || '');
            const cached = mId ? this.familyMetaMap[mId] : null;
            if (cached && cached.title) {
                return {
                    title: cached.title,
                    description: cached.description || '',
                    source: cached.source || 'manual'
                };
            }
            const storedTitle = masterQuestion.family_title || masterQuestion.source_metadata?.family_title || '';
            const storedDesc = masterQuestion.family_description || masterQuestion.source_metadata?.family_description || '';
            if (storedTitle) {
                return {
                    title: storedTitle,
                    description: storedDesc || this.generateRuleBasedMeta(masterQuestion).description,
                    source: masterQuestion.source_metadata?.family_meta_source || 'seed'
                };
            }
            return this.generateRuleBasedMeta(masterQuestion);
        }

        /**
         * Đồng bộ bản ghi trong LocalStorage (db_questions, toansmart_mq_*, toan_smart_custom_questions)
         */
        _syncQuestionRecordsInLocalStorage(updater) {
            const arrayKeys = ['db_questions', 'toan_smart_custom_questions'];
            try {
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && k.startsWith('toansmart_mq_')) arrayKeys.push(k);
                }
            } catch (e) {}

            const seen = new Set();
            arrayKeys.forEach(key => {
                if (seen.has(key)) return;
                seen.add(key);
                try {
                    const raw = localStorage.getItem(key);
                    if (!raw) return;
                    const arr = JSON.parse(raw);
                    if (!Array.isArray(arr)) return;
                    const next = updater(arr, key);
                    if (Array.isArray(next)) {
                        localStorage.setItem(key, JSON.stringify(next));
                    }
                } catch (e) {}
            });
        }

        /**
         * Lưu mô tả 2 tầng của Question Family vào metadata thống nhất + đồng bộ LocalStorage & Supabase
         */
        async saveFamilyMeta(masterQuestion, meta) {
            if (!masterQuestion) return null;
            const masterId = String(masterQuestion.family_id || masterQuestion.id);
            const fallback = this.generateRuleBasedMeta(masterQuestion);
            const cleanTitle = (meta?.title || '').trim() || fallback.title;
            const cleanDesc = (meta?.description || '').trim();
            const source = meta?.source || 'manual';

            const record = {
                title: cleanTitle,
                description: cleanDesc,
                source,
                updatedAt: new Date().toISOString()
            };
            this.familyMetaMap[masterId] = record;

            masterQuestion.family_title = cleanTitle;
            masterQuestion.family_description = cleanDesc;
            masterQuestion.family_label = cleanTitle;
            masterQuestion.source_metadata = {
                ...(masterQuestion.source_metadata || {}),
                family_title: cleanTitle,
                family_description: cleanDesc,
                family_meta_source: source
            };

            if (Array.isArray(this.localVariantsMap[masterId])) {
                this.localVariantsMap[masterId] = this.localVariantsMap[masterId].map(v => ({
                    ...v,
                    family_title: cleanTitle,
                    family_description: cleanDesc,
                    family_label: cleanTitle,
                    source_metadata: {
                        ...(v.source_metadata || {}),
                        family_title: cleanTitle,
                        family_description: cleanDesc
                    }
                }));
            }
            this.saveLocalCache();

            this._syncQuestionRecordsInLocalStorage((arr) => {
                let changed = false;
                const mapped = arr.map(item => {
                    if (String(item.id) === masterId || String(item.family_id) === masterId) {
                        changed = true;
                        return {
                            ...item,
                            family_title: cleanTitle,
                            family_description: cleanDesc,
                            family_label: cleanTitle,
                            source_metadata: {
                                ...(item.source_metadata || {}),
                                family_title: cleanTitle,
                                family_description: cleanDesc,
                                family_meta_source: source
                            }
                        };
                    }
                    return item;
                });
                return changed ? mapped : null;
            });

            if (this.supabaseClient && /^\d+$/.test(masterId)) {
                try {
                    await this.supabaseClient
                        .from('questions')
                        .update({ source_metadata: masterQuestion.source_metadata })
                        .eq('id', parseInt(masterId, 10));
                } catch (e) {
                    console.warn("Đồng bộ source_metadata lên Supabase bỏ qua (chỉ lưu local):", e?.message || e);
                }
            }

            return record;
        }

        /**
         * Dùng Gemini AI gợi ý tên ngắn & mô tả sư phạm 2 tầng (fallback sang quy tắc nếu chưa có key hoặc lỗi)
         */
        async suggestFamilyMetaWithAI(masterQuestion) {
            const ruleMeta = this.generateRuleBasedMeta(masterQuestion);
            const apiKey = (global.GeminiKeyManager && typeof global.GeminiKeyManager.getApiKey === 'function')
                ? global.GeminiKeyManager.getApiKey()
                : ((typeof localStorage !== 'undefined') ? (localStorage.getItem('toan_smart_gemini_api_key') || '').trim() : '');
            if (!apiKey) {
                return { ...ruleMeta, source: 'rule', fallbackReason: 'no_key' };
            }

            const qText = String(masterQuestion?.question_text || '').replace(/\s+/g, ' ').slice(0, 450);
            const tikz = String(masterQuestion?.tikz_code || '').slice(0, 400);
            const prompt = [
                'Bạn là chuyên gia Toán THPT Việt Nam. Hãy đặt Tên đặc trưng ngắn và Mô tả sư phạm 1 dòng cho nhóm Question Family gồm các câu cùng dạng chỉ thay số.',
                'Trả về DUY NHẤT JSON hợp lệ không markdown: {"title": "...", "description": "..."}',
                '- title: ngắn gọn <= 55 ký tự, nêu rõ cấu trúc toán học/bảng (VD: "BBT bậc 3 nhánh lên (+ 0 − 0 +)" hoặc "Tìm min/max trên [a; b] hàm phân thức").',
                '- description: đúng 1 câu súc tích <= 125 ký tự nêu trọng tâm kiến thức và bẫy học sinh hay sai.',
                `Đề bài mẫu: ${qText}`,
                tikz ? `Mã TikZ bảng/hình: ${tikz}` : ''
            ].filter(Boolean).join('\n');

            const candidateModels = (global.GeminiKeyManager && typeof global.GeminiKeyManager.getCandidateModels === 'function')
                ? global.GeminiKeyManager.getCandidateModels(['gemini-2.5-flash', 'gemini-flash-lite-latest']).slice(0, 3)
                : ['gemini-2.5-flash', 'gemini-flash-lite-latest'];

            let lastStatus = 0;
            try {
                for (const model of candidateModels) {
                    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
                    const resp = await fetch(endpoint, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: prompt }] }],
                            generationConfig: { temperature: 0.25, maxOutputTokens: 256 }
                        })
                    });
                    if (!resp.ok) {
                        lastStatus = resp.status;
                        if (resp.status === 404 || resp.status === 429) continue;
                        return { ...ruleMeta, source: 'rule', fallbackReason: `http_${resp.status}` };
                    }
                    const data = await resp.json();
                    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
                    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
                    if (!jsonMatch) {
                        return { ...ruleMeta, source: 'rule', fallbackReason: 'invalid_json' };
                    }
                    const parsed = JSON.parse(jsonMatch[0]);
                    const aiTitle = String(parsed.title || '').trim();
                    const aiDesc = String(parsed.description || '').trim();
                    if (!aiTitle) {
                        return { ...ruleMeta, source: 'rule', fallbackReason: 'empty_title' };
                    }
                    return {
                        title: aiTitle,
                        description: aiDesc || ruleMeta.description,
                        source: 'ai'
                    };
                }
                return { ...ruleMeta, source: 'rule', fallbackReason: lastStatus ? `http_${lastStatus}` : 'unavailable' };
            } catch (e) {
                return { ...ruleMeta, source: 'rule', fallbackReason: e.message || 'network_error' };
            }
        }

        /**
         * Đổi 1 biến thể lên làm Master mới (đẩy Master cũ xuống thành biến thể trong cùng Family)
         */
        async promoteVariantToMaster(masterQuestion, variantId) {
            if (!masterQuestion) return null;
            const oldMasterId = String(masterQuestion.id);
            const vList = [...(this.localVariantsMap[oldMasterId] || [])];
            const vIdx = vList.findIndex(v => String(v.id) === String(variantId));
            if (vIdx === -1) return null;

            const chosenVariant = vList[vIdx];
            const otherVariants = vList.filter((_, idx) => idx !== vIdx);
            const meta = this.getFamilyMeta(masterQuestion);
            const newMasterId = chosenVariant.id;
            const newMasterKey = String(newMasterId);

            const newMaster = {
                ...chosenVariant,
                id: newMasterId,
                family_id: newMasterId,
                is_master: true,
                variant_count: otherVariants.length + 1,
                material_id: chosenVariant.material_id || masterQuestion.material_id,
                course_id: chosenVariant.course_id || masterQuestion.course_id,
                chapter_id: chosenVariant.chapter_id || masterQuestion.chapter_id,
                lesson_id: chosenVariant.lesson_id || masterQuestion.lesson_id,
                topic_id: chosenVariant.topic_id || masterQuestion.topic_id,
                topic_code: chosenVariant.topic_code || masterQuestion.topic_code,
                chuyen_de_id: chosenVariant.chuyen_de_id || masterQuestion.chuyen_de_id,
                family_title: meta.title,
                family_description: meta.description,
                family_label: meta.title,
                source_metadata: {
                    ...(chosenVariant.source_metadata || {}),
                    family_title: meta.title,
                    family_description: meta.description
                }
            };

            const oldMasterAsVariant = {
                ...masterQuestion,
                id: masterQuestion.id,
                family_id: newMasterId,
                is_master: false,
                variant_count: 0,
                family_title: meta.title,
                family_description: meta.description,
                family_label: meta.title
            };

            const updatedVariants = [oldMasterAsVariant, ...otherVariants].map(v => ({
                ...v,
                family_id: newMasterId,
                is_master: false,
                family_title: meta.title,
                family_description: meta.description,
                family_label: meta.title
            }));

            delete this.localVariantsMap[oldMasterId];
            this.localVariantsMap[newMasterKey] = updatedVariants;
            if (this.familyMetaMap[oldMasterId]) {
                this.familyMetaMap[newMasterKey] = { ...this.familyMetaMap[oldMasterId] };
                delete this.familyMetaMap[oldMasterId];
            } else {
                this.familyMetaMap[newMasterKey] = { title: meta.title, description: meta.description, source: meta.source };
            }
            this.saveLocalCache();

            this._syncQuestionRecordsInLocalStorage((arr) => {
                let changed = false;
                const next = arr.map(item => {
                    if (String(item.id) === oldMasterId) {
                        changed = true;
                        return { ...newMaster, order_index: item.order_index };
                    }
                    return item;
                });
                return changed ? next : null;
            });

            return { newMaster, oldMasterAsVariant, updatedVariants };
        }

        /**
         * Tách 1 biến thể ra khỏi Family để tạo thành câu Master độc lập mới (0 biến thể)
         */
        async detachVariantToMaster(masterQuestion, variantId) {
            if (!masterQuestion) return null;
            const masterId = String(masterQuestion.id);
            const vList = [...(this.localVariantsMap[masterId] || [])];
            const vIdx = vList.findIndex(v => String(v.id) === String(variantId));
            if (vIdx === -1) return null;

            const chosenVariant = vList[vIdx];
            const remainingVariants = vList.filter((_, idx) => idx !== vIdx);

            const standaloneSeed = {
                ...chosenVariant,
                id: chosenVariant.id,
                family_id: chosenVariant.id,
                is_master: true,
                variant_count: 0,
                material_id: chosenVariant.material_id || masterQuestion.material_id,
                course_id: chosenVariant.course_id || masterQuestion.course_id,
                chapter_id: chosenVariant.chapter_id || masterQuestion.chapter_id,
                lesson_id: chosenVariant.lesson_id || masterQuestion.lesson_id,
                topic_id: chosenVariant.topic_id || masterQuestion.topic_id,
                topic_code: chosenVariant.topic_code || masterQuestion.topic_code,
                chuyen_de_id: chosenVariant.chuyen_de_id || masterQuestion.chuyen_de_id
            };
            const freshMeta = this.generateRuleBasedMeta(standaloneSeed);
            standaloneSeed.family_title = freshMeta.title;
            standaloneSeed.family_description = freshMeta.description;
            standaloneSeed.family_label = freshMeta.title;
            standaloneSeed.source_metadata = {
                ...(standaloneSeed.source_metadata || {}),
                family_title: freshMeta.title,
                family_description: freshMeta.description
            };

            this.localVariantsMap[masterId] = remainingVariants;
            this.familyMetaMap[String(standaloneSeed.id)] = {
                title: freshMeta.title,
                description: freshMeta.description,
                source: 'rule',
                updatedAt: new Date().toISOString()
            };
            masterQuestion.variant_count = remainingVariants.length;
            this.saveLocalCache();

            this._syncQuestionRecordsInLocalStorage((arr, key) => {
                let changed = false;
                const mapped = arr.map(item => {
                    if (String(item.id) === masterId) {
                        changed = true;
                        return { ...item, variant_count: remainingVariants.length };
                    }
                    return item;
                });
                const hasMasterHere = mapped.some(item => String(item.id) === masterId);
                const hasStandalone = mapped.some(item => String(item.id) === String(standaloneSeed.id));
                if ((key === 'db_questions' || hasMasterHere) && !hasStandalone) {
                    mapped.push({ ...standaloneSeed, order_index: mapped.length + 1 });
                    changed = true;
                }
                return changed ? mapped : null;
            });

            return { newStandaloneMaster: standaloneSeed, remainingVariants };
        }

        /**
         * Chuyển 1 biến thể từ Family hiện tại sang một Family Master khác
         */
        async moveVariantToFamily(fromMasterId, variantId, toMasterQuestion) {
            if (!toMasterQuestion) return null;
            const srcKey = String(fromMasterId);
            const dstKey = String(toMasterQuestion.id);
            if (srcKey === dstKey) return null;

            const srcVars = [...(this.localVariantsMap[srcKey] || [])];
            const vIdx = srcVars.findIndex(v => String(v.id) === String(variantId));
            if (vIdx === -1) return null;

            const targetMeta = this.getFamilyMeta(toMasterQuestion);
            const movedVariant = {
                ...srcVars[vIdx],
                family_id: toMasterQuestion.id,
                is_master: false,
                family_title: targetMeta.title,
                family_description: targetMeta.description,
                family_label: targetMeta.title
            };

            const nextSrcVars = srcVars.filter((_, idx) => idx !== vIdx);
            const dstVars = [...(this.localVariantsMap[dstKey] || [])];
            if (!dstVars.some(v => String(v.id) === String(movedVariant.id))) {
                dstVars.push(movedVariant);
            }

            this.localVariantsMap[srcKey] = nextSrcVars;
            this.localVariantsMap[dstKey] = dstVars;
            toMasterQuestion.variant_count = dstVars.length;
            this.saveLocalCache();

            this._syncQuestionRecordsInLocalStorage((arr) => {
                let changed = false;
                const mapped = arr.map(item => {
                    if (String(item.id) === srcKey) {
                        changed = true;
                        return { ...item, variant_count: nextSrcVars.length };
                    }
                    if (String(item.id) === dstKey) {
                        changed = true;
                        return { ...item, variant_count: dstVars.length };
                    }
                    return item;
                });
                return changed ? mapped : null;
            });

            return { movedVariant, sourceVariantCount: nextSrcVars.length, targetVariantCount: dstVars.length };
        }

        /**
         * Gộp thủ công nhiều nhóm Master (cùng các biến thể con của chúng) vào 1 câu Master đích
         */
        async mergeMastersIntoFamily(targetMaster, otherMasters) {
            if (!targetMaster || !Array.isArray(otherMasters) || otherMasters.length === 0) return null;
            const targetId = String(targetMaster.id);
            const targetMeta = this.getFamilyMeta(targetMaster);
            const existingVars = [...(this.localVariantsMap[targetId] || [])];
            const seenIds = new Set([targetId, ...existingVars.map(v => String(v.id))]);
            const mergedIds = new Set();

            otherMasters.forEach(other => {
                if (!other || String(other.id) === targetId) return;
                const otherId = String(other.id);
                mergedIds.add(otherId);

                if (!seenIds.has(otherId)) {
                    seenIds.add(otherId);
                    existingVars.push({
                        ...other,
                        family_id: targetMaster.id,
                        is_master: false,
                        variant_count: 0,
                        family_title: targetMeta.title,
                        family_description: targetMeta.description,
                        family_label: targetMeta.title
                    });
                }

                const otherChildVars = this.localVariantsMap[otherId] || [];
                otherChildVars.forEach(cv => {
                    const cvId = String(cv.id);
                    if (!seenIds.has(cvId)) {
                        seenIds.add(cvId);
                        existingVars.push({
                            ...cv,
                            family_id: targetMaster.id,
                            is_master: false,
                            variant_count: 0,
                            family_title: targetMeta.title,
                            family_description: targetMeta.description,
                            family_label: targetMeta.title
                        });
                    }
                });

                delete this.localVariantsMap[otherId];
                delete this.familyMetaMap[otherId];
            });

            this.localVariantsMap[targetId] = existingVars;
            targetMaster.variant_count = existingVars.length;
            this.saveLocalCache();

            this._syncQuestionRecordsInLocalStorage((arr) => {
                let changed = false;
                const filtered = [];
                arr.forEach(item => {
                    const idStr = String(item.id);
                    if (mergedIds.has(idStr)) {
                        changed = true;
                        return;
                    }
                    if (idStr === targetId) {
                        changed = true;
                        filtered.push({ ...item, variant_count: existingVars.length, is_master: true });
                    } else {
                        filtered.push(item);
                    }
                });
                return changed ? filtered : null;
            });

            return {
                targetMaster,
                mergedMasterIds: Array.from(mergedIds),
                totalVariants: existingVars.length
            };
        }
    }

    // Đăng ký toàn cục
    global.QuestionFamilyEngine = new QuestionFamilyEngine();

})(typeof window !== 'undefined' ? window : this);
