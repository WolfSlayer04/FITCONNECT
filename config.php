<?php
// =======================================================
// Configuración global del proyecto
// =======================================================

define('DB_HOST', '127.0.0.1');
define('DB_PORT', '3306');
define('DB_NAME', 'fitconnect');
define('DB_USER', 'user');
define('DB_PASS', 'user_password');

define('JWT_SECRET', 'fitconnect_super_secret_key_2026_change_in_production');
define('JWT_EXPIRY', 3600 * 24); // 24 horas

define('BASE_URL', 'http://localhost:8000');
define('API_URL', BASE_URL . '/api');

define('CORS_ORIGIN', '*');
