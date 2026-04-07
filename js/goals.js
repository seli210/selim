/* ========================================
   GOALS.JS — Goals Module
   ======================================== */

const GoalsModule = (() => {

    function render(container) {
        const goals = App.loadData('goals', []);

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">الأهداف 🎯</h1>
                <p class="page-subtitle">حدد أهدافك وتابع تقدمك نحو تحقيقها</p>
            </div>

            <div class="toolbar">
                <div></div>
                <button class="btn btn-primary" id="addGoalBtn">+ هدف جديد</button>
            </div>

            <div class="stats-grid" id="goalsList">
                ${goals.length === 0 ? `
                    <div class="empty-state" style="grid-column:1/-1">
                        <div class="empty-icon">🎯</div>
                        <p class="empty-text">ابدأ بتحديد أهدافك</p>
                    </div>
                ` : goals.map((goal, i) => renderGoalCard(goal, i)).join('')}
            </div>
        `;

        document.getElementById('addGoalBtn').addEventListener('click', () => showGoalModal());
    }

    function renderGoalCard(goal, index) {
        const milestones = goal.milestones || [];
        const done = milestones.filter(m => m.done).length;
        const total = milestones.length || 1;
        const percent = Math.round((done / total) * 100);
        const catColor = getCategoryColor(goal.category);

        return `
            <div class="goal-card" style="animation: slideUp 0.4s ease backwards ${index * 0.08}s">
                <div class="goal-header">
                    <div class="goal-title">${goal.title}</div>
                    <div style="display:flex;gap:6px;align-items:center;">
                        <span class="badge badge-${catColor}">${goal.category || 'عام'}</span>
                        <div class="goal-actions">
                            <button class="btn-icon" onclick="GoalsModule.edit('${goal.id}')" title="تعديل" style="width:28px;height:28px;font-size:12px;">✏️</button>
                            <button class="btn-icon" onclick="GoalsModule.remove('${goal.id}')" title="حذف" style="width:28px;height:28px;font-size:12px;">🗑️</button>
                        </div>
                    </div>
                </div>
                ${goal.targetDate ? `<div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">📅 الموعد: ${App.formatDate(goal.targetDate)}</div>` : ''}
                <div class="progress-bar"><div class="progress-fill" style="width: ${percent}%"></div></div>
                <div class="goal-progress-info">
                    <span>${done}/${milestones.length} مراحل</span>
                    <span class="goal-percentage">${percent}%</span>
                </div>
                ${milestones.length > 0 ? `
                    <div class="goal-milestones">
                        ${milestones.map((m, mi) => `
                            <div class="milestone ${m.done ? 'done' : ''}" onclick="GoalsModule.toggleMilestone('${goal.id}', ${mi})">
                                <div class="milestone-check">${m.done ? '✓' : ''}</div>
                                <span>${m.text}</span>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `;
    }

    function getCategoryColor(cat) {
        const colors = { 'صحة': 'green', 'مهنة': 'blue', 'شخصي': 'pink', 'تعليم': 'purple', 'مالي': 'orange' };
        return colors[cat] || 'cyan';
    }

    function showGoalModal(editGoal = null) {
        const isEdit = editGoal && editGoal.id;
        const categories = ['عام', 'صحة', 'مهنة', 'شخصي', 'تعليم', 'مالي'];
        const existingMilestones = isEdit && editGoal.milestones ? editGoal.milestones.map(m => m.text).join('\n') : '';

        const html = `
            <div class="form-group">
                <label class="form-label">عنوان الهدف</label>
                <input class="form-input" id="goalTitle" placeholder="مثال: تعلم البرمجة" value="${isEdit ? editGoal.title : ''}">
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">الفئة</label>
                    <select class="form-select" id="goalCategory">
                        ${categories.map(c => `<option value="${c}" ${isEdit && editGoal.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">تاريخ الهدف</label>
                    <input class="form-input" type="date" id="goalDate" value="${isEdit ? (editGoal.targetDate || '') : ''}">
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">المراحل (كل سطر = مرحلة)</label>
                <textarea class="form-textarea" id="goalMilestones" rows="4" placeholder="مثال:\nإنهاء الكورس الأول\nبناء مشروع تطبيقي\nإنهاء الكورس الثاني">${existingMilestones}</textarea>
            </div>
        `;

        App.showModal(isEdit ? 'تعديل الهدف' : 'هدف جديد', html, (overlay) => {
            const title = overlay.querySelector('#goalTitle').value.trim();
            if (!title) return;

            const milestonesText = overlay.querySelector('#goalMilestones').value.trim();
            const milestoneLines = milestonesText ? milestonesText.split('\n').filter(l => l.trim()) : [];

            const goals = App.loadData('goals', []);

            if (isEdit) {
                const goal = goals.find(g => g.id === editGoal.id);
                if (goal) {
                    goal.title = title;
                    goal.category = overlay.querySelector('#goalCategory').value;
                    goal.targetDate = overlay.querySelector('#goalDate').value;
                    // Preserve done state for existing milestones
                    const oldMilestones = goal.milestones || [];
                    goal.milestones = milestoneLines.map(text => {
                        const existing = oldMilestones.find(m => m.text === text);
                        return { text, done: existing ? existing.done : false };
                    });
                }
            } else {
                goals.push({
                    id: App.generateId(),
                    title,
                    category: overlay.querySelector('#goalCategory').value,
                    targetDate: overlay.querySelector('#goalDate').value,
                    milestones: milestoneLines.map(text => ({ text, done: false })),
                    createdAt: new Date().toISOString()
                });
            }

            App.saveData('goals', goals);
            App.navigateTo('goals');
        });
    }

    function toggleMilestone(goalId, milestoneIndex) {
        const goals = App.loadData('goals', []);
        const goal = goals.find(g => g.id === goalId);
        if (goal && goal.milestones && goal.milestones[milestoneIndex] !== undefined) {
            goal.milestones[milestoneIndex].done = !goal.milestones[milestoneIndex].done;
            App.saveData('goals', goals);
            App.navigateTo('goals');
        }
    }

    function edit(id) {
        const goals = App.loadData('goals', []);
        const goal = goals.find(g => g.id === id);
        if (goal) showGoalModal(goal);
    }

    function remove(id) {
        let goals = App.loadData('goals', []);
        goals = goals.filter(g => g.id !== id);
        App.saveData('goals', goals);
        App.navigateTo('goals');
    }

    return { render, toggleMilestone, edit, remove };
})();
