// ============================================================
// TRAINER PROFILE PAGE — Edit trainer public profile
// ============================================================
async function trainerProfile(container, user) {
    container.innerHTML = `
        <div class="page-header">
            <div class="page-title"><h1>Mi Perfil de Entrenador</h1><p>Esto es lo que ven tus clientes</p></div>
        </div>
        <div class="page-body">
            <div style="display:grid;grid-template-columns:1fr 1.5fr;gap:24px">
                <div>
                    <div class="card" style="text-align:center;margin-bottom:20px">
                        ${renderAvatar(user.name, 80)}
                        <h2 style="margin-top:14px">${user.name}</h2>
                        <div id="trainer-stats-mini" style="margin-top:16px"></div>
                    </div>
                    <div class="card">
                        <h3 style="margin-bottom:14px">Estado</h3>
                        <div style="display:flex;align-items:center;gap:12px">
                            <span id="avail-label" style="font-size:.9rem;color:var(--text-muted)">Cargando…</span>
                            <button class="btn btn-outline btn-sm" onclick="toggleAvailability()">Cambiar</button>
                        </div>
                    </div>
                </div>

                <div>
                    <div class="card">
                        <h3 style="margin-bottom:20px">Editar Perfil</h3>
                        <div id="profile-form">
                            <div class="page-loader"><div class="spinner"></div></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Load trainer detail
    const meRes = await API.auth.me();
    if (!meRes.success) return;
    const me = meRes.data;

    if (!me.trainer_id) {
        document.getElementById('profile-form').innerHTML = `<p style="color:var(--text-muted)">No tienes perfil de entrenador aún.</p>`;
        return;
    }

    const res = await API.trainers.detail(me.trainer_id);
    if (!res.success) return;
    const t = res.data;

    // Mini stats
    document.getElementById('trainer-stats-mini').innerHTML = `
        <div style="display:flex;justify-content:center;gap:20px">
            <div><div style="font-size:1.4rem;font-weight:800;color:var(--primary)">${parseFloat(t.rating).toFixed(1)}</div><div style="font-size:.75rem;color:var(--text-muted)">Rating</div></div>
            <div><div style="font-size:1.4rem;font-weight:800">${t.total_reviews}</div><div style="font-size:.75rem;color:var(--text-muted)">Reseñas</div></div>
        </div>
    `;

    // Availability toggle
    const setAvailLabel = (val) => {
        const el = document.getElementById('avail-label');
        if (!el) return;
        if (parseInt(val)) { el.innerHTML = '<i class="fas fa-circle" style="color:var(--success)"></i> Disponible'; }
        else { el.innerHTML = '<i class="fas fa-circle" style="color:var(--error)"></i> No disponible'; }
    };
    setAvailLabel(t.is_available);
    window._currentAvail = parseInt(t.is_available);

    window.toggleAvailability = async () => {
        const newVal = window._currentAvail ? 0 : 1;
        const res = await API.trainers.update({ is_available: newVal });
        if (res.success) {
            window._currentAvail = newVal;
            setAvailLabel(newVal);
            showToast('Estado actualizado', 'success');
        } else showToast(res.message, 'error');
    };

    // Load specialties for select
    const specRes = await API.trainers.specialties();
    const specOptions = specRes.success ? specRes.data.map(s =>
        `<option value="${s.id}" ${s.id == t.specialty_id ? 'selected' : ''}>${s.name}</option>`
    ).join('') : '';

    // Edit form
    document.getElementById('profile-form').innerHTML = `
        <div class="form-group">
            <label class="form-label">Especialidad</label>
            <select id="tp-specialty" class="form-control">${specOptions}</select>
        </div>
        <div class="form-group">
            <label class="form-label">Precio por hora (USD)</label>
            <input type="number" id="tp-price" class="form-control" value="${t.price_per_hour}" min="1" step="0.5">
        </div>
        <div class="form-group">
            <label class="form-label">Años de experiencia</label>
            <input type="number" id="tp-exp" class="form-control" value="${t.experience_years || 0}" min="0">
        </div>
        <div class="form-group">
            <label class="form-label">Ubicación</label>
            <input type="text" id="tp-location" class="form-control" value="${t.location || ''}" placeholder="Ciudad, País">
        </div>
        <div class="form-group">
            <label class="form-label">Idiomas</label>
            <input type="text" id="tp-languages" class="form-control" value="${t.languages || 'Español'}" placeholder="Español, Inglés…">
        </div>
        <div class="form-group">
            <label class="form-label">Certificaciones</label>
            <input type="text" id="tp-certs" class="form-control" value="${t.certifications || ''}" placeholder="NASM-CPT, CrossFit L2…">
        </div>
        <div class="form-group">
            <label class="form-label">Biografía</label>
            <textarea id="tp-bio" class="form-control" rows="4">${t.bio || ''}</textarea>
        </div>
        <button class="btn btn-primary btn-full" onclick="saveTrainerProfile()">
            <i class="fas fa-save"></i> Guardar Cambios
        </button>
    `;
}

async function saveTrainerProfile() {
    const btn = document.querySelector('#profile-form .btn-primary');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Guardando…';

    const res = await API.trainers.update({
        specialty_id:    document.getElementById('tp-specialty').value,
        price_per_hour:  document.getElementById('tp-price').value,
        experience_years:document.getElementById('tp-exp').value,
        location:        document.getElementById('tp-location').value,
        languages:       document.getElementById('tp-languages').value,
        certifications:  document.getElementById('tp-certs').value,
        bio:             document.getElementById('tp-bio').value,
    });

    btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Guardar Cambios';

    if (res.success) showToast('Perfil actualizado correctamente', 'success');
    else showToast(res.message, 'error');
}
