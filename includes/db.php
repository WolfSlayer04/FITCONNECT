<?php
$host = 'localhost'; // If running PHP locally and DB in Docker, usually 127.0.0.1
$db   = 'fitconnect';
$user = 'user';
$pass = 'user_password';
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
     $pdo = new PDO($dsn, $user, $pass, $options);
} catch (\PDOException $e) {
     // For local dev, we show error. In production, we log it.
     // die("Error de conexión: " . $e->getMessage());
     
     // Better UX for when DB is not yet up
     $db_error = true;
}
?>
