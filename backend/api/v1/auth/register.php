<?php
// backend/api/v1/auth/register.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/validator.php';
require_once '../../../helpers/audit_logger.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(405, "error", "Método HTTP no permitido.");
}

$input = json_decode(file_get_contents("php://input"), true) ?? [];
$name = Validator::sanitizeString($input['name'] ?? '');
$email = trim($input['email'] ?? '');
$password = $input['password'] ?? '';

if (empty($name) || !Validator::isValidEmail($email) || strlen($password) < 6) {
    sendJsonResponse(400, "error", "Datos de registro inválidos o incompletos.");
}

$db = (new Database())->getConnection();

try {
    $stmtCheck = $db->prepare("SELECT id_usuario FROM Usuarios WHERE correo_electronico = :email LIMIT 1");
    $stmtCheck->execute([':email' => $email]);
    if ($stmtCheck->fetch()) {
        sendJsonResponse(409, "error", "El correo electrónico ya se encuentra registrado.");
    }

    $userId = sprintf('%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
        mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff),
        mt_rand(0, 0x0fff) | 0x4000, mt_rand(0, 0x3fff) | 0x8000,
        mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
    );

    $passwordHash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);

    $stmt = $db->prepare(
        "INSERT INTO Usuarios (id_usuario, nombre_completo, correo_electronico, password_hash, estado_activo) 
         VALUES (:id, :name, :email, :hash, TRUE)"
    );
    $stmt->execute([
        ':id' => $userId,
        ':name' => $name,
        ':email' => $email,
        ':hash' => $passwordHash
    ]);

    logAuditEvent($userId, 'USER_REGISTERED', 'Usuarios', ['email' => $email]);

    sendJsonResponse(201, "success", "Usuario registrado exitosamente.", ["user_id" => $userId]);
} catch (PDOException $e) {
    sendJsonResponse(500, "error", "Error interno al registrar usuario: " . $e->getMessage());
}
?>