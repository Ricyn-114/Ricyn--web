# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Ricyn 的小站** — personal homepage with dynamic wallpapers, todo list, music player, weather display, daily quote, AI food recommendation, and website recommendations.

- **Frontend**: Vanilla HTML5 + CSS3 + JavaScript (no frameworks, no bundlers)
- **Backend**: Python FastAPI (weather API proxy, runs on port 8000)
- **Deployment**: 宝塔面板 + Nginx on CentOS server (47.239.227.74)
- **Single CSS file** (`code/style.css`) covers all pages

## Key Architecture

```
code/
├── index.html           # Main page — clock, quote, todo, music player, tools
├── food.html            # AI food recommendation chat ("嘉然今天吃什么")
├── history.html         # Task history (completed/pending with dates)
├── sites.html           # Website recommendations (3 categories)
├── app.py               # FastAPI — /api/weather proxy, /api/time, /api/health
├── style.css            # Global stylesheet (glassmorphism design)
├── bg.mp4 / bg2.mp4 / bg3.mp4  # Background video wallpapers
├── music/*.mp3          # Music player tracks
└── js/
    ├── core.js          # Main page logic (clock, weather fetch, todo CRUD, settings)
    ├── wallpaper.js     # Video wallpaper carousel (180s auto-switch)
    ├── music.js         # Music player with waveform canvas visualization
    ├── food.js          # DeepSeek API-driven food recommendation chat
    ├── history.js       # Task history page rendering
    └── sites.js         # Site cards rendering + IntersectionObserver scroll-spy
```

### Data Flow

- **Todos**: localStorage only (key `ricyn_todos`)
- **Weather**: Frontend → `/api/weather` → FastAPI → `whois.pconline.com.cn` (IP geolocation) + `wttr.in` (weather data)
- **Food chat**: Frontend → DeepSeek API directly (API key in `food.js`)
- **Wallpapers**: Local mp4 files, cycled by `wallpaper.js`
- **Music**: Local mp3 files, played via `<audio>` element with Web Audio API waveform

## Common Tasks

### Run FastAPI backend locally
```bash
cd code && python app.py
# Runs on http://0.0.0.0:8000
```

### Deploy to server
```bash
# SSH
ssh root@47.239.227.74

# Restart weather API service
systemctl restart weather-api

# View weather API logs
journalctl -u weather-api -f
```

### File paths on server
- Web root: `/www/wwwroot/91.com/` (index.html at this level)
- Static files: `/www/wwwroot/91.com/code/`
- Nginx extension config: `/www/server/panel/vhost/nginx/extension/91.com/weather-api.conf`
- Systemd service: `/etc/systemd/system/weather-api.service`

## Design System

- **Glassmorphism**: `rgba(255,255,255,0.06)` backgrounds, `backdrop-filter: blur(16px)`, `border: 1px solid rgba(255,255,255,0.08)`, `border-radius: 12px`
- **Accent color**: `#c4a0ff` (purple) used for hover states, active elements
- **Background**: Dark theme (`#0f0f12`) with video wallpaper overlay and 30% dark overlay
- **Typography**: `Inter` + `Noto Sans SC`, light font weights (300-500)

## Important Notes

- **Weather API requires backend proxy** — pconline.com.cn uses GBK encoding (decode manually), wttr.in is accessible from Chinese servers but not from Chinese browsers directly
- **No Hot Reload** — edit files and refresh browser
- **No package.json / bundler** — pure vanilla JS, script tags load from `js/` directory
- Server has **1.8GB RAM** — video compression should use `-preset ultrafast` and 1080p scaling

# 注意事项

- 每次跟我对话时，每句话的结尾都要加"喵~"喵~
- 注意是每句话都要加，不是只有最后一句话喵~