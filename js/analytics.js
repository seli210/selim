/* ========================================
   ANALYTICS.JS — Performance Analyzer
   Computes daily score & generates insights
   ======================================== */

const AnalyticsModule = (() => {

    function render(container) {
        const todayStr = new Date().toISOString().split('T')[0];

        // Gather Data
        const tasks = App.loadData('tasks', []);
        const habits = App.loadData('habits', []);
        const pomodoro = App.loadData('pomodoro', { sessions: 0, target: 8 });
        const health = App.loadData('health', { weight: [], calories: [], sleep: [], steps: [] });

        // Calculate Daily Score
        const scoreData = calculateDailyScore(todayStr, tasks, habits, pomodoro, health);
        
        // Generate Alerts & Insights
        const insights = generateInsights(scoreData);

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">محلل الأداء 📈</h1>
                <p class="page-subtitle">تقييم شامل ليومك ونصائح مخصصة لتحسين أدائك</p>
            </div>

            <!-- Score Circular Progress -->
            <div class="card" style="text-align:center; padding: 40px 20px;">
                <div style="font-size: 16px; font-weight: 600; color: var(--text-secondary); margin-bottom: 20px;">درجة أداء اليوم</div>
                
                <div style="position:relative; width:150px; height:150px; margin: 0 auto; display:flex; align-items:center; justify-content:center; border-radius:50%; background:conic-gradient(var(--${getScoreColor(scoreData.totalScore)}) ${scoreData.totalScore}%, var(--border-glass) 0);">
                    <div style="position:absolute; inset:8px; background:var(--bg-glass); border-radius:50%; display:flex; flex-direction:column; align-items:center; justify-content:center;">
                        <span style="font-family:'Cairo'; font-size:42px; font-weight:800; line-height:1; color:var(--${getScoreColor(scoreData.totalScore)});">${scoreData.totalScore}</span>
                        <span style="font-size:12px; color:var(--text-muted); margin-top:4px;">من 100</span>
                    </div>
                </div>

                <div style="margin-top: 24px; font-size: 18px; font-weight: 700; color: var(--${getScoreColor(scoreData.totalScore)});">
                    ${getScoreRemark(scoreData.totalScore)}
                </div>
            </div>

            <div class="grid-2" style="margin-top:24px;">
                <!-- Breakdown -->
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">📊 تفاصيل التقييم</h3>
                    </div>
                    <div>
                        ${renderProgressRow('المهام (الإنتاجية)', scoreData.tasksScore, 'purple')}
                        ${renderProgressRow('العادات والإستمرارية', scoreData.habitsScore, 'orange')}
                        ${renderProgressRow('التركيز (بومودورو)', scoreData.focusScore, 'pink')}
                        ${renderProgressRow('الصحة والنشاط', scoreData.healthScore, 'cyan')}
                    </div>
                </div>

                <!-- Insights & Alerts -->
                <div class="card" style="border-color: rgba(245, 158, 11, 0.3);">
                    <div class="card-header">
                        <h3 class="card-title">🔔 تنبيهات وتحليلات</h3>
                        <span class="badge badge-orange">${insights.length}</span>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:12px;">
                        ${insights.length > 0 ? insights.map(ins => `
                            <div style="padding: 12px; background: ${ins.bg}; border: 1px solid ${ins.border}; border-radius: var(--radius-md); display: flex; gap: 12px;">
                                <div style="font-size:20px;">${ins.icon}</div>
                                <div>
                                    <strong style="display:block; font-size:13px; margin-bottom:4px; color:${ins.color};">${ins.title}</strong>
                                    <span style="font-size:12px; line-height:1.5; color:var(--text-secondary);">${ins.text}</span>
                                </div>
                            </div>
                        `).join('') : `
                            <div style="padding: 20px; text-align:center; color: var(--text-muted); font-size: 13px;">
                                أكمل مهامك وعاداتك اليومية لرؤية التحليلات الذكية هنا!
                            </div>
                        `}
                    </div>
                </div>
            </div>
        `;
    }

    function calculateDailyScore(todayStr, tasks, habits, pomodoro, health) {
        // --- Tasks Score (0-25) ---
        const todayTasks = tasks.filter(t => t.date === todayStr);
        let tasksScore = 0;
        let tasksPct = 0;
        if (todayTasks.length > 0) {
            const completed = todayTasks.filter(t => t.completed).length;
            tasksPct = completed / todayTasks.length;
            tasksScore = Math.round(tasksPct * 25);
        }

        // --- Habits Score (0-25) ---
        let habitsScore = 0;
        let habitsPct = 0;
        if (habits.length > 0) {
            const completedHabits = habits.filter(h => h.days && h.days[todayStr]).length;
            habitsPct = completedHabits / habits.length;
            habitsScore = Math.round(habitsPct * 25);
        }

        // --- Focus Score (0-25) ---
        let focusScore = 0;
        let focusPct = 0;
        if (pomodoro.target > 0) {
            focusPct = Math.min(pomodoro.sessions / pomodoro.target, 1);
            focusScore = Math.round(focusPct * 25);
        }

        // --- Health Score (0-25) ---
        const todaySteps = health.steps.find(s => s.date === todayStr)?.value || 0;
        const todaySleep = health.sleep.find(s => s.date === todayStr)?.hours || 0;
        let healthPoints = 0;
        if (todaySteps >= 8000) healthPoints += 12.5;
        else if (todaySteps > 0) healthPoints += (todaySteps/8000)*12.5;

        if (todaySleep >= 7 && todaySleep <= 9) healthPoints += 12.5;
        else if (todaySleep >= 5) healthPoints += 6;
        
        const healthScore = Math.round(healthPoints);

        const totalScore = tasksScore + habitsScore + focusScore + healthScore;

        return {
            totalScore,
            tasksScore: Math.round(tasksPct * 100), // Raw % for ui
            habitsScore: Math.round(habitsPct * 100),
            focusScore: Math.round(focusPct * 100),
            healthScore: Math.round((healthPoints/25) * 100),
            raw: { todayTasks, habits, pomodoro, health, todaySteps, todaySleep, todayStr }
        };
    }

    function generateInsights(data) {
        const insights = [];
        const r = data.raw;

        // Sleep alert
        if (r.todaySleep > 0 && r.todaySleep < 6) {
            insights.push({
                icon: '🥱', title: 'خطر الإرهاق!',
                text: 'نمت أقل من 6 ساعات. أداؤك وإنتاجيتك هيتأثروا بالسلب. ركز النهاردة على المهام السهلة وحاول تنام بدري.',
                bg: 'rgba(239, 68, 68, 0.08)', color: 'var(--red)', border: 'rgba(239, 68, 68, 0.2)'
            });
        }
        
        // Steps alert
        if (r.todaySteps > 0 && r.todaySteps < 3000) {
            insights.push({
                icon: '🪑', title: 'جلوس مفرط',
                text: 'خطواتك قليلة جداً النهاردة (${r.todaySteps}). حاول تقوم تمشي 10 دقايق عشان تجدد الدورة الدموية.',
                bg: 'rgba(245, 158, 11, 0.08)', color: 'var(--orange)', border: 'rgba(245, 158, 11, 0.2)'
            });
        } else if (r.todaySteps >= 10000) {
            insights.push({
                icon: '👟', title: 'نشاط بدني ممتاز',
                text: 'تجاوزت هدف الـ 10 آلاف خطوة! ده بيأثر إيجابياً جداً على جودة نومك ومزاجك.',
                bg: 'rgba(16, 185, 129, 0.08)', color: 'var(--green)', border: 'rgba(16, 185, 129, 0.2)'
            });
        }

        // Productivity
        if (data.tasksScore === 100 && r.todayTasks.length > 2) {
            insights.push({
                icon: '🚀', title: 'إنتاجية مثالية',
                text: 'خلصت كل مهامك النهاردة! تقدر تاخد راحة وتسترخي، وتكافئ نفسك بمشاهدة أو قراءة حاجة مفضلة.',
                bg: 'rgba(139, 92, 246, 0.08)', color: 'var(--purple)', border: 'rgba(139, 92, 246, 0.2)'
            });
        } else if (data.tasksScore < 30 && r.todayTasks.length > 0) {
             insights.push({
                icon: '📉', title: 'تراجع في الإنتاجية',
                text: 'مخلصتش مهام كتير. استخدم بومودورو للتركيز لمدة 25 دقيقة فقط وابدأ بأسهل مهمة لكسر الحاجز.',
                bg: 'rgba(245, 158, 11, 0.08)', color: 'var(--orange)', border: 'rgba(245, 158, 11, 0.2)'
            });
        }

        // Calories Alert
        const todayCals = r.health.calories.find(c => c.date === r.todayStr);
        if (todayCals && todayCals.intake > 0) {
            const net = todayCals.intake - todayCals.burned;
            if (net > 2500) {
                insights.push({
                    icon: '🍔', title: 'فائض سعرات',
                    text: `الصافي الحالي (${net} kcal) عالي شوية. لو هدفك التخسيس، قلل استهلاكك لباقي اليوم.`,
                    bg: 'rgba(239, 68, 68, 0.08)', color: 'var(--red)', border: 'rgba(239, 68, 68, 0.2)'
                });
            } else if (net < 1200) {
                insights.push({
                    icon: '🔋', title: 'طاقة منخفضة',
                    text: `صافي سعراتك قليل جداً (${net} kcal). متنساش تاكل وجبة مغذية عشان تحافظ على مستويات طاقتك للتركيز.`,
                    bg: 'rgba(245, 158, 11, 0.08)', color: 'var(--orange)', border: 'rgba(245, 158, 11, 0.2)'
                });
            }
        }

        return insights;
    }

    function renderProgressRow(label, pct, color) {
        return `
            <div style="margin-bottom: 16px;">
                <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:8px;">
                    <span style="font-weight:600">${label}</span>
                    <span style="color:var(--text-secondary)">${pct}%</span>
                </div>
                <div style="height:6px; background:var(--bg-glass); border-radius:3px; overflow:hidden;">
                    <div style="height:100%; width:${pct}%; background:var(--gradient-primary); border-radius:3px; transition:width 1s ease-out;"></div>
                </div>
            </div>
        `;
    }

    function getScoreColor(score) {
        if (score >= 80) return 'green';
        if (score >= 50) return 'orange';
        return 'red';
    }

    function getScoreRemark(score) {
        if (score >= 90) return 'يوم خرافي! 🌟';
        if (score >= 75) return 'أداء ممتاز 👍';
        if (score >= 50) return 'أداء جيد، بس ممكن أحسن 💪';
        if (score >= 30) return 'يوم بطيء شوية 🐢';
        return 'محتاج تفوق! ⚡';
    }

    return { render };
})();
