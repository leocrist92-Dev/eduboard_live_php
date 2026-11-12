<?php
// backend/api/v1/auth/recover_password.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/validator.php';
require_once '../../../helpers/audit_logger.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(405, "error", "Método no permitido.");
}

$input = json_decode(file_get_contents("php://input"), true) ?? [];
$email = trim($input['email'] ?? '');

if (!Validator::isValidEmail($email)) {
    sendJsonResponse(400, "error", "Correo electrónico no válido.");
}

logAuditEvent(null, 'PASSWORD_RECOVERY_REQUESTED', 'Usuarios', ['email' => $email]);
sendJsonResponse(200, "success", "Si el correo existe en el sistema, se ha enviado un token de recuperación.");
?>