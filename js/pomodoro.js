/* ========================================
   POMODORO.JS — Focus / Pomodoro Timer
   ======================================== */

const PomodoroModule = (() => {
    let timerInterval = null;
    let timeLeft = 25 * 60; // seconds
    let isRunning = false;
    let isBreak = false;
    let focusDuration = 25;
    let breakDuration = 5;
    let sessions = 0;
    let totalMinutes = 0;

    function loadSettings() {
        const data = App.loadData('pomodoro', { sessions: 0, totalMinutes: 0, focus: 25, break: 5 });
        sessions = data.sessions || 0;
        totalMinutes = data.totalMinutes || 0;
        focusDuration = data.focus || 25;
        breakDuration = data.break || 5;

        // Check if day changed
        const todayStr = new Date().toISOString().split('T')[0];
        if (data.lastDate !== todayStr) {
            sessions = 0;
            totalMinutes = 0;
            saveSettings(todayStr);
        }
    }

    function saveSettings(date) {
        const todayStr = date || new Date().toISOString().split('T')[0];
        App.saveData('pomodoro', {
            sessions, totalMinutes,
            focus: focusDuration,
            break: breakDuration,
            lastDate: todayStr
        });
    }

    function render(container) {
        loadSettings();
        if (!isRunning) {
            timeLeft = (isBreak ? breakDuration : focusDuration) * 60;
        }

        const totalSeconds = (isBreak ? breakDuration : focusDuration) * 60;
        const circumference = 2 * Math.PI * 125;
        const offset = circumference - (circumference * timeLeft / totalSeconds);

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">وقت التركيز ⏱️</h1>
                <p class="page-subtitle">استخدم تقنية البومودورو لتحسين تركيزك</p>
            </div>

            <div class="pomodoro-container">
                <div class="tabs" style="justify-content:center;margin-bottom:24px;">
                    <button class="tab ${!isBreak ? 'active' : ''}" onclick="PomodoroModule.setMode(false)">تركيز</button>
                    <button class="tab ${isBreak ? 'active' : ''}" onclick="PomodoroModule.setMode(true)">استراحة</button>
                </div>

                <div class="pomodoro-timer">
                    <svg viewBox="0 0 280 280">
                        <defs>
                            <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stop-color="${isBreak ? '#10B981' : '#8B5CF6'}"/>
                                <stop offset="100%" stop-color="${isBreak ? '#06B6D4' : '#EC4899'}"/>
                            </linearGradient>
                        </defs>
                        <circle class="timer-bg" cx="140" cy="140" r="125"/>
                        <circle class="timer-fill" cx="140" cy="140" r="125"
                            stroke="url(#timerGrad)"
                            stroke-dasharray="${circumference}"
                            stroke-dashoffset="${offset}"
                            id="timerCircle"/>
                    </svg>
                    <div class="timer-display">
                        <div class="timer-time" id="timerTime">${formatTime(timeLeft)}</div>
                        <div class="timer-status" id="timerStatus">${isRunning ? (isBreak ? 'استراحة...' : 'تركيز...') : 'جاهز للبدء'}</div>
                    </div>
                </div>

                <div class="pomodoro-controls">
                    <button class="btn btn-primary" id="timerStartBtn" onclick="PomodoroModule.toggleTimer()">
                        ${isRunning ? '⏸ إيقاف مؤقت' : '▶ ابدأ'}
                    </button>
                    <button class="btn btn-secondary" onclick="PomodoroModule.resetTimer()">↺ إعادة</button>
                </div>

                <div class="pomodoro-stats">
                    <div class="pomo-stat">
                        <div class="pomo-stat-value">${sessions}</div>
                        <div class="pomo-stat-label">جلسات اليوم</div>
                    </div>
                    <div class="pomo-stat">
                        <div class="pomo-stat-value">${totalMinutes}</div>
                        <div class="pomo-stat-label">دقائق تركيز</div>
                    </div>
                    <div class="pomo-stat">
                        <div class="pomo-stat-value">${Math.round(totalMinutes / 60 * 10) / 10}</div>
                        <div class="pomo-stat-label">ساعات تركيز</div>
                    </div>
                </div>

                <div class="pomodoro-settings">
                    <div class="settings-title">⚙️ الإعدادات</div>
                    <div class="setting-row">
                        <span class="setting-label">مدة التركيز (دقيقة)</span>
                        <div class="setting-value">
                            <input type="number" id="focusInput" value="${focusDuration}" min="1" max="120" onchange="PomodoroModule.updateSettings()">
                        </div>
                    </div>
                    <div class="setting-row">
                        <span class="setting-label">مدة الاستراحة (دقيقة)</span>
                        <div class="setting-value">
                            <input type="number" id="breakInput" value="${breakDuration}" min="1" max="60" onchange="PomodoroModule.updateSettings()">
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function toggleTimer() {
        if (isRunning) {
            pauseTimer();
        } else {
            startTimer();
        }
    }

    function startTimer() {
        isRunning = true;
        updateDisplay();

        const totalSeconds = (isBreak ? breakDuration : focusDuration) * 60;
        const circumference = 2 * Math.PI * 125;

        timerInterval = setInterval(() => {
            timeLeft--;

            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                timerInterval = null;
                isRunning = false;

                if (!isBreak) {
                    sessions++;
                    totalMinutes += focusDuration;
                    saveSettings();
                }

                // Play notification sound
                playNotification();

                // Auto switch
                isBreak = !isBreak;
                timeLeft = (isBreak ? breakDuration : focusDuration) * 60;

                if (App.getCurrentPage() === 'pomodoro') {
                    render(document.getElementById('page-container'));
                }
                return;
            }

            // Update timer display
            const timerTime = document.getElementById('timerTime');
            const timerCircle = document.getElementById('timerCircle');
            if (timerTime) timerTime.textContent = formatTime(timeLeft);
            if (timerCircle) {
                const offset = circumference - (circumference * timeLeft / totalSeconds);
                timerCircle.style.strokeDashoffset = offset;
            }
        }, 1000);

        updateDisplay();
    }

    function pauseTimer() {
        isRunning = false;
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
        updateDisplay();
    }

    function resetTimer() {
        pauseTimer();
        timeLeft = (isBreak ? breakDuration : focusDuration) * 60;
        if (App.getCurrentPage() === 'pomodoro') {
            render(document.getElementById('page-container'));
        }
    }

    function setMode(breakMode) {
        if (isRunning) return;
        isBreak = breakMode;
        timeLeft = (isBreak ? breakDuration : focusDuration) * 60;
        if (App.getCurrentPage() === 'pomodoro') {
            render(document.getElementById('page-container'));
        }
    }

    function updateSettings() {
        const focusInput = document.getElementById('focusInput');
        const breakInput = document.getElementById('breakInput');
        if (focusInput) focusDuration = parseInt(focusInput.value) || 25;
        if (breakInput) breakDuration = parseInt(breakInput.value) || 5;

        if (!isRunning) {
            timeLeft = (isBreak ? breakDuration : focusDuration) * 60;
            const timerTime = document.getElementById('timerTime');
            if (timerTime) timerTime.textContent = formatTime(timeLeft);
        }

        saveSettings();
    }

    function updateDisplay() {
        const btn = document.getElementById('timerStartBtn');
        const status = document.getElementById('timerStatus');
        if (btn) btn.innerHTML = isRunning ? '⏸ إيقاف مؤقت' : '▶ ابدأ';
        if (status) status.textContent = isRunning ? (isBreak ? 'استراحة...' : 'تركيز...') : 'جاهز للبدء';
    }

    function formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }

    function playNotification() {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
            oscillator.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.15); // G5
            oscillator.frequency.setValueAtTime(987.77, audioCtx.currentTime + 0.3); // B5

            gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);

            oscillator.start(audioCtx.currentTime);
            oscillator.stop(audioCtx.currentTime + 0.6);
        } catch (e) {
            // Silent fail
        }
    }

    return { render, toggleTimer, resetTimer, setMode, updateSettings };
})();
