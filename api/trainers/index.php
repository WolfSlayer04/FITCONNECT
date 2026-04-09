<?php
require_once __DIR__ . '/../../includes/Database.php';
require_once __DIR__ . '/../../api/helpers.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: ' . CORS_ORIGIN);
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;

$db = Database::getInstance()->getConnection();

// -------------------------------------------------------
// GET /api/trainers/?action=list
// Parámetros opcionales: specialty_id, search, sort, min_price, max_price
// -------------------------------------------------------
if ($method === 'GET' && $action === 'list') {
    $where  = ['t.is_available = 1'];
    $params = [];

    if (!empty($_GET['specialty_id'])) {
        $where[]  = 't.specialty_id = ?';
        $params[] = (int)$_GET['specialty_id'];
    }
    if (!empty($_GET['search'])) {
        $where[]  = '(u.name LIKE ? OR t.bio LIKE ? OR s.name LIKE ?)';
        $like     = '%' . $_GET['search'] . '%';
        $params   = array_merge($params, [$like, $like, $like]);
    }
    if (!empty($_GET['min_price'])) {
        $where[]  = 't.price_per_hour >= ?';
        $params[] = (float)$_GET['min_price'];
    }
    if (!empty($_GET['max_price'])) {
        $where[]  = 't.price_per_hour <= ?';
        $params[] = (float)$_GET['max_price'];
    }

    $sort_map = [
        'rating'    => 't.rating DESC',
        'price_asc' => 't.price_per_hour ASC',
        'price_desc'=> 't.price_per_hour DESC',
        'reviews'   => 't.total_reviews DESC',
    ];
    $sort = $sort_map[$_GET['sort'] ?? ''] ?? 't.rating DESC';

    $sql = "
        SELECT t.id, t.price_per_hour, t.rating, t.total_reviews, t.experience_years,
               t.location, t.certifications, t.is_available,
               u.id as user_id, u.name, u.avatar, u.phone,
               s.name as specialty, s.icon as specialty_icon, s.color as specialty_color,
               t.bio
        FROM trainers t
        JOIN users u ON t.user_id = u.id
        LEFT JOIN specialties s ON t.specialty_id = s.id
        WHERE " . implode(' AND ', $where) . "
        ORDER BY $sort
    ";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $trainers = $stmt->fetchAll();
    respond(true, $trainers, 'OK');
}

// -------------------------------------------------------
// GET /api/trainers/?action=detail&id=1
// -------------------------------------------------------
if ($method === 'GET' && $action === 'detail' && $id) {
    $stmt = $db->prepare("
        SELECT t.id, t.price_per_hour, t.rating, t.total_reviews, t.experience_years,
               t.location, t.certifications, t.languages, t.bio, t.is_available,
               u.id as user_id, u.name, u.avatar, u.phone, u.email,
               s.name as specialty, s.icon as specialty_icon, s.color as specialty_color
        FROM trainers t
        JOIN users u ON t.user_id = u.id
        LEFT JOIN specialties s ON t.specialty_id = s.id
        WHERE t.id = ?
    ");
    $stmt->execute([$id]);
    $trainer = $stmt->fetch();
    if (!$trainer) respond(false, null, 'Entrenador no encontrado', 404);

    // Reviews
    $rStmt = $db->prepare("
        SELECT r.rating, r.comment, r.created_at, u.name as client_name, u.avatar as client_avatar
        FROM reviews r JOIN users u ON r.client_id = u.id
        WHERE r.trainer_id = ?
        ORDER BY r.created_at DESC LIMIT 10
    ");
    $rStmt->execute([$id]);
    $trainer['reviews'] = $rStmt->fetchAll();

    // Disponibilidad
    $aStmt = $db->prepare("SELECT day_of_week, start_time, end_time FROM trainer_availability WHERE trainer_id = ? ORDER BY day_of_week, start_time");
    $aStmt->execute([$id]);
    $trainer['availability'] = $aStmt->fetchAll();

    respond(true, $trainer, 'OK');
}

// -------------------------------------------------------
// GET /api/trainers/?action=specialties
// -------------------------------------------------------
if ($method === 'GET' && $action === 'specialties') {
    $stmt = $db->query("SELECT * FROM specialties ORDER BY name");
    respond(true, $stmt->fetchAll(), 'OK');
}

// -------------------------------------------------------
// PUT /api/trainers/?action=update (Entrenador actualiza su perfil)
// -------------------------------------------------------
if ($method === 'PUT' && $action === 'update') {
    $payload = requireAuth();
    requireRole($payload, ['trainer', 'admin']);

    $body = getBody();
    $fields = [];
    $params = [];

    $allowed = ['bio', 'price_per_hour', 'location', 'certifications', 'languages', 'is_available', 'specialty_id', 'experience_years'];
    foreach ($allowed as $field) {
        if (array_key_exists($field, $body)) {
            $fields[] = "$field = ?";
            $params[]  = $body[$field];
        }
    }
    if (empty($fields)) respond(false, null, 'Nada que actualizar', 422);

    // Actualiza por user_id del token
    $params[] = $payload['sub'];
    $stmt = $db->prepare("UPDATE trainers SET " . implode(', ', $fields) . " WHERE user_id = ?");
    $stmt->execute($params);

    respond(true, null, 'Perfil de entrenador actualizado');
}

respond(false, null, 'Acción no encontrada', 404);
