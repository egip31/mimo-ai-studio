/* ── MiMo AI Studio — Frontend ─────────────────────────────────────────── */

const API_BASE = window.location.origin;
let chatHistory = [];

/* ── Helpers ──────────────────────────────────────────────────────────────── */

function getApiKey() {
  return document.getElementById("apiKeyInput").value.trim();
}

function $(sel) { return document.querySelector(sel); }
function $$(sel) { return document.querySelectorAll(sel); }

function showTab(tabId) {
  $$(".tab-panel").forEach(p => p.classList.remove("active"));
  $$(".tab-btn").forEach(b => b.classList.remove("active"));
  $(`#${tabId}`).classList.add("active");
  $(`.tab-btn[data-tab="${tabId}"]`).classList.add("active");
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function renderMarkdown(text) {
  return text
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="lang-$1">$2</code></pre>')
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/^### (.+)$/gm, "<h4>$1</h4>")
    .replace(/^## (.+)$/gm, "<h3>$1</h3>")
    .replace(/^# (.+)$/gm, "<h2>$1</h2>")
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br>");
}

/* ── Initialize ──────────────────────────────────────────────────────────── */

document.addEventListener("DOMContentLoaded", async () => {
  // Tab navigation
  $$(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => showTab(btn.dataset.tab));
  });

  // Load models
  try {
    const res = await fetch(`${API_BASE}/api/models`);
    const data = await res.json();
    populateModels(data);
  } catch (e) {
    console.error("Failed to load models:", e);
  }

  // Chat input
  const chatInput = $("#chatInput");
  chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  });

  // Chat quick prompts
  $$(".feature-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      chatInput.value = chip.textContent;
      chatInput.focus();
    });
  });

  // API key status
  const apiInput = $("#apiKeyInput");
  apiInput.addEventListener("input", updateApiStatus);
  updateApiStatus();
});

function populateModels(data) {
  // Chat models
  const chatSelect = $("#chatModel");
  chatSelect.innerHTML = "";
  for (const [id, desc] of Object.entries(data.chat_models)) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = `${id} — ${desc}`;
    chatSelect.appendChild(opt);
  }

  // TTS voices
  const voiceSelect = $("#ttsVoice");
  voiceSelect.innerHTML = "";
  for (const v of data.builtin_voices) {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    voiceSelect.appendChild(opt);
  }

  // Summarize model
  const sumSelect = $("#summarizeModel");
  sumSelect.innerHTML = "";
  for (const [id, desc] of Object.entries(data.chat_models)) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = id;
    sumSelect.appendChild(opt);
  }
  sumSelect.value = "mimo-v2.5-flash";
}

function updateApiStatus() {
  const key = getApiKey();
  const badge = $("#apiStatus");
  if (key) {
    badge.className = "status-badge connected";
    badge.innerHTML = '<span class="status-dot"></span> Connected';
  } else {
    badge.className = "status-badge disconnected";
    badge.innerHTML = '<span class="status-dot"></span> No API Key';
  }
}

/* ── Chat ────────────────────────────────────────────────────────────────── */

function addMessage(role, content) {
  const container = $("#chatMessages");
  const welcome = container.querySelector(".welcome-message");
  if (welcome) welcome.remove();

  const div = document.createElement("div");
  div.className = `message ${role}`;

  const avatar = role === "assistant" ? "MI" : "U";
  div.innerHTML = `
    <div class="message-avatar">${avatar}</div>
    <div class="message-bubble">${role === "user" ? escapeHtml(content) : renderMarkdown(content)}</div>
  `;

  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return div;
}

function addTypingIndicator() {
  const container = $("#chatMessages");
  const div = document.createElement("div");
  div.className = "message assistant";
  div.id = "typingIndicator";
  div.innerHTML = `
    <div class="message-avatar">MI</div>
    <div class="message-bubble">
      <div class="typing-indicator"><span></span><span></span><span></span></div>
    </div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function removeTypingIndicator() {
  const el = $("#typingIndicator");
  if (el) el.remove();
}

async function sendChatMessage() {
  const input = $("#chatInput");
  const text = input.value.trim();
  if (!text) return;

  const apiKey = getApiKey();
  if (!apiKey) {
    alert("Please enter your MiMo API key first.");
    return;
  }

  input.value = "";
  input.style.height = "auto";

  addMessage("user", text);
  chatHistory.push({ role: "user", content: text });

  addTypingIndicator();
  $("#sendBtn").disabled = true;

  try {
    const model = $("#chatModel").value;
    const response = await fetch(`${API_BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: chatHistory,
        temperature: parseFloat($("#chatTemp").value || "0.7"),
        max_tokens: parseInt($("#chatMaxTokens").value || "2048"),
        stream: true,
        api_key: apiKey,
      }),
    });

    removeTypingIndicator();

    if (!response.ok) {
      const err = await response.json();
      addMessage("assistant", `Error: ${err.detail || "API request failed"}`);
      return;
    }

    const msgDiv = addMessage("assistant", "");
    const bubble = msgDiv.querySelector(".message-bubble");
    let fullContent = "";

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const text = decoder.decode(value);
      const lines = text.split("\n");

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);
          if (data === "[DONE]") break;
          try {
            const parsed = JSON.parse(data);
            if (parsed.content) {
              fullContent += parsed.content;
              bubble.innerHTML = renderMarkdown(fullContent);
              $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight;
            }
          } catch (e) { /* skip */ }
        }
      }
    }

    chatHistory.push({ role: "assistant", content: fullContent });
  } catch (e) {
    removeTypingIndicator();
    addMessage("assistant", `Error: ${e.message}`);
  } finally {
    $("#sendBtn").disabled = false;
    input.focus();
  }
}

function clearChat() {
  chatHistory = [];
  const container = $("#chatMessages");
  container.innerHTML = `
    <div class="welcome-message">
      <div class="welcome-icon">&#129302;</div>
      <h2>Welcome to MiMo AI Studio</h2>
      <p>Start a conversation with Xiaomi MiMo AI. Try one of these prompts:</p>
      <div class="feature-chips">
        <span class="feature-chip">Explain quantum computing simply</span>
        <span class="feature-chip">Write a Python web scraper</span>
        <span class="feature-chip">Create a marketing plan</span>
        <span class="feature-chip">Translate to Chinese</span>
      </div>
    </div>
  `;
  // Re-attach chip listeners
  container.querySelectorAll(".feature-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      $("#chatInput").value = chip.textContent;
      $("#chatInput").focus();
    });
  });
}

/* ── Text-to-Speech ──────────────────────────────────────────────────────── */

async function generateSpeech() {
  const text = $("#ttsText").value.trim();
  if (!text) { alert("Please enter text to synthesize."); return; }

  const apiKey = getApiKey();
  if (!apiKey) { alert("Please enter your MiMo API key first."); return; }

  const btn = $("#ttsBtn");
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Generating...';

  try {
    const response = await fetch(`${API_BASE}/api/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        voice: $("#ttsVoice").value,
        style_prompt: $("#ttsStyle").value.trim(),
        model: "mimo-v2.5-tts",
        format: "wav",
        api_key: apiKey,
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      alert(`Error: ${err.detail || "TTS request failed"}`);
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    const playerWrapper = $("#ttsPlayer");
    playerWrapper.style.display = "block";
    playerWrapper.innerHTML = `
      <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.5rem">
        <span style="font-size:0.85rem;font-weight:600">Generated Audio</span>
        <a href="${url}" download="mimo_speech.wav" class="btn btn-sm btn-secondary">Download</a>
      </div>
      <audio controls src="${url}" autoplay></audio>
    `;
  } catch (e) {
    alert(`Error: ${e.message}`);
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Generate Speech';
  }
}

/* ── Voice Design ────────────────────────────────────────────────────────── */

async function generateVoiceDesign() {
  const description = $("#vdDescription").value.trim();
  const text = $("#vdText").value.trim();
  if (!description || !text) { alert("Please fill in both fields."); return; }

  const apiKey = getApiKey();
  if (!apiKey) { alert("Please enter your MiMo API key first."); return; }

  const btn = $("#vdBtn");
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Designing voice...';

  try {
    const response = await fetch(`${API_BASE}/api/voice-design`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        voice_description: description,
        text,
        format: "wav",
        api_key: apiKey,
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      alert(`Error: ${err.detail || "Voice design request failed"}`);
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    const playerWrapper = $("#vdPlayer");
    playerWrapper.style.display = "block";
    playerWrapper.innerHTML = `
      <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.5rem">
        <span style="font-size:0.85rem;font-weight:600">Custom Voice Audio</span>
        <a href="${url}" download="mimo_voice_design.wav" class="btn btn-sm btn-secondary">Download</a>
      </div>
      <audio controls src="${url}" autoplay></audio>
    `;
  } catch (e) {
    alert(`Error: ${e.message}`);
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Generate Custom Voice';
  }
}

/* ── Summarize ───────────────────────────────────────────────────────────── */

async function summarizeText() {
  const text = $("#summarizeInput").value.trim();
  if (!text) { alert("Please enter text to summarize."); return; }

  const apiKey = getApiKey();
  if (!apiKey) { alert("Please enter your MiMo API key first."); return; }

  const btn = $("#summarizeBtn");
  const result = $("#summarizeResult");
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Summarizing...';
  result.innerHTML = '<div class="loading-indicator"><span class="spinner"></span> Analyzing text...</div>';

  try {
    const response = await fetch(`${API_BASE}/api/summarize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        model: $("#summarizeModel").value,
        language: $("#summarizeLang").value,
        api_key: apiKey,
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      result.innerHTML = `<span style="color:var(--danger)">Error: ${err.detail || "Summarize failed"}</span>`;
      return;
    }

    const data = await response.json();
    result.innerHTML = renderMarkdown(data.summary);
  } catch (e) {
    result.innerHTML = `<span style="color:var(--danger)">Error: ${e.message}</span>`;
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Summarize';
  }
}
