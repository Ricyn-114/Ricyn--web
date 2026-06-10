'use strict';

// ===================== 1. 实时时钟 =====================
const DAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  document.getElementById('clockDisplay').textContent = `${hh}:${mm}:${ss}`;
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const w = DAY_NAMES[now.getDay()];
  document.getElementById('dateDisplay').textContent = `${y} 年 ${m} 月 ${d} 日 星期${w}`;
}
updateClock();
setInterval(updateClock, 1000);

// ===================== 2. 实时天气 =====================
async function fetchWeather() {
  const el = document.getElementById('weatherDisplay');
  try {
    const res = await fetch('/api/weather');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    const windDesc = data.windDir ? `${data.windDir} ${data.wind}级` : `${data.wind}级`;
    el.textContent = `${data.city} · ${data.desc} ${data.temp}℃ ${windDesc}`;
  } catch {
    el.textContent = '天气获取失败';
  }
}
fetchWeather();

// ===================== 3. 每日金句 =====================
function setDailyQuote() {
  const idx = new Date().getDate() % QUOTES.length;
  const q = QUOTES[idx];
  document.getElementById('quoteText').textContent = q.text;
  document.getElementById('quoteAuthor').textContent = `—— ${q.author}`;
}
setDailyQuote();

// ===================== 4. 任务清单（LocalStorage + 截止日期） =====================
const STORAGE_KEY = 'ricyn_todos';

function loadTodos() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveTodos(todos) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch (e) {
    console.error('Failed to save todos:', e);
  }
}

function fmtDate(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function fmtFullDate(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

function renderTodos() {
  const todos = loadTodos();
  const list = document.getElementById('taskList');
  list.innerHTML = '';

  const pending = todos.filter(t => !t.done);
  pending.forEach((todo) => {
    const li = document.createElement('li');
    li.className = 'task-item';

    const check = document.createElement('div');
    check.className = 'task-check';
    check.addEventListener('click', () => toggleTodo(todo.id));

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = todo.text;

    const due = document.createElement('span');
    if (todo.dueDate) {
      const isOverdue = !todo.done && new Date(todo.dueDate) < new Date(new Date().toDateString());
      due.className = 'task-due' + (isOverdue ? ' overdue' : '');
      due.textContent = '📅 ' + fmtDate(todo.dueDate);
    }

    const del = document.createElement('button');
    del.className = 'task-del';
    del.textContent = '✕';
    del.addEventListener('click', () => deleteTodo(todo.id));

    li.appendChild(check);
    li.appendChild(text);
    if (todo.dueDate) li.appendChild(due);
    li.appendChild(del);
    list.appendChild(li);
  });

  // 统计
  const total = todos.length;
  const done = todos.filter(t => t.done).length;
  document.getElementById('taskStats').textContent = done > 0 ? `已完成 ${done}/${total}` : `共 ${total} 项`;
}

function addTodo() {
  const input = document.getElementById('taskInput');
  const dateInput = document.getElementById('taskDate');
  const text = input.value.trim();
  if (!text) return;

  const todos = loadTodos();
  todos.push({
    id: Date.now(),
    text,
    done: false,
    dueDate: dateInput.value || null,
    createdAt: new Date().toISOString(),
    completedAt: null,
  });
  saveTodos(todos);
  renderTodos();
  input.value = '';
  dateInput.value = '';
}

function toggleTodo(id) {
  const todos = loadTodos();
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  todo.done = !todo.done;
  todo.completedAt = todo.done ? new Date().toISOString() : null;
  saveTodos(todos);
  renderTodos();
}

function deleteTodo(id) {
  const todos = loadTodos();
  const idx = todos.findIndex(t => t.id === id);
  if (idx === -1) return;
  todos.splice(idx, 1);
  saveTodos(todos);
  renderTodos();
}

document.getElementById('taskInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTodo();
});
document.getElementById('taskDate').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTodo();
});

// 默认设置今天的日期
document.getElementById('taskDate').valueAsDate = new Date();

renderTodos();

// ===================== 5. 设置面板 =====================
function toggleCategory(id) {
  document.getElementById(id).classList.toggle('open');
}

const overlay = document.getElementById('settingsOverlay');
document.getElementById('settingsBtn').addEventListener('click', () => {
  overlay.classList.add('active');
});
document.getElementById('settingsBackdrop').addEventListener('click', () => {
  overlay.classList.remove('active');
});
document.getElementById('settingsClose').addEventListener('click', () => {
  overlay.classList.remove('active');
});

// ===================== 6. 工具按钮 =====================
function handleTool(type) {
  const map = { music: '音乐播放', food: '嘉然今天吃什么', sites: '网站推荐' };
  if (type === 'music') {
    if (typeof MusicPlayer !== 'undefined') {
      MusicPlayer.togglePlay();
    }
    return;
  }
  if (type === 'food') {
    window.location.href = 'food.html';
    return;
  }
  if (type === 'sites') {
    window.location.href = 'sites.html';
    return;
  }
  alert(`「${map[type] || type}」功能开发中，敬请期待！`);
}
