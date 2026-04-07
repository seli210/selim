/* ========================================
   SYNC.JS — Backup & Restore Module
   Export and Import all dashboard data
   ======================================== */

const SyncModule = (() => {

    function render(container) {
        // Calculate total localStorage size used by dashboard
        let totalSize = 0;
        let keysCount = 0;
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith('dashboard_')) {
                totalSize += localStorage.getItem(key).length;
                keysCount++;
            }
        }
        
        // roughly convert string length to KB
        const sizeKB = (totalSize / 1024).toFixed(2);

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">المزامنة والنسخ ☁️</h1>
                <p class="page-subtitle">انقل بياناتك بين الموبايل واللاب توب بكل سهولة وبأمان تام</p>
            </div>

            <div class="grid-2">
                <!-- Export Section -->
                <div class="card" style="border-color: rgba(139, 92, 246, 0.3);">
                    <div class="card-header">
                        <h3 class="card-title">⬇️ تصدير البيانات (Backup)</h3>
                    </div>
                    <div style="padding: 10px 0 20px;">
                        <p style="font-size: 14px; color: var(--text-secondary); line-height: 1.6; margin-bottom: 20px;">
                            قم بتنزيل ملف يحتوي على كل بياناتك الحالية (المهام، العادات، الصور، التسجيلات الصوتية، إلخ). 
                            تقدر تبعت الملف ده لموبايلك وتعمله استيراد هناك.
                        </p>
                        
                        <div style="background: var(--bg-glass); padding: 12px; border-radius: var(--radius-md); margin-bottom: 20px; font-size: 13px;">
                            <strong>حجم بياناتك الحالي:</strong> ${sizeKB} KB (موزعة على ${keysCount} ملفات محلية)
                        </div>

                        <button class="btn btn-primary" onclick="SyncModule.exportData()" style="width: 100%; justify-content: center; font-size: 16px; padding: 12px;">
                            تنزيل ملف البيانات (.json)
                        </button>
                    </div>
                </div>

                <!-- Import Section -->
                <div class="card" style="border-color: rgba(16, 185, 129, 0.3);">
                    <div class="card-header">
                        <h3 class="card-title">⬆️ استيراد البيانات (Restore)</h3>
                    </div>
                    <div style="padding: 10px 0 20px;">
                        <p style="font-size: 14px; color: var(--text-secondary); line-height: 1.6; margin-bottom: 20px;">
                            لو معاك ملف بيانات نزلته من جهاز تاني، ارفعه هنا عشان تنقل كل تقدمك للجهاز ده.
                        </p>
                        
                        <div style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); padding: 12px; border-radius: var(--radius-md); margin-bottom: 20px; font-size: 13px; color: var(--red);">
                            <strong>⚠️ تحذير:</strong> عملية الاستيراد هتمسح البيانات الموجودة حالياً على الجهاز ده وتبدلها بالبيانات اللي في الملف.
                        </div>

                        <label class="btn btn-secondary" style="width: 100%; justify-content: center; font-size: 16px; padding: 12px; cursor: pointer;">
                            اختيار ملف البيانات
                            <input type="file" id="importFile" accept=".json" style="display: none;" onchange="SyncModule.importData(this.files)">
                        </label>
                    </div>
                </div>
            </div>

            <div class="card" style="margin-top: 24px;">
                <div class="card-header">
                    <h3 class="card-title">💡 إزاي أنقل تقدمي للموبايل؟</h3>
                </div>
                <div style="padding-top: 10px;">
                    <ol style="font-size: 14px; color: var(--text-secondary); line-height: 1.8; padding-right: 20px;">
                        <li>اضغط على <strong>تنزيل ملف البيانات</strong> هنا في اللاب توب.</li>
                        <li>ابعت الملف المنزّل (اسمه <code>life_dashboard_backup.json</code>) لموبايلك (عن طريق واتساب، تليجرام، أو أي طريقة).</li>
                        <li>افتح الموقع على الموبايل وادخل على صفحة <strong>المزامنة والنسخ</strong>.</li>
                        <li>اضغط على <strong>اختيار ملف البيانات</strong> واختار الملف اللي بعته.</li>
                        <li>مبروك! كل الداتا والصور والتسجيلات هتلاقيها موجودة زي ما هي. 🎉</li>
                    </ol>
                </div>
            </div>
        `;
    }

    function exportData() {
        const dataToExport = {};
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith('dashboard_')) {
                dataToExport[key] = localStorage.getItem(key);
            }
        }

        const dataStr = JSON.stringify(dataToExport);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `life_dashboard_backup_${new Date().toISOString().split('T')[0]}.json`;

        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    }

    function importData(files) {
        if (!files || files.length === 0) return;
        
        const file = files[0];
        if (!file.name.endsWith('.json')) {
            alert('الرجاء اختيار ملف بصيغة .json');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                
                // Very basic validation
                if (typeof importedData !== 'object' || importedData === null) {
                    throw new Error("Invalid format");
                }

                // Check if it's our data
                const keys = Object.keys(importedData);
                const hasDashboardKeys = keys.some(k => k.startsWith('dashboard_'));
                
                if (!hasDashboardKeys && keys.length > 0) {
                    alert('هذا الملف لا يحتوي على بيانات لوحة حياتي صالحة.');
                    return;
                }

                if (confirm('هل أنت متأكد من رغبتك في استيراد هذه البيانات؟ سيتم مسح البيانات الحالية على هذا الجهاز!')) {
                    
                    // 1. Clear current dashboard data
                    const keysToRemove = [];
                    for (let i = 0; i < localStorage.length; i++) {
                        const key = localStorage.key(i);
                        if (key.startsWith('dashboard_')) {
                            keysToRemove.push(key);
                        }
                    }
                    keysToRemove.forEach(k => localStorage.removeItem(k));

                    // 2. Insert new data
                    for (const [key, value] of Object.entries(importedData)) {
                        if (key.startsWith('dashboard_')) {
                            localStorage.setItem(key, value);
                        }
                    }

                    alert('تم استيراد البيانات بنجاح! سيتم تحديث الصفحة.');
                    window.location.reload();
                }
            } catch (err) {
                console.error(err);
                alert('حدث خطأ أثناء قراءة الملف. تأكد أن الملف غير تالف.');
            }
        };
        reader.readAsText(file);
        
        // Reset input
        document.getElementById('importFile').value = '';
    }

    return { render, exportData, importData };
})();
