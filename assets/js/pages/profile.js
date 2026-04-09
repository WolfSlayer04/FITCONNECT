// ============================================================
// PROFILE PAGE — Edit personal data (all roles)
// ============================================================
async function profile(container, user) {
    container.innerHTML = `
        <div class="page-header">
            <div class="page-title"><h1>Mi Perfil</h1><p>Administra tu información personal</p></div>
        </div>
        <div class="page-body">
            <div style="display:grid;grid-template-columns:300px 1fr;gap:24px">
                <!-- Avatar Card -->
                <div>
                    <div class="card" style="text-align:center;padding:32px 24px">
                        <div style="display:flex;justify-content:center;margin-bottom:16px" id="profile-avatar-big">
                            ${renderAvatar(user.name, 90)}
                        </div>
                        <h2 id="profile-name-display" style="font-size:1.3rem">${user.name}</h2>
                        <p style="color:var(--text-muted);font-size:.9rem;margin-top:4px">${user.email}</p>
                        <span class="role-badge" style="margin-top:10px;display:inline-block">
                            ${{ client:'Cliente', trainer:'Entrenador', admin:'Administrador' }[user.role]}
                        </span>
                        <div style="margin-top:20px;padding-top:20px;border-top:1px solid var(--border);text-align:left">
                            <p style="font-size:.8rem;color:var(--text-muted)"><i class="fas fa-calendar"></i> Miembro desde</p>
                            <p style="font-size:.9rem;margin-top:4px" id="member-since">…</p>
                        </div>
                    </div>

                    ${user.role === 'trainer' ? `
                    <div class="card" style="margin-top:16px">
                        <h3 style="margin-bottom:16px"><i class="fas fa-star" style="color:var(--primary)"></i> Mi Calificación</h3>
                        <div style="display:flex;align-items:center;gap:12px">
                            <div style="font-size:2.5rem;font-weight:800;color:var(--primary)" id="profile-rating">–</div>
                            <div>
                                <div id="profile-stars"></div>
                                <p style="font-size:.8rem;color:var(--text-muted);margin-top:4px" id="profile-reviews">Cargando…</p>
                            </div>
                        </div>
                        <button class="btn btn-outline btn-full" style="margin-top:16px" onclick="navigate('trainer-profile')">
                            <i class="fas fa-edit"></i> Editar perfil de entrenador
                        </button>
                    </div>` : ''}
                </div>

                <!-- Edit Form -->
                <div>
                    <div class="card" id="profile-form-card">
                        <h3 style="margin-bottom:20px">Información Personal</h3>
                        <div id="profile-form"><div class="page-loader"><div class="spinner"></div></div></div>
                    </div>

                    <div class="card" style="margin-top:16px">
                        <h3 style="margin-bottom:16px;color:var(--error)"><i class="fas fa-shield-alt"></i> Seguridad</h3>
                        <p style="color:var(--text-muted);font-size:.9rem;margin-bottom:14px">Para cambiar tu contraseña, cierra sesión y usa el flujo de recuperación.</p>
                        <div style="display:flex;gap:10px">
                            <button class="btn btn-danger btn-sm" onclick="if(confirm('¿Seguro que deseas cerrar sesión?')) logout()">
                                <i class="fas fa-sign-out-alt"></i> Cerrar Sesión
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Load profile data from API
    const res = await API.users.profile();
    if (!res.success) { showToast('Error al cargar perfil', 'error'); return; }
    const p = res.data;

    // Member since
    const since = new Date(p.created_at).toLocaleDateString('es-MX', { year:'numeric', month:'long', day:'numeric' });
    document.getElementById('member-since').textContent = since;

    // Trainer rating
    if (user.role === 'trainer' && p.rating != null) {
        document.getElementById('profile-rating').textContent = parseFloat(p.rating).toFixed(1);
        document.getElementById('profile-stars').innerHTML     = renderStars(p.rating);
        document.getElementById('profile-reviews').textContent = `${p.total_reviews} reseñas`;
    }

    // Form
    document.getElementById('profile-form').innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
            <div class="form-group">
                <label class="form-label">Nombre completo</label>
                <input type="text" id="pf-name" class="form-control" value="${p.name || ''}">
            </div>
            <div class="form-group">
                <label class="form-label">Teléfono</label>
                <input type="tel" id="pf-phone" class="form-control" value="${p.phone || ''}" placeholder="+52 555-0000">
            </div>
        </div>
        <div class="form-group">
            <label class="form-label">Email (solo lectura)</label>
            <input type="email" class="form-control" value="${p.email || ''}" disabled style="opacity:.5">
        </div>
        <div class="form-group">
            <label class="form-label">Biografía</label>
            <textarea id="pf-bio" class="form-control" rows="4" placeholder="Cuéntanos sobre ti…">${p.bio || ''}</textarea>
        </div>
        <div id="profile-success" style="display:none;background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);color:var(--success);padding:10px 14px;border-radius:8px;margin-bottom:14px;font-size:.9rem">
            <i class="fas fa-check-circle"></i> Perfil actualizado correctamente
        </div>
        <button class="btn btn-primary" id="save-profile-btn" onclick="saveProfile()">
            <i class="fas fa-save"></i> Guardar Cambios
        </button>
    `;
}

async function saveProfile() {
    const btn = document.getElementById('save-profile-btn');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Guardando…';

    const res = await API.users.updateProfile({
        name:  document.getElementById('pf-name').value,
        phone: document.getElementById('pf-phone').value,
        bio:   document.getElementById('pf-bio').value,
    });

    btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Guardar Cambios';

    if (res.success) {
        // Update sidebar name
        currentUser.name = document.getElementById('pf-name').value;
        document.getElementById('profile-name-display').textContent = currentUser.name;
        buildSidebar(currentUser);
        const suc = document.getElementById('profile-success');
        if (suc) { suc.style.display = 'block'; setTimeout(() => suc.style.display = 'none', 3000); }
    } else {
        showToast(res.message, 'error');
    }
}
