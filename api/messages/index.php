<?php
require_once __DIR__ . '/../../includes/Database.php';
require_once __DIR__ . '/../../api/helpers.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: ' . CORS_ORIGIN);
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

$method  = $_SERVER['REQUEST_METHOD'];
$action  = $_GET['action'] ?? '';
$db      = Database::getInstance()->getConnection();
$payload = requireAuth();

// -------------------------------------------------------
// GET /api/messages/?action=conversations
// -------------------------------------------------------
if ($method === 'GET' && $action === 'conversations') {
    $uid = $payload['sub'];
    $stmt = $db->prepare("
        SELECT DISTINCT
            CASE WHEN m.sender_id = :uid THEN m.receiver_id ELSE m.sender_id END as other_user_id,
            u.name as other_user_name, u.avatar as other_user_avatar, u.role as other_user_role,
            (SELECT message FROM messages WHERE (sender_id = :uid AND receiver_id = u.id) OR (sender_id = u.id AND receiver_id = :uid) ORDER BY created_at DESC LIMIT 1) as last_message,
            (SELECT created_at FROM messages WHERE (sender_id = :uid AND receiver_id = u.id) OR (sender_id = u.id AND receiver_id = :uid) ORDER BY created_at DESC LIMIT 1) as last_at,
            (SELECT COUNT(*) FROM messages WHERE sender_id = u.id AND receiver_id = :uid AND is_read = 0) as unread
        FROM messages m
        JOIN users u ON u.id = CASE WHEN m.sender_id = :uid THEN m.receiver_id ELSE m.sender_id END
        WHERE m.sender_id = :uid OR m.receiver_id = :uid
        ORDER BY last_at DESC
    ");
    $stmt->execute([':uid' => $uid]);
    respond(true, $stmt->fetchAll(), 'OK');
}

// -------------------------------------------------------
// GET /api/messages/?action=thread&with=2
// -------------------------------------------------------
if ($method === 'GET' && $action === 'thread') {
    $uid  = $payload['sub'];
    $with = isset($_GET['with']) ? (int)$_GET['with'] : null;
    if (!$with) respond(false, null, 'Parámetro "with" requerido', 422);

    $stmt = $db->prepare("
        SELECT m.id, m.message, m.created_at, m.is_read,
               m.sender_id, u.name as sender_name, u.avatar as sender_avatar
        FROM messages m JOIN users u ON m.sender_id = u.id
        WHERE (m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?)
        ORDER BY m.created_at ASC
    ");
    $stmt->execute([$uid, $with, $with, $uid]);
    $messages = $stmt->fetchAll();

    // Marcar como leídos los mensajes recibidos
    $db->prepare("UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0")->execute([$with, $uid]);

    respond(true, $messages, 'OK');
}

// -------------------------------------------------------
// POST /api/messages/?action=send
// Body: { receiver_id, message }
// -------------------------------------------------------
if ($method === 'POST' && $action === 'send') {
    $body  = getBody();
    $error = validate($body, ['receiver_id', 'message']);
    if ($error) respond(false, null, $error, 422);

    if ($body['receiver_id'] == $payload['sub']) {
        respond(false, null, 'No puedes enviarte mensajes a ti mismo', 422);
    }

    $stmt = $db->prepare("INSERT INTO messages (sender_id, receiver_id, message) VALUES (?, ?, ?)");
    $stmt->execute([$payload['sub'], $body['receiver_id'], trim($body['message'])]);

    respond(true, ['id' => $db->lastInsertId()], 'Mensaje enviado', 201);
}

respond(false, null, 'Acción no encontrada', 404);
