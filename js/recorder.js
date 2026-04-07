/* ========================================
   RECORDER.JS — Voice Recorder Module
   Records audio, saves as base64 in localStorage
   ======================================== */

const RecorderModule = (() => {
    let mediaRecorder = null;
    let audioChunks = [];
    let isRecording = false;
    let recordingStartTime = null;
    let timerInterval = null;
    let currentPlayingId = null;

    function render(container) {
        const recordings = App.loadData('recordings', []);

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">التسجيلات 🎙️</h1>
                <p class="page-subtitle">سجّل ملاحظاتك الصوتية واسمعها في أي وقت</p>
            </div>

            <!-- Record Button Area -->
            <div class="card recorder-main" style="margin-bottom:24px;">
                <div class="recorder-center">
                    <button class="record-btn" id="recordBtn" onclick="RecorderModule.toggleRecording()">
                        <div class="record-btn-inner" id="recordBtnInner">
                            <svg id="micIcon" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                                <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                                <line x1="12" y1="19" x2="12" y2="23"></line>
                                <line x1="8" y1="23" x2="16" y2="23"></line>
                            </svg>
                            <svg id="stopIcon" style="display:none;" width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                                <rect x="6" y="6" width="12" height="12" rx="2"></rect>
                            </svg>
                        </div>
                    </button>
                    <div class="recorder-status" id="recorderStatus">اضغط للتسجيل</div>
                    <div class="recorder-timer" id="recorderTimer" style="display:none;">00:00</div>

                    <!-- Waveform animation -->
                    <div class="recorder-wave" id="recorderWave" style="display:none;">
                        ${Array.from({length: 20}, () => `<span class="wave-bar"></span>`).join('')}
                    </div>
                </div>
            </div>

            <!-- Recordings List -->
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">📂 التسجيلات المحفوظة</h3>
                    <span class="badge badge-purple">${recordings.length}</span>
                </div>

                ${recordings.length === 0 ? `
                    <div class="empty-state" style="padding:40px;">
                        <div class="empty-icon">🎙️</div>
                        <p class="empty-text">لا توجد تسجيلات بعد. اضغط الزر أعلاه للتسجيل!</p>
                    </div>
                ` : `
                    <div id="recordingsList">
                        ${recordings.map((rec, i) => `
                            <div class="recording-item" id="rec-${rec.id}" style="animation:slideUp 0.3s ease backwards ${i * 0.04}s">
                                <div class="recording-icon">
                                    <button class="play-btn" id="playBtn-${rec.id}" onclick="RecorderModule.togglePlay('${rec.id}')">
                                        ▶️
                                    </button>
                                </div>
                                <div class="recording-info">
                                    <div class="recording-name" id="name-${rec.id}" onclick="RecorderModule.rename('${rec.id}')">${rec.name}</div>
                                    <div class="recording-meta">
                                        <span>${formatDate(rec.date)}</span>
                                        <span>•</span>
                                        <span>${rec.duration}</span>
                                    </div>
                                    <!-- Progress bar for playback -->
                                    <div class="recording-progress" id="progress-${rec.id}" style="display:none;">
                                        <div class="recording-progress-bar" id="progressBar-${rec.id}"></div>
                                    </div>
                                </div>
                                <div class="recording-actions">
                                    <button class="btn-icon" onclick="RecorderModule.download('${rec.id}')" title="تحميل">⬇️</button>
                                    <button class="btn-icon" onclick="RecorderModule.remove('${rec.id}')" title="حذف">🗑️</button>
                                </div>
                                <audio id="audio-${rec.id}" src="${rec.data}" preload="none"></audio>
                            </div>
                        `).join('')}
                    </div>
                `}
            </div>
        `;
    }

    async function toggleRecording() {
        if (isRecording) {
            stopRecording();
        } else {
            await startRecording();
        }
    }

    async function startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorder = new MediaRecorder(stream);
            audioChunks = [];
            isRecording = true;
            recordingStartTime = Date.now();

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) audioChunks.push(e.data);
            };

            mediaRecorder.onstop = async () => {
                const blob = new Blob(audioChunks, { type: 'audio/webm' });
                stream.getTracks().forEach(t => t.stop());

                // Convert to base64
                const reader = new FileReader();
                reader.onloadend = () => {
                    const base64 = reader.result;
                    const duration = formatTime(Math.floor((Date.now() - recordingStartTime) / 1000));

                    const recordings = App.loadData('recordings', []);
                    recordings.unshift({
                        id: App.generateId(),
                        name: `تسجيل ${recordings.length + 1}`,
                        date: new Date().toISOString(),
                        duration,
                        data: base64
                    });
                    App.saveData('recordings', recordings);
                    App.navigateTo('recorder');
                };
                reader.readAsDataURL(blob);
            };

            mediaRecorder.start();
            updateRecordingUI(true);
            startTimer();

        } catch (err) {
            const status = document.getElementById('recorderStatus');
            if (status) {
                status.textContent = '❌ اسمح بالوصول للميكروفون';
                status.style.color = 'var(--red)';
            }
        }
    }

    function stopRecording() {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
        }
        isRecording = false;
        clearInterval(timerInterval);
        updateRecordingUI(false);
    }

    function updateRecordingUI(recording) {
        const btn = document.getElementById('recordBtn');
        const status = document.getElementById('recorderStatus');
        const timer = document.getElementById('recorderTimer');
        const wave = document.getElementById('recorderWave');
        const micIcon = document.getElementById('micIcon');
        const stopIcon = document.getElementById('stopIcon');

        if (recording) {
            btn.classList.add('recording');
            status.textContent = 'جاري التسجيل...';
            status.style.color = 'var(--red)';
            timer.style.display = 'block';
            wave.style.display = 'flex';
            micIcon.style.display = 'none';
            stopIcon.style.display = 'block';
        } else {
            btn.classList.remove('recording');
            status.textContent = 'اضغط للتسجيل';
            status.style.color = '';
            timer.style.display = 'none';
            wave.style.display = 'none';
            micIcon.style.display = 'block';
            stopIcon.style.display = 'none';
        }
    }

    function startTimer() {
        const timerEl = document.getElementById('recorderTimer');
        timerInterval = setInterval(() => {
            const elapsed = Math.floor((Date.now() - recordingStartTime) / 1000);
            timerEl.textContent = formatTime(elapsed);
        }, 1000);
    }

    function formatTime(seconds) {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    function formatDate(isoStr) {
        const d = new Date(isoStr);
        const now = new Date();
        const diff = now - d;

        if (diff < 60000) return 'الآن';
        if (diff < 3600000) return `منذ ${Math.floor(diff / 60000)} دقيقة`;
        if (diff < 86400000) return `منذ ${Math.floor(diff / 3600000)} ساعة`;
        return d.toLocaleDateString('ar-EG', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    }

    function togglePlay(id) {
        const audio = document.getElementById(`audio-${id}`);
        const playBtn = document.getElementById(`playBtn-${id}`);
        const progress = document.getElementById(`progress-${id}`);
        const progressBar = document.getElementById(`progressBar-${id}`);

        if (!audio) return;

        // Stop any currently playing
        if (currentPlayingId && currentPlayingId !== id) {
            const prevAudio = document.getElementById(`audio-${currentPlayingId}`);
            const prevBtn = document.getElementById(`playBtn-${currentPlayingId}`);
            const prevProgress = document.getElementById(`progress-${currentPlayingId}`);
            if (prevAudio) { prevAudio.pause(); prevAudio.currentTime = 0; }
            if (prevBtn) prevBtn.textContent = '▶️';
            if (prevProgress) prevProgress.style.display = 'none';
        }

        if (audio.paused) {
            audio.play();
            playBtn.textContent = '⏸️';
            progress.style.display = 'block';
            currentPlayingId = id;

            audio.ontimeupdate = () => {
                const pct = (audio.currentTime / audio.duration) * 100;
                progressBar.style.width = `${pct}%`;
            };

            audio.onended = () => {
                playBtn.textContent = '▶️';
                progress.style.display = 'none';
                progressBar.style.width = '0%';
                currentPlayingId = null;
            };
        } else {
            audio.pause();
            playBtn.textContent = '▶️';
            currentPlayingId = null;
        }
    }

    function rename(id) {
        const nameEl = document.getElementById(`name-${id}`);
        const currentName = nameEl.textContent;
        const newName = prompt('اسم التسجيل:', currentName);
        if (newName && newName.trim()) {
            const recordings = App.loadData('recordings', []);
            const rec = recordings.find(r => r.id === id);
            if (rec) {
                rec.name = newName.trim();
                App.saveData('recordings', recordings);
                nameEl.textContent = newName.trim();
            }
        }
    }

    function download(id) {
        const recordings = App.loadData('recordings', []);
        const rec = recordings.find(r => r.id === id);
        if (!rec) return;

        const a = document.createElement('a');
        a.href = rec.data;
        a.download = `${rec.name}.webm`;
        a.click();
    }

    function remove(id) {
        // Stop if playing
        const audio = document.getElementById(`audio-${id}`);
        if (audio) { audio.pause(); }

        let recordings = App.loadData('recordings', []);
        recordings = recordings.filter(r => r.id !== id);
        App.saveData('recordings', recordings);
        App.navigateTo('recorder');
    }

    return { render, toggleRecording, togglePlay, rename, download, remove };
})();
