/* ========================================
   DASHBOARD.JS — Home Overview
   ======================================== */

const DashboardModule = (() => {

    function render(container) {
        const tasks = App.loadData('tasks', []);
        const habits = App.loadData('habits', []);
        const finance = App.loadData('finance', []);
        const pomodoro = App.loadData('pomodoro', { sessions: 0, totalMinutes: 0 });

        const todayStr = new Date().toISOString().split('T')[0];

        // Task stats
        const todayTasks = tasks.filter(t => t.date === todayStr);
        const completedToday = todayTasks.filter(t => t.completed).length;
        const totalTodayTasks = todayTasks.length;

        // Habit stats
        const todayDay = new Date().getDay();
        const habitsCheckedToday = habits.filter(h => {
            return h.days && h.days[todayStr];
        }).length;
        const totalHabits = habits.length;
        const habitPercent = totalHabits > 0 ? Math.round((habitsCheckedToday / totalHabits) * 100) : 0;

        // Finance stats
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        const monthTransactions = finance.filter(t => {
            const d = new Date(t.date);
            return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        });
        const income = monthTransactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
        const expenses = monthTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        const balance = income - expenses;

        // Pomodoro stats
        const focusMinutes = pomodoro.totalMinutes || 0;

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">مرحباً بك 👋</h1>
                <p class="page-subtitle">إليك نظرة عامة على يومك</p>
            </div>

            <div class="stats-grid">
                <div class="stat-card purple">
                    <div class="stat-icon">✅</div>
                    <div class="stat-value">${completedToday}/${totalTodayTasks}</div>
                    <div class="stat-label">مهام اليوم مكتملة</div>
                </div>
                <div class="stat-card green">
                    <div class="stat-icon">🔥</div>
                    <div class="stat-value">${habitPercent}%</div>
                    <div class="stat-label">عادات اليوم (${habitsCheckedToday}/${totalHabits})</div>
                </div>
                <div class="stat-card pink">
                    <div class="stat-icon">💰</div>
                    <div class="stat-value">${balance >= 0 ? '+' : ''}${balance.toLocaleString('ar-EG')}</div>
                    <div class="stat-label">الرصيد هذا الشهر</div>
                </div>
                <div class="stat-card orange">
                    <div class="stat-icon">⏱️</div>
                    <div class="stat-value">${focusMinutes}</div>
                    <div class="stat-label">دقائق تركيز اليوم</div>
                </div>
            </div>

            <div class="grid-2">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">📋 مهام اليوم</h3>
                        <button class="btn btn-sm btn-secondary" onclick="App.navigateTo('tasks')">عرض الكل</button>
                    </div>
                    <div id="dashTodayTasks"></div>
                </div>
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">🔥 العادات</h3>
                        <button class="btn btn-sm btn-secondary" onclick="App.navigateTo('habits')">عرض الكل</button>
                    </div>
                    <div id="dashHabits"></div>
                </div>
            </div>

            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">🎯 تقدم الأهداف</h3>
                    <button class="btn btn-sm btn-secondary" onclick="App.navigateTo('goals')">عرض الكل</button>
                </div>
                <div id="dashGoals"></div>
            </div>
        `;

        renderTodayTasks(todayTasks);
        renderHabitsWidget(habits, todayStr);
        renderGoalsWidget();
    }

    function renderTodayTasks(todayTasks) {
        const container = document.getElementById('dashTodayTasks');
        if (!todayTasks.length) {
            container.innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><p class="empty-text">لا توجد مهام لليوم</p>
                <button class="btn btn-sm btn-primary" onclick="App.navigateTo('tasks')">إضافة مهمة</button></div>`;
            return;
        }

        container.innerHTML = todayTasks.slice(0, 5).map(task => `
            <div class="list-item ${task.completed ? 'completed' : ''}" style="animation-delay: 0.05s">
                <div class="checkbox ${task.completed ? 'checked' : ''}" onclick="DashboardModule.toggleTask('${task.id}')">
                    ${task.completed ? '✓' : ''}
                </div>
                <div class="list-item-content">
                    <div class="list-item-title">${task.title}</div>
                    <div class="list-item-meta">
                        <span class="badge badge-${task.priority === 'high' ? 'red' : task.priority === 'medium' ? 'orange' : 'green'}">${task.priority === 'high' ? 'عالية' : task.priority === 'medium' ? 'متوسطة' : 'منخفضة'}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    function renderHabitsWidget(habits, todayStr) {
        const container = document.getElementById('dashHabits');
        if (!habits.length) {
            container.innerHTML = `<div class="empty-state"><div class="empty-icon">🔥</div><p class="empty-text">لا توجد عادات بعد</p>
                <button class="btn btn-sm btn-primary" onclick="App.navigateTo('habits')">إضافة عادة</button></div>`;
            return;
        }

        container.innerHTML = habits.slice(0, 5).map(habit => {
            const done = habit.days && habit.days[todayStr];
            return `
                <div class="list-item" style="animation-delay: 0.05s">
                    <div class="checkbox ${done ? 'checked' : ''}" onclick="DashboardModule.toggleHabit('${habit.id}')">
                        ${done ? '✓' : ''}
                    </div>
                    <div class="list-item-content">
                        <div class="list-item-title">${habit.emoji || '⭐'} ${habit.name}</div>
                        <div class="list-item-meta">
                            <span class="habit-streak">🔥 ${habit.streak || 0} أيام</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    function renderGoalsWidget() {
        const container = document.getElementById('dashGoals');
        const goals = App.loadData('goals', []);

        if (!goals.length) {
            container.innerHTML = `<div class="empty-state"><div class="empty-icon">🎯</div><p class="empty-text">لا توجد أهداف بعد</p>
                <button class="btn btn-sm btn-primary" onclick="App.navigateTo('goals')">إضافة هدف</button></div>`;
            return;
        }

        container.innerHTML = `<div class="stats-grid">${goals.slice(0, 4).map(goal => {
            const milestones = goal.milestones || [];
            const done = milestones.filter(m => m.done).length;
            const total = milestones.length || 1;
            const percent = Math.round((done / total) * 100);
            return `
                <div class="goal-card">
                    <div class="goal-header">
                        <div class="goal-title">🎯 ${goal.title}</div>
                        <span class="badge badge-${getCategoryColor(goal.category)}">${goal.category || 'عام'}</span>
                    </div>
                    <div class="progress-bar"><div class="progress-fill" style="width: ${percent}%"></div></div>
                    <div class="goal-progress-info">
                        <span>${done}/${total} مراحل</span>
                        <span class="goal-percentage">${percent}%</span>
                    </div>
                </div>
            `;
        }).join('')}</div>`;
    }

    function getCategoryColor(cat) {
        const colors = { 'صحة': 'green', 'مهنة': 'blue', 'شخصي': 'pink', 'تعليم': 'purple', 'مالي': 'orange' };
        return colors[cat] || 'cyan';
    }

    function toggleTask(id) {
        const tasks = App.loadData('tasks', []);
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            App.saveData('tasks', tasks);
            App.navigateTo('dashboard');
        }
    }

    function toggleHabit(id) {
        const habits = App.loadData('habits', []);
        const todayStr = new Date().toISOString().split('T')[0];
        const habit = habits.find(h => h.id === id);
        if (habit) {
            if (!habit.days) habit.days = {};
            habit.days[todayStr] = !habit.days[todayStr];
            // Update streak
            habit.streak = calculateStreak(habit.days);
            App.saveData('habits', habits);
            App.navigateTo('dashboard');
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

    return { render, toggleTask, toggleHabit };
})();
