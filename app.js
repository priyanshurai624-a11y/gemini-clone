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
let chats = JSON.parse(localStorage.getItem('GEMINI_CLONE_CHATS') || '[]');
let activeChatId = null;

const greetings = [
  'Hello, Priyanshu',
  'What should we build today?',
  'Ready when you are.'
];
greetingText.textContent = greetings[Math.floor(Math.random() * greetings.length)];

// Render saved chats in sidebar
function renderSidebar() {
  chatHistory.innerHTML = '';
  chats.forEach(chat => {
    const li = document.createElement('li');
    li.textContent = chat.title;
    if (chat.id === activeChatId) li.classList.add('active');
    li.onclick = () => loadChat(chat.id);
    chatHistory.appendChild(li);
  });
}

function saveChats() {
  localStorage.setItem('GEMINI_CLONE_CHATS', JSON.stringify(chats));
}

function loadChat(id) {
  const chat = chats.find(c => c.id === id);
  if (!chat) return;
  activeChatId = id;
  messagesEl.innerHTML = '';
  greeting.classList.add('hidden');
  chat.messages.forEach(m => addMessage(m.text, m.role));
  renderSidebar();
}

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
  activeChatId = null;
  messagesEl.innerHTML = '';
  greeting.classList.remove('hidden');
  renderSidebar();
};

function addMessage(text, role) {
  greeting.classList.add('hidden');
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  if (role === 'ai' && window.marked) {
    div.innerHTML = marked.parse(text);
  } else {
    div.textContent = text;
  }
  messagesEl.appendChild(div);
  div.scrollIntoView({ behavior: 'smooth' });
  return div;
}

async function sendMessage() {
  const text = promptInput.value.trim();
  if (!text) return;

  const fullPrompt = selectedTool ? `[Tool: ${selectedTool}] ${text}` : text;
  addMessage(fullPrompt, 'user');

  let currentChat = null;
  if (!isTempChat) {
    if (!activeChatId) {
      activeChatId = Date.now();
      currentChat = { id: activeChatId, title: text.slice(0, 28), messages: [] };
      chats.unshift(currentChat);
    } else {
      currentChat = chats.find(c => c.id === activeChatId);
    }
    currentChat.messages.push({ role: 'user', text: fullPrompt });
    saveChats();
    renderSidebar();
  }

  promptInput.value = '';
  promptInput.style.height = 'auto';
  sendBtn.classList.add('hidden');
  liveBtn.classList.remove('hidden');

  const apiKey = localStorage.getItem('GEMINI_API_KEY');
  const aiMsg = addMessage('Thinking...', 'ai');

  if (!apiKey) {
    const demoText = 'Demo mode: Open **Settings & API Key** in the sidebar to connect your real Gemini API key.';
    aiMsg.innerHTML = marked.parse(demoText);
    if (currentChat) {
      currentChat.messages.push({ role: 'ai', text: demoText });
      saveChats();
    }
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
    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      data?.error?.message ||
      'No response received.';
    aiMsg.innerHTML = window.marked ? marked.parse(reply) : reply;
    if (currentChat) {
      currentChat.messages.push({ role: 'ai', text: reply });
      saveChats();
    }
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

// Initialize sidebar on page load
renderSidebar();
// --- Step 3: Voice Dictation ---
const micBtn = document.getElementById('micBtn');
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = false;

  micBtn.onclick = () => {
    if (micBtn.classList.contains('listening')) {
      recognition.stop();
      return;
    }
    micBtn.classList.add('listening');
    recognition.start();
  };

  recognition.onresult = (e) => {
    const transcript = e.results[0][0].transcript;
    promptInput.value = (promptInput.value ? promptInput.value + ' ' : '') + transcript;
    promptInput.dispatchEvent(new Event('input'));
  };

  recognition.onend = () => micBtn.classList.remove('listening');
  recognition.onerror = () => micBtn.classList.remove('listening');
} else {
  micBtn.title = 'Voice dictation not supported in this browser';
}

// --- Step 3: Image / File Upload Preview ---
const fileInput = document.getElementById('fileInput');
const attachmentPreview = document.getElementById('attachmentPreview');

fileInput.onchange = () => {
  const file = fileInput.files[0];
  if (!file) return;

  attachmentPreview.innerHTML = '';
  const chip = document.createElement('div');
  chip.className = 'preview-chip';

  if (file.type.startsWith('image/')) {
    const img = document.createElement('img');
    img.src = URL.createObjectURL(file);
    chip.appendChild(img);
  } else {
    const span = document.createElement('span');
    span.textContent = `📎 ${file.name}`;
    chip.appendChild(span);
  }

  const removeBtn = document.createElement('button');
  removeBtn.className = 'remove-attach';
  removeBtn.textContent = '×';
  removeBtn.onclick = () => {
    fileInput.value = '';
    attachmentPreview.innerHTML = '';
    attachmentPreview.classList.add('hidden');
  };

  chip.appendChild(removeBtn);
  attachmentPreview.appendChild(chip);
  attachmentPreview.classList.remove('hidden');
  plusMenu.classList.add('hidden');
};
// --- Step 4: Copy Code & Message Actions ---
function enhanceAiMessage(msgEl, rawText) {
  // Add Copy button to every <pre> code block
  msgEl.querySelectorAll('pre').forEach(pre => {
    if (pre.parentElement.classList.contains('code-wrapper')) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'code-wrapper';
    pre.parentNode.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    const copyBtn = document.createElement('button');
    copyBtn.className = 'copy-code-btn';
    copyBtn.textContent = 'Copy';
    copyBtn.onclick = () => {
      navigator.clipboard.writeText(pre.innerText);
      copyBtn.textContent = 'Copied!';
      setTimeout(() => (copyBtn.textContent = 'Copy'), 1500);
    };
    wrapper.appendChild(copyBtn);
  });

  // Add Copy / Like / Dislike bar under AI message
  if (msgEl.querySelector('.msg-actions')) return;
  const actions = document.createElement('div');
  actions.className = 'msg-actions';

  const copyMsgBtn = document.createElement('button');
  copyMsgBtn.className = 'action-btn';
  copyMsgBtn.textContent = '⧉ Copy';
  copyMsgBtn.onclick = () => {
    navigator.clipboard.writeText(rawText || msgEl.innerText);
    copyMsgBtn.textContent = '✓ Copied';
    setTimeout(() => (copyMsgBtn.textContent = '⧉ Copy'), 1500);
  };

  const likeBtn = document.createElement('button');
  likeBtn.className = 'action-btn';
  likeBtn.textContent = '👍';
  likeBtn.onclick = () => {
    likeBtn.classList.toggle('active');
    dislikeBtn.classList.remove('active');
  };

  const dislikeBtn = document.createElement('button');
  dislikeBtn.className = 'action-btn';
  dislikeBtn.textContent = '👎';
  dislikeBtn.onclick = () => {
    dislikeBtn.classList.toggle('active');
    likeBtn.classList.remove('active');
  };

  actions.append(copyMsgBtn, likeBtn, dislikeBtn);
  msgEl.appendChild(actions);
}

// Automatically enhance every AI message added or updated in #messages
const msgObserver = new MutationObserver(() => {
  messagesEl.querySelectorAll('.msg.ai').forEach(msg => {
    if (msg.textContent.trim() !== 'Thinking...') {
      enhanceAiMessage(msg, msg.innerText);
    }
  });
});
msgObserver.observe(messagesEl, { childList: true, subtree: true });