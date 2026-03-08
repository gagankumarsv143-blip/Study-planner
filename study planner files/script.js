// Task Management System
class StudyPlanner {
    constructor() {
        this.form = document.getElementById('taskForm');
        this.tasksContainer = document.getElementById('tasksContainer');
        this.totalCountEl = document.getElementById('totalCount');
        this.completedCountEl = document.getElementById('completedCount');
        this.pendingCountEl = document.getElementById('pendingCount');
        
        if (!this.form || !this.tasksContainer) {
            console.error('Required DOM elements not found');
            return;
        }
        
        this.reminderIntervals = new Map();
        this.remindedTasks = new Set();
        this.currentFilter = 'all';
        this.searchQuery = '';
        this.sortOption = 'date-asc';
        this.tasks = this.loadTasksFromStorage();

        // Motivational quotes
        this.quotes = [
            "\"Success is not final, failure is not fatal: it is the courage to continue that counts.\" - Winston Churchill",
            "\"The only way to do great work is to love what you do.\" - Steve Jobs",
            "\"Believe you can and you're halfway there.\" - Theodore Roosevelt",
            "\"Don't watch the clock; do what it does. Keep going.\" - Sam Levenson",
            "\"The future belongs to those who believe in the beauty of their dreams.\" - Eleanor Roosevelt",
            "\"It is during our darkest moments that we must focus to see the light.\" - Aristotle",
            "\"The only impossible journey is the one you never begin.\" - Tony Robbins",
            "\"In the middle of difficulty lies opportunity.\" - Albert Einstein",
            "\"Your limitation—it's only your imagination.\" - Unknown",
            "\"Great things never come from comfort zones.\" - Unknown",
            "\"Dream it. Believe it. Build it.\" - Unknown",
            "\"Do something today that your future self will thank you for.\" - Sean Patrick Flanery"
        ];

        this.init();
    }

    loadTasksFromStorage() {
        try {
            const tasks = localStorage.getItem('studyPlannerTasks');
            return tasks ? JSON.parse(tasks) : [];
        } catch (error) {
            console.error('Error loading tasks from localStorage:', error);
            return [];
        }
    }

    saveTasksToStorage() {
        try {
            localStorage.setItem('studyPlannerTasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Error saving tasks to localStorage:', error);
        }
    }

    init() {
        this.attachEventListeners();
        this.renderTasks();
        this.updateCounters();
        this.scheduleAllReminders();
        this.startReminderChecker();
        this.requestNotificationPermission();
        this.displayRandomQuote();
        this.updateStatistics();
    }

    attachEventListeners() {
        this.form.addEventListener('submit', (e) => this.handleAddTask(e));
        
        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleFilter(e));
        });

        // Search input
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.handleSearch(e));
        }

        // Sort select
        const sortSelect = document.getElementById('sortSelect');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => this.handleSort(e));
        }

        // Quote button
        const newQuoteBtn = document.getElementById('newQuoteBtn');
        if (newQuoteBtn) {
            newQuoteBtn.addEventListener('click', () => this.displayRandomQuote());
        }
    }

    handleAddTask(e) {
        e.preventDefault();

        const subject = document.getElementById('subject').value.trim();
        const details = document.getElementById('details').value.trim();
        const deadline = document.getElementById('deadline').value;
        const time = document.getElementById('time').value;
        const priority = document.getElementById('priority').value;

        if (!subject || !details || !deadline || !time) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        const task = {
            id: Date.now(),
            subject,
            details,
            deadline,
            time,
            priority,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.push(task);
        this.saveTasksToStorage();
        this.renderTasks();
        this.updateCounters();
        this.updateStatistics();
        this.scheduleReminder(task);
        this.form.reset();
        this.showNotification('Task added successfully! 🎉', 'success');
    }

    deleteTask(id) {
        const index = this.tasks.findIndex(task => task.id === id);
        if (index !== -1) {
            this.tasks.splice(index, 1);
            this.saveTasksToStorage();
            this.renderTasks();
            this.updateCounters();
            this.clearReminder(id);
            this.showNotification('Task deleted!', 'info');
        } else {
            console.error('Task not found for deletion:', id);
        }
    }

    scheduleAllReminders() {
        // Clear existing intervals
        this.reminderIntervals.forEach(interval => clearInterval(interval));
        this.reminderIntervals.clear();

        // Schedule reminders for all tasks
        this.tasks.forEach(task => {
            if (!task.completed) {
                this.scheduleReminder(task);
            }
        });
    }

    scheduleReminder(task) {
        const checkInterval = setInterval(() => {
            this.checkReminder(task);
        }, 60000); // Check every minute

        this.reminderIntervals.set(task.id, checkInterval);
    }

    clearReminder(id) {
        if (this.reminderIntervals.has(id)) {
            clearInterval(this.reminderIntervals.get(id));
            this.reminderIntervals.delete(id);
        }
        this.remindedTasks.delete(id);
    }

    checkReminder(task) {
        if (task.completed || this.remindedTasks.has(task.id)) {
            return;
        }

        const taskDateTime = new Date(task.deadline + 'T' + task.time);
        const now = new Date();
        const timeDiff = taskDateTime - now;
        const minutesBefore = Math.floor(timeDiff / 60000);

        // Trigger reminder 30 minutes before
        if (minutesBefore === 30) {
            this.triggerReminder(task);
            this.remindedTasks.add(task.id);
        }
    }

    triggerReminder(task) {
        // Show visual notification
        this.showReminderNotification(task);
        
        // Play alarm sound
        this.playAlarmSound();
        
        // Browser notification if permitted
        if (Notification.permission === 'granted') {
            new Notification('Study Task Reminder! ⏰', {
                body: `Your task "${task.subject}" is due in 30 minutes!\n${task.details}`,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y="75" font-size="80" text-anchor="middle" fill="%2364b5ff">📚</text></svg>'
            });
        }
    }

    showReminderNotification(task) {
        const reminder = document.createElement('div');
        reminder.className = 'reminder-alert';
        reminder.innerHTML = `
            <div class="reminder-content">
                <h3>⏰ Task Reminder!</h3>
                <p class="reminder-subject">${this.escapeHtml(task.subject)}</p>
                <p class="reminder-details">${this.escapeHtml(task.details)}</p>
                <p class="reminder-time">Due in <strong>30 minutes</strong> at ${task.time}</p>
                <button class="reminder-close">✕</button>
            </div>
        `;
        
        reminder.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, rgba(255, 150, 100, 0.95), rgba(255, 180, 100, 0.95));
            border-left: 5px solid #ff9664;
            border-radius: 12px;
            padding: 20px;
            min-width: 320px;
            box-shadow: 0 15px 50px rgba(255, 150, 100, 0.4);
            z-index: 2000;
            color: #0f0f1e;
            animation: slideInReminder 0.4s ease-out;
            font-weight: 600;
        `;

        const closeBtn = reminder.querySelector('.reminder-close');
        closeBtn.style.cssText = `
            position: absolute;
            top: 10px;
            right: 10px;
            background: rgba(0, 0, 0, 0.2);
            border: none;
            color: #0f0f1e;
            font-size: 1.5rem;
            cursor: pointer;
            padding: 5px 10px;
            border-radius: 5px;
            transition: all 0.2s;
        `;

        closeBtn.addEventListener('mouseover', () => {
            closeBtn.style.background = 'rgba(0, 0, 0, 0.3)';
        });

        closeBtn.addEventListener('mouseout', () => {
            closeBtn.style.background = 'rgba(0, 0, 0, 0.2)';
        });

        closeBtn.addEventListener('click', () => {
            reminder.style.animation = 'slideOutReminder 0.3s ease-out forwards';
            setTimeout(() => reminder.remove(), 300);
        });

        document.body.appendChild(reminder);

        // Add animation styles
        if (!document.querySelector('style[data-reminder-styles]')) {
            const style = document.createElement('style');
            style.setAttribute('data-reminder-styles', 'true');
            style.textContent = `
                @keyframes slideInReminder {
                    from {
                        opacity: 0;
                        transform: translateX(400px) rotateZ(5deg);
                    }
                    to {
                        opacity: 1;
                        transform: translateX(0) rotateZ(0deg);
                    }
                }
                @keyframes slideOutReminder {
                    from {
                        opacity: 1;
                        transform: translateX(0) rotateZ(0deg);
                    }
                    to {
                        opacity: 0;
                        transform: translateX(400px) rotateZ(5deg);
                    }
                }
                .reminder-content {
                    position: relative;
                }
                .reminder-content h3 {
                    margin: 0 0 10px 0;
                    font-size: 1.2rem;
                }
                .reminder-subject {
                    margin: 8px 0;
                    font-size: 1.1rem;
                }
                .reminder-details {
                    margin: 8px 0;
                    font-size: 0.95rem;
                    opacity: 0.9;
                }
                .reminder-time {
                    margin: 12px 0 0 0;
                    font-size: 0.9rem;
                    padding-top: 12px;
                    border-top: 1px solid rgba(0, 0, 0, 0.2);
                }
            `;
            document.head.appendChild(style);
        }

        // Auto-remove after 8 seconds
        setTimeout(() => {
            if (reminder.parentNode) {
                reminder.style.animation = 'slideOutReminder 0.3s ease-out forwards';
                setTimeout(() => {
                    if (reminder.parentNode) reminder.remove();
                }, 300);
            }
        }, 8000);
    }

    playAlarmSound() {
        // Create a simple beeping alarm sound using Web Audio API
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const now = audioContext.currentTime;

        // Create three beeps
        for (let i = 0; i < 3; i++) {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();

            osc.connect(gain);
            gain.connect(audioContext.destination);

            osc.frequency.value = 800; // Frequency in Hz
            osc.type = 'sine';

            const startTime = now + i * 0.4;
            gain.gain.setValueAtTime(0.3, startTime);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.3);

            osc.start(startTime);
            osc.stop(startTime + 0.3);
        }
    }

    startReminderChecker() {
        // Check reminders every minute
        setInterval(() => {
            this.tasks.forEach(task => {
                if (!task.completed && !this.remindedTasks.has(task.id)) {
                    this.checkReminder(task);
                }
            });
        }, 60000);
    }

    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }

    displayRandomQuote() {
        const randomQuote = this.quotes[Math.floor(Math.random() * this.quotes.length)];
        const quoteElement = document.getElementById('dailyQuote');
        if (quoteElement) {
            quoteElement.style.animation = 'none';
            setTimeout(() => {
                quoteElement.textContent = randomQuote;
                quoteElement.style.animation = 'fadeIn 0.5s ease-in';
            }, 10);
        }
    }

    updateStatistics() {
        // Completion rate
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const completionPercent = total === 0 ? 0 : Math.round((completed / total) * 100);
        
        const progressFill = document.getElementById('progressFill');
        const completionPercentEl = document.getElementById('completionPercent');
        
        if (progressFill) {
            progressFill.style.width = completionPercent + '%';
        }
        if (completionPercentEl) {
            completionPercentEl.textContent = completionPercent + '%';
        }

        // Calculate average time to complete
        const totalMinutes = total > 0 ? 300 : 0; // Placeholder: assume 5 hours total study time
        const hoursNeeded = Math.ceil(totalMinutes / 60);
        const avgTimeEl = document.getElementById('avgTime');
        if (avgTimeEl) {
            avgTimeEl.textContent = hoursNeeded + 'h';
        }

        // Streak calculation (simple: consecutive days with tasks)
        const streakEl = document.getElementById('streak');
        if (streakEl) {
            const streak = this.calculateStreak();
            streakEl.textContent = streak + ' days';
        }
    }

    calculateStreak() {
        if (this.tasks.length === 0) return 0;
        
        const today = new Date();
        let streak = 0;
        let currentDate = new Date(today);
        
        // Simple streak: count how many tasks were added in recent days
        const tasksByDate = {};
        this.tasks.forEach(task => {
            const taskDate = new Date(task.deadline).toDateString();
            tasksByDate[taskDate] = true;
        });
        
        for (let i = 0; i < 30; i++) {
            const dateStr = new Date(currentDate.getTime() - i * 86400000).toDateString();
            if (tasksByDate[dateStr]) {
                streak++;
            } else if (streak > 0) {
                break;
            }
        }
        
        return streak;
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasksToStorage();
            this.renderTasks();
            this.updateCounters();
            
            // Clear or reschedule reminder
            if (task.completed) {
                this.clearReminder(id);
            } else {
                this.remindedTasks.delete(id);
                this.scheduleReminder(task);
            }
            
            this.showNotification(
                task.completed ? 'Task marked as complete! ✅' : 'Task marked as incomplete',
                'success'
            );
        } else {
            console.error('Task not found:', id);
        }
    }

    renderTasks() {
        let filteredTasks = this.filterTasks();
        
        if (filteredTasks.length === 0) {
            this.tasksContainer.innerHTML = `
                <div class="empty-state">
                    <p class="empty-text">📝 No tasks match your criteria. Add one to get started!</p>
                </div>
            `;
            this.updateFilterInfo(0, this.tasks.length);
            return;
        }

        this.tasksContainer.innerHTML = filteredTasks.map(task => this.createTaskCard(task)).join('');
        this.attachTaskEventListeners();
        this.updateFilterInfo(filteredTasks.length, this.tasks.length);
    }

    filterTasks() {
        let filtered = this.tasks;

        // Apply filter
        if (this.currentFilter === 'pending') {
            filtered = filtered.filter(t => !t.completed);
        } else if (this.currentFilter === 'completed') {
            filtered = filtered.filter(t => t.completed);
        } else if (this.currentFilter === 'high') {
            filtered = filtered.filter(t => t.priority === 'high');
        } else if (this.currentFilter === 'overdue') {
            filtered = filtered.filter(t => {
                const taskDateTime = new Date(t.deadline + 'T' + t.time);
                return taskDateTime < new Date() && !t.completed;
            });
        }

        // Apply search
        if (this.searchQuery) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(t => 
                t.subject.toLowerCase().includes(query) || 
                t.details.toLowerCase().includes(query)
            );
        }

        // Apply sort
        filtered = this.sortTasks(filtered);

        return filtered;
    }

    sortTasks(tasks) {
        const sorted = [...tasks];
        
        switch(this.sortOption) {
            case 'date-asc':
                return sorted.sort((a, b) => new Date(a.deadline + 'T' + a.time) - new Date(b.deadline + 'T' + b.time));
            case 'date-desc':
                return sorted.sort((a, b) => new Date(b.deadline + 'T' + b.time) - new Date(a.deadline + 'T' + a.time));
            case 'priority':
                const priorityOrder = { high: 0, medium: 1, low: 2 };
                return sorted.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
            case 'created':
                return sorted.reverse();
            default:
                return sorted;
        }
    }

    handleFilter(e) {
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        this.currentFilter = e.target.dataset.filter;
        this.renderTasks();
    }

    handleSearch(e) {
        this.searchQuery = e.target.value;
        this.renderTasks();
    }

    handleSort(e) {
        this.sortOption = e.target.value;
        this.renderTasks();
    }

    updateFilterInfo(shown, total) {
        const filterInfo = document.getElementById('filterInfo');
        if (filterInfo) {
            if (shown === total) {
                filterInfo.textContent = `Showing all ${total} tasks`;
            } else {
                filterInfo.textContent = `Showing ${shown} of ${total} tasks`;
            }
        }
    }

    createTaskCard(task) {
        const deadlineDate = new Date(task.deadline);
        const formattedDate = deadlineDate.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

        const isOverdue = new Date(task.deadline + 'T' + task.time) < new Date() && !task.completed;
        const overdueClass = isOverdue ? 'style="border-left: 4px solid #ff6464;"' : '';
        
        const priorityColors = {
            high: 'priority-high',
            medium: 'priority-medium',
            low: 'priority-low'
        };

        return `
            <div class="task-card ${task.completed ? 'completed' : ''} ${priorityColors[task.priority] || ''}" ${overdueClass} data-id="${task.id}">
                <div class="task-content">
                    <div class="task-header">
                        <div class="task-subject">${this.escapeHtml(task.subject)}</div>
                        <span class="priority-badge priority-${task.priority}">${this.getPriorityLabel(task.priority)}</span>
                    </div>
                    <div class="task-details">${this.escapeHtml(task.details)}</div>
                    <div class="task-meta">
                        <span>📅 ${formattedDate}</span>
                        <span>🕐 ${task.time}</span>
                        ${isOverdue ? '<span style="color: #ff6464;">⚠️ Overdue</span>' : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-complete" data-id="${task.id}" data-action="complete">
                        ${task.completed ? '↩️ Undo' : '✓ Complete'}
                    </button>
                    <button class="btn btn-delete" data-id="${task.id}" data-action="delete">
                        🗑️ Delete
                    </button>
                </div>
            </div>
        `;
    }

    getPriorityLabel(priority) {
        const labels = {
            high: '🔴 High',
            medium: '🟡 Medium',
            low: '🟢 Low'
        };
        return labels[priority] || 'Medium';
    }

    attachTaskEventListeners() {
        const buttons = this.tasksContainer.querySelectorAll('.btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const taskId = parseInt(btn.dataset.id);
                const action = btn.dataset.action;

                if (action === 'complete') {
                    this.toggleTask(taskId);
                } else if (action === 'delete') {
                    if (confirm('Are you sure you want to delete this task?')) {
                        this.deleteTask(taskId);
                    }
                }
            });
        });
    }

    updateCounters() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(task => task.completed).length;
        const pending = total - completed;

        this.animateCounter(this.totalCountEl, total);
        this.animateCounter(this.completedCountEl, completed);
        this.animateCounter(this.pendingCountEl, pending);
    }

    animateCounter(element, newValue) {
        const currentValue = parseInt(element.textContent);
        const difference = newValue - currentValue;

        if (difference === 0) return;

        const steps = 20;
        const increment = difference / steps;
        let current = currentValue;
        let step = 0;

        const animate = () => {
            step++;
            current += increment;

            if (step === steps) {
                element.textContent = newValue;
            } else {
                element.textContent = Math.round(current);
                requestAnimationFrame(animate);
            }
        };

        animate();
    }

    saveTasks() {
        // No longer saving locally - using API
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            bottom: 30px;
            right: 30px;
            background: ${type === 'success' ? 'rgba(100, 255, 200, 0.9)' : type === 'error' ? 'rgba(255, 100, 100, 0.9)' : 'rgba(100, 150, 255, 0.9)'};
            color: ${type === 'success' || type === 'error' ? '#0f0f1e' : '#e0e0e0'};
            padding: 15px 25px;
            border-radius: 8px;
            font-weight: 600;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
            animation: slideInNotif 0.3s ease-out;
            z-index: 1000;
            max-width: 300px;
        `;

        document.body.appendChild(notification);

        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideInNotif {
                from {
                    opacity: 0;
                    transform: translateX(100px);
                }
                to {
                    opacity: 1;
                    transform: translateX(0);
                }
            }
            @keyframes slideOutNotif {
                from {
                    opacity: 1;
                    transform: translateX(0);
                }
                to {
                    opacity: 0;
                    transform: translateX(100px);
                }
            }
        `;
        document.head.appendChild(style);

        setTimeout(() => {
            notification.style.animation = 'slideOutNotif 0.3s ease-out forwards';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
}

// Initialize the app when DOM is loaded
let appInstance;
document.addEventListener('DOMContentLoaded', () => {
    appInstance = new StudyPlanner();

    // Add keyboard shortcut hint
    document.addEventListener('keydown', (e) => {
        // Ctrl+Shift+A to focus on subject input
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'A') {
            document.getElementById('subject').focus();
        }
    });
});
