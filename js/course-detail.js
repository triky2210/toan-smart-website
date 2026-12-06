// Toán Smart Website - Dynamic Course Details Page Loader & Inline Editor (3-Level System)

// Mock Data dự phòng khi chạy offline (Không kết nối Supabase)
let dbCourses = JSON.parse(localStorage.getItem('db_courses')) || [
    {
        id: 1,
        title: "Toán Học Lớp 11 - Nền Tảng & Chuyên Sâu",
        tag: "grade11",
        tag_label: "Toán Lớp 11",
        price: 1500000,
        description: "Bứt phá toàn bộ kiến thức Hàm số lượng giác, Dãy số, Cấp số cộng - Cấp số nhân, Giới hạn, Đạo hàm, Xác suất và Hình học không gian 11 bám sát chương trình mới GDPT 2018.",
        duration: "6 tháng (72 buổi)",
        image_url: "assets/images/course-10.png",
        target_audience: [
            "Học sinh lớp 11 bám sát chương trình GDPT 2018.",
            "Học sinh cần nắm chắc bản chất Đại số và Hình không gian 11.",
            "Học sinh muốn đạt điểm 8.5 - 9.5 trên lớp và thi học sinh giỏi.",
            "Xây dựng nền tảng vững vàng chuẩn bị sớm cho kỳ thi THPT & ĐGNL."
        ],
        features: [
            { icon: "fa-regular fa-clock", text: "Thời lượng: 6 tháng (72 buổi)" },
            { icon: "fa-solid fa-book-open", text: "Tài liệu đặc quyền: Có (PDF tải về)" },
            { icon: "fa-solid fa-circle-play", text: "Học thử: Có (Bài 1 miễn phí)" },
            { icon: "fa-solid fa-shield-halved", text: "Cam kết tiến bộ vượt bậc" }
        ]
    },
    {
        id: 2,
        title: "Toán Học Lớp 12 - Luyện Thi THPT & ĐGNL",
        tag: "grade12",
        tag_label: "Toán Lớp 12",
        price: 2000000,
        description: "Hệ thống toàn diện Giải tích 12, Ứng dụng đạo hàm, Khảo sát hàm số, Vectơ và Hình không gian Oxyz, Tích phân và Xác suất. Chinh phục kỳ thi Tốt nghiệp THPT và ĐGNL (HSA/APT).",
        duration: "8 tháng (96 buổi)",
        image_url: "assets/images/course-thpt.png",
        target_audience: [
            "Học sinh lớp 12 đang chuẩn bị cho kỳ thi Tốt nghiệp THPT và ĐGNL.",
            "Học sinh muốn tối ưu hóa thời gian làm bài trắc nghiệm Toán.",
            "Học sinh muốn rèn luyện tuyệt kỹ Casio giải nhanh nâng cao.",
            "Học sinh đặt mục tiêu đỗ các trường đại học top đầu (Bách Khoa, NEU...)."
        ],
        features: [
            { icon: "fa-regular fa-clock", text: "Thời lượng: 8 tháng (96 buổi)" },
            { icon: "fa-solid fa-book-open", text: "Tài liệu đặc quyền: Có (PDF tải về)" },
            { icon: "fa-solid fa-circle-play", text: "Học thử: Có (Bài 1 miễn phí)" },
            { icon: "fa-solid fa-shield-halved", text: "Cam kết đầu ra đỗ ĐH NV1" }
        ]
    },
    {
        id: 3,
        title: "Luyện Tư Duy Định Lượng HSA/APT (ĐGNL)",
        tag: "dgnl",
        tag_label: "Luyện ĐGNL HSA/APT",
        price: 1800000,
        description: "Phát triển sâu năng lực tư duy logic toán học, kỹ năng phân tích bảng biểu số liệu và giải quyết vấn đề thực tế bám sát cấu trúc phần thi định lượng của HSA (ĐHQGHN) và APT (ĐHQG TP.HCM).",
        duration: "4 tháng (48 buổi)",
        image_url: "assets/images/course-dgnl.png",
        target_audience: [
            "Học sinh lớp 12 có mục tiêu xét tuyển đại học bằng điểm thi ĐGNL.",
            "Học sinh muốn rèn luyện kỹ năng phân tích số liệu khoa học nhanh.",
            "Học sinh muốn chinh phục mốc điểm cao phần tư duy định lượng.",
            "Học sinh muốn phát triển tư duy suy luận logic toán học ứng dụng."
        ],
        features: [
            { icon: "fa-regular fa-clock", text: "Thời lượng: 4 tháng (48 buổi)" },
            { icon: "fa-solid fa-book-open", text: "Tài liệu đặc quyền: Có (PDF tải về)" },
            { icon: "fa-solid fa-circle-play", text: "Học thử: Có (Bài 1 miễn phí)" },
            { icon: "fa-solid fa-shield-halved", text: "Cam kết bứt phá điểm số HSA" }
        ]
    }
];

// Tự động đồng bộ khóa Lớp 11 & 12 vào LocalStorage nếu còn lưu cache cũ
if (dbCourses[0] && dbCourses[0].id === 1 && (dbCourses[0].title.includes("Vào Lớp 10") || dbCourses[0].tag === "grade10")) {
    dbCourses[0].title = "Toán Học Lớp 11 - Nền Tảng & Chuyên Sâu";
    dbCourses[0].tag = "grade11";
    dbCourses[0].tag_label = "Toán Lớp 11";
    dbCourses[0].description = "Bứt phá toàn bộ kiến thức Hàm số lượng giác, Dãy số, Cấp số cộng - Cấp số nhân, Giới hạn, Đạo hàm, Xác suất và Hình học không gian 11 bám sát chương trình mới GDPT 2018.";
    localStorage.setItem('db_courses', JSON.stringify(dbCourses));
}
if (dbCourses[1] && dbCourses[1].id === 2 && (dbCourses[1].tag === "thpt" || dbCourses[1].title.includes("Luyện Thi Tốt Nghiệp"))) {
    dbCourses[1].title = "Toán Học Lớp 12 - Luyện Thi THPT & ĐGNL";
    dbCourses[1].tag = "grade12";
    dbCourses[1].tag_label = "Toán Lớp 12";
    dbCourses[1].description = "Hệ thống toàn diện Giải tích 12, Ứng dụng đạo hàm, Khảo sát hàm số, Vectơ và Hình không gian Oxyz, Tích phân và Xác suất. Chinh phục kỳ thi Tốt nghiệp THPT và ĐGNL (HSA/APT).";
    localStorage.setItem('db_courses', JSON.stringify(dbCourses));
}

let dbChapters = JSON.parse(localStorage.getItem('db_chapters')) || [
    // TOÁN 11 (GDPT 2018 - Đủ 9 chương HK1 & HK2)
    { id: 101, course_id: 1, title: "Chương 1: Hàm số lượng giác và phương trình lượng giác", order_index: 1 },
    { id: 102, course_id: 1, title: "Chương 2: Dãy số. Cấp số cộng và cấp số nhân", order_index: 2 },
    { id: 103, course_id: 1, title: "Chương 3: Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm", order_index: 3 },
    { id: 104, course_id: 1, title: "Chương 4: Quan hệ song song trong không gian", order_index: 4 },
    { id: 105, course_id: 1, title: "Chương 5: Giới hạn. Hàm số liên tục", order_index: 5 },
    { id: 106, course_id: 1, title: "Chương 6: Hàm số mũ và hàm số lôgarit", order_index: 6 },
    { id: 107, course_id: 1, title: "Chương 7: Quan hệ vuông góc trong không gian", order_index: 7 },
    { id: 108, course_id: 1, title: "Chương 8: Các quy tắc tính xác suất", order_index: 8 },
    { id: 109, course_id: 1, title: "Chương 9: Đạo hàm", order_index: 9 },

    // TOÁN 12 (GDPT 2018 - Đủ 6 chương HK1 & HK2)
    { id: 201, course_id: 2, title: "Chương 1: Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số", order_index: 1 },
    { id: 202, course_id: 2, title: "Chương 2: Vectơ và hệ trục tọa độ trong không gian", order_index: 2 },
    { id: 203, course_id: 2, title: "Chương 3: Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm", order_index: 3 },
    { id: 204, course_id: 2, title: "Chương 4: Nguyên hàm và Tích phân", order_index: 4 },
    { id: 205, course_id: 2, title: "Chương 5: Phương pháp tọa độ trong không gian (Hình học Oxyz)", order_index: 5 },
    { id: 206, course_id: 2, title: "Chương 6: Xác suất có điều kiện", order_index: 6 },

    // KHÓA 3: LUYỆN THI ĐGNL
    { id: 301, course_id: 3, title: "Chương 1: Logic toán học & Kỹ năng phân tích bảng số liệu thực tế", order_index: 1 },
    { id: 302, course_id: 3, title: "Chương 2: Tổng ôn toán học phổ thông bám sát cấu trúc đề HSA/APT", order_index: 2 }
];

let dbLessons = JSON.parse(localStorage.getItem('db_lessons')) || [
    // TOÁN 11 - Chương 1
    { id: 1101, chapter_id: 101, title: "Bài 1.1: Giá trị lượng giác của góc lượng giác", order_index: 1 },
    { id: 1102, chapter_id: 101, title: "Bài 1.2: Công thức lượng giác", order_index: 2 },
    { id: 1103, chapter_id: 101, title: "Bài 1.3: Hàm số lượng giác", order_index: 3 },
    { id: 1104, chapter_id: 101, title: "Bài 1.4: Phương trình lượng giác cơ bản", order_index: 4 },
    { id: 1105, chapter_id: 101, title: "Bài 1.5: Ôn tập & Luyện đề cuối Chương 1", order_index: 5 },

    // TOÁN 11 - Chương 2
    { id: 1201, chapter_id: 102, title: "Bài 2.1: Dãy số", order_index: 1 },
    { id: 1202, chapter_id: 102, title: "Bài 2.2: Cấp số cộng", order_index: 2 },
    { id: 1203, chapter_id: 102, title: "Bài 2.3: Cấp số nhân", order_index: 3 },
    { id: 1204, chapter_id: 102, title: "Bài 2.4: Ôn tập & Luyện đề cuối Chương 2", order_index: 4 },

    // TOÁN 11 - Chương 3
    { id: 1301, chapter_id: 103, title: "Bài 3.1: Mẫu số liệu ghép nhóm", order_index: 1 },
    { id: 1302, chapter_id: 103, title: "Bài 3.2: Các số đặc trưng đo xu thế trung tâm", order_index: 2 },
    { id: 1303, chapter_id: 103, title: "Bài 3.3: Ôn tập & Luyện đề cuối Chương 3", order_index: 3 },

    // TOÁN 11 - Chương 4
    { id: 1401, chapter_id: 104, title: "Bài 4.1: Điểm, đường thẳng và mặt phẳng trong không gian", order_index: 1 },
    { id: 1402, chapter_id: 104, title: "Bài 4.2: Hai đường thẳng song song trong không gian", order_index: 2 },
    { id: 1403, chapter_id: 104, title: "Bài 4.3: Đường thẳng và mặt phẳng song song", order_index: 3 },
    { id: 1404, chapter_id: 104, title: "Bài 4.4: Hai mặt phẳng song song", order_index: 4 },
    { id: 1405, chapter_id: 104, title: "Bài 4.5: Phép chiếu song song. Hình biểu diễn của một hình không gian", order_index: 5 },
    { id: 1406, chapter_id: 104, title: "Bài 4.6: Ôn tập & Luyện đề cuối Chương 4", order_index: 6 },

    // TOÁN 11 - Chương 5
    { id: 1501, chapter_id: 105, title: "Bài 5.1: Giới hạn của dãy số", order_index: 1 },
    { id: 1502, chapter_id: 105, title: "Bài 5.2: Giới hạn của hàm số", order_index: 2 },
    { id: 1503, chapter_id: 105, title: "Bài 5.3: Hàm số liên tục", order_index: 3 },
    { id: 1504, chapter_id: 105, title: "Bài 5.4: Ôn tập & Luyện đề cuối Chương 5", order_index: 4 },

    // TOÁN 11 - Chương 6 (HK2)
    { id: 1601, chapter_id: 106, title: "Bài 6.1: Phép tính lũy thừa với số mũ thực", order_index: 1 },
    { id: 1602, chapter_id: 106, title: "Bài 6.2: Phép tính lôgarit", order_index: 2 },
    { id: 1603, chapter_id: 106, title: "Bài 6.3: Hàm số mũ và hàm số lôgarit", order_index: 3 },
    { id: 1604, chapter_id: 106, title: "Bài 6.4: Phương trình và bất phương trình mũ, lôgarit", order_index: 4 },
    { id: 1605, chapter_id: 106, title: "Bài 6.5: Ôn tập & Luyện đề cuối Chương 6", order_index: 5 },

    // TOÁN 11 - Chương 7 (HK2)
    { id: 1701, chapter_id: 107, title: "Bài 7.1: Hai đường thẳng vuông góc", order_index: 1 },
    { id: 1702, chapter_id: 107, title: "Bài 7.2: Đường thẳng vuông góc với mặt phẳng", order_index: 2 },
    { id: 1703, chapter_id: 107, title: "Bài 7.3: Hai mặt phẳng vuông góc", order_index: 3 },
    { id: 1704, chapter_id: 107, title: "Bài 7.4: Khoảng cách trong không gian", order_index: 4 },
    { id: 1705, chapter_id: 107, title: "Bài 7.5: Góc giữa đường thẳng và mặt phẳng. Góc nhị diện", order_index: 5 },
    { id: 1706, chapter_id: 107, title: "Bài 7.6: Thể tích một số khối đa diện", order_index: 6 },
    { id: 1707, chapter_id: 107, title: "Bài 7.7: Ôn tập & Luyện đề cuối Chương 7", order_index: 7 },

    // TOÁN 11 - Chương 8 (HK2)
    { id: 1801, chapter_id: 108, title: "Bài 8.1: Biến cố giao và quy tắc nhân xác suất", order_index: 1 },
    { id: 1802, chapter_id: 108, title: "Bài 8.2: Biến cố hợp và quy tắc cộng xác suất", order_index: 2 },
    { id: 1803, chapter_id: 108, title: "Bài 8.3: Ôn tập & Luyện đề cuối Chương 8", order_index: 3 },

    // TOÁN 11 - Chương 9 (HK2)
    { id: 1901, chapter_id: 109, title: "Bài 9.1: Định nghĩa và ý nghĩa của đạo hàm", order_index: 1 },
    { id: 1902, chapter_id: 109, title: "Bài 9.2: Các quy tắc tính đạo hàm", order_index: 2 },
    { id: 1903, chapter_id: 109, title: "Bài 9.3: Đạo hàm cấp hai", order_index: 3 },
    { id: 1904, chapter_id: 109, title: "Bài 9.4: Ôn tập & Luyện đề cuối Chương 9", order_index: 4 },

    // TOÁN 12 - Chương 1
    { id: 2101, chapter_id: 201, title: "Bài 1.1: Tính đơn điệu và cực trị của hàm số", order_index: 1 },
    { id: 2102, chapter_id: 201, title: "Bài 1.2: Giá trị lớn nhất và giá trị nhỏ nhất của hàm số", order_index: 2 },
    { id: 2103, chapter_id: 201, title: "Bài 1.3: Đường tiệm cận của đồ thị hàm số", order_index: 3 },
    { id: 2104, chapter_id: 201, title: "Bài 1.4: Khảo sát sự biến thiên và vẽ đồ thị của hàm số", order_index: 4 },

    // TOÁN 12 - Chương 2
    { id: 2201, chapter_id: 202, title: "Bài 2.1: Vectơ trong không gian", order_index: 1 },
    { id: 2202, chapter_id: 202, title: "Bài 2.2: Hệ trục tọa độ trong không gian", order_index: 2 },
    { id: 2203, chapter_id: 202, title: "Bài 2.3: Biểu thức tọa độ của các phép toán vectơ", order_index: 3 },
    { id: 2204, chapter_id: 202, title: "Bài 2.4: Ôn tập & Luyện đề cuối Chương 2", order_index: 4 },

    // TOÁN 12 - Chương 3
    { id: 2301, chapter_id: 203, title: "Bài 3.1: Khoảng biến thiên và khoảng tứ phân vị của mẫu số liệu ghép nhóm", order_index: 1 },
    { id: 2302, chapter_id: 203, title: "Bài 3.2: Phương sai và độ lệch chuẩn của mẫu số liệu ghép nhóm", order_index: 2 },
    { id: 2303, chapter_id: 203, title: "Bài 3.3: Ôn tập & Luyện đề cuối Chương 3", order_index: 3 },

    // TOÁN 12 - Chương 4 (HK2)
    { id: 2401, chapter_id: 204, title: "Bài 4.1: Nguyên hàm", order_index: 1 },
    { id: 2402, chapter_id: 204, title: "Bài 4.2: Tích phân", order_index: 2 },
    { id: 2403, chapter_id: 204, title: "Bài 4.3: Ứng dụng hình học của tích phân trong thực tiễn", order_index: 3 },
    { id: 2404, chapter_id: 204, title: "Bài 4.4: Ôn tập & Luyện đề cuối Chương 4", order_index: 4 },

    // TOÁN 12 - Chương 5 (HK2)
    { id: 2501, chapter_id: 205, title: "Bài 5.1: Phương trình mặt phẳng trong không gian Oxyz", order_index: 1 },
    { id: 2502, chapter_id: 205, title: "Bài 5.2: Phương trình đường thẳng trong không gian Oxyz", order_index: 2 },
    { id: 2503, chapter_id: 205, title: "Bài 5.3: Phương trình mặt cầu", order_index: 3 },
    { id: 2504, chapter_id: 205, title: "Bài 5.4: Vị trí tương đối và các bài toán khoảng cách, góc trong không gian Oxyz", order_index: 4 },
    { id: 2505, chapter_id: 205, title: "Bài 5.5: Ôn tập & Luyện đề cuối Chương 5", order_index: 5 },

    // TOÁN 12 - Chương 6 (HK2)
    { id: 2601, chapter_id: 206, title: "Bài 6.1: Xác suất có điều kiện", order_index: 1 },
    { id: 2602, chapter_id: 206, title: "Bài 6.2: Công thức xác suất toàn phần và công thức Bayes", order_index: 2 },
    { id: 2603, chapter_id: 206, title: "Bài 6.3: Ôn tập & Luyện đề cuối Chương 6", order_index: 3 },

    // Khóa 3
    { id: 3001, chapter_id: 301, title: "Bài 1: Phương pháp đọc đề, phân tích bảng biểu thống kê phức tạp", order_index: 1 },
    { id: 3002, chapter_id: 301, title: "Bài 2: Các bài toán tư duy logic, suy luận toán học đặc sắc tuyển chọn", order_index: 2 },
    { id: 3003, chapter_id: 301, title: "Bài 3: Kỹ thuật loại trừ phương án nhiễu trong phần thi Định lượng", order_index: 3 },
    { id: 3004, chapter_id: 302, title: "Bài 4: Chuyên đề Số học & Đại số ôn thi ĐGNL Hà Nội", order_index: 1 },
    { id: 3005, chapter_id: 302, title: "Bài 5: Chuyên đề Tổ hợp, Xác suất & Thống kê trong đề ĐGNL TP.HCM", order_index: 2 }
];

let dbMaterials = JSON.parse(localStorage.getItem('db_materials')) || [];

// Tự động đồng bộ các chương và bài học chuẩn SGK Kết nối tri thức Lớp 11 và Lớp 12
(function syncFullCurriculum() {
    const needUpdate = !dbChapters.some(c => c.id === 109) || !dbChapters.some(c => c.id === 206) || dbChapters.some(c => c.title && c.title.includes("vào 10"));
    if (needUpdate) {
        // Cập nhật lại db_chapters và db_lessons vào localStorage
        localStorage.setItem('db_chapters', JSON.stringify(dbChapters));
        localStorage.setItem('db_lessons', JSON.stringify(dbLessons));
    }
})();

migrateOfflineDataIfNeeded();

function migrateOfflineDataIfNeeded() {
    const rawLessons = JSON.parse(localStorage.getItem('db_lessons'));
    const rawMaterials = localStorage.getItem('db_materials');
    
    // Nếu có dữ liệu lessons cũ và chưa có db_materials
    if (rawLessons && rawLessons.length > 0 && (!rawMaterials || JSON.parse(rawMaterials).length === 0)) {
        const migratedMaterials = [];
        const cleanedLessons = [];

        rawLessons.forEach(l => {
            // Nếu có các thuộc tính của học liệu cũ
            if (l.type) {
                migratedMaterials.push({
                    id: l.id * 10,
                    lesson_id: l.id,
                    title: l.type === 'video' ? "Video bài giảng chính thức" : "Tài liệu đọc & Bài tập tự luyện",
                    type: l.type,
                    url: l.url || "https://www.youtube.com/embed/zH0QG_uPez8",
                    content: l.type === 'text' ? "<p>Nội dung lý thuyết chuyên sâu...</p>" : "",
                    is_preview: l.is_preview !== undefined ? l.is_preview : false,
                    order_index: 1
                });
            }
            
            // Tạo lesson sạch không chứa thuộc tính học liệu
            cleanedLessons.push({
                id: l.id,
                chapter_id: l.chapter_id,
                title: l.title,
                order_index: l.order_index
            });
        });

        dbLessons = cleanedLessons;
        dbMaterials = migratedMaterials;
        
        localStorage.setItem('db_lessons', JSON.stringify(dbLessons));
        localStorage.setItem('db_materials', JSON.stringify(dbMaterials));
    }
    
    // Nếu db_materials vẫn trống (lần đầu chạy offline chưa có mock data)
    if (dbMaterials.length === 0) {
        // Tạo mặc định một số học liệu mẫu cho các bài học mock để dễ test
        dbLessons.forEach(l => {
            if ((l.chapter_id >= 101 && l.chapter_id <= 105) || (l.chapter_id >= 201 && l.chapter_id <= 203)) return; // Không tự động tạo học liệu cho Khóa 1 & Khóa 2
            dbMaterials.push({
                id: l.id * 10 + 1,
                lesson_id: l.id,
                title: "Video bài giảng chất lượng cao",
                type: "video",
                url: "https://www.youtube.com/embed/zH0QG_uPez8",
                content: "",
                is_preview: l.id === 1001 || l.id === 2001 || l.id === 3001, // Mở khóa bài 1
                order_index: 1
            });
            dbMaterials.push({
                id: l.id * 10 + 2,
                lesson_id: l.id,
                title: "Tài liệu ôn tập PDF",
                type: "pdf",
                url: "assets/docs/so-tay-toan-12.pdf",
                content: "",
                is_preview: l.id === 1002 || l.id === 2002 || l.id === 3002, // Mở khóa bài 2
                order_index: 2
            });
        });
        localStorage.setItem('db_materials', JSON.stringify(dbMaterials));
    }
}

// Trạng thái Admin, Student & Đăng nhập
let isUserLoggedIn = false;
let isStudentLoggedIn = false;
let isAdminLoggedIn = false;
let loggedInUser = null;
let isEditModeActive = false;
let currentCourseId = 1;

// Biến lưu trữ động hiện tại tải từ DB/Mock
let currentCourse = null;
let currentChapters = [];
let currentLessonsMap = {};
let currentMaterialsMap = {}; // lesson_id -> [materials]

// Cấu hình popup Modal sửa nhanh
let currentModalAction = ''; // 'edit_lesson_props', 'manage_lesson_materials', 'edit_course'
let currentModalTargetId = null; 

// Lưu trữ các thực thể Sortable để dọn dẹp khi bật tắt
let activeSortableInstances = [];

document.addEventListener('DOMContentLoaded', async () => {
    const isOnline = (typeof supabaseClient !== 'undefined' && supabaseClient !== null);
    
    // Parse URL parameter
    const urlParams = new URLSearchParams(window.location.search);
    currentCourseId = parseInt(urlParams.get('id')) || 1;

    // Elements
    const loadingIndicator = document.getElementById('loadingIndicator');
    const errorIndicator = document.getElementById('errorIndicator');
    const courseDetailLayout = document.getElementById('courseDetailLayout');
    const adminToolbar = document.getElementById('adminToolbar');
    const editModeToggle = document.getElementById('editModeToggle');

    // 1. Kiểm tra đăng nhập
    await checkAdminAuth();

    function callWithTimeout(promise, ms = 2000) {
        return Promise.race([
            promise,
            new Promise((_, reject) => setTimeout(() => reject(new Error("Supabase timeout")), ms))
        ]);
    }

    async function checkAdminAuth() {
        if (isOnline) {
            try {
                const { data: { session } } = await callWithTimeout(supabaseClient.auth.getSession(), 1500);
                if (session && session.user) {
                    isUserLoggedIn = true;
                    loggedInUser = {
                        name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
                        email: session.user.email
                    };

                    if (session.user.email === 'admin@toansmart.edu.vn' || session.user.email === 'trungtamtoansmart@gmail.com') {
                        isAdminLoggedIn = true;
                    } else {
                        isStudentLoggedIn = true;
                    }
                }
            } catch (err) {
                console.error("Lỗi Auth Supabase:", err);
            }
        } else {
            // Chế độ demo
            const demoAdmin = localStorage.getItem('demo_admin_user');
            const demoStudent = localStorage.getItem('demo_student_user');
            
            if (demoAdmin) {
                isAdminLoggedIn = true;
                isUserLoggedIn = true;
                const data = JSON.parse(demoAdmin);
                loggedInUser = { name: data.name, email: data.email };
            } else if (demoStudent) {
                isStudentLoggedIn = true;
                isUserLoggedIn = true;
                const data = JSON.parse(demoStudent);
                loggedInUser = { name: data.name, email: data.email };
            }
        }

        if (isAdminLoggedIn && adminToolbar) {
            adminToolbar.style.display = 'flex';
            document.body.classList.add('admin-toolbar-visible');
            
            // Lấy lại trạng thái edit mode nếu có lưu trước đó
            const savedEditMode = localStorage.getItem('isEditModeActive') === 'true';
            isEditModeActive = savedEditMode;
            if (editModeToggle) {
                editModeToggle.checked = savedEditMode;
            }
        }

        // Vẽ Header động
        initHeaderAuth();
    }

    // Render thông tin tài khoản trên Header
    function initHeaderAuth() {
        const authContainer = document.getElementById('headerAuthContainer');
        const adminNav = document.getElementById('adminNavLinks');
        if (adminNav) {
            adminNav.hidden = !isAdminLoggedIn;
        }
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

            // Dropdown toggle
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

            // Logout event
            const logoutBtn = document.getElementById('headerLogoutBtn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', async () => {
                    if (isOnline) {
                        await supabaseClient.auth.signOut();
                    } else {
                        localStorage.removeItem('demo_admin_user');
                        localStorage.removeItem('demo_student_user');
                    }
                    alert("Đã đăng xuất tài khoản!");
                    window.location.reload();
                });
            }
        } else {
            // Chưa đăng nhập
            authContainer.innerHTML = `
                <a href="login.html" class="home-login-btn" id="headerLoginBtn"><i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i> Đăng nhập</a>
            `;
            
            const loginBtn = document.getElementById('headerLoginBtn');
            if (loginBtn) {
                loginBtn.addEventListener('click', () => {
                    sessionStorage.setItem('redirectAfterLogin', window.location.href);
                });
            }
        }
    }

    // Toggle Edit Mode
    if (editModeToggle) {
        editModeToggle.addEventListener('change', (e) => {
            isEditModeActive = e.target.checked;
            localStorage.setItem('isEditModeActive', isEditModeActive);
            
            // Vẽ lại toàn bộ trang để cập nhật giao diện
            renderSyllabus(currentChapters, currentLessonsMap, currentMaterialsMap);
            renderSidebar(currentCourse);
            renderCourseIntro(currentCourse);

            // Ẩn tất cả các thanh action bar đang mở
            if (!isEditModeActive) {
                const actionBars = document.querySelectorAll('.inline-action-bar');
                actionBars.forEach(b => b.remove());
            }
        });
    }

    // Mobile menu toggle
    const menuToggle = document.querySelector('.menu-toggle');
    const navMenu = document.querySelector('.nav-menu');
    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            const icon = menuToggle.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-bars');
                icon.classList.toggle('fa-times');
            }
        });
    }

    // Tải dữ liệu ban đầu
    await loadCourseDetails(currentCourseId);

    // 2. Tải dữ liệu từ database hoặc offline
    async function loadCourseDetails(id) {
        currentCourse = null;
        currentChapters = [];
        currentLessonsMap = {};
        currentMaterialsMap = {};

        if (isOnline) {
            try {
                // Tải khóa học với timeout an toàn
                const { data: courseData, error: courseError } = await callWithTimeout(
                    supabaseClient.from('courses').select('*').eq('id', id).single(),
                    2000
                );

                if (courseError) throw courseError;
                currentCourse = courseData;

                // Tải chương (Sắp xếp theo order_index)
                const { data: chaptersData, error: chaptersError } = await callWithTimeout(
                    supabaseClient.from('chapters').select('*').eq('course_id', id).order('order_index', { ascending: true }),
                    2000
                );

                if (chaptersError) throw chaptersError;
                currentChapters = chaptersData;

                // Tải bài giảng (Sắp xếp theo order_index)
                const chapterIds = currentChapters.map(c => c.id);
                if (chapterIds.length > 0) {
                    const { data: lessonsData, error: lessonsError } = await callWithTimeout(
                        supabaseClient.from('lessons').select('*').in('chapter_id', chapterIds).order('order_index', { ascending: true }),
                        2000
                    );

                    if (lessonsError) throw lessonsError;

                    const lessonIds = [];
                    lessonsData.forEach(lesson => {
                        if (!currentLessonsMap[lesson.chapter_id]) {
                            currentLessonsMap[lesson.chapter_id] = [];
                        }
                        currentLessonsMap[lesson.chapter_id].push(lesson);
                        lessonIds.push(lesson.id);
                    });

                    // Tải học liệu của các bài giảng (Sắp xếp theo order_index)
                    if (lessonIds.length > 0) {
                        const { data: materialsData, error: materialsError } = await callWithTimeout(
                            supabaseClient.from('materials').select('*').in('lesson_id', lessonIds).order('order_index', { ascending: true }),
                            2000
                        );

                        if (materialsError) throw materialsError;

                        materialsData.forEach(material => {
                            if (!currentMaterialsMap[material.lesson_id]) {
                                currentMaterialsMap[material.lesson_id] = [];
                            }
                            currentMaterialsMap[material.lesson_id].push(material);
                        });
                    }
                }
            } catch (err) {
                console.warn("Supabase không phản hồi hoặc dự án đang bị Tạm dừng, tự động tải dữ liệu Offline:", err);
                loadOfflineData(id);
            }
        } else {
            loadOfflineData(id);
        }

        // Render lên màn hình
        if (currentCourse) {
            renderCourseIntro(currentCourse);
            renderTargetAudience(currentCourse.target_audience);
            renderSyllabus(currentChapters, currentLessonsMap, currentMaterialsMap);
            renderSidebar(currentCourse);
            
            loadingIndicator.style.display = 'none';
            courseDetailLayout.style.display = 'grid';
            setupCheckoutModal();
        } else {
            loadingIndicator.style.display = 'none';
            errorIndicator.style.display = 'block';
        }
    }

    function loadOfflineData(id) {
        dbCourses = JSON.parse(localStorage.getItem('db_courses')) || dbCourses;
        dbChapters = JSON.parse(localStorage.getItem('db_chapters')) || dbChapters;
        dbLessons = JSON.parse(localStorage.getItem('db_lessons')) || dbLessons;
        dbMaterials = JSON.parse(localStorage.getItem('db_materials')) || dbMaterials;

        currentCourse = dbCourses.find(c => c.id == id);
        currentChapters = dbChapters.filter(c => c.course_id == id).sort((a,b) => a.order_index - b.order_index);
        
        currentChapters.forEach(c => {
            currentLessonsMap[c.id] = dbLessons.filter(l => l.chapter_id == c.id).sort((a,b) => a.order_index - b.order_index);
            
            currentLessonsMap[c.id].forEach(l => {
                currentMaterialsMap[l.id] = dbMaterials.filter(m => m.lesson_id == l.id).sort((a,b) => a.order_index - b.order_index);
            });
        });
    }

    // Render thông tin khóa học
    function renderCourseIntro(course) {
        const introBox = document.getElementById('courseIntroBox');

        document.body.classList.remove('course-theme--grade11', 'course-theme--grade12', 'course-theme--bank');
        const badgeEl = document.getElementById('courseGradeBadge');
        if (course.id === 1200 || course.id === 1100 || course.course_type === 'question_bank') {
            document.body.classList.add('course-theme--bank');
            if (badgeEl) badgeEl.textContent = course.id === 1100 ? 'Ngân hàng câu hỏi 11' : 'Ngân hàng câu hỏi 12';
        } else if (course.id === 2 || course.tag === 'grade12' || course.tag === 'thpt') {
            document.body.classList.add('course-theme--grade12');
            if (badgeEl) badgeEl.textContent = 'Lớp 12';
        } else {
            document.body.classList.add('course-theme--grade11');
            if (badgeEl) badgeEl.textContent = 'Lớp 11';
        }

        const courseGearHTML = isEditModeActive
            ? `<button class="gear-btn course-gear-btn" data-course-id="${course.id}" style="display: inline-flex; margin-left: 8px;" title="Sửa thông tin khóa học"><i class="fa-solid fa-gear" style="font-size: 1.2rem;"></i></button>`
            : '';

        const syllabusTitleEl = document.getElementById('syllabusCourseTitle');
        if (syllabusTitleEl) {
            const quickSwitchHTML = (course.id === 1100 || course.id === 1200 || course.course_type === 'question_bank')
                ? `<span style="display:inline-flex; gap:6px; margin-left:12px; vertical-align:middle;">
                    <a href="course-detail.html?id=1100" style="font-size:0.78rem; padding:4px 10px; border-radius:999px; text-decoration:none; font-weight:700; ${course.id === 1100 ? 'background:#059669; color:#fff;' : 'background:#ECFDF5; color:#047857; border:1px solid #A7F3D0;'}">NHCH Toán 11</a>
                    <a href="course-detail.html?id=1200" style="font-size:0.78rem; padding:4px 10px; border-radius:999px; text-decoration:none; font-weight:700; ${course.id === 1200 ? 'background:#4F46E5; color:#fff;' : 'background:#EEF2FF; color:#4338CA; border:1px solid #C7D2FE;'}">NHCH Toán 12</a>
                   </span>`
                : '';
            syllabusTitleEl.innerHTML = `${course.title || 'Nội Dung Khóa Học'} ${courseGearHTML} ${quickSwitchHTML}`;
            const courseGear = syllabusTitleEl.querySelector('.course-gear-btn');
            if (courseGear) {
                courseGear.addEventListener('click', () => {
                    openQuickEditCourseModal(course.id);
                });
            }
        }

        if (introBox) {
            introBox.innerHTML = '';
        }
    }

    function getTagLabel(tag) {
        if (tag === 'grade11') return 'Toán Lớp 11';
        if (tag === 'grade12' || tag === 'thpt') return 'Toán Lớp 12';
        if (tag === 'grade10') return 'Lớp 9 lên 10';
        if (tag === 'dgnl') return 'Luyện ĐGNL HSA/APT';
        return 'Khóa học ôn thi';
    }

    function renderTargetAudience(audience) {
        const list = document.getElementById('targetAudienceList');
        if (!list || !audience) return;
        list.innerHTML = '';

        audience.forEach(item => {
            const li = document.createElement('li');
            li.innerHTML = `<i class="fa-solid fa-circle-check"></i> <span>${item}</span>`;
            list.appendChild(li);
        });
    }

    // Render Lộ trình học (3 cấp: Chương > Bài > Học liệu)
    function renderSyllabus(chapters, lessonsMap, materialsMap) {
        const accordion = document.getElementById('syllabusAccordion');
        if (!accordion) return;
        accordion.innerHTML = '';

        const metaEl = document.getElementById('syllabusCourseMeta');
        if (metaEl) {
            const totalLessons = chapters.reduce((sum, ch) => sum + (lessonsMap[ch.id] ? lessonsMap[ch.id].length : 0), 0);
            metaEl.textContent = `${chapters.length} chương • ${totalLessons} bài học`;
        }

        const syllabusAddChapterBtn = document.getElementById('syllabusAddChapterBtn');
        if (syllabusAddChapterBtn) {
            syllabusAddChapterBtn.style.display = isEditModeActive ? 'inline-flex' : 'none';
            syllabusAddChapterBtn.onclick = createChapterInline;
        }

        if (chapters.length === 0) {
            accordion.innerHTML = `
                <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    Chưa có chương học nào được tạo.
                    ${isEditModeActive ? `<button class="btn btn-primary" onclick="createChapterInline()" style="width: auto; margin-top: 12px; display: block; margin-left: auto; margin-right: auto;"><i class="fa-solid fa-plus"></i> Tạo chương đầu tiên</button>` : ''}
                </div>
            `;
            return;
        }

        chapters.forEach((chapter, index) => {
            const item = document.createElement('div');
            item.className = `accordion-item ${index === 0 ? 'active' : ''}`;
            item.setAttribute('data-id', chapter.id);
            
            const header = document.createElement('div');
            header.className = 'accordion-header';
            
            const chapterDragHTML = isEditModeActive
                ? `<i class="fa-solid fa-grip-vertical chapter-drag-handle" style="color: #94A3B8; cursor: grab; margin-right: 12px;" title="Kéo thả chương"></i>`
                : '';

            header.innerHTML = `
                <span style="display: flex; align-items: center; gap: 8px;">
                    ${chapterDragHTML}
                    ${chapter.title}
                    <button class="gear-btn chapter-gear-btn" data-chapter-id="${chapter.id}" style="display: ${isEditModeActive ? 'inline-flex' : 'none'};" title="Quản lý chương"><i class="fa-solid fa-gear"></i></button>
                </span>
                <i class="fa-solid fa-chevron-down chevron-icon"></i>
            `;
            item.appendChild(header);

            const content = document.createElement('div');
            content.className = 'accordion-content';
            if (index === 0) {
                content.style.maxHeight = '1200px'; 
            }

            const list = document.createElement('ul');
            list.className = 'lesson-list';

            const lessons = lessonsMap[chapter.id] || [];
            if (lessons.length > 0) {
                lessons.forEach(lesson => {
                    const li = document.createElement('li');
                    li.className = 'lesson-item';
                    li.setAttribute('data-id', lesson.id);

                    const lessonDragHTML = isEditModeActive
                        ? `<i class="fa-solid fa-grip-vertical drag-handle" style="color: #94A3B8; cursor: grab; margin-right: 8px;" title="Kéo thả bài"></i>`
                        : '';

                    const materials = materialsMap[lesson.id] || [];

                    // Tạo danh sách icon học liệu nhỏ tương ứng trong bài học này
                    let materialsIconsHTML = '';
                    if (materials.length > 0) {
                        materialsIconsHTML = `<div class="lesson-materials-icons" style="display: flex; align-items: center; gap: 8px; margin-right: 12px;">`;
                        materials.forEach(m => {
                            let iconClass = 'fa-solid fa-circle-play';
                            let mType = 'video';

                            if (m.type === 'pdf') {
                                iconClass = 'fa-solid fa-file-pdf';
                                mType = 'pdf';
                            } else if (m.type === 'text') {
                                iconClass = 'fa-solid fa-file-lines';
                                mType = 'text';
                            } else if (m.type === 'quiz') {
                                iconClass = 'fa-solid fa-square-poll-horizontal';
                                mType = 'quiz';
                            }

                            materialsIconsHTML += `
                                <span class="lesson-material-pill lesson-material-pill--${mType}"
                                      title="${m.title}"
                                      onclick="event.stopPropagation(); window.location.href='study.html?id=${currentCourseId}&lesson_id=${lesson.id}&material_id=${m.id}'">
                                    <i class="${iconClass}" aria-hidden="true"></i>
                                </span>
                            `;
                        });
                        materialsIconsHTML += `</div>`;
                    }

                    // Nút thao tác Admin (chỉ hiện khi bật chế độ sửa)
                    let actionsHTML = '';
                    if (isEditModeActive) {
                        actionsHTML = `
                            <div class="lesson-item-actions" style="margin-left: 12px; display: flex; gap: 8px;">
                                <button class="pencil-btn" data-lesson-id="${lesson.id}" style="display: inline-flex;" title="Sửa tên bài"><i class="fa-solid fa-pencil"></i></button>
                                <button class="gear-btn lesson-gear-btn" data-lesson-id="${lesson.id}" style="display: inline-flex;" title="Quản lý học liệu của bài"><i class="fa-solid fa-gear"></i></button>
                            </div>
                        `;
                    }

                    // Kiểm tra xem bài học có học liệu nào được đánh dấu học thử miễn phí không
                    const hasPreview = materials.some(m => m.is_preview);
                    let previewBadgeHTML = '';
                    if (hasPreview && !isEditModeActive) {
                        previewBadgeHTML = `<span class="lesson-preview-badge">Học thử</span>`;
                    }

                    // Tối ưu riêng cho Khóa học Ngân Hàng Câu Hỏi (course_type === 'question_bank')
                    const isBankCourse = currentCourse && (currentCourse.course_type === 'question_bank' || currentCourse.id == 1200 || currentCourse.id == 1100);

                    let bankTopicsHTML = '';
                    if (isBankCourse && materials.length > 0) {
                        bankTopicsHTML = `
                            <div class="bank-topics-list" style="padding: 10px 14px; margin: 4px 14px 12px 14px; background: #F8FAFC; border-radius: 12px; border: 1.5px solid #E2E8F0; display: flex; flex-direction: column; gap: 8px;">
                                <div style="font-size: 0.76rem; font-weight: 800; color: #4338CA; text-transform: uppercase; letter-spacing: 0.5px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px dashed #CBD5E1; padding-bottom: 6px;">
                                    <span><i class="fa-solid fa-shapes"></i> Danh sách Dạng toán (${materials.length} dạng)</span>
                                    <span style="font-size: 0.72rem; color: #64748B; font-weight: 600;">Mỗi dạng là 1 học liệu Quiz chứa câu hỏi</span>
                                </div>
                                ${(() => {
                                    let allFams = [];
                                    try { allFams = JSON.parse(localStorage.getItem('toansmart_question_families') || '[]'); } catch (e) {}
                                    const diffStyles = {
                                        'NB': 'background:#DCFCE7; color:#15803D; border:1px solid #BBF7D0;',
                                        'TH': 'background:#DBEAFE; color:#1D4ED8; border:1px solid #BFDBFE;',
                                        'VD': 'background:#FEF3C7; color:#92400E; border:1px solid #FDE68A;',
                                        'VDC': 'background:#FEE2E2; color:#B91C1C; border:1px solid #FECACA;'
                                    };
                                    return materials.map((m, mIdx) => {
                                        const present = new Set();
                                        try {
                                            const qs = JSON.parse(localStorage.getItem('toansmart_mq_' + m.id) || '[]');
                                            const masterIds = new Set();
                                            qs.forEach(q => {
                                                if (q.difficulty) present.add(String(q.difficulty).toUpperCase());
                                                if (q.id) masterIds.add(String(q.id));
                                            });
                                            allFams.forEach(v => {
                                                if (v.masterId && masterIds.has(String(v.masterId)) && v.difficulty) {
                                                    present.add(String(v.difficulty).toUpperCase());
                                                }
                                            });
                                        } catch (e) {}
                                        const lvlBadges = ['NB', 'TH', 'VD', 'VDC']
                                            .filter(lv => present.has(lv))
                                            .map(lv => `<span style="font-size:0.7rem; padding:1px 7px; border-radius:999px; font-weight:800; ${diffStyles[lv]}">${lv}</span>`)
                                            .join('');
                                        return `
                                    <div style="display: flex; justify-content: space-between; align-items: center; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px 12px; gap: 10px; flex-wrap: wrap;">
                                        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                            <span style="font-size: 0.74rem; background: #EEF2FF; color: #4F46E5; padding: 2px 8px; border-radius: 6px; font-weight: 800;">Dạng ${mIdx + 1}</span>
                                            ${lvlBadges}
                                            <span style="font-weight: 700; color: #1E293B; font-size: 0.88rem;">${m.title}</span>
                                        </div>
                                        <div style="display: flex; gap: 6px; align-items: center;">
                                            <a href="material-manage.html?id=${currentCourse.id}&lesson_id=${lesson.id}&material_id=${m.id}" class="btn" style="font-size: 0.76rem; padding: 4px 10px; background: #EEF2FF; color: #4338CA; border: 1px solid #C7D2FE; border-radius: 6px; text-decoration: none; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;" title="Biên soạn & Quản lý câu hỏi">
                                                <i class="fa-solid fa-layer-group"></i> Quản lý câu hỏi
                                            </a>
                                            <a href="study.html?id=${currentCourse.id}&lesson_id=${lesson.id}&material_id=${m.id}" class="btn" style="font-size: 0.76rem; padding: 4px 10px; background: #ECFDF5; color: #047857; border: 1px solid #A7F3D0; border-radius: 6px; text-decoration: none; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;" title="Làm bài thử dạng này">
                                                <i class="fa-solid fa-play"></i> Giải thử
                                            </a>
                                        </div>
                                    </div>
                                `;
                                    }).join('');
                                })()}
                            </div>
                        `;
                    }

                    li.innerHTML = `
                        <div class="lesson-row" style="display: flex; justify-content: space-between; align-items: center; padding: 5px 24px; cursor: pointer;" data-lesson-id="${lesson.id}">
                            <div class="lesson-left" style="display: flex; align-items: center; gap: 10px; flex-grow: 1;">
                                ${lessonDragHTML}
                                <i class="fa-solid ${isBankCourse ? 'fa-book-bookmark' : 'fa-folder-open'} lesson-icon" aria-hidden="true"></i>
                                <span class="lesson-title-text" style="font-weight: 600; color: var(--text-primary);">${lesson.title}</span>
                                ${previewBadgeHTML}
                            </div>
                            <div class="lesson-right" style="display: flex; align-items: center; gap: 12px;">
                                ${!isBankCourse ? materialsIconsHTML : `<span style="font-size: 0.76rem; font-weight: 700; color: #4F46E5; background: #EEF2FF; padding: 2px 10px; border-radius: 12px;">${materials.length} dạng toán</span>`}
                                ${isEditModeActive ? `
                                    <div class="materials-count-badge">
                                        ${materials.length} học liệu
                                    </div>
                                    ${actionsHTML}
                                ` : `
                                    <i class="fa-solid fa-angle-right" style="color: var(--text-secondary); opacity: 0.6; font-size: 0.85rem;"></i>
                                `}
                            </div>
                        </div>
                        ${bankTopicsHTML}
                    `;
                    list.appendChild(li);
                });
            } else {
                list.innerHTML = `<li class="lesson-item" style="color: var(--text-secondary); font-style: italic;">Chưa có bài học nào trong chương này.</li>`;
            }

            content.appendChild(list);
            item.appendChild(content);
            accordion.appendChild(item);
        });

        // Xử lý click chuyển sang trang chi tiết bài học (lesson.html)
        const lessonRows = accordion.querySelectorAll('.lesson-row');
        lessonRows.forEach(row => {
            row.addEventListener('click', (e) => {
                // Tránh điều hướng khi click vào các nút sửa của admin hoặc icon học liệu trực tiếp
                if (e.target.closest('.lesson-item-actions') || e.target.closest('.lesson-materials-icons') || e.target.closest('.bank-topics-list')) return;

                // Nếu là Khóa Ngân Hàng Câu Hỏi, click vào bài sẽ ẩn/hiện danh sách dạng toán của bài đó
                if (currentCourse && (currentCourse.course_type === 'question_bank' || currentCourse.id == 1200 || currentCourse.id == 1100)) {
                    const li = row.closest('.lesson-item');
                    const bList = li ? li.querySelector('.bank-topics-list') : null;
                    if (bList) {
                        bList.style.display = (bList.style.display === 'none') ? 'flex' : 'none';
                    }
                    return;
                }

                const lessonId = row.getAttribute('data-lesson-id');
                window.location.href = `lesson.html?id=${currentCourseId}&lesson_id=${lessonId}`;
            });
        });

        // Initialize click handlers
        setupAccordions();
        setupInlineGearListeners();
        initDragAndDropSorting();
    }

    function renderSidebar(course) {
        const sidebar = document.getElementById('courseSidebar');
        if (!sidebar) return;

        const priceFormatted = new Intl.NumberFormat('vi-VN').format(course.price || 0) + ' đ';
        
        let featuresHTML = '';
        const features = course.features || [
            { icon: "fa-regular fa-clock", text: `Thời lượng: ${course.duration}` },
            { icon: "fa-solid fa-book-open", text: "Tài liệu đặc quyền: Có (PDF tải về)" },
            { icon: "fa-solid fa-circle-play", text: "Học thử: Có (Bài 1 miễn phí)" },
            { icon: "fa-solid fa-shield-halved", text: "Cam kết chất lượng" }
        ];

        features.forEach(f => {
            featuresHTML += `<li><i class="${f.icon}"></i> <span>${f.text}</span></li>`;
        });

        let actionButtonHTML = '';
        let addChapterButtonHTML = '';

        if (isEditModeActive) {
            actionButtonHTML = `<button class="btn btn-primary w-100 btn-student-role" style="width: 100%;" id="viewAsStudentBtn"><i class="fa-solid fa-eye" style="margin-right: 6px;"></i> Xem với vai trò học sinh</button>`;
            addChapterButtonHTML = `<button class="btn btn-secondary w-100" id="sidebarAddChapterBtn" style="margin-top: 10px; width: 100%; font-weight: 600;"><i class="fa-solid fa-plus"></i> Thêm chương mới</button>`;
        } else {
            actionButtonHTML = `<button class="btn btn-primary w-100 course-register-btn" style="width: 100%;" data-title="${course.title}" data-price="${priceFormatted}">Đăng ký học ngay</button>`;
        }

        sidebar.innerHTML = `
            <div class="sidebar-img-placeholder">
                <img src="${course.image_url}" alt="${course.title}">
            </div>
            <div class="sidebar-price">${priceFormatted}<span>/ khóa</span></div>
            ${actionButtonHTML}
            ${addChapterButtonHTML}
            <ul class="sidebar-features">
                ${featuresHTML}
            </ul>
        `;

        const viewAsStudentBtn = sidebar.querySelector('#viewAsStudentBtn');
        if (viewAsStudentBtn && editModeToggle) {
            viewAsStudentBtn.addEventListener('click', () => {
                editModeToggle.checked = false;
                const event = new Event('change');
                editModeToggle.dispatchEvent(event);
            });
        }

        const sidebarAddChapterBtn = sidebar.querySelector('#sidebarAddChapterBtn');
        if (sidebarAddChapterBtn) {
            sidebarAddChapterBtn.onclick = createChapterInline;
        }
    }

    // 4. KÉO THẢ SẮP XẾP BẰNG SORTABLEJS
    function initDragAndDropSorting() {
        activeSortableInstances.forEach(inst => inst.destroy());
        activeSortableInstances = [];

        if (!isEditModeActive || typeof Sortable === 'undefined') return;

        const accordion = document.getElementById('syllabusAccordion');
        if (accordion) {
            try {
                const chapterSortable = new Sortable(accordion, {
                    animation: 150,
                    handle: '.chapter-drag-handle',
                    onEnd: async () => {
                        const items = accordion.querySelectorAll('.accordion-item');
                        const updates = [];
                        items.forEach((item, index) => {
                            const id = parseInt(item.getAttribute('data-id'));
                            updates.push({ id, order_index: index + 1 });
                        });
                        await saveNewChapterOrder(updates);
                    }
                });
                activeSortableInstances.push(chapterSortable);
            } catch (err) {
                console.error("Lỗi kéo thả chương:", err);
            }
        }

        const lessonLists = document.querySelectorAll('.lesson-list');
        lessonLists.forEach(listEl => {
            try {
                const lessonSortable = new Sortable(listEl, {
                    animation: 150,
                    handle: '.drag-handle',
                    onEnd: async () => {
                        const items = listEl.querySelectorAll('.lesson-item');
                        const updates = [];
                        items.forEach((item, index) => {
                            const id = parseInt(item.getAttribute('data-id'));
                            updates.push({ id, order_index: index + 1 });
                        });
                        await saveNewLessonOrder(updates);
                    }
                });
                activeSortableInstances.push(lessonSortable);
            } catch (err) {
                console.error("Lỗi kéo thả bài:", err);
            }
        });
    }

    async function saveNewChapterOrder(updates) {
        if (isOnline) {
            try {
                const promises = updates.map(u => 
                    supabaseClient.from('chapters').update({ order_index: u.order_index }).eq('id', u.id)
                );
                await Promise.all(promises);
            } catch (err) {
                console.error("Lỗi cập nhật thứ tự chương:", err);
                alert("Không thể lưu thứ tự chương.");
            }
        } else {
            updates.forEach(u => {
                const idx = dbChapters.findIndex(c => c.id == u.id);
                if (idx !== -1) dbChapters[idx].order_index = u.order_index;
            });
            localStorage.setItem('db_chapters', JSON.stringify(dbChapters));
        }
        loadOfflineData(currentCourseId);
    }

    async function saveNewLessonOrder(updates) {
        if (isOnline) {
            try {
                const promises = updates.map(u => 
                    supabaseClient.from('lessons').update({ order_index: u.order_index }).eq('id', u.id)
                );
                await Promise.all(promises);
            } catch (err) {
                console.error("Lỗi cập nhật thứ tự bài:", err);
                alert("Không thể lưu thứ tự bài.");
            }
        } else {
            updates.forEach(u => {
                const idx = dbLessons.findIndex(l => l.id == u.id);
                if (idx !== -1) dbLessons[idx].order_index = u.order_index;
            });
            localStorage.setItem('db_lessons', JSON.stringify(dbLessons));
        }
        loadOfflineData(currentCourseId);
    }

    // 5. INLINE GEAR LISTENERS & ACTION BARS
    function setupInlineGearListeners() {
        // Nút bánh răng chương
        const chapterGears = document.querySelectorAll('.chapter-gear-btn');
        chapterGears.forEach(gear => {
            gear.addEventListener('click', (e) => {
                e.stopPropagation();
                const chapterId = parseInt(gear.getAttribute('data-chapter-id'));
                toggleChapterInlineActionBar(gear, chapterId);
            });
        });

        // Nút hình cây bút (sửa tên bài / thuộc tính)
        const lessonPencils = document.querySelectorAll('.pencil-btn');
        lessonPencils.forEach(pencil => {
            pencil.addEventListener('click', (e) => {
                e.stopPropagation();
                const lessonId = parseInt(pencil.getAttribute('data-lesson-id'));
                openQuickEditLessonPropsModal(lessonId);
            });
        });

        // Nút hình bánh răng (quản lý học liệu con của bài)
        const lessonGears = document.querySelectorAll('.lesson-gear-btn');
        lessonGears.forEach(gear => {
            gear.addEventListener('click', (e) => {
                e.stopPropagation();
                const lessonId = parseInt(gear.getAttribute('data-lesson-id'));
                openManageLessonMaterialsModal(lessonId);
            });
        });
    }

    function toggleChapterInlineActionBar(gearElement, chapterId) {
        const accordionItem = gearElement.closest('.accordion-item');
        const existingBar = accordionItem.querySelector('.inline-action-bar');
        
        document.querySelectorAll('.inline-action-bar').forEach(b => b.remove());

        if (existingBar) return;

        const actionBar = document.createElement('div');
        actionBar.className = 'inline-action-bar';
        
        actionBar.innerHTML = `
            <span class="inline-action-label">CHƯƠNG:</span>
            <button class="inline-action-btn" id="inlineAddLesson"><i class="fa-solid fa-plus" style="color: var(--accent-color);"></i> Tạo bài mới</button>
            <button class="inline-action-btn" id="inlineRenameChapter"><i class="fa-solid fa-pen"></i> Sửa tên</button>
            <button class="inline-action-btn" id="inlineSortChapter"><i class="fa-solid fa-arrow-up-down-left-right" style="color: #F59E0B;"></i> Sắp xếp</button>
            <button class="inline-action-btn delete-btn" id="inlineDeleteChapter"><i class="fa-solid fa-trash" style="color: #EF4444;"></i> Xóa</button>
        `;

        const header = accordionItem.querySelector('.accordion-header');
        header.after(actionBar);
        
        const content = accordionItem.querySelector('.accordion-content');
        if (accordionItem.classList.contains('active')) {
            content.style.maxHeight = content.scrollHeight + 100 + 'px';
        }

        document.getElementById('inlineAddLesson').onclick = () => createLessonInline(chapterId);
        document.getElementById('inlineRenameChapter').onclick = () => renameChapterInline(chapterId);
        document.getElementById('inlineSortChapter').onclick = () => sortChapterInline(chapterId);
        document.getElementById('inlineDeleteChapter').onclick = () => deleteChapterInline(chapterId);
    }

    // 6. INLINE ACTIONS
    async function createChapterInline() {
        const title = prompt("Nhập tên chương học mới:");
        if (!title || !title.trim()) return;

        const order_index = currentChapters.length > 0 
            ? Math.max(...currentChapters.map(c => c.order_index)) + 1 
            : 1;

        const chapterData = { course_id: currentCourseId, title: title.trim(), order_index };

        if (isOnline) {
            try {
                const { error } = await supabaseClient.from('chapters').insert([chapterData]);
                if (error) throw error;
            } catch (err) {
                alert("Lỗi tạo chương: " + err.message);
                return;
            }
        } else {
            const newId = dbChapters.length > 0 ? Math.max(...dbChapters.map(c => c.id)) + 1 : 101;
            dbChapters.push({ id: newId, ...chapterData });
            localStorage.setItem('db_chapters', JSON.stringify(dbChapters));
        }

        alert("Đã tạo chương thành công!");
        await loadCourseDetails(currentCourseId);
    }
    window.createChapterInline = createChapterInline;

    async function renameChapterInline(chapterId) {
        const chapter = currentChapters.find(c => c.id == chapterId);
        if (!chapter) return;

        const newTitle = prompt("Sửa tên chương học:", chapter.title);
        if (newTitle === null || !newTitle.trim() || newTitle.trim() === chapter.title) return;

        if (isOnline) {
            try {
                const { error } = await supabaseClient.from('chapters').update({ title: newTitle.trim() }).eq('id', chapterId);
                if (error) throw error;
            } catch (err) {
                alert("Lỗi sửa tên chương: " + err.message);
                return;
            }
        } else {
            const idx = dbChapters.findIndex(c => c.id == chapterId);
            if (idx !== -1) {
                dbChapters[idx].title = newTitle.trim();
                localStorage.setItem('db_chapters', JSON.stringify(dbChapters));
            }
        }
        await loadCourseDetails(currentCourseId);
    }

    async function sortChapterInline(chapterId) {
        const chapter = currentChapters.find(c => c.id == chapterId);
        if (!chapter) return;

        const newOrder = prompt("Nhập số thứ tự hiển thị của chương:", chapter.order_index);
        if (newOrder === null || isNaN(newOrder) || parseInt(newOrder) === chapter.order_index) return;

        if (isOnline) {
            try {
                const { error } = await supabaseClient.from('chapters').update({ order_index: parseInt(newOrder) }).eq('id', chapterId);
                if (error) throw error;
            } catch (err) {
                alert("Lỗi sắp xếp: " + err.message);
                return;
            }
        } else {
            const idx = dbChapters.findIndex(c => c.id == chapterId);
            if (idx !== -1) {
                dbChapters[idx].order_index = parseInt(newOrder);
                localStorage.setItem('db_chapters', JSON.stringify(dbChapters));
            }
        }
        await loadCourseDetails(currentCourseId);
    }

    async function deleteChapterInline(chapterId) {
        if (!confirm("Thầy chắc chắn muốn xóa chương này chứ?")) return;

        if (isOnline) {
            try {
                const { error } = await supabaseClient.from('chapters').delete().eq('id', chapterId);
                if (error) throw error;
            } catch (err) {
                alert("Lỗi xóa chương: " + err.message);
                return;
            }
        } else {
            dbChapters = dbChapters.filter(c => c.id != chapterId);
            dbLessons = dbLessons.filter(l => l.chapter_id != chapterId);
            localStorage.setItem('db_chapters', JSON.stringify(dbChapters));
            localStorage.setItem('db_lessons', JSON.stringify(dbLessons));
        }
        await loadCourseDetails(currentCourseId);
    }

    // Tạo nhanh bài học mới trong chương
    async function createLessonInline(chapterId) {
        const title = prompt("Nhập tên bài học mới:");
        if (!title || !title.trim()) return;

        const existingLessons = currentLessonsMap[chapterId] || [];
        const nextOrderIndex = existingLessons.length > 0 
            ? Math.max(...existingLessons.map(l => l.order_index)) + 1 
            : 1;

        const lessonData = { chapter_id: chapterId, title: title.trim(), order_index: nextOrderIndex };

        if (isOnline) {
            try {
                const { error } = await supabaseClient.from('lessons').insert([lessonData]);
                if (error) throw error;
            } catch (err) {
                alert("Lỗi tạo bài: " + err.message);
                return;
            }
        } else {
            const newId = dbLessons.length > 0 ? Math.max(...dbLessons.map(l => l.id)) + 1 : 1001;
            dbLessons.push({ id: newId, ...lessonData });
            localStorage.setItem('db_lessons', JSON.stringify(dbLessons));
        }

        alert("Tạo bài học mới thành công!");
        await loadCourseDetails(currentCourseId);
    }

    // 7. QUICK EDIT MODALS MANAGER
    const quickEditModal = document.getElementById('quickEditModal');
    const quickEditModalClose = document.getElementById('quickEditModalClose');
    const quickEditCancelBtn = document.getElementById('quickEditCancelBtn');
    const quickEditModalTitle = document.getElementById('quickEditModalTitle');
    const quickEditFields = document.getElementById('quickEditFields');
    const quickEditForm = document.getElementById('quickEditForm');

    // MODAL 1: Sửa thuộc tính bài (Pencil Click)
    function openQuickEditLessonPropsModal(lessonId) {
        currentModalAction = 'edit_lesson_props';
        currentModalTargetId = lessonId;
        quickEditModalTitle.textContent = "Chỉnh sửa tên Bài học";

        let lesson = null;
        if (isOnline) {
            for (let chId in currentLessonsMap) {
                const found = currentLessonsMap[chId].find(l => l.id == lessonId);
                if (found) { lesson = found; break; }
            }
        } else {
            lesson = dbLessons.find(l => l.id == lessonId);
        }

        if (!lesson) return;

        quickEditFields.innerHTML = `
            <div class="form-group">
                <label class="form-label">Tên Bài học</label>
                <input type="text" id="inline_l_title" class="form-control" value="${lesson.title}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Thứ tự hiển thị (Order Index)</label>
                <input type="number" id="inline_l_order" class="form-control" value="${lesson.order_index || 1}" required>
            </div>
            <div style="margin-top: 20px; border-top: 1px dashed var(--card-border); padding-top: 16px;">
                <button type="button" class="btn btn-danger" onclick="deleteLessonInline(${lesson.id})" style="width: auto;"><i class="fa-solid fa-trash"></i> Xóa Bài học này</button>
            </div>
        `;

        quickEditModal.classList.add('active');
    }

    // MODAL 2: Sửa thông tin khóa học (Gear click của Course)
    function openQuickEditCourseModal(courseId) {
        currentModalAction = 'edit_course';
        currentModalTargetId = courseId;
        quickEditModalTitle.textContent = "Chỉnh sửa thông tin khóa học";

        const course = currentCourse;
        if (!course) return;

        quickEditFields.innerHTML = `
            <div class="form-group">
                <label class="form-label">Tên khóa học</label>
                <input type="text" id="inline_c_title" class="form-control" value="${course.title}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Học phí (VND)</label>
                <input type="number" id="inline_c_price" class="form-control" value="${course.price}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Thời lượng hiển thị</label>
                <input type="text" id="inline_c_duration" class="form-control" value="${course.duration || ''}" placeholder="Ví dụ: 6 tháng (72 buổi)" required>
            </div>
            <div class="form-group">
                <label class="form-label">Đường dẫn ảnh bìa (Image URL)</label>
                <input type="text" id="inline_c_image" class="form-control" value="${course.image_url || ''}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Mô tả khóa học</label>
                <textarea id="inline_c_desc" class="form-control" style="height: 100px;" required>${course.description || ''}</textarea>
            </div>
        `;

        quickEditModal.classList.add('active');
    }

    // MODAL 3: Quản lý học liệu con (Gear click của Lesson)
    let selectedMaterialId = null;

    function openManageLessonMaterialsModal(lessonId) {
        currentModalAction = 'manage_lesson_materials';
        currentModalTargetId = lessonId;
        quickEditModalTitle.textContent = "Quản lý Học liệu";
        selectedMaterialId = null;

        // Vẽ danh sách học liệu hiện tại và form phụ
        quickEditFields.innerHTML = `
            <div style="margin-bottom: 20px;">
                <label class="form-label" style="font-weight: 700;">Học liệu hiện tại của Bài:</label>
                <div id="materialListContainer" style="display: flex; flex-direction: column; gap: 8px; max-height: 200px; overflow-y: auto; border: 1px solid var(--card-border); padding: 8px; border-radius: 8px; background: #F8FAFC;">
                    <!-- Sẽ được điền bằng JS -->
                </div>
                <button type="button" class="btn btn-secondary" id="addNewMaterialBtn" style="margin-top: 10px; width: auto; font-size: 0.85rem; padding: 6px 12px;"><i class="fa-solid fa-plus"></i> Thêm học liệu mới</button>
            </div>
            
            <div id="materialEditDetailsForm" style="display: none; border-top: 1px dashed var(--card-border); padding-top: 16px; margin-top: 16px;">
                <h4 id="materialFormTitle" style="font-size: 0.95rem; font-weight: 700; margin-bottom: 12px; color: var(--accent-color);">Sửa Học Liệu</h4>
                <div class="form-group">
                    <label class="form-label">Tiêu đề học liệu</label>
                    <input type="text" id="m_title" class="form-control" placeholder="Ví dụ: Video ôn tập chuyên đề">
                </div>
                <div class="form-group">
                    <label class="form-label">Loại học liệu</label>
                    <select id="m_type" class="form-control">
                        <option value="video">🎥 Video bài giảng</option>
                        <option value="pdf">📄 Tài liệu PDF</option>
                        <option value="text">✍️ Bài viết (Lý thuyết)</option>
                        <option value="quiz">📝 Luyện tập trắc nghiệm</option>
                    </select>
                </div>
                <div class="form-group" id="m_url_group">
                    <label class="form-label">URL (Link nhúng YouTube hoặc Link file PDF)</label>
                    <input type="text" id="m_url" class="form-control" placeholder="https://...">
                </div>

                <!-- Bộ soạn thảo câu hỏi trắc nghiệm trực quan cho Admin -->
                <div class="form-group" id="m_quiz_builder_group" style="display: none; border: 1px solid var(--card-border); padding: 12px; border-radius: 8px; background: #F8FAFC; margin-bottom: 12px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                        <label class="form-label" style="font-weight: 700; color: var(--accent-color); margin: 0;"><i class="fa-solid fa-list-check"></i> Soạn thảo câu hỏi trắc nghiệm (Trực quan)</label>
                        <button type="button" class="btn btn-primary" id="addQuizQuestionBtn" style="font-size: 0.75rem; padding: 4px 10px; width: auto;"><i class="fa-solid fa-plus"></i> Thêm câu hỏi</button>
                    </div>
                    <div id="quizQuestionsContainer" style="display: flex; flex-direction: column; gap: 12px; max-height: 350px; overflow-y: auto; padding-right: 4px;">
                        <!-- Sẽ được điền động bằng JS -->
                    </div>
                </div>

                <div class="form-group" id="m_content_group" style="display: none;">
                    <label class="form-label">Nội dung lý thuyết (Hỗ trợ HTML hoặc JSON thô)</label>
                    <textarea id="m_content" class="form-control" style="height: 100px;" placeholder="<p>Nhập văn bản bài học tại đây...</p>"></textarea>
                </div>
                <div class="form-group" style="display: flex; align-items: center; gap: 8px; margin-top: 10px;">
                    <input type="checkbox" id="m_preview" style="width: 18px; height: 18px; cursor: pointer;">
                    <label for="m_preview" style="cursor: pointer; font-weight: 500; font-size: 0.9rem;">Học thử miễn phí</label>
                </div>
                <div class="form-group">
                    <label class="form-label">Thứ tự hiển thị (Order Index)</label>
                    <input type="number" id="m_order" class="form-control" value="1">
                </div>
                <div style="display: flex; gap: 10px; margin-top: 16px;">
                    <button type="button" class="btn btn-primary" id="saveMaterialSubBtn" style="width: auto; padding: 6px 12px; font-size: 0.85rem;">Lưu học liệu</button>
                    <button type="button" class="btn btn-danger" id="deleteMaterialSubBtn" style="width: auto; padding: 6px 12px; font-size: 0.85rem; display: none;">Xóa học liệu</button>
                    <button type="button" class="btn btn-secondary" id="cancelMaterialSubBtn" style="width: auto; padding: 6px 12px; font-size: 0.85rem;">Đóng</button>
                </div>
            </div>
        `;

        refreshMaterialList(lessonId);

        // Đăng ký sự kiện
        document.getElementById('addNewMaterialBtn').onclick = () => showMaterialDetailsForm(null, lessonId);
        document.getElementById('cancelMaterialSubBtn').onclick = () => hideMaterialDetailsForm();
        document.getElementById('saveMaterialSubBtn').onclick = () => saveMaterialSubForm(lessonId);
        document.getElementById('deleteMaterialSubBtn').onclick = () => deleteMaterialSubForm(lessonId);

        // Chuyển loại học liệu để hiện/ẩn URL vs Content
        const mTypeSelect = document.getElementById('m_type');
        if (mTypeSelect) {
            mTypeSelect.onchange = (e) => {
                const type = e.target.value;
                document.getElementById('m_url_group').style.display = (type === 'video' || type === 'pdf') ? 'block' : 'none';
                document.getElementById('m_content_group').style.display = (type === 'text' || type === 'quiz') ? 'block' : 'none';
                
                const mContentLabel = document.querySelector('#m_content_group .form-label');
                const mContentArea = document.getElementById('m_content');
                if (type === 'quiz') {
                    if (mContentLabel) mContentLabel.innerHTML = 'Danh sách câu hỏi trắc nghiệm (Định dạng JSON có hỗ trợ công thức Toán KaTeX)';
                    if (mContentArea) mContentArea.placeholder = '[\n  {\n    "question": "Tìm khoảng đồng biến của hàm số $y = x^3 - 3x$.",\n    "options": ["A. $(-\\infty; -1)$", "B. $(-1; 1)$", "C. $(1; +\\infty)$", "D. $(-\\infty; -1) \\cup (1; +\\infty)$"],\n    "correct_option": 0,\n    "explanation": "Ta có $y\' = 3x^2 - 3 > 0 \\Leftrightarrow x < -1$ hoặc $x > 1$."\n  }\n]';
                } else {
                    if (mContentLabel) mContentLabel.innerHTML = 'Nội dung lý thuyết (Hỗ trợ HTML)';
                    if (mContentArea) mContentArea.placeholder = '<p>Nhập văn bản bài học tại đây...</p>';
                }
            };
        }

        quickEditModal.classList.add('active');
    }

    function refreshMaterialList(lessonId) {
        const container = document.getElementById('materialListContainer');
        if (!container) return;

        const materials = currentMaterialsMap[lessonId] || [];
        container.innerHTML = '';

        if (materials.length === 0) {
            container.innerHTML = `<div style="padding: 12px; color: var(--text-secondary); text-style: italic; text-align: center; font-size: 0.85rem;">Chưa có học liệu con nào. Nhấp nút Thêm để bắt đầu!</div>`;
            return;
        }

        materials.forEach(m => {
            const div = document.createElement('div');
            div.className = 'material-sortable-item';
            div.setAttribute('data-id', m.id);
            div.style.display = 'flex';
            div.style.justify = 'space-between';
            div.style.alignItems = 'center';
            div.style.padding = '8px 12px';
            div.style.background = '#FFFFFF';
            div.style.border = '1px solid var(--card-border)';
            div.style.borderRadius = '6px';
            div.style.cursor = 'pointer';
            div.style.marginBottom = '4px';

            let typeIcon = '🎥';
            if (m.type === 'pdf') typeIcon = '📄';
            else if (m.type === 'text') typeIcon = '✍️';
            else if (m.type === 'quiz') typeIcon = '📝';

            div.innerHTML = `
                <div style="display: flex; align-items: center; gap: 8px; flex-grow: 1;">
                    <i class="fa-solid fa-grip-vertical material-drag-handle" style="color: #94A3B8; cursor: grab; padding: 4px;" title="Kéo thả sắp xếp"></i>
                    <span style="font-size: 0.85rem; font-weight: 500;">${typeIcon} ${m.title} ${m.is_preview ? '<b>(Thử)</b>' : ''}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 6px;">
                    <i class="fa-solid fa-pen-to-square edit-material-pencil" style="color: var(--accent-color); font-size: 0.85rem; padding: 4px;" title="Sửa tên & học thử"></i>
                    <i class="fa-solid fa-gear manage-material-gear" style="color: var(--accent-color); font-size: 0.85rem; padding: 4px;" title="Quản lý nội dung học liệu"></i>
                </div>
            `;
            
            div.onclick = (e) => {
                if (e.target.closest('.material-drag-handle')) return;
                if (e.target.closest('.manage-material-gear')) {
                    window.location.href = `material-manage.html?id=${currentCourseId}&lesson_id=${lessonId}&material_id=${m.id}&from=course-detail`;
                    return;
                }
                showMaterialDetailsForm(m, lessonId);
            };
            
            container.appendChild(div);
        });

        // Khởi tạo SortableJS cho danh sách học liệu con
                if (typeof Sortable !== 'undefined') {
            Sortable.create(container, {
                handle: '.material-drag-handle',
                animation: 150,
                onEnd: async function (evt) {
                    const divList = container.querySelectorAll('.material-sortable-item');
                    const newOrderIds = Array.from(divList).map(el => parseInt(el.getAttribute('data-id')));
                    
                    const lessonMaterials = currentMaterialsMap[lessonId] || [];
                    
                    // Cập nhật order_index mới dựa trên vị trí sau kéo thả
                    newOrderIds.forEach((id, index) => {
                        const material = lessonMaterials.find(item => item.id === id);
                        if (material) {
                            material.order_index = index + 1;
                        }
                    });
                    
                    // Sắp xếp lại mảng local theo order_index mới
                    lessonMaterials.sort((a, b) => a.order_index - b.order_index);
                    
                    // Lưu dữ liệu sắp xếp mới
                    const isOnline = (typeof supabaseClient !== 'undefined' && supabaseClient !== null);
                    if (isOnline) {
                        try {
                            for (let i = 0; i < lessonMaterials.length; i++) {
                                const m = lessonMaterials[i];
                                await supabaseClient
                                    .from('materials')
                                    .update({ order_index: m.order_index })
                                    .eq('id', m.id);
                            }
                        } catch (err) {
                            console.error("Lỗi cập nhật thứ tự học liệu lên Supabase:", err);
                        }
                    } else {
                        const dbMaterials = JSON.parse(localStorage.getItem('db_materials')) || [];
                        lessonMaterials.forEach(m => {
                            const dbM = dbMaterials.find(item => item.id === m.id);
                            if (dbM) {
                                dbM.order_index = m.order_index;
                            }
                        });
                        localStorage.setItem('db_materials', JSON.stringify(dbMaterials));
                    }
                    
                    // Vẽ lại giao diện lộ trình học bên ngoài để cập nhật vị trí icon tức thì
                    renderSyllabus(currentChapters, currentLessonsMap, currentMaterialsMap);
                }
            });
        }

        // Chuyển loại học liệu để hiện/ẩn URL vs Content vs Quiz Builder
        const mTypeSelect = document.getElementById('m_type');
        if (mTypeSelect) {
            mTypeSelect.onchange = (e) => {
                const type = e.target.value;
                const urlGroup = document.getElementById('m_url_group');
                const contentGroup = document.getElementById('m_content_group');
                const quizGroup = document.getElementById('m_quiz_builder_group');

                if (urlGroup) urlGroup.style.display = (type === 'video' || type === 'pdf') ? 'block' : 'none';
                if (contentGroup) contentGroup.style.display = (type === 'text') ? 'block' : 'none';
                if (quizGroup) quizGroup.style.display = (type === 'quiz') ? 'block' : 'none';
            };
        }

        // Đăng ký sự kiện nút thêm câu hỏi trắc nghiệm trực quan
        const addQBtn = document.getElementById('addQuizQuestionBtn');
        if (addQBtn) {
            addQBtn.onclick = () => {
                window.currentAdminQuizQuestions.push({
                    id: window.currentAdminQuizQuestions.length + 1,
                    question: "",
                    options: ["A. ", "B. ", "C. ", "D. "],
                    correct_option: 0,
                    explanation: ""
                });
                renderVisualQuizBuilder();
            };
        }

        quickEditModal.classList.add('active');
    }

    // Biến lưu trữ tạm các câu hỏi khi Admin sửa Quiz
    window.currentAdminQuizQuestions = [];

    // Render bộ soạn thảo câu hỏi trực quan cho Admin
    function renderVisualQuizBuilder() {
        const container = document.getElementById('quizQuestionsContainer');
        if (!container) return;
        container.innerHTML = '';

        const questions = window.currentAdminQuizQuestions;
        if (!questions || questions.length === 0) {
            container.innerHTML = `<div style="text-align: center; color: var(--text-secondary); font-style: italic; font-size: 0.85rem; padding: 12px;">Chưa có câu hỏi nào. Nhấp nút "+ Thêm câu hỏi" ở trên để tạo đề!</div>`;
            return;
        }

        questions.forEach((q, idx) => {
            const card = document.createElement('div');
            card.style.background = '#FFFFFF';
            card.style.border = '1px solid var(--card-border)';
            card.style.borderRadius = '8px';
            card.style.padding = '10px';
            card.style.marginBottom = '8px';
            card.className = 'admin-quiz-question-card';

            const opts = q.options || ["A. ", "B. ", "C. ", "D. "];
            const correctOpt = q.correct_option !== undefined ? q.correct_option : 0;

            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                    <span style="font-weight: 700; font-size: 0.85rem; color: var(--accent-color);">Câu ${idx + 1}</span>
                    <button type="button" class="btn btn-danger" onclick="removeAdminQuizQuestion(${idx})" style="font-size: 0.7rem; padding: 2px 6px; width: auto;" title="Xóa câu này"><i class="fa-solid fa-trash"></i> Xóa</button>
                </div>
                <div style="margin-bottom: 6px;">
                    <input type="text" class="form-control q-title-input" value="${(q.question || '').replace(/"/g, '&quot;')}" placeholder="Nội dung câu hỏi (VD: Cho hàm số $y = f(x)$...)" style="font-size: 0.85rem; padding: 4px 8px;">
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin-bottom: 6px;">
                    <input type="text" class="form-control q-opt-0" value="${(opts[0] || 'A. ').replace(/"/g, '&quot;')}" placeholder="Đáp án A" style="font-size: 0.8rem; padding: 4px 8px;">
                    <input type="text" class="form-control q-opt-1" value="${(opts[1] || 'B. ').replace(/"/g, '&quot;')}" placeholder="Đáp án B" style="font-size: 0.8rem; padding: 4px 8px;">
                    <input type="text" class="form-control q-opt-2" value="${(opts[2] || 'C. ').replace(/"/g, '&quot;')}" placeholder="Đáp án C" style="font-size: 0.8rem; padding: 4px 8px;">
                    <input type="text" class="form-control q-opt-3" value="${(opts[3] || 'D. ').replace(/"/g, '&quot;')}" placeholder="Đáp án D" style="font-size: 0.8rem; padding: 4px 8px;">
                </div>
                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
                    <label style="font-size: 0.8rem; font-weight: 600;">Đáp án đúng:</label>
                    <select class="form-control q-correct-select" style="width: auto; font-size: 0.8rem; padding: 2px 8px;">
                        <option value="0" ${correctOpt === 0 ? 'selected' : ''}>Đáp án A</option>
                        <option value="1" ${correctOpt === 1 ? 'selected' : ''}>Đáp án B</option>
                        <option value="2" ${correctOpt === 2 ? 'selected' : ''}>Đáp án C</option>
                        <option value="3" ${correctOpt === 3 ? 'selected' : ''}>Đáp án D</option>
                    </select>
                </div>
                <div>
                    <input type="text" class="form-control q-exp-input" value="${(q.explanation || '').replace(/"/g, '&quot;')}" placeholder="Hướng dẫn giải chi tiết (Hỗ trợ công thức KaTeX)..." style="font-size: 0.8rem; padding: 4px 8px;">
                </div>
            `;
            container.appendChild(card);
        });
    }

    // Xóa câu hỏi khỏi Visual Builder
    window.removeAdminQuizQuestion = function(idx) {
        window.currentAdminQuizQuestions.splice(idx, 1);
        renderVisualQuizBuilder();
    };

    function showMaterialDetailsForm(material, lessonId) {
        const formDiv = document.getElementById('materialEditDetailsForm');
        const formTitle = document.getElementById('materialFormTitle');
        const deleteBtn = document.getElementById('deleteMaterialSubBtn');
        if (!formDiv) return;

        formDiv.style.display = 'block';

        if (material) {
            selectedMaterialId = material.id;
            formTitle.textContent = "Sửa Học Liệu";
            deleteBtn.style.display = 'inline-flex';

            document.getElementById('m_title').value = material.title;
            document.getElementById('m_type').value = material.type;
            document.getElementById('m_url').value = material.url || '';
            document.getElementById('m_content').value = material.content || '';
            document.getElementById('m_preview').checked = material.is_preview;
            document.getElementById('m_order').value = material.order_index;

            // Load danh sách câu hỏi vào Visual Builder nếu là Quiz
            if (material.type === 'quiz' && material.content) {
                try {
                    window.currentAdminQuizQuestions = JSON.parse(material.content);
                } catch (e) {
                    window.currentAdminQuizQuestions = [];
                }
            } else {
                window.currentAdminQuizQuestions = [];
            }

            renderVisualQuizBuilder();

            // Trigger change type
            const event = new Event('change');
            document.getElementById('m_type').dispatchEvent(event);
        } else {
            selectedMaterialId = null;
            formTitle.textContent = "Thêm Học Liệu Mới";
            deleteBtn.style.display = 'none';

            // Giá trị mặc định
            document.getElementById('m_title').value = '';
            document.getElementById('m_type').value = 'video';
            document.getElementById('m_url').value = '';
            document.getElementById('m_content').value = '';
            document.getElementById('m_preview').checked = false;
            
            const materials = currentMaterialsMap[lessonId] || [];
            const nextOrder = materials.length > 0 ? Math.max(...materials.map(m => m.order_index)) + 1 : 1;
            document.getElementById('m_order').value = nextOrder;

            const event = new Event('change');
            document.getElementById('m_type').dispatchEvent(event);
        }
    }

    function hideMaterialDetailsForm() {
        const formDiv = document.getElementById('materialEditDetailsForm');
        if (formDiv) formDiv.style.display = 'none';
        selectedMaterialId = null;
    }

    async function saveMaterialSubForm(lessonId) {
        const title = document.getElementById('m_title').value.trim();
        const type = document.getElementById('m_type').value;
        const url = document.getElementById('m_url').value.trim();
        let content = document.getElementById('m_content').value.trim();
        const is_preview = document.getElementById('m_preview').checked;
        const order_index = parseInt(document.getElementById('m_order').value) || 1;

        if (!title) {
            alert("Vui lòng nhập tiêu đề học liệu!");
            return;
        }

        // Nếu là loại trắc nghiệm, gom toàn bộ dữ liệu từ Visual Builder thành JSON
        if (type === 'quiz') {
            const cards = document.querySelectorAll('.admin-quiz-question-card');
            if (cards.length > 0) {
                const questionsList = [];
                cards.forEach((card, idx) => {
                    const qTitle = card.querySelector('.q-title-input').value.trim();
                    const opt0 = card.querySelector('.q-opt-0').value.trim();
                    const opt1 = card.querySelector('.q-opt-1').value.trim();
                    const opt2 = card.querySelector('.q-opt-2').value.trim();
                    const opt3 = card.querySelector('.q-opt-3').value.trim();
                    const correctOpt = parseInt(card.querySelector('.q-correct-select').value) || 0;
                    const expText = card.querySelector('.q-exp-input').value.trim();

                    if (qTitle) {
                        questionsList.push({
                            id: idx + 1,
                            question: qTitle,
                            options: [opt0, opt1, opt2, opt3],
                            correct_option: correctOpt,
                            explanation: expText
                        });
                    }
                });
                if (questionsList.length > 0) {
                    content = JSON.stringify(questionsList, null, 2);
                }
            }
        }

        const materialData = { lesson_id: lessonId, title, type, url, content, is_preview, order_index };

        if (selectedMaterialId) {
            // Update
            if (isOnline) {
                try {
                    const { error } = await supabaseClient.from('materials').update(materialData).eq('id', selectedMaterialId);
                    if (error) throw error;
                } catch (err) {
                    alert("Lỗi cập nhật học liệu: " + err.message);
                    return;
                }
            } else {
                const idx = dbMaterials.findIndex(m => m.id == selectedMaterialId);
                if (idx !== -1) {
                    dbMaterials[idx] = { id: selectedMaterialId, ...materialData };
                    localStorage.setItem('db_materials', JSON.stringify(dbMaterials));
                }
            }
            alert("Cập nhật học liệu thành công!");
        } else {
            // Create
            if (isOnline) {
                try {
                    const { error } = await supabaseClient.from('materials').insert([materialData]);
                    if (error) throw error;
                } catch (err) {
                    alert("Lỗi tạo học liệu: " + err.message);
                    return;
                }
            } else {
                const newId = dbMaterials.length > 0 ? Math.max(...dbMaterials.map(m => m.id)) + 1 : 10001;
                dbMaterials.push({ id: newId, ...materialData });
                localStorage.setItem('db_materials', JSON.stringify(dbMaterials));
            }
            alert("Thêm học liệu mới thành công!");
        }

        hideMaterialDetailsForm();
        // Load lại bộ nhớ đệm
        if (!isOnline) loadOfflineData(currentCourseId);
        else await loadCourseDetails(currentCourseId);
        
        refreshMaterialList(lessonId);
    }

    async function deleteMaterialSubForm(lessonId) {
        if (!selectedMaterialId) return;
        if (!confirm("Thầy chắc chắn muốn xóa học liệu này chứ?")) return;

        if (isOnline) {
            try {
                const { error } = await supabaseClient.from('materials').delete().eq('id', selectedMaterialId);
                if (error) throw error;
            } catch (err) {
                alert("Lỗi khi xóa: " + err.message);
                return;
            }
        } else {
            dbMaterials = dbMaterials.filter(m => m.id != selectedMaterialId);
            localStorage.setItem('db_materials', JSON.stringify(dbMaterials));
        }

        alert("Đã xóa học liệu!");
        hideMaterialDetailsForm();
        if (!isOnline) loadOfflineData(currentCourseId);
        else await loadCourseDetails(currentCourseId);
        
        refreshMaterialList(lessonId);
    }

    function closeQuickEditModal() {
        quickEditModal.classList.remove('active');
        quickEditForm.reset();
        currentModalAction = '';
        currentModalTargetId = null;
    }

    if (quickEditModalClose) quickEditModalClose.onclick = closeQuickEditModal;
    if (quickEditCancelBtn) quickEditCancelBtn.onclick = closeQuickEditModal;

    // Submit Modal Form (Chỉ xử lý lưu cho Course và Lesson Props, còn Học liệu được lưu tức thời)
    if (quickEditForm) {
        quickEditForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            if (currentModalAction === 'manage_lesson_materials') {
                closeQuickEditModal();
                await loadCourseDetails(currentCourseId);
                return;
            }

            if (currentModalAction === 'edit_course') {
                const courseId = currentModalTargetId;
                const title = document.getElementById('inline_c_title').value.trim();
                const price = parseInt(document.getElementById('inline_c_price').value);
                const duration = document.getElementById('inline_c_duration').value.trim();
                const image_url = document.getElementById('inline_c_image').value.trim();
                const description = document.getElementById('inline_c_desc').value.trim();

                const courseUpdateData = { title, price, duration, image_url, description };

                if (isOnline) {
                    try {
                        const { error } = await supabaseClient.from('courses').update(courseUpdateData).eq('id', courseId);
                        if (error) throw error;
                    } catch (err) {
                        alert("Lỗi lưu thông tin khóa học: " + err.message);
                        return;
                    }
                } else {
                    const idx = dbCourses.findIndex(c => c.id == courseId);
                    if (idx !== -1) {
                        dbCourses[idx] = { ...dbCourses[idx], ...courseUpdateData };
                        localStorage.setItem('db_courses', JSON.stringify(dbCourses));
                    }
                }
                alert("Đã cập nhật thông tin khóa học!");
            } 
            else if (currentModalAction === 'edit_lesson_props') {
                const lessonId = currentModalTargetId;
                const title = document.getElementById('inline_l_title').value.trim();
                const order_index = parseInt(document.getElementById('inline_l_order').value);

                const lessonData = { title, order_index };

                if (isOnline) {
                    try {
                        const { error } = await supabaseClient.from('lessons').update(lessonData).eq('id', lessonId);
                        if (error) throw error;
                    } catch (err) {
                        alert("Lỗi lưu bài học: " + err.message);
                        return;
                    }
                } else {
                    const idx = dbLessons.findIndex(l => l.id == lessonId);
                    if (idx !== -1) {
                        dbLessons[idx].title = title;
                        dbLessons[idx].order_index = order_index;
                        localStorage.setItem('db_lessons', JSON.stringify(dbLessons));
                    }
                }
                alert("Lưu thay đổi bài học thành công!");
            }

            closeQuickEditModal();
            await loadCourseDetails(currentCourseId);
        });
    }

    // Xóa Bài học
    async function deleteLessonInline(lessonId) {
        if (!confirm("Thầy chắc chắn muốn xóa bài học này chứ? Toàn bộ học liệu con của bài cũng sẽ bị xóa.")) {
            return;
        }

        if (isOnline) {
            try {
                const { error } = await supabaseClient.from('lessons').delete().eq('id', lessonId);
                if (error) throw error;
            } catch (err) {
                alert("Lỗi xóa bài: " + err.message);
                return;
            }
        } else {
            dbLessons = dbLessons.filter(l => l.id != lessonId);
            dbMaterials = dbMaterials.filter(m => m.lesson_id != lessonId);
            localStorage.setItem('db_lessons', JSON.stringify(dbLessons));
            localStorage.setItem('db_materials', JSON.stringify(dbMaterials));
        }

        alert("Đã xóa bài giảng thành công!");
        closeQuickEditModal();
        await loadCourseDetails(currentCourseId);
    }
    window.deleteLessonInline = deleteLessonInline;

    // 8. SETUP ACCORDIONS LOGIC
    function setupAccordions() {
        const accordionHeaders = document.querySelectorAll('.accordion-header');
        accordionHeaders.forEach(header => {
            header.addEventListener('click', (e) => {
                // Tránh trigger mở đóng accordion khi nhấp vào gear của chương học
                if (e.target.closest('.gear-btn')) return;

                const item = header.closest('.accordion-item');
                const content = item.querySelector('.accordion-content');
                if (!content) return;
                const isActive = item.classList.contains('active');

                if (isActive) {
                    item.classList.remove('active');
                    content.style.maxHeight = null;
                } else {
                    item.classList.add('active');
                    content.style.maxHeight = content.scrollHeight + 200 + 'px';
                }
            });
        });
    }

    // 9. CHECKOUT MODAL SETUP
    function setupCheckoutModal() {
        const modal = document.getElementById('checkoutModal');
        const modalClose = document.querySelector('.modal-close');
        const registerBtns = document.querySelectorAll('.course-register-btn');
        const modalCourseTitle = document.getElementById('modalCourseTitle');
        const modalCoursePrice = document.getElementById('modalCoursePrice');
        const modalQrImg = document.getElementById('modalQrImg');

        function openModal(title, price) {
            if (!modal) return;
            modalCourseTitle.textContent = title;
            modalCoursePrice.textContent = price;

            const cleanPrice = price.replace(/[^\d]/g, '');
            modalQrImg.src = `https://api.vietqr.io/image/970407-19035623674015-vietqr_net.jpg?accountName=TOAN%20SMART%20ACADEMY&amount=${cleanPrice}&addInfo=DkKhoc%20${encodeURIComponent(title)}`;

            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeModal() {
            if (!modal) return;
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }

        registerBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const title = btn.getAttribute('data-title');
                const price = btn.getAttribute('data-price');
                openModal(title, price);
            });
        });

        if (modalClose) {
            modalClose.addEventListener('click', closeModal);
        }

        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) closeModal();
            });
        }
    }
});
