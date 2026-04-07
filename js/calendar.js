/* ========================================
   CALENDAR.JS — Calendar & Events
   ======================================== */

const CalendarModule = (() => {
    let currentDate = new Date();
    let selectedDate = new Date().toISOString().split('T')[0];

    const eventColors = ['#8B5CF6', '#06B6D4', '#EC4899', '#10B981', '#F59E0B', '#3B82F6'];
    const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const dayLabels = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

    function render(container) {
        const events = App.loadData('calendar', []);
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const daysInPrevMonth = new Date(year, month, 0).getDate();

        const todayStr = new Date().toISOString().split('T')[0];

        // Build calendar days
        let calendarDays = '';

        // Previous month days
        for (let i = firstDay - 1; i >= 0; i--) {
            const day = daysInPrevMonth - i;
            calendarDays += `<div class="calendar-day other-month">${day}</div>`;
        }

        // Current month days
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            const dayEvents = events.filter(e => e.date === dateStr);
            const hasEvents = dayEvents.length > 0;

            calendarDays += `
                <div class="calendar-day ${isToday ? 'today' : ''} ${hasEvents ? 'has-events' : ''} ${isSelected ? 'selected' : ''}"
                     onclick="CalendarModule.selectDate('${dateStr}')"
                     style="${isSelected ? 'background:rgba(139,92,246,0.2);border-color:var(--purple);' : ''}">
                    ${day}
                </div>
            `;
        }

        // Next month days
        const totalCells = firstDay + daysInMonth;
        const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
        for (let i = 1; i <= remaining; i++) {
            calendarDays += `<div class="calendar-day other-month">${i}</div>`;
        }

        // Events for selected date
        const selectedEvents = events.filter(e => e.date === selectedDate);

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">التقويم 📅</h1>
                <p class="page-subtitle">نظم مواعيدك وأحداثك</p>
            </div>

            <div class="grid-2">
                <div class="card">
                    <div class="calendar-header">
                        <div class="calendar-nav">
                            <button class="btn-icon" onclick="CalendarModule.prevMonth()">→</button>
                        </div>
                        <div class="calendar-month">${monthNames[month]} ${year}</div>
                        <div class="calendar-nav">
                            <button class="btn-icon" onclick="CalendarModule.nextMonth()">←</button>
                        </div>
                    </div>

                    <div class="calendar-grid">
                        ${dayLabels.map(d => `<div class="calendar-day-label">${d}</div>`).join('')}
                        ${calendarDays}
                    </div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">📌 أحداث ${formatSelectedDate(selectedDate)}</h3>
                        <button class="btn btn-sm btn-primary" onclick="CalendarModule.addEvent()">+ حدث</button>
                    </div>

                    <div id="eventsList">
                        ${selectedEvents.length === 0 ? `
                            <div class="empty-state">
                                <div class="empty-icon">📅</div>
                                <p class="empty-text">لا توجد أحداث في هذا اليوم</p>
                            </div>
                        ` : selectedEvents.map((event, i) => `
                            <div class="event-item" style="animation: slideUp 0.3s ease backwards ${i * 0.05}s">
                                <div class="event-dot" style="background: ${event.color || eventColors[0]}"></div>
                                <div class="event-info">
                                    <div class="event-title">${event.title}</div>
                                    <div class="event-time">${event.time || 'طوال اليوم'}</div>
                                </div>
                                <div class="event-actions">
                                    <button class="btn-icon" onclick="CalendarModule.removeEvent('${event.id}')" style="width:28px;height:28px;font-size:12px;">🗑️</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    function formatSelectedDate(dateStr) {
        const d = new Date(dateStr);
        return d.toLocaleDateString('ar-EG', { weekday: 'long', month: 'long', day: 'numeric' });
    }

    function selectDate(dateStr) {
        selectedDate = dateStr;
        App.navigateTo('calendar');
    }

    function prevMonth() {
        currentDate.setMonth(currentDate.getMonth() - 1);
        App.navigateTo('calendar');
    }

    function nextMonth() {
        currentDate.setMonth(currentDate.getMonth() + 1);
        App.navigateTo('calendar');
    }

    function addEvent() {
        const html = `
            <div class="form-group">
                <label class="form-label">عنوان الحدث</label>
                <input class="form-input" id="eventTitle" placeholder="مثال: اجتماع عمل">
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">الوقت (اختياري)</label>
                    <input class="form-input" type="time" id="eventTime">
                </div>
                <div class="form-group">
                    <label class="form-label">التاريخ</label>
                    <input class="form-input" type="date" id="eventDate" value="${selectedDate}">
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">اللون</label>
                <div class="color-picker" id="eventColorPicker">
                    ${eventColors.map((c, i) => `<div class="color-dot ${i === 0 ? 'active' : ''}" style="background:${c}" data-color="${c}" onclick="document.querySelectorAll('#eventColorPicker .color-dot').forEach(d=>d.classList.remove('active'));this.classList.add('active')"></div>`).join('')}
                </div>
            </div>
        `;

        App.showModal('حدث جديد', html, (overlay) => {
            const title = overlay.querySelector('#eventTitle').value.trim();
            if (!title) return;

            const activeColor = overlay.querySelector('#eventColorPicker .active');

            const events = App.loadData('calendar', []);
            events.push({
                id: App.generateId(),
                title,
                time: overlay.querySelector('#eventTime').value || '',
                date: overlay.querySelector('#eventDate').value || selectedDate,
                color: activeColor ? activeColor.dataset.color : eventColors[0],
                createdAt: new Date().toISOString()
            });

            App.saveData('calendar', events);
            selectedDate = overlay.querySelector('#eventDate').value || selectedDate;
            App.navigateTo('calendar');
        });
    }

    function removeEvent(id) {
        let events = App.loadData('calendar', []);
        events = events.filter(e => e.id !== id);
        App.saveData('calendar', events);
        App.navigateTo('calendar');
    }

    return { render, selectDate, prevMonth, nextMonth, addEvent, removeEvent };
})();
