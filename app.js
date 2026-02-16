const STORAGE_KEY = 'supply-chain-inventory-v1';

const STATUS_FLOW = [
  { key: 'ordered', label: 'Ordered', color: '#1d4ed8' },
  { key: 'received', label: 'Received', color: '#059669' },
  { key: 'in_inspection', label: 'In Inspection', color: '#d97706' },
  { key: 'available', label: 'Available', color: '#7c3aed' },
  { key: 'used', label: 'Used', color: '#374151' },
  { key: 'quarantined', label: 'Quarantined', color: '#dc2626' },
  { key: 'disposed', label: 'Disposed', color: '#111827' }
];

const form = document.querySelector('#inventory-form');
const statusSelect = document.querySelector('#status');
const filterSelect = document.querySelector('#status-filter');
const body = document.querySelector('#inventory-body');
const summary = document.querySelector('#summary');
const historyList = document.querySelector('#history-list');
const clearDataButton = document.querySelector('#clear-data');
const rowTemplate = document.querySelector('#row-template');

let state = loadState();

init();

function init() {
  populateStatusOptions(statusSelect, false);
  populateStatusOptions(filterSelect, true);

  form.addEventListener('submit', handleAddBatch);
  filterSelect.addEventListener('change', render);
  clearDataButton.addEventListener('click', clearData);

  render();
}

function populateStatusOptions(selectElement, includeAllOption) {
  selectElement.innerHTML = '';

  if (includeAllOption) {
    const option = document.createElement('option');
    option.value = 'all';
    option.textContent = 'All statuses';
    selectElement.append(option);
  }

  for (const status of STATUS_FLOW) {
    const option = document.createElement('option');
    option.value = status.key;
    option.textContent = status.label;
    selectElement.append(option);
  }
}

function handleAddBatch(event) {
  event.preventDefault();

  const batch = {
    id: crypto.randomUUID().slice(0, 8).toUpperCase(),
    itemName: document.querySelector('#item-name').value.trim(),
    sku: document.querySelector('#sku').value.trim(),
    quantity: Number(document.querySelector('#quantity').value),
    unit: document.querySelector('#unit').value.trim(),
    supplier: document.querySelector('#supplier').value.trim() || 'N/A',
    status: statusSelect.value,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  state.items.unshift(batch);
  state.history.unshift({
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    text: `Created batch ${batch.id} (${batch.itemName}) with status ${toStatusLabel(batch.status)}.`
  });

  saveState();
  form.reset();
  statusSelect.value = STATUS_FLOW[0].key;
  render();
}

function render() {
  const filterValue = filterSelect.value || 'all';
  const filteredItems =
    filterValue === 'all'
      ? state.items
      : state.items.filter((item) => item.status === filterValue);

  renderSummary();
  renderTable(filteredItems);
  renderHistory();
}

function renderSummary() {
  const counts = STATUS_FLOW.map((status) => ({
    ...status,
    count: state.items.filter((item) => item.status === status.key).length
  }));

  const total = state.items.length;
  summary.innerHTML = `<div class="chip"><strong>Total:</strong> ${total}</div>`;

  for (const entry of counts) {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.innerHTML = `<strong>${entry.label}:</strong> ${entry.count}`;
    summary.append(chip);
  }
}

function renderTable(items) {
  body.innerHTML = '';

  if (!items.length) {
    body.innerHTML = '<tr><td colspan="8" class="muted">No inventory batches found.</td></tr>';
    return;
  }

  for (const item of items) {
    const row = rowTemplate.content.firstElementChild.cloneNode(true);
    row.querySelector('.batch-id').textContent = item.id;
    row.querySelector('.item-name').textContent = item.itemName;
    row.querySelector('.sku').textContent = item.sku;
    row.querySelector('.qty').textContent = `${item.quantity} ${item.unit}`;
    row.querySelector('.supplier').textContent = item.supplier;
    row.querySelector('.updated').textContent = formatDate(item.updatedAt);
    row.querySelector('.status').append(statusPill(item.status));

    const actionContainer = row.querySelector('.actions');
    const actionBar = document.createElement('div');
    actionBar.className = 'actions-bar';

    for (const status of STATUS_FLOW) {
      if (status.key === item.status) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = status.label;
      button.addEventListener('click', () => updateStatus(item.id, status.key));
      actionBar.append(button);
    }

    actionContainer.append(actionBar);
    body.append(row);
  }
}

function renderHistory() {
  historyList.innerHTML = '';
  const recentHistory = state.history.slice(0, 25);

  if (!recentHistory.length) {
    historyList.innerHTML = '<li class="muted">No status changes yet.</li>';
    return;
  }

  for (const entry of recentHistory) {
    const li = document.createElement('li');
    li.textContent = `${formatDate(entry.at)} — ${entry.text}`;
    historyList.append(li);
  }
}

function updateStatus(itemId, nextStatus) {
  const item = state.items.find((currentItem) => currentItem.id === itemId);
  if (!item || item.status === nextStatus) return;

  const oldStatus = item.status;
  item.status = nextStatus;
  item.updatedAt = new Date().toISOString();

  state.history.unshift({
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    text: `Batch ${item.id} moved from ${toStatusLabel(oldStatus)} to ${toStatusLabel(nextStatus)}.`
  });

  saveState();
  render();
}

function clearData() {
  const confirmed = window.confirm('Clear all inventory and history data?');
  if (!confirmed) return;

  state = { items: [], history: [] };
  saveState();
  render();
}

function statusPill(statusKey) {
  const status = STATUS_FLOW.find((entry) => entry.key === statusKey);
  const span = document.createElement('span');
  span.className = 'status-pill';
  span.textContent = status?.label ?? statusKey;
  span.style.color = status?.color ?? '#1f2937';
  return span;
}

function toStatusLabel(statusKey) {
  return STATUS_FLOW.find((entry) => entry.key === statusKey)?.label ?? statusKey;
}

function formatDate(isoTimestamp) {
  return new Date(isoTimestamp).toLocaleString();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return { items: [], history: [] };

  try {
    const parsed = JSON.parse(saved);
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      history: Array.isArray(parsed.history) ? parsed.history : []
    };
  } catch {
    return { items: [], history: [] };
  }
}
