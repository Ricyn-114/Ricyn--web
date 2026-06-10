'use strict';

// ===================== 嘉然今天吃什么 - AI 动态对话 =====================
const API_URL = '/api/ai/chat';

const chat = document.getElementById('foodChat');
const optionsEl = document.getElementById('foodOptions');

let convHistory = [];
let round = 0;
const MAX_ROUNDS = 3;

// ---------- 安全 DOM 创建（避免 XSS） ----------

function createMsgEl(role, bubbleContent) {
  const div = document.createElement('div');
  div.className = `food-msg ${role}-msg`;

  const avatar = document.createElement('div');
  avatar.className = 'food-avatar';
  avatar.textContent = role === 'ai' ? '嘉然' : '我';

  const bubble = document.createElement('div');
  bubble.className = 'food-bubble';
  if (typeof bubbleContent === 'string') {
    bubble.textContent = bubbleContent;
  } else {
    bubble.appendChild(bubbleContent);
  }

  div.appendChild(avatar);
  div.appendChild(bubble);
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

function addAIMsg(text) {
  createMsgEl('ai', text);
}

function addUserMsg(text) {
  createMsgEl('user', text);
}

function showOptions(options) {
  optionsEl.innerHTML = '';
  options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.className = 'food-option';
    btn.textContent = opt;
    btn.addEventListener('click', () => {
      optionsEl.querySelectorAll('.food-option').forEach(b => b.style.pointerEvents = 'none');
      handleChoice(opt);
    });
    optionsEl.appendChild(btn);
  });
}

function showLoading() {
  const div = document.createElement('div');
  div.className = 'food-msg ai-msg';
  div.id = 'foodLoading';

  const avatar = document.createElement('div');
  avatar.className = 'food-avatar';
  avatar.textContent = '嘉然';

  const bubble = document.createElement('div');
  bubble.className = 'food-bubble';
  bubble.style.color = 'rgba(255,255,255,0.4)';
  bubble.textContent = '思考中...';

  div.appendChild(avatar);
  div.appendChild(bubble);
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

function removeLoading() {
  const el = document.getElementById('foodLoading');
  if (el) el.remove();
}

function showResult(dishes) {
  const container = document.createElement('div');
  container.className = 'food-result';

  const heading = document.createElement('h3');
  heading.textContent = '✨ 我推荐你吃这些 ✨';
  container.appendChild(heading);

  dishes.forEach(d => {
    const card = document.createElement('div');
    card.className = 'food-result-card';

    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = d.name || '';
    card.appendChild(name);

    if (d.desc) {
      const desc = document.createElement('div');
      desc.className = 'desc';
      desc.textContent = d.desc;
      card.appendChild(desc);
    }

    container.appendChild(card);
  });

  const footer = document.createElement('div');
  footer.style.cssText = 'margin-top:12px;font-size:13px;color:rgba(255,255,255,0.4);';
  footer.textContent = '吃得开心呀~ 下次再来找我！💜';
  container.appendChild(footer);

  createMsgEl('ai', container);
}

// ---------- AI 调用（后端代理，Key 在服务端） ----------

async function callAI(messages) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `AI 请求失败 (${res.status})`);
  }
  const body = await res.json();
  const content = body.choices?.[0]?.message?.content;
  if (!content) throw new Error('AI 返回为空');
  return content;
}

// ---------- 流程 ----------

async function startConversation() {
  const systemPrompt = `你叫嘉然，是一个活泼可爱的美食推荐助手。你要通过对话了解用户想吃什么。

规则：
1. 每次只问一个问题，给出 4 个选项让用户选择
2. 用 JSON 格式回复：{"msg": "你的话", "options": ["选项1", "选项2", "选项3", "选项4"]}
3. 第 1 轮：问想吃什么类型
4. 第 2 轮：问预算或口味偏好
5. 第 3 轮：问完剩余信息
6. 第 ${MAX_ROUNDS} 轮后：不再问问题，直接推荐 1-3 道菜品，用 JSON 格式：{"dishes": [{"name": "菜名", "desc": "简短描述"}]}
7. 语气活泼可爱，用口语化的中文，适当加 emoji`;

  convHistory = [
    { role: 'system', content: systemPrompt },
  ];

  try {
    const reply = await callAI(convHistory);
    convHistory.push({ role: 'assistant', content: reply });
    processAIReply(reply);
  } catch (e) {
    addAIMsg(`抱歉，我好像掉线了... ${e.message}`);
  }
}

async function handleChoice(option) {
  addUserMsg(option);
  convHistory.push({ role: 'user', content: option });
  round++;

  if (round >= MAX_ROUNDS) {
    showLoading();
    try {
      const systemEnd = `根据前面的对话，直接推荐 1-3 道菜品。用 JSON 格式回复：{"dishes": [{"name": "菜名", "desc": "简短描述"}]}`;
      const reply = await callAI([
        { role: 'system', content: systemEnd },
        ...convHistory.slice(1),
      ]);
      removeLoading();
      convHistory.push({ role: 'assistant', content: reply });
      processDishesReply(reply);
    } catch (e) {
      removeLoading();
      addAIMsg(`推荐失败了... ${e.message}`);
    }
    return;
  }

  showLoading();
  try {
    const reply = await callAI(convHistory);
    removeLoading();
    convHistory.push({ role: 'assistant', content: reply });
    processAIReply(reply);
  } catch (e) {
    removeLoading();
    addAIMsg(`出错了... ${e.message}`);
  }
}

function processAIReply(text) {
  try {
    const parsed = JSON.parse(text);
    if (parsed.msg && parsed.options) {
      addAIMsg(parsed.msg);
      showOptions(parsed.options);
    } else if (parsed.dishes) {
      showResult(parsed.dishes);
    }
  } catch {
    addAIMsg(text);
  }
}

function processDishesReply(text) {
  try {
    const parsed = JSON.parse(text);
    if (parsed.dishes) {
      showResult(parsed.dishes);
    }
  } catch {
    addAIMsg(text);
  }
}

// ---------- 启动 ----------

startConversation();
