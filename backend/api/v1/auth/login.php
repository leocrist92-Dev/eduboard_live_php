<?php
// backend/api/v1/auth/login.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/jwt_helper.php';
require_once '../../../helpers/audit_logger.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(405, "error", "Método HTTP no permitido.");
}

$input = json_decode(file_get_contents("php://input"), true) ?? [];
$email = trim($input['email'] ?? '');
$password = $input['password'] ?? '';

if (empty($email) || empty($password)) {
    sendJsonResponse(400, "error", "Correo y contraseña son campos requeridos.");
}

$db = (new Database())->getConnection();

try {
    $stmt = $db->prepare("SELECT * FROM Usuarios WHERE correo_electronico = :email AND estado_activo = TRUE LIMIT 1");
    $stmt->execute([':email' => $email]);
    $user = $stmt->fetch();

    if ($user && password_verify($password, $user['password_hash'])) {
        $payload = [
            "user_id" => $user['id_usuario'],
            "email" => $user['correo_electronico'],
            "role" => "DOCENTE"
        ];
        $token = generateJwtToken($payload);

        logAuditEvent($user['id_usuario'], 'AUTH_LOGIN_SUCCESS', 'Usuarios', ['email' => $email]);

        sendJsonResponse(200, "success", "Autenticación exitosa.", [
            "token" => $token,
            "user" => [
                "id" => $user['id_usuario'],
                "name" => $user['nombre_completo'],
                "email" => $user['correo_electronico'],
                "role" => "DOCENTE"
            ]
        ]);
    } else {
        logAuditEvent(null, 'AUTH_LOGIN_FAILED', 'Usuarios', ['email' => $email]);
        sendJsonResponse(401, "error", "Credenciales incorrectas o usuario inactivo.");
    }
} catch (PDOException $e) {
    sendJsonResponse(500, "error", "Error interno en el servidor: " . $e->getMessage());
}
?>