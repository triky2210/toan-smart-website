/**
 * ==============================================================================
 * DIRECT WEB IMAGE CROPPER (100% Pure HTML5 Canvas - Không cần AI)
 * Cho phép kéo chuột khoanh vùng, nắn 8 góc/cạnh và di chuyển khung cắt ảnh trực tiếp
 * Xuất ảnh cắt theo độ phân giải gốc siêu nét
 * ==============================================================================
 */

class DirectImageCropper {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.previewCanvas = null;
        this.img = null;
        this.displayScale = 1;

        // Khung chọn theo toạ độ hiển thị trên canvas
        this.rect = { x: 40, y: 40, w: 300, h: 200 };
        this.dragMode = null; // 'move', 'create', 'nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'
        this.startX = 0;
        this.startY = 0;
        this.startRect = null;
        this.handleSize = 10;
        this.eventsBound = false;
        this.onApplyCallback = null;
    }

    /**
     * Nạp ảnh vào trình Crop
     */
    loadImage(imageUrl, onApply) {
        this.onApplyCallback = onApply;
        this.canvas = document.getElementById('cropperCanvas');
        this.previewCanvas = document.getElementById('cropperPreviewCanvas');
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');

        if (!this.eventsBound) {
            this.bindEvents();
            this.eventsBound = true;
        }

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            this.img = img;
            this.setupCanvasSize();
            this.resetSelection();
        };
        img.onerror = () => {
            alert("Không thể tải ảnh để crop. Vui lòng kiểm tra lại nguồn ảnh.");
        };
        img.src = imageUrl;
    }

    setupCanvasSize() {
        if (!this.img || !this.canvas) return;
        const container = document.getElementById('cropperStage');
        const maxW = Math.min((container?.clientWidth || 780) - 24, 860);
        const maxH = Math.min((container?.clientHeight || 520) - 24, 540);

        const scaleX = maxW / this.img.naturalWidth;
        const scaleY = maxH / this.img.naturalHeight;
        this.displayScale = Math.min(scaleX, scaleY, 1.5);

        this.canvas.width = Math.max(200, Math.round(this.img.naturalWidth * this.displayScale));
        this.canvas.height = Math.max(150, Math.round(this.img.naturalHeight * this.displayScale));
    }

    resetSelection() {
        if (!this.canvas) return;
        const w = this.canvas.width;
        const h = this.canvas.height;
        // Mặc định khoanh 70% vùng trung tâm để dễ chỉnh
        this.rect = {
            x: Math.round(w * 0.15),
            y: Math.round(h * 0.15),
            w: Math.round(w * 0.70),
            h: Math.round(h * 0.70)
        };
        this.render();
    }

    selectFullImage() {
        if (!this.canvas) return;
        this.rect = {
            x: 0,
            y: 0,
            w: this.canvas.width,
            h: this.canvas.height
        };
        this.render();
    }

    bindEvents() {
        const getPos = (e) => {
            const bounds = this.canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            return {
                x: Math.max(0, Math.min(this.canvas.width, (clientX - bounds.left) * (this.canvas.width / bounds.width))),
                y: Math.max(0, Math.min(this.canvas.height, (clientY - bounds.top) * (this.canvas.height / bounds.height)))
            };
        };

        const onDown = (e) => {
            if (!this.img) return;
            e.preventDefault();
            const pos = getPos(e);
            this.startX = pos.x;
            this.startY = pos.y;
            this.startRect = { ...this.rect };
            this.dragMode = this.hitTest(pos.x, pos.y);

            if (this.dragMode === 'create') {
                this.rect = { x: pos.x, y: pos.y, w: 0, h: 0 };
            }
        };

        const onMove = (e) => {
            if (!this.img) return;
            const pos = getPos(e);

            if (!this.dragMode) {
                // Đổi con trỏ chuột theo vị trí rê vào góc/cạnh
                const hover = this.hitTest(pos.x, pos.y);
                const cursorMap = {
                    nw: 'nwse-resize', se: 'nwse-resize',
                    ne: 'nesw-resize', sw: 'nesw-resize',
                    n: 'ns-resize', s: 'ns-resize',
                    e: 'ew-resize', w: 'ew-resize',
                    move: 'move', create: 'crosshair'
                };
                this.canvas.style.cursor = cursorMap[hover] || 'crosshair';
                return;
            }

            e.preventDefault();
            const dx = pos.x - this.startX;
            const dy = pos.y - this.startY;
            const cw = this.canvas.width;
            const ch = this.canvas.height;
            const sr = this.startRect;
            const minSize = 18;

            if (this.dragMode === 'create') {
                const x = Math.min(this.startX, pos.x);
                const y = Math.min(this.startY, pos.y);
                const w = Math.abs(pos.x - this.startX);
                const h = Math.abs(pos.y - this.startY);
                this.rect = { x, y, w, h };
            } else if (this.dragMode === 'move') {
                this.rect.x = Math.max(0, Math.min(cw - sr.w, sr.x + dx));
                this.rect.y = Math.max(0, Math.min(ch - sr.h, sr.y + dy));
            } else {
                // Resize 8 hướng
                let left = sr.x, top = sr.y, right = sr.x + sr.w, bottom = sr.y + sr.h;
                if (this.dragMode.includes('w')) left = Math.max(0, Math.min(right - minSize, sr.x + dx));
                if (this.dragMode.includes('e')) right = Math.min(cw, Math.max(left + minSize, sr.x + sr.w + dx));
                if (this.dragMode.includes('n')) top = Math.max(0, Math.min(bottom - minSize, sr.y + dy));
                if (this.dragMode.includes('s')) bottom = Math.min(ch, Math.max(top + minSize, sr.y + sr.h + dy));
                this.rect = { x: left, y: top, w: right - left, h: bottom - top };
            }
            this.render();
        };

        const onUp = () => {
            if (!this.dragMode) return;
            this.dragMode = null;
            if (this.rect.w < 12 || this.rect.h < 12) {
                this.resetSelection();
            } else {
                this.render();
            }
        };

        this.canvas.addEventListener('mousedown', onDown);
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);

        this.canvas.addEventListener('touchstart', onDown, { passive: false });
        window.addEventListener('touchmove', onMove, { passive: false });
        window.addEventListener('touchend', onUp);
    }

    hitTest(x, y) {
        const r = this.rect;
        const t = 12; // Vùng nhạy quanh điểm neo
        const cx = r.x + r.w / 2;
        const cy = r.y + r.h / 2;

        const handles = [
            { name: 'nw', hx: r.x, hy: r.y },
            { name: 'n',  hx: cx,  hy: r.y },
            { name: 'ne', hx: r.x + r.w, hy: r.y },
            { name: 'e',  hx: r.x + r.w, hy: cy },
            { name: 'se', hx: r.x + r.w, hy: r.y + r.h },
            { name: 's',  hx: cx,  hy: r.y + r.h },
            { name: 'sw', hx: r.x, hy: r.y + r.h },
            { name: 'w',  hx: r.x, hy: cy }
        ];

        for (const h of handles) {
            if (Math.abs(x - h.hx) <= t && Math.abs(y - h.hy) <= t) {
                return h.name;
            }
        }

        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            return 'move';
        }
        return 'create';
    }

    render() {
        if (!this.ctx || !this.img) return;
        const ctx = this.ctx;
        const cw = this.canvas.width;
        const ch = this.canvas.height;
        const r = this.rect;

        ctx.clearRect(0, 0, cw, ch);
        ctx.drawImage(this.img, 0, 0, cw, ch);

        // Làm tối vùng ngoài khung chọn
        ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
        ctx.fillRect(0, 0, cw, r.y);
        ctx.fillRect(0, r.y, r.x, r.h);
        ctx.fillRect(r.x + r.w, r.y, cw - (r.x + r.w), r.h);
        ctx.fillRect(0, r.y + r.h, cw, ch - (r.y + r.h));

        // Đường kẻ lưới 1/3 mờ bên trong vùng cắt
        if (r.w > 40 && r.h > 40) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(r.x + r.w / 3, r.y);
            ctx.lineTo(r.x + r.w / 3, r.y + r.h);
            ctx.moveTo(r.x + (2 * r.w) / 3, r.y);
            ctx.lineTo(r.x + (2 * r.w) / 3, r.y + r.h);
            ctx.moveTo(r.x, r.y + r.h / 3);
            ctx.lineTo(r.x + r.w, r.y + r.h / 3);
            ctx.moveTo(r.x, r.y + (2 * r.h) / 3);
            ctx.lineTo(r.x + r.w, r.y + (2 * r.h) / 3);
            ctx.stroke();
        }

        // Viền khung cắt xanh dương nổi bật
        ctx.strokeStyle = '#3B82F6';
        ctx.lineWidth = 2;
        ctx.strokeRect(r.x, r.y, r.w, r.h);

        // 8 điểm neo trắng viền xanh
        const hs = this.handleSize;
        const pts = [
            [r.x, r.y], [r.x + r.w / 2, r.y], [r.x + r.w, r.y],
            [r.x + r.w, r.y + r.h / 2], [r.x + r.w, r.y + r.h],
            [r.x + r.w / 2, r.y + r.h], [r.x, r.y + r.h], [r.x, r.y + r.h / 2]
        ];
        pts.forEach(([px, py]) => {
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = '#2563EB';
            ctx.lineWidth = 2;
            ctx.fillRect(px - hs / 2, py - hs / 2, hs, hs);
            ctx.strokeRect(px - hs / 2, py - hs / 2, hs, hs);
        });

        this.updatePreview();
    }

    updatePreview() {
        if (!this.img || !this.previewCanvas) return;
        const natX = Math.max(0, Math.round(this.rect.x / this.displayScale));
        const natY = Math.max(0, Math.round(this.rect.y / this.displayScale));
        const natW = Math.max(1, Math.min(this.img.naturalWidth - natX, Math.round(this.rect.w / this.displayScale)));
        const natH = Math.max(1, Math.min(this.img.naturalHeight - natY, Math.round(this.rect.h / this.displayScale)));

        const dimEl = document.getElementById('cropperDimLabel');
        if (dimEl) {
            dimEl.textContent = `${natW} × ${natH} px`;
        }

        const pCtx = this.previewCanvas.getContext('2d');
        const boxW = 280;
        const boxH = 220;
        const s = Math.min(boxW / natW, boxH / natH, 1.5);
        this.previewCanvas.width = Math.max(60, Math.round(natW * s));
        this.previewCanvas.height = Math.max(40, Math.round(natH * s));
        pCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
        pCtx.drawImage(this.img, natX, natY, natW, natH, 0, 0, this.previewCanvas.width, this.previewCanvas.height);
    }

    getCroppedDataUrl() {
        if (!this.img) return null;
        const natX = Math.max(0, Math.round(this.rect.x / this.displayScale));
        const natY = Math.max(0, Math.round(this.rect.y / this.displayScale));
        const natW = Math.max(1, Math.min(this.img.naturalWidth - natX, Math.round(this.rect.w / this.displayScale)));
        const natH = Math.max(1, Math.min(this.img.naturalHeight - natY, Math.round(this.rect.h / this.displayScale)));

        const out = document.createElement('canvas');
        out.width = natW;
        out.height = natH;
        const oCtx = out.getContext('2d');
        oCtx.drawImage(this.img, natX, natY, natW, natH, 0, 0, natW, natH);
        return out.toDataURL('image/png');
    }

    apply() {
        const dataUrl = this.getCroppedDataUrl();
        if (dataUrl && typeof this.onApplyCallback === 'function') {
            this.onApplyCallback(dataUrl);
        }
    }
}

window.directCropper = new DirectImageCropper();
