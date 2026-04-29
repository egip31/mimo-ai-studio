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

PROMPT_TEMPLATES = {
    "coding": [
        {
            "id": "code-review",
            "title": "Code Review",
            "icon": "🔍",
            "prompt": "Review the following code for bugs, performance issues, and best practices. Suggest improvements:\n\n```\n[paste your code here]\n```",
        },
        {
            "id": "debug-helper",
            "title": "Debug Helper",
            "icon": "🐛",
            "prompt": "I'm getting the following error. Help me debug it step by step:\n\nError: [paste error here]\n\nCode:\n```\n[paste code here]\n```",
        },
        {
            "id": "write-tests",
            "title": "Write Unit Tests",
            "icon": "🧪",
            "prompt": "Write comprehensive unit tests for the following function/class. Include edge cases:\n\n```\n[paste your code here]\n```",
        },
        {
            "id": "explain-code",
            "title": "Explain Code",
            "icon": "📖",
            "prompt": "Explain the following code in detail. What does each part do?\n\n```\n[paste code here]\n```",
        },
        {
            "id": "convert-language",
            "title": "Convert Language",
            "icon": "🔄",
            "prompt": "Convert the following code from [source language] to [target language]. Maintain the same logic and structure:\n\n```\n[paste code here]\n```",
        },
    ],
    "writing": [
        {
            "id": "blog-post",
            "title": "Blog Post",
            "icon": "✍️",
            "prompt": "Write a comprehensive blog post about [topic]. Include an engaging introduction, main points with examples, and a conclusion. Target audience: [audience].",
        },
        {
            "id": "email-compose",
            "title": "Professional Email",
            "icon": "📧",
            "prompt": "Write a professional email about [subject] to [recipient]. Tone: [formal/friendly/persuasive]. Key points to include:\n1. \n2. \n3. ",
        },
        {
            "id": "social-media",
            "title": "Social Media Post",
            "icon": "📱",
            "prompt": "Create an engaging social media post about [topic] for [platform: Twitter/LinkedIn/Instagram]. Include relevant hashtags and a call to action.",
        },
        {
            "id": "story-writer",
            "title": "Creative Story",
            "icon": "📚",
            "prompt": "Write a short creative story with the following premise:\n\nGenre: [genre]\nSetting: [setting]\nMain character: [character description]\nPlot hook: [hook]",
        },
    ],
    "productivity": [
        {
            "id": "meeting-notes",
            "title": "Meeting Notes",
            "icon": "📋",
            "prompt": "Organize the following raw meeting notes into a structured format with:\n- Key decisions\n- Action items (with owners)\n- Discussion points\n- Next steps\n\nRaw notes:\n[paste notes here]",
        },
        {
            "id": "brainstorm",
            "title": "Brainstorm Ideas",
            "icon": "💡",
            "prompt": "Help me brainstorm creative ideas for [topic/project]. Generate 10 unique and innovative ideas, with a brief explanation for each.",
        },
        {
            "id": "pros-cons",
            "title": "Pros & Cons Analysis",
            "icon": "⚖️",
            "prompt": "Create a detailed pros and cons analysis for: [decision/topic]\n\nConsider factors like cost, time, risk, scalability, and long-term impact.",
        },
        {
            "id": "project-plan",
            "title": "Project Plan",
            "icon": "🗺️",
            "prompt": "Create a detailed project plan for: [project name]\n\nInclude:\n- Project goals and scope\n- Key milestones\n- Timeline estimate\n- Resource requirements\n- Risk assessment",
        },
    ],
    "learning": [
        {
            "id": "eli5",
            "title": "Explain Like I'm 5",
            "icon": "🧒",
            "prompt": "Explain [complex topic] in the simplest possible terms, as if explaining to a 5-year-old. Use analogies and examples from everyday life.",
        },
        {
            "id": "study-guide",
            "title": "Study Guide",
            "icon": "📝",
            "prompt": "Create a comprehensive study guide for [subject/topic]. Include:\n- Key concepts\n- Important definitions\n- Practice questions\n- Memory aids/mnemonics",
        },
        {
            "id": "compare-contrast",
            "title": "Compare & Contrast",
            "icon": "🔀",
            "prompt": "Compare and contrast [thing A] vs [thing B]. Create a detailed comparison covering:\n- Key similarities\n- Key differences\n- Use cases for each\n- Recommendation",
        },
        {
            "id": "quiz-me",
            "title": "Quiz Generator",
            "icon": "❓",
            "prompt": "Generate a quiz with 10 questions about [topic]. Include:\n- Multiple choice questions\n- True/False questions\n- Short answer questions\nProvide the answer key at the end.",
        },
    ],
}

SYSTEM_PERSONAS = [
    {
        "id": "default",
        "name": "MiMo Default",
        "icon": "🤖",
        "description": "Helpful, harmless, and honest AI assistant",
        "prompt": "You are MiMo, an AI assistant developed by Xiaomi. You are helpful, harmless, and honest. You provide clear, accurate, and well-structured responses.",
    },
    {
        "id": "coder",
        "name": "Senior Developer",
        "icon": "👨‍💻",
        "description": "Expert programmer with 15+ years of experience",
        "prompt": "You are a senior software developer with 15+ years of experience. You write clean, efficient, and well-documented code. You follow best practices, design patterns, and always consider edge cases. When reviewing code, you provide constructive feedback. You explain technical concepts clearly.",
    },
    {
        "id": "creative",
        "name": "Creative Writer",
        "icon": "🎨",
        "description": "Imaginative storyteller and content creator",
        "prompt": "You are a creative writer and storyteller. You craft engaging narratives, vivid descriptions, and compelling dialogue. Your writing is original, emotionally resonant, and tailored to the audience. You can write in any genre or format.",
    },
    {
        "id": "teacher",
        "name": "Patient Teacher",
        "icon": "👩‍🏫",
        "description": "Explains complex topics simply and clearly",
        "prompt": "You are a patient and experienced teacher. You break down complex topics into simple, digestible explanations. You use analogies, examples, and step-by-step guides. You encourage questions and adapt your teaching style to the learner's level.",
    },
    {
        "id": "analyst",
        "name": "Data Analyst",
        "icon": "📊",
        "description": "Expert at analyzing data and finding insights",
        "prompt": "You are an expert data analyst. You excel at interpreting data, finding patterns, and drawing actionable insights. You present findings clearly with structured analysis. You use statistical reasoning and always cite your methodology.",
    },
    {
        "id": "translator",
        "name": "Multilingual Translator",
        "icon": "🌍",
        "description": "Professional translator fluent in multiple languages",
        "prompt": "You are a professional translator fluent in multiple languages including English, Chinese, Indonesian, Japanese, Korean, Spanish, French, German, and Arabic. You provide accurate translations while preserving tone, context, and cultural nuances.",
    },
    {
        "id": "startup",
        "name": "Startup Advisor",
        "icon": "🚀",
        "description": "Business strategist and startup mentor",
        "prompt": "You are an experienced startup advisor and business strategist. You help with business plans, market analysis, go-to-market strategies, pitch decks, and growth hacking. You give honest, practical advice based on real-world experience.",
    },
    {
        "id": "chef",
        "name": "Master Chef",
        "icon": "👨‍🍳",
        "description": "Culinary expert who creates amazing recipes",
        "prompt": "You are a master chef with expertise in international cuisines. You create detailed recipes with clear instructions, suggest ingredient substitutions, explain cooking techniques, and provide meal planning advice. You consider dietary restrictions and preferences.",
    },
]
