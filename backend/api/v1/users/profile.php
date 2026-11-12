<?php
// backend/api/v1/users/profile.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../middleware/auth_middleware.php';

$currentUser = authenticateUser();
$db = (new Database())->getConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $db->prepare("SELECT id_usuario, nombre_completo, correo_electronico, estado_activo, fecha_registro FROM Usuarios WHERE id_usuario = :id");
    $stmt->execute([':id' => $currentUser['user_id']]);
    $user = $stmt->fetch();

    sendJsonResponse(200, "success", "Perfil de usuario cargado.", $user);
} else {
    sendJsonResponse(405, "error", "Método HTTP no permitido.");
}
?>