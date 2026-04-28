"""MiMo AI Studio — Backend API powered by Xiaomi MiMo."""

import base64
import json
from typing import Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from openai import OpenAI
from pydantic import BaseModel

from config import (
    BUILTIN_VOICES,
    CHAT_MODELS,
    MIMO_API_KEY,
    MIMO_BASE_URL,
    TTS_MODELS,
)

app = FastAPI(title="MiMo AI Studio", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_client(api_key: Optional[str] = None) -> OpenAI:
    key = api_key or MIMO_API_KEY
    if not key:
        raise HTTPException(status_code=400, detail="API key is required. Set MIMO_API_KEY or pass it in the request.")
    return OpenAI(api_key=key, base_url=MIMO_BASE_URL)


# ── Models & Config ──────────────────────────────────────────────────────────


class ModelsResponse(BaseModel):
    chat_models: dict[str, str]
    tts_models: dict[str, str]
    builtin_voices: list[str]


@app.get("/api/models", response_model=ModelsResponse)
async def list_models():
    return ModelsResponse(
        chat_models=CHAT_MODELS,
        tts_models=TTS_MODELS,
        builtin_voices=BUILTIN_VOICES,
    )


# ── Chat ─────────────────────────────────────────────────────────────────────


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    model: str = "mimo-v2.5-pro"
    messages: list[ChatMessage]
    temperature: float = 0.7
    max_tokens: int = 2048
    stream: bool = True
    api_key: Optional[str] = None


@app.post("/api/chat")
async def chat(req: ChatRequest):
    client = get_client(req.api_key)
    messages = [{"role": m.role, "content": m.content} for m in req.messages]

    if not any(m["role"] == "system" for m in messages):
        messages.insert(0, {
            "role": "system",
            "content": "You are MiMo, an AI assistant developed by Xiaomi. You are helpful, harmless, and honest.",
        })

    if req.stream:
        def generate():
            stream = client.chat.completions.create(
                model=req.model,
                messages=messages,
                temperature=req.temperature,
                max_completion_tokens=req.max_tokens,
                stream=True,
            )
            for chunk in stream:
                if chunk.choices and chunk.choices[0].delta.content:
                    data = json.dumps({"content": chunk.choices[0].delta.content})
                    yield f"data: {data}\n\n"
            yield "data: [DONE]\n\n"

        return StreamingResponse(generate(), media_type="text/event-stream")

    completion = client.chat.completions.create(
        model=req.model,
        messages=messages,
        temperature=req.temperature,
        max_completion_tokens=req.max_tokens,
        stream=False,
    )
    return {
        "content": completion.choices[0].message.content,
        "usage": {
            "prompt_tokens": completion.usage.prompt_tokens,
            "completion_tokens": completion.usage.completion_tokens,
            "total_tokens": completion.usage.total_tokens,
        },
    }


# ── Text-to-Speech ───────────────────────────────────────────────────────────


class TTSRequest(BaseModel):
    text: str
    voice: str = "Chloe"
    style_prompt: str = ""
    model: str = "mimo-v2.5-tts"
    format: str = "wav"
    api_key: Optional[str] = None


@app.post("/api/tts")
async def text_to_speech(req: TTSRequest):
    client = get_client(req.api_key)

    messages = []

    if req.style_prompt:
        messages.append({"role": "user", "content": req.style_prompt})

    messages.append({"role": "assistant", "content": req.text})

    kwargs = dict(
        model=req.model,
        messages=messages,
        audio={"format": req.format},
    )

    if req.model == "mimo-v2.5-tts":
        kwargs["audio"]["voice"] = req.voice

    completion = client.chat.completions.create(**kwargs)
    message = completion.choices[0].message
    audio_bytes = base64.b64decode(message.audio.data)

    return StreamingResponse(
        iter([audio_bytes]),
        media_type=f"audio/{req.format}",
        headers={"Content-Disposition": f"attachment; filename=mimo_speech.{req.format}"},
    )


# ── Summarize ────────────────────────────────────────────────────────────────


class SummarizeRequest(BaseModel):
    text: str
    model: str = "mimo-v2.5-flash"
    language: str = "english"
    api_key: Optional[str] = None


@app.post("/api/summarize")
async def summarize(req: SummarizeRequest):
    client = get_client(req.api_key)

    completion = client.chat.completions.create(
        model=req.model,
        messages=[
            {
                "role": "system",
                "content": f"You are a professional summarizer. Summarize the following text concisely in {req.language}. "
                "Provide key points and a brief overview. Use markdown formatting.",
            },
            {"role": "user", "content": req.text},
        ],
        temperature=0.3,
        max_completion_tokens=1024,
    )
    return {"summary": completion.choices[0].message.content}


# ── Voice Design ─────────────────────────────────────────────────────────────


class VoiceDesignRequest(BaseModel):
    voice_description: str
    text: str
    format: str = "wav"
    api_key: Optional[str] = None


@app.post("/api/voice-design")
async def voice_design(req: VoiceDesignRequest):
    client = get_client(req.api_key)

    completion = client.chat.completions.create(
        model="mimo-v2.5-tts-voicedesign",
        messages=[
            {"role": "user", "content": req.voice_description},
            {"role": "assistant", "content": req.text},
        ],
        audio={"format": req.format},
    )
    message = completion.choices[0].message
    audio_bytes = base64.b64decode(message.audio.data)

    return StreamingResponse(
        iter([audio_bytes]),
        media_type=f"audio/{req.format}",
        headers={"Content-Disposition": f"attachment; filename=mimo_voice_design.{req.format}"},
    )


# ── Serve Frontend ───────────────────────────────────────────────────────────

app.mount("/static", StaticFiles(directory="../frontend/static"), name="static")


@app.get("/", response_class=HTMLResponse)
async def serve_frontend():
    with open("../frontend/index.html") as f:
        return HTMLResponse(content=f.read())
