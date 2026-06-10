'use strict';

const STORAGE_KEY = 'ricyn_todos';

function loadTodos() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function fmtDate(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
}

function fmtTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function render() {
  const todos = loadTodos();

  const doneTodos = todos.filter(t => t.done).sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
  const pendingTodos = todos.filter(t => !t.done).sort((a, b) => {
    if (a.dueDate && b.dueDate) return new Date(a.dueDate) - new Date(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  document.getElementById('doneCount').textContent = doneTodos.length;
  const doneList = document.getElementById('doneList');
  if (doneTodos.length === 0) {
    doneList.innerHTML = '<div class="history-empty">还没有完成的任务</div>';
  } else {
    doneList.innerHTML = doneTodos.map(t => `
      <div class="history-item done-item">
        <span class="text">${escapeHtml(t.text)}</span>
        <span class="meta">${t.dueDate ? '截止 ' + fmtDate(t.dueDate) : ''} · 完成 ${fmtDate(t.completedAt)} ${fmtTime(t.completedAt)}</span>
      </div>
    `).join('');
  }

  document.getElementById('pendingCount').textContent = pendingTodos.length;
  const pendingList = document.getElementById('pendingList');

  if (pendingTodos.length === 0) {
    pendingList.innerHTML = '<div class="history-empty">太棒了，所有任务都已完成！</div>';
  } else {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const overdueTodos = pendingTodos.filter(t => t.dueDate && new Date(t.dueDate) < today);
    const futureTodos = pendingTodos.filter(t => !t.dueDate || new Date(t.dueDate) >= today);

    let html = '';

    if (overdueTodos.length > 0) {
      html += '<div class="history-subtitle">已逾期</div>';
      html += overdueTodos.map(t => `
        <div class="history-item overdue-item">
          <span class="text">${escapeHtml(t.text)}</span>
          <span class="meta">逾期 ${fmtDate(t.dueDate)}</span>
        </div>
      `).join('');
      html += '<div class="history-divider"></div>';
    }

    if (futureTodos.length > 0) {
      html += '<div class="history-subtitle">待完成</div>';
      html += futureTodos.map(t => `
        <div class="history-item pending-item">
          <span class="text">${escapeHtml(t.text)}</span>
          <span class="meta">${t.dueDate ? '截止 ' + fmtDate(t.dueDate) : '无截止日期'}</span>
        </div>
      `).join('');
    }

    pendingList.innerHTML = html;
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

render();
