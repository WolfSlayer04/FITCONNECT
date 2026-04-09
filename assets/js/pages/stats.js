// ============================================================
// STATS PAGE — Advanced analytics for client & trainer
// ============================================================
async function stats(container, user) {
    container.innerHTML = `
        <div class="page-header">
            <div class="page-title"><h1>Estadísticas</h1><p>Análisis detallado de tu actividad</p></div>
        </div>
        <div class="page-body" id="stats-body">
            <div class="page-loader"><div class="spinner"></div></div>
        </div>
    `;

    const res = await API.stats.summary();
    if (!res.success) { showToast('Error al cargar estadísticas', 'error'); return; }
    const s = res.data;
    const body = document.getElementById('stats-body');

    if (user.role === 'client') {
        body.innerHTML = `
            <div class="stats-grid">
                <div class="stat-card"><div class="label"><i class="fas fa-calendar-check"></i> Total Sesiones</div><div class="value">${s.total_sessions}</div></div>
                <div class="stat-card"><div class="label"><i class="fas fa-flag-checkered"></i> Completadas</div><div class="value">${s.completed_sessions}</div></div>
                <div class="stat-card"><div class="label"><i class="fas fa-clock"></i> Horas entrenadas</div><div class="value">${s.hours_trained} <span style="font-size:1rem">h</span></div></div>
                <div class="stat-card"><div class="label"><i class="fas fa-wallet"></i> Inversión total</div><div class="value" style="font-size:1.6rem;color:var(--primary)">$${parseFloat(s.total_spent).toFixed(2)}</div></div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:20px">
                <div class="card">
                    <div class="section-header"><h2>Actividad Mensual</h2></div>
                    ${buildBarChart(s.sessions_by_month, 'count', 'month', 'Sesiones')}
                </div>
                <div class="card">
                    <div class="section-header"><h2>Mis Entrenadores</h2></div>
                    ${s.top_trainers?.length ? s.top_trainers.map(t => `
                        <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)">
                            <div style="display:flex;align-items:center;gap:10px">
                                ${renderAvatar(t.name, 34)}
                                <span style="font-size:.9rem">${t.name}</span>
                            </div>
                            <span style="font-weight:700;color:var(--primary)">${t.sessions} ses.</span>
                        </div>
                    `).join('') : '<p style="color:var(--text-muted)">Sin datos aún.</p>'}
                </div>
            </div>
        `;
    } else if (user.role === 'trainer') {
        body.innerHTML = `
            <div class="stats-grid">
                <div class="stat-card"><div class="label"><i class="fas fa-bookmark"></i> Reservas totales</div><div class="value">${s.total_bookings}</div></div>
                <div class="stat-card"><div class="label"><i class="fas fa-user-friends"></i> Clientes únicos</div><div class="value">${s.unique_clients}</div></div>
                <div class="stat-card"><div class="label"><i class="fas fa-star"></i> Rating promedio</div><div class="value">${parseFloat(s.rating || 0).toFixed(1)} ⭐</div></div>
                <div class="stat-card"><div class="label"><i class="fas fa-money-bill-wave"></i> Ingresos totales</div><div class="value" style="color:var(--primary)">$${parseFloat(s.total_earned).toFixed(0)}</div></div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:20px">
                <div class="card">
                    <div class="section-header"><h2>Sesiones por Mes</h2></div>
                    ${buildBarChart(s.monthly_stats, 'count', 'month', 'Sesiones')}
                </div>
                <div class="card">
                    <div class="section-header"><h2>Ingresos por Mes</h2></div>
                    ${buildBarChart(s.monthly_stats, 'revenue', 'month', 'Ingresos $', true)}
                </div>
            </div>
        `;
    }
}

function buildBarChart(data, valueKey, labelKey, label, isMoney = false) {
    if (!data?.length) return '<p style="color:var(--text-muted);text-align:center;padding:20px">Sin datos suficientes</p>';
    const maxVal = Math.max(...data.map(d => parseFloat(d[valueKey] || 0)));
    const bars = data.map(d => {
        const val = parseFloat(d[valueKey] || 0);
        const pct = maxVal > 0 ? (val / maxVal * 100) : 0;
        const month = d[labelKey] ? new Date(d[labelKey] + '-01').toLocaleDateString('es-MX', { month: 'short' }) : '?';
        const display = isMoney ? `$${val.toFixed(0)}` : val;
        return `
            <div style="display:flex;flex-direction:column;align-items:center;gap:5px;flex:1">
                <span style="font-size:.72rem;color:var(--text-muted)">${display}</span>
                <div style="width:100%;background:var(--border);border-radius:4px;height:90px;display:flex;align-items:flex-end">
                    <div style="width:100%;height:${Math.max(pct, 4)}%;background:var(--primary);border-radius:4px;transition:.6s"></div>
                </div>
                <span style="font-size:.72rem;color:var(--text-muted);text-transform:capitalize">${month}</span>
            </div>`;
    }).join('');
    return `<div style="display:flex;gap:10px;align-items:flex-end;height:140px">${bars}</div>`;
}
