/* ========================================
   AI.JS — Smart Daily Planner (Local)
   No API needed — analyzes your data locally
   ======================================== */

const AIModule = (() => {

    function render(container) {
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        const hour = now.getHours();

        // Load all data
        const tasks = App.loadData('tasks', []);
        const habits = App.loadData('habits', []);
        const goals = App.loadData('goals', []);
        const finance = App.loadData('finance', []);
        const notes = App.loadData('notes', []);
        const calendar = App.loadData('calendar', []);
        const pomodoro = App.loadData('pomodoro', {});

        // Greeting based on time
        let greeting, greetEmoji;
        if (hour < 6) { greeting = 'مساء الخير'; greetEmoji = '🌙'; }
        else if (hour < 12) { greeting = 'صباح الخير'; greetEmoji = '☀️'; }
        else if (hour < 17) { greeting = 'مساء الخير'; greetEmoji = '🌤️'; }
        else if (hour < 21) { greeting = 'مساء النور'; greetEmoji = '🌆'; }
        else { greeting = 'مساء الخير'; greetEmoji = '🌙'; }

        // Process data
        const todayTasks = tasks.filter(t => t.date === todayStr && !t.completed);
        const completedToday = tasks.filter(t => t.date === todayStr && t.completed);
        const overdueTasks = tasks.filter(t => t.date && t.date < todayStr && !t.completed);
        const upcomingTasks = tasks.filter(t => t.date && t.date > todayStr && !t.completed)
            .sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);

        const todayEvents = calendar.filter(e => e.date === todayStr).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
        const tomorrowStr = new Date(now.getTime() + 86400000).toISOString().split('T')[0];
        const tomorrowEvents = calendar.filter(e => e.date === tomorrowStr);

        const unfinishedHabits = habits.filter(h => !(h.days && h.days[todayStr]));
        const finishedHabits = habits.filter(h => h.days && h.days[todayStr]);

        const activeGoals = goals.filter(g => {
            const ms = g.milestones || [];
            const done = ms.filter(m => m.done).length;
            return ms.length === 0 || done < ms.length;
        });

        // Build schedule
        const schedule = buildDaySchedule(todayTasks, todayEvents, unfinishedHabits, hour);

        // Build insights
        const insights = buildInsights(tasks, habits, goals, finance, overdueTasks, todayStr, now);

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">${greeting} ${greetEmoji}</h1>
                <p class="page-subtitle">${now.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} — إليك خطة يومك</p>
            </div>

            <!-- Quick Stats -->
            <div class="stats-grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:20px;">
                <div class="stat-card purple" style="padding:16px;">
                    <div class="stat-icon" style="font-size:22px;">📋</div>
                    <div class="stat-value" style="font-size:24px;">${todayTasks.length}</div>
                    <div class="stat-label">مهام اليوم</div>
                </div>
                <div class="stat-card green" style="padding:16px;">
                    <div class="stat-icon" style="font-size:22px;">✅</div>
                    <div class="stat-value" style="font-size:24px;">${completedToday.length}</div>
                    <div class="stat-label">مكتملة</div>
                </div>
                <div class="stat-card orange" style="padding:16px;">
                    <div class="stat-icon" style="font-size:22px;">🔥</div>
                    <div class="stat-value" style="font-size:24px;">${finishedHabits.length}/${habits.length}</div>
                    <div class="stat-label">عادات اليوم</div>
                </div>
                <div class="stat-card pink" style="padding:16px;">
                    <div class="stat-icon" style="font-size:22px;">📅</div>
                    <div class="stat-value" style="font-size:24px;">${todayEvents.length}</div>
                    <div class="stat-label">مواعيد</div>
                </div>
            </div>

            <div class="grid-2">
                <!-- LEFT: Day Schedule -->
                <div>
                    <div class="card" style="margin-bottom:20px;">
                        <div class="card-header">
                            <h3 class="card-title">📅 جدول اليوم</h3>
                            ${schedule.length > 0 ? `<span class="badge badge-purple">${schedule.length} بند</span>` : ''}
                        </div>
                        ${schedule.length > 0 ? `
                            <div class="schedule-timeline">
                                ${schedule.map((item, i) => `
                                    <div class="schedule-item ${item.done ? 'done' : ''} ${item.current ? 'current' : ''}" style="animation:slideUp 0.3s ease backwards ${i * 0.05}s">
                                        <div class="schedule-time">${item.time}</div>
                                        <div class="schedule-dot" style="background:${item.color}"></div>
                                        <div class="schedule-content">
                                            <div class="schedule-title">${item.icon} ${item.title}</div>
                                            ${item.subtitle ? `<div class="schedule-sub">${item.subtitle}</div>` : ''}
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        ` : `
                            <div class="empty-state" style="padding:30px;">
                                <div class="empty-icon">📭</div>
                                <p class="empty-text">ضيف مهام أو مواعيد ليومك وهتلاقي الجدول هنا!</p>
                            </div>
                        `}
                    </div>

                    ${overdueTasks.length > 0 ? `
                        <div class="card" style="border-color:rgba(239,68,68,0.3);margin-bottom:20px;">
                            <div class="card-header">
                                <h3 class="card-title">⚠️ مهام متأخرة</h3>
                                <span class="badge badge-red">${overdueTasks.length}</span>
                            </div>
                            ${overdueTasks.slice(0, 5).map(t => `
                                <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border-glass);">
                                    <span style="font-size:12px;color:var(--red);">${App.formatDate(t.date)}</span>
                                    <span style="flex:1;font-size:14px;">${t.title}</span>
                                    <button class="btn btn-sm btn-secondary" onclick="AIModule.moveToToday('${t.id}')">انقلها لليوم</button>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>

                <!-- RIGHT: Insights & Tips -->
                <div>
                    ${unfinishedHabits.length > 0 ? `
                        <div class="card" style="margin-bottom:20px;">
                            <div class="card-header">
                                <h3 class="card-title">🔥 عادات محتاج تعملها</h3>
                            </div>
                            ${unfinishedHabits.map(h => `
                                <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border-glass);">
                                    <span style="font-size:20px;">${h.emoji || '⭐'}</span>
                                    <span style="flex:1;font-size:14px;">${h.name}</span>
                                    <span style="font-size:12px;color:var(--orange);">🔥 ${h.streak || 0} يوم</span>
                                    <button class="btn btn-sm btn-primary" onclick="AIModule.completeHabit('${h.id}')">✓ تم</button>
                                </div>
                            `).join('')}
                        </div>
                    ` : habits.length > 0 ? `
                        <div class="card" style="margin-bottom:20px;border-color:rgba(16,185,129,0.3);">
                            <div style="text-align:center;padding:20px;">
                                <div style="font-size:40px;margin-bottom:8px;">🎉</div>
                                <div style="font-weight:700;font-size:16px;color:var(--green);">عاداتك اليوم كلها مكتملة!</div>
                                <div style="font-size:13px;color:var(--text-muted);margin-top:4px;">شغل عظيم 💪</div>
                            </div>
                        </div>
                    ` : ''}

                    <!-- Smart Insights -->
                    <div class="card" style="margin-bottom:20px;">
                        <div class="card-header">
                            <h3 class="card-title">💡 نصائح ذكية</h3>
                        </div>
                        <div class="insights-list">
                            ${insights.map(tip => `
                                <div style="display:flex;gap:10px;padding:10px;background:var(--bg-glass);border-radius:var(--radius-md);margin-bottom:8px;border:1px solid var(--border-glass);">
                                    <span style="font-size:20px;flex-shrink:0;">${tip.icon}</span>
                                    <div>
                                        <div style="font-size:13px;font-weight:600;margin-bottom:2px;">${tip.title}</div>
                                        <div style="font-size:12px;color:var(--text-secondary);line-height:1.5;">${tip.text}</div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    ${tomorrowEvents.length > 0 || upcomingTasks.length > 0 ? `
                        <div class="card">
                            <div class="card-header">
                                <h3 class="card-title">🔮 القادم</h3>
                            </div>
                            ${tomorrowEvents.length > 0 ? `
                                <div style="font-size:13px;font-weight:600;color:var(--cyan);margin-bottom:8px;">📅 بكرة</div>
                                ${tomorrowEvents.map(e => `
                                    <div style="font-size:13px;padding:4px 0;color:var(--text-secondary);">
                                        ${e.time ? `<span style="color:var(--purple);">${e.time}</span> — ` : ''}${e.title}
                                    </div>
                                `).join('')}
                            ` : ''}
                            ${upcomingTasks.length > 0 ? `
                                <div style="font-size:13px;font-weight:600;color:var(--orange);margin:12px 0 8px;">📋 مهام قادمة</div>
                                ${upcomingTasks.map(t => `
                                    <div style="font-size:13px;padding:4px 0;color:var(--text-secondary);">
                                        <span style="color:var(--text-muted);">${App.formatDate(t.date)}</span> — ${t.title}
                                    </div>
                                `).join('')}
                            ` : ''}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }

    // =============================================
    // BUILD SMART SCHEDULE
    // =============================================
    function buildDaySchedule(tasks, events, habits, currentHour) {
        const items = [];

        // Add calendar events
        events.forEach(e => {
            const time = e.time || '—';
            const h = e.time ? parseInt(e.time.split(':')[0]) : 99;
            items.push({
                time, hour: h,
                icon: '📅', title: e.title,
                subtitle: e.notes || '',
                color: 'var(--cyan)',
                done: false,
                current: h === currentHour,
                type: 'event'
            });
        });

        // Add high priority tasks first
        const highTasks = tasks.filter(t => t.priority === 'high');
        const medTasks = tasks.filter(t => t.priority === 'medium');
        const lowTasks = tasks.filter(t => t.priority !== 'high' && t.priority !== 'medium');

        // Smart time assignment
        let nextHour = Math.max(currentHour, 8);

        // Morning habits (if before noon)
        if (currentHour < 12 && habits.length > 0) {
            items.push({
                time: formatHour(nextHour),
                hour: nextHour,
                icon: '🌅', title: 'عادات الصباح',
                subtitle: habits.slice(0, 3).map(h => `${h.emoji || '⭐'} ${h.name}`).join(' • '),
                color: 'var(--orange)',
                done: false, current: nextHour === currentHour,
                type: 'habits'
            });
            nextHour++;
        }

        // High priority tasks
        highTasks.forEach(t => {
            items.push({
                time: formatHour(nextHour),
                hour: nextHour,
                icon: '🔴', title: t.title,
                subtitle: 'أولوية عالية',
                color: 'var(--red)',
                done: t.completed, current: nextHour === currentHour,
                type: 'task'
            });
            nextHour++;
        });

        // Medium priority
        medTasks.forEach(t => {
            items.push({
                time: formatHour(nextHour),
                hour: nextHour,
                icon: '🟡', title: t.title,
                subtitle: 'أولوية متوسطة',
                color: 'var(--orange)',
                done: t.completed, current: nextHour === currentHour,
                type: 'task'
            });
            nextHour++;
        });

        // Low priority
        lowTasks.forEach(t => {
            items.push({
                time: formatHour(nextHour),
                hour: nextHour,
                icon: '🟢', title: t.title,
                subtitle: '',
                color: 'var(--green)',
                done: t.completed, current: nextHour === currentHour,
                type: 'task'
            });
            nextHour++;
        });

        // Evening habits
        if (currentHour >= 12 && habits.length > 0) {
            items.push({
                time: formatHour(Math.max(nextHour, 20)),
                hour: Math.max(nextHour, 20),
                icon: '🌙', title: 'عادات المساء',
                subtitle: habits.slice(0, 3).map(h => `${h.emoji || '⭐'} ${h.name}`).join(' • '),
                color: 'var(--purple)',
                done: false, current: false,
                type: 'habits'
            });
        }

        // Sort by hour/time
        items.sort((a, b) => a.hour - b.hour);
        return items;
    }

    function formatHour(h) {
        if (h >= 24) h -= 24;
        const period = h >= 12 ? 'م' : 'ص';
        const display = h > 12 ? h - 12 : (h === 0 ? 12 : h);
        return `${display}:00 ${period}`;
    }

    // =============================================
    // BUILD SMART INSIGHTS
    // =============================================
    function buildInsights(tasks, habits, goals, finance, overdueTasks, todayStr, now) {
        const tips = [];

        // Overdue alert
        if (overdueTasks.length > 0) {
            tips.push({
                icon: '⚠️',
                title: `عندك ${overdueTasks.length} مهمة متأخرة!`,
                text: 'حاول تخلصهم النهاردة أو حددلهم تاريخ جديد.'
            });
        }

        // Streak motivation
        const bestStreak = habits.reduce((best, h) => Math.max(best, h.streak || 0), 0);
        const streakHabit = habits.find(h => (h.streak || 0) === bestStreak && bestStreak > 0);
        if (streakHabit) {
            if (bestStreak >= 7) {
                tips.push({
                    icon: '🏆',
                    title: `أطول streak: ${bestStreak} يوم!`,
                    text: `${streakHabit.emoji || '⭐'} ${streakHabit.name} — استمر وما توقفش!`
                });
            } else if (bestStreak >= 3) {
                tips.push({
                    icon: '🔥',
                    title: `${bestStreak} أيام متواصلة!`,
                    text: `${streakHabit.emoji || '⭐'} ${streakHabit.name} — كمل لحد 7 أيام!`
                });
            }
        }

        // Habit about to break
        habits.forEach(h => {
            if ((h.streak || 0) > 2 && !(h.days && h.days[todayStr])) {
                tips.push({
                    icon: '⏰',
                    title: `${h.emoji || '⭐'} ${h.name} — وشك يقطع!`,
                    text: `عندك streak ${h.streak} يوم. اعمل العادة دي النهاردة عشان ما تقطعش.`
                });
            }
        });

        // Goals progress
        goals.forEach(g => {
            const ms = g.milestones || [];
            if (ms.length === 0) return;
            const done = ms.filter(m => m.done).length;
            const pct = Math.round((done / ms.length) * 100);
            if (pct >= 80 && pct < 100) {
                tips.push({
                    icon: '🎯',
                    title: `هدف "${g.title}" قرب يخلص!`,
                    text: `${pct}% مكتمل — فاضل ${ms.length - done} مرحلة بس!`
                });
            } else if (pct === 0) {
                tips.push({
                    icon: '🚀',
                    title: `ابدأ في "${g.title}"`,
                    text: `الهدف ده لسه ما بدأش. خطوة واحدة تفرق!`
                });
            }
        });

        // Finance insight
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const monthTx = finance.filter(t => {
            const d = new Date(t.date);
            return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        });
        const income = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
        const expenses = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        if (expenses > income && income > 0) {
            tips.push({
                icon: '💸',
                title: 'المصروفات أكتر من الدخل!',
                text: `مصروفاتك ${expenses} بس دخلك ${income}. حاول تقلل المصاريف.`
            });
        } else if (income > 0 && expenses / income > 0.8) {
            tips.push({
                icon: '💰',
                title: 'صرفت 80%+ من دخلك',
                text: `فاضل بس ${income - expenses} من دخلك الشهري. حاول توفر أكتر.`
            });
        }

        // Productivity tip
        const completedAll = tasks.filter(t => t.completed).length;
        const totalAll = tasks.length;
        if (totalAll > 5) {
            const rate = Math.round((completedAll / totalAll) * 100);
            tips.push({
                icon: '📊',
                title: `نسبة إنجازك: ${rate}%`,
                text: rate >= 70 ? 'شغل ممتاز! استمر كده 💪' : rate >= 40 ? 'أداء كويس بس ممكن تتحسن. ركز على المهام العالية.' : 'محتاج تركز أكتر. جرب تبدأ بالمهام الصغيرة.'
            });
        }

        // Time-based tips
        const hour = now.getHours();
        if (hour >= 22) {
            tips.push({ icon: '😴', title: 'وقت النوم قرب', text: 'حاول تنام بدري عشان تصحى نشيط بكرة!' });
        } else if (hour < 8) {
            tips.push({ icon: '🌅', title: 'صباح مبكر = إنتاجية عالية', text: 'استغل الصبح في أصعب مهمة عندك!' });
        }

        // Default if no insights
        if (tips.length === 0) {
            tips.push({
                icon: '✨',
                title: 'يوم جديد!',
                text: 'ضيف مهام وعادات وأهداف وهتلاقي نصائح ذكية هنا!'
            });
        }

        return tips;
    }

    // =============================================
    // ACTIONS
    // =============================================
    function moveToToday(taskId) {
        const tasks = App.loadData('tasks', []);
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            task.date = new Date().toISOString().split('T')[0];
            App.saveData('tasks', tasks);
            App.navigateTo('ai');
        }
    }

    function completeHabit(habitId) {
        const habits = App.loadData('habits', []);
        const habit = habits.find(h => h.id === habitId);
        if (habit) {
            if (!habit.days) habit.days = {};
            const todayStr = new Date().toISOString().split('T')[0];
            habit.days[todayStr] = true;
            // Update streak
            let streak = 0;
            const today = new Date();
            for (let i = 0; i < 365; i++) {
                const d = new Date(today);
                d.setDate(d.getDate() - i);
                const key = d.toISOString().split('T')[0];
                if (habit.days[key]) streak++;
                else break;
            }
            habit.streak = streak;
            App.saveData('habits', habits);
            App.navigateTo('ai');
        }
    }

    // Unused stubs for compatibility
    function sendMessage() {}
    function sendSuggestion() {}
    function clearChat() { App.navigateTo('ai'); }
    function changeKey() { App.navigateTo('ai'); }

    return { render, sendMessage, sendSuggestion, clearChat, changeKey, moveToToday, completeHabit };
})();
