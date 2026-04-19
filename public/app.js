const API_URL = '/api/todos';
const FOLDER_URL = '/api/folders';
let todos = [];
let folders = [];
let currentFilter = 'all';
let currentFolderId = 0;
let editingId = null;
let editingFolderId = null;
let modalMode = 'create';
let modalTargetFolderId = null;

const todoInput = document.getElementById('todoInput');
const dueDateInput = document.getElementById('dueDateInput');
const addBtn = document.getElementById('addBtn');
const todoList = document.getElementById('todoList');
const statsText = document.getElementById('statsText');
const filterBtns = document.querySelectorAll('.filter-btn');
const clearCompletedBtn = document.getElementById('clearCompleted');
const pageTitle = document.getElementById('pageTitle');

const folderList = document.getElementById('folderList');
const newFolderBtn = document.getElementById('newFolderBtn');
const folderModal = document.getElementById('folderModal');
const modalTitle = document.getElementById('modalTitle');
const folderNameInput = document.getElementById('folderNameInput');
const modalCancel = document.getElementById('modalCancel');
const modalConfirm = document.getElementById('modalConfirm');

const calendarBtn = document.getElementById('calendarBtn');
const calendarModal = document.getElementById('calendarModal');
const calendarUrl = document.getElementById('calendarUrl');
const copyCalendarUrl = document.getElementById('copyCalendarUrl');
const calendarModalClose = document.getElementById('calendarModalClose');

// ========== 日期工具 ==========
function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function isOverdue(dueDate) {
  if (!dueDate) return false;
  const due = new Date(dueDate + 'T23:59:59');
  return due < new Date();
}

function isToday(dueDate) {
  if (!dueDate) return false;
  return dueDate === todayStr();
}

function isTomorrow(dueDate) {
  if (!dueDate) return false;
  const t = new Date();
  t.setDate(t.getDate() + 1);
  return dueDate === t.toISOString().split('T')[0];
}

function formatDueDate(dueDate) {
  if (!dueDate) return '';
  if (isToday(dueDate)) return '今天';
  if (isTomorrow(dueDate)) return '明天';
  const d = new Date(dueDate);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  return `${m}月${day}日 周${weekDays[d.getDay()]}`;
}

function getDueClass(dueDate, completed) {
  if (!dueDate || completed) return 'future';
  if (isOverdue(dueDate)) return 'overdue';
  if (isToday(dueDate)) return 'today';
  return 'future';
}

function getRowClass(dueDate, completed) {
  if (!dueDate || completed) return '';
  if (isOverdue(dueDate)) return 'overdue-row';
  if (isToday(dueDate)) return 'today-row';
  return '';
}

// ========== 音效系统 ==========
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function initAudio() {
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

function playCheckSound() {
  initAudio();
  const now = audioCtx.currentTime;
  const o1 = audioCtx.createOscillator(), g1 = audioCtx.createGain();
  o1.type = 'sine';
  o1.frequency.setValueAtTime(880, now);
  o1.frequency.exponentialRampToValueAtTime(1760, now + 0.08);
  g1.gain.setValueAtTime(0, now);
  g1.gain.linearRampToValueAtTime(0.15, now + 0.02);
  g1.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
  o1.connect(g1); g1.connect(audioCtx.destination);
  o1.start(now); o1.stop(now + 0.4);

  const o2 = audioCtx.createOscillator(), g2 = audioCtx.createGain();
  o2.type = 'sine'; o2.frequency.setValueAtTime(1320, now);
  g2.gain.setValueAtTime(0, now);
  g2.gain.linearRampToValueAtTime(0.08, now + 0.03);
  g2.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  o2.connect(g2); g2.connect(audioCtx.destination);
  o2.start(now + 0.02); o2.stop(now + 0.35);

  const o3 = audioCtx.createOscillator(), g3 = audioCtx.createGain();
  o3.type = 'triangle'; o3.frequency.setValueAtTime(2640, now);
  g3.gain.setValueAtTime(0, now);
  g3.gain.linearRampToValueAtTime(0.04, now + 0.01);
  g3.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  o3.connect(g3); g3.connect(audioCtx.destination);
  o3.start(now + 0.04); o3.stop(now + 0.2);
}

function playUncheckSound() {
  initAudio();
  const now = audioCtx.currentTime;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(660, now);
  o.frequency.exponentialRampToValueAtTime(330, now + 0.15);
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(0.1, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(now); o.stop(now + 0.25);
}

function playDeleteSound() {
  initAudio();
  const now = audioCtx.currentTime;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(400, now);
  o.frequency.exponentialRampToValueAtTime(100, now + 0.2);
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(0.08, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(now); o.stop(now + 0.3);
}

function playAddSound() {
  initAudio();
  const now = audioCtx.currentTime;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(523, now);
  o.frequency.setValueAtTime(659, now + 0.05);
  o.frequency.setValueAtTime(784, now + 0.1);
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(0.1, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(now); o.stop(now + 0.35);
}

// ========== 文件夹 API ==========
async function fetchFolders() {
  try {
    folders = await (await fetch(FOLDER_URL)).json();
    renderFolders();
  } catch (err) { console.error('获取文件夹失败:', err); }
}

async function createFolder(name) {
  try {
    const res = await fetch(FOLDER_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    if (res.ok) { playAddSound(); await fetchFolders(); }
  } catch (err) { console.error('创建文件夹失败:', err); }
}

async function renameFolder(id, name) {
  try {
    const res = await fetch(`${FOLDER_URL}/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    if (res.ok) await fetchFolders();
  } catch (err) { console.error('重命名文件夹失败:', err); }
}

async function deleteFolder(id) {
  try {
    const res = await fetch(`${FOLDER_URL}/${id}`, { method: 'DELETE' });
    if (res.ok) {
      playDeleteSound();
      if (currentFolderId === id) currentFolderId = 0;
      await fetchFolders();
      await fetchTodos();
    }
  } catch (err) { console.error('删除文件夹失败:', err); }
}

// ========== 待办 API ==========
async function fetchTodos() {
  try {
    const url = currentFolderId === 0 ? API_URL : `${API_URL}?folderId=${currentFolderId}`;
    todos = await (await fetch(url)).json();
    render();
  } catch (err) { console.error('获取待办失败:', err); }
}

async function addTodo() {
  const text = todoInput.value.trim();
  if (!text) return;
  const dueDate = dueDateInput.value || null;
  try {
    const res = await fetch(API_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, folderId: currentFolderId, dueDate })
    });
    if (res.ok) {
      todoInput.value = '';
      dueDateInput.value = '';
      playAddSound();
      await fetchTodos();
      await fetchFolders();
    }
  } catch (err) { console.error('添加待办失败:', err); }
}

async function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  const willComplete = !todo.completed;
  try {
    await fetch(`${API_URL}/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: willComplete })
    });
    willComplete ? playCheckSound() : playUncheckSound();
    await fetchTodos();
    await fetchFolders();
  } catch (err) { console.error('更新待办失败:', err); }
}

async function deleteTodo(id) {
  try {
    await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    playDeleteSound();
    await fetchTodos();
    await fetchFolders();
  } catch (err) { console.error('删除待办失败:', err); }
}

async function moveTodo(todoId, folderId) {
  try {
    const res = await fetch(`${API_URL}/${todoId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folderId })
    });
    if (res.ok) { await fetchTodos(); await fetchFolders(); }
  } catch (err) { console.error('移动待办失败:', err); }
}

function startEdit(id) {
  editingId = id;
  render();
  const input = document.querySelector('.edit-input');
  if (input) { input.focus(); input.select(); }
}

async function saveEdit(id) {
  const textInput = document.querySelector('.edit-input');
  const dateInput = document.querySelector('.edit-date-input');
  const text = textInput.value.trim();
  if (!text) return;
  const dueDate = dateInput ? (dateInput.value || null) : undefined;
  try {
    const body = { text };
    if (dueDate !== undefined) body.dueDate = dueDate;
    await fetch(`${API_URL}/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    editingId = null;
    await fetchTodos();
  } catch (err) { console.error('保存编辑失败:', err); }
}

function cancelEdit() {
  editingId = null;
  render();
}

async function clearCompleted() {
  try {
    const url = currentFolderId === 0
      ? `${API_URL}/completed`
      : `${API_URL}/completed?folderId=${currentFolderId}`;
    await fetch(url, { method: 'DELETE' });
    playDeleteSound();
    await fetchTodos();
    await fetchFolders();
  } catch (err) { console.error('清除已完成失败:', err); }
}

// ========== 日历订阅 ==========
function showCalendarModal() {
  const url = `${window.location.origin}/api/calendar.ics`;
  calendarUrl.value = url;
  calendarModal.classList.add('show');
}

function closeCalendarModal() {
  calendarModal.classList.remove('show');
}

async function copyCalendarUrlFn() {
  try {
    await navigator.clipboard.writeText(calendarUrl.value);
    copyCalendarUrl.textContent = '已复制';
    setTimeout(() => copyCalendarUrl.textContent = '复制链接', 2000);
  } catch (e) {
    calendarUrl.select();
    document.execCommand('copy');
    copyCalendarUrl.textContent = '已复制';
    setTimeout(() => copyCalendarUrl.textContent = '复制链接', 2000);
  }
}

// ========== 渲染 ==========
function getFolderName(id) {
  const f = folders.find(f => f.id === id);
  return f ? f.name : '默认';
}

function renderFolders() {
  folderList.innerHTML = folders.map(folder => {
    const isActive = folder.id === currentFolderId;
    const isEditing = editingFolderId === folder.id;
    const count = todos.filter(t => t.folderId === folder.id).length;

    if (isEditing) {
      return `<li class="folder-item active">
        <svg class="folder-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
        <input type="text" class="folder-edit-input" value="${escapeHtml(folder.name)}" id="folderEditInput" onkeydown="if(event.key==='Enter')saveFolderRename(${folder.id})" onblur="saveFolderRename(${folder.id})">
      </li>`;
    }

    return `<li class="folder-item ${isActive ? 'active' : ''}" onclick="selectFolder(${folder.id})">
      <svg class="folder-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
      <span class="folder-name">${escapeHtml(folder.name)}</span>
      <span class="folder-count">${count}</span>
      ${folder.id !== 0 ? `<div class="folder-actions" onclick="event.stopPropagation()">
        <button class="icon-btn" title="重命名" onclick="startFolderRename(${folder.id})">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
        </button>
        <button class="icon-btn" title="删除" onclick="deleteFolder(${folder.id})">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
        </button>
      </div>` : ''}
    </li>`;
  }).join('');

  if (editingFolderId !== null) {
    const editInput = document.getElementById('folderEditInput');
    if (editInput) { editInput.focus(); editInput.select(); }
  }
}

function selectFolder(id) {
  currentFolderId = id;
  editingId = null;
  currentFilter = 'all';
  filterBtns.forEach(b => b.classList.remove('active'));
  filterBtns[0].classList.add('active');
  pageTitle.textContent = getFolderName(id) + ' · 待办事项';
  fetchTodos();
  renderFolders();
}

function startFolderRename(id) {
  editingFolderId = id;
  renderFolders();
}

async function saveFolderRename(id) {
  const input = document.getElementById('folderEditInput');
  if (!input) { editingFolderId = null; renderFolders(); return; }
  const name = input.value.trim();
  if (name && name !== getFolderName(id)) await renameFolder(id, name);
  editingFolderId = null;
  renderFolders();
}

// Modal
function openModal(mode, folderId) {
  modalMode = mode;
  modalTargetFolderId = folderId;
  modalTitle.textContent = mode === 'create' ? '新建文件夹' : '重命名文件夹';
  folderNameInput.value = mode === 'create' ? '' : getFolderName(folderId);
  folderNameInput.placeholder = mode === 'create' ? '文件夹名称' : '新名称';
  folderModal.classList.add('show');
  setTimeout(() => folderNameInput.focus(), 50);
}

function closeModal() {
  folderModal.classList.remove('show');
  folderNameInput.value = '';
}

async function confirmModal() {
  const name = folderNameInput.value.trim();
  if (!name) return;
  if (modalMode === 'create') await createFolder(name);
  else if (modalMode === 'rename' && modalTargetFolderId !== null) await renameFolder(modalTargetFolderId, name);
  closeModal();
}

// Move dropdown
let activeMoveDropdown = null;

function showMoveDropdown(todoId, btnEl) {
  if (activeMoveDropdown) { activeMoveDropdown.remove(); activeMoveDropdown = null; }
  const dropdown = document.createElement('div');
  dropdown.className = 'move-dropdown';
  dropdown.innerHTML = folders
    .filter(f => f.id !== todos.find(t => t.id === todoId)?.folderId)
    .map(f => `<div class="move-dropdown-item" onclick="moveTodo(${todoId}, ${f.id}); closeMoveDropdown();">移动到「${escapeHtml(f.name)}」</div>`).join('');
  const rect = btnEl.getBoundingClientRect();
  dropdown.style.position = 'fixed';
  dropdown.style.left = rect.left + 'px';
  dropdown.style.top = (rect.bottom + 4) + 'px';
  document.body.appendChild(dropdown);
  activeMoveDropdown = dropdown;
  setTimeout(() => document.addEventListener('click', closeMoveDropdownOnClick, { once: true }), 10);
}

function closeMoveDropdown() {
  if (activeMoveDropdown) { activeMoveDropdown.remove(); activeMoveDropdown = null; }
}

function closeMoveDropdownOnClick(e) {
  if (activeMoveDropdown && !activeMoveDropdown.contains(e.target)) closeMoveDropdown();
}

// Due date badge
function renderDueDate(dueDate, completed) {
  if (!dueDate) return '';
  const cls = getDueClass(dueDate, completed);
  const label = formatDueDate(dueDate);
  const icon = cls === 'overdue'
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
  return `<span class="todo-due ${cls}">${icon}${label}</span>`;
}

function render() {
  let filtered = todos;
  if (currentFilter === 'active') filtered = todos.filter(t => !t.completed);
  if (currentFilter === 'completed') filtered = todos.filter(t => t.completed);
  if (currentFilter === 'overdue') filtered = todos.filter(t => !t.completed && isOverdue(t.dueDate));

  // Sort: overdue first, then by due date
  filtered.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  });

  if (filtered.length === 0) {
    const emptyMsg = currentFilter === 'overdue' ? '没有已过期的待办' : '暂无待办事项';
    todoList.innerHTML = `<div class="empty-state"><div class="empty-state-icon">✨</div><div>${emptyMsg}</div></div>`;
  } else {
    todoList.innerHTML = filtered.map(todo => {
      const rowClass = getRowClass(todo.dueDate, todo.completed);
      if (editingId === todo.id) {
        return `<li class="todo-item ${rowClass}">
          <div style="display:flex;flex-direction:column;gap:8px;flex:1;">
            <input type="text" class="edit-input" value="${escapeHtml(todo.text)}">
            <input type="date" class="edit-date-input" value="${todo.dueDate || ''}">
          </div>
          <div class="todo-actions">
            <button class="save-btn" onclick="saveEdit(${todo.id})">保存</button>
            <button class="cancel-btn" onclick="cancelEdit()">取消</button>
          </div>
        </li>`;
      }
      return `<li class="todo-item ${todo.completed ? 'completed' : ''} ${rowClass}">
        <input type="checkbox" ${todo.completed ? 'checked' : ''} onchange="toggleTodo(${todo.id})">
        <div class="todo-content">
          <span class="todo-text">${escapeHtml(todo.text)}</span>
          ${renderDueDate(todo.dueDate, todo.completed)}
        </div>
        <div class="todo-actions">
          <button class="move-btn" onclick="showMoveDropdown(${todo.id}, this)">移动</button>
          <button class="edit-btn" onclick="startEdit(${todo.id})">编辑</button>
          <button class="delete-btn" onclick="deleteTodo(${todo.id})">删除</button>
        </div>
      </li>`;
    }).join('');
  }

  const activeCount = todos.filter(t => !t.completed).length;
  const completedCount = todos.filter(t => t.completed).length;
  const overdueCount = todos.filter(t => !t.completed && isOverdue(t.dueDate)).length;
  let stats = `共 ${todos.length} 个待办 · ${activeCount} 个进行中 · ${completedCount} 个已完成`;
  if (overdueCount > 0) stats += ` · <span style="color:var(--danger)">${overdueCount} 个已过期</span>`;
  statsText.innerHTML = stats;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ========== 事件绑定 ==========
addBtn.addEventListener('click', addTodo);
todoInput.addEventListener('keypress', e => { if (e.key === 'Enter') addTodo(); });
document.body.addEventListener('click', initAudio, { once: true });

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

clearCompletedBtn.addEventListener('click', clearCompleted);

newFolderBtn.addEventListener('click', () => openModal('create'));
modalCancel.addEventListener('click', closeModal);
modalConfirm.addEventListener('click', confirmModal);
folderNameInput.addEventListener('keypress', e => { if (e.key === 'Enter') confirmModal(); });
folderModal.querySelector('.modal-overlay').addEventListener('click', closeModal);

calendarBtn.addEventListener('click', showCalendarModal);
calendarModalClose.addEventListener('click', closeCalendarModal);
copyCalendarUrl.addEventListener('click', copyCalendarUrlFn);
calendarModal.querySelector('.modal-overlay').addEventListener('click', closeCalendarModal);

// 初始化
async function init() {
  await fetchFolders();
  await fetchTodos();
  pageTitle.textContent = getFolderName(currentFolderId) + ' · 待办事项';
}
init();
