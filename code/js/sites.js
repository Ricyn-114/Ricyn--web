'use strict';

// ===================== 网站推荐数据 =====================
// localIcon: 填了就用本地原图标，不填走 API 加载
const SITES_DATA = {
  ai: [
    { name: 'DeepSeek', url: 'https://chat.deepseek.com', desc: '深度求索 AI 对话助手', localIcon: 'deepseek.png' },
    { name: '豆包', url: 'https://www.doubao.com', desc: '字节跳动 AI 智能助手', localIcon: 'doubao.png' },
    { name: 'Kimi', url: 'https://kimi.moonshot.cn', desc: '月之暗面 AI 长文本助理' },
    { name: '通义千问', url: 'https://tongyi.aliyun.com', desc: '阿里云 AI 大模型平台', localIcon: 'qianwen.png' },
    { name: '讯飞智文', url: 'https://zhiwen.xfyun.cn', desc: '科大讯飞 AI 写作助手' },
  ],
  platform: [
    { name: 'GitHub', url: 'https://github.com', desc: '全球最大的代码托管平台' },
    { name: 'Gitee', url: 'https://gitee.com', desc: '开源中国代码托管平台' },
    { name: 'LeetCode', url: 'https://leetcode.cn', desc: '程序员算法刷题平台' },
    { name: '稀土掘金', url: 'https://juejin.cn', desc: '技术社区与知识分享' },
    { name: '洛谷', url: 'https://www.luogu.com.cn', desc: 'OI / ACM 算法训练平台' },
    { name: '知乎', url: 'https://www.zhihu.com', desc: '中文问答社区' },
  ],
  tools: [
    { name: '123Apps', url: 'https://123apps.com', desc: '在线音视频文件处理工具' },
    { name: 'JSON.cn', url: 'https://www.json.cn', desc: 'JSON 在线解析与格式化' },
  ],
};

// ===================== Favicon 多源加载 =====================
// 加载顺序：本地图标(如果有) → api.iowen.cn → 网站自身 favicon.ico → 首字兜底
function loadFavicon(img) {
  const step = parseInt(img.dataset.step || '0');
  const domain = img.dataset.domain;

  // 构建后续重试 URL 列表
  const retryUrls = [];
  // 如果初始加载的是本地图标，第一步重试走 api
  if (img.dataset.localicon !== undefined) {
    retryUrls.push(`https://api.iowen.cn/favicon/${domain}.png`);
  }
  // 最后尝试网站自身的 favicon
  retryUrls.push(`https://${domain}/favicon.ico`);

  if (step < retryUrls.length) {
    img.dataset.step = String(step + 1);
    img.src = retryUrls[step];
  } else {
    // 全部失败，显示文字兜底
    img.style.display = 'none';
    const fallback = img.nextElementSibling;
    if (fallback) fallback.style.display = 'flex';
  }
}

// ===================== 渲染卡片 =====================
function renderSites() {
  for (const [cat, sites] of Object.entries(SITES_DATA)) {
    const grid = document.querySelector(`[data-category="${cat}"]`);
    if (!grid) continue;

    grid.innerHTML = sites.map(site => {
      const domain = new URL(site.url).hostname;
      const hasLocal = !!site.localIcon;
      // 有本地图标就用本地，否则走 api.iowen.cn 作为首次加载
      const initialSrc = hasLocal
        ? `ui-image/${site.localIcon}`
        : `https://api.iowen.cn/favicon/${domain}.png`;

      return `
        <a class="site-card" href="${site.url}" target="_blank" rel="noopener">
          <div class="site-card-icon">
            <img src="${initialSrc}"
                 alt="${site.name}"
                 loading="lazy"
                 data-domain="${domain}"
                 ${hasLocal ? 'data-localicon="1"' : ''}
                 data-step="0"
                 onerror="loadFavicon(this)">
            <span class="site-card-fallback">${site.name[0]}</span>
          </div>
          <div class="site-card-info">
            <div class="site-card-name">${site.name}</div>
            <div class="site-card-desc">${site.desc}</div>
          </div>
          <span class="site-card-btn">访问</span>
        </a>
      `;
    }).join('');
  }
}

// ===================== 滚动监听（左侧导航高亮） =====================
function initScrollSpy() {
  const sections = document.querySelectorAll('.sites-section');
  const navItems = document.querySelectorAll('.sites-nav-item');

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navItems.forEach(item => {
          item.classList.toggle('active', item.dataset.target === id);
        });
      }
    }
  }, {
    rootMargin: '-80px 0px -50% 0px',
  });

  sections.forEach(s => observer.observe(s));
}

renderSites();
initScrollSpy();
