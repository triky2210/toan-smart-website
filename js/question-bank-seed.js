/**
 * TOÁN SMART - QUESTION BANK DATA SEEDER (js/question-bank-seed.js)
 * Khởi tạo dữ liệu chuẩn cho 'NHCH Toán 12 (Chuẩn SGK KNTT & Bộ GD 2025)'
 * Tách biệt hoàn toàn Ngân hàng câu hỏi với các Khóa học giảng dạy thông thường.
 */

(function (global) {
    'use strict';

    // 1. Khóa học Ngân Hàng Câu Hỏi Toán 12
    const NHCH_COURSE_12 = {
        id: 1200,
        title: "NHCH Toán 12 (Chuẩn SGK KNTT & Bộ GD 2025)",
        tag: "nhch12",
        tag_label: "Ngân Hàng Câu Hỏi",
        course_type: "question_bank",
        price: 0,
        duration: "Kho câu hỏi & Dạng bài",
        image_url: "assets/images/course-thpt.png",
        description: "Hệ thống Ngân hàng câu hỏi Toán 12 theo khung chuẩn SGK Kết nối tri thức và cấu trúc đề thi Bộ GD 2025. Phân loại theo Chương -> Bài -> Dạng toán -> Question Family."
    };

    // 2. Chương chuẩn SGK KNTT (Giai đoạn 1: Chương 1 & Chương 6)
    const NHCH_CHAPTERS_12 = [
        {
            id: 1201,
            course_id: 1200,
            title: "Chương 1: Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số",
            order_index: 1
        },
        {
            id: 1205,
            course_id: 1200,
            title: "Chương 5: Phương pháp tọa độ trong không gian",
            order_index: 5
        },
        {
            id: 1206,
            course_id: 1200,
            title: "Chương 6: Xác suất có điều kiện",
            order_index: 6
        }
    ];

    // 3. Bài học chuẩn SGK KNTT (Đã loại bỏ bài ôn tập chương)
    const NHCH_LESSONS_12 = [
        // Chương 1 (5 bài)
        { id: 1211, chapter_id: 1201, title: "Bài 1: Tính đơn điệu và cực trị của hàm số", order_index: 1 },
        { id: 1212, chapter_id: 1201, title: "Bài 2: Giá trị lớn nhất và giá trị nhỏ nhất của hàm số", order_index: 2 },
        { id: 1213, chapter_id: 1201, title: "Bài 3: Đường tiệm cận của đồ thị hàm số", order_index: 3 },
        { id: 1214, chapter_id: 1201, title: "Bài 4: Khảo sát sự biến thiên và vẽ đồ thị của hàm số", order_index: 4 },
        { id: 1215, chapter_id: 1201, title: "Bài 5: Ứng dụng đạo hàm để giải quyết một số vấn đề thực tiễn", order_index: 5 },

        // Chương 5 (Phương pháp tọa độ trong không gian)
        { id: 1251, chapter_id: 1205, title: "Bài 14: Phương trình mặt phẳng", order_index: 1 },
        { id: 1252, chapter_id: 1205, title: "Bài 15: Phương trình đường thẳng trong không gian", order_index: 2 },

        // Chương 6 (2 bài)
        { id: 1261, chapter_id: 1206, title: "Bài 18: Xác suất có điều kiện và quy tắc nhân xác suất", order_index: 1 },
        { id: 1262, chapter_id: 1206, title: "Bài 19: Công thức xác suất toàn phần và công thức Bayes", order_index: 2 }
    ];

    // 4. Các Dạng toán chuẩn sư phạm (Mỗi dạng toán là 1 Học liệu Quiz)
    const NHCH_MATERIALS_12 = [
        // Bài 1: Đơn điệu & Cực trị
        { id: 12111, lesson_id: 1211, title: "Dạng 1.1: Đọc khoảng đơn điệu từ BBT hoặc đồ thị", type: "quiz", topic_code: "1.1", topic_id: 101, order_index: 1 },
        { id: 12112, lesson_id: 1211, title: "Dạng 1.2: Đọc điểm cực trị, giá trị cực trị từ BBT hoặc đồ thị", type: "quiz", topic_code: "1.3", topic_id: 103, order_index: 2 },
        { id: 12113, lesson_id: 1211, title: "Dạng 1.3: Xét tính đơn điệu khi biết công thức hàm số", type: "quiz", topic_code: "1.5", topic_id: 105, order_index: 3 },
        { id: 12114, lesson_id: 1211, title: "Dạng 1.4: Tìm cực trị khi biết công thức hàm số", type: "quiz", topic_code: "1.6", topic_id: 106, order_index: 4 },
        { id: 12115, lesson_id: 1211, title: "Dạng 1.5: Tham số m liên quan đến đơn điệu và cực trị", type: "quiz", topic_code: "1.8", topic_id: 108, order_index: 5 },

        // Bài 2: GTLN & GTNN (8 Dạng: tách riêng 2.1 BBT và 2.2 Đồ thị)
        { id: 12121, lesson_id: 1212, title: "Dạng 2.1: Đọc GTLN, GTNN từ bảng biến thiên hoặc bảng xét dấu", type: "quiz", topic_code: "2.1", topic_id: 201, order_index: 1 },
        { id: 12122, lesson_id: 1212, title: "Dạng 2.2: Đọc GTLN, GTNN từ hình vẽ đồ thị", type: "quiz", topic_code: "2.2", topic_id: 202, order_index: 2 },
        { id: 12123, lesson_id: 1212, title: "Dạng 2.3: Tìm GTLN, GTNN của hàm đa thức, phân thức trên đoạn [a; b]", type: "quiz", topic_code: "2.3", topic_id: 203, order_index: 3 },
        { id: 12124, lesson_id: 1212, title: "Dạng 2.4: Tìm GTLN, GTNN trên khoảng và nửa khoảng", type: "quiz", topic_code: "2.4", topic_id: 204, order_index: 4 },
        { id: 12125, lesson_id: 1212, title: "Dạng 2.5: Tìm GTLN, GTNN của hàm chứa căn, lượng giác, mũ, logarit", type: "quiz", topic_code: "2.5", topic_id: 205, order_index: 5 },
        { id: 12126, lesson_id: 1212, title: "Dạng 2.6: Giải bài toán thực tiễn tối ưu quy về GTLN, GTNN", type: "quiz", topic_code: "2.6", topic_id: 206, order_index: 6 },
        { id: 12127, lesson_id: 1212, title: "Dạng 2.7: Kiểm tra nhiều tính chất GTLN, GTNN (Đúng/Sai tổng hợp)", type: "quiz", topic_code: "2.7", topic_id: 207, order_index: 7 },
        { id: 12128, lesson_id: 1212, title: "Dạng 2.8: Bài toán chứa tham số m liên quan đến GTLN, GTNN (Ôn thi ĐGNL)", type: "quiz", topic_code: "2.8", topic_id: 208, order_index: 8 },

        // Bài 3: Tiệm cận
        { id: 12131, lesson_id: 1213, title: "Dạng 3.1: Đọc tiệm cận từ BBT và đồ thị", type: "quiz", topic_code: "3.1", topic_id: 301, order_index: 1 },
        { id: 12132, lesson_id: 1213, title: "Dạng 3.2: Tìm tiệm cận đứng, tiệm cận ngang từ công thức", type: "quiz", topic_code: "3.2", topic_id: 302, order_index: 2 },
        { id: 12133, lesson_id: 1213, title: "Dạng 3.3: Tìm tiệm cận xiên của hàm phân thức", type: "quiz", topic_code: "3.4", topic_id: 304, order_index: 3 },
        { id: 12134, lesson_id: 1213, title: "Dạng 3.4: Đếm số đường tiệm cận và tham số m", type: "quiz", topic_code: "3.5", topic_id: 305, order_index: 4 },

        // Bài 4: Khảo sát & Đồ thị
        { id: 12141, lesson_id: 1214, title: "Dạng 4.1: Nhận dạng đồ thị hàm bậc 3 và phân thức", type: "quiz", topic_code: "4.1", topic_id: 401, order_index: 1 },
        { id: 12142, lesson_id: 1214, title: "Dạng 4.2: Biện luận số nghiệm phương trình bằng đồ thị", type: "quiz", topic_code: "4.6", topic_id: 406, order_index: 2 },
        { id: 12143, lesson_id: 1214, title: "Dạng 4.3: Xác định dấu của các hệ số từ đồ thị", type: "quiz", topic_code: "4.4", topic_id: 404, order_index: 3 },

        // Bài 5: Ứng dụng thực tiễn đạo hàm
        { id: 12151, lesson_id: 1215, title: "Dạng 5.1: Bài toán tối ưu kinh tế (chi phí, lợi nhuận, doanh thu)", type: "quiz", topic_code: "5.1", topic_id: 501, order_index: 1 },
        { id: 12152, lesson_id: 1215, title: "Dạng 5.2: Bài toán tối ưu hình học (thể tích, diện tích)", type: "quiz", topic_code: "5.2", topic_id: 502, order_index: 2 },
        { id: 12153, lesson_id: 1215, title: "Dạng 5.3: Bài toán chuyển động và tốc độ biến thiên", type: "quiz", topic_code: "5.3", topic_id: 503, order_index: 3 },

        // Bài 14: Phương trình mặt phẳng (8 Dạng)
        { id: 12511, lesson_id: 1251, title: "Dạng 14.1: Xác định VTPT, cặp VTCP, điểm thuộc mặt phẳng và mặt phẳng tọa độ", type: "quiz", topic_code: "14.1", topic_id: 1401, order_index: 1 },
        { id: 12512, lesson_id: 1251, title: "Dạng 14.2: Viết phương trình mặt phẳng qua 1 điểm biết VTPT hoặc cặp VTCP", type: "quiz", topic_code: "14.2", topic_id: 1402, order_index: 2 },
        { id: 12513, lesson_id: 1251, title: "Dạng 14.3: Viết phương trình mặt phẳng qua 3 điểm, đoạn chắn hoặc mặt phẳng trung trực", type: "quiz", topic_code: "14.3", topic_id: 1403, order_index: 3 },
        { id: 12514, lesson_id: 1251, title: "Dạng 14.4: Viết phương trình mặt phẳng song song hoặc vuông góc với mặt phẳng cho trước", type: "quiz", topic_code: "14.4", topic_id: 1404, order_index: 4 },
        { id: 12515, lesson_id: 1251, title: "Dạng 14.5: Xét vị trí tương đối giữa hai mặt phẳng và điều kiện song song, vuông góc, trùng nhau", type: "quiz", topic_code: "14.5", topic_id: 1405, order_index: 5 },
        { id: 12516, lesson_id: 1251, title: "Dạng 14.6: Tính khoảng cách từ điểm đến mặt phẳng và giữa hai mặt phẳng song song", type: "quiz", topic_code: "14.6", topic_id: 1406, order_index: 6 },
        { id: 12517, lesson_id: 1251, title: "Dạng 14.7: Bài toán ứng dụng thực tế và Đúng/Sai tổng hợp về phương trình mặt phẳng", type: "quiz", topic_code: "14.7", topic_id: 1407, order_index: 7 },
        { id: 12518, lesson_id: 1251, title: "Dạng 14.8: Các bài toán nâng cao, cực trị và tham số m về phương trình mặt phẳng (Ôn thi ĐGNL)", type: "quiz", topic_code: "14.8", topic_id: 1408, order_index: 8 },

        // Bài 15: Phương trình đường thẳng trong không gian (7 Dạng)
        { id: 12521, lesson_id: 1252, title: "Dạng 15.1: Vectơ chỉ phương, điểm thuộc đường thẳng và chuyển đổi tham số ↔ chính tắc", type: "quiz", topic_code: "15.1", topic_id: 1501, order_index: 1 },
        { id: 12522, lesson_id: 1252, title: "Dạng 15.2: Viết phương trình đường thẳng cơ bản (qua điểm, qua 2 điểm, song song/vuông góc)", type: "quiz", topic_code: "15.2", topic_id: 1502, order_index: 2 },
        { id: 12523, lesson_id: 1252, title: "Dạng 15.3: Vị trí tương đối và giao điểm (đường thẳng – đường thẳng, đường thẳng – mặt phẳng)", type: "quiz", topic_code: "15.3", topic_id: 1503, order_index: 3 },
        { id: 12524, lesson_id: 1252, title: "Dạng 15.4: Hình chiếu vuông góc, điểm đối xứng và khoảng cách liên quan đến đường thẳng", type: "quiz", topic_code: "15.4", topic_id: 1504, order_index: 4 },
        { id: 12525, lesson_id: 1252, title: "Dạng 15.5: Viết phương trình đường thẳng nâng cao (cắt đường thẳng/trục, đường vuông góc chung)", type: "quiz", topic_code: "15.5", topic_id: 1505, order_index: 5 },
        { id: 12526, lesson_id: 1252, title: "Dạng 15.6: Bài toán ứng dụng thực tế và Đúng/Sai tổng hợp về phương trình đường thẳng", type: "quiz", topic_code: "15.6", topic_id: 1506, order_index: 6 },
        { id: 12527, lesson_id: 1252, title: "Dạng 15.7: Tìm điểm thỏa điều kiện hình học và bài toán cực trị Oxyz (Ôn thi ĐGNL)", type: "quiz", topic_code: "15.7", topic_id: 1507, order_index: 7 },

        // Bài 16: Xác suất có điều kiện & Quy tắc nhân
        { id: 12611, lesson_id: 1261, title: "Dạng 18.1: Định nghĩa và tính xác suất có điều kiện P(A|B)", type: "quiz", topic_code: "18.1", topic_id: 1801, order_index: 1 },
        { id: 12612, lesson_id: 1261, title: "Dạng 18.2: Quy tắc nhân xác suất P(AB) = P(A)*P(B|A)", type: "quiz", topic_code: "18.2", topic_id: 1802, order_index: 2 },

        // Bài 17: Xác suất toàn phần & Bayes
        { id: 12621, lesson_id: 1262, title: "Dạng 19.1: Tính xác suất bằng công thức xác suất toàn phần", type: "quiz", topic_code: "19.1", topic_id: 1901, order_index: 1 },
        { id: 12622, lesson_id: 1262, title: "Dạng 19.2: Tính xác suất bằng công thức Bayes", type: "quiz", topic_code: "19.2", topic_id: 1902, order_index: 2 },
        { id: 12623, lesson_id: 1262, title: "Dạng 19.3: Bài toán thực tế xét nghiệm y tế, sản xuất công nghiệp", type: "quiz", topic_code: "19.3", topic_id: 1903, order_index: 3 },
        { id: 12624, lesson_id: 1262, title: "Dạng 19.4: Bài toán chuyển bóng/vật thể giữa 2 hộp rồi lấy ngẫu nhiên", type: "quiz", topic_code: "19.4", topic_id: 1904, order_index: 4 }
    ];

    // =========================================================================
    // NGÂN HÀNG CÂU HỎI TOÁN 11 (KHÓA #1100 - CHUẨN SGK KNTT)
    // =========================================================================
    const NHCH_COURSE_11 = {
        id: 1100,
        title: "NHCH Toán 11 (Chuẩn SGK KNTT)",
        tag: "nhch11",
        tag_label: "Ngân Hàng Câu Hỏi 11",
        course_type: "question_bank",
        price: 0,
        duration: "Kho câu hỏi & Dạng bài Lớp 11",
        image_url: "assets/images/course-10.png",
        description: "Hệ thống Ngân hàng câu hỏi Toán 11 theo khung chuẩn SGK Kết nối tri thức. Phân loại theo Chương -> Bài -> Dạng toán (tách riêng VD/VDC) -> Chùm câu hỏi -> Question Family."
    };

    const NHCH_CHAPTERS_11 = [
        {
            id: 1105,
            course_id: 1100,
            title: "Chương 5: Giới hạn. Hàm số liên tục",
            order_index: 5
        }
    ];

    const NHCH_LESSONS_11 = [
        { id: 1151, chapter_id: 1105, title: "Bài 15: Giới hạn của dãy số", order_index: 1 },
        { id: 1152, chapter_id: 1105, title: "Bài 16: Giới hạn của hàm số", order_index: 2 },
        { id: 1153, chapter_id: 1105, title: "Bài 17: Hàm số liên tục", order_index: 3 }
    ];

    const NHCH_MATERIALS_11 = [
        // Bài 15: Giới hạn của dãy số (7 Dạng)
        { id: 11511, lesson_id: 1151, title: "Dạng 15.1: Định nghĩa, giới hạn đặc biệt và quy tắc tính giới hạn dãy số", type: "quiz", topic_code: "15.1", topic_id: 111501, grade: 11, level: "NB", order_index: 1 },
        { id: 11512, lesson_id: 1151, title: "Dạng 15.2: Giới hạn dãy số dạng phân thức hữu tỉ và lũy thừa", type: "quiz", topic_code: "15.2", topic_id: 111502, grade: 11, level: "TH", order_index: 2 },
        { id: 11513, lesson_id: 1151, title: "Dạng 15.3: Giới hạn dãy số dạng căn thức và giới hạn vô cực", type: "quiz", topic_code: "15.3", topic_id: 111503, grade: 11, level: "TH", order_index: 3 },
        { id: 11514, lesson_id: 1151, title: "Dạng 15.4: Tổng cấp số nhân lùi vô hạn cơ bản", type: "quiz", topic_code: "15.4", topic_id: 111504, grade: 11, level: "TH", order_index: 4 },
        { id: 11515, lesson_id: 1151, title: "Dạng 15.5: Bài toán hình học vô hạn quy về cấp số nhân lùi vô hạn", type: "quiz", topic_code: "15.5", topic_id: 111505, grade: 11, level: "VD", order_index: 5 },
        { id: 11516, lesson_id: 1151, title: "Dạng 15.6: Bài toán thực tiễn về giới hạn dãy số và trạng thái bão hòa", type: "quiz", topic_code: "15.6", topic_id: 111506, grade: 11, level: "VD", order_index: 6 },
        { id: 11517, lesson_id: 1151, title: "Dạng 15.7: Giới hạn dãy số nâng cao (tham số, liên hợp bậc 3, tổng sai phân & Đúng/Sai bẫy)", type: "quiz", topic_code: "15.7", topic_id: 111507, grade: 11, level: "VDC", order_index: 7 },

        // Bài 16: Giới hạn của hàm số (9 Dạng)
        { id: 11521, lesson_id: 1152, title: "Dạng 16.1: Giới hạn hữu hạn tại một điểm: thay trực tiếp và khử 0/0 đa thức", type: "quiz", topic_code: "16.1", topic_id: 111601, grade: 11, level: "NB", order_index: 1 },
        { id: 11522, lesson_id: 1152, title: "Dạng 16.2: Giới hạn khử dạng vô định 0/0 chứa một căn thức (bậc 2 hoặc bậc 3)", type: "quiz", topic_code: "16.2", topic_id: 111602, grade: 11, level: "TH", order_index: 2 },
        { id: 11523, lesson_id: 1152, title: "Dạng 16.3: Giới hạn hữu hạn và vô cực của hàm số tại vô cực (x -> +-oo)", type: "quiz", topic_code: "16.3", topic_id: 111603, grade: 11, level: "TH", order_index: 3 },
        { id: 11524, lesson_id: 1152, title: "Dạng 16.4: Giới hạn một bên, giới hạn vô cực tại một điểm và đọc giới hạn từ đồ thị", type: "quiz", topic_code: "16.4", topic_id: 111604, grade: 11, level: "TH", order_index: 4 },
        { id: 11525, lesson_id: 1152, title: "Dạng 16.5: Khử vô định 0/0 và oo-oo ghép nhiều căn khác bậc (thêm bớt hằng số / hạng tử)", type: "quiz", topic_code: "16.5", topic_id: 111605, grade: 11, level: "VD", order_index: 5 },
        { id: 11526, lesson_id: 1152, title: "Dạng 16.6: Giới hạn hàm số dạng 0/0 chứa tham số", type: "quiz", topic_code: "16.6", topic_id: 111606, grade: 11, level: "VD", order_index: 6 },
        { id: 11527, lesson_id: 1152, title: "Dạng 16.7: Giới hạn hàm số tại vô cực (oo/oo, oo-oo) chứa tham số", type: "quiz", topic_code: "16.7", topic_id: 111607, grade: 11, level: "VDC", order_index: 7 },
        { id: 11528, lesson_id: 1152, title: "Dạng 16.8: Giới hạn hàm ẩn", type: "quiz", topic_code: "16.8", topic_id: 111608, grade: 11, level: "VDC", order_index: 8 },
        { id: 11529, lesson_id: 1152, title: "Dạng 16.9: Bài toán thực tiễn về giới hạn hàm số", type: "quiz", topic_code: "16.9", topic_id: 111609, grade: 11, level: "VD", order_index: 9 },

        // Bài 17: Hàm số liên tục (6 Dạng)
        { id: 11531, lesson_id: 1153, title: "Dạng 17.1: Nhận diện tính liên tục, gián đoạn của hàm sơ cấp và xét liên tục tại điểm, trên khoảng", type: "quiz", topic_code: "17.1", topic_id: 111701, grade: 11, level: "NB", order_index: 1 },
        { id: 11532, lesson_id: 1153, title: "Dạng 17.2: Tìm 1 tham số để hàm số liên tục (hoặc gián đoạn) tại một điểm / trên R", type: "quiz", topic_code: "17.2", topic_id: 111702, grade: 11, level: "TH", order_index: 2 },
        { id: 11533, lesson_id: 1153, title: "Dạng 17.3: Tìm nhiều tham số để hàm số liên tục tại một điểm, nhiều điểm hoặc trên R", type: "quiz", topic_code: "17.3", topic_id: 111703, grade: 11, level: "VD", order_index: 3 },
        { id: 11534, lesson_id: 1153, title: "Dạng 17.4: Hàm số liên tục kết hợp điều kiện giới hạn tại vô cực (+-oo)", type: "quiz", topic_code: "17.4", topic_id: 111704, grade: 11, level: "VDC", order_index: 4 },
        { id: 11535, lesson_id: 1153, title: "Dạng 17.5: Chứng minh phương trình có nghiệm và đếm số nghiệm / giao điểm", type: "quiz", topic_code: "17.5", topic_id: 111705, grade: 11, level: "VD", order_index: 5 },
        { id: 11536, lesson_id: 1153, title: "Dạng 17.6: Bài toán thực tiễn về hàm số phân nhánh liên tục", type: "quiz", topic_code: "17.6", topic_id: 111706, grade: 11, level: "VD", order_index: 6 }
    ];

    const ALL_NHCH_COURSES = [NHCH_COURSE_12, NHCH_COURSE_11];
    const ALL_NHCH_CHAPTERS = [...NHCH_CHAPTERS_12, ...NHCH_CHAPTERS_11];
    const ALL_NHCH_LESSONS = [...NHCH_LESSONS_12, ...NHCH_LESSONS_11];
    const ALL_NHCH_MATERIALS = [...NHCH_MATERIALS_12, ...NHCH_MATERIALS_11];


    // 5. CÂU HỎI MẪU CHUẨN SƯ PHẠM LỚP 12 CHO CÁC DẠNG TOÁN
    const SEEDED_MODULES = [
        { materialId: 12111, masters: global.NHCH_DANG_1_1_MASTERS, variants: global.NHCH_DANG_1_1_VARIANTS },
        { materialId: 12121, masters: global.NHCH_DANG_2_1_MASTERS, variants: global.NHCH_DANG_2_1_VARIANTS },
        { materialId: 12122, masters: global.NHCH_DANG_2_2_MASTERS, variants: global.NHCH_DANG_2_2_VARIANTS },
        { materialId: 12123, masters: global.NHCH_DANG_2_3_MASTERS, variants: global.NHCH_DANG_2_3_VARIANTS },
        { materialId: 12124, masters: global.NHCH_DANG_2_4_MASTERS, variants: global.NHCH_DANG_2_4_VARIANTS },
        { materialId: 12125, masters: global.NHCH_DANG_2_5_MASTERS, variants: global.NHCH_DANG_2_5_VARIANTS },
        { materialId: 12126, masters: global.NHCH_DANG_2_6_MASTERS, variants: global.NHCH_DANG_2_6_VARIANTS },
        { materialId: 12127, masters: global.NHCH_DANG_2_7_MASTERS, variants: global.NHCH_DANG_2_7_VARIANTS },
        { materialId: 12128, masters: global.NHCH_DANG_2_8_MASTERS, variants: global.NHCH_DANG_2_8_VARIANTS },
        { materialId: 12511, masters: global.NHCH_DANG_13_1_MASTERS, variants: global.NHCH_DANG_13_1_VARIANTS },
        { materialId: 12512, masters: global.NHCH_DANG_13_2_MASTERS, variants: global.NHCH_DANG_13_2_VARIANTS },
        { materialId: 12513, masters: global.NHCH_DANG_13_3_MASTERS, variants: global.NHCH_DANG_13_3_VARIANTS },
        { materialId: 12514, masters: global.NHCH_DANG_13_4_MASTERS, variants: global.NHCH_DANG_13_4_VARIANTS },
        { materialId: 12515, masters: global.NHCH_DANG_13_5_MASTERS, variants: global.NHCH_DANG_13_5_VARIANTS },
        { materialId: 12516, masters: global.NHCH_DANG_13_6_MASTERS, variants: global.NHCH_DANG_13_6_VARIANTS },
        { materialId: 12517, masters: global.NHCH_DANG_13_7_MASTERS, variants: global.NHCH_DANG_13_7_VARIANTS },
        { materialId: 12518, masters: global.NHCH_DANG_13_8_MASTERS, variants: global.NHCH_DANG_13_8_VARIANTS },
        ...(global.NHCH12_CD15_MODULES
            ? Object.keys(global.NHCH12_CD15_MODULES).map(k => ({
                materialId: Number(k),
                masters: global.NHCH12_CD15_MODULES[k].masters,
                variants: global.NHCH12_CD15_MODULES[k].variants
            }))
            : []),
        ...(global.NHCH11_CD15_MODULES
            ? Object.keys(global.NHCH11_CD15_MODULES).map(k => ({
                materialId: Number(k),
                masters: global.NHCH11_CD15_MODULES[k].masters,
                variants: global.NHCH11_CD15_MODULES[k].variants
            }))
            : []),
        ...(global.NHCH11_CD16_MODULES
            ? Object.keys(global.NHCH11_CD16_MODULES).map(k => ({
                materialId: Number(k),
                masters: global.NHCH11_CD16_MODULES[k].masters,
                variants: global.NHCH11_CD16_MODULES[k].variants
            }))
            : []),
        ...(global.NHCH11_CD17_MODULES
            ? Object.keys(global.NHCH11_CD17_MODULES).map(k => ({
                materialId: Number(k),
                masters: global.NHCH11_CD17_MODULES[k].masters,
                variants: global.NHCH11_CD17_MODULES[k].variants
            }))
            : [])
    ];

    const SEEDED_MASTERS_LIST = SEEDED_MODULES.flatMap(m => Array.isArray(m.masters) ? m.masters : []);

    const NHCH_QUESTIONS_12 = [
        // --- Các Dạng toán đã chuẩn hóa từ các file js/nhch-dang-*-data.js ---
        ...SEEDED_MASTERS_LIST,

        // --- Dạng 1.2: Đọc điểm cực trị, giá trị cực trị từ BBT hoặc đồ thị (Học liệu 12112) ---
        {
            id: 1211201,
            material_id: 12112,
            lesson_id: 1211,
            topic_id: 103,
            topic_code: "1.3",
            chuyen_de_id: 1,
            question_type: "multiple_choice",
            difficulty: "NB",
            question_text: "Cho hàm số $y = f(x)$ liên tục trên $\\mathbb{R}$ và có bảng biến thiên như sau:\n\n<div style=\"overflow-x:auto; margin: 12px 0;\">\n<table style=\"border-collapse: collapse; text-align: center; margin: auto; font-size: 0.95rem; border: 1px solid #CBD5E1;\">\n  <tr style=\"background: #F8FAFC; border-bottom: 1px solid #CBD5E1;\">\n    <td style=\"padding: 8px 16px; font-weight: bold; border-right: 1px solid #CBD5E1;\">$x$</td>\n    <td style=\"padding: 8px 16px;\">$-\\infty$</td>\n    <td style=\"padding: 8px 16px;\"></td>\n    <td style=\"padding: 8px 16px;\">$-2$</td>\n    <td style=\"padding: 8px 16px;\"></td>\n    <td style=\"padding: 8px 16px;\">$1$</td>\n    <td style=\"padding: 8px 16px;\"></td>\n    <td style=\"padding: 8px 16px;\">$+\\infty$</td>\n  </tr>\n  <tr style=\"border-bottom: 1px solid #CBD5E1;\">\n    <td style=\"padding: 8px 16px; font-weight: bold; border-right: 1px solid #CBD5E1;\">$f'(x)$</td>\n    <td style=\"padding: 8px 16px;\"></td>\n    <td style=\"padding: 8px 16px; color: #16A34A; font-weight: bold;\">+</td>\n    <td style=\"padding: 8px 16px;\">0</td>\n    <td style=\"padding: 8px 16px; color: #DC2626; font-weight: bold;\">-</td>\n    <td style=\"padding: 8px 16px;\">0</td>\n    <td style=\"padding: 8px 16px; color: #16A34A; font-weight: bold;\">+</td>\n    <td style=\"padding: 8px 16px;\"></td>\n  </tr>\n</table>\n</div>\n\nĐiểm cực đại của hàm số đã cho là:",
            options: [
                "A. $x = 1$",
                "B. $x = -2$",
                "C. $y = 3$",
                "D. $x = 3$"
            ],
            correct_option: 1,
            pedagogical_hints: [
                {
                    title: "Định hướng & Phương pháp giải",
                    content: "Quan sát bảng biến thiên tại các điểm làm $f'(x)=0$ để tìm nơi đạo hàm đổi dấu."
                },
                {
                    title: "Công thức / Bước khởi đầu",
                    content: "Hàm số liên tục đạt cực đại tại $x_0$ khi $f'(x)$ đổi dấu từ dương ($+$) sang âm ($-$) khi qua $x_0$."
                },
                {
                    title: "Lưu ý bẫy & Mẹo kiểm tra",
                    content: "Phân biệt 'điểm cực đại của hàm số' (giá trị $x_0$) với 'giá trị cực đại' ($y_{\\text{CĐ}}$) và đọc đúng hàng của $x$."
                }
            ],
            explanation: "<p><strong>Lời giải chi tiết:</strong></p><p>Đạo hàm $f'(x)$ đổi dấu từ dương sang âm khi qua điểm $x = -2$, do đó hàm số đạt cực đại tại điểm $x = -2$.</p>"
        },

        // --- Dạng 19.4: Bài toán chuyển bóng/vật thể giữa 2 hộp rồi lấy ngẫu nhiên (Học liệu 12624) ---
        {
            id: 28,
            material_id: 12624,
            lesson_id: 1262,
            topic_id: 1904,
            topic_code: "19.4",
            chuyen_de_id: 19,
            question_type: "short_answer",
            difficulty: "VD",
            question_text: "Có hai chiếc hộp, hộp I có 6 quả bóng màu đỏ và 4 quả bóng màu vàng, hộp II có 7 quả bóng màu đỏ và 3 quả bóng màu vàng, các quả bóng có cùng kích thước và khối lượng. Lấy ngẫu nhiên một quả bóng từ hộp I bỏ vào hộp II. Sau đó, lấy ra ngẫu nhiên một quả bóng từ hộp II. Tính xác suất để quả bóng được lấy ra từ hộp II là quả bóng được chuyển từ hộp I sang, biết rằng quả bóng đó có màu đỏ (làm tròn kết quả đến hàng phần trăm).",
            options: [],
            correct_option: "0.08",
            pedagogical_hints: [
                {
                    title: "Định hướng & Phương pháp giải",
                    content: "Xác định đây là bài toán xác suất có điều kiện (công thức Bayes) qua hai giai đoạn: chuyển bóng từ hộp I sang hộp II rồi rút bóng ở hộp II."
                },
                {
                    title: "Công thức / Bước khởi đầu",
                    content: "Tính $P(B)=P(A_1)P(B|A_1)+P(A_2)P(B|A_2)$ theo hai trường hợp quả bóng chuyển sang có màu đỏ hay màu vàng, rồi suy ra $P(A|B)$."
                },
                {
                    title: "Lưu ý bẫy & Mẹo kiểm tra",
                    content: "Chú ý tổng số bóng ở hộp II sau khi chuyển là $11$ quả (không phải $10$) và kiểm tra quy tắc làm tròn đến hàng phần trăm."
                }
            ],
            explanation: "<p><strong>Lời giải chi tiết:</strong></p><p>Gọi $A$ là biến cố \"Quả bóng lấy ra từ hộp II là quả bóng chuyển từ hộp I sang\", $B$ là biến cố \"Quả bóng lấy ra từ hộp II có màu đỏ\".</p><p>Xác suất cần tính là xác suất có điều kiện $P(A|B) = \\frac{P(AB)}{P(B)}$.</p><p>Sau khi tính toán theo công thức xác suất toàn phần và định lý Bayes, ta được $P(A|B) \\approx 0.08$.</p>"
        }
    ];

    /**
     * Tự động đồng bộ và nạp cây NHCH vào LocalStorage
     */
    function seedQuestionBankData() {
        try {
            // 1. Đồng bộ Khóa học (db_courses)
            let courses = JSON.parse(localStorage.getItem('db_courses')) || [];
            // Đảm bảo các khóa cũ có course_type = 'standard'
            courses = courses.map(c => ({
                ...c,
                course_type: c.course_type || ((c.id === 1200 || c.id === 1100) ? 'question_bank' : 'standard')
            }));

            ALL_NHCH_COURSES.forEach(bankCourse => {
                const existingNhchIdx = courses.findIndex(c => c.id === bankCourse.id);
                if (existingNhchIdx !== -1) {
                    courses[existingNhchIdx] = { ...courses[existingNhchIdx], ...bankCourse };
                } else {
                    courses.push(bankCourse);
                }
            });
            localStorage.setItem('db_courses', JSON.stringify(courses));

            // 2. Đồng bộ Chương (db_chapters)
            let chapters = JSON.parse(localStorage.getItem('db_chapters')) || [];
            ALL_NHCH_CHAPTERS.forEach(newCh => {
                const idx = chapters.findIndex(c => c.id === newCh.id);
                if (idx !== -1) {
                    chapters[idx] = { ...chapters[idx], ...newCh };
                } else {
                    chapters.push(newCh);
                }
            });
            localStorage.setItem('db_chapters', JSON.stringify(chapters));

            // 3. Đồng bộ Bài học (db_lessons)
            let lessons = JSON.parse(localStorage.getItem('db_lessons')) || [];
            ALL_NHCH_LESSONS.forEach(newL => {
                const idx = lessons.findIndex(l => l.id === newL.id);
                if (idx !== -1) {
                    lessons[idx] = { ...lessons[idx], ...newL };
                } else {
                    lessons.push(newL);
                }
            });
            localStorage.setItem('db_lessons', JSON.stringify(lessons));

            // 4. Đồng bộ Học liệu Dạng toán (db_materials)
            let materials = JSON.parse(localStorage.getItem('db_materials')) || [];
            ALL_NHCH_MATERIALS.forEach(newM => {
                const idx = materials.findIndex(m => m.id === newM.id);
                if (idx !== -1) {
                    materials[idx] = { ...materials[idx], ...newM };
                } else {
                    materials.push(newM);
                }
            });
            localStorage.setItem('db_materials', JSON.stringify(materials));

            // 4B. Di trú sạch dữ liệu Bài 2 khi tách Dạng 2.1 -> 2.1 (BBT) + 2.2 (Đồ thị) và dời 2.3..2.8
            const BAI2_SCHEMA_VERSION = '2.29_nhch12_bai15_duong_thang_v2';
            if (localStorage.getItem('toansmart_bai2_schema_v') !== BAI2_SCHEMA_VERSION) {
                const isOldBai2SeedId = (id) => /^(?:12111|1212[1-8]|1251[1-8]|1252[1-7]|1151[1-7]|1152[1-9]|1153[1-6])\d{2}(?:\d{2})?$/.test(String(id || ''));
                try {
                    const prevDbQ = JSON.parse(localStorage.getItem('db_questions') || '[]');
                    if (Array.isArray(prevDbQ)) {
                        localStorage.setItem('db_questions', JSON.stringify(prevDbQ.filter(q => q && !isOldBai2SeedId(q.id))));
                    }
                } catch (e) {}
                for (const mId of [12111,12121,12122,12123,12124,12125,12126,12127,12128,12511,12512,12513,12514,12515,12516,12517,12518,11511,11512,11513,11514,11515,11516,11517,11521,11522,11523,11524,11525,11526,11527,11528,11529,11531,11532,11533,11534,11535,11536]) {
                    try {
                        const prevMq = JSON.parse(localStorage.getItem('toansmart_mq_' + mId) || '[]');
                        if (Array.isArray(prevMq)) {
                            const kept = prevMq.filter(q => q && !isOldBai2SeedId(q.id));
                            if (kept.length > 0) localStorage.setItem('toansmart_mq_' + mId, JSON.stringify(kept));
                            else localStorage.removeItem('toansmart_mq_' + mId);
                        }
                    } catch (e) {}
                    localStorage.removeItem('quiz_state_' + mId);
                }
                try {
                    const prevFam = JSON.parse(localStorage.getItem('toansmart_question_families') || '{}');
                    if (prevFam && typeof prevFam === 'object') {
                        Object.keys(prevFam).forEach(k => {
                            if (/^(?:12111|1212[1-8]|1251[1-8]|1151[1-7]|1152[1-9]|1153[1-6])\d{2}$/.test(String(k))) delete prevFam[k];
                        });
                        localStorage.setItem('toansmart_question_families', JSON.stringify(prevFam));
                    }
                } catch (e) {}
                localStorage.setItem('toansmart_bai2_schema_v', BAI2_SCHEMA_VERSION);
            }

            // 5. Đảm bảo quyền Admin luôn sẵn sàng trên localhost
            if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
                if (!localStorage.getItem('demo_admin_user')) {
                    localStorage.setItem('demo_admin_user', JSON.stringify({ name: "Thầy Tùng Dương", email: "admin@toansmart.edu.vn" }));
                }
            }

            // 5. Đồng bộ Câu hỏi mẫu chuẩn Toán 12 vào db_questions
            let questions = JSON.parse(localStorage.getItem('db_questions')) || [];
            NHCH_QUESTIONS_12.forEach(q => {
                const idx = questions.findIndex(item => item.id === q.id);
                if (idx !== -1) {
                    questions[idx] = { ...questions[idx], ...q };
                } else {
                    questions.push(q);
                }
            });
            // Loại bỏ hoàn toàn các câu hỏi Vi-ét hoặc Delta lớp 9 trong db_questions nếu có
            let deletedIds = new Set();
            try {
                deletedIds = new Set(JSON.parse(localStorage.getItem('toansmart_deleted_question_ids') || '[]').map(String));
            } catch (e) {}

            questions = questions.filter(q => {
                if (deletedIds.has(String(q.id))) return false;
                const txt = q.question_text || q.question || '';
                return !txt.includes('x^2 - 5x + 6') && !txt.includes('hệ thức Vi-ét');
            });
            localStorage.setItem('db_questions', JSON.stringify(questions));

            // 6. Gán sẵn câu hỏi vào các học liệu Quiz tương ứng (Merge thông minh để không mất câu hỏi giáo viên tự nạp)
            SEEDED_MODULES.forEach(mod => {
                if (!Array.isArray(mod.masters) || mod.masters.length === 0) return;
                const mqKey = 'toansmart_mq_' + mod.materialId;
                const seededForMat = NHCH_QUESTIONS_12.filter(q => q.material_id === mod.materialId && !deletedIds.has(String(q.id)));
                let existingMq = [];
                try { existingMq = JSON.parse(localStorage.getItem(mqKey) || '[]'); } catch (e) {}
                const seedIds = new Set(seededForMat.map(q => String(q.id)));
                const customMq = Array.isArray(existingMq)
                    ? existingMq.filter(item => item && !seedIds.has(String(item.id)))
                    : [];
                localStorage.setItem(mqKey, JSON.stringify([...seededForMat, ...customMq]));
            });

            // 6B. Đồng bộ các nhóm Biến thể (Question Family) vào localStorage
            let familiesMap = {};
            try { familiesMap = JSON.parse(localStorage.getItem('toansmart_question_families') || '{}'); } catch (e) {}
            let hasSeededVariants = false;
            SEEDED_MODULES.forEach(mod => {
                if (!mod.variants || typeof mod.variants !== 'object') return;
                hasSeededVariants = true;
                Object.keys(mod.variants).forEach(masterId => {
                    if (deletedIds.has(String(masterId))) {
                        delete familiesMap[masterId];
                        return;
                    }
                    const seededVars = mod.variants[masterId] || [];
                    const prevList = Array.isArray(familiesMap[masterId]) ? familiesMap[masterId] : [];
                    const seededVarIds = new Set(seededVars.map(v => String(v.id)));
                    const extraUserVars = prevList.filter(v => v && !seededVarIds.has(String(v.id)));
                    familiesMap[masterId] = [...seededVars, ...extraUserVars];
                });
            });
            if (hasSeededVariants) {
                localStorage.setItem('toansmart_question_families', JSON.stringify(familiesMap));
                if (global.QuestionFamilyEngine && typeof global.QuestionFamilyEngine.loadLocalCache === 'function') {
                    global.QuestionFamilyEngine.loadLocalCache();
                }
            }

            // Dạng 1.2: Material 12112
            const q12112 = NHCH_QUESTIONS_12.filter(q => q.material_id === 12112);
            localStorage.setItem('toansmart_mq_12112', JSON.stringify(q12112));

            // Dạng 19.4: Material 12624
            const q12624 = NHCH_QUESTIONS_12.filter(q => q.id === 28 || q.material_id === 12624);
            localStorage.setItem('toansmart_mq_12624', JSON.stringify(q12624));

            // 7. DỌN DẸP TRIỆT ĐỂ: Xóa các quiz_state lưu vết câu hỏi Vi-ét lớp 9 cũ
            try {
                for (let key in localStorage) {
                    if (key.startsWith('quiz_state_') || key.startsWith('toansmart_mq_')) {
                        const val = localStorage.getItem(key);
                        if (val && (val.includes('x^2 - 5x + 6') || val.includes('hệ thức Vi-ét') || val.includes('biệt thức \\Delta'))) {
                            console.log(`[Clean] Đã xóa cache câu hỏi mẫu cũ: ${key}`);
                            localStorage.removeItem(key);
                        }
                    }
                }
            } catch (e) {}

            // 8. Đảm bảo quyền Admin luôn sẵn sàng trên localhost
            if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
                if (!localStorage.getItem('demo_admin_user')) {
                    localStorage.setItem('demo_admin_user', JSON.stringify({ name: "Thầy Tùng Dương", email: "admin@toansmart.edu.vn" }));
                }
            }

            console.log("✅ [QuestionBankSeed] Đã đồng bộ thành công NHCH Toán 12 (Chương 1, Chương 5 & Chương 6) và câu hỏi chuẩn vào LocalStorage!");
        } catch (e) {
            console.warn("Lỗi khi seed dữ liệu NHCH vào LocalStorage:", e);
        }
    }

    // Tự động chạy khi nạp script
    seedQuestionBankData();

    // Export ra Window
    global.NHCH_COURSE_12 = NHCH_COURSE_12;
    global.NHCH_CHAPTERS_12 = NHCH_CHAPTERS_12;
    global.NHCH_LESSONS_12 = NHCH_LESSONS_12;
    global.NHCH_MATERIALS_12 = NHCH_MATERIALS_12;
    global.NHCH_COURSE_11 = NHCH_COURSE_11;
    global.NHCH_CHAPTERS_11 = NHCH_CHAPTERS_11;
    global.NHCH_LESSONS_11 = NHCH_LESSONS_11;
    global.NHCH_MATERIALS_11 = NHCH_MATERIALS_11;
    global.QuestionBankSeed = {
        seed: seedQuestionBankData,
        getBankCourse: (courseId = 1200) => ALL_NHCH_COURSES.find(c => c.id == courseId) || NHCH_COURSE_12,
        getBankCourses: () => ALL_NHCH_COURSES,
        getQuestionBankCourse: (courseId = 1200) => {
            const c = ALL_NHCH_COURSES.find(item => item.id == courseId) || NHCH_COURSE_12;
            return {
                ...c,
                chapters: ALL_NHCH_CHAPTERS.filter(ch => ch.course_id == c.id).map(ch => ({
                    ...ch,
                    lessons: ALL_NHCH_LESSONS.filter(l => l.chapter_id === ch.id)
                }))
            };
        },
        getBankChapters: (courseId) => courseId ? ALL_NHCH_CHAPTERS.filter(ch => ch.course_id == courseId) : ALL_NHCH_CHAPTERS,
        getBankLessons: () => ALL_NHCH_LESSONS,
        getBankMaterials: () => ALL_NHCH_MATERIALS,
        getBankQuestions: () => NHCH_QUESTIONS_12,
        getQuestionsByMaterial: (mId) => NHCH_QUESTIONS_12.filter(q => q.material_id === mId)
    };

})(typeof window !== 'undefined' ? window : this);
