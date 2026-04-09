// ============================================================
// ADMIN PAGE — User Management (admin-only)
// ============================================================
async function adminPage(container, user) {
    if (user.role !== 'admin') {
        container.innerHTML = `<div class="page-loader"><i class="fas fa-lock" style="font-size:2rem;color:var(--error)"></i><p style="color:var(--text-muted)">Acceso restringido a administradores</p></div>`;
        return;
    }

    container.innerHTML = `
        <div class="page-header">
            <div class="page-title"><h1>Gestión de Usuarios</h1><p>Administra todos los usuarios de la plataforma</p></div>
        </div>
        <div class="page-body">
            <div class="filters-bar">
                <input type="text" id="admin-search" class="form-control search-input" placeholder="🔍 Buscar por nombre o email…" oninput="adminSearch()">
                <select id="admin-role-filter" class="filter-select" onchange="adminSearch()">
                    <option value="">Todos los roles</option>
                    <option value="client">Clientes</option>
                    <option value="trainer">Entrenadores</option>
                    <option value="admin">Admins</option>
                </select>
                <button class="btn btn-primary btn-sm" onclick="loadAdminUsers()">
                    <i class="fas fa-sync-alt"></i> Actualizar
                </button>
            </div>

            <div class="card" style="overflow:hidden">
                <div id="admin-table-wrap">
                    <div class="page-loader"><div class="spinner"></div></div>
                </div>
            </div>
        </div>

        <!-- Add User Modal Trigger -->
        <div style="margin-top:16px;padding:0 36px 48px">
            <button class="btn btn-outline" onclick="openAddUserModal()">
                <i class="fas fa-user-plus"></i> Crear Usuario Manualmente
            </button>
        </div>
    `;

    await loadAdminUsers();
}

async function loadAdminUsers() {
    const search = document.getElementById('admin-search')?.value || '';
    const role   = document.getElementById('admin-role-filter')?.value || '';
    const params = {};
    if (search) params.search = search;
    if (role)   params.role   = role;

    const res = await API.users.list(params);
    const wrap = document.getElementById('admin-table-wrap');

    if (!res.success) { wrap.innerHTML = `<div class="empty-state"><p>${res.message}</p></div>`; return; }

    const users = res.data;
    if (!users.length) {
        wrap.innerHTML = `<div class="empty-state"><i class="fas fa-users"></i><p>No se encontraron usuarios.</p></div>`;
        return;
    }

    const roleColors = { client: '#2196f3', trainer: '#4caf50', admin: '#ff9800' };
    const roleIcons  = { client: 'fa-user', trainer: 'fa-id-badge', admin: 'fa-crown' };

    wrap.innerHTML = `
        <table style="width:100%;border-collapse:collapse">
            <thead>
                <tr style="border-bottom:2px solid var(--border);text-align:left">
                    <th style="padding:12px 16px;font-size:.8rem;color:var(--text-muted);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Usuario</th>
                    <th style="padding:12px 16px;font-size:.8rem;color:var(--text-muted);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Rol</th>
                    <th style="padding:12px 16px;font-size:.8rem;color:var(--text-muted);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Actividad</th>
                    <th style="padding:12px 16px;font-size:.8rem;color:var(--text-muted);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Miembro desde</th>
                    <th style="padding:12px 16px;font-size:.8rem;color:var(--text-muted);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Acciones</th>
                </tr>
            </thead>
            <tbody>
                ${users.map(u => `
                    <tr style="border-bottom:1px solid var(--border);transition:.15s" onmouseover="this.style.background='var(--bg-hover)'" onmouseout="this.style.background=''" id="user-row-${u.id}">
                        <td style="padding:14px 16px">
                            <div style="display:flex;align-items:center;gap:12px">
                                ${renderAvatar(u.name, 36)}
                                <div>
                                    <p style="font-weight:600;font-size:.95rem">${u.name}</p>
                                    <p style="font-size:.78rem;color:var(--text-muted)">${u.email}</p>
                                    ${u.phone ? `<p style="font-size:.75rem;color:var(--text-muted)">${u.phone}</p>` : ''}
                                </div>
                            </div>
                        </td>
                        <td style="padding:14px 16px">
                            <span style="padding:4px 10px;border-radius:99px;font-size:.78rem;font-weight:700;background:${roleColors[u.role]}22;color:${roleColors[u.role]}">
                                <i class="fas ${roleIcons[u.role]}"></i> ${u.role}
                            </span>
                            ${u.role === 'trainer' ? `
                                <span style="margin-left:6px;padding:3px 8px;border-radius:99px;font-size:.72rem;background:${u.is_available ? 'rgba(34,197,94,.15)' : 'rgba(255,77,109,.12)'};color:${u.is_available ? 'var(--success)' : 'var(--error)'}">
                                    ${u.is_available ? 'Activo' : 'Inactivo'}
                                </span>` : ''}
                        </td>
                        <td style="padding:14px 16px;font-size:.85rem;color:var(--text-muted)">
                            ${u.role === 'client'  ? `${u.total_bookings_client || 0} reservas` : ''}
                            ${u.role === 'trainer' ? `${u.total_bookings_trainer || 0} sesiones · ⭐${parseFloat(u.rating || 0).toFixed(1)}` : ''}
                            ${u.role === 'admin'   ? '<span style="color:var(--primary)">Administrador</span>' : ''}
                        </td>
                        <td style="padding:14px 16px;font-size:.82rem;color:var(--text-muted)">
                            ${new Date(u.created_at).toLocaleDateString('es-MX')}
                        </td>
                        <td style="padding:14px 16px">
                            <div style="display:flex;gap:6px;flex-wrap:wrap">
                                ${u.role === 'trainer' ? `
                                    <button class="btn btn-outline btn-sm" onclick="adminToggleTrainer(${u.id})" title="${u.is_available ? 'Desactivar' : 'Activar'} entrenador">
                                        <i class="fas fa-${u.is_available ? 'pause' : 'play'}"></i>
                                    </button>` : ''}
                                <div style="position:relative">
                                    <select onchange="adminChangeRole(${u.id}, this.value); this.value=''"
                                        style="background:var(--bg-input);border:1px solid var(--border);border-radius:6px;padding:6px 10px;color:var(--text);font-size:.8rem;cursor:pointer"
                                        ${u.id === currentUser.id ? 'disabled title="No puedes cambiar tu propio rol"' : ''}>
                                        <option value="">Cambiar rol…</option>
                                        ${['client','trainer','admin'].filter(r => r !== u.role).map(r => `<option value="${r}">${r}</option>`).join('')}
                                    </select>
                                </div>
                                ${u.id !== currentUser.id ? `
                                    <button class="btn btn-sm" style="background:rgba(255,77,109,.1);color:var(--error);border:1px solid rgba(255,77,109,.2)" onclick="adminDeleteUser(${u.id}, '${u.name}')">
                                        <i class="fas fa-trash"></i>
                                    </button>` : '<span style="font-size:.75rem;color:var(--text-muted)">(tú)</span>'}
                            </div>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <div style="padding:12px 16px;border-top:1px solid var(--border);font-size:.8rem;color:var(--text-muted)">
            ${users.length} usuario${users.length !== 1 ? 's' : ''} encontrado${users.length !== 1 ? 's' : ''}
        </div>
    `;
}

let adminSearchTimeout;
function adminSearch() {
    clearTimeout(adminSearchTimeout);
    adminSearchTimeout = setTimeout(loadAdminUsers, 300);
}

async function adminChangeRole(userId, role) {
    if (!role) return;
    if (!confirm(`¿Cambiar el rol de este usuario a "${role}"?`)) return;

    const res = await API.users.setRole(userId, role);
    if (res.success) {
        showToast(`Rol cambiado a ${role}`, 'success');
        loadAdminUsers();
    } else {
        showToast(res.message, 'error');
    }
}

async function adminToggleTrainer(userId) {
    const res = await API.users.toggleTrainer(userId);
    if (res.success) {
        showToast(`Entrenador ${res.data.is_available ? 'activado' : 'desactivado'}`, 'success');
        loadAdminUsers();
    } else {
        showToast(res.message, 'error');
    }
}

async function adminDeleteUser(userId, name) {
    if (!confirm(`¿Eliminar al usuario "${name}"? Esta acción no se puede deshacer.`)) return;

    const res = await API.users.deleteUser(userId);
    if (res.success) {
        showToast(`Usuario "${name}" eliminado`, 'warning');
        loadAdminUsers();
    } else {
        showToast(res.message, 'error');
    }
}

function openAddUserModal() {
    const html = `
        <div class="modal-overlay" id="add-user-modal" onclick="closeModal(event)">
            <div class="modal" style="max-width:440px">
                <div class="modal-header">
                    <h2><i class="fas fa-user-plus" style="color:var(--primary)"></i> Crear Usuario</h2>
                    <button class="modal-close" onclick="document.getElementById('add-user-modal').remove()"><i class="fas fa-times"></i></button>
                </div>
                <div id="add-user-err" class="error-msg" style="display:none"></div>
                <div class="form-group"><label class="form-label">Nombre</label><input type="text" id="nu-name" class="form-control" placeholder="Nombre completo"></div>
                <div class="form-group"><label class="form-label">Email</label><input type="email" id="nu-email" class="form-control" placeholder="email@ejemplo.com"></div>
                <div class="form-group"><label class="form-label">Contraseña</label><input type="password" id="nu-pass" class="form-control" placeholder="Mínimo 8 caracteres"></div>
                <div class="form-group"><label class="form-label">Rol</label>
                    <select id="nu-role" class="form-control">
                        <option value="client">Cliente</option>
                        <option value="trainer">Entrenador</option>
                        <option value="admin">Admin</option>
                    </select>
                </div>
                <button class="btn btn-primary btn-full" onclick="submitAddUser()"><i class="fas fa-save"></i> Crear Usuario</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
}

async function submitAddUser() {
    const err = document.getElementById('add-user-err');
    const res = await API.auth.register({
        name:     document.getElementById('nu-name').value,
        email:    document.getElementById('nu-email').value,
        password: document.getElementById('nu-pass').value,
        role:     document.getElementById('nu-role').value,
    });
    if (res.success) {
        document.getElementById('add-user-modal')?.remove();
        showToast('Usuario creado exitosamente', 'success');
        loadAdminUsers();
    } else {
        err.textContent = res.message;
        err.style.display = 'block';
    }
}

function closeModal(e) {
    if (e.target.classList.contains('modal-overlay')) e.target.remove();
}
