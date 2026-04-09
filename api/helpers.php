<?php
require_once __DIR__ . '/../includes/JWT.php';

/**
 * Responde con JSON y detiene la ejecución.
 */
function respond(bool $success, $data = null, string $message = '', int $code = 200): void {
    http_response_code($code);
    echo json_encode(['success' => $success, 'message' => $message, 'data' => $data]);
    exit;
}

/**
 * Extrae y valida el Bearer token del header Authorization.
 * Devuelve el payload del JWT o detiene la ejecución con 401.
 */
function requireAuth(): array {
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? '';

    if (!$auth && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        $auth = $headers['Authorization'] ?? '';
    }

    if (empty($auth) || !str_starts_with($auth, 'Bearer ')) {
        respond(false, null, 'No autenticado', 401);
    }

    $token = substr($auth, 7);

    try {
        return JWT::decode($token);
    } catch (\Exception $e) {
        respond(false, null, 'Token inválido: ' . $e->getMessage(), 401);
    }
}

/**
 * Asegura que el usuario tenga uno de los roles requeridos.
 */
function requireRole(array $payload, array $roles): void {
    if (!in_array($payload['role'], $roles)) {
        respond(false, null, 'No tienes permisos para esta acción', 403);
    }
}

/**
 * Devuelve el cuerpo del request como array asociativo (JSON).
 */
function getBody(): array {
    return json_decode(file_get_contents('php://input'), true) ?? [];
}

/**
 * Valida que los campos requeridos existan en el array dado.
 */
function validate(array $data, array $required): ?string {
    foreach ($required as $field) {
        if (empty($data[$field])) {
            return "El campo '$field' es requerido.";
        }
    }
    return null;
}
