/* ========================================
   HABITS.JS — Habits Tracker Module
   ======================================== */

const HabitsModule = (() => {

    function render(container) {
        const habits = App.loadData('habits', []);
        const weekDays = getWeekDays();
        const todayStr = new Date().toISOString().split('T')[0];
        const dayNames = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

        // Calculate overall completion
        const totalChecks = habits.length * 7;
        let doneChecks = 0;
        habits.forEach(h => {
            weekDays.forEach(d => {
                if (h.days && h.days[d.dateStr]) doneChecks++;
            });
        });
        const overallPercent = totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0;

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">تتبع العادات 🔥</h1>
                <p class="page-subtitle">ابنِ عادات صحية واحتفظ بالاستمرارية</p>
            </div>

            <div class="toolbar">
                <div style="display:flex;align-items:center;gap:16px;">
                    <div class="completion-ring" style="width:60px;height:60px;">
                        <svg viewBox="0 0 120 120" width="60" height="60">
                            <defs>
                                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                    <stop offset="0%" stop-color="#8B5CF6"/>
                                    <stop offset="100%" stop-color="#06B6D4"/>
                                </linearGradient>
                            </defs>
                            <circle class="ring-bg" cx="60" cy="60" r="50"/>
                            <circle class="ring-fill" cx="60" cy="60" r="50"
                                stroke-dasharray="314.16"
                                stroke-dashoffset="${314.16 - (314.16 * overallPercent / 100)}"/>
                        </svg>
                        <div class="ring-text" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)">
                            <span style="font-size:14px;font-weight:700;">${overallPercent}%</span>
                        </div>
                    </div>
                    <div>
                        <div style="font-weight:600;font-size:14px;">نسبة الإنجاز الأسبوعية</div>
                        <div style="font-size:12px;color:var(--text-muted);">${doneChecks}/${totalChecks} مكتملة</div>
                    </div>
                </div>
                <button class="btn btn-primary" id="addHabitBtn">+ عادة جديدة</button>
            </div>

            <div id="habitsList">
                ${habits.length === 0 ? `
                    <div class="empty-state">
                        <div class="empty-icon">🔥</div>
                        <p class="empty-text">ابدأ بإضافة عاداتك اليومية</p>
                    </div>
                ` : habits.map((habit, i) => `
                    <div class="habit-row" style="animation-delay: ${i * 0.05}s; animation: slideUp 0.3s ease backwards ${i * 0.05}s">
                        <div class="habit-info">
                            <div class="habit-name">${habit.emoji || '⭐'} ${habit.name}</div>
                            <div class="habit-streak">🔥 ${habit.streak || 0} أيام متواصلة</div>
                        </div>
                        <div class="habit-days">
                            ${weekDays.map(d => {
                                const done = habit.days && habit.days[d.dateStr];
                                const isToday = d.dateStr === todayStr;
                                return `<div class="habit-day ${done ? 'done' : ''} ${isToday ? 'today' : ''}" 
                                    onclick="HabitsModule.toggleDay('${habit.id}', '${d.dateStr}')"
                                    title="${d.dateStr}">
                                    ${done ? '✓' : dayNames[d.dayIndex]}
                                </div>`;
                            }).join('')}
                        </div>
                        <div class="habit-actions">
                            <button class="btn-icon" onclick="HabitsModule.edit('${habit.id}')" title="تعديل">✏️</button>
                            <button class="btn-icon" onclick="HabitsModule.remove('${habit.id}')" title="حذف">🗑️</button>
                        </div>
                    </div>
                `).join('')}
            </div>

            ${habits.length > 0 ? renderHeatmap(habits) : ''}
        `;

        document.getElementById('addHabitBtn').addEventListener('click', () => showHabitModal());
    }

    function renderHeatmap(habits) {
        const today = new Date();
        const totalDays = 90;
        const totalHabits = habits.length;

        // Build day data for last 90 days
        let cells = '';
        for (let i = totalDays - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const key = d.toISOString().split('T')[0];

            let count = 0;
            habits.forEach(h => {
                if (h.days && h.days[key]) count++;
            });

            const ratio = totalHabits > 0 ? count / totalHabits : 0;
            let level = 0;
            if (ratio > 0 && ratio <= 0.25) level = 1;
            else if (ratio > 0.25 && ratio <= 0.5) level = 2;
            else if (ratio > 0.5 && ratio <= 0.75) level = 3;
            else if (ratio > 0.75) level = 4;

            const dateLabel = d.toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' });
            cells += `<div class="heatmap-cell level-${level}" title="${dateLabel}: ${count}/${totalHabits} عادة"></div>`;
        }

        return `
            <div class="card habit-heatmap" style="margin-top:24px;">
                <div class="card-header">
                    <h3 class="card-title">📊 نشاط آخر 90 يوم</h3>
                </div>
                <div class="heatmap-grid">${cells}</div>
                <div class="heatmap-legend">
                    <span>أقل</span>
                    <div class="heatmap-cell" style="width:14px;height:14px;"></div>
                    <div class="heatmap-cell level-1" style="width:14px;height:14px;"></div>
                    <div class="heatmap-cell level-2" style="width:14px;height:14px;"></div>
                    <div class="heatmap-cell level-3" style="width:14px;height:14px;"></div>
                    <div class="heatmap-cell level-4" style="width:14px;height:14px;"></div>
                    <span>أكثر</span>
                </div>
            </div>
        `;
    }

    function getWeekDays() {
        const days = [];
        const today = new Date();
        // Start from Saturday (6)
        const dayOfWeek = today.getDay();
        const startDate = new Date(today);
        startDate.setDate(today.getDate() - ((dayOfWeek + 1) % 7));

        for (let i = 0; i < 7; i++) {
            const d = new Date(startDate);
            d.setDate(startDate.getDate() + i);
            days.push({
                dateStr: d.toISOString().split('T')[0],
                dayIndex: d.getDay()
            });
        }
        return days;
    }

    function showHabitModal(editHabit = null) {
        const isEdit = editHabit && editHabit.id;
        const emojis = ['⭐', '💪', '📚', '🏃', '💧', '🧘', '🍎', '💤', '✍️', '🎵', '🌅', '🧹'];

        const html = `
            <div class="form-group">
                <label class="form-label">اسم العادة</label>
                <input class="form-input" id="habitName" placeholder="مثال: قراءة 30 دقيقة" value="${isEdit ? editHabit.name : ''}">
            </div>
            <div class="form-group">
                <label class="form-label">اختر رمز</label>
                <div class="color-picker" id="emojiPicker">
                    ${emojis.map(e => `<span class="color-dot ${isEdit && editHabit.emoji === e ? 'active' : ''}" 
                        style="background:var(--bg-glass);font-size:20px;display:flex;align-items:center;justify-content:center;cursor:pointer;width:36px;height:36px;border-radius:8px;border:1px solid var(--border-glass);"
                        data-emoji="${e}" onclick="document.querySelectorAll('#emojiPicker span').forEach(s=>s.classList.remove('active'));this.classList.add('active')">
                        ${e}
                    </span>`).join('')}
                </div>
            </div>
        `;

        App.showModal(isEdit ? 'تعديل العادة' : 'عادة جديدة', html, (overlay) => {
            const name = overlay.querySelector('#habitName').value.trim();
            if (!name) return;

            const activeEmoji = overlay.querySelector('#emojiPicker .active');
            const emoji = activeEmoji ? activeEmoji.dataset.emoji : '⭐';

            const habits = App.loadData('habits', []);

            if (isEdit) {
                const habit = habits.find(h => h.id === editHabit.id);
                if (habit) {
                    habit.name = name;
                    habit.emoji = emoji;
                }
            } else {
                habits.push({
                    id: App.generateId(),
                    name,
                    emoji,
                    days: {},
                    streak: 0,
                    createdAt: new Date().toISOString()
                });
            }

            App.saveData('habits', habits);
            App.navigateTo('habits');
        });
    }

    function toggleDay(id, dateStr) {
        const habits = App.loadData('habits', []);
        const habit = habits.find(h => h.id === id);
        if (habit) {
            if (!habit.days) habit.days = {};
            habit.days[dateStr] = !habit.days[dateStr];
            if (!habit.days[dateStr]) delete habit.days[dateStr];
            habit.streak = calculateStreak(habit.days);
            App.saveData('habits', habits);
            App.navigateTo('habits');
        }
    }

    function calculateStreak(days) {
        let streak = 0;
        const today = new Date();
        for (let i = 0; i < 365; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const key = d.toISOString().split('T')[0];
            if (days[key]) {
                streak++;
            } else {
                break;
            }
        }
        return streak;
    }

    function edit(id) {
        const habits = App.loadData('habits', []);
        const habit = habits.find(h => h.id === id);
        if (habit) showHabitModal(habit);
    }

    function remove(id) {
        let habits = App.loadData('habits', []);
        habits = habits.filter(h => h.id !== id);
        App.saveData('habits', habits);
        App.navigateTo('habits');
    }

    return { render, toggleDay, edit, remove };
})();
