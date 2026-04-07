/* ========================================
   NOTES.JS — Notes / Journal Module
   ======================================== */

const NotesModule = (() => {
    let searchQuery = '';

    function render(container) {
        const notes = App.loadData('notes', []);

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">الملاحظات 📝</h1>
                <p class="page-subtitle">دوّن أفكارك وملاحظاتك</p>
            </div>

            <div class="toolbar">
                <div class="search-bar" style="flex:1;max-width:400px;margin-bottom:0;">
                    <span class="search-icon">🔍</span>
                    <input type="text" placeholder="بحث في الملاحظات..." id="noteSearch" value="${searchQuery}">
                </div>
                <button class="btn btn-primary" id="addNoteBtn">+ ملاحظة جديدة</button>
            </div>

            <div class="notes-grid" id="notesGrid"></div>
        `;

        document.getElementById('addNoteBtn').addEventListener('click', () => showNoteModal());
        document.getElementById('noteSearch').addEventListener('input', (e) => {
            searchQuery = e.target.value;
            renderNotes();
        });

        renderNotes();
    }

    function renderNotes() {
        const notes = App.loadData('notes', []);
        const container = document.getElementById('notesGrid');

        let filtered = notes;
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            filtered = notes.filter(n => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
        }

        // Sort by updated date desc
        filtered.sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));

        if (!filtered.length) {
            container.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">📝</div><p class="empty-text">${searchQuery ? 'لا توجد نتائج' : 'ابدأ بكتابة أول ملاحظة'}</p></div>`;
            return;
        }

        container.innerHTML = filtered.map((note, i) => `
            <div class="note-card color-${note.color || 'purple'}" onclick="NotesModule.openNote('${note.id}')" style="animation: scaleIn 0.3s ease backwards ${i * 0.05}s">
                <button class="btn-icon note-delete" onclick="event.stopPropagation(); NotesModule.remove('${note.id}')" style="width:28px;height:28px;font-size:12px;">🗑️</button>
                <div class="note-title">${note.title || 'بدون عنوان'}</div>
                <div class="note-preview">${note.content || ''}</div>
                <div class="note-meta">${formatTimeAgo(note.updatedAt || note.createdAt)}</div>
            </div>
        `).join('');
    }

    function showNoteModal(editNote = null) {
        const isEdit = editNote && editNote.id;
        const colors = ['purple', 'cyan', 'pink', 'green', 'orange'];

        const html = `
            <div class="form-group">
                <label class="form-label">العنوان</label>
                <input class="form-input" id="noteTitle" placeholder="عنوان الملاحظة" value="${isEdit ? editNote.title : ''}">
            </div>
            <div class="form-group">
                <label class="form-label">اللون</label>
                <div class="color-picker" id="colorPicker">
                    ${colors.map(c => `<div class="color-dot c-${c} ${isEdit && editNote.color === c ? 'active' : ''} ${!isEdit && c === 'purple' ? 'active' : ''}" data-color="${c}" onclick="document.querySelectorAll('#colorPicker .color-dot').forEach(d=>d.classList.remove('active'));this.classList.add('active')"></div>`).join('')}
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">المحتوى</label>
                <textarea class="form-textarea" id="noteContent" rows="8" placeholder="اكتب ملاحظتك هنا...">${isEdit ? editNote.content : ''}</textarea>
            </div>
        `;

        App.showModal(isEdit ? 'تعديل الملاحظة' : 'ملاحظة جديدة', html, (overlay) => {
            const title = overlay.querySelector('#noteTitle').value.trim();
            const content = overlay.querySelector('#noteContent').value.trim();
            if (!title && !content) return;

            const activeColor = overlay.querySelector('#colorPicker .active');
            const color = activeColor ? activeColor.dataset.color : 'purple';

            const notes = App.loadData('notes', []);

            if (isEdit) {
                const note = notes.find(n => n.id === editNote.id);
                if (note) {
                    note.title = title;
                    note.content = content;
                    note.color = color;
                    note.updatedAt = new Date().toISOString();
                }
            } else {
                notes.push({
                    id: App.generateId(),
                    title: title || 'بدون عنوان',
                    content,
                    color,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }

            App.saveData('notes', notes);
            App.navigateTo('notes');
        });
    }

    function openNote(id) {
        const notes = App.loadData('notes', []);
        const note = notes.find(n => n.id === id);
        if (note) showNoteModal(note);
    }

    function remove(id) {
        let notes = App.loadData('notes', []);
        notes = notes.filter(n => n.id !== id);
        App.saveData('notes', notes);
        renderNotes();
    }

    function formatTimeAgo(dateStr) {
        const d = new Date(dateStr);
        const now = new Date();
        const diff = Math.floor((now - d) / 1000);

        if (diff < 60) return 'الآن';
        if (diff < 3600) return `منذ ${Math.floor(diff / 60)} دقيقة`;
        if (diff < 86400) return `منذ ${Math.floor(diff / 3600)} ساعة`;
        if (diff < 604800) return `منذ ${Math.floor(diff / 86400)} يوم`;
        return d.toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' });
    }

    return { render, openNote, remove };
})();
