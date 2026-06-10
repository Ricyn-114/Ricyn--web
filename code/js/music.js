'use strict';

// ===================== 音乐播放器（多曲播放列表） =====================
const MusicPlayer = (() => {
  const playlist = [
    { title: 'Last丨Moment', artist: 'Arcaea Team', file: 'music/Arcaea_Team - Last丨Moment.mp3' },
    { title: 'Rain of Conflict in a Radiant Abyss', artist: 'Arcaea Team', file: 'music/Arcaea_Team - Rain of Conflict in a Radiant Abyss.mp3' },
    { title: 'ΛZALEA', artist: '麦克风雷', file: 'music/麦克风雷 - ak+q x onoken ΛZALEA.mp3' },
    { title: 'MC赵小六 弹舌', artist: '赵小六', file: 'music/song.mp3' },
  ];

  let currentTrack = 0;
  let repeatMode = 'all'; // 'all', 'one', 'off'

  const audio = document.getElementById('audioPlayer');
  const titleEl = document.getElementById('mpTitle');
  const artistEl = document.getElementById('mpArtist');
  const playBtn = document.getElementById('mpPlay');
  const prevBtn = document.getElementById('mpPrev');
  const nextBtn = document.getElementById('mpNext');
  const slider = document.getElementById('mpSlider');
  const volumeSlider = document.getElementById('mpVolume');
  const volIcon = document.querySelector('.mp-vol-icon');
  const timeEl = document.getElementById('mpTime');
  const canvas = document.getElementById('mpCanvas');
  const ctx = canvas.getContext('2d');
  const listBtn = document.getElementById('mpListBtn');
  const repeatBtn = document.getElementById('mpRepeatBtn');
  const playlistEl = document.getElementById('mpPlaylist');
  const playlistBody = document.getElementById('mpPlaylistBody');

  let audioCtx = null;
  let analyser = null;
  let isPlaying = false;
  let animId = null;
  let isSeeking = false;

  // ---------- Canvas 自适应 ----------
  function resizeCanvas() {
    const wrap = canvas.parentElement;
    canvas.width = wrap.clientWidth || 800;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // ---------- 加载歌曲 ----------
  function loadTrack(index) {
    currentTrack = index;
    const track = playlist[index];
    audio.src = track.file;
    titleEl.textContent = track.title;
    artistEl.textContent = track.artist;
    audio.load();
    renderPlaylist();
  }

  // ---------- 播放控制 ----------
  function initAudio() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    try {
      const src = audioCtx.createMediaElementSource(audio);
      src.connect(analyser);
      analyser.connect(audioCtx.destination);
    } catch (e) {
      console.warn('Audio already connected');
    }
    startWaveform();
  }

  function togglePlay() {
    if (isPlaying) {
      audio.pause();
      playBtn.textContent = '▶';
      isPlaying = false;
      return;
    }
    initAudio();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    audio.play().then(() => {
      playBtn.textContent = '⏸';
      isPlaying = true;
    }).catch(() => { playBtn.textContent = '▶'; });
  }

  function nextTrack() {
    if (repeatMode === 'one') {
      audio.currentTime = 0;
      if (isPlaying) audio.play().catch(() => {});
      return;
    }
    if (repeatMode === 'off' && currentTrack >= playlist.length - 1) {
      isPlaying = false;
      playBtn.textContent = '▶';
      return;
    }
    currentTrack = (currentTrack + 1) % playlist.length;
    loadTrack(currentTrack);
    if (isPlaying) {
      initAudio();
      if (audioCtx?.state === 'suspended') audioCtx.resume();
      audio.play().then(() => { playBtn.textContent = '⏸'; }).catch(() => {});
    }
  }

  function prevTrack() {
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    currentTrack = (currentTrack - 1 + playlist.length) % playlist.length;
    loadTrack(currentTrack);
    if (isPlaying) {
      initAudio();
      if (audioCtx?.state === 'suspended') audioCtx.resume();
      audio.play().then(() => { playBtn.textContent = '⏸'; }).catch(() => {});
    }
  }

  // ---------- 时间/进度 ----------
  function formatTime(sec) {
    if (isNaN(sec)) return '00:00';
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(Math.floor(sec % 60)).padStart(2, '0');
  }

  function updateProgress() {
    timeEl.textContent = formatTime(audio.currentTime) + ' / ' + formatTime(audio.duration);
    if (!isSeeking && audio.duration) slider.value = (audio.currentTime / audio.duration * 100);
  }

  // ---------- 波形图 ----------
  function startWaveform() {
    if (animId) return;
    function draw() {
      animId = requestAnimationFrame(draw);
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (!analyser || !isPlaying) {
        ctx.fillStyle = 'rgba(196,160,255,0.08)';
        ctx.fillRect(0, h / 2 - 1, w, 2);
        return;
      }
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      const bars = Math.min(analyser.frequencyBinCount, Math.floor(w / 3));
      const bw = w / bars;
      ctx.fillStyle = '#c4a0ff';
      for (let i = 0; i < bars; i++) {
        const val = data[i] / 255;
        const bh = Math.max(1, val * h);
        ctx.globalAlpha = 0.3 + val * 0.7;
        ctx.fillRect(i * bw, h - bh, bw - 0.5, bh);
      }
      ctx.globalAlpha = 1;
    }
    draw();
  }

  // ---------- 播放列表 ----------
  function renderPlaylist() {
    playlistBody.innerHTML = '';
    playlist.forEach((track, i) => {
      const item = document.createElement('div');
      item.className = 'mp-playlist-item' + (i === currentTrack ? ' active' : '');
      item.innerHTML = `
        <span class="pl-indicator"></span>
        <span class="pl-title">${track.title}</span>
        <span class="pl-artist">${track.artist}</span>
      `;
      item.addEventListener('click', () => {
        if (i === currentTrack) { playlistEl.classList.remove('open'); return; }
        loadTrack(i);
        if (isPlaying) {
          initAudio();
          if (audioCtx?.state === 'suspended') audioCtx.resume();
          audio.play().then(() => { playBtn.textContent = '⏸'; }).catch(() => {});
        } else {
          togglePlay();
        }
        playlistEl.classList.remove('open');
      });
      playlistBody.appendChild(item);
    });
  }

  // 播放列表展开/收起
  listBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    playlistEl.classList.toggle('open');
  });
  document.addEventListener('click', (e) => {
    if (!playlistEl.contains(e.target) && e.target !== listBtn) {
      playlistEl.classList.remove('open');
    }
  });

  // 循环模式切换
  function updateRepeatBtn() {
    const icons = { all: '🔁', one: '🔂', off: '➡️' };
    const titles = { all: '列表循环', one: '单曲循环', off: '不循环' };
    repeatBtn.textContent = icons[repeatMode] || '🔁';
    repeatBtn.title = titles[repeatMode] || '列表循环';
    repeatBtn.style.opacity = repeatMode === 'off' ? '0.4' : '1';
  }
  repeatBtn.addEventListener('click', () => {
    const modes = ['all', 'one', 'off'];
    const idx = modes.indexOf(repeatMode);
    repeatMode = modes[(idx + 1) % modes.length];
    updateRepeatBtn();
  });
  updateRepeatBtn();

  // ---------- 音量 ----------
  audio.volume = volumeSlider.value / 100;
  volumeSlider.addEventListener('input', () => {
    const v = volumeSlider.value / 100;
    audio.volume = v;
    volIcon.textContent = v === 0 ? '🔇' : v < 0.3 ? '🔈' : v < 0.7 ? '🔉' : '🔊';
  });

  // ---------- 事件绑定 ----------
  playBtn.addEventListener('click', togglePlay);
  prevBtn.addEventListener('click', prevTrack);
  nextBtn.addEventListener('click', nextTrack);
  document.querySelector('.mp-info').addEventListener('click', togglePlay);

  slider.addEventListener('input', () => {
    isSeeking = true;
    timeEl.textContent = formatTime(slider.value / 100 * (audio.duration || 0)) + ' / ' + formatTime(audio.duration);
  });
  slider.addEventListener('change', () => {
    if (audio.duration) audio.currentTime = slider.value / 100 * audio.duration;
    isSeeking = false;
  });

  audio.addEventListener('timeupdate', updateProgress);
  audio.addEventListener('loadedmetadata', updateProgress);
  audio.addEventListener('ended', nextTrack);
  audio.addEventListener('error', () => { titleEl.textContent = '加载失败'; artistEl.textContent = ''; });

  // ---------- 初始化 ----------
  loadTrack(0);
  renderPlaylist();

  // 进入页面自动播放
  initAudio();
  if (audioCtx?.state === 'suspended') audioCtx.resume();
  audio.play().then(() => {
    playBtn.textContent = '⏸';
    isPlaying = true;
  }).catch(() => {
    // 浏览器阻止自动播放，点击页面任意位置恢复
    const resume = () => {
      document.removeEventListener('click', resume);
      document.removeEventListener('touchstart', resume);
      initAudio();
      if (audioCtx?.state === 'suspended') audioCtx.resume();
      audio.play().then(() => {
        playBtn.textContent = '⏸';
        isPlaying = true;
      }).catch(() => {});
    };
    document.addEventListener('click', resume);
    document.addEventListener('touchstart', resume);
  });

  return { togglePlay, nextTrack, prevTrack };
})();
