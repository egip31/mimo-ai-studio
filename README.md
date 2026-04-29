# MiMo AI Studio v2.0

> A **premium, full-featured AI workspace** powered by **Xiaomi MiMo** — combining intelligent chat, text-to-speech synthesis, custom voice design, document summarization, and much more in one unified web application.

![Python](https://img.shields.io/badge/Python-3.11+-blue?logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green?logo=fastapi)
![MiMo](https://img.shields.io/badge/Xiaomi-MiMo%20V2.5-orange)
![License](https://img.shields.io/badge/License-MIT-yellow)
![Version](https://img.shields.io/badge/Version-2.0-purple)

---

## What's New in v2.0

- **Dark/Light Theme** — Smooth theme switching with system preference support
- **Conversation History** — Auto-saved chat history with search, powered by localStorage
- **Prompt Templates Library** — 20+ categorized prompt templates (Coding, Writing, Productivity, Learning)
- **AI Personas** — 8 unique AI personalities (Developer, Creative Writer, Teacher, Analyst, etc.)
- **Image Upload** — Multimodal chat support with MiMo V2 Omni (send images!)
- **Voice Input** — Speech-to-text using Web Speech API
- **Export Chat** — Export conversations as Markdown, JSON, or Plain Text
- **Code Copy Buttons** — One-click copy for all code blocks
- **Message Actions** — Copy, regenerate, or delete individual messages
- **Toast Notifications** — Beautiful, non-intrusive notification system (no more alerts!)
- **Keyboard Shortcuts** — Power-user shortcuts (Ctrl+/, Ctrl+N, Ctrl+B, Alt+1-4, etc.)
- **Token Usage Tracking** — Real-time token counter in the header
- **Premium UI/UX** — Redesigned with glassmorphism, smooth animations, and micro-interactions
- **Responsive Design** — Works beautifully on mobile, tablet, and desktop

---

## Features

### AI Chat
- Real-time streaming conversations with MiMo's flagship models
- Support for **MiMo V2.5 Pro** (reasoning), **V2.5** (balanced), **V2.5 Flash** (fast), and **V2 Omni** (multimodal)
- Adjustable temperature, max tokens via slider controls
- Markdown rendering with code syntax highlighting & copy buttons
- Image upload for multimodal conversations
- Conversation history with auto-save and search
- AI Personas for customized responses
- Export conversations in multiple formats

### Text-to-Speech (TTS)
- Convert any text to natural, expressive speech using **MiMo V2.5 TTS**
- 10 built-in high-quality voices (Chloe, Daniel, Emily, James, Luna, etc.)
- Style control via natural language prompts (e.g., "cheerful and energetic tone")
- Audio playback and download in WAV format

### Voice Design
- Create entirely custom voices from text descriptions — no presets required
- Powered by **MiMo V2.5 TTS VoiceDesign** model
- Describe any voice character (accent, tone, speed, emotion) and generate speech
- Perfect for content creators, podcasters, and accessibility tools

### Document Summarization
- Paste any article, document, or long text for AI-powered summarization
- Key point extraction with structured markdown output
- Multi-language support (English, Chinese, Indonesian, Japanese, Korean, Spanish)
- Powered by MiMo's fast inference models

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| Backend   | **FastAPI** (Python 3.11+) |
| Frontend  | **Vanilla HTML/CSS/JS** (zero framework dependencies) |
| AI Engine | **Xiaomi MiMo V2.5** via OpenAI-compatible API |
| Streaming | Server-Sent Events (SSE) |
| TTS       | MiMo V2.5 TTS, V2.5 TTS VoiceDesign |
| Storage   | localStorage (conversations, preferences) |
| Theming   | CSS Custom Properties (dark/light mode) |

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                Browser (Frontend v2.0)               │
│  ┌──────────────────────────────────────────────┐   │
│  │  Dark/Light Theme · Toast Notifications      │   │
│  │  Keyboard Shortcuts · Responsive Design      │   │
│  ├──────┬───────┬───────┬────────┬──────────┤   │
│  │ Chat │  TTS  │ Voice │ Summar.│ Templates│   │
│  │ +Img │       │Design │        │ Personas │   │
│  └──┬───┘ └──┬──┘ └──┬──┘ └──┬───┘ └────┬───┘   │
│     │    SSE/REST     │       │          │        │
│  ┌──┴────────────────────────────────────────┐   │
│  │      localStorage (History, Settings)      │   │
│  └────────────────────────────────────────────┘   │
└─────┼────────┼────────┼─────────┼────────────────┘
      │        │        │         │
┌─────┼────────┼────────┼─────────┼────────────────┐
│     ▼        ▼        ▼         ▼                │
│         FastAPI Backend (Python 3.11+)            │
│  ┌────────────────────────────────────────────┐  │
│  │   /api/chat · /api/chat/multimodal         │  │
│  │   /api/tts · /api/voice-design             │  │
│  │   /api/summarize · /api/templates          │  │
│  │   /api/personas · /api/models              │  │
│  └─────────────┬──────────────────────────────┘  │
└────────────────┼─────────────────────────────────┘
                 │ HTTPS
┌────────────────┼─────────────────────────────────┐
│                ▼                                 │
│     Xiaomi MiMo API Platform                     │
│   api.xiaomimimo.com/v1                          │
│                                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐        │
│  │V2.5 Pro  │ │V2.5 TTS  │ │V2 Omni   │        │
│  │V2.5 Flash│ │VoiceDesn.│ │Multimodal│        │
│  └──────────┘ └──────────┘ └──────────┘        │
└──────────────────────────────────────────────────┘
```

---

## Quick Start

### Prerequisites
- Python 3.11+
- A [Xiaomi MiMo API Key](https://platform.xiaomimimo.com) (free tier available)

### Installation

```bash
# Clone the repository
git clone https://github.com/egip31/mimo-ai-studio.git
cd mimo-ai-studio

# Install dependencies
pip install -r backend/requirements.txt

# Set your API key (optional — can also be entered in the web UI)
cp .env.example backend/.env
# Edit backend/.env and add your MIMO_API_KEY

# Start the server
cd backend
uvicorn main:app --reload --port 8000
```

Open http://localhost:8000 in your browser.

### Docker

```bash
docker build -t mimo-ai-studio .
docker run -p 8000:8000 -e MIMO_API_KEY=your_key mimo-ai-studio
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/models` | List available models and voices |
| `GET`  | `/api/templates` | Get prompt template library |
| `GET`  | `/api/personas` | Get AI persona configurations |
| `POST` | `/api/chat` | Chat completion (streaming SSE) |
| `POST` | `/api/chat/multimodal` | Multimodal chat with image upload |
| `POST` | `/api/tts` | Text-to-Speech synthesis |
| `POST` | `/api/voice-design` | Custom voice generation |
| `POST` | `/api/summarize` | Text summarization |

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + /` | Show keyboard shortcuts |
| `Ctrl + N` | New chat |
| `Ctrl + B` | Toggle sidebar |
| `Ctrl + K` | Focus API key input |
| `Ctrl + Shift + L` | Toggle dark/light theme |
| `Ctrl + Shift + E` | Export chat |
| `Alt + 1-4` | Switch tabs |
| `Enter` | Send message |
| `Shift + Enter` | New line in message |
| `Escape` | Close modals |

---

## Models Used

| Model | Purpose | Key Strength |
|-------|---------|-------------|
| `mimo-v2.5-pro` | Chat & reasoning | Deep logical reasoning, code generation |
| `mimo-v2.5` | General chat | Balanced performance and speed |
| `mimo-v2.5-flash` | Summarization | Ultra-fast inference, cost-efficient |
| `mimo-v2-omni` | Multimodal | Text + image understanding |
| `mimo-v2.5-tts` | Speech synthesis | 10 high-quality built-in voices |
| `mimo-v2.5-tts-voicedesign` | Voice design | Custom voices from text descriptions |

---

## Use Cases

- **Developers**: Integrate MiMo into coding workflows — code review, debugging, architecture planning
- **Content Creators**: Generate voiceovers, podcasts, and narration with custom voices
- **Students & Researchers**: Summarize papers, generate study guides, explain concepts
- **Business Professionals**: Draft emails, create presentations, analyze data
- **Language Learners**: Practice conversations with multilingual AI, get translations

---

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  Made with ❤️ using <strong>Xiaomi MiMo AI</strong>
</p>
