/* ========================================
   GALLERY.JS — Photo Gallery Module
   Upload & save images to localStorage
   ======================================== */

const GalleryModule = (() => {
    let viewingImage = null;

    function render(container) {
        const images = App.loadData('gallery', []);

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">الصور 🖼️</h1>
                <p class="page-subtitle">ارفع صورك واحتفظ بيها</p>
            </div>

            <div class="toolbar">
                <div style="display:flex;align-items:center;gap:12px;">
                    <span style="font-size:14px;color:var(--text-secondary);">${images.length} صورة</span>
                </div>
                <div style="display:flex;gap:8px;">
                    <label class="btn btn-primary" for="photoUpload" style="cursor:pointer;">
                        📷 رفع صور
                        <input type="file" id="photoUpload" accept="image/*" multiple style="display:none;"
                            onchange="GalleryModule.handleUpload(this.files)">
                    </label>
                    <label class="btn btn-secondary" for="cameraCapture" style="cursor:pointer;">
                        📸 الكاميرا
                        <input type="file" id="cameraCapture" accept="image/*" capture="environment" style="display:none;"
                            onchange="GalleryModule.handleUpload(this.files)">
                    </label>
                </div>
            </div>

            <!-- Drop Zone -->
            <div class="gallery-dropzone" id="dropZone" ondragover="event.preventDefault();this.classList.add('dragover')"
                ondragleave="this.classList.remove('dragover')"
                ondrop="event.preventDefault();this.classList.remove('dragover');GalleryModule.handleUpload(event.dataTransfer.files)">
                <div class="dropzone-content" style="${images.length > 0 ? 'display:none' : ''}">
                    <div style="font-size:48px;margin-bottom:12px;">📁</div>
                    <p style="font-size:15px;font-weight:600;margin-bottom:4px;">اسحب الصور هنا</p>
                    <p style="font-size:12px;color:var(--text-muted);">أو اضغط "رفع صور" من فوق</p>
                </div>
            </div>

            <!-- Gallery Grid -->
            ${images.length > 0 ? `
                <div class="gallery-grid" id="galleryGrid">
                    ${images.map((img, i) => `
                        <div class="gallery-item" style="animation:scaleIn 0.3s ease backwards ${i * 0.03}s">
                            <img src="${img.data}" alt="${img.name}" loading="lazy" onclick="GalleryModule.viewImage('${img.id}')">
                            <div class="gallery-overlay">
                                <div class="gallery-item-name">${img.name}</div>
                                <div class="gallery-item-date">${formatDate(img.date)}</div>
                            </div>
                            <div class="gallery-item-actions">
                                <button class="gallery-action-btn" onclick="event.stopPropagation();GalleryModule.download('${img.id}')" title="تحميل">⬇️</button>
                                <button class="gallery-action-btn" onclick="event.stopPropagation();GalleryModule.remove('${img.id}')" title="حذف">🗑️</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : ''}

            <!-- Lightbox -->
            <div class="lightbox" id="lightbox" onclick="GalleryModule.closeLightbox(event)">
                <button class="lightbox-close" onclick="GalleryModule.closeLightbox()">&times;</button>
                <button class="lightbox-nav prev" id="lbPrev" onclick="event.stopPropagation();GalleryModule.navImage(-1)">❮</button>
                <img class="lightbox-img" id="lightboxImg" src="" alt="">
                <button class="lightbox-nav next" id="lbNext" onclick="event.stopPropagation();GalleryModule.navImage(1)">❯</button>
                <div class="lightbox-info" id="lightboxInfo"></div>
            </div>
        `;
    }

    async function handleUpload(files) {
        if (!files || files.length === 0) return;

        const images = App.loadData('gallery', []);
        const maxSize = 800; // resize max dimension to save space

        for (const file of files) {
            if (!file.type.startsWith('image/')) continue;

            try {
                const dataUrl = await resizeAndConvert(file, maxSize);
                images.unshift({
                    id: App.generateId(),
                    name: file.name.replace(/\.[^.]+$/, ''),
                    date: new Date().toISOString(),
                    data: dataUrl
                });
            } catch (err) {
                console.error('Failed to process image:', err);
            }
        }

        try {
            App.saveData('gallery', images);
        } catch (e) {
            // localStorage full
            alert('مساحة التخزين ممتلئة! جرب تحذف بعض الصور أو التسجيلات.');
            return;
        }

        App.navigateTo('gallery');
    }

    function resizeAndConvert(file, maxDim) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let w = img.width, h = img.height;

                    if (w > maxDim || h > maxDim) {
                        if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
                        else { w = Math.round(w * maxDim / h); h = maxDim; }
                    }

                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);

                    resolve(canvas.toDataURL('image/jpeg', 0.7));
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    function viewImage(id) {
        const images = App.loadData('gallery', []);
        const img = images.find(i => i.id === id);
        if (!img) return;

        viewingImage = id;
        const lightbox = document.getElementById('lightbox');
        const lightboxImg = document.getElementById('lightboxImg');
        const lightboxInfo = document.getElementById('lightboxInfo');

        lightboxImg.src = img.data;
        lightboxInfo.textContent = `${img.name} — ${formatDate(img.date)}`;
        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeLightbox(event) {
        if (event && event.target !== event.currentTarget && !event.target.classList.contains('lightbox-close')) return;
        const lightbox = document.getElementById('lightbox');
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
        viewingImage = null;
    }

    function navImage(dir) {
        const images = App.loadData('gallery', []);
        const idx = images.findIndex(i => i.id === viewingImage);
        if (idx === -1) return;

        let newIdx = idx + dir;
        if (newIdx < 0) newIdx = images.length - 1;
        if (newIdx >= images.length) newIdx = 0;

        viewImage(images[newIdx].id);
    }

    function download(id) {
        const images = App.loadData('gallery', []);
        const img = images.find(i => i.id === id);
        if (!img) return;

        const a = document.createElement('a');
        a.href = img.data;
        a.download = `${img.name}.jpg`;
        a.click();
    }

    function remove(id) {
        let images = App.loadData('gallery', []);
        images = images.filter(i => i.id !== id);
        App.saveData('gallery', images);
        App.navigateTo('gallery');
    }

    function formatDate(isoStr) {
        const d = new Date(isoStr);
        const now = new Date();
        const diff = now - d;
        if (diff < 60000) return 'الآن';
        if (diff < 3600000) return `منذ ${Math.floor(diff / 60000)} دقيقة`;
        if (diff < 86400000) return `منذ ${Math.floor(diff / 3600000)} ساعة`;
        return d.toLocaleDateString('ar-EG', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    // Keyboard nav
    document.addEventListener('keydown', (e) => {
        if (!viewingImage) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowRight') navImage(-1);
        if (e.key === 'ArrowLeft') navImage(1);
    });

    return { render, handleUpload, viewImage, closeLightbox, navImage, download, remove };
})();
