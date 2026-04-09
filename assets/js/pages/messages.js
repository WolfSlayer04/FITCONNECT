// ============================================================
// MESSAGES PAGE — Real-time-style chat
// ============================================================
let activeConvUserId = null;
let pollInterval     = null;

async function messages(container, user) {
    container.innerHTML = `
        <div class="page-header">
            <div class="page-title"><h1>Mensajes</h1><p>Comunícate directamente con ${user.role === 'client' ? 'tus entrenadores' : user.role === 'trainer' ? 'tus clientes' : 'todos'}</p></div>
        </div>
        <div class="page-body" style="height:calc(100vh - 130px)">
            <div class="chat-layout">
                <div class="chat-sidebar" id="conv-list">
                    <div class="page-loader"><div class="spinner"></div></div>
                </div>
                <div class="chat-main" id="chat-main">
                    <div class="page-loader" style="flex:1">
                        <i class="fas fa-comment-dots" style="font-size:3rem;color:var(--text-muted);opacity:.3"></i>
                        <p style="color:var(--text-muted)">Selecciona una conversación</p>
                    </div>
                </div>
            </div>
        </div>
    `;

    await loadConversations();

    // Auto-open conversation if navigating from bookings/clients
    const pending = sessionStorage.getItem('open_chat_with');
    if (pending) {
        sessionStorage.removeItem('open_chat_with');
        const { id } = JSON.parse(pending);
        if (id) await loadThread(id);
    }

    if (pollInterval) clearInterval(pollInterval);
    pollInterval = setInterval(() => { if (activeConvUserId) loadThread(activeConvUserId, false); }, 5000);
}

async function loadConversations() {
    const res = await API.messages.conversations();
    const list = document.getElementById('conv-list');
    if (!res.success || !res.data.length) {
        list.innerHTML = `<div class="empty-state" style="padding:30px 16px"><i class="fas fa-comment-slash"></i><p style="font-size:.85rem">Sin conversaciones aún</p></div>`;
        return;
    }
    list.innerHTML = res.data.map(c => `
        <div class="conv-item ${c.other_user_id == activeConvUserId ? 'active' : ''}" onclick="loadThread(${c.other_user_id})">
            ${renderAvatar(c.other_user_name, 40)}
            <div style="flex:1;overflow:hidden">
                <div style="display:flex;justify-content:space-between">
                    <span style="font-weight:600;font-size:.9rem">${c.other_user_name}</span>
                    ${c.unread > 0 ? `<span class="badge">${c.unread}</span>` : ''}
                </div>
                <p style="font-size:.78rem;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px">${c.last_message || ''}</p>
            </div>
        </div>
    `).join('');
}

async function loadThread(userId, scroll = true) {
    activeConvUserId = userId;
    document.querySelectorAll('.conv-item').forEach(i => i.classList.remove('active'));
    document.querySelector(`.conv-item[onclick*="${userId}"]`)?.classList.add('active');

    const res = await API.messages.thread(userId);
    const main = document.getElementById('chat-main');
    if (!res.success) return;

    const msgs = res.data;

    // Get other user name from conv list
    const convEl = document.querySelector(`.conv-item[onclick*="${userId}"] span`);
    const otherName = convEl?.textContent || 'Contacto';

    main.innerHTML = `
        <div style="padding:14px 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:12px">
            ${renderAvatar(otherName, 38)}
            <span style="font-weight:700">${otherName}</span>
        </div>
        <div class="chat-messages" id="chat-messages">
            ${msgs.length ? msgs.map(m => {
                const mine = m.sender_id == currentUser.id;
                const time = new Date(m.created_at).toLocaleTimeString('es-MX', { hour:'2-digit', minute:'2-digit' });
                return `
                    <div style="display:flex;flex-direction:column;align-items:${mine ? 'flex-end' : 'flex-start'}">
                        <div class="chat-bubble ${mine ? 'mine' : 'theirs'}">
                            ${m.message}
                            <div class="time" style="text-align:${mine ? 'right' : 'left'}">${time}</div>
                        </div>
                    </div>`;
            }).join('') : `<div class="empty-state"><i class="fas fa-comments"></i><p>Inicia la conversación</p></div>`}
        </div>
        <div class="chat-input-bar">
            <input type="text" id="msg-input" class="form-control" placeholder="Escribe un mensaje…"
                onkeydown="if(event.key==='Enter')sendMessage(${userId})">
            <button class="btn btn-primary" onclick="sendMessage(${userId})"><i class="fas fa-paper-plane"></i></button>
        </div>
    `;

    if (scroll) {
        const msgsEl = document.getElementById('chat-messages');
        if (msgsEl) msgsEl.scrollTop = msgsEl.scrollHeight;
    }
    await loadConversations();
}

async function sendMessage(toId) {
    const input = document.getElementById('msg-input');
    const text  = input?.value.trim();
    if (!text) return;
    input.value = '';

    const res = await API.messages.send({ receiver_id: toId, message: text });
    if (res.success) {
        await loadThread(toId);
    } else {
        showToast(res.message, 'error');
    }
}
