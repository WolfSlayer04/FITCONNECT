/**
 * FitConnect API Client
 * Centralizes all API calls and token management
 */
const API = (() => {
    const BASE = 'http://localhost:8000/api';

    function getToken() {
        return localStorage.getItem('fc_token');
    }

    function setAuth(token, user) {
        localStorage.setItem('fc_token', token);
        localStorage.setItem('fc_user', JSON.stringify(user));
    }

    function clearAuth() {
        localStorage.removeItem('fc_token');
        localStorage.removeItem('fc_user');
    }

    function getUser() {
        try {
            return JSON.parse(localStorage.getItem('fc_user')) || null;
        } catch {
            return null;
        }
    }

    async function request(endpoint, options = {}) {
        const token = getToken();
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                ...options.headers,
            },
            ...options,
        };
        if (config.body && typeof config.body === 'object') {
            config.body = JSON.stringify(config.body);
        }

        try {
            const res = await fetch(`${BASE}${endpoint}`, config);
            const data = await res.json();
            if (res.status === 401) {
                clearAuth();
                window.location.href = '/login.html';
            }
            return { ok: res.ok, status: res.status, ...data };
        } catch (err) {
            return { ok: false, success: false, message: 'Error de conexión con el servidor.' };
        }
    }

    return {
        getToken, setAuth, clearAuth, getUser,

        // Auth
        auth: {
            login:    (body) => request('/auth/?action=login',    { method: 'POST', body }),
            register: (body) => request('/auth/?action=register', { method: 'POST', body }),
            me:       ()     => request('/auth/?action=me',       { method: 'POST' }),
        },

        // Trainers
        trainers: {
            list:        (params = {}) => request('/trainers/?action=list&'    + new URLSearchParams(params)),
            detail:      (id)          => request(`/trainers/?action=detail&id=${id}`),
            specialties: ()            => request('/trainers/?action=specialties'),
            update:      (body)        => request('/trainers/?action=update',   { method: 'PUT', body }),
        },

        // Bookings
        bookings: {
            my:             (params = {}) => request('/bookings/?action=my&'              + new URLSearchParams(params)),
            slots:          (trainer_id, date) => request(`/bookings/?action=available_slots&trainer_id=${trainer_id}&date=${date}`),
            create:         (body)        => request('/bookings/?action=create',          { method: 'POST', body }),
            updateStatus:   (id, status)  => request(`/bookings/?action=status&id=${id}`,{ method: 'PUT',  body: { status } }),
        },

        // Stats
        stats: {
            summary:          ()     => request('/stats/?action=summary'),
            notifications:    ()     => request('/stats/?action=notifications'),
            readNotifications:()     => request('/stats/?action=read_notifications', { method: 'POST' }),
        },

        // Reviews
        reviews: {
            forTrainer: (trainer_id) => request(`/reviews/?action=trainer&trainer_id=${trainer_id}`),
            create:     (body)       => request('/reviews/?action=create', { method: 'POST', body }),
        },

        // Users / Profile
        users: {
            profile:        ()         => request('/users/?action=profile'),
            updateProfile:  (body)     => request('/users/?action=update',         { method: 'PUT', body }),
            list:           (params={})=> request('/users/?action=list&'           + new URLSearchParams(params)),
            setRole:        (id, role) => request(`/users/?action=role&id=${id}`,  { method: 'PUT', body: { role } }),
            toggleTrainer:  (id)       => request(`/users/?action=toggle_trainer&id=${id}`, { method: 'PUT' }),
            deleteUser:     (id)       => request(`/users/?action=delete&id=${id}`,{ method: 'DELETE' }),
            myClients:      ()         => request('/users/?action=my_clients'),
        },

        // Messages
        messages: {
            conversations: ()           => request('/messages/?action=conversations'),
            thread:        (with_id)    => request(`/messages/?action=thread&with=${with_id}`),
            send:          (body)       => request('/messages/?action=send', { method: 'POST', body }),
        },
    };
})();

// Globally accessible toast notifications
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 400); }, 3500);
}

function formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function formatTime(timeStr) {
    if (!timeStr) return '-';
    const [h, m] = timeStr.split(':');
    const d = new Date(); d.setHours(h, m);
    return d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
}

function renderAvatar(name, size = 40) {
    const initials = name?.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase() || '??';
    const colors = ['#c3ff00', '#ff6b35', '#4caf50', '#9c27b0', '#2196f3', '#ff9800'];
    const color  = colors[name?.charCodeAt(0) % colors.length || 0];
    return `<div class="avatar" style="width:${size}px;height:${size}px;background:${color};color:#000;font-size:${size * 0.36}px">${initials}</div>`;
}

function renderStars(rating, interactive = false, bookingId = null) {
    let html = '<div class="stars">';
    for (let i = 1; i <= 5; i++) {
        const cls = i <= Math.round(rating) ? 'fas fa-star' : 'far fa-star';
        if (interactive) {
            html += `<i class="${cls} star-interactive" data-val="${i}" data-booking="${bookingId}"></i>`;
        } else {
            html += `<i class="${cls}"></i>`;
        }
    }
    html += '</div>';
    return html;
}
