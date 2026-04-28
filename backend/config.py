import os
from dotenv import load_dotenv

load_dotenv()

MIMO_API_KEY = os.getenv("MIMO_API_KEY", "")
MIMO_BASE_URL = "https://api.xiaomimimo.com/v1"

CHAT_MODELS = {
    "mimo-v2.5-pro": "MiMo V2.5 Pro — Flagship reasoning model",
    "mimo-v2.5": "MiMo V2.5 — Balanced performance",
    "mimo-v2.5-flash": "MiMo V2.5 Flash — Fast & lightweight",
    "mimo-v2-omni": "MiMo V2 Omni — Multimodal (text + image)",
}

TTS_MODELS = {
    "mimo-v2.5-tts": "MiMo V2.5 TTS — Built-in high-quality voices",
    "mimo-v2.5-tts-voicedesign": "MiMo V2.5 TTS Voice Design — Custom voice from description",
}

BUILTIN_VOICES = [
    "Chloe", "Daniel", "Emily", "James", "Luna",
    "Oliver", "Sophia", "William", "Aria", "Ethan",
]
