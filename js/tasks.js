/* ========================================
   TASKS.JS — Tasks / To-Do Module
   ======================================== */

const TasksModule = (() => {
    let currentFilter = 'all';

    function render(container) {
        const todayStr = new Date().toISOString().split('T')[0];

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">المهام ✅</h1>
                <p class="page-subtitle">نظم مهامك وتابع إنجازاتك</p>
            </div>

            <div class="toolbar">
                <div class="tabs" id="taskTabs">
                    <button class="tab active" data-filter="all">الكل</button>
                    <button class="tab" data-filter="today">اليوم</button>
                    <button class="tab" data-filter="week">هذا الأسبوع</button>
                    <button class="tab" data-filter="completed">مكتملة</button>
                </div>
                <button class="btn btn-primary" id="addTaskBtn">+ مهمة جديدة</button>
            </div>

            <div id="tasksList"></div>
        `;

        // Tab click
        container.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => {
                container.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                currentFilter = tab.dataset.filter;
                renderTasks();
            });
        });

        document.getElementById('addTaskBtn').addEventListener('click', showTaskModal);
        renderTasks();
    }

    function renderTasks() {
        const tasks = App.loadData('tasks', []);
        const container = document.getElementById('tasksList');
        const todayStr = new Date().toISOString().split('T')[0];

        // Get start of week (Saturday)
        const now = new Date();
        const dayOfWeek = now.getDay();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - ((dayOfWeek + 1) % 7));
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        const startStr = startOfWeek.toISOString().split('T')[0];
        const endStr = endOfWeek.toISOString().split('T')[0];

        let filtered = tasks;
        switch (currentFilter) {
            case 'today':
                filtered = tasks.filter(t => t.date === todayStr);
                break;
            case 'week':
                filtered = tasks.filter(t => t.date >= startStr && t.date <= endStr);
                break;
            case 'completed':
                filtered = tasks.filter(t => t.completed);
                break;
        }

        // Sort: uncompleted first, then by priority
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        filtered.sort((a, b) => {
            if (a.completed !== b.completed) return a.completed ? 1 : -1;
            return (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
        });

        if (!filtered.length) {
            container.innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><p class="empty-text">لا توجد مهام</p></div>`;
            return;
        }

        container.innerHTML = filtered.map((task, i) => `
            <div class="list-item ${task.completed ? 'completed' : ''}" style="animation-delay: ${i * 0.03}s">
                <div class="checkbox ${task.completed ? 'checked' : ''}" onclick="TasksModule.toggle('${task.id}')">
                    ${task.completed ? '✓' : ''}
                </div>
                <div class="list-item-content">
                    <div class="list-item-title">${task.title}</div>
                    <div class="list-item-meta">
                        <span class="badge badge-${task.priority === 'high' ? 'red' : task.priority === 'medium' ? 'orange' : 'green'}">
                            ${task.priority === 'high' ? 'عالية' : task.priority === 'medium' ? 'متوسطة' : 'منخفضة'}
                        </span>
                        ${task.date ? `<span>📅 ${App.formatDate(task.date)}</span>` : ''}
                        ${task.category ? `<span class="badge badge-purple">${task.category}</span>` : ''}
                    </div>
                </div>
                <div class="list-item-actions">
                    <button class="btn-icon" onclick="TasksModule.edit('${task.id}')" title="تعديل">✏️</button>
                    <button class="btn-icon" onclick="TasksModule.remove('${task.id}')" title="حذف">🗑️</button>
                </div>
            </div>
        `).join('');
    }

    function showTaskModal(editTask = null) {
        const isEdit = editTask && typeof editTask === 'object' && editTask.id;
        const todayStr = new Date().toISOString().split('T')[0];

        const html = `
            <div class="form-group">
                <label class="form-label">عنوان المهمة</label>
                <input class="form-input" id="taskTitle" placeholder="مثال: مراجعة المحاضرة" value="${isEdit ? editTask.title : ''}">
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">الأولوية</label>
                    <select class="form-select" id="taskPriority">
                        <option value="low" ${isEdit && editTask.priority === 'low' ? 'selected' : ''}>منخفضة</option>
                        <option value="medium" ${isEdit && editTask.priority === 'medium' ? 'selected' : ''} ${!isEdit ? 'selected' : ''}>متوسطة</option>
                        <option value="high" ${isEdit && editTask.priority === 'high' ? 'selected' : ''}>عالية</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">التاريخ</label>
                    <input class="form-input" type="date" id="taskDate" value="${isEdit ? editTask.date : todayStr}">
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">الفئة (اختياري)</label>
                <input class="form-input" id="taskCategory" placeholder="مثال: دراسة، عمل، شخصي" value="${isEdit ? (editTask.category || '') : ''}">
            </div>
        `;

        App.showModal(isEdit ? 'تعديل المهمة' : 'مهمة جديدة', html, (overlay) => {
            const title = overlay.querySelector('#taskTitle').value.trim();
            if (!title) return;

            const tasks = App.loadData('tasks', []);

            if (isEdit) {
                const task = tasks.find(t => t.id === editTask.id);
                if (task) {
                    task.title = title;
                    task.priority = overlay.querySelector('#taskPriority').value;
                    task.date = overlay.querySelector('#taskDate').value;
                    task.category = overlay.querySelector('#taskCategory').value.trim();
                }
            } else {
                tasks.push({
                    id: App.generateId(),
                    title,
                    priority: overlay.querySelector('#taskPriority').value,
                    date: overlay.querySelector('#taskDate').value,
                    category: overlay.querySelector('#taskCategory').value.trim(),
                    completed: false,
                    createdAt: new Date().toISOString()
                });
            }

            App.saveData('tasks', tasks);
            renderTasks();
        });
    }

    function toggle(id) {
        const tasks = App.loadData('tasks', []);
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            App.saveData('tasks', tasks);
            renderTasks();
        }
    }

    function edit(id) {
        const tasks = App.loadData('tasks', []);
        const task = tasks.find(t => t.id === id);
        if (task) showTaskModal(task);
    }

    function remove(id) {
        let tasks = App.loadData('tasks', []);
        tasks = tasks.filter(t => t.id !== id);
        App.saveData('tasks', tasks);
        renderTasks();
    }

    return { render, toggle, edit, remove };
})();
