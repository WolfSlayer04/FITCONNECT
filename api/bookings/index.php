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
$id      = isset($_GET['id']) ? (int)$_GET['id'] : null;
$db      = Database::getInstance()->getConnection();

// -------------------------------------------------------
// GET /api/bookings/?action=my - Lista reservas del usuario autenticado
// -------------------------------------------------------
if ($method === 'GET' && $action === 'my') {
    $payload = requireAuth();

    $filter = $_GET['status'] ?? 'all';
    $where  = $payload['role'] === 'trainer'
        ? "b.trainer_id = (SELECT id FROM trainers WHERE user_id = {$payload['sub']})"
        : "b.client_id = {$payload['sub']}";

    if ($filter !== 'all') {
        $where .= " AND b.status = " . $db->quote($filter);
    }

    $stmt = $db->prepare("
        SELECT b.id, b.booking_date, b.start_time, b.end_time, b.session_type,
               b.status, b.payment_status, b.price, b.notes, b.created_at,
               u_trainer.name as trainer_name, u_trainer.avatar as trainer_avatar,
               u_client.name as client_name, u_client.avatar as client_avatar,
               t.id as trainer_id,
               (SELECT id FROM reviews WHERE booking_id = b.id LIMIT 1) as review_id
        FROM bookings b
        JOIN trainers t ON b.trainer_id = t.id
        JOIN users u_trainer ON t.user_id = u_trainer.id
        JOIN users u_client ON b.client_id = u_client.id
        WHERE $where
        ORDER BY b.booking_date DESC, b.start_time DESC
    ");
    $stmt->execute();
    respond(true, $stmt->fetchAll(), 'OK');
}

// -------------------------------------------------------
// GET /api/bookings/?action=available_slots&trainer_id=1&date=2026-04-15
// -------------------------------------------------------
if ($method === 'GET' && $action === 'available_slots') {
    $trainer_id = isset($_GET['trainer_id']) ? (int)$_GET['trainer_id'] : null;
    $date       = $_GET['date'] ?? null;
    if (!$trainer_id || !$date) respond(false, null, 'Parámetros faltantes', 422);

    $day_of_week = date('w', strtotime($date)); // 0=Sunday

    // Obtener disponibilidad del entrenador ese día
    $stmt = $db->prepare("SELECT start_time, end_time FROM trainer_availability WHERE trainer_id = ? AND day_of_week = ?");
    $stmt->execute([$trainer_id, $day_of_week]);
    $avail = $stmt->fetchAll();

    if (empty($avail)) {
        respond(true, [], 'El entrenador no tiene disponibilidad ese día');
    }

    // Obtener reservas ya confirmadas ese día
    $stmt = $db->prepare("SELECT start_time, end_time FROM bookings WHERE trainer_id = ? AND booking_date = ? AND status IN ('pending','confirmed')");
    $stmt->execute([$trainer_id, $date]);
    $booked = $stmt->fetchAll();

    // Generar slots de 1 hora
    $slots = [];
    foreach ($avail as $av) {
        $start = strtotime($date . ' ' . $av['start_time']);
        $end   = strtotime($date . ' ' . $av['end_time']);
        for ($t = $start; $t < $end - 3599; $t += 3600) {
            $slot_start = date('H:i:s', $t);
            $slot_end   = date('H:i:s', $t + 3600);
            $is_free    = true;
            foreach ($booked as $b) {
                if ($slot_start < $b['end_time'] && $slot_end > $b['start_time']) {
                    $is_free = false;
                    break;
                }
            }
            $slots[] = ['start' => $slot_start, 'end' => $slot_end, 'available' => $is_free];
        }
    }
    respond(true, $slots, 'OK');
}

// -------------------------------------------------------
// POST /api/bookings/?action=create
// -------------------------------------------------------
if ($method === 'POST' && $action === 'create') {
    $payload = requireAuth();
    requireRole($payload, ['client']);

    $body  = getBody();
    $error = validate($body, ['trainer_id', 'booking_date', 'start_time', 'end_time', 'session_type']);
    if ($error) respond(false, null, $error, 422);

    // Verificar que el slot esté libre
    $stmt = $db->prepare("
        SELECT id FROM bookings
        WHERE trainer_id = ? AND booking_date = ? AND status IN ('pending', 'confirmed')
        AND start_time < ? AND end_time > ?
    ");
    $stmt->execute([$body['trainer_id'], $body['booking_date'], $body['end_time'], $body['start_time']]);
    if ($stmt->fetch()) {
        respond(false, null, 'El horario seleccionado ya no está disponible', 409);
    }

    // Obtener precio del entrenador
    $pStmt = $db->prepare("SELECT price_per_hour FROM trainers WHERE id = ?");
    $pStmt->execute([$body['trainer_id']]);
    $trainer = $pStmt->fetch();
    if (!$trainer) respond(false, null, 'Entrenador no encontrado', 404);

    // Calcular precio (horas de diferencia)
    $hours = (strtotime($body['end_time']) - strtotime($body['start_time'])) / 3600;
    $price = $trainer['price_per_hour'] * $hours;

    $stmt = $db->prepare("
        INSERT INTO bookings (client_id, trainer_id, booking_date, start_time, end_time, session_type, notes, price)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([
        $payload['sub'], $body['trainer_id'], $body['booking_date'],
        $body['start_time'], $body['end_time'], $body['session_type'],
        $body['notes'] ?? null, $price
    ]);
    $bookingId = $db->lastInsertId();

    // Notificar al entrenador
    $trainUserStmt = $db->prepare("SELECT u.id FROM users u JOIN trainers t ON u.id = t.user_id WHERE t.id = ?");
    $trainUserStmt->execute([$body['trainer_id']]);
    $trainerUser = $trainUserStmt->fetch();
    if ($trainerUser) {
        $db->prepare("INSERT INTO notifications (user_id, type, title, message) VALUES (?, 'booking', 'Nueva reserva', ?)")
           ->execute([$trainerUser['id'], "Tienes una nueva reserva para el {$body['booking_date']} a las {$body['start_time']}."]);
    }

    respond(true, ['booking_id' => $bookingId, 'price' => $price], 'Reserva creada exitosamente', 201);
}

// -------------------------------------------------------
// PUT /api/bookings/?action=status&id=1
// Body: { "status": "confirmed" | "cancelled" | "completed" }
// -------------------------------------------------------
if ($method === 'PUT' && $action === 'status' && $id) {
    $payload = requireAuth();
    $body    = getBody();
    $error   = validate($body, ['status']);
    if ($error) respond(false, null, $error, 422);

    $allowed = ['confirmed', 'cancelled', 'completed'];
    if (!in_array($body['status'], $allowed)) {
        respond(false, null, 'Estado inválido', 422);
    }

    // Verificar propiedad de la reserva
    $stmt = $db->prepare("SELECT b.*, t.user_id as trainer_user_id FROM bookings b JOIN trainers t ON b.trainer_id = t.id WHERE b.id = ?");
    $stmt->execute([$id]);
    $booking = $stmt->fetch();
    if (!$booking) respond(false, null, 'Reserva no encontrada', 404);

    $is_owner = $booking['client_id'] == $payload['sub'] || $booking['trainer_user_id'] == $payload['sub'] || $payload['role'] === 'admin';
    if (!$is_owner) respond(false, null, 'Acción no permitida', 403);

    $db->prepare("UPDATE bookings SET status = ? WHERE id = ?")->execute([$body['status'], $id]);

    // Notificar al cliente si el entrenador confirma/cancela
    if ($booking['trainer_user_id'] == $payload['sub']) {
        $db->prepare("INSERT INTO notifications (user_id, type, title, message) VALUES (?, 'booking', 'Actualización de reserva', ?)")
           ->execute([$booking['client_id'], "Tu reserva del {$booking['booking_date']} fue marcada como '{$body['status']}' por tu entrenador."]);
    }

    respond(true, null, 'Estado actualizado');
}

respond(false, null, 'Acción no encontrada', 404);
