'use strict';

// ===================== 壁纸轮播 =====================
const Wallpaper = (() => {
  const wallpapers = [
    { name: '光·对立2', file: 'bg2.mp4' },
    { name: '光·希翼', file: 'bg.mp4' },
    { name: '20s慢', file: 'bg3.mp4' },
  ];

  let current = 0;
  let timer = null;
  let loading = false;

  const video = document.getElementById('bgVideo');
  const prevBtn = document.getElementById('wpPrev');
  const nextBtn = document.getElementById('wpNext');

  if (!video || !prevBtn || !nextBtn) {
    console.warn('Wallpaper: elements not found');
    return {};
  }

  function switchWallpaper(index) {
    if (loading) return;
    if (index < 0) index = wallpapers.length - 1;
    if (index >= wallpapers.length) index = 0;
    if (index === current && video.src) return;

    loading = true;
    current = index;

    // 切换前清除旧视频
    video.pause();
    video.removeAttribute('src');
    video.load();

    // 设置新视频
    setTimeout(() => {
      video.src = wallpapers[current].file;
      video.currentTime = 0;
      video.play().then(() => {
        loading = false;
      }).catch((e) => {
        console.warn('Wallpaper play:', e.message);
        loading = false;
      });
    }, 50);
  }

  function next() { switchWallpaper(current + 1); }
  function prev() { switchWallpaper(current - 1); }

  function startAuto() {
    if (timer) clearInterval(timer);
    timer = setInterval(() => next(), 180000);
  }

  prevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    prev();
    startAuto();
  });
  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    next();
    startAuto();
  });

  // 加载第一张
  video.src = wallpapers[0].file;
  video.play().catch(() => {});
  startAuto();

  return { next, prev, switchWallpaper };
})();
