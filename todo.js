/* ---------- Fixed options ---------- */

const WHO_OPTIONS = [
  { name: 'Ali', emoji: '🦁', color: '#ffa94d' },
  { name: 'Asal', emoji: '🌸', color: '#f783ac' },
  { name: 'Both', emoji: '👫', color: '#a78bfa' },
];

const TODO_CATEGORIES = [
  { name: 'Asli', emoji: '🧾', color: '#ff6f6f' },
  { name: 'Wisdom', emoji: '🧠', color: '#8ce99a' },
  { name: 'Clinic', emoji: '🏥', color: '#ff9f45' },
  { name: 'Bee Gold', emoji: '🐝', color: '#ffd43b' },
];

/* ---------- State / storage ---------- */

const LS_SETTINGS = 'toman_tracker_settings_v1';

function loadSettings(){
  try{
    const raw = localStorage.getItem(LS_SETTINGS);
    if(raw) return JSON.parse(raw);
  }catch(e){}
  return { sheetUrl: '' };
}
function saveSettings(){ localStorage.setItem(LS_SETTINGS, JSON.stringify(settings)); }

let settings = loadSettings();
let todos = [];
let selected = { who: null, category: null };
let whoFilter = 'all';

/* ---------- DOM refs ---------- */

const el = (id) => document.getElementById(id);
const entryForm = el('entry-form');
const whenInput = el('todo-when');
const whoChips = el('who-chips');
const categoryChips = el('todo-category-chips');
const titleInput = el('todo-title');
const descriptionInput = el('todo-description');
const submitBtn = el('submit-btn');
const submitText = el('submit-text');
const statusMsg = el('status-msg');

const whoFilterEl = el('who-filter');
const todoListEl = el('todo-list');
const emptyMsg = el('empty-msg');
const doneSection = el('done-section');
const doneListEl = el('done-list');
const doneToggle = el('done-toggle');

const settingsBtn = el('settings-btn');
const settingsOverlay = el('settings-overlay');
const sheetUrlInput = el('sheet-url');
const settingsCancel = el('settings-cancel');
const settingsSave = el('settings-save');
const refreshBtn = el('refresh-btn');

/* ---------- Chip rendering ---------- */

function renderChipGroup(container, items, selectedName, onPick){
  container.innerHTML = '';
  items.forEach(item => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip' + (item.name === selectedName ? ' selected' : '');
    chip.style.setProperty('--chip-color', item.color);
    chip.innerHTML = `<span class="chip-dot"></span>${item.emoji} ${escapeHtml(item.name)}`;
    chip.addEventListener('click', () => onPick(item.name));
    container.appendChild(chip);
  });
}

function renderWhoChips(){
  renderChipGroup(whoChips, WHO_OPTIONS, selected.who, (name) => {
    selected.who = name;
    renderWhoChips();
  });
}
function renderCategoryChips(){
  renderChipGroup(categoryChips, TODO_CATEGORIES, selected.category, (name) => {
    selected.category = name;
    renderCategoryChips();
  });
}

function renderWhoFilter(){
  whoFilterEl.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = 'balance-filter-btn' + (whoFilter === 'all' ? ' active' : '');
  allBtn.textContent = 'All';
  allBtn.addEventListener('click', () => { whoFilter = 'all'; renderWhoFilter(); renderLists(); });
  whoFilterEl.appendChild(allBtn);

  WHO_OPTIONS.forEach(p => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'balance-filter-btn' + (whoFilter === p.name ? ' active' : '');
    btn.style.setProperty('--filter-color', p.color);
    btn.innerHTML = `${p.emoji} ${escapeHtml(p.name)}`;
    btn.addEventListener('click', () => { whoFilter = p.name; renderWhoFilter(); renderLists(); });
    whoFilterEl.appendChild(btn);
  });
}

/* ---------- Helpers ---------- */

function findMeta(list, name){
  return list.find(i => i.name === name) || { emoji: '❔', color: '#555' };
}
function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function formatWhen(dateStr){
  if(!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  if(isNaN(d)) return dateStr;
  return d.toLocaleDateString('fa-IR-u-nu-latn', { month: 'short', day: 'numeric' });
}
function setStatus(msg, isError){
  statusMsg.textContent = msg;
  statusMsg.className = 'status-msg ' + (isError ? 'error' : 'success');
}
function todosUrl(){
  return settings.sheetUrl + (settings.sheetUrl.includes('?') ? '&' : '?') + 'type=todo';
}

/* ---------- List rendering ---------- */

function visibleTodos(){
  return whoFilter === 'all' ? todos : todos.filter(t => t.who === whoFilter);
}

function todoRowHtml(t){
  const cat = findMeta(TODO_CATEGORIES, t.category);
  const who = findMeta(WHO_OPTIONS, t.who);
  const descText = t.description ? `<div class="todo-desc">${escapeHtml(t.description)}</div>` : '';
  return `
    <div class="tx-row todo-row${t.done ? ' todo-done' : ''}" data-id="${escapeHtml(t.id)}">
      <button type="button" class="todo-check" data-action="toggle" aria-label="Toggle done">${t.done ? '✅' : '⬜'}</button>
      <div class="tx-emoji" style="--tx-color:${cat.color}33">${cat.emoji}</div>
      <div class="tx-info">
        <div class="tx-title">${escapeHtml(t.title)}</div>
        <div class="tx-sub">${who.emoji} ${escapeHtml(t.who)} · ${escapeHtml(t.category)} · ${formatWhen(t.when)}</div>
        ${descText}
      </div>
      <button type="button" class="todo-delete" data-action="delete" aria-label="Delete">🗑</button>
    </div>
  `;
}

function renderLists(){
  const list = visibleTodos();
  const open = list.filter(t => !t.done).sort((a, b) => (a.when || '').localeCompare(b.when || ''));
  const done = list.filter(t => t.done).sort((a, b) => (b.when || '').localeCompare(a.when || ''));

  todoListEl.innerHTML = '';
  if(open.length === 0){
    todoListEl.appendChild(emptyMsg);
  } else {
    todoListEl.innerHTML = open.map(todoRowHtml).join('');
  }

  doneListEl.innerHTML = done.map(todoRowHtml).join('');
  doneSection.classList.toggle('hidden', done.length === 0);
  const isHidden = doneListEl.classList.contains('hidden');
  doneToggle.textContent = (isHidden ? doneToggle.dataset.show : doneToggle.dataset.hide) + ` (${done.length})`;
}

doneToggle.addEventListener('click', () => {
  doneListEl.classList.toggle('hidden');
  renderLists();
});

document.querySelector('.history').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if(!btn) return;
  const row = btn.closest('.todo-row');
  if(!row) return;
  const id = row.dataset.id;
  const todo = todos.find(t => t.id === id);
  if(!todo) return;

  if(btn.dataset.action === 'toggle'){
    const prevDone = todo.done;
    todo.done = !todo.done;
    renderLists();
    try{
      await fetch(settings.sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ resource: 'todo', action: 'toggle', id, done: todo.done }),
      });
    }catch(err){
      todo.done = prevDone;
      renderLists();
      setStatus('Could not update — check your connection.', true);
    }
  } else if(btn.dataset.action === 'delete'){
    const idx = todos.findIndex(t => t.id === id);
    const [removed] = todos.splice(idx, 1);
    renderLists();
    try{
      await fetch(settings.sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ resource: 'todo', action: 'delete', id }),
      });
    }catch(err){
      todos.splice(idx, 0, removed);
      renderLists();
      setStatus('Could not delete — check your connection.', true);
    }
  }
});

/* ---------- Form submit ---------- */

entryForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  statusMsg.textContent = '';
  statusMsg.className = 'status-msg';

  const when = whenInput.value;
  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();

  if(!when){ setStatus('Pick a date.', true); return; }
  if(!selected.who){ setStatus('Pick who this is for.', true); return; }
  if(!selected.category){ setStatus('Pick a category.', true); return; }
  if(!title){ setStatus('Enter a title.', true); return; }
  if(!settings.sheetUrl){ setStatus('Add your Google Sheet URL in settings first.', true); return; }

  const todo = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    when,
    who: selected.who,
    title,
    description,
    category: selected.category,
    done: false,
  };

  submitBtn.disabled = true;
  submitText.textContent = 'Saving…';

  try{
    await fetch(settings.sheetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ resource: 'todo', action: 'add', ...todo }),
    });
    todos.unshift(todo);
    renderLists();
    titleInput.value = '';
    descriptionInput.value = '';
    setStatus('Saved ✓', false);
  }catch(err){
    setStatus('Could not reach the sheet. Check your connection or Sheet URL.', true);
  }finally{
    submitBtn.disabled = false;
    submitText.textContent = 'Add to-do';
  }
});

/* ---------- Settings modal ---------- */

settingsBtn.addEventListener('click', () => {
  sheetUrlInput.value = settings.sheetUrl || '';
  settingsOverlay.classList.remove('hidden');
});
settingsCancel.addEventListener('click', () => settingsOverlay.classList.add('hidden'));
settingsOverlay.addEventListener('click', (e) => { if(e.target === settingsOverlay) settingsOverlay.classList.add('hidden'); });
settingsSave.addEventListener('click', () => {
  settings.sheetUrl = sheetUrlInput.value.trim();
  saveSettings();
  settingsOverlay.classList.add('hidden');
  loadTodos();
});

/* ---------- Load from Google Sheet ---------- */

async function loadTodos(){
  if(!settings.sheetUrl){
    setStatus('Add your Google Sheet URL in settings (⚙️) to start syncing.', true);
    return;
  }
  try{
    const res = await fetch(todosUrl(), { method: 'GET' });
    const rows = await res.json();
    todos = rows.map(r => ({
      id: String(r.Id ?? r.id ?? ''),
      createdAt: r.CreatedAt || r.createdAt || '',
      when: r.When || r.when || '',
      who: r.Who || r.who || '',
      title: r.Title || r.title || '',
      description: r.Description || r.description || '',
      category: r.Category || r.category || '',
      done: String(r.Done ?? r.done ?? '').toUpperCase() === 'TRUE',
    }));
    renderLists();
  }catch(err){
    setStatus('Could not load to-dos from the sheet.', true);
  }
}

refreshBtn.addEventListener('click', loadTodos);

/* ---------- Init ---------- */

whenInput.value = new Date().toLocaleDateString('en-CA');
renderWhoChips();
renderCategoryChips();
renderWhoFilter();
renderLists();
if(settings.sheetUrl) loadTodos();
else setStatus('Add your Google Sheet URL in settings (⚙️) to start syncing.', true);
