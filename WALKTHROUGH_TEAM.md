# 🤝 Guía de Colaboración para el Equipo

Esta guía explica cómo cada integrante debe trabajar en su módulo correspondiente para mantener la integridad del sistema.

## 🏗️ Filosofía del Proyecto: SPA + API
El sistema funciona como una **Single Page Application (SPA)**. 
- Cada módulo de UI vive en `assets/js/pages/`.
- Cada módulo de Backend vive en `api/[modulo]/`.
- La comunicación se hace exclusivamente a través del objeto global `API` definido en `assets/js/api.js`.

---

## 🛠️ Distribución de Tareas

### Integrante 1: Core & Usuarios (Auth/Admin)
**Responsabilidades:**
- Mantener `api/auth/` y `api/users/`.
- Gestionar la tabla `users`.
- Desarrollar `assets/js/pages/profile.js` y `admin.js`.
- **Tarea clave:** Asegurar que los tokens JWT sean válidos.

### Integrante 2: Catálogo & Perfiles (Trainers)
**Responsabilidades:**
- Mantener `api/trainers/` y `api/reviews/`.
- Gestionar tablas `trainers`, `specialties` y `reviews`.
- Desarrollar `assets/js/pages/trainers.js` y `trainer-profile.js`.
- **Tarea clave:** Gestión de filtros y cálculo de ratings (estrellas).

### Integrante 3: Agenda & Transacciones (Bookings)
**Responsabilidades:**
- Mantener `api/bookings/`.
- Gestionar tablas `bookings` y `trainer_availability`.
- Desarrollar `assets/js/pages/bookings.js`.
- **Tarea clave:** Validación de horarios disponibles y estados de pago.

### Integrante 4: Análisis & Mensajería (Stats/Messages)
**Responsabilidades:**
- Mantener `api/stats/`, `api/messages/` y notificaciones.
- Gestionar tablas `messages`, `notifications`.
- Desarrollar `assets/js/pages/home.js`, `stats.js` y `messages.js`.
- **Tarea clave:** Agregación de datos (JOINs complejos) para reportes.

---

## 🚦 Reglas de Oro

1.  **No Modificar `Database.php`**: Es un Singleton. Úsalo con `Database::getInstance()->getConnection()`.
2.  **API Standard**: Todos los endpoints deben devolver un JSON con la estructura:
    ```json
    { "success": true, "data": [...], "message": "Opcional" }
    ```
3.  **UI Components**: Usa las funciones globales definidas al final de `assets/js/api.js`:
    - `showToast(msg, type)`
    - `renderAvatar(name, size)`
    - `formatDate(date)`
4.  **Estilos**: No crees CSS nuevo si ya existe en `style.css`. Usa las clases `--primary`, `.card`, `.btn`, etc.

---

## 📂 Cómo agregar una nueva página
1. Crea el archivo JS en `assets/js/pages/tu-pagina.js`.
2. Define la función: `async function tuPagina(container, user) { ... }`.
3. Incluye el script en `dashboard.html`.
4. Agrégalo al objeto `pages` y a la transición `navigate()` en `dashboard.html`.
