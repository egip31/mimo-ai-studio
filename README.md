# MiMo AI Studio

> A full-featured AI workspace powered by **Xiaomi MiMo** — combining intelligent chat, text-to-speech synthesis, custom voice design, and document summarization in one unified web application.

![Python](https://img.shields.io/badge/Python-3.11+-blue?logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green?logo=fastapi)
![MiMo](https://img.shields.io/badge/Xiaomi-MiMo%20V2.5-orange)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## Features

### AI Chat
- Real-time streaming conversations with MiMo's flagship models
- Support for **MiMo V2.5 Pro** (reasoning), **V2.5** (balanced), **V2.5 Flash** (fast), and **V2 Omni** (multimodal)
- Adjustable temperature, max tokens, and system prompts
- Markdown rendering with code syntax highlighting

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
| Frontend  | **Vanilla HTML/CSS/JS** (no framework dependencies) |
| AI Engine | **Xiaomi MiMo V2.5** via OpenAI-compatible API |
| Streaming | Server-Sent Events (SSE) |
| TTS       | MiMo V2.5 TTS, V2.5 TTS VoiceDesign |

---

## Architecture

```
┌─────────────────────────────────────────┐
│              Browser (Frontend)          │
│  ┌──────┐ ┌──────┐ ┌───────┐ ┌───────┐ │
│  │ Chat │ │ TTS  │ │ Voice │ │Summar.│ │
│  └──┬───┘ └──┬───┘ └──┬────┘ └──┬────┘ │
└─────┼────────┼────────┼─────────┼───────┘
      │   SSE/REST      │         │
┌─────┼────────┼────────┼─────────┼───────┐
│     ▼        ▼        ▼         ▼       │
│         FastAPI Backend (Python)         │
│  ┌────────────────────────────────────┐  │
│  │      OpenAI-compatible Client      │  │
│  └─────────────┬──────────────────────┘  │
└────────────────┼─────────────────────────┘
                 │ HTTPS
┌────────────────┼─────────────────────────┐
│                ▼                         │
│     Xiaomi MiMo API Platform             │
│   api.xiaomimimo.com/v1                  │
│                                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │V2.5 Pro  │ │V2.5 TTS  │ │V2 Omni   │ │
│  │V2.5 Flash│ │VoiceClone│ │Multimodal│ │
│  └──────────┘ └──────────┘ └──────────┘ │
└──────────────────────────────────────────┘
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
| `POST` | `/api/chat` | Chat completion (streaming SSE) |
| `POST` | `/api/tts` | Text-to-Speech synthesis |
| `POST` | `/api/voice-design` | Custom voice generation |
| `POST` | `/api/summarize` | Text summarization |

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
- **Students & Researchers**: Summarize papers, articles, and documents in multiple languages
- **Businesses**: Build customer-facing AI assistants with natural voice capabilities
- **Accessibility**: Create audio content from text for visually impaired users

---

## Project Structure

```
mimo-ai-studio/
├── backend/
│   ├── main.py            # FastAPI application with all endpoints
│   ├── config.py          # Configuration and model definitions
│   └── requirements.txt   # Python dependencies
├── frontend/
│   ├── index.html          # Single-page application
│   └── static/
│       ├── css/style.css   # Dark theme UI styles
│       └── js/app.js       # Client-side logic
├── Dockerfile              # Container deployment
├── .env.example            # Environment variable template
└── README.md
```

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

## Acknowledgments

- [Xiaomi MiMo](https://mimo.xiaomi.com/) — for the powerful AI models and API platform
- [Xiaomi MiMo API Platform](https://platform.xiaomimimo.com/) — OpenAI-compatible inference APIs
- Built with [FastAPI](https://fastapi.tiangolo.com/) and vanilla web technologies
