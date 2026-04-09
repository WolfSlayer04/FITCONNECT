<?php
require_once __DIR__ . '/../../includes/Database.php';
require_once __DIR__ . '/../../api/helpers.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: ' . CORS_ORIGIN);
header('Access-Control-Allow-Methods: GET, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

$method  = $_SERVER['REQUEST_METHOD'];
$action  = $_GET['action'] ?? '';
$id      = isset($_GET['id']) ? (int)$_GET['id'] : null;
$db      = Database::getInstance()->getConnection();
$payload = requireAuth();

// -------------------------------------------------------
// GET /api/users/?action=profile — Perfil propio
// -------------------------------------------------------
if ($method === 'GET' && $action === 'profile') {
    $stmt = $db->prepare("
        SELECT u.id, u.name, u.email, u.role, u.avatar, u.phone, u.bio, u.created_at,
               t.id as trainer_id, t.price_per_hour, t.rating, t.total_reviews,
               t.location, t.specialty_id, t.experience_years, t.certifications,
               t.languages, t.is_available,
               s.name as specialty_name
        FROM users u
        LEFT JOIN trainers t ON u.id = t.user_id
        LEFT JOIN specialties s ON t.specialty_id = s.id
        WHERE u.id = ?
    ");
    $stmt->execute([$payload['sub']]);
    $user = $stmt->fetch();
    if (!$user) respond(false, null, 'Usuario no encontrado', 404);
    respond(true, $user, 'OK');
}

// -------------------------------------------------------
// PUT /api/users/?action=update — Actualizar perfil propio
// -------------------------------------------------------
if ($method === 'PUT' && $action === 'update') {
    $body = getBody();
    $fields = [];
    $params = [];

    $allowed = ['name', 'phone', 'bio'];
    foreach ($allowed as $field) {
        if (array_key_exists($field, $body)) {
            $fields[] = "$field = ?";
            $params[]  = $body[$field];
        }
    }
    if (empty($fields)) respond(false, null, 'Nada que actualizar', 422);

    $params[] = $payload['sub'];
    $db->prepare("UPDATE users SET " . implode(', ', $fields) . " WHERE id = ?")->execute($params);

    respond(true, null, 'Perfil actualizado correctamente');
}

// -------------------------------------------------------
// GET /api/users/?action=list — Admin: listar todos los usuarios
// -------------------------------------------------------
if ($method === 'GET' && $action === 'list') {
    requireRole($payload, ['admin']);

    $where  = '1=1';
    $params = [];

    if (!empty($_GET['role'])) {
        $where   .= ' AND u.role = ?';
        $params[] = $_GET['role'];
    }
    if (!empty($_GET['search'])) {
        $where   .= ' AND (u.name LIKE ? OR u.email LIKE ?)';
        $like     = '%' . $_GET['search'] . '%';
        $params[] = $like;
        $params[] = $like;
    }

    $stmt = $db->prepare("
        SELECT u.id, u.name, u.email, u.role, u.phone, u.created_at,
               t.id as trainer_id, t.rating, t.is_available,
               (SELECT COUNT(*) FROM bookings WHERE client_id = u.id) as total_bookings_client,
               (SELECT COUNT(*) FROM bookings WHERE trainer_id = t.id) as total_bookings_trainer
        FROM users u
        LEFT JOIN trainers t ON u.id = t.user_id
        WHERE $where
        ORDER BY u.created_at DESC
    ");
    $stmt->execute($params);
    respond(true, $stmt->fetchAll(), 'OK');
}

// -------------------------------------------------------
// PUT /api/users/?action=role&id=X — Admin: cambiar rol
// -------------------------------------------------------
if ($method === 'PUT' && $action === 'role' && $id) {
    requireRole($payload, ['admin']);
    if ($id == $payload['sub']) respond(false, null, 'No puedes cambiar tu propio rol', 400);

    $body = getBody();
    $error = validate($body, ['role']);
    if ($error) respond(false, null, $error, 422);

    $allowed = ['client', 'trainer', 'admin'];
    if (!in_array($body['role'], $allowed)) respond(false, null, 'Rol inválido', 422);

    $db->prepare("UPDATE users SET role = ? WHERE id = ?")->execute([$body['role'], $id]);

    // Si cambia a trainer y no tiene perfil, crear uno vacío
    if ($body['role'] === 'trainer') {
        $stmt = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
        $stmt->execute([$id]);
        if (!$stmt->fetch()) {
            $db->prepare("INSERT INTO trainers (user_id, price_per_hour) VALUES (?, 0)")->execute([$id]);
        }
    }

    respond(true, null, 'Rol actualizado');
}

// -------------------------------------------------------
// PUT /api/users/?action=toggle_trainer&id=X — Admin: activar/desactivar entrenador
// -------------------------------------------------------
if ($method === 'PUT' && $action === 'toggle_trainer' && $id) {
    requireRole($payload, ['admin']);
    $stmt = $db->prepare("SELECT is_available FROM trainers WHERE user_id = ?");
    $stmt->execute([$id]);
    $t = $stmt->fetch();
    if (!$t) respond(false, null, 'Entrenador no encontrado', 404);

    $newVal = $t['is_available'] ? 0 : 1;
    $db->prepare("UPDATE trainers SET is_available = ? WHERE user_id = ?")->execute([$newVal, $id]);
    respond(true, ['is_available' => $newVal], 'Estado actualizado');
}

// -------------------------------------------------------
// DELETE /api/users/?action=delete&id=X — Admin: eliminar usuario
// -------------------------------------------------------
if ($method === 'DELETE' && $action === 'delete' && $id) {
    requireRole($payload, ['admin']);
    if ($id == $payload['sub']) respond(false, null, 'No puedes eliminarte a ti mismo', 400);

    $db->prepare("DELETE FROM users WHERE id = ?")->execute([$id]);
    respond(true, null, 'Usuario eliminado');
}

// -------------------------------------------------------
// GET /api/users/?action=my_clients — Entrenador: sus clientes únicos
// -------------------------------------------------------
if ($method === 'GET' && $action === 'my_clients') {
    requireRole($payload, ['trainer']);

    $stmt = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
    $stmt->execute([$payload['sub']]);
    $trainer = $stmt->fetch();
    if (!$trainer) respond(false, null, 'Perfil de entrenador no encontrado', 404);

    $stmt = $db->prepare("
        SELECT
            u.id, u.name, u.email, u.phone, u.avatar, u.created_at,
            COUNT(b.id) as total_sessions,
            SUM(CASE WHEN b.status = 'completed' THEN 1 ELSE 0 END) as completed_sessions,
            MAX(b.booking_date) as last_booking,
            SUM(b.price) as total_paid
        FROM bookings b
        JOIN users u ON b.client_id = u.id
        WHERE b.trainer_id = ?
        GROUP BY u.id
        ORDER BY last_booking DESC
    ");
    $stmt->execute([$trainer['id']]);
    respond(true, $stmt->fetchAll(), 'OK');
}

respond(false, null, 'Acción no encontrada', 404);
