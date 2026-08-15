/**
 * KALA - Kalender & Jurnal Minimalis
 * Frontend Logic (Vanilla JS)
 */

// ==========================================================================
// STATE MANAGEMENT
// ==========================================================================
const state = {
  currentDate: new Date(), // Date object representing currently viewed month/year
  selectedDateStr: null,   // YYYY-MM-DD string of selected date (defaults to today)
  activeTab: 'home',       // 'home' | 'calendar' | 'notes' | 'journal' | 'settings'
  theme: 'dark',           // 'dark' | 'light'
  
  // Data cache for the currently viewed month (fetched from server)
  monthData: {
    month: '',             // YYYY-MM
    marks: {},             // { "YYYY-MM-DD": "success" | "fail" }
    notes: {},             // { "YYYY-MM-DD": "text content" }
    journals: {}           // { "YYYY-MM-DD": "markdown content" }
  },
  
  // Journal Search Results
  searchResults: null      // null or array of { date: "YYYY-MM-DD", content: "..." }
};

// Formatting helpers
const formatDateKey = (date) => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const formatMonthKey = (date) => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}`;
};

const INDONESIAN_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const INDONESIAN_DAYS = [
  'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'
];

const formatIndonesianDate = (dateStr) => {
  const [yyyy, mm, dd] = dateStr.split('-');
  const date = new Date(yyyy, parseInt(mm) - 1, dd);
  const dayName = INDONESIAN_DAYS[date.getDay()];
  const monthName = INDONESIAN_MONTHS[date.getMonth()];
  return `${dayName}, ${parseInt(dd)} ${monthName} ${yyyy}`;
};

const getTodayDateStr = () => formatDateKey(new Date());

// Initialize selectedDateStr to today
state.selectedDateStr = getTodayDateStr();

// ==========================================================================
// DOM ELEMENTS
// ==========================================================================
const DOM = {
  // Navigation Links
  navLinks: document.querySelectorAll('.desktop-nav .nav-link, .mobile-nav .mobile-nav-link'),
  tabPanes: document.querySelectorAll('.tab-pane'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  settingsThemeCheckbox: document.getElementById('settings-theme-checkbox'),
  
  // Toast
  toast: document.getElementById('toast'),
  
  // Dashboard Elements
  dashboardDate: document.getElementById('dashboard-date'),
  todayMarkDisplay: document.getElementById('today-mark-display'),
  todayBtnSuccess: document.getElementById('today-btn-success'),
  todayBtnFail: document.getElementById('today-btn-fail'),
  todayNotePreview: document.getElementById('today-note-preview'),
  todayJournalPreview: document.getElementById('today-journal-preview'),
  todayJournalBtn: document.getElementById('today-journal-btn'),
  
  // Stats Elements
  statsMonthLabel: document.getElementById('stats-month-label'),
  statsProgressBar: document.getElementById('stats-progress-bar'),
  statsPercentage: document.getElementById('stats-percentage'),
  statsSuccessCount: document.getElementById('stats-success-count'),
  statsFailCount: document.getElementById('stats-fail-count'),
  statsUnmarkedCount: document.getElementById('stats-unmarked-count'),
  statsMotivationalQuote: document.getElementById('stats-motivational-quote'),
  
  // Calendar Elements
  calendarMonthYear: document.getElementById('calendar-month-year'),
  prevMonthBtn: document.getElementById('prev-month-btn'),
  nextMonthBtn: document.getElementById('next-month-btn'),
  calendarDays: document.getElementById('calendar-days'),
  todayBtn: document.getElementById('today-btn'),
  
  // Notes Tab Elements
  notesSearchInput: document.getElementById('notes-search-input'),
  notesList: document.getElementById('notes-list'),
  
  // Journal Tab Elements
  journalSearchInput: document.getElementById('journal-search-input'),
  journalSearchClear: document.getElementById('journal-search-clear'),
  journalSidebarList: document.getElementById('journal-sidebar-list'),
  workspaceDateLabel: document.getElementById('workspace-date-label'),
  workspaceDayLabel: document.getElementById('workspace-day-label'),
  journalEditModeBtn: document.getElementById('journal-edit-mode-btn'),
  journalViewModeBtn: document.getElementById('journal-view-mode-btn'),
  journalViewPane: document.getElementById('journal-view-pane'),
  journalRenderedContent: document.getElementById('journal-rendered-content'),
  journalEditPane: document.getElementById('journal-edit-pane'),
  journalTextarea: document.getElementById('journal-textarea'),
  journalSaveStatus: document.getElementById('journal-save-status'),
  journalCancelBtn: document.getElementById('journal-cancel-btn'),
  journalSaveBtn: document.getElementById('journal-save-btn'),
  toolbarBtns: document.querySelectorAll('.toolbar-btn'),
  
  // Settings Tab Elements
  settingsExportBtn: document.getElementById('settings-export-btn'),
  settingsResetBtn: document.getElementById('settings-reset-btn'),
  
  // Day Details Modal
  dayModal: document.getElementById('day-modal'),
  modalDateTitle: document.getElementById('modal-date-title'),
  modalDateSub: document.getElementById('modal-date-sub'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  modalMarkBtns: document.querySelectorAll('.mark-opt-btn'),
  modalNoteInput: document.getElementById('modal-note-input'),
  modalJournalPreview: document.getElementById('modal-journal-preview'),
  modalEditJournalBtn: document.getElementById('modal-edit-journal-btn'),
  modalSaveBtn: document.getElementById('modal-save-btn')
};

// ==========================================================================
// TOAST & FEEDBACK UTILS
// ==========================================================================
const showToast = (message, isError = false) => {
  DOM.toast.textContent = message;
  DOM.toast.style.backgroundColor = isError ? 'var(--color-primary-red)' : 'var(--color-primary-blue)';
  DOM.toast.style.boxShadow = isError ? '0 10px 20px rgba(244, 63, 94, 0.3)' : '0 10px 20px rgba(59, 130, 246, 0.3)';
  DOM.toast.classList.add('active');
  setTimeout(() => {
    DOM.toast.classList.remove('active');
  }, 2500);
};

// ==========================================================================
// API CLIENT METHODS
// ==========================================================================
const API = {
  // Fetch calendar marks, notes, and journals for a month
  async fetchCalendarData(monthStr) {
    try {
      const response = await fetch(`/api/calendar?month=${monthStr}`);
      if (!response.ok) throw new Error('API request failed');
      return await response.json();
    } catch (err) {
      console.error('Error fetching calendar data:', err);
      showToast('Gagal memuat data dari server', true);
      return null;
    }
  },

  // Save mark (success / fail / null)
  async saveMark(dateStr, status) {
    try {
      const response = await fetch('/api/marks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: dateStr, status })
      });
      if (!response.ok) throw new Error('Failed to save mark');
      return await response.json();
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan status coretan', true);
      return null;
    }
  },

  // Save short note
  async saveNote(dateStr, content) {
    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: dateStr, content })
      });
      if (!response.ok) throw new Error('Failed to save note');
      return await response.json();
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan catatan', true);
      return null;
    }
  },

  // Save journal harian
  async saveJournal(dateStr, content) {
    try {
      const response = await fetch('/api/journals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: dateStr, content })
      });
      if (!response.ok) throw new Error('Failed to save journal');
      return await response.json();
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan jurnal', true);
      return null;
    }
  },

  // Search journals by keyword
  async searchJournals(query) {
    try {
      const response = await fetch(`/api/journals/search?q=${encodeURIComponent(query)}`);
      if (!response.ok) throw new Error('Search failed');
      return await response.json();
    } catch (err) {
      console.error(err);
      showToast('Gagal melakukan pencarian jurnal', true);
      return [];
    }
  }
};

// ==========================================================================
// MARKDOWN PARSER (SIMPLE FRONTEND PARSER)
// ==========================================================================
const parseMarkdown = (text) => {
  if (!text || text.trim() === '') return '<p class="empty-text">Jurnal hari ini masih kosong.</p>';
  
  // Prevent HTML injection (sanitize basic characters)
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Headings
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Bold (**text** or __text__)
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');

  // Italic (*text* or _text_)
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/_(.*?)_/g, '<em>$1</em>');

  // Bullet Lists (lines starting with - or *)
  // Split by line to group list elements properly
  const lines = html.split('\n');
  let inList = false;
  let resultLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('- ') || line.startsWith('* ')) {
      const content = line.substring(2);
      if (!inList) {
        resultLines.push('<ul>');
        inList = true;
      }
      resultLines.push(`<li>${content}</li>`);
    } else {
      if (inList) {
        resultLines.push('</ul>');
        inList = false;
      }
      resultLines.push(line);
    }
  }
  if (inList) {
    resultLines.push('</ul>');
  }

  // Wrap normal text in paragraphs, skip already wrapped tags (like lists and headings)
  return resultLines
    .map(line => {
      const trimmed = line.trim();
      if (trimmed === '') return '';
      if (trimmed.startsWith('<h') || trimmed.startsWith('</h') || 
          trimmed.startsWith('<ul') || trimmed.startsWith('</ul') || 
          trimmed.startsWith('<li') || trimmed.startsWith('</li')) {
        return line;
      }
      return `<p>${line}</p>`;
    })
    .join('\n')
    .replace(/<p><\/p>/g, ''); // Clear empty p tags
};

// ==========================================================================
// CORE LOGIC & RENDERING
// ==========================================================================

// 1. Fetch data & reload UI elements
const loadDataAndRefresh = async () => {
  const monthKey = formatMonthKey(state.currentDate);
  const data = await API.fetchCalendarData(monthKey);
  if (data) {
    state.monthData = data;
    renderCalendar();
    renderDashboard();
    renderNotesTab();
    renderJournalSidebar();
  }
};

// 2. Render Calendar Grid
const renderCalendar = () => {
  const year = state.currentDate.getFullYear();
  const month = state.currentDate.getMonth();
  
  // Set month & year title
  DOM.calendarMonthYear.textContent = `${INDONESIAN_MONTHS[month]} ${year}`;
  
  // Clear previous cells
  DOM.calendarDays.innerHTML = '';
  
  // First day of the month (0 = Sunday, 1 = Monday, etc.)
  const firstDayIndex = new Date(year, month, 1).getDay();
  // Adjust index so week starts on Monday:
  // Mon = 0, Tue = 1, Wed = 2, Thu = 3, Fri = 4, Sat = 5, Sun = 6
  const startOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
  
  // Total days in the current month
  const totalDays = new Date(year, month + 1, 0).getDate();
  // Total days in the previous month
  const totalPrevDays = new Date(year, month, 0).getDate();
  
  const todayStr = getTodayDateStr();

  // Draw previous month days (disabled/faded padding)
  for (let i = startOffset - 1; i >= 0; i--) {
    const prevDay = totalPrevDays - i;
    const prevMonthDate = new Date(year, month - 1, prevDay);
    const dateStr = formatDateKey(prevMonthDate);
    createDayCell(prevDay, dateStr, true);
  }

  // Draw current month days
  for (let day = 1; day <= totalDays; day++) {
    const date = new Date(year, month, day);
    const dateStr = formatDateKey(date);
    const isToday = (dateStr === todayStr);
    createDayCell(day, dateStr, false, isToday);
  }

  // Draw next month days (disabled/faded padding) to complete the grid (usually 42 cells total)
  const totalCells = startOffset + totalDays;
  const nextMonthPadding = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let day = 1; day <= nextMonthPadding; day++) {
    const nextMonthDate = new Date(year, month + 1, day);
    const dateStr = formatDateKey(nextMonthDate);
    createDayCell(day, dateStr, true);
  }
};

// Helper function to create day cell element
const createDayCell = (dayNum, dateStr, isOtherMonth, isToday = false) => {
  const cell = document.createElement('div');
  cell.classList.add('day-cell');
  if (isOtherMonth) cell.classList.add('other-month');
  if (isToday) cell.classList.add('today');
  if (state.selectedDateStr === dateStr) cell.classList.add('selected');

  // Load status marks
  const mark = state.monthData.marks[dateStr];
  if (mark === 'success') {
    cell.classList.add('has-mark-success');
  } else if (mark === 'fail') {
    cell.classList.add('has-mark-fail');
  }

  // Cell HTML structure
  cell.innerHTML = `<span class="day-number">${dayNum}</span>`;

  // Draw dot indicators for notes & journals
  const hasNote = !!state.monthData.notes[dateStr];
  const hasJournal = !!state.monthData.journals[dateStr];
  
  if (hasNote || hasJournal) {
    const dotsContainer = document.createElement('div');
    dotsContainer.classList.add('day-indicators');
    
    if (hasNote) {
      const noteDot = document.createElement('span');
      noteDot.classList.add('indicator-dot', 'note-dot');
      dotsContainer.appendChild(noteDot);
    }
    if (hasJournal) {
      const journalDot = document.createElement('span');
      journalDot.classList.add('indicator-dot', 'journal-dot');
      dotsContainer.appendChild(journalDot);
    }
    cell.appendChild(dotsContainer);
  }

  cell.addEventListener('click', () => {
    selectDate(dateStr);
    openDayModal(dateStr);
  });

  DOM.calendarDays.appendChild(cell);
};

// Select date in state
const selectDate = (dateStr) => {
  state.selectedDateStr = dateStr;
  
  // If date belongs to another month, update current viewed month in state
  const [y, m] = dateStr.split('-');
  const dateObj = new Date(y, parseInt(m) - 1, 1);
  if (dateObj.getMonth() !== state.currentDate.getMonth() || dateObj.getFullYear() !== state.currentDate.getFullYear()) {
    state.currentDate = dateObj;
    loadDataAndRefresh();
  } else {
    // Just refresh the selection visually on the calendar cells
    document.querySelectorAll('.day-cell').forEach(c => {
      c.classList.remove('selected');
    });
    // Find cell with clicked date to mark it active
    // We can just rerender or do it dynamically. Rerendering calendar keeps things aligned:
    renderCalendar();
  }
  
  // Refresh specific tab contents related to selectedDate
  renderDashboard();
  renderJournalWorkspace();
};

// 3. Render Dashboard Tab
const renderDashboard = () => {
  const todayStr = getTodayDateStr();
  const isSelectedToday = (state.selectedDateStr === todayStr);
  
  // Date title
  DOM.dashboardDate.textContent = formatIndonesianDate(state.selectedDateStr);
  
  // Render status badge
  const mark = state.monthData.marks[state.selectedDateStr];
  DOM.todayMarkDisplay.className = 'mark-badge'; // Reset classes
  
  if (mark === 'success') {
    DOM.todayMarkDisplay.textContent = 'Aktivitas Berhasil (Biru)';
    DOM.todayMarkDisplay.classList.add('success');
    DOM.todayBtnSuccess.classList.add('btn-primary');
    DOM.todayBtnSuccess.classList.remove('action-btn');
    DOM.todayBtnFail.classList.add('action-btn');
    DOM.todayBtnFail.classList.remove('btn-primary');
  } else if (mark === 'fail') {
    DOM.todayMarkDisplay.textContent = 'Aktivitas Gagal (Merah)';
    DOM.todayMarkDisplay.classList.add('fail');
    DOM.todayBtnFail.classList.add('btn-danger');
    DOM.todayBtnFail.classList.remove('action-btn');
    DOM.todayBtnSuccess.classList.add('action-btn');
    DOM.todayBtnSuccess.classList.remove('btn-primary');
  } else {
    DOM.todayMarkDisplay.textContent = 'Belum dicoret';
    DOM.todayMarkDisplay.classList.add('empty');
    DOM.todayBtnSuccess.className = 'action-btn success-btn';
    DOM.todayBtnFail.className = 'action-btn fail-btn';
  }

  // Previews
  const note = state.monthData.notes[state.selectedDateStr];
  if (note) {
    DOM.todayNotePreview.textContent = note;
    DOM.todayNotePreview.className = 'note-preview';
  } else {
    DOM.todayNotePreview.textContent = 'Tidak ada catatan untuk tanggal ini. Klik untuk menambahkan.';
    DOM.todayNotePreview.className = 'note-previewempty';
  }

  const journal = state.monthData.journals[state.selectedDateStr];
  if (journal) {
    // Strip markdown tags to show snippet preview
    const cleanSnippet = journal
      .replace(/[#*_\-`]/g, '')
      .substring(0, 120);
    DOM.todayJournalPreview.textContent = cleanSnippet + (journal.length > 120 ? '...' : '');
    DOM.todayJournalPreview.className = 'journal-preview';
  } else {
    DOM.todayJournalPreview.textContent = 'Belum ada tulisan jurnal hari ini. Rekam hari Anda dengan mengklik di sini.';
    DOM.todayJournalPreview.className = 'journal-previewempty';
  }

  // Render Stats Card
  renderStats();
};

// Render Stats Card
const renderStats = () => {
  const currentMonth = state.currentDate.getMonth();
  const currentYear = state.currentDate.getFullYear();
  
  DOM.statsMonthLabel.textContent = `${INDONESIAN_MONTHS[currentMonth]} ${currentYear}`;
  
  // Calculate marks count in cache
  let successCount = 0;
  let failCount = 0;
  
  // We only count dates of the active month
  const activeMonthStr = formatMonthKey(state.currentDate);
  
  Object.keys(state.monthData.marks).forEach(dateStr => {
    if (dateStr.startsWith(activeMonthStr)) {
      const status = state.monthData.marks[dateStr];
      if (status === 'success') successCount++;
      if (status === 'fail') failCount++;
    }
  });

  const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
  const unmarkedCount = Math.max(0, totalDays - (successCount + failCount));

  DOM.statsSuccessCount.textContent = `${successCount} Hari`;
  DOM.statsFailCount.textContent = `${failCount} Hari`;
  DOM.statsUnmarkedCount.textContent = `${unmarkedCount} Hari`;

  const totalMarked = successCount + failCount;
  const successPercentage = totalMarked > 0 ? Math.round((successCount / totalMarked) * 100) : 0;
  DOM.statsPercentage.textContent = `${successPercentage}%`;

  // Update SVG progress ring
  // Circumference = 2 * PI * r = 2 * 3.14159 * 50 = 314
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  DOM.statsProgressBar.style.strokeDasharray = `${circumference} ${circumference}`;
  const offset = circumference - (successPercentage / 100) * circumference;
  DOM.statsProgressBar.style.strokeDashoffset = offset;

  // Motivational Quote based on rate
  let quote = '';
  if (totalMarked === 0) {
    quote = 'Belum ada catatan aktivitas bulan ini. Tekan tanggal mana pun di Kalender untuk memulai coretan!';
  } else if (successPercentage >= 80) {
    quote = 'Luar biasa! Konsistensi Anda sangat baik. Pertahankan terus pencapaian ini!';
  } else if (successPercentage >= 50) {
    quote = 'Kerja bagus. Mayoritas rencana Anda berjalan sukses. Mari tingkatkan lagi!';
  } else {
    quote = 'Setiap hari adalah awal baru. Jangan berkecil hati, mari buat lebih banyak tanda biru besok!';
  }
  DOM.statsMotivationalQuote.textContent = quote;
};

// 4. Render Notes Tab
const renderNotesTab = () => {
  DOM.notesList.innerHTML = '';
  const searchVal = DOM.notesSearchInput.value.toLowerCase().trim();
  
  // Extract all notes from state.monthData.notes
  const notesArray = [];
  Object.keys(state.monthData.notes).forEach(dateStr => {
    notesArray.push({
      date: dateStr,
      content: state.monthData.notes[dateStr]
    });
  });

  // Sort notes chronologically (newest first)
  notesArray.sort((a, b) => b.date.localeCompare(a.date));

  // Filter notes based on search query
  const filteredNotes = notesArray.filter(note => 
    note.content.toLowerCase().includes(searchVal) || 
    formatIndonesianDate(note.date).toLowerCase().includes(searchVal)
  );

  if (filteredNotes.length === 0) {
    DOM.notesList.innerHTML = `
      <div class="card w-full" style="grid-column: 1 / -1; text-align: center; color: var(--text-muted); font-style: italic;">
        Tidak ada catatan yang ditemukan.
      </div>
    `;
    return;
  }

  filteredNotes.forEach(note => {
    const card = document.createElement('div');
    card.classList.add('note-card');
    
    card.innerHTML = `
      <div class="note-card-header">
        <span class="note-card-date">${formatIndonesianDate(note.date)}</span>
        <button class="icon-btn edit-note-btn" title="Edit Catatan" data-date="${note.date}">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
        </button>
      </div>
      <div class="note-card-body">${note.content}</div>
    `;

    card.querySelector('.edit-note-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      selectDate(note.date);
      openDayModal(note.date);
    });

    card.addEventListener('click', () => {
      selectDate(note.date);
      openDayModal(note.date);
    });

    DOM.notesList.appendChild(card);
  });
};

// 5. Render Journal Tab Sidebar List
const renderJournalSidebar = () => {
  // If we have search results active, render those instead of the monthly items
  if (state.searchResults !== null) {
    renderJournalListItems(state.searchResults, 'Hasil Pencarian');
    return;
  }

  // Otherwise, render items of the current month
  const journalsArray = [];
  const activeMonthStr = formatMonthKey(state.currentDate);

  Object.keys(state.monthData.journals).forEach(dateStr => {
    if (dateStr.startsWith(activeMonthStr)) {
      journalsArray.push({
        date: dateStr,
        content: state.monthData.journals[dateStr]
      });
    }
  });

  // Sort newest first
  journalsArray.sort((a, b) => b.date.localeCompare(a.date));
  renderJournalListItems(journalsArray);
};

// Helper to fill sidebar items
const renderJournalListItems = (items, customHeader = null) => {
  DOM.journalSidebarList.innerHTML = '';
  
  if (customHeader) {
    const listHeader = document.createElement('div');
    listHeader.classList.add('journal-list-item');
    listHeader.style.pointerEvents = 'none';
    listHeader.style.backgroundColor = 'var(--bg-active)';
    listHeader.innerHTML = `<strong style="font-size: 0.85rem; color: var(--color-primary-blue);">${customHeader} (${items.length})</strong>`;
    DOM.journalSidebarList.appendChild(listHeader);
  }

  if (items.length === 0) {
    const emptyRow = document.createElement('div');
    emptyRow.className = 'journal-list-item empty-row';
    emptyRow.style.color = 'var(--text-muted)';
    emptyRow.style.fontStyle = 'italic';
    emptyRow.style.textAlign = 'center';
    emptyRow.textContent = 'Tidak ada jurnal harian.';
    DOM.journalSidebarList.appendChild(emptyRow);
    return;
  }

  items.forEach(item => {
    const row = document.createElement('div');
    row.className = `journal-list-item ${state.selectedDateStr === item.date ? 'active' : ''}`;
    
    // Create text snippet
    const snippet = item.content
      .replace(/[#*_\-`]/g, '')
      .substring(0, 50);

    row.innerHTML = `
      <span class="journal-item-date">${formatIndonesianDate(item.date)}</span>
      <span class="journal-item-snippet">${snippet + (item.content.length > 50 ? '...' : '')}</span>
    `;

    row.addEventListener('click', () => {
      // Set selection and load into Workspace
      selectDate(item.date);
      
      // Update active rows highlights
      document.querySelectorAll('.journal-list-item').forEach(r => r.classList.remove('active'));
      row.classList.add('active');
    });

    DOM.journalSidebarList.appendChild(row);
  });
};

// Render the active journal item inside workspace
const renderJournalWorkspace = () => {
  const [yyyy, mm, dd] = state.selectedDateStr.split('-');
  const dateObj = new Date(yyyy, parseInt(mm) - 1, dd);
  
  DOM.workspaceDateLabel.textContent = `${parseInt(dd)} ${INDONESIAN_MONTHS[dateObj.getMonth()]} ${yyyy}`;
  DOM.workspaceDayLabel.textContent = INDONESIAN_DAYS[dateObj.getDay()];

  const journalText = state.monthData.journals[state.selectedDateStr] || '';
  
  // Set View pane
  if (journalText) {
    DOM.journalRenderedContent.innerHTML = parseMarkdown(journalText);
    DOM.journalRenderedContent.className = 'markdown-preview';
  } else {
    DOM.journalRenderedContent.innerHTML = 'Pilih tanggal di sebelah kiri atau klik tombol "Edit Jurnal" untuk mulai menulis catatan diary hari ini.';
    DOM.journalRenderedContent.className = 'markdown-preview empty-journal';
  }

  // Set Edit text
  DOM.journalTextarea.value = journalText;
  DOM.journalSaveStatus.textContent = '';
};

// Switch journal mode (View / Edit)
const setJournalEditMode = (isEdit) => {
  if (isEdit) {
    DOM.journalViewPane.style.display = 'none';
    DOM.journalEditPane.style.display = 'flex';
    DOM.journalEditModeBtn.style.display = 'none';
    DOM.journalViewModeBtn.style.display = 'block';
    DOM.journalTextarea.focus();
  } else {
    DOM.journalViewPane.style.display = 'block';
    DOM.journalEditPane.style.display = 'none';
    DOM.journalEditModeBtn.style.display = 'block';
    DOM.journalViewModeBtn.style.display = 'none';
    renderJournalWorkspace();
  }
};

// Markdown Helper Toolbar insert action
const insertMarkdownAtCursor = (tag) => {
  const textarea = DOM.journalTextarea;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  
  let inserted = '';
  let cursorShift = 0;
  
  if (tag === 'bold') {
    inserted = `**${text.substring(start, end) || 'teks'}**`;
    cursorShift = text.substring(start, end) ? 0 : -2;
  } else if (tag === 'italic') {
    inserted = `*${text.substring(start, end) || 'teks'}*`;
    cursorShift = text.substring(start, end) ? 0 : -1;
  } else if (tag === 'heading') {
    inserted = `\n## ${text.substring(start, end) || 'Judul'}`;
  } else if (tag === 'list') {
    inserted = `\n- ${text.substring(start, end) || 'item'}`;
  }
  
  textarea.value = text.substring(0, start) + inserted + text.substring(end);
  textarea.focus();
  
  // Set cursor position back
  const newCursorPos = start + inserted.length + cursorShift;
  textarea.setSelectionRange(newCursorPos, newCursorPos);
};

// ==========================================================================
// MODAL CONTROLLER
// ==========================================================================
const openDayModal = (dateStr) => {
  DOM.modalDateTitle.textContent = formatIndonesianDate(dateStr);
  
  const isToday = (dateStr === getTodayDateStr());
  DOM.modalDateSub.textContent = isToday ? 'Hari Ini (Saat Ini)' : 'Catatan Sejarah';

  // Load Status Mark
  const mark = state.monthData.marks[dateStr] || 'clear';
  DOM.modalMarkBtns.forEach(btn => {
    if (btn.dataset.status === mark) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Load Short Note
  DOM.modalNoteInput.value = state.monthData.notes[dateStr] || '';

  // Load Journal preview inside modal
  const journalText = state.monthData.journals[dateStr] || '';
  if (journalText) {
    const cleanSnippet = journalText.replace(/[#*_\-`]/g, '').substring(0, 100);
    DOM.modalJournalPreview.textContent = cleanSnippet + (journalText.length > 100 ? '...' : '');
    DOM.modalJournalPreview.className = 'modal-journal-box';
  } else {
    DOM.modalJournalPreview.textContent = 'Belum ada tulisan jurnal untuk hari ini.';
    DOM.modalJournalPreview.className = 'modal-journal-box empty';
  }

  DOM.dayModal.classList.add('active');
};

const closeDayModal = () => {
  DOM.dayModal.classList.remove('active');
};

// Save changes from Modal
const saveModalData = async () => {
  const dateStr = state.selectedDateStr;
  
  // 1. Get status mark from active button
  const activeMarkBtn = document.querySelector('.mark-opt-btn.active');
  const markVal = activeMarkBtn ? activeMarkBtn.dataset.status : 'clear';
  const statusParam = (markVal === 'clear') ? null : markVal;

  // 2. Get short note text
  const noteVal = DOM.modalNoteInput.value;

  // Save to backend
  const p1 = API.saveMark(dateStr, statusParam);
  const p2 = API.saveNote(dateStr, noteVal);

  await Promise.all([p1, p2]);
  
  // Reload and refresh layout
  showToast('Perubahan berhasil disimpan!');
  closeDayModal();
  await loadDataAndRefresh();
};

// ==========================================================================
// TABS NAVIGATION CONTROLLER
// ==========================================================================
const switchTab = (tabName) => {
  state.activeTab = tabName;
  
  // Update Header & Mobile active states
  DOM.navLinks.forEach(link => {
    if (link.dataset.target === tabName) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Toggle visible pane
  DOM.tabPanes.forEach(pane => {
    if (pane.id === `tab-${tabName}`) {
      pane.classList.add('active');
    } else {
      pane.classList.remove('active');
    }
  });

  // Switch logic hook
  if (tabName === 'home') {
    renderDashboard();
  } else if (tabName === 'calendar') {
    renderCalendar();
  } else if (tabName === 'notes') {
    renderNotesTab();
  } else if (tabName === 'journal') {
    // Make sure sidebar & workspace load selected date content
    renderJournalSidebar();
    renderJournalWorkspace();
    // Default to view mode when switching tabs
    setJournalEditMode(false);
  }
};

// ==========================================================================
// THEME CONTROLLER
// ==========================================================================
const setTheme = (isDark) => {
  state.theme = isDark ? 'dark' : 'light';
  if (isDark) {
    document.body.className = 'dark-theme';
    DOM.settingsThemeCheckbox.checked = true;
  } else {
    document.body.className = 'light-theme';
    DOM.settingsThemeCheckbox.checked = false;
  }
  // Store theme preference
  localStorage.setItem('kala_theme', state.theme);
};

// Load theme from store
const initTheme = () => {
  const storedTheme = localStorage.getItem('kala_theme');
  if (storedTheme === 'light') {
    setTheme(false);
  } else {
    setTheme(true); // default dark
  }
};

// ==========================================================================
// BIND EVENT LISTENERS
// ==========================================================================
const setupEventListeners = () => {
  // Navigation Tabs Clicks
  DOM.navLinks.forEach(link => {
    link.addEventListener('click', () => {
      switchTab(link.dataset.target);
    });
  });

  // Theme Toggles
  DOM.themeToggleBtn.addEventListener('click', () => {
    setTheme(state.theme === 'light');
  });
  DOM.settingsThemeCheckbox.addEventListener('change', (e) => {
    setTheme(e.target.checked);
  });

  // Month navigation buttons
  DOM.prevMonthBtn.addEventListener('click', () => {
    state.currentDate.setMonth(state.currentDate.getMonth() - 1);
    loadDataAndRefresh();
  });

  DOM.nextMonthBtn.addEventListener('click', () => {
    state.currentDate.setMonth(state.currentDate.getMonth() + 1);
    loadDataAndRefresh();
  });

  DOM.todayBtn.addEventListener('click', () => {
    state.currentDate = new Date();
    selectDate(getTodayDateStr());
    loadDataAndRefresh();
  });

  // Quick Action Buttons on Dashboard (Home)
  DOM.todayBtnSuccess.addEventListener('click', async () => {
    await API.saveMark(state.selectedDateStr, 'success');
    showToast('Aktivitas berhasil ditandai!');
    await loadDataAndRefresh();
  });

  DOM.todayBtnFail.addEventListener('click', async () => {
    await API.saveMark(state.selectedDateStr, 'fail');
    showToast('Aktivitas ditandai sebagai gagal.');
    await loadDataAndRefresh();
  });

  // Edit/Trigger Note and Journal from previews on Dashboard
  DOM.todayNotePreview.addEventListener('click', () => {
    openDayModal(state.selectedDateStr);
  });
  DOM.todayJournalPreview.addEventListener('click', () => {
    switchTab('journal');
  });
  DOM.todayJournalBtn.addEventListener('click', () => {
    switchTab('journal');
    setJournalEditMode(true);
  });

  // Notes Tab search filter
  DOM.notesSearchInput.addEventListener('input', () => {
    renderNotesTab();
  });

  // Modal Actions
  DOM.modalCloseBtn.addEventListener('click', closeDayModal);
  
  // Close modal when clicking backdrop
  DOM.dayModal.addEventListener('click', (e) => {
    if (e.target === DOM.dayModal) {
      closeDayModal();
    }
  });

  // Modal Mark toggle buttons
  DOM.modalMarkBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      DOM.modalMarkBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Modal edit journal shortcut button
  DOM.modalEditJournalBtn.addEventListener('click', () => {
    closeDayModal();
    switchTab('journal');
    setJournalEditMode(true);
  });

  // Modal Submit button
  DOM.modalSaveBtn.addEventListener('click', saveModalData);

  // Journal Mode Toggle button actions
  DOM.journalEditModeBtn.addEventListener('click', () => {
    setJournalEditMode(true);
  });
  DOM.journalViewModeBtn.addEventListener('click', () => {
    setJournalEditMode(false);
  });
  DOM.journalCancelBtn.addEventListener('click', () => {
    setJournalEditMode(false);
  });

  // Markdown editor helpers
  DOM.toolbarBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      insertMarkdownAtCursor(btn.dataset.markdown);
    });
  });

  // Save Journal Action
  DOM.journalSaveBtn.addEventListener('click', async () => {
    const content = DOM.journalTextarea.value;
    DOM.journalSaveStatus.textContent = 'Menyimpan...';
    
    const result = await API.saveJournal(state.selectedDateStr, content);
    
    if (result) {
      DOM.journalSaveStatus.textContent = 'Semua perubahan disimpan ke database.';
      showToast('Jurnal berhasil disimpan!');
      
      // Reload month cache
      const monthKey = formatMonthKey(state.currentDate);
      const updatedData = await API.fetchCalendarData(monthKey);
      if (updatedData) {
        state.monthData = updatedData;
        renderJournalSidebar();
      }
      // Wait shortly then close edit pane
      setTimeout(() => {
        setJournalEditMode(false);
      }, 500);
    } else {
      DOM.journalSaveStatus.textContent = 'Gagal menyimpan!';
    }
  });

  // Search Journal logic
  let searchTimeout = null;
  DOM.journalSearchInput.addEventListener('input', (e) => {
    const q = e.target.value;
    
    if (searchTimeout) clearTimeout(searchTimeout);
    
    if (q.trim() === '') {
      state.searchResults = null;
      DOM.journalSearchClear.style.display = 'none';
      renderJournalSidebar();
      return;
    }
    
    DOM.journalSearchClear.style.display = 'block';
    
    // Debounce API call for 300ms
    searchTimeout = setTimeout(async () => {
      const results = await API.searchJournals(q);
      state.searchResults = results;
      renderJournalSidebar();
    }, 300);
  });

  DOM.journalSearchClear.addEventListener('click', () => {
    DOM.journalSearchInput.value = '';
    DOM.journalSearchClear.style.display = 'none';
    state.searchResults = null;
    renderJournalSidebar();
  });

  // Settings: Export JSON
  DOM.settingsExportBtn.addEventListener('click', async () => {
    try {
      // Generate request to get data or build simple fetch of db.
      // Wait, we can fetch all calendar data from database. But we don't have a direct full export API.
      // Let's call multiple months or build a quick API. Ah, let's write an API endpoint for full export!
      // Wait, we can check if server.js has full export. It doesn't have it yet. Let's make an export file.
      // Or we can just request all logs for the current year.
      // Let's implement full export dynamically. We can query all 3 tables on backend.
      // Let's check how we can fetch everything: we can add a new GET /api/export endpoint in server.js!
      // Let's write the export handler first.
      const response = await fetch('/api/export');
      if (!response.ok) throw new Error('Export failed');
      const data = await response.json();
      
      // Download as JSON file
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href",     dataStr);
      downloadAnchor.setAttribute("download", `kala_export_${new Date().toISOString().slice(0,10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      
      showToast('Data berhasil diekspor!');
    } catch (err) {
      console.error(err);
      showToast('Gagal mengekspor data', true);
    }
  });

  // Settings: Reset database
  DOM.settingsResetBtn.addEventListener('click', async () => {
    const confirmation = confirm('Apakah Anda yakin ingin menghapus SELURUH data (tanda silang, catatan, dan jurnal)? Tindakan ini bersifat permanen dan tidak dapat dibatalkan.');
    
    if (confirmation) {
      try {
        const response = await fetch('/api/reset', { method: 'POST' });
        if (!response.ok) throw new Error('Reset failed');
        
        showToast('Database berhasil di-reset!');
        
        // Reset state, clear cache, reload
        state.currentDate = new Date();
        state.selectedDateStr = getTodayDateStr();
        await loadDataAndRefresh();
        switchTab('home');
      } catch (err) {
        console.error(err);
        showToast('Gagal mereset database', true);
      }
    }
  });
};

// ==========================================================================
// INITIALIZATION
// ==========================================================================
const init = async () => {
  initTheme();
  setupEventListeners();
  await loadDataAndRefresh();
  switchTab('home'); // start at dashboard
};

// Run init when DOM is ready
document.addEventListener('DOMContentLoaded', init);
