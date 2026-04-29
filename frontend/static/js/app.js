/* ══════════════════════════════════════════════════════════════════════════
   MiMo AI Studio v2.0 — Frontend Application
   ══════════════════════════════════════════════════════════════════════════ */

const API_BASE = window.location.origin;
let chatHistory = [];
let conversations = JSON.parse(localStorage.getItem("mimo_conversations") || "[]");
let currentConversationId = null;
let totalTokens = 0;
let currentPersona = null;
let templates = {};
let personas = [];
let uploadedImage = null;
let isRecording = false;
let recognition = null;
let hasServerKey = false;

/* ── Helpers ──────────────────────────────────────────────────────────────── */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function getApiKey() {
  const userKey = $("#apiKeyInput").value.trim();
  if (userKey) return userKey;
  if (hasServerKey) return "";
  return "";
}

function renderMarkdown(text) {
  let html = text
    .replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
      const id = "code-" + Math.random().toString(36).slice(2, 8);
      return `<pre data-lang="${lang}"><button class="code-copy-btn" onclick="copyCode('${id}')">📋 Copy</button><code id="${id}" class="lang-${lang}">${escapeHtml(code)}</code></pre>`;
    })
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/^### (.+)$/gm, "<h4>$1</h4>")
    .replace(/^## (.+)$/gm, "<h3>$1</h3>")
    .replace(/^# (.+)$/gm, "<h2>$1</h2>")
    .replace(/^\d+\.\s(.+)$/gm, "<li>$1</li>")
    .replace(/^[-*]\s(.+)$/gm, "<li>$1</li>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br>");
  return html;
}

/* ── Toast System ────────────────────────────────────────────────────────── */

function showToast(message, type = "info", duration = 4000) {
  const container = $("#toastContainer");
  const icons = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <span class="toast-message">${message}</span>
    <button class="toast-close" onclick="this.parentElement.classList.add('leaving');setTimeout(()=>this.parentElement.remove(),300)">&times;</button>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    if (toast.parentElement) {
      toast.classList.add("leaving");
      setTimeout(() => toast.remove(), 300);
    }
  }, duration);
}

/* ── Theme ────────────────────────────────────────────────────────────────── */

function toggleTheme() {
  const html = document.documentElement;
  const current = html.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  html.setAttribute("data-theme", next);
  localStorage.setItem("mimo_theme", next);
  $("#themeIcon").textContent = next === "dark" ? "🌙" : "☀️";
  showToast(`Switched to ${next} mode`, "info", 2000);
}

function loadTheme() {
  const saved = localStorage.getItem("mimo_theme") || "dark";
  document.documentElement.setAttribute("data-theme", saved);
  const icon = $("#themeIcon");
  if (icon) icon.textContent = saved === "dark" ? "🌙" : "☀️";
}

/* ── Sidebar ─────────────────────────────────────────────────────────────── */

function toggleSidebar() {
  const sidebar = $("#sidebar");
  sidebar.classList.toggle("collapsed");
  localStorage.setItem("mimo_sidebar", sidebar.classList.contains("collapsed") ? "collapsed" : "open");
}

function loadSidebar() {
  const state = localStorage.getItem("mimo_sidebar");
  if (state === "collapsed") {
    $("#sidebar").classList.add("collapsed");
  }
}

/* ── Tab Navigation ──────────────────────────────────────────────────────── */

function showTab(tabId) {
  $$(".tab-panel").forEach(p => p.classList.remove("active"));
  $$(".tab-btn").forEach(b => b.classList.remove("active"));
  const panel = $(`#${tabId}`);
  const btn = $(`.tab-btn[data-tab="${tabId}"]`);
  if (panel) panel.classList.add("active");
  if (btn) btn.classList.add("active");
}

/* ── Initialize ──────────────────────────────────────────────────────────── */

document.addEventListener("DOMContentLoaded", async () => {
  loadTheme();
  loadSidebar();

  $$(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => showTab(btn.dataset.tab));
  });

  try {
    const [modelsRes, templatesRes, personasRes, statusRes] = await Promise.all([
      fetch(`${API_BASE}/api/models`),
      fetch(`${API_BASE}/api/templates`),
      fetch(`${API_BASE}/api/personas`),
      fetch(`${API_BASE}/api/status`),
    ]);
    const modelsData = await modelsRes.json();
    templates = await templatesRes.json();
    personas = await personasRes.json();
    const statusData = await statusRes.json();
    hasServerKey = statusData.has_server_key || false;
    populateModels(modelsData);
    populateTemplates();
    populatePersonas();
    setPersona(personas[0]);
    updateApiStatus();
  } catch (e) {
    console.error("Failed to load config:", e);
  }

  const chatInput = $("#chatInput");
  chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  });
  chatInput.addEventListener("input", autoResize);

  $$(".feature-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      chatInput.value = chip.dataset.prompt || chip.textContent;
      chatInput.focus();
      autoResize.call(chatInput);
    });
  });

  const apiInput = $("#apiKeyInput");
  apiInput.addEventListener("input", updateApiStatus);
  updateApiStatus();

  // Character counters
  const ttsText = $("#ttsText");
  if (ttsText) ttsText.addEventListener("input", () => { $("#ttsCharCount").textContent = ttsText.value.length; });
  const sumInput = $("#summarizeInput");
  if (sumInput) sumInput.addEventListener("input", () => { $("#sumCharCount").textContent = sumInput.value.length; });

  renderConversationList();

  // Keyboard shortcuts
  document.addEventListener("keydown", handleKeyboardShortcuts);
});

function autoResize() {
  const el = typeof this === "object" ? this : $("#chatInput");
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 150) + "px";
}

/* ── Keyboard Shortcuts ──────────────────────────────────────────────────── */

function handleKeyboardShortcuts(e) {
  if (e.ctrlKey && e.key === "/") { e.preventDefault(); toggleShortcuts(); }
  if (e.ctrlKey && e.key === "k") { e.preventDefault(); $("#apiKeyInput").focus(); }
  if (e.ctrlKey && e.shiftKey && e.key === "L") { e.preventDefault(); toggleTheme(); }
  if (e.ctrlKey && e.key === "n") { e.preventDefault(); newChat(); }
  if (e.ctrlKey && e.key === "b") { e.preventDefault(); toggleSidebar(); }
  if (e.ctrlKey && e.shiftKey && e.key === "E") { e.preventDefault(); toggleExport(); }
  if (e.altKey && e.key >= "1" && e.key <= "4") {
    e.preventDefault();
    const tabs = ["chatPanel", "ttsPanel", "voiceDesignPanel", "summarizePanel"];
    showTab(tabs[parseInt(e.key) - 1]);
  }
  if (e.key === "Escape") {
    closeAllModals();
  }
}

function toggleShortcuts() {
  const modal = $("#shortcutsModal");
  modal.style.display = modal.style.display === "none" ? "flex" : "none";
}

function closeAllModals() {
  ["shortcutsModal", "templatesModal", "personaModal", "exportModal"].forEach(id => {
    const m = $(`#${id}`);
    if (m) m.style.display = "none";
  });
}

/* ── Models ───────────────────────────────────────────────────────────────── */

function populateModels(data) {
  const chatSelect = $("#chatModel");
  chatSelect.innerHTML = "";
  for (const [id, desc] of Object.entries(data.chat_models)) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = `${id}`;
    opt.title = desc;
    chatSelect.appendChild(opt);
  }

  const voiceSelect = $("#ttsVoice");
  voiceSelect.innerHTML = "";
  for (const v of data.builtin_voices) {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    voiceSelect.appendChild(opt);
  }

  const sumSelect = $("#summarizeModel");
  sumSelect.innerHTML = "";
  for (const [id] of Object.entries(data.chat_models)) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = id;
    sumSelect.appendChild(opt);
  }
  sumSelect.value = "mimo-v2.5-flash";
}

/* ── API Status ──────────────────────────────────────────────────────────── */

function updateApiStatus() {
  const userKey = $("#apiKeyInput").value.trim();
  const badge = $("#apiStatus");
  if (userKey) {
    badge.className = "status-badge connected";
    badge.innerHTML = '<span class="status-dot"></span> Custom Key';
  } else if (hasServerKey) {
    badge.className = "status-badge connected";
    badge.innerHTML = '<span class="status-dot"></span> Ready';
    $("#apiKeyInput").placeholder = "Server key active (optional override)";
  } else {
    badge.className = "status-badge disconnected";
    badge.innerHTML = '<span class="status-dot"></span> No API Key';
  }
}

/* ── Templates ───────────────────────────────────────────────────────────── */

let activeTemplateCategory = null;

function populateTemplates() {
  const categories = Object.keys(templates);
  if (categories.length === 0) return;
  activeTemplateCategory = categories[0];
  renderTemplateCategories();
  renderTemplateList();
}

function renderTemplateCategories() {
  const container = $("#templateCategories");
  container.innerHTML = "";
  for (const cat of Object.keys(templates)) {
    const btn = document.createElement("button");
    btn.className = `template-cat-btn ${cat === activeTemplateCategory ? "active" : ""}`;
    btn.textContent = cat;
    btn.onclick = () => {
      activeTemplateCategory = cat;
      renderTemplateCategories();
      renderTemplateList();
    };
    container.appendChild(btn);
  }
}

function renderTemplateList() {
  const container = $("#templateList");
  container.innerHTML = "";
  const items = templates[activeTemplateCategory] || [];
  for (const tpl of items) {
    const div = document.createElement("div");
    div.className = "template-item";
    div.innerHTML = `
      <div class="tpl-header">
        <span class="tpl-icon">${tpl.icon}</span>
        <span class="tpl-title">${tpl.title}</span>
      </div>
      <div class="tpl-preview">${tpl.prompt.slice(0, 80)}...</div>
    `;
    div.onclick = () => {
      $("#chatInput").value = tpl.prompt;
      $("#chatInput").focus();
      autoResize();
      toggleTemplates();
      showTab("chatPanel");
      showToast(`Template "${tpl.title}" loaded`, "success", 2000);
    };
    container.appendChild(div);
  }
}

function toggleTemplates() {
  const modal = $("#templatesModal");
  modal.style.display = modal.style.display === "none" ? "flex" : "none";
}

/* ── Personas ────────────────────────────────────────────────────────────── */

function populatePersonas() {
  const grid = $("#personaGrid");
  grid.innerHTML = "";
  for (const p of personas) {
    const card = document.createElement("div");
    card.className = `persona-card ${currentPersona && currentPersona.id === p.id ? "active" : ""}`;
    card.innerHTML = `
      <div class="persona-icon">${p.icon}</div>
      <div class="persona-name">${p.name}</div>
      <div class="persona-desc">${p.description}</div>
    `;
    card.onclick = () => {
      setPersona(p);
      togglePersonas();
    };
    grid.appendChild(card);
  }
}

function setPersona(p) {
  currentPersona = p;
  const badge = $("#activePersona");
  if (badge) badge.innerHTML = `<span>${p.icon}</span> ${p.name}`;
  populatePersonas();
  showToast(`Persona set to "${p.name}"`, "info", 2000);
}

function togglePersonas() {
  const modal = $("#personaModal");
  modal.style.display = modal.style.display === "none" ? "flex" : "none";
}

/* ── Conversation History ────────────────────────────────────────────────── */

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function saveConversation() {
  if (chatHistory.length === 0) return;

  const title = chatHistory.find(m => m.role === "user")?.content.slice(0, 50) || "New Chat";
  const preview = chatHistory[chatHistory.length - 1]?.content.slice(0, 60) || "";

  if (currentConversationId) {
    const idx = conversations.findIndex(c => c.id === currentConversationId);
    if (idx >= 0) {
      conversations[idx].messages = [...chatHistory];
      conversations[idx].title = title;
      conversations[idx].preview = preview;
      conversations[idx].updatedAt = Date.now();
    }
  } else {
    currentConversationId = generateId();
    conversations.unshift({
      id: currentConversationId,
      title,
      preview,
      messages: [...chatHistory],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  localStorage.setItem("mimo_conversations", JSON.stringify(conversations));
  renderConversationList();
}

function loadConversation(id) {
  const conv = conversations.find(c => c.id === id);
  if (!conv) return;

  currentConversationId = id;
  chatHistory = [...conv.messages];

  const container = $("#chatMessages");
  container.innerHTML = "";
  for (const msg of chatHistory) {
    addMessage(msg.role, msg.content, false);
  }
  renderConversationList();
  showToast("Conversation loaded", "info", 1500);
}

function deleteConversation(id, e) {
  e.stopPropagation();
  conversations = conversations.filter(c => c.id !== id);
  localStorage.setItem("mimo_conversations", JSON.stringify(conversations));
  if (currentConversationId === id) {
    currentConversationId = null;
    chatHistory = [];
    resetChatUI();
  }
  renderConversationList();
  showToast("Conversation deleted", "warning", 2000);
}

function renderConversationList() {
  const container = $("#conversationList");
  const search = ($("#chatSearch")?.value || "").toLowerCase();

  const filtered = conversations.filter(c =>
    c.title.toLowerCase().includes(search) || c.preview.toLowerCase().includes(search)
  );

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-conversations"><span>💬</span><p>No conversations yet</p></div>`;
    return;
  }

  container.innerHTML = "";
  for (const c of filtered) {
    const div = document.createElement("div");
    div.className = `conversation-item ${c.id === currentConversationId ? "active" : ""}`;
    const timeAgo = formatTimeAgo(c.updatedAt);
    div.innerHTML = `
      <div class="conv-title">${escapeHtml(c.title)}</div>
      <div class="conv-preview">${escapeHtml(c.preview)}</div>
      <div class="conv-time">${timeAgo}</div>
      <button class="conv-delete" onclick="deleteConversation('${c.id}', event)" title="Delete">&times;</button>
    `;
    div.onclick = () => loadConversation(c.id);
    container.appendChild(div);
  }
}

function filterConversations() {
  renderConversationList();
}

function formatTimeAgo(timestamp) {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/* ── Chat Messages ───────────────────────────────────────────────────────── */

function addMessage(role, content, animate = true) {
  const container = $("#chatMessages");
  const welcome = container.querySelector(".welcome-message");
  if (welcome) welcome.remove();

  const div = document.createElement("div");
  div.className = `message ${role}`;
  if (!animate) div.style.animation = "none";

  const avatar = role === "assistant" ? "MI" : "U";
  const rendered = role === "user" ? escapeHtml(content) : renderMarkdown(content);

  div.innerHTML = `
    <div class="message-avatar">${avatar}</div>
    <div class="message-content">
      <div class="message-bubble">${rendered}</div>
      <div class="message-actions">
        <button class="msg-action-btn" onclick="copyMessageContent(this)" title="Copy">📋 Copy</button>
        ${role === "assistant" ? '<button class="msg-action-btn" onclick="regenerateMessage(this)" title="Regenerate">🔄 Retry</button>' : ""}
        <button class="msg-action-btn" onclick="deleteMessage(this)" title="Delete">🗑️</button>
      </div>
    </div>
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
    <div class="message-content">
      <div class="message-bubble">
        <div class="typing-indicator"><span></span><span></span><span></span></div>
      </div>
    </div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function removeTypingIndicator() {
  const el = $("#typingIndicator");
  if (el) el.remove();
}

/* ── Message Actions ─────────────────────────────────────────────────────── */

function copyMessageContent(btn) {
  const bubble = btn.closest(".message-content").querySelector(".message-bubble");
  navigator.clipboard.writeText(bubble.innerText).then(() => {
    showToast("Message copied to clipboard", "success", 2000);
  });
}

function deleteMessage(btn) {
  const msgEl = btn.closest(".message");
  const idx = Array.from(msgEl.parentElement.children).indexOf(msgEl);
  msgEl.remove();
  chatHistory.splice(idx, 1);
  saveConversation();
  showToast("Message deleted", "warning", 2000);
}

function regenerateMessage(btn) {
  const msgEl = btn.closest(".message");
  const idx = Array.from(msgEl.parentElement.children).indexOf(msgEl);

  chatHistory.splice(idx);
  msgEl.remove();

  const container = $("#chatMessages");
  const allMsgs = container.querySelectorAll(".message");
  for (let i = idx; i < allMsgs.length; i++) {
    allMsgs[i].remove();
  }

  sendChatMessage(true);
}

function copyCode(id) {
  const code = document.getElementById(id);
  if (!code) return;
  navigator.clipboard.writeText(code.innerText).then(() => {
    const btn = code.parentElement.querySelector(".code-copy-btn");
    btn.classList.add("copied");
    btn.innerHTML = "✅ Copied!";
    setTimeout(() => {
      btn.classList.remove("copied");
      btn.innerHTML = "📋 Copy";
    }, 2000);
  });
}

/* ── Send Chat ───────────────────────────────────────────────────────────── */

async function sendChatMessage(isRegenerate = false) {
  const input = $("#chatInput");
  const text = isRegenerate ? "" : input.value.trim();

  if (!isRegenerate && !text && !uploadedImage) return;

  const apiKey = getApiKey();
  if (!apiKey && !hasServerKey) {
    showToast("Please enter your MiMo API key first", "warning");
    $("#apiKeyInput").focus();
    return;
  }

  if (!isRegenerate) {
    input.value = "";
    input.style.height = "auto";
    addMessage("user", text);
    chatHistory.push({ role: "user", content: text });
  }

  addTypingIndicator();
  $("#sendBtn").disabled = true;

  try {
    const model = $("#chatModel").value;
    const systemPrompt = currentPersona ? currentPersona.prompt : undefined;

    let response;

    if (uploadedImage && model === "mimo-v2-omni") {
      const formData = new FormData();
      formData.append("message", text);
      formData.append("model", model);
      formData.append("api_key", apiKey);
      if (systemPrompt) formData.append("system_prompt", systemPrompt);
      formData.append("image", uploadedImage);

      response = await fetch(`${API_BASE}/api/chat/multimodal`, {
        method: "POST",
        body: formData,
      });
      removeImage();
    } else {
      if (uploadedImage) {
        removeImage();
        showToast("Image upload requires MiMo V2 Omni model. Sending as text only.", "warning");
      }

      response = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: chatHistory,
          temperature: parseFloat($("#chatTemp").value || "0.7"),
          max_tokens: parseInt($("#chatMaxTokens").value || "2048"),
          stream: true,
          api_key: apiKey,
          system_prompt: systemPrompt,
        }),
      });
    }

    removeTypingIndicator();

    if (!response.ok) {
      const err = await response.json();
      addMessage("assistant", `Error: ${err.detail || "API request failed"}`);
      showToast(err.detail || "API request failed", "error");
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

      const chunk = decoder.decode(value);
      const lines = chunk.split("\n");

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
            if (parsed.usage) {
              totalTokens += parsed.usage.total_tokens || 0;
              updateTokenCounter();
            }
          } catch (e) { /* skip */ }
        }
      }
    }

    chatHistory.push({ role: "assistant", content: fullContent });
    saveConversation();

  } catch (e) {
    removeTypingIndicator();
    addMessage("assistant", `Error: ${e.message}`);
    showToast(`Chat error: ${e.message}`, "error");
  } finally {
    $("#sendBtn").disabled = false;
    input.focus();
  }
}

function updateTokenCounter() {
  const el = $("#tokenCount");
  if (el) el.textContent = `${totalTokens.toLocaleString()} tokens`;
}

/* ── New Chat / Clear ────────────────────────────────────────────────────── */

function newChat() {
  saveConversation();
  chatHistory = [];
  currentConversationId = null;
  resetChatUI();
  renderConversationList();
  showToast("New chat started", "info", 1500);
}

function resetChatUI() {
  const container = $("#chatMessages");
  container.innerHTML = `
    <div class="welcome-message">
      <div class="welcome-icon-large">
        <div class="welcome-glow"></div>
        <span>🤖</span>
      </div>
      <h2>Welcome to MiMo AI Studio <span class="gradient-text">v2.0</span></h2>
      <p>Your all-in-one AI workspace. Chat, create voices, summarize documents, and more.</p>
      <div class="feature-chips">
        <span class="feature-chip" data-prompt="Explain quantum computing in simple terms">🔬 Quantum Computing</span>
        <span class="feature-chip" data-prompt="Write a Python web scraper for news articles">🐍 Python Web Scraper</span>
        <span class="feature-chip" data-prompt="Create a comprehensive marketing plan for a SaaS startup">📈 Marketing Plan</span>
        <span class="feature-chip" data-prompt="Help me design a REST API for a social media app">🏗️ API Design</span>
        <span class="feature-chip" data-prompt="Write a creative short story about AI and humanity">📚 Creative Story</span>
        <span class="feature-chip" data-prompt="Translate this to Chinese, Japanese, and Korean: Hello, how are you?">🌍 Multi-translate</span>
      </div>
    </div>
  `;
  container.querySelectorAll(".feature-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      $("#chatInput").value = chip.dataset.prompt || chip.textContent;
      $("#chatInput").focus();
      autoResize();
    });
  });
}

/* ── Image Upload ────────────────────────────────────────────────────────── */

function triggerImageUpload() {
  if ($("#chatModel").value !== "mimo-v2-omni") {
    showToast("Switch to MiMo V2 Omni model for image support", "warning");
  }
  $("#imageUpload").click();
}

function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    showToast("Please select an image file", "error");
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    showToast("Image must be under 10MB", "error");
    return;
  }

  uploadedImage = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    const preview = $("#imagePreview");
    const img = $("#imagePreviewImg");
    img.src = e.target.result;
    preview.style.display = "inline-block";
    showToast("Image attached", "success", 2000);
  };
  reader.readAsDataURL(file);
}

function removeImage() {
  uploadedImage = null;
  const preview = $("#imagePreview");
  if (preview) preview.style.display = "none";
  const input = $("#imageUpload");
  if (input) input.value = "";
}

/* ── Voice Input (Speech-to-Text) ────────────────────────────────────────── */

function toggleVoiceInput() {
  if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
    showToast("Speech recognition not supported in this browser", "error");
    return;
  }

  if (isRecording) {
    stopVoiceInput();
    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = "en-US";

  recognition.onresult = (event) => {
    let transcript = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    const input = $("#chatInput");
    input.value = transcript;
    autoResize();
  };

  recognition.onerror = (event) => {
    showToast(`Voice error: ${event.error}`, "error");
    stopVoiceInput();
  };

  recognition.onend = () => {
    stopVoiceInput();
  };

  recognition.start();
  isRecording = true;
  $("#voiceBtn").classList.add("recording");
  $("#voiceStatus").textContent = "🔴 Listening...";
  showToast("Voice input active — speak now", "info", 2000);
}

function stopVoiceInput() {
  if (recognition) {
    recognition.stop();
    recognition = null;
  }
  isRecording = false;
  $("#voiceBtn").classList.remove("recording");
  $("#voiceStatus").textContent = "";
}

/* ── Export Chat ─────────────────────────────────────────────────────────── */

function toggleExport() {
  if (chatHistory.length === 0) {
    showToast("No conversation to export", "warning");
    return;
  }
  const modal = $("#exportModal");
  modal.style.display = modal.style.display === "none" ? "flex" : "none";
}

function exportChat(format) {
  if (chatHistory.length === 0) {
    showToast("No conversation to export", "warning");
    return;
  }

  let content, filename, mime;
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-");

  if (format === "json") {
    content = JSON.stringify({
      title: chatHistory.find(m => m.role === "user")?.content.slice(0, 50) || "Chat",
      exportedAt: new Date().toISOString(),
      persona: currentPersona?.name || "Default",
      messages: chatHistory,
    }, null, 2);
    filename = `mimo-chat-${timestamp}.json`;
    mime = "application/json";
  } else if (format === "markdown") {
    const lines = [`# MiMo AI Studio — Chat Export`, `> Exported: ${new Date().toLocaleString()}`, `> Persona: ${currentPersona?.name || "Default"}`, "", "---", ""];
    for (const msg of chatHistory) {
      const label = msg.role === "user" ? "**You**" : "**MiMo**";
      lines.push(`### ${label}`, "", msg.content, "", "---", "");
    }
    content = lines.join("\n");
    filename = `mimo-chat-${timestamp}.md`;
    mime = "text/markdown";
  } else {
    const lines = [`MiMo AI Studio — Chat Export`, `Exported: ${new Date().toLocaleString()}`, `Persona: ${currentPersona?.name || "Default"}`, "", "===", ""];
    for (const msg of chatHistory) {
      const label = msg.role === "user" ? "You" : "MiMo";
      lines.push(`[${label}]`, msg.content, "", "---", "");
    }
    content = lines.join("\n");
    filename = `mimo-chat-${timestamp}.txt`;
    mime = "text/plain";
  }

  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);

  toggleExport();
  showToast(`Chat exported as ${format}`, "success");
}

/* ── Text-to-Speech ──────────────────────────────────────────────────────── */

async function generateSpeech() {
  const text = $("#ttsText").value.trim();
  if (!text) { showToast("Please enter text to synthesize", "warning"); return; }

  const apiKey = getApiKey();
  if (!apiKey && !hasServerKey) { showToast("Please enter your MiMo API key first", "warning"); return; }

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
      showToast(err.detail || "TTS request failed", "error");
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    const emptyState = $("#ttsEmptyState");
    if (emptyState) emptyState.style.display = "none";

    const playerWrapper = $("#ttsPlayer");
    playerWrapper.style.display = "block";
    playerWrapper.innerHTML = `
      <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.5rem">
        <span style="font-size:0.85rem;font-weight:600">🎵 Generated Audio</span>
        <a href="${url}" download="mimo_speech.wav" class="btn btn-sm btn-secondary">📥 Download</a>
      </div>
      <audio controls src="${url}" autoplay></audio>
    `;
    showToast("Speech generated successfully!", "success");
  } catch (e) {
    showToast(`Error: ${e.message}`, "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg> Generate Speech`;
  }
}

/* ── Voice Design ────────────────────────────────────────────────────────── */

async function generateVoiceDesign() {
  const description = $("#vdDescription").value.trim();
  const text = $("#vdText").value.trim();
  if (!description || !text) { showToast("Please fill in both fields", "warning"); return; }

  const apiKey = getApiKey();
  if (!apiKey && !hasServerKey) { showToast("Please enter your MiMo API key first", "warning"); return; }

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
      showToast(err.detail || "Voice design request failed", "error");
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    const emptyState = $("#vdEmptyState");
    if (emptyState) emptyState.style.display = "none";

    const playerWrapper = $("#vdPlayer");
    playerWrapper.style.display = "block";
    playerWrapper.innerHTML = `
      <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.5rem">
        <span style="font-size:0.85rem;font-weight:600">🎭 Custom Voice Audio</span>
        <a href="${url}" download="mimo_voice_design.wav" class="btn btn-sm btn-secondary">📥 Download</a>
      </div>
      <audio controls src="${url}" autoplay></audio>
    `;
    showToast("Custom voice generated!", "success");
  } catch (e) {
    showToast(`Error: ${e.message}`, "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg> Generate Custom Voice`;
  }
}

/* ── Summarize ───────────────────────────────────────────────────────────── */

async function summarizeText() {
  const text = $("#summarizeInput").value.trim();
  if (!text) { showToast("Please enter text to summarize", "warning"); return; }

  const apiKey = getApiKey();
  if (!apiKey && !hasServerKey) { showToast("Please enter your MiMo API key first", "warning"); return; }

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
      showToast(err.detail || "Summarize failed", "error");
      return;
    }

    const data = await response.json();
    result.innerHTML = renderMarkdown(data.summary);
    showToast("Text summarized!", "success");
  } catch (e) {
    result.innerHTML = `<span style="color:var(--danger)">Error: ${e.message}</span>`;
    showToast(`Error: ${e.message}`, "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> Summarize`;
  }
}

/* ── Modal Overlay Click Close ───────────────────────────────────────────── */

document.addEventListener("click", (e) => {
  if (e.target.classList.contains("modal-overlay")) {
    e.target.style.display = "none";
  }
});
