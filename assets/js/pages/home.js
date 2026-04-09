// ============================================================
// HOME PAGE — Dashboard overview
// ============================================================
async function home(container, user) {
    container.innerHTML = `
        <div class="page-header">
            <div class="page-title">
                <h1>Buenos días, ${user.name.split(' ')[0]} 👋</h1>
                <p>Aquí está el resumen de tu actividad</p>
            </div>
        </div>
        <div class="page-body">
            <div id="stats-section"><div class="page-loader"><div class="spinner"></div></div></div>
            <div id="next-session-section" style="margin-top:24px"></div>
            <div id="top-trainers-section" style="margin-top:28px"></div>
        </div>
    `;

    const res = await API.stats.summary();
    if (!res.success) { showToast('Error al cargar datos', 'error'); return; }
    const s = res.data;

    // Stats row
    if (user.role === 'client') {
        document.getElementById('stats-section').innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="label"><i class="fas fa-calendar-check"></i> Sesiones totales</div>
                    <div class="value">${s.total_sessions}</div>
                    <div class="diff up"><i class="fas fa-arrow-up"></i> activo</div>
                </div>
                <div class="stat-card">
                    <div class="label"><i class="fas fa-check-double"></i> Completadas</div>
                    <div class="value">${s.completed_sessions}</div>
                </div>
                <div class="stat-card">
                    <div class="label"><i class="fas fa-clock"></i> Horas entrenadas</div>
                    <div class="value">${s.hours_trained}<span style="font-size:1rem;font-weight:400"> h</span></div>
                </div>
                <div class="stat-card">
                    <div class="label"><i class="fas fa-dollar-sign"></i> Total invertido</div>
                    <div class="value" style="font-size:1.7rem">$${parseFloat(s.total_spent).toFixed(2)}</div>
                </div>
            </div>
        `;

        // Next session
        if (s.next_session) {
            document.getElementById('next-session-section').innerHTML = `
                <div class="section-header"><h2>Próxima Sesión</h2></div>
                <div class="card" style="display:flex;align-items:center;gap:20px;border-color:var(--primary)">
                    <div style="width:60px;height:60px;background:var(--primary-glow);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.5rem;color:var(--primary)">
                        <i class="fas fa-bolt"></i>
                    </div>
                    <div style="flex:1">
                        <p style="color:var(--text-muted);font-size:.85rem">Con ${s.next_session.trainer_name}</p>
                        <h3>${formatDate(s.next_session.booking_date)}</h3>
                        <p style="color:var(--primary);font-size:.9rem;margin-top:4px"><i class="fas fa-clock"></i> ${formatTime(s.next_session.start_time)}</p>
                    </div>
                    <button class="btn btn-outline btn-sm" onclick="navigate('bookings')">Ver detalle</button>
                </div>
            `;
        }

        // Sessions by month chart (mini)
        if (s.sessions_by_month?.length) {
            const maxVal = Math.max(...s.sessions_by_month.map(m => m.count));
            const bars = s.sessions_by_month.map(m => {
                const pct = maxVal > 0 ? (m.count / maxVal * 100) : 0;
                const month = new Date(m.month + '-01').toLocaleDateString('es-MX', { month: 'short' });
                return `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:1">
                    <span style="font-size:.75rem;color:var(--text-muted)">${m.count}</span>
                    <div style="width:100%;background:var(--border);border-radius:4px;height:80px;display:flex;align-items:flex-end">
                        <div style="width:100%;height:${pct}%;background:var(--primary);border-radius:4px;transition:.5s"></div>
                    </div>
                    <span style="font-size:.75rem;color:var(--text-muted);text-transform:capitalize">${month}</span>
                </div>`;
            }).join('');
            document.getElementById('top-trainers-section').innerHTML = `
                <div class="section-header"><h2>Sesiones por Mes</h2></div>
                <div class="card">
                    <div style="display:flex;gap:12px;align-items:flex-end;height:120px">${bars}</div>
                </div>
            `;
        }

    } else if (user.role === 'trainer') {
        document.getElementById('stats-section').innerHTML = `
            <div class="stats-grid">
                <div class="stat-card"><div class="label">Total Reservas</div><div class="value">${s.total_bookings}</div></div>
                <div class="stat-card"><div class="label">Sesiones Completadas</div><div class="value">${s.completed_sessions}</div></div>
                <div class="stat-card"><div class="label">Clientes Únicos</div><div class="value">${s.unique_clients}</div></div>
                <div class="stat-card"><div class="label">Ingresos Totales</div><div class="value" style="font-size:1.7rem">$${parseFloat(s.total_earned).toFixed(0)}</div></div>
            </div>
        `;
        if (s.pending_bookings?.length) {
            const list = s.pending_bookings.map(b => `
                <div class="booking-item">
                    ${renderAvatar(b.client_name, 44)}
                    <div style="flex:1">
                        <p style="font-weight:600">${b.client_name}</p>
                        <p style="color:var(--text-muted);font-size:.85rem">${formatDate(b.booking_date)} · ${formatTime(b.start_time)} (${b.session_type})</p>
                    </div>
                    <div style="display:flex;gap:8px">
                        <button class="btn btn-primary btn-sm" onclick="updateBookingStatus(${b.id},'confirmed')">Confirmar</button>
                        <button class="btn btn-outline btn-sm" onclick="updateBookingStatus(${b.id},'cancelled')">Rechazar</button>
                    </div>
                </div>
            `).join('');
            document.getElementById('next-session-section').innerHTML = `
                <div class="section-header"><h2>Reservas Pendientes <span style="color:var(--warning)">(${s.pending_bookings.length})</span></h2></div>
                ${list}
            `;
        }
    } else if (user.role === 'admin') {
        document.getElementById('stats-section').innerHTML = `
            <div class="stats-grid">
                <div class="stat-card"><div class="label"><i class="fas fa-users"></i> Clientes</div><div class="value">${s.total_clients}</div></div>
                <div class="stat-card"><div class="label"><i class="fas fa-id-badge"></i> Entrenadores</div><div class="value">${s.total_trainers}</div></div>
                <div class="stat-card"><div class="label"><i class="fas fa-calendar-check"></i> Reservas Totales</div><div class="value">${s.total_bookings}</div></div>
                <div class="stat-card"><div class="label"><i class="fas fa-money-bill-wave"></i> Ingresos Totales</div><div class="value" style="color:var(--primary)">$${parseFloat(s.total_revenue || 0).toFixed(0)}</div></div>
            </div>
        `;
        if (s.recent_bookings?.length) {
            const list = s.recent_bookings.map(b => `
                <div class="booking-item">
                    <div style="flex:1">
                        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                            <p style="font-weight:600">${b.client_name} → ${b.trainer_name}</p>
                            <span class="status-badge status-${b.status}">${b.status}</span>
                        </div>
                        <p style="color:var(--text-muted);font-size:.85rem;margin-top:4px">
                            <i class="fas fa-calendar"></i> ${formatDate(b.booking_date)} · ${formatTime(b.start_time)}
                        </p>
                    </div>
                    <span style="font-weight:700;color:var(--primary)">$${parseFloat(b.price).toFixed(2)}</span>
                </div>
            `).join('');
            document.getElementById('next-session-section').innerHTML = `
                <div class="section-header"><h2>Reservas Recientes</h2></div>
                ${list}
            `;
        }
    }
}

async function updateBookingStatus(id, status) {
    const res = await API.bookings.updateStatus(id, status);
    if (res.success) {
        showToast(`Reserva ${status === 'confirmed' ? 'confirmada' : 'rechazada'}`, status === 'confirmed' ? 'success' : 'warning');
        navigate('home');
    } else {
        showToast(res.message, 'error');
    }
}
