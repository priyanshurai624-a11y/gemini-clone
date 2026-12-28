const sidebar = document.getElementById('sidebar');
const toggleSidebar = document.getElementById('toggleSidebar');
const newChatBtn = document.getElementById('newChatBtn');
const tempChatBtn = document.getElementById('tempChatBtn');
const promptInput = document.getElementById('promptInput');
const sendBtn = document.getElementById('sendBtn');
const liveBtn = document.getElementById('liveBtn');
const plusBtn = document.getElementById('plusBtn');
const plusMenu = document.getElementById('plusMenu');
const toolBadge = document.getElementById('toolBadge');
const messagesEl = document.getElementById('messages');
const greeting = document.getElementById('greeting');
const greetingText = document.getElementById('greetingText');
const chatHistory = document.getElementById('chatHistory');
const modelPicker = document.getElementById('modelPicker');
const liveOverlay = document.getElementById('liveOverlay');
const closeLiveBtn = document.getElementById('closeLiveBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const apiKeyInput = document.getElementById('apiKeyInput');
const saveKeyBtn = document.getElementById('saveKeyBtn');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');

let isTempChat = false;
let selectedTool = '';
let history = [];

const greetings = [
  'Hello, Priyanshu',
  'What should we build today?',
  'Ready when you are.'
];
greetingText.textContent = greetings[Math.floor(Math.random() * greetings.length)];

// Sidebar & UI toggles
toggleSidebar.onclick = () => sidebar.classList.toggle('collapsed');
tempChatBtn.onclick = () => {
  isTempChat = !isTempChat;
  tempChatBtn.classList.toggle('active', isTempChat);
};

plusBtn.onclick = (e) => {
  e.stopPropagation();
  plusMenu.classList.toggle('hidden');
};
document.onclick = () => plusMenu.classList.add('hidden');

document.querySelectorAll('[data-tool]').forEach(btn => {
  btn.onclick = () => {
    selectedTool = btn.dataset.tool;
    toolBadge.textContent = `${selectedTool} ×`;
    toolBadge.classList.remove('hidden');
    plusMenu.classList.add('hidden');
  };
});

toolBadge.onclick = () => {
  selectedTool = '';
  toolBadge.classList.add('hidden');
};

// Toggle Send vs Live button
promptInput.addEventListener('input', () => {
  promptInput.style.height = 'auto';
  promptInput.style.height = promptInput.scrollHeight + 'px';
  const hasText = promptInput.value.trim().length > 0;
  sendBtn.classList.toggle('hidden', !hasText);
  liveBtn.classList.toggle('hidden', hasText);
});

// Live Overlay & Settings
liveBtn.onclick = () => liveOverlay.classList.remove('hidden');
closeLiveBtn.onclick = () => liveOverlay.classList.add('hidden');
settingsBtn.onclick = () => {
  apiKeyInput.value = localStorage.getItem('GEMINI_API_KEY') || '';
  settingsModal.classList.remove('hidden');
};
closeSettingsBtn.onclick = () => settingsModal.classList.add('hidden');
saveKeyBtn.onclick = () => {
  localStorage.setItem('GEMINI_API_KEY', apiKeyInput.value.trim());
  settingsModal.classList.add('hidden');
};

// New Chat
newChatBtn.onclick = () => {
  messagesEl.innerHTML = '';
  greeting.classList.remove('hidden');
  history = [];
};

function addMessage(text, role) {
  greeting.classList.add('hidden');
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.textContent = text;
  messagesEl.appendChild(div);
  div.scrollIntoView({ behavior: 'smooth' });
  return div;
}

async function sendMessage() {
  const text = promptInput.value.trim();
  if (!text) return;

  const fullPrompt = selectedTool ? `[Tool: ${selectedTool}] ${text}` : text;
  addMessage(fullPrompt, 'user');
  if (!isTempChat && history.length === 0) {
    const li = document.createElement('li');
    li.textContent = text.slice(0, 28);
    chatHistory.prepend(li);
  }

  promptInput.value = '';
  promptInput.style.height = 'auto';
  sendBtn.classList.add('hidden');
  liveBtn.classList.remove('hidden');

  const apiKey = localStorage.getItem('GEMINI_API_KEY');
  const aiMsg = addMessage('Thinking...', 'ai');

  if (!apiKey) {
    aiMsg.textContent = 'Demo mode: Open "Settings & API Key" in the sidebar to connect your real Gemini API key.';
    return;
  }

  try {
    const model = modelPicker.value;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: fullPrompt }] }]
        })
      }
    );
    const data = await res.json();
    aiMsg.textContent =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      data?.error?.message ||
      'No response received.';
    history.push({ user: fullPrompt, ai: aiMsg.textContent });
  } catch (err) {
    aiMsg.textContent = 'Error connecting to Gemini API: ' + err.message;
  }
}

sendBtn.onclick = sendMessage;
promptInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});