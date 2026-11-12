<?php
// backend/middleware/auth_middleware.php

declare(strict_types=1);

require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/jwt_helper.php';

function authenticateUser(): array {
    $headers = getallheaders();
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';

    if (!preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
        sendJsonResponse(401, "error", "Acceso denegado: Token de autorización ausente o malformado.");
    }

    $jwt = $matches[1];
    $userData = decodeJwtToken($jwt);

    if (!$userData) {
        sendJsonResponse(401, "error", "Sesión expirada o token de acceso inválido.");
    }

    return $userData;
}
?>