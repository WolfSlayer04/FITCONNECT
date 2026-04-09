<?php
require_once __DIR__ . '/../../includes/Database.php';
require_once __DIR__ . '/../../includes/JWT.php';
require_once __DIR__ . '/../../api/helpers.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: ' . CORS_ORIGIN);
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    respond(false, null, 'Método no permitido', 405);
}

$action = $_GET['action'] ?? '';

$db  = Database::getInstance()->getConnection();
$body = getBody();

// -------------------------------------------------------
// POST /api/auth/?action=login
// -------------------------------------------------------
if ($action === 'login') {
    $error = validate($body, ['email', 'password']);
    if ($error) respond(false, null, $error, 422);

    $stmt = $db->prepare("
        SELECT u.*, t.id as trainer_id FROM users u
        LEFT JOIN trainers t ON u.id = t.user_id
        WHERE u.email = ?
    ");
    $stmt->execute([$body['email']]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($body['password'], $user['password'])) {
        respond(false, null, 'Credenciales incorrectas', 401);
    }

    $token = JWT::encode([
        'sub'        => $user['id'],
        'name'       => $user['name'],
        'email'      => $user['email'],
        'role'       => $user['role'],
        'trainer_id' => $user['trainer_id'],
    ]);

    unset($user['password']);
    respond(true, ['token' => $token, 'user' => $user], 'Login exitoso');
}

// -------------------------------------------------------
// POST /api/auth/?action=register
// -------------------------------------------------------
if ($action === 'register') {
    $error = validate($body, ['name', 'email', 'password', 'role']);
    if ($error) respond(false, null, $error, 422);

    $allowed_roles = ['client', 'trainer'];
    if (!in_array($body['role'], $allowed_roles)) {
        respond(false, null, 'Rol inválido', 422);
    }

    // Duplicate check
    $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$body['email']]);
    if ($stmt->fetch()) {
        respond(false, null, 'El email ya está registrado', 409);
    }

    $hash = password_hash($body['password'], PASSWORD_DEFAULT);
    $stmt = $db->prepare("INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, ?, ?)");
    $stmt->execute([$body['name'], $body['email'], $hash, $body['role'], $body['phone'] ?? null]);
    $userId = $db->lastInsertId();

    // Si es entrenador, crear perfil vacío
    if ($body['role'] === 'trainer') {
        $stmt = $db->prepare("INSERT INTO trainers (user_id, price_per_hour) VALUES (?, ?)");
        $stmt->execute([$userId, $body['price_per_hour'] ?? 0.00]);
    }

    $token = JWT::encode([
        'sub'   => $userId,
        'name'  => $body['name'],
        'email' => $body['email'],
        'role'  => $body['role'],
    ]);

    respond(true, ['token' => $token], 'Registro exitoso', 201);
}

// -------------------------------------------------------
// POST /api/auth/?action=me (verifica token)
// -------------------------------------------------------
if ($action === 'me') {
    $payload = requireAuth();
    $stmt = $db->prepare("
        SELECT u.id, u.name, u.email, u.role, u.avatar, u.phone, u.bio, u.created_at,
               t.id as trainer_id, t.price_per_hour, t.rating, t.total_reviews
        FROM users u
        LEFT JOIN trainers t ON u.id = t.user_id
        WHERE u.id = ?
    ");
    $stmt->execute([$payload['sub']]);
    $user = $stmt->fetch();
    respond(true, $user, 'OK');
}

respond(false, null, 'Acción no encontrada', 404);
