// ============================================================================
// TOÁN SMART - SHARED LIVE TIKZ STUDIO MODAL (SINGLE SOURCE OF TRUTH)
// Phiên bản tinh gọn: Canvas vẽ/kéo-thả cơ bản + Thanh thuộc tính ngữ cảnh + Code TikZ 2 chiều
// Dùng chung cho Import Studio & Quản Lý Học Liệu (Material Manage)
// ============================================================================

(function (global) {
    'use strict';

    const TIKZ_TEMPLATES = {
        bbt_cubic: `\\begin{tikzpicture}\n\\tkzTabInit{$x$ / 1, $y'$ / 1, $y$ / 2}{$-\\infty$, $-1$, $3$, $+\\infty$}\n\\tkzTabLine{, +, 0, -, 0, +, }\n\\tkzTabVar{-/ $-\\infty$, +/ $4$, -/ $-2$, +/ $+\\infty$}\n\\end{tikzpicture}`,
        bbt_rational: `\\begin{tikzpicture}\n\\tkzTabInit{$x$ / 1, $y'$ / 1, $y$ / 2}{$-\\infty$, $1$, $+\\infty$}\n\\tkzTabLine{, +, d, +, }\n\\tkzTabVar{-/ $2$, +D-/ $+\\infty$/ $-\\infty$, +/ $2$}\n\\end{tikzpicture}`,
        graph_cubic: `\\begin{tikzpicture}[scale=0.85,>=stealth]\n\\draw[->] (-2.5,0) -- (3.8,0) node[below] {$x$};\n\\draw[->] (0,-3.2) -- (0,3.2) node[right] {$y$};\n\\node[below left] at (0,0) {$O$};\n\\draw[dashed] (0,2) -- (2,2) -- (2,0);\n\\node[left] at (0,2) {$2$};\n\\node[left] at (0,-2) {$-2$};\n\\node[below] at (1,0) {$1$};\n\\node[below] at (2,0) {$2$};\n\\draw[line width=1.1pt,smooth,samples=100,domain=-1.2:3.1] plot (\\x,{-(\\x)^3 + 3*(\\x)^2 - 2});\n\\end{tikzpicture}`,
        graph_oblique: null,
        geometry_pyramid: `\\begin{tikzpicture}[scale=1]\n\\coordinate (A) at (0,0);\n\\coordinate (B) at (1.3,-1.2);\n\\coordinate (C) at (4.2,-1.2);\n\\coordinate (D) at (3.6,0);\n\\coordinate (S) at (0,3.2);\n\\draw[dashed] (A) -- (D) (A) -- (B) (S) -- (A);\n\\draw (B) -- (C) -- (D) -- (S) -- (B) (S) -- (C);\n\\tkzMarkRightAngle(S,A,D)\n\\tkzMarkRightAngle(S,A,B)\n\\node[left] at (A) {$A$};\n\\node[below left] at (B) {$B$};\n\\node[below right] at (C) {$C$};\n\\node[right] at (D) {$D$};\n\\node[above] at (S) {$S$};\n\\end{tikzpicture}`,
        geometry_prism: `\\begin{tikzpicture}[scale=1]\n\\coordinate (A) at (0,0);\n\\coordinate (B) at (1.5,-1.1);\n\\coordinate (C) at (3.8,0);\n\\coordinate (A1) at (0,3.0);\n\\coordinate (B1) at (1.5,1.9);\n\\coordinate (C1) at (3.8,3.0);\n\\draw[dashed] (A) -- (C);\n\\draw (A) -- (B) -- (C) (A1) -- (B1) -- (C1) -- cycle (A) -- (A1) (B) -- (B1) (C) -- (C1);\n\\tkzMarkRightAngle(A1,A,B)\n\\node[left] at (A) {$A$};\n\\node[below] at (B) {$B$};\n\\node[right] at (C) {$C$};\n\\node[left] at (A1) {$A'$};\n\\node[above left] at (B1) {$B'$};\n\\node[right] at (C1) {$C'$};\n\\end{tikzpicture}`,
        geometry_cone: `\\begin{tikzpicture}[scale=1]\n\\coordinate (O) at (0,0);\n\\coordinate (S) at (0,3.2);\n\\coordinate (A) at (-2.2,0);\n\\coordinate (B) at (2.2,0);\n\\draw[dashed] (2.2,0) arc (0:180:2.2 and 0.65);\n\\draw (-2.2,0) arc (180:360:2.2 and 0.65);\n\\draw[dashed] (A) -- (B) (S) -- (O);\n\\draw (S) -- (A) (S) -- (B);\n\\tkzMarkRightAngle(S,O,B)\n\\node[below] at (O) {$O$};\n\\node[above] at (S) {$S$};\n\\node[left] at (A) {$A$};\n\\node[right] at (B) {$B$};\n\\end{tikzpicture}`,
        geometry_cylinder: `\\begin{tikzpicture}\n\\draw (0,0) ellipse (1.2cm and 0.4cm);\n\\draw (0,2.5) ellipse (1.2cm and 0.4cm);\n\\draw (-1.2,0) -- (-1.2,2.5);\n\\draw (1.2,0) -- (1.2,2.5);\n\\draw[dashed] (0,0) -- (1.2,0) node[midway,below] {$r$};\n\\draw[dashed] (1.5,0) -- (1.5,2.5) node[midway,right] {$h$};\n\\end{tikzpicture}`
    };

    const MODAL_HTML = `
    <div class="admin-modal" id="tikzStudioModal" style="z-index: 1065; padding: 10px;">
        <div class="admin-modal-content" style="max-width: 98vw; width: 1380px; height: 92vh; max-height: 92vh; padding: 0; border-radius: 16px; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.45); background: #FFFFFF;">
            <!-- Header Top Bar (5 cụm thiết yếu) -->
            <div id="tikzStudioHeader" style="display: flex; justify-content: space-between; align-items: center; background: #0F172A; color: #FFFFFF; padding: 8px 16px; border-bottom: 1px solid #334155; flex-wrap: wrap; gap: 8px;">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <div style="width: 32px; height: 32px; border-radius: 8px; background: linear-gradient(135deg, #2563EB, #4F46E5); display: flex; align-items: center; justify-content: center; font-size: 0.95rem;">
                        <i class="fa-solid fa-vector-square"></i>
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <h3 style="margin: 0; font-size: 0.98rem; font-weight: 800; color: #F8FAFC;">Live TikZ Studio</h3>
                        <span id="tikzStudioKindBadge" style="background: #10B981; color: #FFFFFF; font-size: 0.65rem; font-weight: 800; padding: 2px 7px; border-radius: 6px;">CANVAS OXY</span>
                        <span id="tikzStudioPreviewStatus" style="font-size: 0.72rem; color: #34D399; font-weight: 700;">Sẵn sàng</span>
                    </div>
                </div>

                <!-- Center Controls: Undo/Redo, Lưới Oxy, Trục Oxy, Xem như học sinh -->
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                    <div style="display: flex; background: #1E293B; border: 1px solid #334155; border-radius: 8px; overflow: hidden;">
                        <button id="btnCanvasUndo" type="button" onclick="TikZCanvasStudio.undo()" title="Hoàn tác (Ctrl+Z)" style="padding: 5px 9px; border: none; background: transparent; color: #E2E8F0; cursor: pointer; font-size: 0.8rem;"><i class="fa-solid fa-rotate-left"></i></button>
                        <button id="btnCanvasRedo" type="button" onclick="TikZCanvasStudio.redo()" title="Làm lại (Ctrl+Y)" style="padding: 5px 9px; border: none; border-left: 1px solid #334155; background: transparent; color: #E2E8F0; cursor: pointer; font-size: 0.8rem;"><i class="fa-solid fa-rotate-right"></i></button>
                    </div>

                    <button id="btnToggleEditorGrid" type="button" onclick="TikZCanvasStudio.toggleEditorGrid()" title="Bật/tắt lưới Oxy &amp; bắt lưới 0.5 (chỉ hiện trong Studio)" style="padding: 5px 10px; border-radius: 8px; border: 1px solid #3B82F6; background: #1E40AF; color: #FFFFFF; font-size: 0.74rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <i class="fa-solid fa-border-all"></i> Lưới Oxy
                    </button>
                    <button id="btnToggleRealAxes" type="button" onclick="TikZCanvasStudio.toggleRealAxes()" title="Bật/tắt hệ trục Oxy thật in ra cho học sinh" style="padding: 5px 10px; border-radius: 8px; border: 1px solid #334155; background: #1E293B; color: #FFFFFF; font-size: 0.74rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <i class="fa-solid fa-arrows-up-down-left-right"></i> Trục Oxy
                    </button>
                    <button id="btnToggleStudentView" type="button" onclick="TikZCanvasStudio.toggleStudentPreview()" title="Xem trước đúng như Học sinh thấy (ẩn lưới &amp; tay nắm)" style="padding: 5px 10px; border-radius: 8px; border: 1px solid #334155; background: #1E293B; color: #FFFFFF; font-size: 0.74rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <i class="fa-solid fa-eye"></i> Xem như học sinh
                    </button>
                    <button id="btnToggleCodePane" type="button" onclick="TikZCanvasStudio.toggleCodePane()" title="Ẩn hoặc hiện khung Code TikZ bên phải" style="padding: 5px 10px; border-radius: 8px; border: 1px solid #3B82F6; background: #1E40AF; color: #FFFFFF; font-size: 0.74rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <i class="fa-solid fa-code"></i> Code TikZ
                    </button>
                </div>

                <!-- Apply & Close -->
                <div style="display: flex; gap: 8px; align-items: center;">
                    <button type="button" class="btn btn-primary" onclick="applyTikzStudioToQuestion()" style="width: auto; padding: 7px 16px; border-radius: 8px; background: #10B981; color: #FFFFFF; border: none; font-weight: 800; font-size: 0.82rem; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);">
                        <i class="fa-solid fa-floppy-disk"></i> Áp Dụng Vào Câu Hỏi
                    </button>
                    <button type="button" onclick="closeTikzStudioModal()" style="border: none; background: #334155; color: #E2E8F0; width: 32px; height: 32px; border-radius: 8px; font-size: 1rem; cursor: pointer; display: flex; align-items: center; justify-content: center;" title="Đóng">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>

            <!-- Conflict / Warning Banner -->
            <div id="tikzSyncConflictBar" style="display: none; padding: 7px 16px; border-bottom: 1px solid transparent; font-size: 0.77rem; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;"></div>

            <!-- 3-Region Workspace: Left Tools | Center Canvas | Right Code TikZ -->
            <div style="flex: 1; display: flex; overflow: hidden; min-height: 0; position: relative;">
                <!-- Region 1: Left Slim Toolbar (Vẽ cơ bản + Mẫu +) -->
                <div style="width: 62px; flex-shrink: 0; background: #F8FAFC; border-right: 1px solid #E2E8F0; display: flex; flex-direction: column; align-items: center; padding: 10px 6px; gap: 6px; overflow-y: auto;">
                    <span style="font-size: 0.6rem; font-weight: 800; color: #94A3B8; text-transform: uppercase;">Vẽ hình</span>
                    <button type="button" data-canvas-tool="select" onclick="TikZCanvasStudio.setTool('select')" title="Chọn / Kéo đỉnh &amp; Hình (Esc)" style="width: 46px; height: 40px; border-radius: 9px; border: 1px solid #1D4ED8; background: #2563EB; color: #FFFFFF; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;">
                        <i class="fa-solid fa-arrow-pointer" style="font-size: 0.85rem;"></i>
                        <span style="font-size: 0.58rem; font-weight: 700;">Chọn</span>
                    </button>
                    <button type="button" data-canvas-tool="point" onclick="TikZCanvasStudio.setTool('point')" title="Đặt Điểm / Đỉnh" style="width: 46px; height: 40px; border-radius: 9px; border: 1px solid #E2E8F0; background: #FFFFFF; color: #334155; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;">
                        <i class="fa-solid fa-location-dot" style="font-size: 0.85rem;"></i>
                        <span style="font-size: 0.58rem; font-weight: 700;">Điểm</span>
                    </button>
                    <button type="button" data-canvas-tool="segment" onclick="TikZCanvasStudio.setTool('segment')" title="Vẽ Đoạn thẳng (hỗ trợ Liền / Đứt / Màu)" style="width: 46px; height: 40px; border-radius: 9px; border: 1px solid #E2E8F0; background: #FFFFFF; color: #334155; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;">
                        <i class="fa-solid fa-minus" style="font-size: 0.85rem; transform: rotate(-30deg);"></i>
                        <span style="font-size: 0.58rem; font-weight: 700;">Đoạn</span>
                    </button>
                    <button type="button" data-canvas-tool="arrow" onclick="TikZCanvasStudio.setTool('arrow')" title="Vẽ Mũi tên / Vectơ" style="width: 46px; height: 40px; border-radius: 9px; border: 1px solid #E2E8F0; background: #FFFFFF; color: #334155; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;">
                        <i class="fa-solid fa-arrow-right-long" style="font-size: 0.85rem; transform: rotate(-30deg);"></i>
                        <span style="font-size: 0.58rem; font-weight: 700;">Mũi tên</span>
                    </button>
                    <button type="button" data-canvas-tool="polygon" onclick="TikZCanvasStudio.setTool('polygon')" title="Vẽ Đa giác / Đường gấp khúc" style="width: 46px; height: 40px; border-radius: 9px; border: 1px solid #E2E8F0; background: #FFFFFF; color: #334155; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;">
                        <i class="fa-solid fa-draw-polygon" style="font-size: 0.85rem;"></i>
                        <span style="font-size: 0.58rem; font-weight: 700;">Đa giác</span>
                    </button>
                    <button type="button" data-canvas-tool="circle" onclick="TikZCanvasStudio.setTool('circle')" title="Vẽ Đường tròn" style="width: 46px; height: 40px; border-radius: 9px; border: 1px solid #E2E8F0; background: #FFFFFF; color: #334155; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;">
                        <i class="fa-regular fa-circle" style="font-size: 0.85rem;"></i>
                        <span style="font-size: 0.58rem; font-weight: 700;">Tròn</span>
                    </button>
                    <button type="button" data-canvas-tool="ellipse" onclick="TikZCanvasStudio.setTool('ellipse')" title="Vẽ Hình Elip (đáy nón/trụ)" style="width: 46px; height: 40px; border-radius: 9px; border: 1px solid #E2E8F0; background: #FFFFFF; color: #334155; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;">
                        <i class="fa-solid fa-circle-dot" style="font-size: 0.85rem;"></i>
                        <span style="font-size: 0.58rem; font-weight: 700;">Elip</span>
                    </button>
                    <button type="button" data-canvas-tool="text" onclick="TikZCanvasStudio.setTool('text')" title="Thêm Nhãn chữ &amp; Công thức Toán (LaTeX)" style="width: 46px; height: 40px; border-radius: 9px; border: 1px solid #E2E8F0; background: #FFFFFF; color: #334155; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;">
                        <i class="fa-solid fa-font" style="font-size: 0.85rem;"></i>
                        <span style="font-size: 0.58rem; font-weight: 700;">Chữ/Toán</span>
                    </button>

                    <div style="width: 38px; height: 1px; background: #CBD5E1; margin: 3px 0;"></div>

                    <button id="btnTikzTemplateMenu" type="button" onclick="toggleTikzTemplatePopover(event)" title="Chèn thêm mẫu có sẵn vào Canvas (giữ nguyên hình cũ)" style="width: 46px; height: 44px; border-radius: 9px; border: 1.5px solid #C4B5FD; background: #F5F3FF; color: #5B21B6; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;">
                        <i class="fa-solid fa-shapes" style="font-size: 0.85rem;"></i>
                        <span style="font-size: 0.58rem; font-weight: 800;">Mẫu +</span>
                    </button>
                </div>

                <!-- Popover Chèn Nhanh Hình Mẫu (nối thêm vào Canvas, không xóa hình cũ) -->
                <div id="tikzTemplatePopover" style="display: none; position: absolute; left: 68px; bottom: 16px; width: 256px; background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 12px; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.22); padding: 10px; z-index: 30;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid #E2E8F0;">
                        <span style="font-size: 0.76rem; font-weight: 800; color: #1E293B;"><i class="fa-solid fa-plus-circle" style="color: #6366F1;"></i> Chèn thêm mẫu vào Canvas</span>
                        <button type="button" onclick="toggleTikzTemplatePopover(event, false)" style="border: none; background: transparent; color: #64748B; cursor: pointer; font-size: 0.8rem;"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                    <div style="font-size: 0.69rem; color: #64748B; margin-bottom: 8px; line-height: 1.35;">Hình cũ trên Canvas vẫn được giữ nguyên (có thể Undo).</div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
                        <button type="button" onclick="appendTikzTemplate('bbt_cubic')" style="padding: 7px 8px; font-size: 0.74rem; font-weight: 700; border-radius: 7px; border: 1px solid #CBD5E1; background: #F8FAFC; color: #0F172A; cursor: pointer; text-align: left;"><i class="fa-solid fa-table-cells" style="color:#059669;margin-right:4px;"></i>BBT bậc 3</button>
                        <button type="button" onclick="appendTikzTemplate('bbt_rational')" style="padding: 7px 8px; font-size: 0.74rem; font-weight: 700; border-radius: 7px; border: 1px solid #CBD5E1; background: #F8FAFC; color: #0F172A; cursor: pointer; text-align: left;"><i class="fa-solid fa-table-columns" style="color:#059669;margin-right:4px;"></i>BBT có ||</button>
                        <button type="button" onclick="appendTikzTemplate('graph_cubic')" style="padding: 7px 8px; font-size: 0.74rem; font-weight: 700; border-radius: 7px; border: 1px solid #CBD5E1; background: #F8FAFC; color: #0F172A; cursor: pointer; text-align: left;"><i class="fa-solid fa-wave-square" style="color:#2563EB;margin-right:4px;"></i>Đồ thị bậc 3</button>
                        <button type="button" onclick="appendTikzTemplate('graph_oblique')" style="padding: 7px 8px; font-size: 0.74rem; font-weight: 700; border-radius: 7px; border: 1px solid #CBD5E1; background: #F8FAFC; color: #0F172A; cursor: pointer; text-align: left;"><i class="fa-solid fa-chart-line" style="color:#2563EB;margin-right:4px;"></i>TC Xiên</button>
                        <button type="button" onclick="appendTikzTemplate('geometry_pyramid')" style="padding: 7px 8px; font-size: 0.74rem; font-weight: 700; border-radius: 7px; border: 1px solid #CBD5E1; background: #F8FAFC; color: #0F172A; cursor: pointer; text-align: left;"><i class="fa-solid fa-caret-up" style="color:#7C3AED;margin-right:4px;"></i>Hình chóp</button>
                        <button type="button" onclick="appendTikzTemplate('geometry_prism')" style="padding: 7px 8px; font-size: 0.74rem; font-weight: 700; border-radius: 7px; border: 1px solid #CBD5E1; background: #F8FAFC; color: #0F172A; cursor: pointer; text-align: left;"><i class="fa-solid fa-cube" style="color:#7C3AED;margin-right:4px;"></i>Lăng trụ</button>
                        <button type="button" onclick="appendTikzTemplate('geometry_cone')" style="padding: 7px 8px; font-size: 0.74rem; font-weight: 700; border-radius: 7px; border: 1px solid #CBD5E1; background: #F8FAFC; color: #0F172A; cursor: pointer; text-align: left;"><i class="fa-solid fa-traffic-cone" style="color:#D97706;margin-right:4px;"></i>Hình nón</button>
                        <button type="button" onclick="appendTikzTemplate('geometry_cylinder')" style="padding: 7px 8px; font-size: 0.74rem; font-weight: 700; border-radius: 7px; border: 1px solid #CBD5E1; background: #F8FAFC; color: #0F172A; cursor: pointer; text-align: left;"><i class="fa-regular fa-circle" style="color:#D97706;margin-right:4px;"></i>Hình trụ</button>
                    </div>
                </div>

                <!-- Region 2: Center Interactive Canvas + Contextual Compact Property Bar -->
                <div style="flex: 1; position: relative; display: flex; flex-direction: column; background: #FFFFFF; overflow: hidden; min-width: 0;">
                    <!-- Thanh thuộc tính ngữ cảnh siêu gọn (tự hiện khi vẽ nét hoặc khi chọn 1 đối tượng) -->
                    <div id="tikzCompactPropBar" style="display: none; align-items: center; flex-wrap: wrap; gap: 8px; padding: 6px 12px; background: #F8FAFC; border-bottom: 1px solid #CBD5E1; z-index: 6;"></div>

                    <div style="flex: 1; position: relative; overflow: hidden; min-height: 0;">
                        <div id="tikzCanvasStage" style="width: 100%; height: 100%; position: relative; overflow: hidden;"></div>

                        <!-- Floating Top-Right Zoom Bar -->
                        <div style="position: absolute; top: 10px; right: 12px; display: flex; gap: 4px; background: rgba(255,255,255,0.92); backdrop-filter: blur(4px); padding: 4px; border-radius: 9px; border: 1px solid #CBD5E1; box-shadow: 0 2px 8px rgba(15,23,42,0.08); z-index: 5;">
                            <button type="button" onclick="TikZCanvasStudio.zoomBy(0.85)" title="Thu nhỏ" style="padding: 4px 9px; border-radius: 6px; border: none; background: #F1F5F9; color: #334155; font-weight: 800; font-size: 0.78rem; cursor: pointer;"><i class="fa-solid fa-magnifying-glass-minus"></i></button>
                            <button type="button" onclick="TikZCanvasStudio.fitViewportToScene()" title="Căn vừa toàn hình" style="padding: 4px 9px; border-radius: 6px; border: none; background: #EFF6FF; color: #1D4ED8; font-weight: 700; font-size: 0.74rem; cursor: pointer;">Vừa khung</button>
                            <button type="button" onclick="TikZCanvasStudio.zoomBy(1.18)" title="Phóng to" style="padding: 4px 9px; border-radius: 6px; border: none; background: #F1F5F9; color: #334155; font-weight: 800; font-size: 0.78rem; cursor: pointer;"><i class="fa-solid fa-magnifying-glass-plus"></i></button>
                        </div>

                        <!-- Floating Bottom-Left Coordinate & Tool HUD -->
                        <div id="tikzCanvasCoordHud" style="position: absolute; bottom: 10px; left: 12px; background: rgba(255,255,255,0.94); backdrop-filter: blur(4px); padding: 5px 11px; border-radius: 8px; border: 1px solid #CBD5E1; box-shadow: 0 2px 8px rgba(15,23,42,0.07); font-size: 0.73rem; pointer-events: none; z-index: 5; max-width: calc(100% - 210px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            (0; 0)
                        </div>

                        <!-- Floating Bottom-Right Collapsible Reference Image -->
                        <div id="tikzStudioRefImgWrap" style="display: none; position: absolute; bottom: 10px; right: 12px; background: rgba(255,255,255,0.97); backdrop-filter: blur(6px); padding: 8px 10px; border-radius: 10px; border: 1px dashed #64748B; box-shadow: 0 6px 18px rgba(15,23,42,0.14); z-index: 6; width: 224px;">
                            <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 0.72rem; font-weight: 800; color: #334155; margin-bottom: 5px;">
                                <span><i class="fa-regular fa-image" style="color: #4F46E5;"></i> Ảnh tham chiếu</span>
                                <div style="display: flex; gap: 4px;">
                                    <button type="button" onclick="openTikzRefLightbox()" title="Phóng to ảnh gốc" style="border: none; background: #EEF2FF; color: #4F46E5; border-radius: 4px; padding: 2px 6px; font-size: 0.68rem; font-weight: 700; cursor: pointer;"><i class="fa-solid fa-up-right-and-down-left-from-center"></i></button>
                                    <button type="button" onclick="const b=document.getElementById('tikzStudioRefBody'); b.style.display = b.style.display === 'none' ? 'block' : 'none';" style="border: none; background: #E2E8F0; color: #334155; border-radius: 4px; padding: 2px 6px; font-size: 0.68rem; font-weight: 700; cursor: pointer;">Thu/Mở</button>
                                </div>
                            </div>
                            <div id="tikzStudioRefBody">
                                <div style="position: relative; text-align: center; background: #F8FAFC; border-radius: 6px; padding: 3px; border: 1px solid #E2E8F0;">
                                    <img id="tikzStudioRefImg" src="" alt="Ảnh tham chiếu" onclick="openTikzRefLightbox()" title="Bấm để phóng to ảnh tham chiếu" style="max-height: 118px; max-width: 100%; object-fit: contain; border-radius: 4px; display: inline-block; cursor: zoom-in;">
                                </div>
                                <div style="display: flex; gap: 5px; margin-top: 6px;">
                                    <button id="btnTikzRefOverlayToggle" type="button" onclick="toggleTikzRefOverlay()" style="flex: 1; padding: 4px 7px; font-size: 0.7rem; font-weight: 700; border-radius: 6px; border: 1px solid #CBD5E1; background: #FFFFFF; color: #334155; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
                                        <i class="fa-solid fa-layer-group"></i> Lớp nền mờ
                                    </button>
                                </div>
                                <div id="tikzRefOverlayControls" style="display: none; margin-top: 7px; padding-top: 7px; border-top: 1px solid #E2E8F0; font-size: 0.69rem; color: #334155;">
                                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 2px;">
                                        <span style="font-weight: 700;">Độ mờ</span>
                                        <span id="tikzRefOpacityVal" style="color: #4F46E5; font-weight: 800;">35%</span>
                                    </div>
                                    <input id="tikzRefOpacityRange" type="range" min="0.10" max="0.85" step="0.05" value="0.35" oninput="onTikzRefOpacityInput(this.value)" style="width: 100%; accent-color: #4F46E5; margin-bottom: 5px; cursor: pointer;">
                                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 2px;">
                                        <span style="font-weight: 700;">Thu phóng</span>
                                        <span id="tikzRefScaleVal" style="color: #4F46E5; font-weight: 800;">100%</span>
                                    </div>
                                    <input id="tikzRefScaleRange" type="range" min="0.40" max="2.20" step="0.05" value="1" oninput="onTikzRefScaleInput(this.value)" style="width: 100%; accent-color: #4F46E5; margin-bottom: 6px; cursor: pointer;">
                                    <div style="display: flex; gap: 5px;">
                                        <button id="btnTikzRefMoveToggle" type="button" onclick="toggleTikzRefMoveMode()" title="Bật để kéo dịch vị trí ảnh nền khớp với gốc O" style="flex: 1; padding: 4px 6px; font-size: 0.68rem; font-weight: 700; border-radius: 6px; border: 1px solid #CBD5E1; background: #FFFFFF; color: #334155; cursor: pointer;">
                                            <i class="fa-solid fa-up-down-left-right"></i> Kéo chỉnh vị trí
                                        </button>
                                        <button type="button" onclick="resetTikzRefOverlay()" title="Đưa ảnh nền về mặc định" style="padding: 4px 7px; font-size: 0.68rem; font-weight: 700; border-radius: 6px; border: 1px solid #CBD5E1; background: #F8FAFC; color: #475569; cursor: pointer;">
                                            Đặt lại
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Region 3: Right Panel — Always-on Live 2-Way Code TikZ (có nút ẩn gọn) -->
                <div id="tikzCodePane" style="width: 365px; max-width: 36vw; flex-shrink: 0; display: flex; flex-direction: column; background: #0B0F19; border-left: 1px solid #1E293B; overflow: hidden;">
                    <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: #111827; border-bottom: 1px solid #1F2937; gap: 6px;">
                        <span style="font-size: 0.78rem; font-weight: 800; color: #E2E8F0; display: flex; align-items: center; gap: 6px;">
                            <i class="fa-solid fa-code" style="color: #38BDF8;"></i> Code TikZ (2 chiều)
                        </span>
                        <div style="display: flex; align-items: center; gap: 5px;">
                            <button id="btnCopyTikzCode" type="button" onclick="copyTikzStudioCode()" style="padding: 4px 9px; font-size: 0.71rem; font-weight: 700; border-radius: 6px; background: #1E293B; border: 1px solid #334155; color: #CBD5E1; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;">
                                <i class="fa-regular fa-copy"></i> Sao chép
                            </button>
                            <button id="btnHideCodePane" type="button" onclick="TikZCanvasStudio.toggleCodePane(false)" title="Ẩn khung Code TikZ" style="padding: 4px 8px; font-size: 0.71rem; font-weight: 700; border-radius: 6px; background: #1E293B; border: 1px solid #334155; color: #94A3B8; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                                <i class="fa-solid fa-chevron-right"></i> Ẩn
                            </button>
                        </div>
                    </div>
                    <textarea id="tikzStudioTextarea" spellcheck="false" oninput="onLiveTikzCodeInput()" onchange="onLiveTikzCodeInput()" placeholder="\\begin{tikzpicture} ... \\end{tikzpicture}" style="flex: 1; width: 100%; background: #0B0F19; color: #38BDF8; font-family: 'Consolas', 'Fira Code', 'Courier New', monospace; font-size: 12.5px; line-height: 1.55; padding: 12px 14px; border: none; resize: none; outline: none; tab-size: 2; overflow: auto; box-sizing: border-box;"></textarea>
                </div>
            </div>
        </div>
        <!-- Lightbox phóng to Ảnh tham chiếu -->
        <div id="tikzRefLightboxModal" onclick="if(event.target===this) closeTikzRefLightbox();" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.82); backdrop-filter: blur(3px); z-index: 1090; align-items: center; justify-content: center; padding: 24px;">
            <div style="position: relative; background: #FFFFFF; border-radius: 14px; padding: 14px 16px; max-width: 90vw; max-height: 88vh; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 24px 48px rgba(0,0,0,0.35);">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px;">
                    <span style="font-size: 0.9rem; font-weight: 800; color: #1E293B;"><i class="fa-regular fa-image" style="color: #4F46E5; margin-right: 6px;"></i>Ảnh tham chiếu gốc từ tài liệu</span>
                    <button type="button" onclick="closeTikzRefLightbox()" style="border: none; background: #F1F5F9; color: #334155; width: 30px; height: 30px; border-radius: 8px; cursor: pointer; font-weight: 800;"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div style="overflow: auto; text-align: center; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px;">
                    <img id="tikzRefLightboxImg" src="" alt="Ảnh tham chiếu phóng to" style="max-width: 82vw; max-height: 74vh; object-fit: contain; display: inline-block;">
                </div>
            </div>
        </div>
    </div>`;

    let activeQuestion = null;
    let activeOnApply = null;
    let currentTikzKind = 'geometry';
    let activeStudioGraphSpec = null;
    let initialStudioTikz = '';
    let liveTikzDebounceTimer = null;
    let popoverOutsideBound = false;

    function ensureMounted() {
        if (!document.getElementById('tikzStudioSharedStyles')) {
            const st = document.createElement('style');
            st.id = 'tikzStudioSharedStyles';
            st.textContent = `
                #tikzStudioModal { display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); backdrop-filter: blur(4px); z-index: 1065; align-items: center; justify-content: center; padding: 10px; opacity: 0; pointer-events: none; transition: opacity 0.2s ease; }
                #tikzStudioModal.active { display: flex; opacity: 1; pointer-events: all; }
                #tikzInteractiveOverlaySvg .tikz-vertex-handle { opacity: 0; transition: opacity 0.12s ease; pointer-events: all; }
                #tikzInteractiveOverlaySvg .tikz-vertex-handle:hover,
                #tikzInteractiveOverlaySvg .tikz-vertex-handle.is-active { opacity: 0.95; }
            `;
            document.head.appendChild(st);
        }
        if (!document.getElementById('tikzStudioModal')) {
            const wrap = document.createElement('div');
            wrap.innerHTML = MODAL_HTML.trim();
            document.body.appendChild(wrap.firstElementChild);
        }
        if (!popoverOutsideBound) {
            popoverOutsideBound = true;
            document.addEventListener('click', (ev) => {
                const pop = document.getElementById('tikzTemplatePopover');
                const btn = document.getElementById('btnTikzTemplateMenu');
                if (!pop || pop.style.display === 'none') return;
                if (!pop.contains(ev.target) && (!btn || !btn.contains(ev.target))) {
                    pop.style.display = 'none';
                }
            });
            document.addEventListener('keydown', (ev) => {
                if (ev.key === 'Escape') {
                    const lb = document.getElementById('tikzRefLightboxModal');
                    if (lb && lb.style.display !== 'none') {
                        ev.stopPropagation();
                        closeTikzRefLightbox();
                    }
                }
            }, true);
        }
    }

    function cleanQuestionTikzAndImages(q) {
        if (!q || !q.question_text) return;
        if (/class=["'][^"']*ts-media\b/i.test(q.question_text)) return;

        const hasVisibleText = (s) => String(s || '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/gi, ' ')
            .trim().length > 0;

        const insertTokenOrStrip = (source, regex) => {
            const m = regex.exec(source);
            if (!m) return source;
            const before = source.slice(0, m.index);
            const after = source.slice(m.index + m[0].length);
            const alreadyHasToken = /\[\[\s*HINH\s*\]\]/i.test(before + after);
            const needsInlineToken = !alreadyHasToken && hasVisibleText(after);
            const replacement = needsInlineToken ? '\n[[HINH]]\n' : '';
            const cleanedAfter = after.replace(regex, '');
            let merged = `${before}${replacement}${cleanedAfter}`;
            merged = merged
                .replace(/(?:<br\s*\/?>|\s)+\[\[\s*HINH\s*\]\]/gi, '\n[[HINH]]')
                .replace(/\[\[\s*HINH\s*\]\](?:<br\s*\/?>|\s)+/gi, '[[HINH]]\n');
            return merged.trim();
        };

        const tikzRegex = /\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/i;
        const tikzMatch = q.question_text.match(tikzRegex);
        if (tikzMatch && tikzMatch[0]) {
            if (!q.tikz_code || !q.tikz_code.trim()) {
                q.tikz_code = tikzMatch[0].trim();
            }
            q.question_text = insertTokenOrStrip(q.question_text, /\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/gi);
        }

        const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/i;
        const imgMatch = q.question_text.match(imgRegex);
        if (imgMatch && imgMatch[1]) {
            if (!q.fallback_image_url) {
                q.fallback_image_url = imgMatch[1];
            }
            q.question_text = insertTokenOrStrip(q.question_text, /<img[^>]+src=["'][^"']+["'][^>]*>/gi);
        }
    }

    function detectTikzKind(tikzCode, q) {
        const t = (tikzCode || '').trim();
        if (/\\tkzTab(Init|Line|Var)/.test(t)) return 'variation_table';
        if (q && q.graph_spec) return 'function_graph';
        if (/plot\s*\(|\\begin\{axis\}|xtick|ytick/.test(t)) return 'function_graph';
        if (/\\draw\s*\[[^\]]*->[^\]]*\].*node.*\{\$?x\$?\}/.test(t)) return 'function_graph';
        if (/\\coordinate|\\tkzDefPoints|\\tkzMarkRightAngle|arc\s*\(/.test(t)) return 'geometry';

        const txt = ((q && q.question_text) || '').toLowerCase();
        if (txt.includes('bảng biến thiên')) return 'variation_table';
        if (txt.includes('đồ thị')) return 'function_graph';
        return 'geometry';
    }

    function updateKindBadge(kind) {
        currentTikzKind = kind;
        const badge = document.getElementById('tikzStudioKindBadge');
        if (!badge) return;
        if (kind === 'variation_table') badge.textContent = 'BẢNG BIẾN THIÊN';
        else if (kind === 'function_graph') badge.textContent = 'ĐỒ THỊ HÀM SỐ';
        else badge.textContent = 'HÌNH HỌC OXY';
    }

    function toggleTikzTemplatePopover(ev, forceState) {
        if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
        const pop = document.getElementById('tikzTemplatePopover');
        if (!pop) return;
        const nextOpen = typeof forceState === 'boolean' ? forceState : (pop.style.display === 'none' || !pop.style.display);
        pop.style.display = nextOpen ? 'block' : 'none';
    }

    function extractTikzParts(code) {
        const raw = String(code || '').trim();
        const m = raw.match(/\\begin\{tikzpicture\}(?:\[([^\]]*)\])?([\s\S]*?)\\end\{tikzpicture\}/i);
        if (!m) {
            return { hasEnv: false, opts: '', body: raw };
        }
        return { hasEnv: true, opts: m[1] || '', body: (m[2] || '').trim() };
    }

    function escapeRegExp(s) {
        return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    /**
     * Nối thêm hình mẫu vào mã TikZ hiện tại mà KHÔNG làm mất hình cũ trên Canvas.
     * Tự đổi tên \coordinate trùng nhau và bỏ qua vẽ lặp hệ trục tọa độ nếu đã có.
     */
    function mergeTemplateIntoExistingTikz(existingRaw, templateRaw) {
        const cur = extractTikzParts(existingRaw);
        const tpl = extractTikzParts(templateRaw);
        const hasDrawableCmds = /\\(draw|fill|filldraw|coordinate|node|tkzTab\w*|tkzMarkRightAngle|tkzDefPoints|shade|clip)\b/i.test(cur.body);

        if (!existingRaw.trim() || !hasDrawableCmds) {
            return templateRaw.trim();
        }

        const existingCoords = new Set();
        const coordRegex = /\\coordinate\s*\(\s*([^)\s]+)\s*\)/g;
        let cm;
        while ((cm = coordRegex.exec(cur.body)) !== null) {
            existingCoords.add(cm[1]);
        }

        let tplBody = tpl.body;
        const tplCoords = [];
        let tm;
        const tplCoordRegex = /\\coordinate\s*\(\s*([^)\s]+)\s*\)/g;
        while ((tm = tplCoordRegex.exec(tplBody)) !== null) {
            if (!tplCoords.includes(tm[1])) tplCoords.push(tm[1]);
        }

        const renameMap = {};
        tplCoords.forEach((name) => {
            if (existingCoords.has(name)) {
                let idx = 1;
                let cand = `${name}${idx}`;
                while (existingCoords.has(cand) || tplCoords.includes(cand)) {
                    idx++;
                    cand = `${name}${idx}`;
                }
                renameMap[name] = cand;
                existingCoords.add(cand);
            } else {
                existingCoords.add(name);
            }
        });

        const renamePairs = Object.entries(renameMap).sort((a, b) => b[0].length - a[0].length);
        if (renamePairs.length > 0) {
            renamePairs.forEach(([oldName, newName]) => {
                const esc = escapeRegExp(oldName);
                // Đổi tên trong mọi tham chiếu (A), ( A )
                tplBody = tplBody.replace(new RegExp(`\\(\\s*${esc}\\s*\\)`, 'g'), `(${newName})`);
                // Đổi tên trong danh sách tham số \tkzMarkRightAngle(S,A,B)
                tplBody = tplBody.replace(/\\tkzMarkRightAngle\s*\(([^)]+)\)/g, (full, args) => {
                    const updated = args.replace(new RegExp(`\\b${esc}\\b`, 'g'), newName);
                    return `\\tkzMarkRightAngle(${updated})`;
                });
            });
        }

        // Tránh vẽ lặp 2 trục tọa độ Ox, Oy nếu hình hiện tại đã có trục
        const existingHasAxes = /\\draw\s*\[[^\]]*->[^\]]*\]\s*\([^)]*,\s*0\s*\)|\\draw\s*\[[^\]]*->[^\]]*\]\s*\(\s*0\s*,/i.test(cur.body);
        if (existingHasAxes) {
            tplBody = tplBody
                .split('\n')
                .filter((line) => {
                    const t = line.trim();
                    if (/^\\draw\s*\[[^\]]*->[^\]]*\]\s*\([^)]*,\s*0\s*\)\s*--\s*\([^)]*,\s*0\s*\)/i.test(t)) return false;
                    if (/^\\draw\s*\[[^\]]*->[^\]]*\]\s*\(\s*0\s*,[^)]*\)\s*--\s*\(\s*0\s*,[^)]*\)/i.test(t)) return false;
                    if (/^\\node\s*(?:\[[^\]]*\])?\s*at\s*\(\s*0\s*,\s*0\s*\)\s*\{\s*\$?O\$?\s*\}\s*;?$/i.test(t)) return false;
                    return true;
                })
                .join('\n')
                .trim();
        }

        if (!cur.hasEnv) {
            return `\\begin{tikzpicture}${tpl.opts ? `[${tpl.opts}]` : ''}\n${cur.body}\n% --- Chèn thêm mẫu ---\n${tplBody}\n\\end{tikzpicture}`;
        }

        const openTag = `\\begin{tikzpicture}${cur.opts ? `[${cur.opts}]` : (tpl.opts ? `[${tpl.opts}]` : '')}`;
        return `${openTag}\n${cur.body}\n% --- Chèn thêm mẫu ---\n${tplBody}\n\\end{tikzpicture}`;
    }

    function appendTikzTemplate(type) {
        toggleTikzTemplatePopover(null, false);

        let tplTikz = TIKZ_TEMPLATES[type] || '';
        if (type === 'graph_oblique') {
            if (typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.renderFormulaGraph === 'function') {
                const res = TikZRenderer.renderFormulaGraph({
                    graph_mode: 'formula',
                    formula: '(x^2 + x + 1)/(x - 1)',
                    show_asymptotes: true,
                    show_extrema_dashed: true,
                    auto_bounds: true
                });
                if (res && res.tikz_code) tplTikz = res.tikz_code;
            }
        } else if (type === 'graph_cubic') {
            if (typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.renderFormulaGraph === 'function') {
                const res = TikZRenderer.renderFormulaGraph({
                    graph_mode: 'formula',
                    formula: '-x^3 + 3x^2 - 2',
                    show_asymptotes: true,
                    show_extrema_dashed: true,
                    auto_bounds: true
                });
                if (res && res.tikz_code) tplTikz = res.tikz_code;
            }
        }
        if (!tplTikz) return;

        const textarea = document.getElementById('tikzStudioTextarea');
        const currentRaw = textarea ? textarea.value : '';
        const merged = mergeTemplateIntoExistingTikz(currentRaw, tplTikz);

        activeStudioGraphSpec = null;
        if (textarea) textarea.value = merged;

        const kind = detectTikzKind(merged, activeQuestion);
        updateKindBadge(kind);

        if (typeof TikZCanvasStudio !== 'undefined' && typeof TikZCanvasStudio.syncFromCodeText === 'function') {
            TikZCanvasStudio.syncFromCodeText(merged, { pushHistory: true, fitViewport: true });
        }
    }

    function copyTikzStudioCode() {
        const ta = document.getElementById('tikzStudioTextarea');
        const btn = document.getElementById('btnCopyTikzCode');
        if (!ta) return;
        const text = ta.value || '';
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(text).catch(() => {});
        } else {
            ta.select();
            try { document.execCommand('copy'); } catch (_) {}
        }
        if (btn) {
            const orig = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-check" style="color:#34D399;"></i> Đã chép';
            setTimeout(() => { btn.innerHTML = orig; }, 1200);
        }
    }

    function onLiveTikzCodeInput() {
        if (typeof TikZCanvasStudio !== 'undefined' && TikZCanvasStudio._isSyncingFromCanvas) {
            return;
        }
        activeStudioGraphSpec = null;
        clearTimeout(liveTikzDebounceTimer);
        liveTikzDebounceTimer = setTimeout(() => {
            if (typeof TikZCanvasStudio !== 'undefined' && TikZCanvasStudio._isSyncingFromCanvas) {
                return;
            }
            const val = document.getElementById('tikzStudioTextarea')?.value || '';
            if (typeof TikZCanvasStudio !== 'undefined' && typeof TikZCanvasStudio.syncFromCodeText === 'function') {
                TikZCanvasStudio.syncFromCodeText(val, { pushHistory: true, fitViewport: false });
            }
        }, 40);
    }

    function closeTikzStudioModal() {
        closeTikzRefLightbox();
        if (typeof TikZCanvasStudio !== 'undefined' && typeof TikZCanvasStudio.setRefOverlayEnabled === 'function') {
            TikZCanvasStudio.setRefOverlayEnabled(false);
        }
        toggleTikzTemplatePopover(null, false);
        const modal = document.getElementById('tikzStudioModal');
        if (modal) modal.classList.remove('active');
    }

    function openTikzRefLightbox() {
        const refImg = document.getElementById('tikzStudioRefImg');
        const lb = document.getElementById('tikzRefLightboxModal');
        const lbImg = document.getElementById('tikzRefLightboxImg');
        if (!refImg || !refImg.getAttribute('src') || !lb || !lbImg) return;
        lbImg.src = refImg.src;
        lb.style.display = 'flex';
    }

    function closeTikzRefLightbox() {
        const lb = document.getElementById('tikzRefLightboxModal');
        if (lb) lb.style.display = 'none';
    }

    function syncTikzRefOverlayUi() {
        const ro = (typeof TikZCanvasStudio !== 'undefined' && TikZCanvasStudio.refOverlay)
            ? TikZCanvasStudio.refOverlay
            : { enabled: false, opacity: 0.35, scale: 1, moveMode: false };
        const btnToggle = document.getElementById('btnTikzRefOverlayToggle');
        const controls = document.getElementById('tikzRefOverlayControls');
        const opRange = document.getElementById('tikzRefOpacityRange');
        const opVal = document.getElementById('tikzRefOpacityVal');
        const scRange = document.getElementById('tikzRefScaleRange');
        const scVal = document.getElementById('tikzRefScaleVal');
        const btnMove = document.getElementById('btnTikzRefMoveToggle');

        if (btnToggle) {
            btnToggle.style.background = ro.enabled ? '#EEF2FF' : '#FFFFFF';
            btnToggle.style.borderColor = ro.enabled ? '#4F46E5' : '#CBD5E1';
            btnToggle.style.color = ro.enabled ? '#4338CA' : '#334155';
        }
        if (controls) controls.style.display = ro.enabled ? 'block' : 'none';
        if (opRange) opRange.value = String(ro.opacity ?? 0.35);
        if (opVal) opVal.textContent = `${Math.round((ro.opacity ?? 0.35) * 100)}%`;
        if (scRange) scRange.value = String(ro.scale ?? 1);
        if (scVal) scVal.textContent = `${Math.round((ro.scale ?? 1) * 100)}%`;
        if (btnMove) {
            btnMove.style.background = ro.moveMode ? '#FEF3C7' : '#FFFFFF';
            btnMove.style.borderColor = ro.moveMode ? '#D97706' : '#CBD5E1';
            btnMove.style.color = ro.moveMode ? '#B45309' : '#334155';
        }
    }

    function toggleTikzRefOverlay() {
        if (typeof TikZCanvasStudio === 'undefined' || typeof TikZCanvasStudio.setRefOverlayEnabled !== 'function') return;
        const cur = Boolean(TikZCanvasStudio.refOverlay && TikZCanvasStudio.refOverlay.enabled);
        TikZCanvasStudio.setRefOverlayEnabled(!cur);
        syncTikzRefOverlayUi();
    }

    function onTikzRefOpacityInput(val) {
        if (typeof TikZCanvasStudio !== 'undefined' && typeof TikZCanvasStudio.setRefOverlayOpacity === 'function') {
            TikZCanvasStudio.setRefOverlayOpacity(val);
        }
        const opVal = document.getElementById('tikzRefOpacityVal');
        if (opVal) opVal.textContent = `${Math.round(parseFloat(val) * 100)}%`;
    }

    function onTikzRefScaleInput(val) {
        if (typeof TikZCanvasStudio !== 'undefined' && typeof TikZCanvasStudio.setRefOverlayScale === 'function') {
            TikZCanvasStudio.setRefOverlayScale(val);
        }
        const scVal = document.getElementById('tikzRefScaleVal');
        if (scVal) scVal.textContent = `${Math.round(parseFloat(val) * 100)}%`;
    }

    function toggleTikzRefMoveMode() {
        if (typeof TikZCanvasStudio === 'undefined' || typeof TikZCanvasStudio.setRefOverlayMoveMode !== 'function') return;
        const cur = Boolean(TikZCanvasStudio.refOverlay && TikZCanvasStudio.refOverlay.moveMode);
        TikZCanvasStudio.setRefOverlayMoveMode(!cur);
        syncTikzRefOverlayUi();
    }

    function resetTikzRefOverlay() {
        if (typeof TikZCanvasStudio !== 'undefined' && typeof TikZCanvasStudio.resetRefOverlay === 'function') {
            TikZCanvasStudio.resetRefOverlay();
        }
        syncTikzRefOverlayUi();
    }

    function applyTikzStudioToQuestion() {
        if (typeof TikZCanvasStudio !== 'undefined' && TikZCanvasStudio.syncState === 'error_locked') {
            const proceed = confirm("Code TikZ hiện đang có lỗi cú pháp (cảnh báo đỏ). Bạn vẫn muốn lưu đoạn mã này vào câu hỏi?\n\nNhấn Cancel để quay lại sửa hoặc khôi phục bản đồng bộ gần nhất.");
            if (!proceed) return;
        }

        const finalTikz = (document.getElementById('tikzStudioTextarea')?.value || '').trim();
        if (!finalTikz) {
            alert("Mã TikZ đang trống. Vui lòng nhập hoặc vẽ hình trên Khung Oxy.");
            return;
        }

        const detectedFinalKind = detectTikzKind(finalTikz, null);
        const keptPureSmartGraph = !!(
            detectedFinalKind === 'function_graph' &&
            activeStudioGraphSpec &&
            initialStudioTikz &&
            finalTikz === initialStudioTikz.trim()
        );

        const result = {
            tikz_code: finalTikz,
            svg_code: null,
            preferred_diagram_view: 'tikz',
            graph_spec: keptPureSmartGraph ? JSON.parse(JSON.stringify(activeStudioGraphSpec)) : undefined
        };

        if (activeQuestion) {
            activeQuestion.tikz_code = result.tikz_code;
            activeQuestion.svg_code = null;
            activeQuestion.preferred_diagram_view = 'tikz';
            if (result.graph_spec) activeQuestion.graph_spec = result.graph_spec;
            else delete activeQuestion.graph_spec;
            cleanQuestionTikzAndImages(activeQuestion);
        }

        if (typeof activeOnApply === 'function') {
            activeOnApply(result);
        }

        closeTikzStudioModal();
        if (typeof global.showSmartAlert === 'function') {
            global.showSmartAlert('success', 'Đã lưu hình Vector TikZ', 'Hình vẽ đã được cập nhật và sẽ hiển thị sắc nét cho học sinh!');
        }
    }

    function open(questionObj, options = {}) {
        ensureMounted();
        activeQuestion = questionObj || {};
        activeOnApply = typeof options.onApply === 'function' ? options.onApply : null;

        cleanQuestionTikzAndImages(activeQuestion);

        let tikzCode = (activeQuestion.tikz_code && activeQuestion.tikz_code.trim() && !activeQuestion.tikz_code.trim().startsWith('<svg'))
            ? activeQuestion.tikz_code.trim()
            : '';

        activeStudioGraphSpec = activeQuestion.graph_spec ? JSON.parse(JSON.stringify(activeQuestion.graph_spec)) : null;

        if (!tikzCode && activeStudioGraphSpec && typeof TikZRenderer !== 'undefined' && typeof TikZRenderer.renderGraphFromSpec === 'function') {
            const res = TikZRenderer.renderGraphFromSpec(activeStudioGraphSpec);
            if (res && res.tikz_code) tikzCode = res.tikz_code;
        }

        const detected = detectTikzKind(tikzCode, activeQuestion);
        updateKindBadge(detected);

        if (!tikzCode) {
            if (detected === 'variation_table') tikzCode = TIKZ_TEMPLATES.bbt_cubic;
            else if (detected === 'function_graph') tikzCode = TIKZ_TEMPLATES.graph_cubic;
            else tikzCode = TIKZ_TEMPLATES.geometry_pyramid;
        }

        initialStudioTikz = tikzCode;

        const textarea = document.getElementById('tikzStudioTextarea');
        if (textarea) textarea.value = tikzCode;

        const refWrap = document.getElementById('tikzStudioRefImgWrap');
        const refImg = document.getElementById('tikzStudioRefImg');
        const refBody = document.getElementById('tikzStudioRefBody');
        const refUrl = activeQuestion.fallback_image_url || activeQuestion.original_image_url;
        if (refWrap && refImg) {
            if (refUrl) {
                refImg.src = refUrl;
                refWrap.style.display = 'block';
                if (refBody) refBody.style.display = 'block';
            } else {
                refImg.src = '';
                refWrap.style.display = 'none';
            }
        }

        toggleTikzTemplatePopover(null, false);
        const modal = document.getElementById('tikzStudioModal');
        if (modal) modal.classList.add('active');

        if (typeof TikZCanvasStudio !== 'undefined' && typeof TikZCanvasStudio.open === 'function') {
            TikZCanvasStudio.open({
                tikzCode,
                graphSpec: activeStudioGraphSpec,
                refImageUrl: refUrl || '',
                kindHint: detected
            });
        }
        syncTikzRefOverlayUi();
    }

    global.TikZStudioModal = {
        ensureMounted,
        open,
        close: closeTikzStudioModal,
        cleanQuestionTikzAndImages,
        detectTikzKind
    };

    global.closeTikzStudioModal = closeTikzStudioModal;
    global.openTikzRefLightbox = openTikzRefLightbox;
    global.closeTikzRefLightbox = closeTikzRefLightbox;
    global.toggleTikzRefOverlay = toggleTikzRefOverlay;
    global.onTikzRefOpacityInput = onTikzRefOpacityInput;
    global.onTikzRefScaleInput = onTikzRefScaleInput;
    global.toggleTikzRefMoveMode = toggleTikzRefMoveMode;
    global.resetTikzRefOverlay = resetTikzRefOverlay;
    global.syncTikzRefOverlayUi = syncTikzRefOverlayUi;
    global.applyTikzStudioToQuestion = applyTikzStudioToQuestion;
    global.toggleTikzTemplatePopover = toggleTikzTemplatePopover;
    global.appendTikzTemplate = appendTikzTemplate;
    global.insertTikzTemplate = appendTikzTemplate;
    global.copyTikzStudioCode = copyTikzStudioCode;
    global.onLiveTikzCodeInput = onLiveTikzCodeInput;
    global.cleanQuestionTikzAndImages = cleanQuestionTikzAndImages;
    global.detectTikzKind = detectTikzKind;
})(window);
