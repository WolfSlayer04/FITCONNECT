<?php
require_once __DIR__ . '/../../includes/Database.php';
require_once __DIR__ . '/../../api/helpers.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: ' . CORS_ORIGIN);
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

$method  = $_SERVER['REQUEST_METHOD'];
$action  = $_GET['action'] ?? '';
$db      = Database::getInstance()->getConnection();
$payload = requireAuth();

// -------------------------------------------------------
// GET /api/reviews/?action=trainer&trainer_id=1
// -------------------------------------------------------
if ($method === 'GET' && $action === 'trainer') {
    $tid = isset($_GET['trainer_id']) ? (int)$_GET['trainer_id'] : null;
    if (!$tid) respond(false, null, 'trainer_id requerido', 422);

    $stmt = $db->prepare("
        SELECT r.id, r.rating, r.comment, r.created_at,
               u.name as client_name, u.avatar as client_avatar
        FROM reviews r JOIN users u ON r.client_id = u.id
        WHERE r.trainer_id = ?
        ORDER BY r.created_at DESC
    ");
    $stmt->execute([$tid]);
    respond(true, $stmt->fetchAll(), 'OK');
}

// -------------------------------------------------------
// POST /api/reviews/?action=create
// Body: { booking_id, rating, comment }
// -------------------------------------------------------
if ($method === 'POST' && $action === 'create') {
    requireRole($payload, ['client']);
    $body  = getBody();
    $error = validate($body, ['booking_id', 'rating']);
    if ($error) respond(false, null, $error, 422);

    if ($body['rating'] < 1 || $body['rating'] > 5) {
        respond(false, null, 'Rating debe ser entre 1 y 5', 422);
    }

    // Verificar que la reserva le pertenece y está completada
    $stmt = $db->prepare("SELECT * FROM bookings WHERE id = ? AND client_id = ? AND status = 'completed'");
    $stmt->execute([$body['booking_id'], $payload['sub']]);
    $booking = $stmt->fetch();
    if (!$booking) respond(false, null, 'Reserva no válida para reseñar', 422);

    // Verificar que no tiene reseña ya
    $stmt = $db->prepare("SELECT id FROM reviews WHERE booking_id = ?");
    $stmt->execute([$body['booking_id']]);
    if ($stmt->fetch()) respond(false, null, 'Ya reseñaste esta sesión', 409);

    // Insertar reseña
    $stmt = $db->prepare("INSERT INTO reviews (booking_id, client_id, trainer_id, rating, comment) VALUES (?, ?, ?, ?, ?)");
    $stmt->execute([$body['booking_id'], $payload['sub'], $booking['trainer_id'], $body['rating'], $body['comment'] ?? null]);

    // Actualizar rating promedio del entrenador
    $avg = $db->prepare("SELECT AVG(rating) as avg, COUNT(*) as total FROM reviews WHERE trainer_id = ?");
    $avg->execute([$booking['trainer_id']]);
    $r = $avg->fetch();
    $db->prepare("UPDATE trainers SET rating = ?, total_reviews = ? WHERE id = ?")
       ->execute([round($r['avg'], 2), $r['total'], $booking['trainer_id']]);

    respond(true, null, 'Reseña enviada exitosamente', 201);
}

respond(false, null, 'Acción no encontrada', 404);
