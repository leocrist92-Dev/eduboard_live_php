<?php
// backend/middleware/rbac_middleware.php

declare(strict_types=1);

require_once __DIR__ . '/../helpers/response.php';

function requireRole(array $currentUser, array $allowedRoles): void {
    $userRole = strtoupper($currentUser['role'] ?? '');
    $normalizedAllowed = array_map('strtoupper', $allowedRoles);

    if (!in_array($userRole, $normalizedAllowed, true)) {
        sendJsonResponse(403, "error", "Acceso denegado: Permisos insuficientes para realizar esta operación.");
    }
}
?>