<?php
require_once __DIR__ . '/../config.php';

class JWT {
    /**
     * Codifica un payload en un JWT firmado (HS256)
     */
    public static function encode(array $payload): string {
        $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
        $payload['iat'] = time();
        $payload['exp'] = time() + JWT_EXPIRY;

        $base64Header  = self::base64url_encode($header);
        $base64Payload = self::base64url_encode(json_encode($payload));
        $signature     = hash_hmac('sha256', "$base64Header.$base64Payload", JWT_SECRET, true);
        $base64Sig     = self::base64url_encode($signature);

        return "$base64Header.$base64Payload.$base64Sig";
    }

    /**
     * Decodifica y valida un JWT. Lanza excepción si inválido/expirado.
     */
    public static function decode(string $token): array {
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            throw new \Exception('Token malformado');
        }

        [$base64Header, $base64Payload, $base64Sig] = $parts;
        $signature = self::base64url_encode(
            hash_hmac('sha256', "$base64Header.$base64Payload", JWT_SECRET, true)
        );

        if (!hash_equals($signature, $base64Sig)) {
            throw new \Exception('Firma inválida');
        }

        $payload = json_decode(self::base64url_decode($base64Payload), true);

        if (isset($payload['exp']) && $payload['exp'] < time()) {
            throw new \Exception('Token expirado');
        }

        return $payload;
    }

    private static function base64url_encode(string $data): string {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function base64url_decode(string $data): string {
        return base64_decode(strtr($data, '-_', '+/'));
    }
}
