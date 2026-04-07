/* ========================================
   APP.JS — SPA Router, Sidebar, Core Logic
   ======================================== */

const App = (() => {
    // Motivational quotes
    const quotes = [
        'ابدأ يومك بهمة عالية ✨',
        'كل خطوة صغيرة تقربك من هدفك 🎯',
        'النجاح عادة وليس حدث عابر 🔥',
        'لا تؤجل عمل اليوم إلى الغد ⚡',
        'ثق بالعملية واستمر 💪',
        'الإنجاز يبدأ بخطوة واحدة 🚀',
        'كن أفضل نسخة من نفسك 🌟',
        'التركيز هو مفتاح النجاح 🗝️',
        'اجعل كل يوم يحسب 📈',
        'العمل الجاد يصنع المعجزات ✨',
    ];

    let currentPage = 'dashboard';

    function init() {
        setupDate();
        setupSidebar();
        setupMobileMenu();
        setupQuote();
        navigateTo('dashboard');
    }

    function setupDate() {
        const dateEl = document.getElementById('currentDate');
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.textContent = now.toLocaleDateString('ar-EG', options);
    }

    function setupSidebar() {
        const toggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('sidebar');

        toggle.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
            localStorage.setItem('sidebar_collapsed', sidebar.classList.contains('collapsed'));
        });

        // Restore state
        if (localStorage.getItem('sidebar_collapsed') === 'true') {
            sidebar.classList.add('collapsed');
        }

        // Nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                navigateTo(page);

                // Close mobile sidebar
                sidebar.classList.remove('mobile-open');
                document.getElementById('sidebarOverlay').classList.remove('active');
            });
        });
    }

    function setupMobileMenu() {
        // Create mobile menu button
        const btn = document.createElement('button');
        btn.className = 'mobile-menu-btn';
        btn.innerHTML = '☰';
        btn.id = 'mobileMenuBtn';
        document.body.appendChild(btn);

        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');

        btn.addEventListener('click', () => {
            sidebar.classList.toggle('mobile-open');
            overlay.classList.toggle('active');
        });

        overlay.addEventListener('click', () => {
            sidebar.classList.remove('mobile-open');
            overlay.classList.remove('active');
        });
    }

    function setupQuote() {
        const quoteText = document.getElementById('quoteText');
        const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
        quoteText.textContent = randomQuote;
    }

    function navigateTo(page) {
        currentPage = page;

        // Update nav active state
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.page === page);
        });

        // Render page
        const container = document.getElementById('page-container');
        container.innerHTML = '';
        container.style.animation = 'none';
        container.offsetHeight; // trigger reflow
        container.style.animation = 'fadeIn 0.4s ease';

        switch (page) {
            case 'dashboard': DashboardModule.render(container); break;
            case 'tasks': TasksModule.render(container); break;
            case 'habits': HabitsModule.render(container); break;
            case 'goals': GoalsModule.render(container); break;
            case 'finance': FinanceModule.render(container); break;
            case 'notes': NotesModule.render(container); break;
            case 'pomodoro': PomodoroModule.render(container); break;
            case 'calendar': CalendarModule.render(container); break;
            case 'recorder': RecorderModule.render(container); break;
            case 'gallery': GalleryModule.render(container); break;
            case 'sync': SyncModule.render(container); break;
            case 'health': HealthModule.render(container); break;
            case 'analytics': AnalyticsModule.render(container); break;
            case 'ai': AIModule.render(container); break;
        }
    }

    // Utility: load/save data
    function loadData(key, defaultVal = []) {
        try {
            const data = localStorage.getItem('dashboard_' + key);
            return data ? JSON.parse(data) : defaultVal;
        } catch (e) {
            return defaultVal;
        }
    }

    function saveData(key, data) {
        localStorage.setItem('dashboard_' + key, JSON.stringify(data));
    }

    // Utility: generate ID
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    }

    // Utility: format date
    function formatDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return d.toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' });
    }

    // Utility: create modal
    function showModal(title, contentHtml, onSave) {
        const existing = document.querySelector('.modal-overlay');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.innerHTML = `
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">${title}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">${contentHtml}</div>
                <div class="modal-actions">
                    <button class="btn btn-secondary modal-cancel">إلغاء</button>
                    <button class="btn btn-primary modal-save">حفظ</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        requestAnimationFrame(() => overlay.classList.add('active'));

        const close = () => {
            overlay.classList.remove('active');
            setTimeout(() => overlay.remove(), 300);
        };

        overlay.querySelector('.modal-close').addEventListener('click', close);
        overlay.querySelector('.modal-cancel').addEventListener('click', close);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

        overlay.querySelector('.modal-save').addEventListener('click', () => {
            if (onSave) onSave(overlay);
            close();
        });

        return overlay;
    }

    function getCurrentPage() { return currentPage; }

    return { init, loadData, saveData, generateId, formatDate, showModal, navigateTo, getCurrentPage };
})();

document.addEventListener('DOMContentLoaded', App.init);
