// ============================================================
// TRAINERS PAGE — Catalog with filters, search, and booking modal
// ============================================================
let specialties = [];
let trainersList = [];

async function trainers(container, user) {
    container.innerHTML = `
        <div class="page-header">
            <div class="page-title"><h1>Explorar Entrenadores</h1><p>Encuentra al entrenador perfecto para ti</p></div>
        </div>
        <div class="page-body">
            <div class="filters-bar">
                <input type="text" id="trainer-search" class="form-control search-input" placeholder="🔍  Buscar por nombre, especialidad…" oninput="filterTrainers()">
                <select id="filter-specialty" class="filter-select" onchange="filterTrainers()">
                    <option value="">Todas las especialidades</option>
                </select>
                <select id="filter-sort" class="filter-select" onchange="filterTrainers()">
                    <option value="rating">Mejor valorados</option>
                    <option value="price_asc">Precio: menor a mayor</option>
                    <option value="price_desc">Precio: mayor a menor</option>
                    <option value="reviews">Más reseñas</option>
                </select>
            </div>
            <div id="trainers-grid" class="trainers-grid">
                <div class="page-loader" style="grid-column:1/-1"><div class="spinner"></div></div>
            </div>
        </div>
    `;

    // Load specialties
    const sRes = await API.trainers.specialties();
    if (sRes.success) {
        specialties = sRes.data;
        const sel = document.getElementById('filter-specialty');
        specialties.forEach(s => {
            sel.add(new Option(s.name, s.id));
        });
    }

    await loadTrainers();
}

async function loadTrainers() {
    const search    = document.getElementById('trainer-search')?.value || '';
    const specialty = document.getElementById('filter-specialty')?.value || '';
    const sort      = document.getElementById('filter-sort')?.value || 'rating';

    const params = { sort };
    if (search)    params.search = search;
    if (specialty) params.specialty_id = specialty;

    const res = await API.trainers.list(params);
    const grid = document.getElementById('trainers-grid');

    if (!res.success) {
        grid.innerHTML = `<div class="empty-state"><i class="fas fa-exclamation-circle"></i><p>${res.message}</p></div>`;
        return;
    }

    trainersList = res.data;
    renderTrainersGrid(trainersList);
}

function renderTrainersGrid(list) {
    const grid = document.getElementById('trainers-grid');
    if (!list.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><i class="fas fa-search"></i><p>No se encontraron entrenadores con esos filtros.</p></div>`;
        return;
    }
    grid.innerHTML = list.map(t => `
        <div class="trainer-card" onclick="openTrainerModal(${t.id})">
            <div class="trainer-card-top">
                <div style="flex-shrink:0">${renderAvatar(t.name, 56)}</div>
                <div class="trainer-info">
                    <div class="trainer-name">${t.name}</div>
                    <div class="trainer-specialty" style="color:${t.specialty_color}">
                        <i class="${t.specialty_icon}"></i> ${t.specialty || 'Entrenador General'}
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                        ${t.experience_years ? `<span class="trait-pill"><i class="fas fa-trophy"></i> ${t.experience_years} años exp.</span>` : ''}
                        ${t.location ? `<span class="trait-pill"><i class="fas fa-map-pin"></i> ${t.location}</span>` : ''}
                    </div>
                </div>
            </div>
            <div style="color:var(--text-muted);font-size:.85rem;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">
                ${t.bio || 'Entrenador profesional.'}
            </div>
            <div class="trainer-card-footer">
                <div>
                    ${renderStars(t.rating)}
                    <span style="font-size:.8rem;color:var(--text-muted);margin-left:6px">${parseFloat(t.rating).toFixed(1)} (${t.total_reviews})</span>
                </div>
                <div class="trainer-price">$${parseFloat(t.price_per_hour).toFixed(0)} <span>/ hr</span></div>
            </div>
        </div>
    `).join('');
}

let filterTimeout;
function filterTrainers() {
    clearTimeout(filterTimeout);
    filterTimeout = setTimeout(loadTrainers, 400);
}

// -------------------------------------------------------
// TRAINER DETAIL MODAL
// -------------------------------------------------------
async function openTrainerModal(trainerId) {
    const res = await API.trainers.detail(trainerId);
    if (!res.success) { showToast('Error al cargar perfil', 'error'); return; }
    const t = res.data;

    const daysMap = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const availHtml = t.availability?.length
        ? [...new Map(t.availability.map(a => [a.day_of_week, a])).values()]
            .map(a => `<span class="trait-pill">${daysMap[a.day_of_week]} ${formatTime(a.start_time)}–${formatTime(a.end_time)}</span>`).join('')
        : '<span style="color:var(--text-muted)">No ingresado</span>';

    const reviewsHtml = t.reviews?.length
        ? t.reviews.slice(0, 4).map(r => `
            <div style="padding:14px 0;border-bottom:1px solid var(--border)">
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
                    ${renderAvatar(r.client_name, 32)}
                    <div>
                        <span style="font-weight:600;font-size:.9rem">${r.client_name}</span>
                        <div>${renderStars(r.rating)}</div>
                    </div>
                </div>
                <p style="color:var(--text-muted);font-size:.87rem">${r.comment || ''}</p>
            </div>
        `).join('')
        : '<p style="color:var(--text-muted)">Aún no hay reseñas.</p>';

    const canBook = currentUser?.role === 'client';

    const html = `
        <div class="modal-overlay" id="trainer-modal" onclick="closeModal(event)">
            <div class="modal" style="max-width:580px">
                <div class="modal-header">
                    <div style="display:flex;align-items:center;gap:14px">
                        ${renderAvatar(t.name, 52)}
                        <div>
                            <h2>${t.name}</h2>
                            <p style="color:${t.specialty_color || 'var(--text-muted)'};font-size:.9rem"><i class="${t.specialty_icon}"></i> ${t.specialty}</p>
                        </div>
                    </div>
                    <button class="modal-close" onclick="document.getElementById('trainer-modal').remove()"><i class="fas fa-times"></i></button>
                </div>

                <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:20px">
                    <div class="stat-card" style="flex:1;min-width:120px;padding:16px">
                        <div class="label">Rating</div>
                        <div class="value" style="font-size:1.5rem">${parseFloat(t.rating).toFixed(1)} ⭐</div>
                        <div style="font-size:.75rem;color:var(--text-muted)">${t.total_reviews} reseñas</div>
                    </div>
                    <div class="stat-card" style="flex:1;min-width:120px;padding:16px">
                        <div class="label">Experiencia</div>
                        <div class="value" style="font-size:1.5rem">${t.experience_years} <span style="font-size:.9rem;font-weight:400">años</span></div>
                    </div>
                    <div class="stat-card" style="flex:1;min-width:120px;padding:16px">
                        <div class="label">Precio/hr</div>
                        <div class="value" style="font-size:1.5rem;color:var(--primary)">$${parseFloat(t.price_per_hour).toFixed(0)}</div>
                    </div>
                </div>

                <p style="line-height:1.7;color:rgba(255,255,255,.8);margin-bottom:16px">${t.bio || ''}</p>

                <div style="margin-bottom:16px">
                    <p style="font-weight:700;margin-bottom:8px">Certificaciones</p>
                    <p style="color:var(--text-muted);font-size:.9rem">${t.certifications || 'No especificadas'}</p>
                </div>

                <div style="margin-bottom:20px">
                    <p style="font-weight:700;margin-bottom:8px">Disponibilidad</p>
                    <div style="display:flex;flex-wrap:wrap;gap:8px">${availHtml}</div>
                </div>

                <div style="margin-bottom:24px">
                    <p style="font-weight:700;margin-bottom:12px">Reseñas recientes</p>
                    ${reviewsHtml}
                </div>

                ${canBook ? `
                    <button class="btn btn-primary btn-full" onclick="openBookingModal(${t.id}, '${t.name}', ${t.price_per_hour})">
                        <i class="fas fa-calendar-plus"></i> Reservar Sesión
                    </button>
                ` : ''}
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
}

// -------------------------------------------------------
// BOOKING MODAL
// -------------------------------------------------------
async function openBookingModal(trainerId, trainerName, pricePerHour) {
    document.getElementById('trainer-modal')?.remove();

    const today = new Date().toISOString().split('T')[0];
    const html = `
        <div class="modal-overlay" id="booking-modal" onclick="closeModal(event)">
            <div class="modal">
                <div class="modal-header">
                    <h2><i class="fas fa-calendar-plus" style="color:var(--primary)"></i> Reservar con ${trainerName}</h2>
                    <button class="modal-close" onclick="document.getElementById('booking-modal').remove()"><i class="fas fa-times"></i></button>
                </div>
                <div class="form-group">
                    <label class="form-label">Fecha de la sesión</label>
                    <input type="date" id="book-date" class="form-control" min="${today}" onchange="loadSlots(${trainerId})">
                </div>
                <div id="slots-section" style="margin-bottom:18px;display:none">
                    <label class="form-label">Horarios disponibles</label>
                    <div id="slots-grid" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"></div>
                </div>
                <div class="form-group">
                    <label class="form-label">Tipo de sesión</label>
                    <select id="book-type" class="form-control">
                        <option value="presencial">Presencial</option>
                        <option value="online">Online (videollamada)</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Notas para el entrenador</label>
                    <textarea id="book-notes" class="form-control" rows="2" placeholder="Objetivos, lesiones, preferencias…"></textarea>
                </div>
                <div id="book-price-display" style="display:none;background:var(--bg-input);border-radius:8px;padding:14px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center">
                    <span style="color:var(--text-muted)">Total estimado</span>
                    <span style="font-size:1.3rem;font-weight:800;color:var(--primary)">$${parseFloat(pricePerHour).toFixed(2)}</span>
                </div>
                <button class="btn btn-primary btn-full" id="confirm-book-btn" onclick="confirmBooking(${trainerId})" disabled>
                    <i class="fas fa-check"></i> Confirmar Reserva
                </button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
}

let selectedSlot = null;

async function loadSlots(trainerId) {
    selectedSlot = null;
    const date = document.getElementById('book-date').value;
    if (!date) return;

    const sect = document.getElementById('slots-section');
    const grid = document.getElementById('slots-grid');
    sect.style.display = 'block';
    grid.innerHTML = '<div class="spinner"></div>';
    document.getElementById('confirm-book-btn').disabled = true;

    const res = await API.bookings.slots(trainerId, date);
    if (!res.success) { grid.innerHTML = '<p style="color:var(--text-muted)">No hay datos de disponibilidad</p>'; return; }

    const slots = res.data;
    if (!slots.length) { grid.innerHTML = '<p style="color:var(--text-muted)">Sin disponibilidad ese día</p>'; return; }

    grid.innerHTML = slots.map(s => `
        <button class="btn ${s.available ? 'btn-outline' : 'btn-ghost'} btn-sm slot-btn"
            style="${!s.available ? 'opacity:.35;cursor:not-allowed;text-decoration:line-through' : 'cursor:pointer'}"
            ${!s.available ? 'disabled' : ''}
            onclick="selectSlot(this, '${s.start}', '${s.end}')">
            ${formatTime(s.start)}
        </button>
    `).join('');
}

function selectSlot(el, start, end) {
    document.querySelectorAll('.slot-btn').forEach(b => { b.classList.remove('btn-primary'); b.classList.add('btn-outline'); });
    el.classList.remove('btn-outline'); el.classList.add('btn-primary');
    selectedSlot = { start, end };
    document.getElementById('confirm-book-btn').disabled = false;
}

async function confirmBooking(trainerId) {
    if (!selectedSlot) return;
    const btn = document.getElementById('confirm-book-btn');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Procesando…';

    const res = await API.bookings.create({
        trainer_id:   trainerId,
        booking_date: document.getElementById('book-date').value,
        start_time:   selectedSlot.start,
        end_time:     selectedSlot.end,
        session_type: document.getElementById('book-type').value,
        notes:        document.getElementById('book-notes').value,
    });

    document.getElementById('booking-modal')?.remove();

    if (res.success) {
        showToast(`¡Reserva creada! Total: $${parseFloat(res.data.price).toFixed(2)}`, 'success');
        navigate('bookings');
    } else {
        showToast(res.message, 'error');
    }
}

function closeModal(e) {
    if (e.target.classList.contains('modal-overlay')) e.target.remove();
}
