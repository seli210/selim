/* ========================================
   FINANCE.JS — Budget & Expense Tracker
   ======================================== */

const FinanceModule = (() => {
    const categoryIcons = {
        'طعام': '🍔', 'مواصلات': '🚗', 'تعليم': '📚', 'ترفيه': '🎮',
        'صحة': '💊', 'ملابس': '👕', 'فواتير': '📄', 'مراتب': '💵',
        'هدايا': '🎁', 'أخرى': '📦', 'راتب': '💰', 'عمل حر': '💻',
        'استثمار': '📈', 'مكافأة': '🏆'
    };

    function render(container) {
        const transactions = App.loadData('finance', []);
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const monthTx = transactions.filter(t => {
            const d = new Date(t.date);
            return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        });

        const income = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
        const expenses = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        const balance = income - expenses;

        // Category breakdown for expenses
        const catBreakdown = {};
        monthTx.filter(t => t.type === 'expense').forEach(t => {
            catBreakdown[t.category] = (catBreakdown[t.category] || 0) + t.amount;
        });
        const maxCat = Math.max(...Object.values(catBreakdown), 1);

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">المالية 💰</h1>
                <p class="page-subtitle">تابع دخلك ومصروفاتك الشهرية</p>
            </div>

            <div class="finance-summary">
                <div class="finance-stat" style="animation: slideUp 0.4s ease backwards 0.05s">
                    <div class="finance-stat-label">الدخل</div>
                    <div class="finance-stat-value income">+${income.toLocaleString('ar-EG')}</div>
                </div>
                <div class="finance-stat" style="animation: slideUp 0.4s ease backwards 0.1s">
                    <div class="finance-stat-label">المصروفات</div>
                    <div class="finance-stat-value expense">-${expenses.toLocaleString('ar-EG')}</div>
                </div>
                <div class="finance-stat" style="animation: slideUp 0.4s ease backwards 0.15s">
                    <div class="finance-stat-label">الرصيد</div>
                    <div class="finance-stat-value balance">${balance >= 0 ? '+' : ''}${balance.toLocaleString('ar-EG')}</div>
                </div>
            </div>

            <div class="toolbar">
                <div class="tabs">
                    <button class="tab active" data-type="all">الكل</button>
                    <button class="tab" data-type="income">الدخل</button>
                    <button class="tab" data-type="expense">المصروفات</button>
                </div>
                <div class="toolbar-right">
                    <button class="btn btn-primary" id="addIncomeBtn">+ دخل</button>
                    <button class="btn btn-danger" id="addExpenseBtn">+ مصروف</button>
                </div>
            </div>

            <!-- WISHLIST & SAVINGS -->
            <div class="card" style="margin-bottom:20px; border-color: rgba(16, 185, 129, 0.3);">
                <div class="card-header">
                    <h3 class="card-title">🎯 قائمة الدوافع (تحويش)</h3>
                    <button class="btn btn-sm btn-primary" onclick="FinanceModule.showWishlistModal()">+ هدف جديد</button>
                </div>
                <div id="wishlistContainer" style="display:flex; flex-direction:column; gap:16px;">
                    <!-- Rendered by JS -->
                </div>
            </div>

            ${Object.keys(catBreakdown).length > 0 ? `
                <div class="card" style="margin-bottom:20px;">
                    <h3 class="card-title" style="margin-bottom:16px;">📊 توزيع المصروفات</h3>
                    <div class="finance-chart">
                        ${Object.entries(catBreakdown).sort((a,b) => b[1] - a[1]).map(([cat, amount]) => `
                            <div class="chart-bar-wrapper">
                                <div class="chart-bar-value">${amount.toLocaleString('ar-EG')}</div>
                                <div class="chart-bar" style="height: ${Math.max((amount / maxCat) * 100, 8)}%; background: var(--gradient-primary);"></div>
                                <div class="chart-bar-label">${categoryIcons[cat] || '📦'} ${cat}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            <div class="transaction-list" id="transactionList"></div>
        `;

        // Tabs
        let currentType = 'all';
        container.querySelectorAll('.tabs .tab').forEach(tab => {
            tab.addEventListener('click', () => {
                container.querySelectorAll('.tabs .tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                currentType = tab.dataset.type;
                renderTransactions(currentType);
            });
        });

        document.getElementById('addIncomeBtn').addEventListener('click', () => showTransactionModal('income'));
        document.getElementById('addExpenseBtn').addEventListener('click', () => showTransactionModal('expense'));

        renderTransactions('all');
        renderWishlist();
    }

    function renderWishlist() {
        const wishlist = App.loadData('wishlist', []);
        const container = document.getElementById('wishlistContainer');
        
        if (wishlist.length === 0) {
            container.innerHTML = '<div class="empty-state" style="padding:16px;"><p class="empty-text">معندكش أي أهداف تحويش حالياً. ضيف حاجة نفسك تشتريها!</p></div>';
            return;
        }

        container.innerHTML = wishlist.map(item => {
            const pct = Math.min((item.saved / item.target) * 100, 100).toFixed(1);
            const remaining = item.target - item.saved;
            const isDone = item.saved >= item.target;

            return `
                <div style="padding:16px; background:var(--bg-glass); border:1px solid var(--border-glass); border-radius:var(--radius-md);">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span style="font-size:20px;">${isDone ? '🎉' : '🎯'}</span>
                            <span style="font-weight:600; font-size:15px; color:${isDone ? 'var(--green)' : 'var(--text-primary)'}">${item.name}</span>
                        </div>
                        <div style="display:flex; gap:8px;">
                            ${!isDone ? `<button class="btn btn-sm btn-secondary" onclick="FinanceModule.addWishlistFunds('${item.id}')">+ إضافة تحويشة</button>` : ''}
                            <button class="btn-icon" style="color:var(--red);" onclick="FinanceModule.deleteWishlist('${item.id}')">🗑️</button>
                        </div>
                    </div>
                    
                    <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:8px; color:var(--text-secondary);">
                        <span>تم توفير: ${item.saved.toLocaleString('ar-EG')} / ${item.target.toLocaleString('ar-EG')} ج.م</span>
                        <span>${pct}%</span>
                    </div>

                    <div style="height:8px; background:rgba(255,255,255,0.05); border-radius:4px; overflow:hidden; position:relative;">
                        <div style="height:100%; width:${pct}%; background:${isDone ? 'var(--green)' : 'var(--gradient-primary)'}; border-radius:4px; transition:width 0.5s;"></div>
                    </div>

                    ${!isDone ? `<div style="font-size:12px; color:var(--text-muted); margin-top:8px; text-align:left;">متبقي: ${remaining.toLocaleString('ar-EG')} ج.م</div>` : '<div style="font-size:12px; color:var(--green); margin-top:8px; text-align:left;">مبروك! تقدر تشتريها دلوقتي 😍</div>'}
                </div>
            `;
        }).join('');
    }

    function renderTransactions(typeFilter) {
        const transactions = App.loadData('finance', []);
        const container = document.getElementById('transactionList');

        let filtered = transactions;
        if (typeFilter !== 'all') {
            filtered = transactions.filter(t => t.type === typeFilter);
        }

        // Sort by date descending
        filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

        if (!filtered.length) {
            container.innerHTML = `<div class="empty-state"><div class="empty-icon">💰</div><p class="empty-text">لا توجد معاملات</p></div>`;
            return;
        }

        container.innerHTML = filtered.map((tx, i) => `
            <div class="transaction-item" style="animation: slideUp 0.3s ease backwards ${i * 0.03}s">
                <div class="transaction-icon ${tx.type}">
                    ${categoryIcons[tx.category] || (tx.type === 'income' ? '💰' : '📦')}
                </div>
                <div class="transaction-info">
                    <div class="transaction-name">${tx.name}</div>
                    <div class="transaction-date">${tx.category} • ${App.formatDate(tx.date)}</div>
                </div>
                <div class="transaction-amount ${tx.type}">
                    ${tx.type === 'income' ? '+' : '-'}${tx.amount.toLocaleString('ar-EG')}
                </div>
                <div class="transaction-actions">
                    <button class="btn-icon" onclick="FinanceModule.remove('${tx.id}')" style="width:28px;height:28px;font-size:12px;">🗑️</button>
                </div>
            </div>
        `).join('');
    }

    function showTransactionModal(type) {
        const isIncome = type === 'income';
        const categories = isIncome
            ? ['راتب', 'عمل حر', 'استثمار', 'مكافأة', 'أخرى']
            : ['طعام', 'مواصلات', 'تعليم', 'ترفيه', 'صحة', 'ملابس', 'فواتير', 'هدايا', 'أخرى'];

        const todayStr = new Date().toISOString().split('T')[0];

        const html = `
            <div class="form-group">
                <label class="form-label">${isIncome ? 'مصدر الدخل' : 'اسم المصروف'}</label>
                <input class="form-input" id="txName" placeholder="${isIncome ? 'مثال: راتب شهري' : 'مثال: غداء'}">
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">المبلغ</label>
                    <input class="form-input" type="number" id="txAmount" placeholder="0" min="0">
                </div>
                <div class="form-group">
                    <label class="form-label">الفئة</label>
                    <select class="form-select" id="txCategory">
                        ${categories.map(c => `<option value="${c}">${categoryIcons[c] || '📦'} ${c}</option>`).join('')}
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">التاريخ</label>
                <input class="form-input" type="date" id="txDate" value="${todayStr}">
            </div>
        `;

        App.showModal(isIncome ? 'إضافة دخل' : 'إضافة مصروف', html, (overlay) => {
            const name = overlay.querySelector('#txName').value.trim();
            const amount = parseFloat(overlay.querySelector('#txAmount').value);
            if (!name || !amount || amount <= 0) return;

            const transactions = App.loadData('finance', []);
            transactions.push({
                id: App.generateId(),
                name,
                amount,
                type,
                category: overlay.querySelector('#txCategory').value,
                date: overlay.querySelector('#txDate').value,
                createdAt: new Date().toISOString()
            });

            App.saveData('finance', transactions);
            App.navigateTo('finance');
        });
    }

    function remove(id) {
        let transactions = App.loadData('finance', []);
        transactions = transactions.filter(t => t.id !== id);
        App.saveData('finance', transactions);
        App.navigateTo('finance');
    }

    // --- Wishlist Functions ---
    function showWishlistModal() {
        const html = `
            <div class="form-group">
                <label class="form-label">نفسك تشتري أو تحوش لإيه؟</label>
                <input class="form-input" id="wlName" placeholder="مثال: لابتوب جديد، عجلة..">
            </div>
            <div class="form-group">
                <label class="form-label">المبلغ المستهدف (تمنه كام؟)</label>
                <input class="form-input" type="number" id="wlTarget" placeholder="0" min="0">
            </div>
            <div class="form-group">
                <label class="form-label">معاك كام حالياً؟ (اختياري)</label>
                <input class="form-input" type="number" id="wlSaved" placeholder="0" min="0" value="0">
            </div>
        `;

        App.showModal('هدف تحويش جديد', html, (overlay) => {
            const name = overlay.querySelector('#wlName').value.trim();
            const target = parseFloat(overlay.querySelector('#wlTarget').value);
            const saved = parseFloat(overlay.querySelector('#wlSaved').value) || 0;

            if (!name || !target || target <= 0) return;

            const wishlist = App.loadData('wishlist', []);
            wishlist.push({
                id: App.generateId(),
                name,
                target,
                saved,
                createdAt: new Date().toISOString()
            });

            App.saveData('wishlist', wishlist);
            App.navigateTo('finance');
        });
    }

    function addWishlistFunds(id) {
        const wishlist = App.loadData('wishlist', []);
        const item = wishlist.find(w => w.id === id);
        if (!item) return;

        const amountStr = prompt(`تود إيداع كام لـ "${item.name}"؟\nالمتبقي لغلق الهدف: ${item.target - item.saved}`);
        if (!amountStr) return;

        const amount = parseFloat(amountStr);
        if (isNaN(amount) || amount <= 0) return;

        item.saved += amount;
        
        // Optional: Can prompt user if they want to deduct this amount from balance?
        // Let's keep it simple as just progress updating for now.

        App.saveData('wishlist', wishlist);
        App.navigateTo('finance');
    }

    function deleteWishlist(id) {
        if (!confirm('متأكد إنك عاوز تمسح الهدف ده؟')) return;
        let wishlist = App.loadData('wishlist', []);
        wishlist = wishlist.filter(w => w.id !== id);
        App.saveData('wishlist', wishlist);
        App.navigateTo('finance');
    }

    return { render, remove, showWishlistModal, addWishlistFunds, deleteWishlist };
})();
