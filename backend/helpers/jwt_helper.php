<?php
// backend/helpers/jwt_helper.php

declare(strict_types=1);

require_once __DIR__ . '/../config/jwt.php';

function generateJwtToken(array $payload): string {
    $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
    $payload['exp'] = time() + JWT_TTL;
    $payload['iss'] = JWT_ISSUER;
    
    $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
    $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode(json_encode($payload)));
    
    $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, JWT_SECRET, true);
    $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
    
    return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
}

function decodeJwtToken(string $jwt): ?array {
    $tokenParts = explode('.', $jwt);
    if (count($tokenParts) !== 3) return null;
    
    $header = json_decode(base64_decode($tokenParts[0]), true);
    $payload = json_decode(base64_decode($tokenParts[1]), true);
    $signatureProvided = $tokenParts[2];
    
    if (!$header || !$payload) return null;
    if (isset($payload['exp']) && $payload['exp'] < time()) return null;
    
    $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode(json_encode($header)));
    $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode(json_encode($payload)));
    $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, JWT_SECRET, true);
    $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
    
    if ($base64UrlSignature !== $signatureProvided) {
        return null;
    }
    
    return $payload;
}
?>