/* ---------- Defaults ---------- */

const DEFAULTS = {
  expenseCategories: [
    { name: 'Asli', emoji: '🧾', color: '#ff6f6f' },
    { name: 'Friends', emoji: '🎉', color: '#4d96ff' },
    { name: 'Personal', emoji: '🧍', color: '#c780fa' },
    { name: 'Family', emoji: '👨‍👩‍👧‍👦', color: '#ffd93d' },
  ],
  incomeCategories: [
    { name: 'Game', emoji: '🎮', color: '#38c6d9' },
    { name: 'Wisdom', emoji: '🧠', color: '#8ce99a' },
    { name: 'Clinic', emoji: '🏥', color: '#ff9f45' },
    { name: 'Bee Gold', emoji: '🐝', color: '#ffd43b' },
  ],
  subcategories: [
    { name: 'Coffee', emoji: '☕', color: '#c08552' },
    { name: 'Floss', emoji: '🦷', color: '#b9fbc0' },
    { name: 'Sim Charges', emoji: '📶', color: '#4d96ff' },
    { name: 'Gifts', emoji: '🎁', color: '#f4739e' },
    { name: 'Food', emoji: '🍔', color: '#ff6f6f' },
  ],
  people: [
    { name: 'Ali', emoji: '🦁', color: '#ffa94d' },
    { name: 'Asal', emoji: '🌸', color: '#f783ac' },
  ],
};

const EMOJI_POOL = ['✨','🔥','🎯','🌱','🛒','🚗','🏡','💡','📚','🎵','🧘','🐾',
  '🍕','🍎','🧴','💊','🎓','✈️','🏖️','🛠️','📱','💳','🧸','🎂','🐶','🌈','⚡','🧊'];
const COLOR_POOL = ['#ff6f6f','#4d96ff','#c780fa','#ffd93d','#38c6d9','#8ce99a',
  '#ff9f45','#f783ac','#a78bfa','#66d9e8','#ffa94d','#69db7c'];

/* ---------- State / storage ---------- */

const LS_KEY = 'toman_tracker_state_v1';
const LS_SETTINGS = 'toman_tracker_settings_v1';

function loadState(){
  try{
    const raw = localStorage.getItem(LS_KEY);
    if(raw) return JSON.parse(raw);
  }catch(e){}
  return {
    expenseCategories: [...DEFAULTS.expenseCategories],
    incomeCategories: [...DEFAULTS.incomeCategories],
    subcategories: [...DEFAULTS.subcategories],
    people: [...DEFAULTS.people],
  };
}
function saveState(){ localStorage.setItem(LS_KEY, JSON.stringify(state)); }

function loadSettings(){
  try{
    const raw = localStorage.getItem(LS_SETTINGS);
    if(raw) return JSON.parse(raw);
  }catch(e){}
  return { sheetUrl: '' };
}
function saveSettings(){ localStorage.setItem(LS_SETTINGS, JSON.stringify(settings)); }

let state = loadState();
let settings = loadSettings();
let transactions = [];

let currentType = 'expense';
let selected = { category: null, subcategory: null, people: [] };
let balanceFilter = 'all';

/* ---------- DOM refs ---------- */

const el = (id) => document.getElementById(id);
const amountInput = el('amount');
const typeToggle = el('type-toggle');
const categoryChips = el('category-chips');
const subcategoryField = el('subcategory-field');
const subcategoryChips = el('subcategory-chips');
const personChips = el('person-chips');
const descriptionInput = el('description');
const entryForm = el('entry-form');
const statusMsg = el('status-msg');
const submitBtn = el('submit-btn');
const submitText = el('submit-text');
const splitHint = el('split-hint');
const txList = el('tx-list');
const emptyMsg = el('empty-msg');
const balanceAmount = el('balance-amount');
const incomeTotal = el('income-total');
const expenseTotal = el('expense-total');
const balanceFilterEl = el('balance-filter');

const modalOverlay = el('modal-overlay');
const modalTitle = el('modal-title');
const modalName = el('modal-name');
const modalEmojis = el('modal-emojis');
const modalColors = el('modal-colors');
const modalCancel = el('modal-cancel');
const modalSave = el('modal-save');

const settingsBtn = el('settings-btn');
const settingsOverlay = el('settings-overlay');
const sheetUrlInput = el('sheet-url');
const settingsCancel = el('settings-cancel');
const settingsSave = el('settings-save');
const refreshBtn = el('refresh-btn');

const confirmOverlay = el('confirm-overlay');
const confirmCancel = el('confirm-cancel');
const confirmDelete = el('confirm-delete');

const summaryBtn = el('summary-btn');
const summaryOverlay = el('summary-overlay');
const summaryList = el('summary-list');
const summaryClose = el('summary-close');

let modalTarget = null;
let modalPickedEmoji = null;
let modalPickedColor = null;

/* ---------- Rendering chips ---------- */

function currentCategoryList(){
  return currentType === 'expense' ? state.expenseCategories : state.incomeCategories;
}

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

function renderCategories(){
  renderChipGroup(categoryChips, currentCategoryList(), selected.category, (name) => {
    selected.category = name;
    renderCategories();
  });
}
function renderSubcategories(){
  renderChipGroup(subcategoryChips, state.subcategories, selected.subcategory, (name) => {
    selected.subcategory = name;
    renderSubcategories();
  });
}
function renderPeople(){
  personChips.innerHTML = '';
  state.people.forEach(item => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip' + (selected.people.includes(item.name) ? ' selected' : '');
    chip.style.setProperty('--chip-color', item.color);
    chip.innerHTML = `<span class="chip-dot"></span>${item.emoji} ${escapeHtml(item.name)}`;
    chip.addEventListener('click', () => {
      const idx = selected.people.indexOf(item.name);
      if(idx >= 0) selected.people.splice(idx, 1);
      else selected.people.push(item.name);
      renderPeople();
      updateSplitHint();
    });
    personChips.appendChild(chip);
  });
}

function splitAmount(total, n){
  const base = Math.floor(total / n);
  const remainder = total - base * n;
  const parts = [];
  for(let i = 0; i < n; i++) parts.push(base + (i < remainder ? 1 : 0));
  return parts;
}

function updateSplitHint(){
  if(selected.people.length < 2){ splitHint.textContent = ''; return; }
  const amount = getRawAmount();
  if(!amount){ splitHint.textContent = `Split between ${selected.people.length} people.`; return; }
  const parts = splitAmount(amount, selected.people.length);
  const pieces = selected.people.map((name, i) => {
    const meta = findMeta(state.people, name);
    return `${meta.emoji} ${formatNumber(parts[i])}`;
  });
  splitHint.textContent = `Split: ${pieces.join(' · ')}`;
}

function renderAll(){
  renderCategories();
  renderSubcategories();
  renderPeople();
  renderBalanceFilter();
}

function renderBalanceFilter(){
  balanceFilterEl.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = 'balance-filter-btn' + (balanceFilter === 'all' ? ' active' : '');
  allBtn.textContent = 'All';
  allBtn.addEventListener('click', () => { balanceFilter = 'all'; renderBalanceFilter(); updateTotals(); renderTransactions(); });
  balanceFilterEl.appendChild(allBtn);

  state.people.forEach(p => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'balance-filter-btn' + (balanceFilter === p.name ? ' active' : '');
    btn.style.setProperty('--filter-color', p.color);
    btn.innerHTML = `${p.emoji} ${escapeHtml(p.name)}`;
    btn.addEventListener('click', () => { balanceFilter = p.name; renderBalanceFilter(); updateTotals(); renderTransactions(); });
    balanceFilterEl.appendChild(btn);
  });
}

/* ---------- Amount formatting ---------- */

function getRawAmount(){
  return Number((amountInput.value || '').replace(/,/g, '')) || 0;
}

amountInput.addEventListener('input', () => {
  const digits = amountInput.value.replace(/[^0-9]/g, '');
  amountInput.value = digits ? Number(digits).toLocaleString('en-US') : '';
  updateSplitHint();
});

/* ---------- Type toggle ---------- */

typeToggle.addEventListener('click', (e) => {
  const btn = e.target.closest('.type-btn');
  if(!btn) return;
  currentType = btn.dataset.type;
  [...typeToggle.children].forEach(b => b.classList.toggle('active', b === btn));
  selected.category = null;
  renderCategories();
  updateSubcategoryVisibility();
});

function updateSubcategoryVisibility(){
  if(currentType === 'income'){
    subcategoryField.style.display = 'none';
    selected.subcategory = null;
  } else {
    subcategoryField.style.display = '';
  }
}

/* ---------- Add-new modal ---------- */

document.querySelectorAll('.add-chip-btn').forEach(btn => {
  btn.addEventListener('click', () => openModal(btn.dataset.target));
});

function openModal(target){
  modalTarget = target;
  modalPickedEmoji = null;
  modalPickedColor = null;
  modalName.value = '';
  modalTitle.textContent = target === 'category' ? 'Add category'
    : target === 'subcategory' ? 'Add subcategory' : 'Add person';

  modalEmojis.innerHTML = '';
  EMOJI_POOL.forEach(em => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'emoji-opt';
    b.textContent = em;
    b.addEventListener('click', () => {
      modalPickedEmoji = em;
      [...modalEmojis.children].forEach(c => c.classList.toggle('selected', c === b));
    });
    modalEmojis.appendChild(b);
  });

  modalColors.innerHTML = '';
  COLOR_POOL.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'color-opt';
    b.style.background = c;
    b.addEventListener('click', () => {
      modalPickedColor = c;
      [...modalColors.children].forEach(x => x.classList.toggle('selected', x === b));
    });
    modalColors.appendChild(b);
  });

  modalOverlay.classList.remove('hidden');
  modalName.focus();
}

modalCancel.addEventListener('click', () => modalOverlay.classList.add('hidden'));
modalOverlay.addEventListener('click', (e) => { if(e.target === modalOverlay) modalOverlay.classList.add('hidden'); });

modalSave.addEventListener('click', () => {
  const name = modalName.value.trim();
  if(!name){ modalName.focus(); return; }
  const emoji = modalPickedEmoji || EMOJI_POOL[Math.floor(Math.random()*EMOJI_POOL.length)];
  const color = modalPickedColor || COLOR_POOL[Math.floor(Math.random()*COLOR_POOL.length)];
  const item = { name, emoji, color };

  if(modalTarget === 'category'){
    const list = currentType === 'expense' ? state.expenseCategories : state.incomeCategories;
    if(!list.some(i => i.name.toLowerCase() === name.toLowerCase())) list.push(item);
    selected.category = name;
    renderCategories();
  } else if(modalTarget === 'subcategory'){
    if(!state.subcategories.some(i => i.name.toLowerCase() === name.toLowerCase())) state.subcategories.push(item);
    selected.subcategory = name;
    renderSubcategories();
  } else if(modalTarget === 'person'){
    if(!state.people.some(i => i.name.toLowerCase() === name.toLowerCase())) state.people.push(item);
    if(!selected.people.includes(name)) selected.people.push(name);
    renderPeople();
    renderBalanceFilter();
    updateSplitHint();
  }
  saveState();
  modalOverlay.classList.add('hidden');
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
  loadTransactions();
});

/* ---------- Form submit ---------- */

entryForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  statusMsg.textContent = '';
  statusMsg.className = 'status-msg';

  const amount = getRawAmount();
  if(!amount || amount <= 0){ setStatus('Enter a valid amount.', true); return; }
  if(!selected.category){ setStatus('Pick a category.', true); return; }
  if(currentType === 'expense' && !selected.subcategory){ setStatus('Pick a subcategory.', true); return; }
  if(selected.people.length === 0){ setStatus('Pick who this is for.', true); return; }
  if(!settings.sheetUrl){ setStatus('Add your Google Sheet URL in settings first.', true); return; }

  const parts = splitAmount(amount, selected.people.length);
  const now = new Date().toISOString();
  const description = descriptionInput.value.trim();
  const txs = selected.people.map((personName, i) => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: now,
    type: currentType,
    amount: parts[i],
    category: selected.category,
    subcategory: currentType === 'expense' ? selected.subcategory : '',
    person: personName,
    description,
  }));

  submitBtn.disabled = true;
  submitText.textContent = 'Saving…';

  try{
    for(const tx of txs){
      await fetch(settings.sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(tx),
      });
    }
    transactions = [...txs].reverse().concat(transactions);
    renderTransactions();
    updateTotals();
    amountInput.value = '';
    descriptionInput.value = '';
    splitHint.textContent = '';
    setStatus('Saved ✓', false);
  }catch(err){
    setStatus('Could not reach the sheet. Check your connection or Sheet URL.', true);
  }finally{
    submitBtn.disabled = false;
    submitText.textContent = 'Add entry';
  }
});

function setStatus(msg, isError){
  statusMsg.textContent = msg;
  statusMsg.className = 'status-msg ' + (isError ? 'error' : 'success');
}

/* ---------- Transactions list + totals ---------- */

function findMeta(list, name){
  return list.find(i => i.name === name) || { emoji: '❔', color: '#555' };
}

function visibleTransactions(){
  return balanceFilter === 'all'
    ? transactions
    : transactions.filter(tx => tx.person === balanceFilter);
}

function txRowHtml(tx){
  const catList = tx.type === 'expense' ? state.expenseCategories : state.incomeCategories;
  const cat = findMeta(catList, tx.category);
  const person = findMeta(state.people, tx.person);
  const hasSub = tx.type === 'expense' && tx.subcategory;
  const sub = hasSub ? findMeta(state.subcategories, tx.subcategory) : null;
  const titleText = hasSub
    ? `${escapeHtml(tx.category)} · ${sub.emoji} ${escapeHtml(tx.subcategory)}`
    : escapeHtml(tx.category);
  const subText = `${person.emoji} ${escapeHtml(tx.person)} · ${formatDate(tx.date)}`
    + (tx.description ? ` · ${escapeHtml(tx.description)}` : '');

  return `
    <div class="tx-row" data-id="${escapeHtml(tx.id || '')}">
      <div class="tx-emoji" style="--tx-color:${cat.color}33">${cat.emoji}</div>
      <div class="tx-info">
        <div class="tx-title">${titleText}</div>
        <div class="tx-sub">${subText}</div>
      </div>
      <div class="tx-amount ${tx.type}">${tx.type === 'income' ? '+' : '−'}${formatNumber(tx.amount)}</div>
      <button type="button" class="tx-delete" aria-label="Delete">🗑</button>
    </div>
  `;
}

async function deleteTransaction(id){
  const idx = transactions.findIndex(t => t.id === id);
  if(idx === -1) return;
  const [removed] = transactions.splice(idx, 1);
  renderTransactions();
  updateTotals();
  if(!summaryOverlay.classList.contains('hidden')) renderSummary();
  try{
    await fetch(settings.sheetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'delete', id }),
    });
  }catch(err){
    transactions.splice(idx, 0, removed);
    renderTransactions();
    updateTotals();
    if(!summaryOverlay.classList.contains('hidden')) renderSummary();
    setStatus('Could not delete — check your connection.', true);
  }
}

let pendingDeleteId = null;

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.tx-delete');
  if(!btn) return;
  const row = btn.closest('.tx-row');
  if(!row || !row.dataset.id) return;
  pendingDeleteId = row.dataset.id;
  confirmOverlay.classList.remove('hidden');
});

confirmCancel.addEventListener('click', () => {
  pendingDeleteId = null;
  confirmOverlay.classList.add('hidden');
});
confirmOverlay.addEventListener('click', (e) => {
  if(e.target !== confirmOverlay) return;
  pendingDeleteId = null;
  confirmOverlay.classList.add('hidden');
});
confirmDelete.addEventListener('click', () => {
  const id = pendingDeleteId;
  pendingDeleteId = null;
  confirmOverlay.classList.add('hidden');
  if(id) deleteTransaction(id);
});

function renderTransactions(){
  txList.innerHTML = '';
  const list = visibleTransactions();
  if(list.length === 0){
    txList.appendChild(emptyMsg);
    return;
  }
  txList.innerHTML = list.slice(0, 30).map(txRowHtml).join('');
}

function updateTotals(){
  let income = 0, expense = 0;
  visibleTransactions().forEach(tx => {
    if(tx.type === 'income') income += Number(tx.amount) || 0;
    else expense += Number(tx.amount) || 0;
  });
  incomeTotal.textContent = formatNumber(income);
  expenseTotal.textContent = formatNumber(expense);
  balanceAmount.textContent = formatNumber(income - expense);
}

function formatNumber(n){ return Math.round(n).toLocaleString('en-US'); }
function formatDate(iso){
  const d = new Date(iso);
  return d.toLocaleDateString('fa-IR-u-nu-latn', { month: 'short', day: 'numeric' }) + ' · ' +
    d.toLocaleTimeString('fa-IR-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
}
function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

/* ---------- Load from Google Sheet ---------- */

async function loadTransactions(){
  if(!settings.sheetUrl){
    setStatus('Add your Google Sheet URL in settings (⚙️) to start syncing.', true);
    return;
  }
  try{
    const res = await fetch(settings.sheetUrl, { method: 'GET' });
    const rows = await res.json();
    transactions = rows.map(r => ({
      id: String(r.Id ?? r.id ?? ''),
      date: r.Date || r.date,
      type: (r.Type || r.type || '').toLowerCase(),
      amount: Number(r.Amount || r.amount) || 0,
      category: r.Category || r.category,
      subcategory: r.Subcategory || r.subcategory,
      person: r.Person || r.person,
      description: r.Description || r.description || '',
    })).reverse();
    renderTransactions();
    updateTotals();
  }catch(err){
    setStatus('Could not load data from the sheet.', true);
  }
}

refreshBtn.addEventListener('click', loadTransactions);

/* ---------- Monthly summary ---------- */

function jalaliMonth(dateStr){
  const d = new Date(dateStr);
  const keyFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', { year: 'numeric', month: '2-digit' });
  const parts = keyFmt.formatToParts(d);
  const year = parts.find(p => p.type === 'year').value;
  const month = parts.find(p => p.type === 'month').value;
  const label = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', { year: 'numeric', month: 'long' }).format(d);
  return { key: `${year}-${month}`, label };
}

function renderSummaryCatGroup(label, catMap, metaList){
  if(catMap.size === 0) return '';
  const rows = [...catMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, amount]) => {
      const meta = findMeta(metaList, name);
      return `<div class="summary-cat-row"><span class="summary-cat-name">${meta.emoji} ${escapeHtml(name)}</span><span class="summary-cat-amount">${formatNumber(amount)}</span></div>`;
    }).join('');
  return `<p class="summary-cat-group-label">${label}</p>${rows}`;
}

function renderSummary(){
  summaryList.innerHTML = '';
  const list = visibleTransactions();
  if(list.length === 0){
    const p = document.createElement('p');
    p.className = 'summary-empty';
    p.textContent = 'No entries yet.';
    summaryList.appendChild(p);
    return;
  }

  const months = new Map();
  list.forEach(tx => {
    const { key, label } = jalaliMonth(tx.date);
    if(!months.has(key)) months.set(key, { label, income: 0, expense: 0, incomeCats: new Map(), expenseCats: new Map(), txs: [] });
    const m = months.get(key);
    const amt = Number(tx.amount) || 0;
    if(tx.type === 'income'){
      m.income += amt;
      m.incomeCats.set(tx.category, (m.incomeCats.get(tx.category) || 0) + amt);
    } else {
      m.expense += amt;
      m.expenseCats.set(tx.category, (m.expenseCats.get(tx.category) || 0) + amt);
    }
    m.txs.push(tx);
  });

  [...months.keys()].sort().reverse().forEach(key => {
    const m = months.get(key);
    const net = m.income - m.expense;
    const catsHtml = renderSummaryCatGroup('Income', m.incomeCats, state.incomeCategories)
      + renderSummaryCatGroup('Expense', m.expenseCats, state.expenseCategories);
    const txCountLabel = `Show ${m.txs.length} transaction${m.txs.length === 1 ? '' : 's'}`;

    const card = document.createElement('div');
    card.className = 'summary-month';
    card.innerHTML = `
      <div class="summary-month-head">
        <span class="summary-month-title">${escapeHtml(m.label)}</span>
        <span class="summary-month-net ${net >= 0 ? 'positive' : 'negative'}">${net >= 0 ? '+' : '−'}${formatNumber(Math.abs(net))}</span>
      </div>
      <div class="summary-month-totals">
        <div class="split income">
          <span class="split-emoji">↗️</span>
          <span class="split-text"><span class="split-label">Income</span><span class="split-amount">${formatNumber(m.income)}</span></span>
        </div>
        <div class="split expense">
          <span class="split-emoji">↘️</span>
          <span class="split-text"><span class="split-label">Expense</span><span class="split-amount">${formatNumber(m.expense)}</span></span>
        </div>
      </div>
      <div class="summary-cats">${catsHtml}</div>
      <button type="button" class="summary-tx-toggle" data-show="${txCountLabel}" data-hide="Hide transactions">${txCountLabel}</button>
      <div class="summary-tx-list hidden">${m.txs.map(txRowHtml).join('')}</div>
    `;
    summaryList.appendChild(card);
  });
}

summaryBtn.addEventListener('click', () => { renderSummary(); summaryOverlay.classList.remove('hidden'); });
summaryClose.addEventListener('click', () => summaryOverlay.classList.add('hidden'));
summaryOverlay.addEventListener('click', (e) => { if(e.target === summaryOverlay) summaryOverlay.classList.add('hidden'); });
summaryList.addEventListener('click', (e) => {
  const btn = e.target.closest('.summary-tx-toggle');
  if(!btn) return;
  const wrap = btn.nextElementSibling;
  wrap.classList.toggle('hidden');
  btn.textContent = wrap.classList.contains('hidden') ? btn.dataset.show : btn.dataset.hide;
});

/* ---------- Init ---------- */

renderAll();
updateSubcategoryVisibility();
updateTotals();
if(settings.sheetUrl) loadTransactions();
else setStatus('Add your Google Sheet URL in settings (⚙️) to start syncing.', true);
