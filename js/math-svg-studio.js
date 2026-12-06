/**
 * ==============================================================================
 * MATH-SVG STUDIO NATIVE (Toán Smart Vector Studio)
 * Trình vẽ và chỉnh sửa vector SVG toán học native trên Fabric.js (Không dùng Iframe)
 * Đầy đủ tính năng: Nắn đường cong Bézier, nét đứt, trục toạ độ, nhãn, tô màu mờ
 * ==============================================================================
 */

class MathSvgStudioEngine {
    constructor() {
        this.canvas = null;
        this.currentTool = 'select';
        this.strokeColor = '#000000';
        this.strokeWidth = 1.5;
        this.fillColor = 'transparent';
        this.fillOpacity = 1.0;
        this.isDashed = false;
        this.gridVisible = true;
        this.history = [];
        this.historyIndex = -1;
        this.isHistoryProcessing = false;
        this.activeCurvePoints = [];
        this.tempLine = null;
        this.isDrawingShape = false;
        this.origX = 0;
        this.origY = 0;
        this.keyboardBound = false;
    }

    /**
     * Khởi tạo Canvas Fabric.js bên trong phần tử DOM
     */
    init(canvasId = 'mathSvgCanvas', containerId = 'mathSvgCanvasWrapper') {
        const el = document.getElementById(canvasId);
        const container = document.getElementById(containerId);
        if (!el || !container) {
            console.warn("MathSvgStudio: Không tìm thấy canvas element hoặc wrapper");
            return;
        }

        const width = Math.max((container.clientWidth || 940) - 40, 720);
        const height = Math.max((container.clientHeight || 600) - 40, 480);

        // Nếu canvas đã tồn tại, hủy phiên cũ
        if (this.canvas) {
            this.canvas.dispose();
            this.canvas = null;
        }

        this.history = [];
        this.historyIndex = -1;
        this.activeCurvePoints = [];

        this.canvas = new fabric.Canvas(canvasId, {
            width: width,
            height: height,
            backgroundColor: '#FFFFFF',
            selection: true,
            preserveObjectStacking: true,
            stopContextMenu: true
        });

        this.setupEventListeners();
        this.setupKeyboardShortcuts();
        this.drawGrid();
        this.saveState();
        console.log("MathSvgStudio: Khởi tạo Fabric.js canvas thành công!");
    }

    /**
     * Lắng nghe các sự kiện chuột trên Canvas
     */
    setupEventListeners() {
        if (!this.canvas) return;

        this.canvas.on('mouse:down', (o) => this.onMouseDown(o));
        this.canvas.on('mouse:move', (o) => this.onMouseMove(o));
        this.canvas.on('mouse:up', (o) => this.onMouseUp(o));
        this.canvas.on('mouse:dblclick', (o) => this.onDoubleClick(o));

        this.canvas.on('object:modified', () => {
            this.saveState();
            this.notifyChange();
        });

        this.canvas.on('object:added', (e) => {
            if (e.target && !e.target.isGridLine && !this.isHistoryProcessing) {
                this.notifyChange();
            }
        });

        this.canvas.on('selection:created', (e) => this.updateUiFromSelection(e.selected[0]));
        this.canvas.on('selection:updated', (e) => this.updateUiFromSelection(e.selected[0]));
        this.canvas.on('selection:cleared', () => this.updateUiFromSelection(null));
    }

    /**
     * Phím tắt tiện lợi (Delete, Ctrl+Z, Ctrl+Y, Esc)
     */
    setupKeyboardShortcuts() {
        if (this.keyboardBound) return;
        this.keyboardBound = true;
        window.addEventListener('keydown', (e) => {
            const modal = document.getElementById('svgEditorModal');
            if (!modal || !modal.classList.contains('active')) return;
            // Bỏ qua nếu đang gõ chữ trong textarea hoặc input
            const tag = (e.target.tagName || '').toLowerCase();
            if (tag === 'textarea' || tag === 'input') return;

            if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                this.deleteSelected();
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault();
                this.undo();
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
                e.preventDefault();
                this.redo();
            } else if (e.key === 'Escape') {
                this.setTool('select');
            }
        });
    }

    /**
     * Thiết lập công cụ hiện tại
     */
    setTool(tool) {
        this.currentTool = tool;
        if (!this.canvas) return;

        // Reset các cờ
        this.canvas.isDrawingMode = (tool === 'draw');
        this.canvas.selection = (tool === 'select');
        this.canvas.defaultCursor = (tool === 'select') ? 'default' : 'crosshair';

        if (tool === 'draw') {
            this.canvas.freeDrawingBrush.color = this.strokeColor;
            this.canvas.freeDrawingBrush.width = this.strokeWidth;
        }

        // Cập nhật trạng thái active trên các nút công cụ
        document.querySelectorAll('.math-tool-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-tool') === tool) {
                btn.classList.add('active');
            }
        });
    }

    /**
     * Xử lý nhấn chuột
     */
    onMouseDown(o) {
        if (!this.canvas) return;
        const pointer = this.canvas.getPointer(o.e);
        this.origX = pointer.x;
        this.origY = pointer.y;

        if (this.currentTool === 'line') {
            this.isDrawingShape = true;
            const points = [pointer.x, pointer.y, pointer.x, pointer.y];
            this.tempLine = new fabric.Line(points, {
                stroke: this.strokeColor,
                strokeWidth: this.strokeWidth,
                strokeDashArray: this.isDashed ? [6, 5] : null,
                selectable: true
            });
            this.canvas.add(this.tempLine);
        } else if (this.currentTool === 'rect') {
            this.isDrawingShape = true;
            this.tempShape = new fabric.Rect({
                left: pointer.x,
                top: pointer.y,
                originX: 'left',
                originY: 'top',
                width: 0,
                height: 0,
                fill: this.getEffectiveFill(),
                stroke: this.strokeColor,
                strokeWidth: this.strokeWidth,
                strokeDashArray: this.isDashed ? [6, 5] : null
            });
            this.canvas.add(this.tempShape);
        } else if (this.currentTool === 'circle') {
            this.isDrawingShape = true;
            this.tempShape = new fabric.Ellipse({
                left: pointer.x,
                top: pointer.y,
                originX: 'left',
                originY: 'top',
                rx: 0,
                ry: 0,
                fill: this.getEffectiveFill(),
                stroke: this.strokeColor,
                strokeWidth: this.strokeWidth,
                strokeDashArray: this.isDashed ? [6, 5] : null
            });
            this.canvas.add(this.tempShape);
        } else if (this.currentTool === 'text') {
            this.addTextAt(pointer.x, pointer.y);
            this.setTool('select');
        } else if (this.currentTool === 'curve') {
            this.handleCurvePointClick(pointer.x, pointer.y);
        }
    }

    /**
     * Xử lý di chuột
     */
    onMouseMove(o) {
        if (!this.canvas || !this.isDrawingShape) return;
        const pointer = this.canvas.getPointer(o.e);

        if (this.currentTool === 'line' && this.tempLine) {
            this.tempLine.set({ x2: pointer.x, y2: pointer.y });
        } else if (this.currentTool === 'rect' && this.tempShape) {
            if (this.origX > pointer.x) {
                this.tempShape.set({ left: Math.abs(pointer.x) });
            }
            if (this.origY > pointer.y) {
                this.tempShape.set({ top: Math.abs(pointer.y) });
            }
            this.tempShape.set({
                width: Math.abs(this.origX - pointer.x),
                height: Math.abs(this.origY - pointer.y)
            });
        } else if (this.currentTool === 'circle' && this.tempShape) {
            const rx = Math.abs(this.origX - pointer.x) / 2;
            const ry = Math.abs(this.origY - pointer.y) / 2;
            this.tempShape.set({
                rx: rx,
                ry: ry,
                left: Math.min(this.origX, pointer.x),
                top: Math.min(this.origY, pointer.y)
            });
        }
        this.canvas.renderAll();
    }

    /**
     * Xử lý thả chuột
     */
    onMouseUp() {
        if (this.isDrawingShape) {
            this.isDrawingShape = false;
            if (this.tempLine) {
                this.tempLine.setCoords();
                this.tempLine = null;
            }
            if (this.tempShape) {
                this.tempShape.setCoords();
                this.tempShape = null;
            }
            this.saveState();
            this.setTool('select');
        }
    }

    /**
     * Xử lý nhấp đúp
     */
    onDoubleClick(o) {
        // Nếu đang vẽ đường cong, nhấp đúp để hoàn thành đường cong Bézier
        if (this.currentTool === 'curve' && this.activeCurvePoints.length >= 2) {
            this.finalizeBezierCurve();
        } else if (o.target && o.target.type === 'i-text') {
            o.target.enterEditing();
        }
    }

    /**
     * Xử lý điểm cong Bézier khi nhấp chuột
     */
    handleCurvePointClick(x, y) {
        this.activeCurvePoints.push({ x, y });

        // Vẽ điểm chốt tạm thời
        const dot = new fabric.Circle({
            radius: 4,
            fill: '#2563EB',
            stroke: '#FFFFFF',
            strokeWidth: 1.5,
            left: x - 4,
            top: y - 4,
            selectable: false,
            isTempPoint: true
        });
        this.canvas.add(dot);

        // Hiển thị hướng dẫn
        const statusEl = document.getElementById('svgCodeStatus');
        if (statusEl) {
            statusEl.innerHTML = `<i class="fa-solid fa-bezier-curve" style="color: #60A5FA;"></i> Đã chọn ${this.activeCurvePoints.length} điểm. Nhấp đúp chuột để chốt đường cong!`;
        }

        if (this.activeCurvePoints.length >= 4) {
            this.finalizeBezierCurve();
        }
    }

    /**
     * Hoàn tất đường cong Bézier mượt mà (dành cho Parabol, bậc 3, hàm phân thức)
     */
    finalizeBezierCurve() {
        if (this.activeCurvePoints.length < 2) return;

        // Xóa các điểm chấm tạm
        const toRemove = this.canvas.getObjects().filter(o => o.isTempPoint);
        toRemove.forEach(o => this.canvas.remove(o));

        const pts = this.activeCurvePoints;
        let pathData = `M ${pts[0].x} ${pts[0].y}`;

        if (pts.length === 2) {
            // 2 điểm: Đường cong bậc 2 nhẹ
            const midX = (pts[0].x + pts[1].x) / 2;
            const midY = (pts[0].y + pts[1].y) / 2 - 30;
            pathData += ` Q ${midX} ${midY} ${pts[1].x} ${pts[1].y}`;
        } else if (pts.length === 3) {
            // 3 điểm: Parabol chuẩn
            pathData += ` Q ${pts[1].x} ${pts[1].y} ${pts[2].x} ${pts[2].y}`;
        } else {
            // 4 điểm: Đường cong bậc 3 uốn lượn (Cubic Bézier)
            pathData += ` C ${pts[1].x} ${pts[1].y} ${pts[2].x} ${pts[2].y} ${pts[3].x} ${pts[3].y}`;
        }

        const path = new fabric.Path(pathData, {
            fill: this.getEffectiveFill(),
            stroke: this.strokeColor,
            strokeWidth: this.strokeWidth,
            strokeDashArray: this.isDashed ? [6, 5] : null,
            strokeLineCap: 'round',
            strokeLineJoin: 'round',
            selectable: true
        });

        this.canvas.add(path);
        this.canvas.setActiveObject(path);
        this.activeCurvePoints = [];
        this.saveState();
        this.setTool('select');
    }

    /**
     * Vẽ nhanh Hệ trục toạ độ Oxy có mũi tên ở 2 đầu
     */
    addCoordinateAxes() {
        if (!this.canvas) return;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const cx = Math.round(w / 2);
        const cy = Math.round(h / 2);

        // Trục Ox (ngang)
        const oxLine = new fabric.Line([40, cy, w - 40, cy], {
            stroke: '#000000',
            strokeWidth: 1.5,
            selectable: true
        });
        // Mũi tên Ox
        const oxArrow = new fabric.Triangle({
            left: w - 38,
            top: cy,
            originX: 'center',
            originY: 'center',
            angle: 90,
            width: 9,
            height: 12,
            fill: '#000000',
            selectable: true
        });
        // Nhãn x
        const xLabel = new fabric.IText('x', {
            left: w - 28,
            top: cy - 20,
            fontSize: 18,
            fontFamily: "'KaTeX_Math', 'Times New Roman', serif",
            fontStyle: 'italic',
            fill: '#000000'
        });

        // Trục Oy (dọc)
        const oyLine = new fabric.Line([cx, h - 40, cx, 40], {
            stroke: '#000000',
            strokeWidth: 1.5,
            selectable: true
        });
        // Mũi tên Oy
        const oyArrow = new fabric.Triangle({
            left: cx,
            top: 38,
            originX: 'center',
            originY: 'center',
            angle: 0,
            width: 9,
            height: 12,
            fill: '#000000',
            selectable: true
        });
        // Nhãn y
        const yLabel = new fabric.IText('y', {
            left: cx + 10,
            top: 25,
            fontSize: 18,
            fontFamily: "'KaTeX_Math', 'Times New Roman', serif",
            fontStyle: 'italic',
            fill: '#000000'
        });

        // Gốc O
        const oLabel = new fabric.IText('O', {
            left: cx - 18,
            top: cy + 4,
            fontSize: 18,
            fontFamily: "'KaTeX_Math', 'Times New Roman', serif",
            fontStyle: 'italic',
            fill: '#000000'
        });

        const group = new fabric.Group([oxLine, oxArrow, xLabel, oyLine, oyArrow, yLabel, oLabel], {
            selectable: true
        });

        this.canvas.add(group);
        this.canvas.setActiveObject(group);
        this.saveState();
        this.canvas.renderAll();
    }

    /**
     * Chèn chữ / nhãn toạ độ toán học
     */
    addText(textStr = 'x') {
        if (!this.canvas) return;
        const cx = this.canvas.width / 2;
        const cy = this.canvas.height / 2;
        this.addTextAt(cx, cy, textStr);
    }

    addTextAt(x, y, textStr = 'O') {
        const text = new fabric.IText(textStr, {
            left: x,
            top: y,
            fontFamily: "'KaTeX_Math', 'Times New Roman', serif",
            fontStyle: (textStr.length === 1 && /[A-Za-z]/.test(textStr)) ? 'italic' : 'normal',
            fontSize: 20,
            fill: this.strokeColor || '#000000',
            editable: true
        });
        this.canvas.add(text);
        this.canvas.setActiveObject(text);
        text.enterEditing();
        this.saveState();
    }

    /**
     * 1-Chạm đổi Nét đứt ⇄ Nét liền cho đối tượng đang chọn
     */
    toggleDashed() {
        if (!this.canvas) return;
        const active = this.canvas.getActiveObject();
        this.isDashed = !this.isDashed;

        // Cập nhật giao diện nút
        const btn = document.getElementById('btnToggleDashed');
        if (btn) {
            btn.style.background = this.isDashed ? '#3B82F6' : '#1F2937';
            btn.style.color = '#FFFFFF';
        }

        if (active) {
            if (active.type === 'group' && active.getObjects) {
                active.getObjects().forEach(obj => {
                    if (obj.stroke) obj.set('strokeDashArray', this.isDashed ? [6, 5] : null);
                });
            } else if (active.stroke) {
                active.set('strokeDashArray', this.isDashed ? [6, 5] : null);
            }
            this.canvas.renderAll();
            this.saveState();
        }
    }

    /**
     * Đổi màu viền (Stroke)
     */
    setStrokeColor(color) {
        this.strokeColor = color;
        const active = this.canvas?.getActiveObject();
        if (active) {
            if (active.type === 'i-text') {
                active.set('fill', color);
            } else {
                active.set('stroke', color);
            }
            this.canvas.renderAll();
            this.saveState();
        }
    }

    /**
     * Đổi màu tô (Fill)
     */
    setFillColor(color) {
        this.fillColor = color;
        const active = this.canvas?.getActiveObject();
        if (active && active.type !== 'i-text' && active.type !== 'line') {
            active.set('fill', this.getEffectiveFill());
            this.canvas.renderAll();
            this.saveState();
        }
    }

    /**
     * Đổi độ mờ (Opacity) từ 0 đến 100%
     */
    setFillOpacity(val) {
        this.fillOpacity = parseFloat(val) / 100;
        const active = this.canvas?.getActiveObject();
        if (active) {
            if (active.type === 'i-text') {
                active.set('opacity', this.fillOpacity);
            } else {
                active.set('fill', this.getEffectiveFill());
            }
            this.canvas.renderAll();
            this.saveState();
        }
    }

    /**
     * Tính màu fill có gắn alpha opacity
     */
    getEffectiveFill() {
        if (!this.fillColor || this.fillColor === 'none' || this.fillColor === 'transparent') {
            return 'transparent';
        }
        // Chuyển hex sang rgba để hỗ trợ mờ
        if (this.fillColor.startsWith('#')) {
            const hex = this.fillColor.replace('#', '');
            const r = parseInt(hex.substring(0, 2), 16) || 0;
            const g = parseInt(hex.substring(2, 4), 16) || 0;
            const b = parseInt(hex.substring(4, 6), 16) || 0;
            return `rgba(${r}, ${g}, ${b}, ${this.fillOpacity})`;
        }
        return this.fillColor;
    }

    /**
     * Bật / Tắt lưới toạ độ ô vuông
     */
    toggleGrid() {
        this.gridVisible = !this.gridVisible;
        const gridLines = this.canvas?.getObjects().filter(o => o.isGridLine) || [];
        gridLines.forEach(l => l.set('visible', this.gridVisible));
        this.canvas?.renderAll();

        const btn = document.getElementById('btnToggleGrid');
        if (btn) {
            btn.style.color = this.gridVisible ? '#60A5FA' : '#9CA3AF';
        }
    }

    /**
     * Vẽ lưới toạ độ
     */
    drawGrid(gridSize = 25) {
        if (!this.canvas) return;
        // Xóa grid cũ
        const oldGrid = this.canvas.getObjects().filter(o => o.isGridLine);
        oldGrid.forEach(o => this.canvas.remove(o));

        const w = this.canvas.width;
        const h = this.canvas.height;

        for (let x = 0; x <= w; x += gridSize) {
            const line = new fabric.Line([x, 0, x, h], {
                stroke: '#F1F5F9',
                strokeWidth: 1,
                selectable: false,
                evented: false,
                isGridLine: true,
                visible: this.gridVisible
            });
            this.canvas.add(line);
            line.sendToBack();
        }

        for (let y = 0; y <= h; y += gridSize) {
            const line = new fabric.Line([0, y, w, y], {
                stroke: '#F1F5F9',
                strokeWidth: 1,
                selectable: false,
                evented: false,
                isGridLine: true,
                visible: this.gridVisible
            });
            this.canvas.add(line);
            line.sendToBack();
        }
    }

    /**
     * Xóa đối tượng đang chọn
     */
    deleteSelected() {
        if (!this.canvas) return;
        const active = this.canvas.getActiveObjects();
        if (active && active.length > 0) {
            active.forEach(obj => this.canvas.remove(obj));
            this.canvas.discardActiveObject();
            this.canvas.renderAll();
            this.saveState();
        }
    }

    bringForward() {
        const active = this.canvas?.getActiveObject();
        if (active) {
            active.bringForward();
            this.canvas.renderAll();
            this.saveState();
        }
    }

    sendBackward() {
        const active = this.canvas?.getActiveObject();
        if (active) {
            active.sendBackwards();
            // Đảm bảo không đẩy xuống dưới grid line
            const gridLines = this.canvas.getObjects().filter(o => o.isGridLine);
            gridLines.forEach(l => l.sendToBack());
            this.canvas.renderAll();
            this.saveState();
        }
    }

    /**
     * Lịch sử Undo / Redo
     */
    saveState() {
        if (!this.canvas || this.isHistoryProcessing) return;
        const json = this.canvas.toJSON(['isGridLine']);
        // Bỏ các trạng thái sau historyIndex hiện tại
        this.history = this.history.slice(0, this.historyIndex + 1);
        this.history.push(JSON.stringify(json));
        this.historyIndex++;
        if (this.history.length > 30) {
            this.history.shift();
            this.historyIndex--;
        }
        this.notifyChange();
    }

    undo() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            this.isHistoryProcessing = true;
            this.canvas.loadFromJSON(this.history[this.historyIndex], () => {
                this.canvas.renderAll();
                this.isHistoryProcessing = false;
                this.notifyChange();
            });
        }
    }

    redo() {
        if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            this.isHistoryProcessing = true;
            this.canvas.loadFromJSON(this.history[this.historyIndex], () => {
                this.canvas.renderAll();
                this.isHistoryProcessing = false;
                this.notifyChange();
            });
        }
    }

    /**
     * Nạp chuỗi SVG vào Canvas
     */
    loadSvgString(svgString, callback = null) {
        if (!this.canvas || !svgString || typeof svgString !== 'string') return;
        
        let clean = svgString.trim().replace(/&nbsp;/g, ' ');

        // Xóa các object hiện tại trừ grid line
        const toRemove = this.canvas.getObjects().filter(o => !o.isGridLine);
        toRemove.forEach(o => this.canvas.remove(o));

        fabric.loadSVGFromString(clean, (objects, options) => {
            if (!objects || objects.length === 0) {
                console.warn("Không tìm thấy đối tượng nào từ SVG");
                if (callback) callback(false);
                return;
            }

            const group = fabric.util.groupSVGElements(objects, options);
            const gWidth = group.width || options.width || 400;
            const gHeight = group.height || options.height || 200;

            // Tự động scale vừa khít ~80% canvas (giới hạn phóng tối đa 1.6x để bảng/đồ thị sắc nét)
            const scaleX = (this.canvas.width * 0.8) / gWidth;
            const scaleY = (this.canvas.height * 0.8) / gHeight;
            const scale = Math.min(scaleX, scaleY, 1.6);

            group.set({
                scaleX: scale,
                scaleY: scale
            });

            // Đặt group vào đúng chính giữa canvas bằng hàm chuẩn của Fabric.js
            this.canvas.add(group);
            this.canvas.centerObject(group);
            group.setCoords();

            // Rã nhóm chuẩn Fabric.js (toActiveSelection) để bảo toàn 100% toạ độ thế giới thực của từng nét
            if (group.type === 'group' && typeof group.toActiveSelection === 'function') {
                group.toActiveSelection();
                this.canvas.discardActiveObject();
            }

            // Chuyển các thẻ fabric.Text sang fabric.IText để Thầy nhấp đúp sửa trực tiếp chữ/số
            const loadedObjs = this.canvas.getObjects().filter(o => !o.isGridLine);
            loadedObjs.forEach(obj => {
                if (obj.type === 'text') {
                    const itext = new fabric.IText(obj.text || '', {
                        left: obj.left,
                        top: obj.top,
                        originX: obj.originX,
                        originY: obj.originY,
                        scaleX: obj.scaleX,
                        scaleY: obj.scaleY,
                        angle: obj.angle || 0,
                        fontFamily: obj.fontFamily,
                        fontSize: obj.fontSize,
                        fontStyle: obj.fontStyle,
                        fontWeight: obj.fontWeight,
                        fill: obj.fill || '#000000',
                        textAlign: obj.textAlign || 'left',
                        editable: true
                    });
                    this.canvas.remove(obj);
                    this.canvas.add(itext);
                }
            });

            // Đảm bảo lưới luôn ở lớp dưới cùng
            const gridLines = this.canvas.getObjects().filter(o => o.isGridLine);
            gridLines.forEach(l => l.sendToBack());

            this.canvas.renderAll();
            this.saveState();
            if (callback) callback(true);
        });
    }

    /**
     * Xuất Canvas ra chuỗi SVG tiêu chuẩn (cắt khít viền hình vẽ)
     */
    getSvgString() {
        if (!this.canvas) return '';

        const objs = this.canvas.getObjects().filter(o => !o.isGridLine);
        if (objs.length === 0) return '';

        // Tạm ẩn các đường lưới trước khi xuất SVG
        const gridLines = this.canvas.getObjects().filter(o => o.isGridLine);
        gridLines.forEach(l => l.set('visible', false));

        // Tính khung bao (Bounding Box) ôm khít toàn bộ hình vẽ thật
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        objs.forEach(obj => {
            obj.setCoords();
            const rect = obj.getBoundingRect(true, true);
            if (rect) {
                minX = Math.min(minX, rect.left);
                minY = Math.min(minY, rect.top);
                maxX = Math.max(maxX, rect.left + rect.width);
                maxY = Math.max(maxY, rect.top + rect.height);
            }
        });

        const pad = 16;
        const vbX = isFinite(minX) ? Math.floor(minX - pad) : 0;
        const vbY = isFinite(minY) ? Math.floor(minY - pad) : 0;
        const vbW = isFinite(maxX) ? Math.max(120, Math.ceil(maxX - minX + pad * 2)) : this.canvas.width;
        const vbH = isFinite(maxY) ? Math.max(80, Math.ceil(maxY - minY + pad * 2)) : this.canvas.height;

        const svg = this.canvas.toSVG({
            width: vbW,
            height: vbH,
            viewBox: {
                x: vbX,
                y: vbY,
                width: vbW,
                height: vbH
            }
        });

        // Hiện lại lưới
        gridLines.forEach(l => l.set('visible', this.gridVisible));
        this.canvas.renderAll();

        return svg;
    }

    /**
     * Cập nhật giao diện thanh thuộc tính theo đối tượng đang chọn
     */
    updateUiFromSelection(obj) {
        if (!obj) return;
        if (obj.stroke) {
            const strokeColorInput = document.getElementById('mathStrokeColor');
            if (strokeColorInput) strokeColorInput.value = obj.stroke;
        }
        if (obj.strokeDashArray && obj.strokeDashArray.length > 0) {
            this.isDashed = true;
        } else {
            this.isDashed = false;
        }
        const dashBtn = document.getElementById('btnToggleDashed');
        if (dashBtn) {
            dashBtn.style.background = this.isDashed ? '#3B82F6' : '#1F2937';
        }
    }

    /**
     * Thông báo khi nội dung thay đổi để cập nhật status bar
     */
    notifyChange() {
        if (!this.canvas) return;
        const nonGridObjs = this.canvas.getObjects().filter(o => !o.isGridLine);
        const statusEl = document.getElementById('svgCodeStatus');
        if (statusEl) {
            statusEl.innerHTML = `<i class="fa-solid fa-circle-check" style="font-size: 0.5rem; color: #10B981;"></i> Math Studio sẵn sàng • ${nonGridObjs.length} đối tượng`;
        }
    }
}

// Khởi tạo instance toàn cục
window.mathStudio = new MathSvgStudioEngine();
