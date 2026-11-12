<?php
// backend/api/v1/users/list.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../middleware/auth_middleware.php';

$currentUser = authenticateUser();
$db = (new Database())->getConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $db->query("SELECT id_usuario, nombre_completo, correo_electronico, estado_activo FROM Usuarios ORDER BY nombre_completo ASC");
    $users = $stmt->fetchAll();
    sendJsonResponse(200, "success", "Lista de usuarios recuperada.", $users);
}
?>