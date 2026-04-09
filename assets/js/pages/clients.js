// ============================================================
// CLIENTS PAGE — Trainer's client list (trainer-only)
// ============================================================
async function clients(container, user) {
    if (user.role !== 'trainer') {
        container.innerHTML = `<div class="page-loader"><i class="fas fa-lock" style="font-size:2rem;color:var(--text-muted)"></i><p style="color:var(--text-muted)">Acceso restringido</p></div>`;
        return;
    }

    container.innerHTML = `
        <div class="page-header">
            <div class="page-title"><h1>Mis Clientes</h1><p>Personas que han reservado sesiones contigo</p></div>
        </div>
        <div class="page-body">
            <div class="filters-bar" style="margin-bottom:20px">
                <input type="text" id="client-search" class="form-control search-input" placeholder="🔍 Buscar por nombre…" oninput="filterClients()">
            </div>
            <div id="clients-list">
                <div class="page-loader"><div class="spinner"></div></div>
            </div>
        </div>
    `;

    const res = await API.users.myClients();
    if (!res.success) { showToast('Error al cargar clientes', 'error'); return; }

    window._allClients = res.data;
    renderClientsList(res.data);
}

function renderClientsList(list) {
    const cont = document.getElementById('clients-list');
    if (!list.length) {
        cont.innerHTML = `<div class="empty-state"><i class="fas fa-user-friends"></i><p>Aún no tienes clientes. ¡Cuando alguien te reserve, aparecerá aquí!</p></div>`;
        return;
    }

    cont.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px">
            ${list.map(c => `
                <div class="card" style="display:flex;gap:14px;align-items:flex-start">
                    ${renderAvatar(c.name, 52)}
                    <div style="flex:1">
                        <h3 style="font-size:1rem">${c.name}</h3>
                        <p style="color:var(--text-muted);font-size:.8rem;margin-top:2px">${c.email}</p>
                        ${c.phone ? `<p style="color:var(--text-muted);font-size:.8rem"><i class="fas fa-phone"></i> ${c.phone}</p>` : ''}

                        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
                            <span class="trait-pill"><i class="fas fa-calendar-check"></i> ${c.total_sessions} sesiones</span>
                            <span class="trait-pill" style="${c.completed_sessions > 0 ? 'color:var(--success)' : ''}">
                                <i class="fas fa-flag-checkered"></i> ${c.completed_sessions} completadas
                            </span>
                            ${ c.total_paid > 0 ? `<span class="trait-pill" style="color:var(--primary)"><i class="fas fa-dollar-sign"></i> $${parseFloat(c.total_paid).toFixed(0)} total</span>` : ''}
                        </div>

                        ${ c.last_booking ? `<p style="font-size:.78rem;color:var(--text-muted);margin-top:8px"><i class="fas fa-clock"></i> Última sesión: ${formatDate(c.last_booking)}</p>` : '' }

                        <div style="display:flex;gap:8px;margin-top:12px">
                            <button class="btn btn-primary btn-sm" onclick="startChatWithClient(${c.id}, '${c.name}')">
                                <i class="fas fa-comment"></i> Mensaje
                            </button>
                            <button class="btn btn-outline btn-sm" onclick="viewClientBookings(${c.id}, '${c.name}')">
                                <i class="fas fa-calendar"></i> Historial
                            </button>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

let clientFilterTimeout;
function filterClients() {
    clearTimeout(clientFilterTimeout);
    clientFilterTimeout = setTimeout(() => {
        const q = document.getElementById('client-search').value.toLowerCase();
        const filtered = (window._allClients || []).filter(c =>
            c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
        );
        renderClientsList(filtered);
    }, 250);
}

function startChatWithClient(userId, name) {
    sessionStorage.setItem('open_chat_with', JSON.stringify({ id: userId, name }));
    navigate('messages');
}

function viewClientBookings(clientId, clientName) {
    // Show a modal with all bookings with that specific client
    const html = `
        <div class="modal-overlay" id="client-bookings-modal" onclick="closeModal(event)">
            <div class="modal" style="max-width:580px">
                <div class="modal-header">
                    <h2><i class="fas fa-calendar" style="color:var(--primary)"></i> Historial con ${clientName}</h2>
                    <button class="modal-close" onclick="document.getElementById('client-bookings-modal').remove()"><i class="fas fa-times"></i></button>
                </div>
                <div id="client-bookings-content"><div class="page-loader"><div class="spinner"></div></div></div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);

    API.bookings.my({}).then(res => {
        const cont = document.getElementById('client-bookings-content');
        if (!res.success) { cont.innerHTML = '<p style="color:var(--text-muted)">Error al cargar</p>'; return; }

        const filtered = res.data.filter(b => b.client_name === clientName);
        if (!filtered.length) {
            cont.innerHTML = '<div class="empty-state"><i class="fas fa-calendar-times"></i><p>Sin historial registrado</p></div>';
            return;
        }
        cont.innerHTML = filtered.map(b => `
            <div style="padding:12px 0;border-bottom:1px solid var(--border)">
                <div style="display:flex;justify-content:space-between;align-items:center">
                    <div>
                        <p style="font-weight:600">${formatDate(b.booking_date)}</p>
                        <p style="font-size:.85rem;color:var(--text-muted)">${formatTime(b.start_time)} – ${formatTime(b.end_time)} · ${b.session_type}</p>
                    </div>
                    <div style="text-align:right">
                        <span class="status-badge status-${b.status}">${statusLabel(b.status)}</span>
                        <p style="font-weight:700;color:var(--primary);margin-top:4px">$${parseFloat(b.price).toFixed(2)}</p>
                    </div>
                </div>
            </div>
        `).join('');
    });
}

function closeModal(e) {
    if (e.target.classList.contains('modal-overlay')) e.target.remove();
}
