// ============================================================
// BOOKINGS PAGE — Fully role-differentiated view
// ============================================================
async function bookings(container, user) {
    const isClient  = user.role === 'client';
    const isTrainer = user.role === 'trainer';
    const isAdmin   = user.role === 'admin';

    const title = isClient  ? 'Mis Reservas'
                : isTrainer ? 'Mis Sesiones'
                :             'Todas las Reservas';
    const subtitle = isClient  ? 'Tu historial de sesiones de entrenamiento'
                   : isTrainer ? 'Gestiona las sesiones de tus clientes'
                   :             'Visión completa de todas las reservas de la plataforma';

    container.innerHTML = `
        <div class="page-header">
            <div class="page-title"><h1>${title}</h1><p>${subtitle}</p></div>
            ${isClient ? `<button class="btn btn-primary" onclick="navigate('trainers')"><i class="fas fa-plus"></i> Nueva Reserva</button>` : ''}
        </div>
        <div class="page-body">
            <div class="tabs" id="booking-tabs">
                <button class="tab active" data-status="all"       onclick="filterBookings('all',this)">Todas</button>
                <button class="tab"        data-status="pending"   onclick="filterBookings('pending',this)">Pendientes</button>
                <button class="tab"        data-status="confirmed" onclick="filterBookings('confirmed',this)">Confirmadas</button>
                <button class="tab"        data-status="completed" onclick="filterBookings('completed',this)">Completadas</button>
                <button class="tab"        data-status="cancelled" onclick="filterBookings('cancelled',this)">Canceladas</button>
            </div>
            <div id="bookings-list">
                <div class="page-loader"><div class="spinner"></div></div>
            </div>
        </div>
    `;
    await loadBookings('all');
}

async function loadBookings(status) {
    const isClient  = currentUser.role === 'client';
    const isTrainer = currentUser.role === 'trainer';
    const isAdmin   = currentUser.role === 'admin';

    const params = status !== 'all' ? { status } : {};
    const res = await API.bookings.my(params);
    const list = document.getElementById('bookings-list');

    if (!res.success) {
        list.innerHTML = `<div class="empty-state"><i class="fas fa-exclamation-circle"></i><p>${res.message}</p></div>`;
        return;
    }

    const items = res.data;
    if (!items.length) {
        const emptyMsg = isClient  ? 'No tienes reservas en esta categoría. ¡Explora entrenadores!'
                       : isTrainer ? 'No hay sesiones en este estado.'
                       :             'No hay reservas en este estado.';
        list.innerHTML = `<div class="empty-state"><i class="fas fa-calendar-times"></i><p>${emptyMsg}</p>
            ${isClient ? `<button class="btn btn-primary" style="margin-top:16px" onclick="navigate('trainers')"><i class="fas fa-search"></i> Buscar Entrenadores</button>` : ''}
        </div>`;
        return;
    }

    list.innerHTML = items.map(b => renderBookingItem(b, currentUser)).join('');
}

function renderBookingItem(b, user) {
    const isClient  = user.role === 'client';
    const isTrainer = user.role === 'trainer';
    const isAdmin   = user.role === 'admin';

    // Who to show in the "other person" column
    const personName = isClient ? b.trainer_name : b.client_name;
    const personRole = isClient ? 'Entrenador' : 'Cliente';

    // --- ACTION BUTTONS ---
    let actions = '';

    if (isClient) {
        // Client can cancel if not done
        if (b.status === 'pending' || b.status === 'confirmed') {
            actions += `<button class="btn btn-outline btn-sm" onclick="changeStatus(${b.id},'cancelled')"><i class="fas fa-times"></i> Cancelar</button>`;
        }
        // Client can leave review on completed sessions without review
        if (b.status === 'completed' && !b.review_id) {
            actions += `<button class="btn btn-sm" style="background:rgba(245,158,11,.15);color:var(--warning);border:1px solid var(--warning)" onclick="openReviewModal(${b.id})"><i class="fas fa-star"></i> Reseñar</button>`;
        }
        if (b.status === 'completed' && b.review_id) {
            actions += `<span style="font-size:.8rem;color:var(--text-muted)"><i class="fas fa-check"></i> Reseñada</span>`;
        }
    }

    if (isTrainer) {
        // Trainer confirms or rejects pending sessions
        if (b.status === 'pending') {
            actions += `<button class="btn btn-primary btn-sm" onclick="changeStatus(${b.id},'confirmed')"><i class="fas fa-check"></i> Confirmar</button>`;
            actions += `<button class="btn btn-outline btn-sm" onclick="changeStatus(${b.id},'cancelled')"><i class="fas fa-times"></i> Rechazar</button>`;
        }
        // Trainer marks confirmed sessions as completed
        if (b.status === 'confirmed') {
            actions += `<button class="btn btn-primary btn-sm" onclick="changeStatus(${b.id},'completed')"><i class="fas fa-flag-checkered"></i> Completar</button>`;
            actions += `<button class="btn btn-outline btn-sm" onclick="changeStatus(${b.id},'cancelled')"><i class="fas fa-ban"></i> Cancelar</button>`;
        }
        // Chat button always available
        actions += `<button class="btn btn-ghost btn-sm" onclick="openChatWith(${b.client_id || 0}, '${b.client_name}')" title="Mensaje"><i class="fas fa-comment"></i></button>`;
    }

    if (isAdmin) {
        // Admin can cancel any non-completed booking
        if (b.status !== 'completed' && b.status !== 'cancelled') {
            actions += `<button class="btn btn-outline btn-sm" onclick="changeStatus(${b.id},'cancelled')"><i class="fas fa-ban"></i> Cancelar</button>`;
        }
    }

    // --- EXTRA INFO for admin (shows both client and trainer) ---
    const adminInfo = isAdmin ? `
        <div style="font-size:.8rem;color:var(--text-muted);margin-top:4px">
            <i class="fas fa-user"></i> Cliente: <strong>${b.client_name}</strong> &nbsp;·&nbsp;
            <i class="fas fa-id-badge"></i> Entrenador: <strong>${b.trainer_name}</strong>
        </div>` : '';

    return `
        <div class="booking-item">
            ${renderAvatar(personName, 46)}
            <div style="flex:1">
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                    <p style="font-weight:700">${personName}</p>
                    <span style="font-size:.75rem;color:var(--text-muted)">${personRole}</span>
                    <span class="status-badge status-${b.status}">${statusLabel(b.status)}</span>
                    ${b.payment_status === 'paid' ? `<span class="status-badge" style="background:rgba(34,197,94,.1);color:var(--success)"><i class="fas fa-check-circle"></i> Pagado</span>` : ''}
                </div>
                <p style="color:var(--text-muted);font-size:.85rem;margin-top:5px">
                    <i class="fas fa-calendar"></i> ${formatDate(b.booking_date)} &nbsp;·&nbsp;
                    <i class="fas fa-clock"></i> ${formatTime(b.start_time)} – ${formatTime(b.end_time)} &nbsp;·&nbsp;
                    <i class="fas fa-${b.session_type === 'online' ? 'video' : 'map-marker-alt'}"></i> ${b.session_type === 'online' ? 'Online' : 'Presencial'}
                </p>
                ${adminInfo}
                ${b.notes ? `<p style="font-size:.82rem;color:var(--text-muted);margin-top:4px;font-style:italic">"${b.notes}"</p>` : ''}
                <p style="font-weight:700;color:var(--primary);margin-top:6px;font-size:1.05rem">$${parseFloat(b.price).toFixed(2)}</p>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;min-width:120px">
                ${actions}
            </div>
        </div>
    `;
}

function filterBookings(status, el) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
    document.getElementById('bookings-list').innerHTML = '<div class="page-loader"><div class="spinner"></div></div>';
    loadBookings(status);
}

function statusLabel(s) {
    return { pending:'Pendiente', confirmed:'Confirmada', completed:'Completada', cancelled:'Cancelada' }[s] || s;
}

async function changeStatus(id, status) {
    if (status === 'cancelled' && !confirm('¿Confirmas la cancelación?')) return;

    const res = await API.bookings.updateStatus(id, status);
    if (res.success) {
        showToast(`Estado actualizado: ${statusLabel(status)}`, status === 'cancelled' ? 'warning' : 'success');
        const activeTab = document.querySelector('.tab.active');
        loadBookings(activeTab?.dataset.status || 'all');
    } else {
        showToast(res.message, 'error');
    }
}

// Quick chat open from bookings (trainer)
function openChatWith(userId, name) {
    // Store in sessionStorage to auto-open correct conv in messages page
    sessionStorage.setItem('open_chat_with', JSON.stringify({ id: userId, name }));
    navigate('messages');
}

// -------------------------------------------------------
// REVIEW MODAL
// -------------------------------------------------------
function openReviewModal(bookingId) {
    window.selectedRating = 0;
    const html = `
        <div class="modal-overlay" id="review-modal" onclick="closeModal(event)">
            <div class="modal" style="max-width:420px;text-align:center">
                <div class="modal-header">
                    <h2>⭐ Dejar Reseña</h2>
                    <button class="modal-close" onclick="document.getElementById('review-modal').remove()"><i class="fas fa-times"></i></button>
                </div>
                <p style="color:var(--text-muted);margin-bottom:24px">¿Cómo fue tu sesión? Tu opinión ayuda a otros usuarios.</p>
                <div style="display:flex;justify-content:center;gap:10px;margin-bottom:24px">
                    ${[1,2,3,4,5].map(n => `
                        <i class="far fa-star rev-star" data-val="${n}" id="rev-star-${n}"
                            style="font-size:2.2rem;color:#f59e0b;cursor:pointer;transition:.15s"
                            onmouseover="hoverRevStars(${n})" onmouseout="renderRevStars()"
                            onclick="selectRevStar(${n})"></i>
                    `).join('')}
                </div>
                <div class="form-group">
                    <textarea id="review-comment" class="form-control" rows="3" placeholder="Describe tu experiencia (opcional)…"></textarea>
                </div>
                <button class="btn btn-primary btn-full" id="send-review-btn" onclick="submitReview(${bookingId})" disabled>
                    <i class="fas fa-paper-plane"></i> Enviar Reseña
                </button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);

    window.hoverRevStars  = (n) => { for(let i=1;i<=5;i++) document.getElementById(`rev-star-${i}`).className = i<=n ? 'fas fa-star rev-star' : 'far fa-star rev-star'; };
    window.renderRevStars = ()  => { for(let i=1;i<=5;i++) document.getElementById(`rev-star-${i}`).className = i<=window.selectedRating ? 'fas fa-star rev-star' : 'far fa-star rev-star'; };
    window.selectRevStar  = (n) => { window.selectedRating = n; renderRevStars(); document.getElementById('send-review-btn').disabled = false; };
}

async function submitReview(bookingId) {
    const btn = document.getElementById('send-review-btn');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
    const res = await API.reviews.create({
        booking_id: bookingId,
        rating:     window.selectedRating,
        comment:    document.getElementById('review-comment').value,
    });
    document.getElementById('review-modal')?.remove();
    if (res.success) {
        showToast('¡Gracias por tu reseña! Ayuda a la comunidad 🙏', 'success');
        loadBookings(document.querySelector('.tab.active')?.dataset.status || 'all');
    } else {
        showToast(res.message, 'error');
    }
}

function closeModal(e) {
    if (e.target.classList.contains('modal-overlay')) e.target.remove();
}
