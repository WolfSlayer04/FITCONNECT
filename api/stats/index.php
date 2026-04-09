<?php
require_once __DIR__ . '/../../includes/Database.php';
require_once __DIR__ . '/../../api/helpers.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: ' . CORS_ORIGIN);
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';
$db     = Database::getInstance()->getConnection();
$payload = requireAuth();

// -------------------------------------------------------
// GET /api/stats/?action=summary — Dashboard del usuario
// -------------------------------------------------------
if ($method === 'GET' && $action === 'summary') {
    $uid = $payload['sub'];

    if ($payload['role'] === 'client') {
        $stats = [];

        // Total sesiones
        $stmt = $db->prepare("SELECT COUNT(*) as total FROM bookings WHERE client_id = ?");
        $stmt->execute([$uid]);
        $stats['total_sessions'] = (int)$stmt->fetch()['total'];

        // Sesiones completadas
        $stmt = $db->prepare("SELECT COUNT(*) as total FROM bookings WHERE client_id = ? AND status = 'completed'");
        $stmt->execute([$uid]);
        $stats['completed_sessions'] = (int)$stmt->fetch()['total'];

        // Horas entrenadas
        $stmt = $db->prepare("SELECT SUM(TIMESTAMPDIFF(MINUTE, start_time, end_time)) as mins FROM bookings WHERE client_id = ? AND status = 'completed'");
        $stmt->execute([$uid]);
        $row = $stmt->fetch();
        $stats['hours_trained'] = round(($row['mins'] ?? 0) / 60, 1);

        // Gasto total
        $stmt = $db->prepare("SELECT COALESCE(SUM(price), 0) as total FROM bookings WHERE client_id = ? AND payment_status = 'paid'");
        $stmt->execute([$uid]);
        $stats['total_spent'] = (float)$stmt->fetch()['total'];

        // Próxima sesión
        $stmt = $db->prepare("
            SELECT b.booking_date, b.start_time, u.name as trainer_name
            FROM bookings b JOIN trainers t ON b.trainer_id = t.id JOIN users u ON t.user_id = u.id
            WHERE b.client_id = ? AND b.status IN ('pending','confirmed') AND b.booking_date >= CURDATE()
            ORDER BY b.booking_date ASC, b.start_time ASC LIMIT 1
        ");
        $stmt->execute([$uid]);
        $stats['next_session'] = $stmt->fetch() ?: null;

        // Sesiones por mes (últimos 6 meses)
        $stmt = $db->prepare("
            SELECT DATE_FORMAT(booking_date, '%Y-%m') as month, COUNT(*) as count
            FROM bookings WHERE client_id = ? AND booking_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
            GROUP BY month ORDER BY month ASC
        ");
        $stmt->execute([$uid]);
        $stats['sessions_by_month'] = $stmt->fetchAll();

        // Entrenadores más contratados
        $stmt = $db->prepare("
            SELECT u.name, t.id as trainer_id, COUNT(*) as sessions
            FROM bookings b JOIN trainers t ON b.trainer_id = t.id JOIN users u ON t.user_id = u.id
            WHERE b.client_id = ? GROUP BY t.id ORDER BY sessions DESC LIMIT 5
        ");
        $stmt->execute([$uid]);
        $stats['top_trainers'] = $stmt->fetchAll();

        respond(true, $stats, 'OK');
    }

    if ($payload['role'] === 'trainer') {
        $stmt = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
        $stmt->execute([$uid]);
        $trainer = $stmt->fetch();

        // Sin perfil de entrenador aún → devolver vacío en lugar de 404
        if (!$trainer) {
            respond(true, [
                'total_bookings' => 0, 'completed_sessions' => 0,
                'unique_clients' => 0, 'total_earned' => 0,
                'rating' => 0, 'total_reviews' => 0,
                'monthly_stats' => [], 'pending_bookings' => [],
            ], 'OK');
        }
        $tid = $trainer['id'];
        $stats = [];

        $stmt = $db->prepare("SELECT COUNT(*) as total FROM bookings WHERE trainer_id = ?");
        $stmt->execute([$tid]);
        $stats['total_bookings'] = (int)$stmt->fetch()['total'];

        $stmt = $db->prepare("SELECT COUNT(*) as total FROM bookings WHERE trainer_id = ? AND status = 'completed'");
        $stmt->execute([$tid]);
        $stats['completed_sessions'] = (int)$stmt->fetch()['total'];

        $stmt = $db->prepare("SELECT COUNT(DISTINCT client_id) as total FROM bookings WHERE trainer_id = ?");
        $stmt->execute([$tid]);
        $stats['unique_clients'] = (int)$stmt->fetch()['total'];

        $stmt = $db->prepare("SELECT COALESCE(SUM(price), 0) as total FROM bookings WHERE trainer_id = ? AND payment_status = 'paid'");
        $stmt->execute([$tid]);
        $stats['total_earned'] = (float)$stmt->fetch()['total'];

        $stmt = $db->prepare("SELECT rating, total_reviews FROM trainers WHERE id = ?");
        $stmt->execute([$tid]);
        $trainerData = $stmt->fetch();
        $stats['rating']        = $trainerData['rating'];
        $stats['total_reviews'] = $trainerData['total_reviews'];

        $stmt = $db->prepare("
            SELECT DATE_FORMAT(booking_date, '%Y-%m') as month, COUNT(*) as count, SUM(price) as revenue
            FROM bookings WHERE trainer_id = ? AND booking_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
            GROUP BY month ORDER BY month ASC
        ");
        $stmt->execute([$tid]);
        $stats['monthly_stats'] = $stmt->fetchAll();

        $stmt = $db->prepare("
            SELECT b.id, b.booking_date, b.start_time, b.end_time, b.session_type, b.status,
                   u.name as client_name, u.avatar as client_avatar
            FROM bookings b JOIN users u ON b.client_id = u.id
            WHERE b.trainer_id = ? AND b.status = 'pending'
            ORDER BY b.booking_date ASC LIMIT 10
        ");
        $stmt->execute([$tid]);
        $stats['pending_bookings'] = $stmt->fetchAll();

        respond(true, $stats, 'OK');
    }

    if ($payload['role'] === 'admin') {
        $stats = [];

        $s = $db->query("SELECT COUNT(*) as c FROM users WHERE role='client'"); $stats['total_clients']   = (int)$s->fetch()['c'];
        $s = $db->query("SELECT COUNT(*) as c FROM users WHERE role='trainer'");$stats['total_trainers']  = (int)$s->fetch()['c'];
        $s = $db->query("SELECT COUNT(*) as c FROM bookings");                  $stats['total_bookings']  = (int)$s->fetch()['c'];
        $s = $db->query("SELECT COALESCE(SUM(price),0) as v FROM bookings WHERE payment_status='paid'");
        $stats['total_revenue'] = (float)$s->fetch()['v'];

        $s = $db->query("
            SELECT DATE_FORMAT(booking_date,'%Y-%m') as month, COUNT(*) as count, SUM(price) as revenue
            FROM bookings WHERE booking_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
            GROUP BY month ORDER BY month ASC
        ");
        $stats['monthly_stats'] = $s->fetchAll();

        $s = $db->query("
            SELECT b.id, b.booking_date, b.start_time, b.status, b.price,
                   uc.name as client_name, ut.name as trainer_name
            FROM bookings b
            JOIN users uc ON b.client_id = uc.id
            JOIN trainers t ON b.trainer_id = t.id
            JOIN users ut ON t.user_id = ut.id
            ORDER BY b.created_at DESC LIMIT 10
        ");
        $stats['recent_bookings'] = $s->fetchAll();

        respond(true, $stats, 'OK');
    }

    respond(false, null, 'Rol no reconocido', 400);
}

// -------------------------------------------------------
// GET /api/stats/?action=notifications
// -------------------------------------------------------
if ($method === 'GET' && $action === 'notifications') {
    $stmt = $db->prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20");
    $stmt->execute([$payload['sub']]);
    $notifs = $stmt->fetchAll();

    // Contar no leídas
    $stmt = $db->prepare("SELECT COUNT(*) as unread FROM notifications WHERE user_id = ? AND is_read = 0");
    $stmt->execute([$payload['sub']]);
    $unread = (int)$stmt->fetch()['unread'];

    respond(true, ['notifications' => $notifs, 'unread' => $unread], 'OK');
}

// -------------------------------------------------------
// POST /api/stats/?action=read_notifications
// -------------------------------------------------------
if ($method === 'POST' && $action === 'read_notifications') {
    $db->prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?")->execute([$payload['sub']]);
    respond(true, null, 'Notificaciones marcadas como leídas');
}

respond(false, null, 'Acción no encontrada', 404);
