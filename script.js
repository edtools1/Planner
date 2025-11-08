document.addEventListener('DOMContentLoaded', () => {

    // --- 1. STATE MANAGEMENT ---
    let assignments = [];
    let todos = []; // NEW: For To-Do list
    let subjectColors = {};
    let currentView = 'checklist';
    let calendarDate = new Date();
    let editingAssignmentId = null;

    // --- 2. DOM SELECTORS ---
    const viewControls = document.querySelector('.view-controls');
    const views = document.querySelectorAll('.view');
    const fab = document.getElementById('add-assignment-fab');
    const modalOverlay = document.getElementById('modal-overlay');
    const modalContent = document.querySelector('.modal-content');
    const modalTitle = document.getElementById('modal-title');
    const cancelModalBtn = document.getElementById('cancel-modal-btn');
    const assignmentForm = document.getElementById('assignment-form');
    const saveAssignmentBtn = document.getElementById('save-assignment-btn');
    const deleteAssignmentBtn = document.getElementById('delete-assignment-btn');
    
    // Form Fields
    const assignmentIdInput = document.getElementById('assignment-id');
    const assignmentNameInput = document.getElementById('assignment-name');
    const assignmentSubjectInput = document.getElementById('assignment-subject');
    const subjectColorInput = document.getElementById('subject-color');
    const assignmentDueDateInput = document.getElementById('assignment-due-date');
    const subjectDatalist = document.getElementById('subject-list');

    // Checklist View
    const checklistContainer = document.getElementById('assignment-list-container');
    const sortSelect = document.getElementById('sort-select');

    // Calendar View
    const prevMonthBtn = document.getElementById('prev-month-btn');
    const nextMonthBtn = document.getElementById('next-month-btn');
    const monthYearEl = document.getElementById('month-year');
    const calendarGridDays = document.getElementById('calendar-grid-days');
    // REMOVED: calendarAssignmentsHeader, calendarAssignmentsList
    
    // Two-Week View
    const twoWeekGrid = document.getElementById('two-week-grid');
    
    // To-Do View (NEW)
    const todoView = document.getElementById('todo-view');
    const todoForm = document.getElementById('todo-form');
    const todoInput = document.getElementById('todo-input');
    const todoList = document.getElementById('todo-list');

    // --- 3. HELPER FUNCTIONS ---

    /**
     * Generates a random pastel color
     */
    function getRandomPastelColor() {
        return "hsl(" + (Math.random() * 360) + ", 100%, 75%)";
    }
    
    /**
     * Gets a contrasting text color (black or white) for a background
     * @param {string} hexColor - Background color in hex
     */
    function getContrastTextColor(hexColor) {
        if (!hexColor) return '#000000';
        const r = parseInt(hexColor.substr(1, 2), 16);
        const g = parseInt(hexColor.substr(3, 2), 16);
        const b = parseInt(hexColor.substr(5, 2), 16);
        const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
        return (yiq >= 128) ? '#000000' : '#ffffff';
    }
    
    /**
     * Formats a date string (YYYY-MM-DD) to a readable format
     * @param {string} dateString - Date string in YYYY-MM-DD
     */
    function formatReadableDate(dateString) {
        const date = new Date(dateString + 'T00:00:00'); // Fix timezone issue
        return date.toLocaleDateString(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    }
    
    /**
     * Formats a date object to YYYY-MM-DD
     * @param {Date} date - Date object
     */
    function toYYYYMMDD(date) {
        return date.toISOString().split('T')[0];
    }
    
    /**
     * Checks if two date objects are the same day
     */
    function isSameDay(date1, date2) {
        return date1.getFullYear() === date2.getFullYear() &&
               date1.getMonth() === date2.getMonth() &&
               date1.getDate() === date2.getDate();
    }

    // --- 4. DATA PERSISTENCE (LocalStorage) ---

    function saveData() {
        localStorage.setItem('assignments', JSON.stringify(assignments));
        localStorage.setItem('subjectColors', JSON.stringify(subjectColors));
        localStorage.setItem('todos', JSON.stringify(todos)); // NEW
    }

    function loadData() {
        assignments = JSON.parse(localStorage.getItem('assignments')) || [];
        subjectColors = JSON.parse(localStorage.getItem('subjectColors')) || {};
        todos = JSON.parse(localStorage.getItem('todos')) || []; // NEW
        updateSubjectDatalist();
    }

    // --- 5. MODAL & FORM HANDLING ---

    function openModal(mode = 'add', id = null) {
        editingAssignmentId = id;
        assignmentForm.reset();
        assignmentIdInput.value = '';
        
        if (mode === 'edit' && id) {
            const assignment = assignments.find(a => a.id == id); // Use == for ID comparison (number vs string)
            if (assignment) {
                modalTitle.textContent = 'Edit Assignment';
                deleteAssignmentBtn.style.display = 'block';
                
                assignmentIdInput.value = assignment.id;
                assignmentNameInput.value = assignment.name;
                assignmentSubjectInput.value = assignment.subject;
                subjectColorInput.value = subjectColors[assignment.subject] || '#3498db';
                assignmentDueDateInput.value = assignment.dueDate;
            }
        } else {
            modalTitle.textContent = 'Add Assignment';
            deleteAssignmentBtn.style.display = 'none';
            assignmentDueDateInput.value = toYYYYMMDD(new Date());
            subjectColorInput.value = getRandomPastelColor();
        }
        
        modalOverlay.classList.add('active');
    }

    function closeModal() {
        modalOverlay.classList.remove('active');
        editingAssignmentId = null;
    }

    function handleFormSubmit(e) {
        e.preventDefault();
        
        const id = editingAssignmentId || Date.now();
        const name = assignmentNameInput.value.trim();
        const subject = assignmentSubjectInput.value.trim();
        const color = subjectColorInput.value;
        const dueDate = assignmentDueDateInput.value;

        if (!name || !subject || !dueDate) {
            // Simple validation
            alert('Please fill out all fields.');
            return;
        }

        // Update subject color
        subjectColors[subject] = color;
        
        if (editingAssignmentId) {
            // Edit existing
            assignments = assignments.map(a => 
                a.id == id ? { ...a, name, subject, dueDate } : a // Use == for ID
            );
        } else {
            // Add new
            const newAssignment = {
                id,
                name,
                subject,
                dueDate,
                completed: false
            };
            assignments.push(newAssignment);
        }
        
        editingAssignmentId = null;
        saveData();
        updateSubjectDatalist();
        renderApp();
        closeModal();
    }
    
    function handleDelete() {
        if (editingAssignmentId && confirm('Are you sure you want to delete this assignment?')) {
            assignments = assignments.filter(a => a.id != editingAssignmentId); // Use != for ID
            saveData();
            renderApp();
            closeModal();
        }
    }

    function updateSubjectDatalist() {
        subjectDatalist.innerHTML = '';
        Object.keys(subjectColors).forEach(subject => {
            const option = document.createElement('option');
            option.value = subject;
            subjectDatalist.appendChild(option);
        });
    }

    function handleSubjectChange() {
        const subject = assignmentSubjectInput.value.trim();
        if (subjectColors[subject]) {
            subjectColorInput.value = subjectColors[subject];
        } else {
            subjectColorInput.value = getRandomPastelColor();
        }
    }

    // --- 6. VIEW RENDERING ---

    /**
     * Main render function, calls the correct view renderer
     */
    function renderApp() {
        // Update active button
        document.querySelectorAll('.view-controls button').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === currentView);
        });
        
        // Show active view
        views.forEach(view => {
            view.classList.toggle('active', view.id === `${currentView}-view`);
        });
        
        // Show/hide FAB
        // Hide FAB on To-Do view because it has its own form
        fab.style.display = (currentView === 'todo') ? 'none' : 'block';

        // Call specific render function
        switch (currentView) {
            case 'checklist':
                renderChecklist();
                break;
            case 'calendar':
                renderCalendar();
                break;
            case 'two-week':
                renderTwoWeekView();
                break;
            case 'todo': // NEW
                renderTodoList();
                break;
        }
    }
    
    function createEmptyState(message) {
        return `
            <div class="empty-state">
                <p>${message}</p>
                ${message.includes('assignment') ? `<p>Click the <strong>+</strong> button to add one!</p>` : ''}
            </div>
        `;
    }

    // --- 6a. Checklist View ---

    function renderChecklist() {
        const sortBy = sortSelect.value;
        
        if (assignments.length === 0) {
            checklistContainer.innerHTML = createEmptyState('You have no assignments.');
            return;
        }
        
        // Sort assignments
        let sortedAssignments = [...assignments].sort((a, b) => 
            new Date(a.dueDate) - new Date(b.dueDate)
        );
        
        if (sortBy === 'subject') {
            // Group by subject
            const groupedBySubject = sortedAssignments.reduce((acc, a) => {
                (acc[a.subject] = acc[a.subject] || []).push(a);
                return acc;
            }, {});
            
            // Sort subjects alphabetically
            const sortedSubjects = Object.keys(groupedBySubject).sort();
            
            checklistContainer.innerHTML = sortedSubjects.map(subject => `
                <div class="subject-group">
                    <h3 style="color: ${subjectColors[subject] || '#333'}">${subject}</h3>
                    <ul id="assignment-list">
                        ${groupedBySubject[subject].map(createAssignmentItemHTML).join('')}
                    </ul>
                </div>
            `).join('');

        } else {
            // Default: Sort by due date
            checklistContainer.innerHTML = `
                <ul id="assignment-list">
                    ${sortedAssignments.map(createAssignmentItemHTML).join('')}
                </ul>
            `;
        }
    }

    function createAssignmentItemHTML(assignment) {
        const color = subjectColors[assignment.subject] || '#3498db';
        const textColor = getContrastTextColor(color);
        
        return `
            <li class="assignment-item ${assignment.completed ? 'completed' : ''}" 
                style="border-left-color: ${color}" 
                data-id="${assignment.id}">
                
                <div class="checkbox-container" data-action="toggle">
                    <div class="checkbox"></div>
                </div>
                
                <div class="assignment-details" data-action="edit">
                    <div class="name">${assignment.name}</div>
                    <div class="subject" style="background-color: ${color}; color: ${textColor};">
                        ${assignment.subject}
                    </div>
                    <div class="due-date">
                        Due: ${formatReadableDate(assignment.dueDate)}
                    </div>
                </div>
            </li>
        `;
    }

    function handleChecklistClick(e) {
        const item = e.target.closest('.assignment-item');
        if (!item) return;
        
        const id = item.dataset.id;
        const action = e.target.closest('[data-action]')?.dataset.action;
        
        if (action === 'toggle') {
            toggleComplete(id);
        } else if (action === 'edit') {
            openModal('edit', id);
        }
    }
    
    function toggleComplete(id) {
        assignments = assignments.map(a => 
            a.id == id ? { ...a, completed: !a.completed } : a
        );
        
        // Prune old completed assignments
        pruneCompletedAssignments(); 

        saveData();
        renderApp(); // Re-render current view
    }
    
    function pruneCompletedAssignments() {
        const completed = assignments.filter(a => a.completed);
        completed.sort((a, b) => b.id - a.id); // Newest first
        if (completed.length > 4) {
            const idsToRemove = completed.slice(4).map(a => a.id);
            assignments = assignments.filter(a => !idsToRemove.includes(a.id));
        }
    }

    // --- 6b. Monthly Calendar View ---
    
    function renderCalendar() {
        calendarDate.setDate(1); // Start from the 1st
        const month = calendarDate.getMonth();
        const year = calendarDate.getFullYear();
        
        monthYearEl.textContent = calendarDate.toLocaleDateString(undefined, { 
            month: 'long', year: 'numeric' 
        });
        
        const firstDayIndex = calendarDate.getDay(); // 0 = Sunday, 1 = Monday...
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const prevMonthDays = new Date(year, month, 0).getDate();
        
        calendarGridDays.innerHTML = '';
        
        // 1. Previous month's days
        for (let i = firstDayIndex; i > 0; i--) {
            const day = prevMonthDays - i + 1;
            const date = new Date(year, month - 1, day);
            calendarGridDays.innerHTML += createCalendarDayHTML(day, date, true);
        }
        
        // 2. Current month's days
        const today = new Date();
        for (let i = 1; i <= daysInMonth; i++) {
            const date = new Date(year, month, i);
            const isToday = isSameDay(date, today);
            calendarGridDays.innerHTML += createCalendarDayHTML(i, date, false, isToday);
        }

        // 3. Next month's days
        const remainingCells = 42 - (firstDayIndex + daysInMonth); // 6 rows * 7 cols
        for (let i = 1; i <= remainingCells; i++) {
            const date = new Date(year, month + 1, i);
            calendarGridDays.innerHTML += createCalendarDayHTML(i, date, true);
        }
        
        // REMOVED: Old assignment list logic
    }

    function createCalendarDayHTML(dayNumber, date, isOtherMonth = false, isToday = false) {
        const dateStr = toYYYYMMDD(date);
        const assignmentsForDay = assignments
            .filter(a => a.dueDate === dateStr)
            .sort((a,b) => a.completed - b.completed);
        
        // NEW: Create chips instead of dots
        const chipsHTML = assignmentsForDay.map(a => {
            const color = subjectColors[a.subject] || '#3498db';
            const textColor = getContrastTextColor(color);
            return `
                <div class="assignment-chip ${a.completed ? 'completed' : ''}"
                     style="background-color: ${color}; color: ${textColor};"
                     data-id="${a.id}"
                     title="${a.name}">
                    ${a.name}
                </div>
            `;
        }).join('');
        
        return `
            <div class="calendar-day ${isOtherMonth ? 'other-month' : ''} ${isToday ? 'today' : ''}"
                 data-date="${dateStr}">
                <div class="day-number">${dayNumber}</div>
                <div class="assignments">
                    ${chipsHTML}
                </div>
            </div>
        `;
    }
    
    // REMOVED: handleCalendarDayClick

    // --- 6c. Two-Week View ---
    
    function renderTwoWeekView() {
        twoWeekGrid.innerHTML = '';
        let currentDate = new Date();
        
        // Adjust start date to be the most recent Sunday
        const dayOfWeek = currentDate.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
        currentDate.setDate(currentDate.getDate() - dayOfWeek);
        
        for (let i = 0; i < 14; i++) {
            const date = new Date(currentDate);
            date.setDate(currentDate.getDate() + i);
            
            const dateStr = toYYYYMMDD(date);
            const assignmentsForDay = assignments
                .filter(a => a.dueDate === dateStr)
                .sort((a,b) => a.completed - b.completed);
            
            const dayName = date.toLocaleDateString(undefined, { weekday: 'short' });
            const dayNum = date.getDate();
            
            const chipsHTML = assignmentsForDay.map(a => {
                const color = subjectColors[a.subject] || '#3498db';
                const textColor = getContrastTextColor(color);
                return `
                    <div class="assignment-chip ${a.completed ? 'completed' : ''}"
                         style="background-color: ${color}; color: ${textColor};"
                         data-id="${a.id}"
                         title="${a.name}">
                        ${a.name}
                    </div>
                `;
            }).join('');
            
            twoWeekGrid.innerHTML += `
                <div class="two-week-day">
                    <h4>${dayNum} <span>${dayName}</span></h4>
                    <div class="two-week-assignments">
                        ${chipsHTML || ''}
                    </div>
                </div>
            `;
        }
    }
    
    /**
     * NEW: Renamed and reused for both calendar and two-week grids
     */
    function handleGridChipClick(e) {
        const chip = e.target.closest('.assignment-chip');
        if (chip) {
            openModal('edit', chip.dataset.id);
        }
    }
    
    // --- 6d. To-Do View (NEW) ---
    
    function renderTodoList() {
        if (todos.length === 0) {
            todoList.innerHTML = createEmptyState('You have no to-do items.');
            return;
        }
        
        // Show incomplete first
        const sortedTodos = [...todos].sort((a, b) => a.completed - b.completed);
        todoList.innerHTML = sortedTodos.map(createTodoItemHTML).join('');
    }
    
    function createTodoItemHTML(todo) {
        return `
            <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                <div class="checkbox-container" data-action="toggle-todo">
                    <div class="checkbox"></div>
                </div>
                <span class="text">${todo.text}</span>
                <button class="delete-todo-btn" data-action="delete-todo" aria-label="Delete to-do">&times;</button>
            </li>
        `;
    }
    
    function handleTodoSubmit(e) {
        e.preventDefault();
        const text = todoInput.value.trim();
        if (text) {
            todos.push({
                id: Date.now(),
                text,
                completed: false
            });
            todoInput.value = '';
            saveData();
            renderTodoList();
        }
    }
    
    function handleTodoListClick(e) {
        const item = e.target.closest('.todo-item');
        if (!item) return;
        
        const id = item.dataset.id;
        const action = e.target.dataset.action;
        
        if (action === 'toggle-todo' || e.target.classList.contains('text')) {
            todos = todos.map(t => 
                t.id == id ? { ...t, completed: !t.completed } : t
            );
        } else if (action === 'delete-todo') {
            todos = todos.filter(t => t.id != id);
        }
        
        saveData();
        renderTodoList();
    }


    // --- 7. EVENT LISTENERS ---

    // View Switching
    viewControls.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON') {
            currentView = e.target.dataset.view;
            renderApp();
        }
    });

    // Modal
    fab.addEventListener('click', () => openModal('add'));
    cancelModalBtn.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) {
            closeModal();
        }
    });

    // Form
    assignmentForm.addEventListener('submit', handleFormSubmit);
    deleteAssignmentBtn.addEventListener('click', handleDelete);
    assignmentSubjectInput.addEventListener('change', handleSubjectChange);
    assignmentSubjectInput.addEventListener('input', handleSubjectChange);

    // Checklist
    sortSelect.addEventListener('change', renderChecklist);
    checklistContainer.addEventListener('click', handleChecklistClick);
    
    // Calendar
    prevMonthBtn.addEventListener('click', () => {
        calendarDate.setMonth(calendarDate.getMonth() - 1);
        renderCalendar();
    });
    nextMonthBtn.addEventListener('click', () => {
        calendarDate.setMonth(calendarDate.getMonth() + 1);
        renderCalendar();
    });
    calendarGridDays.addEventListener('click', handleGridChipClick); // UPDATED
    
    // Two-Week
    twoWeekGrid.addEventListener('click', handleGridChipClick); // UPDATED
    
    // To-Do (NEW)
    todoForm.addEventListener('submit', handleTodoSubmit);
    todoList.addEventListener('click', handleTodoListClick);

    // --- 8. INITIALIZATION ---
    loadData();
    renderApp();
});