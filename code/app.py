import json
import os
from urllib.parse import quote

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from datetime import datetime
import httpx
import uvicorn

app = FastAPI(title="Ricyn 的小站 API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/time")
async def get_time():
    """获取当前服务器时间"""
    now = datetime.now()
    return {
        "datetime": now.isoformat(),
        "date": now.strftime("%Y-%m-%d"),
        "time": now.strftime("%H:%M:%S"),
        "weekday": now.weekday(),
    }

@app.get("/api/health")
async def health_check():
    """健康检查"""
    return {"status": "ok"}

@app.get("/api/weather")
async def get_weather(request: Request):
    """获取访客 IP 所在城市的实时天气（后端代理，绕过前端跨域限制）"""
    # 获取客户端真实 IP（Nginx 反向代理时读取请求头）
    forwarded = request.headers.get("X-Forwarded-For", "")
    real_ip = request.headers.get("X-Real-IP", "")
    client_ip = forwarded.split(",")[0].strip() or real_ip or request.client.host

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            # 1. IP 定位获取城市（使用国内 pconline，无需 API Key）
            loc_res = await client.get(
                "https://whois.pconline.com.cn/ipJson.jsp",
                params={"json": "true", "ip": client_ip},
                headers={"User-Agent": "Mozilla/5.0"},
            )
            # pconline 返回 GBK 编码，需手动解码
            raw = loc_res.content
            try:
                text = raw.decode("gbk")
            except UnicodeDecodeError:
                text = raw.decode("utf-8", errors="replace")
            loc_data = json.loads(text)
            city = loc_data.get("city") or loc_data.get("pro") or "大连"

            # 2. 获取天气数据（wttr.in 免费，无需 API Key）
            wtr_res = await client.get(
                f"https://wttr.in/{quote(city)}?format=j1&lang=zh",
                headers={"User-Agent": "Ricyn-Weather/1.0"},
            )
            wtr_data = wtr_res.json()
            cur = wtr_data["current_condition"][0]

            return {
                "city": city,
                "temp": cur["temp_C"],
                "desc": cur["weatherDesc"][0]["value"],
                "wind": cur["windspeedKmph"],
                "windDir": cur["winddir16Point"],
            }
    except Exception as e:
        return JSONResponse(
            {"error": f"天气服务暂不可用：{str(e)}"}, status_code=502
        )


@app.post("/api/ai/recommend")
async def ai_recommend():
    """AI 推荐接口（预留，后续对接）"""
    return {"message": "AI recommend endpoint - coming soon"}

@app.post("/api/ai/chat")
async def ai_chat(request: Request):
    """代理 DeepSeek API 调用，避免前端暴露 API Key"""
    body = await request.json()
    messages = body.get("messages", [])

    api_key = os.environ.get("DEEPSEEK_API_KEY")
    if not api_key:
        return JSONResponse({"error": "服务器未配置 DeepSeek API Key"}, status_code=500)

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                "https://api.deepseek.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "deepseek-chat",
                    "messages": messages,
                    "temperature": 0.8,
                },
            )
            if not resp.is_success:
                err_text = await resp.aread()
                return JSONResponse(
                    {"error": f"AI 服务错误 ({resp.status_code})"},
                    status_code=resp.status_code,
                )
            return resp.json()
    except Exception as e:
        return JSONResponse({"error": f"AI 服务不可用: {str(e)}"}, status_code=502)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
