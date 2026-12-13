# QUY TẮC NẠP NGÂN HÀNG CÂU HỎI TOÁN SMART — PHIÊN BẢN 2.0

> Tài liệu quy chuẩn thống nhất cho mọi phiên làm việc khi trích xuất đề từ Word/PDF, chuẩn hóa LaTeX, gom nhóm **Chùm câu hỏi** & **Question Family**, chuyển hình sang **TikZ**, và kiểm định dữ liệu Ngân hàng câu hỏi (`Cách 1 — File dữ liệu JS`).
>
> **Khung phân loại:** `js/math-topics-data.js` | **Đồng bộ:** `js/question-bank-seed.js` | **Pipeline Python:** `scripts/`

---

## 1. Quy ước ID Đa Khối Lớp (Multi-Grade Namespace)

Hệ thống hỗ trợ song song nhiều khối lớp không đụng ID:

| Thành phần | Toán 12 (Hiện hành) | Toán 11 (Từ CĐ 15) | Toán 10 (Dự phòng) |
| :--- | :--- | :--- | :--- |
| `course_id` | `1200` | `1100` | `1000` |
| `chapter_id` | `1201..1206` | `1101..1109` | `1001..1009` |
| `lesson_id` | `1211..1262` | `11<ch><bài>` (VD: `1151`) | `10<ch><bài>` |
| `chuyen_de_id` | `1..19` | `1100 + bài` (VD: `1115`) | `1000 + bài` |
| `topic_id` | `101..1904` | `110000 + bài*100 + dạng` (`111501`) | `100000 + bài*100 + dạng` |
| `material_id` | `12111` (`<lesson_id><dạng>`) | `11<ch><bài><dạng>` (`11511`) | `10<ch><bài><dạng>` |
| `question.id` | `<material_id>01..99` | `<material_id>01..99` | `<material_id>01..99` |
| `variant.id` | `<master_id>01..99` | `<master_id>01..99` | `<master_id>01..99` |

> **Lưu ý quan trọng:** Trong `js/math-topics-data.js`, `MathTopicService.getTopicById()` bắt buộc phải khớp `id` trước `code` để tránh xung đột mã dạng (`topic_code`) giữa các khối lớp.

---

## 2. Kiến Trúc Phân Tầng 4 Cấp & Luật Gom Question Family

### 2.1. Cây phân loại 4 cấp
1. **Chuyên đề (`chuyen_de_id`)** = 1 Bài học trong SGK.
2. **Dạng toán (`material_id` / `topic_id`)**: Tách riêng Dạng NB–TH và Dạng VD–VDC (VD: `15.1..15.5` NB–TH, `15.6..15.7` VD–VDC).
3. **Chùm câu hỏi (`cluster_key`, `cluster_title`, `cluster_description`)**: Nhóm các bài toán cùng kỹ thuật/mô hình giải trong một Dạng.
4. **Question Family (`family_id`, `family_key`, `is_master`, `variant_count`)**: Nhóm các câu **đẳng cấu thay số**.
5. **Mạch sư phạm tăng dần (BẮT BUỘC)**: Trong mỗi Dạng, các Chùm xếp tăng dần theo `(min_rank, avg_rank, max_rank)`; trong mỗi Chùm, các Family xếp tăng dần `NB → TH → VD → VDC` (`TN → Đ/S → TLN`) bằng `scripts/sort_pedagogical_order.py`.

### 2.2. Luật gom Question Family nghiêm ngặt (Siêu mịn)
- Chỉ gom chung 1 Family khi các câu **đẳng cấu tuyệt đối cùng khuôn hình thái** (chỉ thay số) **VÀ** trùng đồng thời cả 4 khóa:
  `material_id` + `cluster_key` + `question_type` + `difficulty`
- **Tách Family siêu mịn bên trong cùng Chùm:**
  - Tách riêng từng ẩn khuyết (`khuyết x` ≠ `khuyết y` ≠ `khuyết z` ≠ `đoạn chắn/phân số`).
  - Tách riêng từng trục/mặt phẳng tọa độ (`Ox` ≠ `Oy` ≠ `Oz`; `Oxy` ≠ `Oxz` ≠ `Oyz`).
  - Tách riêng chiều hỏi (`khẳng định` ≠ `phủ định "không"` ≠ `hỏi ngược chiều`).
  - Tách riêng dạng công thức (`chưa khai triển` ≠ `đã khai triển` ≠ `công thức tổng quát` ≠ `cần rút gọn/nhân tỉ lệ`) và cấu trúc điểm (`AB` từ 2 điểm ≠ `BC` từ 3 điểm).
- **Các câu phải đứng độc lập (`variant_count: 0`, `is_master: true`):**
  - Câu Trắc nghiệm Đúng/Sai (`true_false`).
  - Câu VD/VDC đặc thù, bài toán thực tế có ngữ cảnh riêng, câu có hình vẽ/đồ thị riêng biệt.
- **Metadata Family & Cluster:** `family_title` ≤ 55 ký tự; `family_description` 1 câu ≤ 125 ký tự; lưu đồng bộ ở cấp ngoài object và trong `source_metadata`.

---

## 3. Quy Trình Nạp 5 Bước Python-First (Tiết Kiệm Token)

### Bước 1: Trích xuất 0-token từ Word/MathType
- Chạy `scripts/docx_mtef_extractor.py` (Python stdlib thuần, giải mã OLE2 MathType MTEF v5 → LaTeX, chuẩn hóa Unicode NFC, tách câu theo `w:numPr`, hỗ trợ đọc file từ OneDrive ngoài sandbox khi cần).
- Xuất danh sách tóm tắt **1 dòng/câu** để rà chọn phạm vi, loại trùng lặp hoàn toàn (Exact Duplicate) trước khi dựng dữ liệu.

### Bước 2: Chuẩn hóa LaTeX SGK Việt Nam tự động
Chạy toàn bộ text, options, explanation qua `scripts/latex_polish.py` (8 luật bảo vệ nội dung bên trong `\text{...}`):
1. Sửa ngoặc vuông hệ hoặc `[ ... \right.` → `\left[\begin{aligned}...\end{aligned}\right.`.
2. Làm sạch `\begin{cases}` và tách điều kiện `khi` / `nếu` thành `& \text{khi } `.
3. Chuẩn hóa hàm lượng giác & logarit đứng thẳng: `\sin`, `\cos`, `\tan`, `\cot`, `\ln`, `\log`.
4. Chuyển `\frac` tầng ngoài thành `\dfrac`; giữ `\frac` lồng bên trong.
5. Ép `\lim\limits_` để cận luôn nằm dưới chữ `lim`.
6. Số thập phân tiếng Việt viết `3{,}15` (không để khoảng trắng sau dấu phẩy).
7. Chuẩn hóa dấu nhân thành `\cdot`.
8. Tự động bọc `\left(...\right)` quanh ngoặc chứa `\dfrac`.
9. **Lời giải an toàn khi tráo đáp án (Shuffle-Safe)**: Với câu `multiple_choice`, chạy `clean_mc_explanation()` để xóa dòng/cụm thừa `"Chọn A/B/C/D"` ở đầu/cuối lời giải; nếu thân lời giải vẫn phân tích trực tiếp theo nhãn `A/B/C/D` (`explanation_refs_option_letters()`), tự động gắn cờ `shuffle_options: false` để khóa tráo thứ tự phương án.
10. **Chuẩn diễn đạt câu hỏi & phương án (SGK KNTT + Đề BGD)**: Chạy `polish_question_text()` và `polish_option_text()`:
   - Dọn khoảng trắng thừa trước dấu câu (`.`, `,`, `?`, `!`, `:`); sửa viết tắt `m = ?` → `$m$ bằng bao nhiêu?`.
   - Câu dẫn lửng kết thúc bằng `là` / `bằng` / `thuộc` **không** đặt dấu `.`, `?`, `:`; câu có từ nghi vấn (`nào`, `bao nhiêu`, `là gì`...) **bắt buộc** kết thúc bằng `?`; câu mệnh lệnh kết thúc bằng `.`.
   - In đậm từ phủ định đảo chiều (`<strong>sai</strong>`, `<strong>không</strong>` trong `không đúng/không phải/không liên tục/không tồn tại/không thuộc/không có...`), bảo vệ thuật ngữ trung tính (`công sai`, `sai phân`, `không âm`, `không gian`...).
   - Mọi phương án (`A/B/C/D` và `a/b/c/d`) **luôn kết thúc bằng đúng 1 dấu chấm `.`** nằm ngoài `$...$`; không để dấu câu kép (`..`, `??`), sửa `\mathbb{R}\\left\{` → `\mathbb{R}\setminus\{`.
11. **Chuẩn Hướng dẫn giải (`polish_explanation_text`)**: Bỏ hẳn HDG nếu chỉ ghi `"theo SGK / trang..."`; mọi đoạn `<p>` trong HDG phải sạch khoảng trắng trước dấu câu và kết thúc bằng dấu `.` (trừ dòng tiêu đề hoặc dòng kết thúc bằng `:`, `?`, `!`).

### Bước 2b: Chuẩn hóa mức độ nhận thức (2 tầng, tiết kiệm token)
- Chạy `scripts/classify_difficulty.py --report` (0 token) để chấm mức độ theo thang **GDPT 2025** (`NB` / `TH` / `VD` / `VDC`) và lọc riêng nhóm câu ranh giới (`borderline`, ~15–25%).
- Rà soát nhanh nhóm `borderline` rồi chạy `--apply` để cập nhật `difficulty` và **tự động tách Question Family** nếu có biến thể lệch mức độ với Master.

### Bước 3: Cấu trúc file Compact + Hydrate & `pedagogical_hints` theo Chùm
- Tổ chức **1 file theo từng Chuyên đề**: `js/nhch<lop>-cd<so>-data.js` (sinh tự động bằng `scripts/build_cd<so>_data.py`).
- Dùng cơ chế **Compact + Hydrate** (giảm ~80% dung lượng & token): lưu dữ liệu gọn và `hydrate()` thành object đầy đủ khi nạp vào `window`.
- **`pedagogical_hints` (2–3 nấc, tuyệt đối không lộ đáp án)**: Viết **1 lần cho mỗi Chùm** trong bảng `CLUSTERS` rồi tự động hydrate vào từng câu hỏi thuộc Chùm đó (vừa đảm bảo sư phạm, vừa tiết kiệm token).
  - Nấc 1: `Định hướng & Phương pháp giải`
  - Nấc 2: `Công thức / Bước khởi đầu`
  - Nấc 3: `Lưu ý bẫy & Mẹo kiểm tra` *(không ghi đáp án A/B/C/D hay kết quả cuối)*

### Bước 4: Đăng ký vào ứng dụng & Cache-busting
1. Khai báo Chuyên đề & Dạng toán mới trong `js/math-topics-data.js`.
2. Khai báo Course/Chapter/Lesson/Material, nối dữ liệu vào `NHCH_QUESTIONS_<LOP>` và tăng `BAI2_SCHEMA_VERSION` trong `js/question-bank-seed.js`.
3. Cập nhật thẻ `<script src="...?v=...">` ở **đúng 5 file HTML** có nhúng seed:
   - `admin.html`
   - `course-detail.html`
   - `import-studio.html`
   - `material-manage.html`
   - `study.html`
   *(Không cần thêm vào `index.html` vì `index.html` không nhúng `question-bank-seed.js`.)*

### Bước 5: Chạy Cổng Kiểm định QA 3 tầng & Bàn giao (xem Mục 6).

---

## 4. Schema Chuẩn & Các Bẫy Kỹ Thuật Thực Chiến (Gotchas)

### 4.1. Định dạng 3 loại câu hỏi (`question_type`) & `correct_option`
1. **`multiple_choice`**: `options` gồm 4 chuỗi `"A. ..."`, `"B. ..."`, `"C. ..."`, `"D. ..."`.
   - `correct_option`: **BẮT BUỘC là số nguyên `0 | 1 | 2 | 3`** *(tuyệt đối không dùng chuỗi `"A".."D"` vì làm hỏng chấm điểm ở `study.js` và modal sửa câu hỏi)*.
2. **`true_false`**: `options` gồm 4 object `{ "text": "a) ...", "is_correct": true | false }`.
   - `correct_option`: Mảng 4 phần tử `[0|1, 0|1, 0|1, 0|1]`.
3. **`short_answer`**: `options: []`, `correct_option`: chuỗi đáp số (VD: `"0.08"`, `"-2"`, `"12"`).

### 4.2. Chuẩn KaTeX & Nội dung Sư phạm
- **Cấm `\begin{align}`** trong inline math (KaTeX báo lỗi) → luôn dùng `\begin{aligned}`.
- **Ký tự `<` và `>`**: Tránh viết chuỗi giống thẻ HTML giả bên ngoài công thức; bên trong `$...$` luôn có khoảng trắng hợp lý.
- **Sạch mã nháp & đúng chương trình**: Không để ghi chú nháp/lỗi biên soạn trong `explanation`; **cấm dùng kiến thức vượt cấp** (VD: cấm dùng "đạo hàm" / quy tắc L'Hôpital trong lời giải Chương 5 Toán 11).

---

## 5. Quy Chuẩn Hình Vẽ Vector (TikZ / `tkz-tab`) & Ảnh Tham Chiếu

Khi câu hỏi có hình minh họa đã dựng mã TikZ chuẩn (`js/tikz-renderer.js`), đặt `"preferred_diagram_view": "tikz"` và chèn `\n[[HINH]]\n` vào đúng vị trí trong `question_text`.

- **Bảng biến thiên (3 hàng) — `tkz-tab`**: Dùng `\tkzTabInit`, `\tkzTabLine` (`d` cho `||`), `\tkzTabVar` (`+D-/`, `-D+/`, `R/` cho nghiệm kép).
- **Bảng xét dấu (2 hàng) — `tkz-tab`**: Chỉ gồm `\tkzTabInit` 2 hàng và `\tkzTabLine`.
- **Đồ thị hàm số (Oxy)**: Ưu tiên `\draw[domain=a:b, smooth] plot (\x, {...});` (mượt $C^1$); đường gióng/tiệm cận dùng `\draw[dashed]`; chấm điểm dùng `\fill (x,y) circle (1.5pt);`.
- **Hình học phẳng / Không gian**: Chỉ dùng lệnh cơ bản (`\coordinate`, `\draw`, `\fill`, `\filldraw`, `\node`, `circle`, `ellipse`, `arc`).
- **Ảnh tham chiếu (`fallback_image_url`)**:
  - Nguồn `.docx`: Tự động trích xuất ảnh gốc và nén sang `.webp` ($\le 560\text{px}$) vào `assets/images/nhch<lop>/`.
  - Nguồn `.pdf`: Dùng TikZ vector nếu máy chưa cài renderer cắt ảnh PDF.

---

## 6. Cổng Kiểm Định QA 3 Tầng Bắt Buộc (Checklist Bàn Giao)

Trước khi báo cáo hoàn thành bất kỳ Chuyên đề nào, bắt buộc chạy đủ 3 tầng kiểm định sau:

1. **Tầng 1A — Audit cấu trúc & LaTeX (Python, 0 token)**:
   Chạy `scripts/math_audit_nhch11.py` (hoặc script audit của khối lớp) → yêu cầu **0 lỗi**:
   - Đủ trường schema, đúng kiểu `correct_option`, không trùng ID, đúng luật gom Family (`0 FAMILY_DIFF_MISMATCH`).
   - Cân bằng 100% cặp `$...$`, `{...}`, `\left...\right`.
   - Đạt đủ 8 luật `latex_polish.py` + luật Shuffle-Safe (`0 STRAY_CHON_HEADER`, `0 UNFLAGGED_OPT_REF`), không có `\begin{align}`, không còn chữ nháp/kiến thức vượt cấp.
   - Khớp đáp án ↔ lời giải chi tiết, đủ 4 ý Đúng/Sai.
2. **Tầng 1B — Kiểm giải số tự động (Python, 0 token)**:
   Chạy `scripts/verify_math_tier1.py` kiểm giải số các câu tính toán tường minh (giới hạn, giá trị hàm, phương trình...) → sửa triệt để 100% câu lệch đáp án gốc.
3. **Tầng 2 — AI rà soát chéo có chọn lọc**:
   - Chỉ dùng AI rà soát chéo các câu tự soạn, câu VD/VDC, câu lý thuyết và các câu bị Tầng 1 gắn cờ.
   - **Không** mở trình duyệt kiểm tra lặp lại theo từng chuyên đề; chỉ mở trình duyệt khi sửa UI hoặc thêm kiểu hình TikZ mới.
   - Kiểm tra cú pháp JS/JSON bằng Python (không giả định có `node --check` trên máy Windows).
4. **Báo cáo bàn giao**: Tổng số câu nguồn → Số câu loại trùng → Phân bổ theo Dạng (`material_id`) → Số Chùm / Master / Variant → Kết quả QA 3 tầng & các lỗi đề gốc đã sửa.
