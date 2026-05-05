const { createApp, ref, computed, watch, onMounted, nextTick } = Vue;

/* ── Icons ── */
const IC = {
  kanban:   `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="1" y="1" width="4" height="14" rx="1"/><rect x="6" y="1" width="4" height="9" rx="1"/><rect x="11" y="1" width="4" height="11" rx="1"/></svg>`,
  list:     `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="2" y1="4" x2="14" y2="4"/><line x1="2" y1="8" x2="14" y2="8"/><line x1="2" y1="12" x2="10" y2="12"/></svg>`,
  calendar: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="1" y="3" width="14" height="12" rx="1.5"/><line x1="5" y1="1" x2="5" y2="5"/><line x1="11" y1="1" x2="11" y2="5"/><line x1="1" y1="7" x2="15" y2="7"/></svg>`,
  search:   `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="6.5" cy="6.5" r="5"/><line x1="10.5" y1="10.5" x2="15" y2="15"/></svg>`,
  plus:     `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="8" y1="2" x2="8" y2="14"/><line x1="2" y1="8" x2="14" y2="8"/></svg>`,
  edit:     `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11 2l3 3L5 14H2v-3L11 2z"/></svg>`,
  trash:    `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="2 4 14 4"/><path d="M5 4V2h6v2"/><path d="M6 7v5M10 7v5"/><path d="M3 4l1 10h8l1-10"/></svg>`,
  close:    `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><line x1="2" y1="2" x2="14" y2="14"/><line x1="14" y1="2" x2="2" y2="14"/></svg>`,
  left:     `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="10 2 4 8 10 14"/></svg>`,
  right:    `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 2 12 8 6 14"/></svg>`,
  clock:    `<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8" cy="8" r="7"/><polyline points="8 4 8 8 11 10"/></svg>`,
};

/* ── Constants ── */
const COLS = [
  { status: 'todo',     label: '未着手', color: '#64748B' },
  { status: 'progress', label: '進行中', color: '#2563EB' },
  { status: 'done',     label: '完了',   color: '#059669' },
];
const LIST_FIELDS = [
  { field: 'title',     label: 'タイトル'  },
  { field: 'status',    label: 'ステータス' },
  { field: 'priority',  label: '優先度'    },
  { field: 'tags',      label: 'タグ'      },
  { field: 'dueDate',   label: '期限'      },
  { field: 'createdAt', label: '作成日'    },
];
const STATUS_LABELS   = { todo: '未着手', progress: '進行中', done: '完了' };
const PRIORITY_LABELS = { high: '高', medium: '中', low: '低' };
const MONTH_NAMES   = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
const WEEKDAY_NAMES = ['日','月','火','水','木','金','土'];

const TAG_PALETTES = [
  ['#EEF2FF','#4338CA'], ['#FFF7ED','#C2410C'], ['#F0FDF4','#15803D'],
  ['#FDF4FF','#9333EA'], ['#FFF1F2','#BE123C'], ['#F0F9FF','#0369A1'],
  ['#FEFCE8','#A16207'], ['#F0FDFA','#0F766E'], ['#FFF5F5','#E53E3E'],
];

/* ── App ── */
createApp({
  setup() {
    const todayStr = new Date().toISOString().slice(0, 10);

    /* ── State ── */
    const tasks       = ref(JSON.parse(localStorage.getItem('tm_tasks') || '[]'));
    const currentView = ref('kanban');
    const searchQuery = ref('');
    const tagFilters  = ref([]);
    const holidays    = ref({});
    const holStatus   = ref('loading');

    const calYear  = ref(new Date().getFullYear());
    const calMonth = ref(new Date().getMonth());
    const selDate  = ref(null);

    const sortField = ref('createdAt');
    const sortDir   = ref('desc');

    /* Modal form fields */
    const modalOpen   = ref(false);
    const editingTask = ref(null);
    const fTitle      = ref('');
    const fDesc       = ref('');
    const fStatus     = ref('todo');
    const fPriority   = ref('medium');
    const fDue        = ref('');
    const fTags       = ref([]);
    const fTagInput   = ref('');
    const tagInputRef = ref(null);

    /* Drag & drop */
    const draggingId  = ref(null);
    const dragOverCol = ref(null);

    /* ── Utils ── */
    function uid() {
      return Date.now().toString(36) + Math.random().toString(36).slice(2);
    }
    function save() {
      localStorage.setItem('tm_tasks', JSON.stringify(tasks.value));
    }
    function toDateStr(d) {
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    }
    function fmtDate(d) {
      if (!d) return '';
      const [, m, day] = d.split('-');
      return `${parseInt(m)}/${parseInt(day)}`;
    }
    function fmtDateFull(d) {
      if (!d) return '';
      const [y, m, day] = d.split('-');
      return `${y}年${parseInt(m)}月${parseInt(day)}日`;
    }
    function dueCls(d) {
      if (!d) return '';
      const now = new Date(); now.setHours(0,0,0,0);
      const diff = (new Date(d) - now) / 86400000;
      if (diff < 0)  return 'overdue';
      if (diff <= 3) return 'soon';
      return '';
    }
    function tagStyle(t) {
      let h = 0;
      for (const c of t) h = (h * 31 + c.charCodeAt(0)) | 0;
      const [bg, fg] = TAG_PALETTES[Math.abs(h) % TAG_PALETTES.length];
      return `background:${bg};color:${fg}`;
    }

    /* ── Computed ── */
    const allTags = computed(() => {
      const set = new Set();
      tasks.value.forEach(t => t.tags.forEach(g => set.add(g)));
      return [...set].sort();
    });

    const filteredTasks = computed(() => {
      const q  = searchQuery.value.toLowerCase().trim();
      const ft = tagFilters.value;
      return tasks.value.filter(t => {
        if (q && !t.title.toLowerCase().includes(q) && !t.tags.some(g => g.toLowerCase().includes(q))) return false;
        if (ft.length > 0 && !t.tags.some(g => ft.includes(g))) return false;
        return true;
      });
    });

    const tasksByStatus = computed(() => ({
      todo:     filteredTasks.value.filter(t => t.status === 'todo'),
      progress: filteredTasks.value.filter(t => t.status === 'progress'),
      done:     filteredTasks.value.filter(t => t.status === 'done'),
    }));

    const sortedListTasks = computed(() => {
      return [...filteredTasks.value].sort((a, b) => {
        let av = a[sortField.value] ?? '';
        let bv = b[sortField.value] ?? '';
        if (Array.isArray(av)) av = av.join(',');
        if (Array.isArray(bv)) bv = bv.join(',');
        return sortDir.value === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
      });
    });

    const calMonthLabel = computed(() => MONTH_NAMES[calMonth.value]);

    const calendarDays = computed(() => {
      const year = calYear.value, month = calMonth.value;
      const first  = new Date(year, month, 1);
      const last   = new Date(year, month + 1, 0);
      const startWd = first.getDay();
      const cells  = [];

      for (let i = 0; i < startWd; i++) {
        const d = new Date(year, month, 1 - (startWd - i));
        cells.push({ dateStr: toDateStr(d), day: d.getDate(), other: true, wd: d.getDay(), dayTasks: [] });
      }
      for (let n = 1; n <= last.getDate(); n++) {
        const date    = new Date(year, month, n);
        const dateStr = toDateStr(date);
        cells.push({
          dateStr,
          day:      n,
          other:    false,
          wd:       date.getDay(),
          isToday:  dateStr === todayStr,
          holiday:  holidays.value[dateStr] || null,
          dayTasks: filteredTasks.value.filter(t => t.dueDate === dateStr),
        });
      }
      const tail = 7 - (cells.length % 7 || 7);
      for (let i = 1; i <= tail; i++) {
        const d = new Date(year, month + 1, i);
        cells.push({ dateStr: toDateStr(d), day: i, other: true, wd: d.getDay(), dayTasks: [] });
      }
      return cells;
    });

    const selDateTasks = computed(() =>
      selDate.value ? filteredTasks.value.filter(t => t.dueDate === selDate.value) : []
    );
    const selDateHoliday = computed(() =>
      selDate.value ? (holidays.value[selDate.value] || null) : null
    );

    /* ── Holidays ── */
    async function fetchHolidays() {
      try {
        const res = await fetch('https://holidays-jp.github.io/api/v1/date.json');
        if (!res.ok) throw new Error();
        holidays.value = await res.json();
        holStatus.value = 'ok';
      } catch {
        holStatus.value = 'error';
      }
    }

    /* ── Tag filter ── */
    function toggleTagFilter(tag) {
      const idx = tagFilters.value.indexOf(tag);
      if (idx >= 0) tagFilters.value.splice(idx, 1);
      else tagFilters.value.push(tag);
    }
    function isTagActive(tag) { return tagFilters.value.includes(tag); }

    /* ── Calendar nav ── */
    function calPrev() {
      if (calMonth.value === 0) { calMonth.value = 11; calYear.value--; }
      else calMonth.value--;
      selDate.value = null;
    }
    function calNext() {
      if (calMonth.value === 11) { calMonth.value = 0; calYear.value++; }
      else calMonth.value++;
      selDate.value = null;
    }
    function calGoToday() {
      const n = new Date();
      calYear.value  = n.getFullYear();
      calMonth.value = n.getMonth();
      selDate.value  = null;
    }
    function selectDate(day) {
      if (day.other) return;
      selDate.value = selDate.value === day.dateStr ? null : day.dateStr;
    }

    /* ── List sort ── */
    function toggleSort(field) {
      if (sortField.value === field) sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc';
      else { sortField.value = field; sortDir.value = 'asc'; }
    }
    function sortArrow(field) {
      if (sortField.value !== field) return '↕';
      return sortDir.value === 'asc' ? '↑' : '↓';
    }

    /* ── Modal ── */
    function openModal(opts = {}) {
      const t = opts.task || null;
      editingTask.value = t;
      fTitle.value    = t?.title       ?? '';
      fDesc.value     = t?.description ?? '';
      fStatus.value   = t?.status      ?? opts.status ?? 'todo';
      fPriority.value = t?.priority    ?? 'medium';
      fDue.value      = t?.dueDate     ?? opts.date   ?? '';
      fTags.value     = [...(t?.tags   ?? [])];
      fTagInput.value = '';
      modalOpen.value = true;
      nextTick(() => document.getElementById('fTitle')?.focus());
    }
    function closeModal() { modalOpen.value = false; }

    function saveTask() {
      if (!fTitle.value.trim()) {
        document.getElementById('fTitle')?.focus();
        return;
      }
      if (fTagInput.value.trim()) addTag();

      const task = {
        id:          editingTask.value?.id ?? uid(),
        title:       fTitle.value.trim(),
        description: fDesc.value.trim(),
        status:      fStatus.value,
        priority:    fPriority.value,
        dueDate:     fDue.value || null,
        tags:        [...fTags.value],
        createdAt:   editingTask.value?.createdAt ?? new Date().toISOString(),
      };

      if (editingTask.value) {
        const idx = tasks.value.findIndex(t => t.id === task.id);
        if (idx >= 0) tasks.value.splice(idx, 1, task);
      } else {
        tasks.value.unshift(task);
      }
      save();
      closeModal();
    }

    function deleteTask(id) {
      if (!confirm('このタスクを削除しますか？')) return;
      tasks.value = tasks.value.filter(t => t.id !== id);
      save();
      if (modalOpen.value && editingTask.value?.id === id) closeModal();
    }

    /* ── Modal tag input ── */
    function addTag() {
      const val = fTagInput.value.trim();
      if (val && !fTags.value.includes(val)) fTags.value.push(val);
      fTagInput.value = '';
    }
    function removeTag(tag) { fTags.value = fTags.value.filter(g => g !== tag); }
    function handleTagKeydown(e) {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); }
      if (e.key === 'Backspace' && fTagInput.value === '' && fTags.value.length > 0) {
        fTags.value.pop();
      }
    }
    function focusTagInput() { tagInputRef.value?.focus(); }

    /* ── Drag & drop ── */
    function onDragStart(e, taskId) {
      draggingId.value = taskId;
      e.dataTransfer.effectAllowed = 'move';
    }
    function onDragEnd() { draggingId.value = null; dragOverCol.value = null; }
    function onDragOver(e, status) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      dragOverCol.value = status;
    }
    function onDragLeave() { dragOverCol.value = null; }
    function onDrop(status) {
      if (draggingId.value) {
        const t = tasks.value.find(t => t.id === draggingId.value);
        if (t) t.status = status;
        save();
      }
      draggingId.value = null;
      dragOverCol.value = null;
    }

    /* ── Keyboard shortcuts ── */
    function handleKeydown(e) {
      if (e.key === 'Escape' && modalOpen.value) closeModal();
      if ((e.metaKey || e.ctrlKey) && e.key === 'k' && !modalOpen.value) {
        e.preventDefault();
        openModal();
      }
    }

    /* ── Init ── */
    onMounted(() => {
      if (tasks.value.length === 0) {
        const fmt = offset => {
          const d = new Date();
          d.setDate(d.getDate() + offset);
          return toDateStr(d);
        };
        tasks.value = [
          { id: uid(), title: 'デザインレビュー',      description: 'UIのデザイン確認を行う',    status: 'todo',     priority: 'high',   tags: ['デザイン','UI'],         dueDate: fmt(2),  createdAt: new Date().toISOString() },
          { id: uid(), title: 'APIエンドポイント実装', description: 'RESTful APIの実装',         status: 'progress', priority: 'high',   tags: ['バックエンド','API'],    dueDate: fmt(5),  createdAt: new Date().toISOString() },
          { id: uid(), title: 'テスト作成',            description: 'ユニットテストの追加',       status: 'todo',     priority: 'medium', tags: ['テスト'],               dueDate: fmt(7),  createdAt: new Date().toISOString() },
          { id: uid(), title: 'ドキュメント整備',      description: 'READMEを更新',              status: 'done',     priority: 'low',    tags: ['ドキュメント'],          dueDate: fmt(-1), createdAt: new Date().toISOString() },
          { id: uid(), title: 'パフォーマンス改善',    description: 'レンダリング速度を最適化する', status: 'progress', priority: 'medium', tags: ['フロントエンド','最適化'], dueDate: fmt(10), createdAt: new Date().toISOString() },
        ];
        save();
      }
      fetchHolidays();
      document.addEventListener('keydown', handleKeydown);
    });

    return {
      IC, COLS, LIST_FIELDS, STATUS_LABELS, PRIORITY_LABELS, MONTH_NAMES, WEEKDAY_NAMES,
      tasks, currentView, searchQuery, tagFilters, holStatus,
      calYear, calMonth, selDate, sortField, sortDir,
      modalOpen, editingTask,
      fTitle, fDesc, fStatus, fPriority, fDue, fTags, fTagInput, tagInputRef,
      draggingId, dragOverCol,
      allTags, filteredTasks, tasksByStatus, sortedListTasks,
      calMonthLabel, calendarDays, selDateTasks, selDateHoliday,
      tagStyle, dueCls, fmtDate, fmtDateFull,
      toggleTagFilter, isTagActive,
      calPrev, calNext, calGoToday, selectDate,
      toggleSort, sortArrow,
      openModal, closeModal, saveTask, deleteTask,
      addTag, removeTag, handleTagKeydown, focusTagInput,
      onDragStart, onDragEnd, onDragOver, onDragLeave, onDrop,
    };
  },
}).mount('#app');
