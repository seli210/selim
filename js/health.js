/* ========================================
   HEALTH.JS — Health & Fitness Module
   Weight, Calories, Sleep, Steps
   ======================================== */

const HealthModule = (() => {

    function render(container) {
        let healthData = App.loadData('health', {
            weight: [], // {date, value}
            calories: [], // {date, intake, burned}
            sleep: [], // {date, hours, quality} // quality: good, fair, poor
            steps: [] // {date, value}
        });

        // Ensure current date exists in records or provide default empty structure for today
        const todayStr = new Date().toISOString().split('T')[0];
        
        const todayWeight = healthData.weight.find(w => w.date === todayStr)?.value || '';
        const todayCals = healthData.calories.find(c => c.date === todayStr) || { intake: 0, burned: 0 };
        const todaySleep = healthData.sleep.find(s => s.date === todayStr) || { hours: '', quality: 'fair' };
        const todaySteps = healthData.steps.find(s => s.date === todayStr)?.value || '';

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">الصحة واللياقة 🧘‍♂️</h1>
                <p class="page-subtitle">تتبع وزنك، سعراتك، نومك، ونشاطك بشكل يومي</p>
            </div>

            <div class="grid-2">
                <!-- Weight Tracker -->
                <div class="card" style="border-color: rgba(6, 182, 212, 0.3);">
                    <div class="card-header">
                        <h3 class="card-title">⚖️ متتبع الوزن</h3>
                        ${healthData.weight.length > 0 ? `<span class="badge badge-cyan">${healthData.weight[healthData.weight.length-1].value} kg</span>` : ''}
                    </div>
                    <div class="health-input-group">
                        <input type="number" step="0.1" id="healthWeight" class="form-input" placeholder="وزنك اليوم (kg)" value="${todayWeight}">
                        <button class="btn btn-primary" onclick="HealthModule.saveMetric('weight')">حفظ</button>
                    </div>
                    ${healthData.weight.length > 1 ? `
                        <div class="health-history-mini">
                            <span style="font-size:12px;color:var(--text-muted)">آخر وزن: ${healthData.weight[healthData.weight.length-2].value} kg (${formatDate(healthData.weight[healthData.weight.length-2].date)})</span>
                        </div>
                    ` : ''}
                </div>

                <!-- Steps Tracker -->
                <div class="card" style="border-color: rgba(16, 185, 129, 0.3);">
                    <div class="card-header">
                        <h3 class="card-title">👣 متتبع الخطوات</h3>
                        <span class="badge badge-green">${todaySteps ? todaySteps + ' خطوة' : '0'}</span>
                    </div>
                    <div class="health-input-group">
                        <input type="number" id="healthSteps" class="form-input" placeholder="عدد الخطوات" value="${todaySteps}">
                        <button class="btn btn-primary" onclick="HealthModule.saveMetric('steps')">حفظ</button>
                    </div>
                    <div style="font-size:12px;color:var(--text-muted);margin-top:8px;">
                        الهدف اليومي: 10,000 خطوة
                    </div>
                </div>

                <!-- Calorie Counter -->
                <div class="card" style="border-color: rgba(239, 68, 68, 0.3);">
                    <div class="card-header">
                        <h3 class="card-title">🔥 عداد السعرات</h3>
                        <span class="badge badge-red">الصافي: ${todayCals.intake - todayCals.burned} kcal</span>
                    </div>
                    
                    <!-- AI Calorie Estimator -->
                    <div style="background: rgba(139, 92, 246, 0.1); border: 1px dashed rgba(139, 92, 246, 0.4); padding: 12px; border-radius: var(--radius-md); margin-bottom: 16px;">
                        <label style="font-size:12px;color:var(--purple);display:block;margin-bottom:6px;font-weight:bold;">🤖 احسب بالذكاء الاصطناعي</label>
                        <div style="display:flex;gap:8px;">
                            <input type="text" id="healthAiFood" class="form-input" style="flex:1; font-size:13px;" placeholder="أكلت إيه؟ (مثال: شاورما فراخ وبيبسي)">
                            <button class="btn btn-primary" onclick="HealthModule.estimateCaloriesAI()" id="btnAiCalc" style="padding: 0 16px; font-size: 13px;">احسب</button>
                        </div>
                        <div id="aiCalcResult" style="font-size:12px; color:var(--text-secondary); margin-top:8px; display:none;"></div>
                    </div>

                    <div style="display:flex;gap:12px;margin-bottom:12px;">
                        <div style="flex:1;">
                            <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">السعرات المكتسبة (Intake)</label>
                            <input type="number" id="healthCalIntake" class="form-input" style="width:100%" placeholder="مثل: 1500" value="${todayCals.intake || ''}">
                        </div>
                        <div style="flex:1;">
                            <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">السعرات المحروقة (Burned)</label>
                            <input type="number" id="healthCalBurned" class="form-input" style="width:100%" placeholder="مثل: 400" value="${todayCals.burned || ''}">
                        </div>
                    </div>
                    <button class="btn btn-secondary" style="width:100%;justify-content:center;border-color:var(--red);color:var(--red);" onclick="HealthModule.saveMetric('calories')">تحديث السعرات يدوي</button>
                </div>

                <!-- Sleep Tracker -->
                <div class="card" style="border-color: rgba(139, 92, 246, 0.3);">
                    <div class="card-header">
                        <h3 class="card-title">😴 متتبع النوم</h3>
                        <span class="badge badge-purple">${todaySleep.hours ? todaySleep.hours + ' ساعات' : 'لم يحدد'}</span>
                    </div>
                    
                    <div style="display:flex;gap:12px;margin-bottom:12px;">
                        <div style="flex:1;">
                            <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">عدد الساعات</label>
                            <input type="number" step="0.5" id="healthSleepH" class="form-input" style="width:100%" placeholder="مثل: 7.5" value="${todaySleep.hours}">
                        </div>
                        <div style="flex:1;">
                            <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">جودة النوم</label>
                            <select id="healthSleepQ" class="form-input" style="width:100%">
                                <option value="good" ${todaySleep.quality === 'good' ? 'selected' : ''}>ممتاز 😍</option>
                                <option value="fair" ${todaySleep.quality === 'fair' ? 'selected' : ''}>عادي 😐</option>
                                <option value="poor" ${todaySleep.quality === 'poor' ? 'selected' : ''}>سيء 😫</option>
                            </select>
                        </div>
                    </div>
                    <button class="btn btn-primary" style="width:100%;justify-content:center;" onclick="HealthModule.saveMetric('sleep')">تسجيل النوم</button>
                </div>
            </div>

            <!-- Mini Summary / Chart -->
            <div class="card" style="margin-top: 24px;">
                <div class="card-header">
                    <h3 class="card-title">📊 ملخص آخر 7 أيام</h3>
                </div>
                <div class="health-summary-bars" id="healthSummaryBars">
                    <!-- Rendered by JS below -->
                </div>
            </div>
        `;

        renderSummaryBars(healthData);
    }

    function renderSummaryBars(data) {
        const container = document.getElementById('healthSummaryBars');
        if (!container) return;

        const today = new Date();
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            days.push(d.toISOString().split('T')[0]);
        }

        let html = '';
        days.forEach(dateStr => {
            const s = data.steps.find(x => x.date === dateStr)?.value || 0;
            const c = data.calories.find(x => x.date === dateStr);
            const intake = c?.intake || 0;
            
            // max steps graph ~ 10000
            const stepPct = Math.min((s / 10000) * 100, 100);
            
            const dayLabel = new Date(dateStr).toLocaleDateString('ar-EG', {weekday: 'short'});

            html += `
                <div class="health-bar-item">
                    <div class="health-bar-label">${dayLabel}</div>
                    <div class="health-bar-track" title="الخطوات: ${s}\nالسعرات: ${intake}">
                        <div class="health-bar-fill green" style="height: ${stepPct}%"></div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    function saveMetric(type) {
        let healthData = App.loadData('health', { weight: [], calories: [], sleep: [], steps: [] });
        const todayStr = new Date().toISOString().split('T')[0];

        if (type === 'weight') {
            const val = parseFloat(document.getElementById('healthWeight').value);
            if (!val) return;
            upsertStat(healthData.weight, todayStr, { value: val });
        } else if (type === 'steps') {
            const val = parseInt(document.getElementById('healthSteps').value);
            if (isNaN(val)) return;
            upsertStat(healthData.steps, todayStr, { value: val });
        } else if (type === 'calories') {
            const intake = parseInt(document.getElementById('healthCalIntake').value) || 0;
            const burned = parseInt(document.getElementById('healthCalBurned').value) || 0;
            upsertStat(healthData.calories, todayStr, { intake, burned });
        } else if (type === 'sleep') {
            const hours = parseFloat(document.getElementById('healthSleepH').value);
            const quality = document.getElementById('healthSleepQ').value;
            if (!hours) return;
            upsertStat(healthData.sleep, todayStr, { hours, quality });
        }

        App.saveData('health', healthData);
        App.navigateTo('health');
    }

    function upsertStat(arr, date, dataObj) {
        const existingIdx = arr.findIndex(item => item.date === date);
        if (existingIdx >= 0) {
            arr[existingIdx] = { date, ...dataObj };
        } else {
            arr.push({ date, ...dataObj });
            // Sort by date keeping history chronological
            arr.sort((a,b) => a.date.localeCompare(b.date));
        }
    }

    // ==========================================
    // AI CALORIE ESTIMATION (Gemini API)
    // ==========================================
    async function estimateCaloriesAI() {
        const foodInput = document.getElementById('healthAiFood').value.trim();
        if (!foodInput) return;

        let apiKey = localStorage.getItem('dashboard_gemini_api_key');
        if (!apiKey) {
            apiKey = prompt("عشان أقدر أحسبلك السعرات بدقة، أنا بستخدم ذكاء جوجل (Gemini). برجاء إدخال الـ API Key الخاص بك (مجاني من aistudio.google.com):");
            if (!apiKey) return;
            localStorage.setItem('dashboard_gemini_api_key', apiKey.trim());
        }

        const btn = document.getElementById('btnAiCalc');
        const resDiv = document.getElementById('aiCalcResult');
        
        btn.disabled = true;
        btn.textContent = 'جاري الحساب...';
        resDiv.style.display = 'block';
        resDiv.innerHTML = '<span style="color:var(--cyan)">جاري تحليل الوجبة... ⏳</span>';

        try {
            const promptContent = `أنت خبير تغذية. المستخدم أكل الوجبة دي: "${foodInput}".
مهمتك:
1. قدر إجمالي السعرات الحرارية التقريبية لكل الحاجات المكتوبة.
2. رجع الناتج بتاعك بصيغة JSON فقطططط، كالتالي: {"calories": 500, "details": "شاورما: 400، بيبسي: 100"}
إياك ترجع أي نص غير الـ JSON.`;

            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: promptContent }] }],
                    generationConfig: { temperature: 0.1 }
                })
            });

            const rawData = await response.json();
            
            if (rawData.error) {
                if (rawData.error.code === 400 || rawData.error.code === 403) {
                    localStorage.removeItem('dashboard_gemini_api_key');
                    throw new Error("مفتاح API غير صالح أو خلصت الحصة المجانية.");
                }
                throw new Error("خطأ من السيرفر: " + rawData.error.message);
            }

            const textResponse = rawData.candidates[0].content.parts[0].text;
            
            // Extract JSON from response (handling potential markdown formatting)
            const jsonStr = textResponse.replace(/```json/g, '').replace(/```/g, '').trim();
            const result = JSON.parse(jsonStr);

            if (result && result.calories) {
                // Update the input box
                const intakeInput = document.getElementById('healthCalIntake');
                const currentVal = parseInt(intakeInput.value) || 0;
                intakeInput.value = currentVal + parseInt(result.calories);
                
                resDiv.innerHTML = `<span style="color:var(--green)">✅ تم إضافة ${result.calories} سعرة! (${result.details})</span>`;
                
                // Optional: Auto-save or let user click update
                
                setTimeout(() => {
                    resDiv.style.display = 'none';
                    document.getElementById('healthAiFood').value = '';
                }, 8000);
            }

        } catch (err) {
            console.error(err);
            resDiv.innerHTML = `<span style="color:var(--red)">❌ خطأ: ${err.message}</span>`;
        } finally {
            btn.disabled = false;
            btn.textContent = 'احسب';
        }
    }

    function formatDate(isoStr) {
        return new Date(isoStr).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' });
    }

    return { render, saveMetric, estimateCaloriesAI };
})();
